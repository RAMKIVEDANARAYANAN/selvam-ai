"""Upload -> read -> the person checks -> it becomes a bill, a saving or proof."""
import hashlib
import json
import logging
from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile
from pydantic import BaseModel, Field

from .. import config, db, limits, sarvam, trace
from .ask import stream

router = APIRouter()
log = logging.getLogger("selvam")
MAX_BYTES = 4 * 1024 * 1024
TYPES = {"image/png", "image/jpeg", "application/pdf"}


BILL_NAMES = {"electricity": "Electricity bill", "water": "Water bill", "mobile": "Mobile bill",
              "broadband": "Broadband bill", "card": "Credit card bill", "insurance": "Insurance premium",
              "maintenance": "Maintenance", "loan": "Loan instalment"}


class Fields(BaseModel):
    doc_type: str = Field(pattern="^(fee_notice|bill|payment_receipt|donation_receipt)$")
    bill_type: str | None = Field(None, pattern="^(electricity|water|mobile|broadband|card|insurance|maintenance|loan)$")
    provider: str = Field(min_length=2, max_length=120)
    amount: Decimal = Field(gt=0, le=100_000_000)
    date: date
    discount_percent: Decimal | None = Field(None, ge=0, lt=100)
    late_fee: Decimal | None = Field(None, ge=0)
    instalment_dates: list[date] = Field(default_factory=list, max_length=24)
    purpose: str = Field("", max_length=200)
    payment_method: str = Field("", max_length=60)
    registration: str = Field("", max_length=60)


def document_json(d):
    return {**d, "fields": json.loads(d["fields"] or "{}")}


def sample_result(digest: str):
    """Saved readings for the bundled samples, used only if the live service fails."""
    saved = config.SAMPLES / "extractions.json"
    return json.loads(saved.read_text(encoding="utf-8")).get(digest) if saved.exists() else None


@router.get("/documents")
def listing(request: Request):
    with db.connect() as con:
        docs = db.rows(con, "SELECT * FROM documents WHERE sid = ? ORDER BY id DESC", request.state.sid)
    return [document_json(d) for d in docs]


def check_upload(file: UploadFile) -> bytes:
    if file.content_type not in TYPES:
        raise HTTPException(415, "Upload a PNG, JPG or PDF file.")
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "The file is larger than 4 MB.")
    return data


def read_document(sid, name, data, mime, listener=None) -> dict:
    digest = hashlib.sha256(data).hexdigest()
    with db.connect() as con:
        existing = db.one(con, "SELECT * FROM documents WHERE sid = ? AND hash = ?", sid, digest)
    if existing:
        return {**document_json(existing), "duplicate": True}

    note = ""
    with trace.start("document", sid, f"Read {name}", listener) as t:
        try:
            with trace.span("Read document", "tool", name) as step:
                fields = sarvam.extract(name, data, mime)
                step["output"], step["summary"] = fields, "Sarvam Vision read the page"
        except Exception:
            log.exception("Document extraction failed")
            fields = sample_result(digest)
            if fields is None:
                t.status = "error"
                raise HTTPException(502, "Selvam could not read this document just now. Please try again.")
            t.flags.append("saved sample reading")
            note = "The reading service did not respond. Showing a saved reading of this sample."
        with trace.span("Check fields", "guardrail", fields) as step:
            missing = [label for key, label in (("provider", "organisation"), ("amount", "amount"), ("date", "date"))
                       if not fields.get(key)]
            step["summary"] = f"Please fill in: {', '.join(missing)}" if missing else "Organisation, amount and date found"
            step["output"] = missing or "complete"
        with trace.span("Look for a saving", "agent", fields) as step:
            percent, amount = fields.get("discount_percent"), fields.get("amount")
            found = bool(percent and amount and fields.get("instalment_dates"))
            step["summary"] = f"An early-payment discount of {percent:g}% is printed" if found else "No discount printed"
            step["output"] = found
        t.answer = fields.get("doc_type", "other")

    # The file itself is not kept: only its hash and the fields read from it.
    with db.connect() as con:
        did = db.insert(con, "documents", sid=sid, name=name, kind=fields.get("doc_type", "other"), hash=digest,
                        uploaded=config.DEMO_TODAY, status="extracted", fields=json.dumps(fields), note=note)
        return document_json(db.one(con, "SELECT * FROM documents WHERE id = ?", did))


@router.post("/documents", dependencies=[Depends(limits.ai_call)])
def upload(file: UploadFile, request: Request):
    data = check_upload(file)
    return read_document(request.state.sid, (file.filename or "document")[:120], data, file.content_type)


@router.post("/documents/stream", dependencies=[Depends(limits.ai_call)])
def upload_stream(file: UploadFile, request: Request):
    data = check_upload(file)  # the file is read before the reply starts
    sid, name, mime = request.state.sid, (file.filename or "document")[:120], file.content_type
    return stream(lambda listener: {"document": read_document(sid, name, data, mime, listener)})


@router.post("/documents/{did}/confirm")
def confirm(did: int, fields: Fields, request: Request):
    sid = request.state.sid
    with db.connect() as con:
        doc = db.one(con, "SELECT * FROM documents WHERE id = ? AND sid = ?", did, sid)
        if not doc:
            raise HTTPException(404, "Document not found")
        if doc["status"] == "verified":
            raise HTTPException(409, "This document has already been used.")
        if fields.doc_type in ("fee_notice", "bill"):
            result = add_bill(con, sid, doc, fields)
        else:
            result = add_receipt(con, sid, doc, fields)
        con.execute("UPDATE documents SET status = 'verified', kind = ?, fields = ? WHERE id = ?",
                    (fields.doc_type, fields.model_dump_json(), did))
    return result


def add_bill(con, sid, doc, f: Fields):
    amount = db.paise(f.amount)
    same = db.one(con, "SELECT id FROM obligations WHERE sid = ? AND provider = ? AND amount = ? AND due = ?",
                  sid, f.provider, amount, f.date.isoformat())
    if same:
        return {"message": "This bill is already on your list.", "goto": f"obligations/{same['id']}"}
    school = f.doc_type == "fee_notice"
    oid = db.insert(con, "obligations", sid=sid, type="school" if school else f.bill_type or "electricity",
                    title=(f.purpose or ("School fee" if school else BILL_NAMES[f.bill_type or "electricity"]))[:80], provider=f.provider,
                    amount=amount, due=f.date.isoformat(), source=doc["name"], document_id=doc["id"],
                    late_fee=db.paise(f.late_fee) if f.late_fee else None)
    if not (f.discount_percent and f.instalment_dates):
        return {"message": "Bill added.", "goto": f"obligations/{oid}"}
    discounted = db.paise(f.amount * (100 - f.discount_percent) / 100)
    db.insert(con, "opportunities", sid=sid, obligation_id=oid, category="School fees" if school else "Bills",
              title=f"Pay in full and get {f.discount_percent.normalize():f}% off",
              why=f"{f.provider} gives this discount if the full amount is paid by the due date.",
              source=doc["name"], current=amount, alternative=discounted, saving=amount - discounted,
              discount=str(f.discount_percent), pay_on=f.date.isoformat(),
              instalments=json.dumps([d.isoformat() for d in f.instalment_dates]))
    return {"message": "Bill added. Selvam found a saving.", "goto": "save"}


def add_receipt(con, sid, doc, f: Fields):
    amount = db.paise(f.amount)
    donation = f.doc_type == "donation_receipt"
    db.insert(con, "receipts", sid=sid, organisation=f.provider, date=f.date.isoformat(), amount=amount,
              purpose=f.purpose or "Not stated", method=f.payment_method or "Not stated",
              registration=f.registration or None, document_id=doc["id"], eligibility="verify",
              relevance="Donation: check the organisation's approval and your tax regime before claiming."
              if donation else "Payment proof: check whether any part, such as tuition fees, is relevant.")
    if donation:
        return {"message": "Receipt saved to the tax vault. Eligibility needs checking.", "goto": "tax"}

    match = db.one(con, """SELECT o.id, o.title, o.state, o.obligation_id FROM opportunities o
        JOIN obligations b ON b.id = o.obligation_id
        WHERE o.sid = ? AND o.alternative = ? AND lower(b.provider) = lower(?) AND o.state != 'verified'""",
                   sid, amount, f.provider)
    if match and f.date.isoformat() <= db.one(con, "SELECT pay_on FROM opportunities WHERE id = ?",
                                              match["id"])["pay_on"]:
        con.execute("UPDATE opportunities SET state = 'verified', evidence = ? WHERE id = ?", (doc["name"], match["id"]))
        con.execute("UPDATE obligations SET status = 'verified' WHERE id = ?", (match["obligation_id"],))
        db.insert(con, "events", sid=sid, opportunity_id=match["id"], at=config.DEMO_TODAY,
                  title="Saving verified", note=f"Receipt shows the discounted amount: {doc['name']}")
        return {"message": "Receipt matches. The saving is now verified.", "goto": "save"}
    bill = db.one(con, "SELECT id FROM obligations WHERE sid = ? AND amount = ? AND lower(provider) = lower(?) "
                       "AND status != 'verified'", sid, amount, f.provider)
    if bill:
        con.execute("UPDATE obligations SET status = 'verified' WHERE id = ?", (bill["id"],))
        return {"message": "Payment verified.", "goto": f"obligations/{bill['id']}"}
    return {"message": "Receipt saved. It does not match the amount, provider and deadline of an open bill.",
            "goto": "tax"}
