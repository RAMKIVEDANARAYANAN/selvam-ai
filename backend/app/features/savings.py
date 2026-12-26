import json

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from .. import calc, config, db
from .home import opportunity_json

router = APIRouter()


def find(con, oid, sid):
    o = db.one(con, "SELECT * FROM opportunities WHERE id = ? AND sid = ?", oid, sid)
    if not o:
        raise HTTPException(404, "Saving not found")
    return o


@router.get("/opportunities/{oid}")
def detail(oid: int, request: Request):
    with db.connect() as con:
        o = find(con, oid, request.state.sid)
        events = db.rows(con, "SELECT at, title, note FROM events WHERE opportunity_id = ? ORDER BY id", oid)
    return {"opportunity": opportunity_json(o), "events": events,
            "instalments": json.loads(o["instalments"] or "[]")}


class Assumptions(BaseModel):
    fee: float = Field(gt=0, le=1e9)
    discount: float = Field(ge=0, lt=100)
    rate: float = Field(7, ge=0, le=100)
    tax: float = Field(31.2, ge=0, le=100)
    cost: float = Field(0, ge=0, le=1e9)
    payOn: str
    instalments: list[str] = Field(min_length=1, max_length=24)


@router.post("/decisions/compare")
def compare(a: Assumptions):
    try:
        return calc.compare_fee(a.fee, a.discount, a.rate, a.tax, a.cost, a.payOn, a.instalments)
    except ValueError as e:
        raise HTTPException(422, str(e))


def move(request, oid, from_state, to_state, title, note):
    with db.connect() as con:
        find(con, oid, request.state.sid)
        changed = con.execute("UPDATE opportunities SET state = ? WHERE id = ? AND state = ?",
                              (to_state, oid, from_state)).rowcount
        if not changed:
            raise HTTPException(409, "That step is not available for this saving.")
        db.insert(con, "events", sid=request.state.sid, opportunity_id=oid, at=config.DEMO_TODAY,
                  title=title, note=note)
    return {"state": to_state}


@router.post("/opportunities/{oid}/approve")
def approve(oid: int, request: Request):
    return move(request, oid, "potential", "approved", "You approved the plan", "Nothing has been paid yet.")


@router.post("/opportunities/{oid}/start")
def start(oid: int, request: Request):
    return move(request, oid, "approved", "progress", "You started the payment",
                "Waiting for the receipt. Nothing is counted as saved.")


@router.post("/opportunities/{oid}/dismiss")
def dismiss(oid: int, request: Request):
    return move(request, oid, "potential", "dismissed", "You dismissed this", "It is no longer counted.")
