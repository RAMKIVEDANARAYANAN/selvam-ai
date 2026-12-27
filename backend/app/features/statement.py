"""Upload a bank statement, see where the money goes and what to question. The file itself is not kept."""
import json
import logging

from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile

from .. import db, limits, planner, sarvam, statement, trace

router = APIRouter()
log = logging.getLogger("selvam")
MAX_BYTES = 2 * 1024 * 1024
IMAGES = {".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg"}


def with_letters(found: dict | None):
    if found:
        found.pop("rows", None)  # the Transactions screen asks for these itself
        found["flags"] = [{**f, "letter": statement.dispute_letter(f)} for f in found["flags"]]
    return {"analysis": found, "guide": statement.GUIDE}


@router.get("/statement")
def read(request: Request):
    return with_letters(planner.statement_of(request.state.sid))


def from_scan(sid: str, name: str, data: bytes, mime: str) -> list[dict]:
    """A PDF or photo goes to Sarvam Vision, which returns the rows."""
    with trace.start("statement", sid, f"Read {name}") as t, trace.span("Read statement", "tool", name) as step:
        rows = sarvam.extract_statement(name, data, mime)
        t.answer = step["summary"] = f"Sarvam Vision read {len(rows)} rows"
    found = []
    for r in rows:
        day = statement.parse_date(str(r.get("date", "")))
        out, came = statement.number(r.get("debit")), statement.number(r.get("credit"))
        if day and (out or came):
            found.append({"date": day, "text": statement.mask(r.get("description", "")), "out": out, "in": came})
    return found


@router.post("/statement", dependencies=[Depends(limits.ai_call)])
def upload(file: UploadFile, request: Request):
    sid = request.state.sid
    name = (file.filename or "statement.csv")[:120]
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "The file is larger than 2 MB.")
    ending = "." + name.lower().rsplit(".", 1)[-1]
    try:
        if ending == ".csv":
            rows = statement.read_csv(data.decode("utf-8-sig", errors="replace"))
        elif ending in IMAGES:
            rows = from_scan(sid, name, data, IMAGES[ending])
        else:
            raise HTTPException(415, "Upload a CSV, PDF, PNG or JPG statement.")
        found = statement.analyse(rows)
    except ValueError as e:
        raise HTTPException(422, str(e))
    except HTTPException:
        raise
    except Exception:
        log.exception("Statement could not be read")
        raise HTTPException(502, "The statement could not be read just now. A CSV export from your bank always works.")
    with db.connect() as con:
        con.execute("DELETE FROM statements WHERE sid = ?", (sid,))
        con.execute("INSERT INTO statements (sid, data) VALUES (?, ?)", (sid, json.dumps(found)))
    return with_letters(found)


@router.delete("/statement")
def forget(request: Request):
    with db.connect() as con:
        con.execute("DELETE FROM statements WHERE sid = ?", (request.state.sid,))
    return with_letters(None)
