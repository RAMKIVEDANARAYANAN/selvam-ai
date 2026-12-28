from datetime import date, timedelta

from fastapi import APIRouter, Request

from .. import config, db, seed

router = APIRouter()


def obligation_json(o):
    return {**o, "amount": db.rupees(o["amount"]), "lateFee": db.rupees(o["late_fee"])}


def opportunity_json(o):
    return {**o, **{k: db.rupees(o[k]) for k in ("current", "alternative", "saving")}}


@router.get("/home")
def home(request: Request):
    sid = request.state.sid
    with db.connect() as con:
        obligations = db.rows(con, "SELECT * FROM obligations WHERE sid = ? ORDER BY due", sid)
        opportunities = db.rows(con, "SELECT * FROM opportunities WHERE sid = ? AND state != 'dismissed' ORDER BY saving DESC", sid)
    horizon = (date.fromisoformat(config.DEMO_TODAY) + timedelta(days=30)).isoformat()
    due = sum(o["amount"] for o in obligations if o["status"] != "verified" and o["due"] <= horizon)
    # Monthly and one-time savings are never added together, nor are different states.
    once = [o for o in opportunities if not o["per"]]
    monthly = [o for o in opportunities if o["per"] == "month" and o["state"] != "verified"]
    return {
        "today": config.DEMO_TODAY,
        "available": seed.BALANCE - db.rupees(due),
        "potential": db.rupees(sum(o["saving"] for o in once if o["state"] != "verified")),
        "potential_monthly": db.rupees(sum(o["saving"] for o in monthly)),
        "verified": db.rupees(sum(o["saving"] for o in once if o["state"] == "verified")),
        "obligations": [obligation_json(o) for o in obligations],
        "opportunities": [opportunity_json(o) for o in opportunities],
    }


@router.post("/reset")
def reset(request: Request):
    sid = request.state.sid
    with db.connect() as con:
        for table in ("documents", "obligations", "opportunities", "events", "receipts", "subscribers", "reminded", "plans", "statements", "budgets", "expenses", "smart"):
            con.execute(f"DELETE FROM {table} WHERE sid = ?", (sid,))
        seed.seed(con, sid)
    return {"ok": True}
