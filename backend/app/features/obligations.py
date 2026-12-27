from datetime import date
from decimal import Decimal

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from .. import db
from .home import obligation_json

router = APIRouter()


@router.get("/obligations/{oid}")
def detail(oid: int, request: Request):
    sid = request.state.sid
    with db.connect() as con:
        o = db.one(con, "SELECT * FROM obligations WHERE id = ? AND sid = ?", oid, sid)
        if not o:
            raise HTTPException(404, "Bill not found")
        doc = db.one(con, "SELECT id, name, kind, uploaded, status FROM documents WHERE id = ? AND sid = ?",
                     o["document_id"], sid)
    return {"obligation": obligation_json(o), "document": doc}


@router.post("/obligations/{oid}/mark-paid")
def mark_paid(oid: int, request: Request):
    """Records the person's word only. A receipt is what verifies a payment."""
    with db.connect() as con:
        if not db.one(con, "SELECT id FROM obligations WHERE id = ? AND sid = ?", oid, request.state.sid):
            raise HTTPException(404, "Bill not found")
        con.execute("UPDATE obligations SET status = 'marked' WHERE id = ? AND sid = ? AND status = 'unpaid'",
                    (oid, request.state.sid))
    return {"ok": True}


class Edit(BaseModel):
    title: str = Field(min_length=2, max_length=80)
    amount: Decimal = Field(gt=0, le=100_000_000)
    due: date


def editable(con, oid, sid):
    o = db.one(con, "SELECT * FROM obligations WHERE id = ? AND sid = ?", oid, sid)
    if not o:
        raise HTTPException(404, "Bill not found")
    if o["status"] == "verified":
        raise HTTPException(409, "A verified bill cannot be changed.")
    return o


@router.patch("/obligations/{oid}")
def change(oid: int, e: Edit, request: Request):
    with db.connect() as con:
        o = editable(con, oid, request.state.sid)
        linked = db.one(con, "SELECT id FROM opportunities WHERE obligation_id = ? AND sid = ?", oid, request.state.sid)
        if linked and (db.paise(e.amount) != o["amount"] or e.due.isoformat() != o["due"]):
            raise HTTPException(409, "A saving depends on this amount and date. Delete the bill and add it again.")
        con.execute("UPDATE obligations SET title = ?, amount = ?, due = ? WHERE id = ?",
                    (e.title, db.paise(e.amount), e.due.isoformat(), oid))
    return {"ok": True}


@router.delete("/obligations/{oid}")
def remove(oid: int, request: Request):
    """Also removes the bill's saving and source record, so the same file can be added again."""
    sid = request.state.sid
    with db.connect() as con:
        o = editable(con, oid, sid)
        con.execute("DELETE FROM events WHERE sid = ? AND opportunity_id IN "
                    "(SELECT id FROM opportunities WHERE obligation_id = ?)", (sid, oid))
        con.execute("DELETE FROM opportunities WHERE sid = ? AND obligation_id = ?", (sid, oid))
        con.execute("DELETE FROM documents WHERE sid = ? AND id = ?", (sid, o["document_id"]))
        con.execute("DELETE FROM obligations WHERE id = ?", (oid,))
    return {"ok": True}
