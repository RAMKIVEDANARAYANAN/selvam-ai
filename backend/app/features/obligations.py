from fastapi import APIRouter, HTTPException, Request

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
