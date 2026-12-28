"""Tax vault, family and goals. Family and goals are sample data."""
from datetime import date

from fastapi import APIRouter, Request

from .. import config, db

router = APIRouter()


@router.get("/tax")
def tax(request: Request):
    with db.connect() as con:
        receipts = db.rows(con, "SELECT * FROM receipts WHERE sid = ? ORDER BY date DESC", request.state.sid)
    today = date.fromisoformat(config.DEMO_TODAY)
    start = today.year if today.month >= 4 else today.year - 1  # the tax year runs April to March
    end = date(start + 1, 3, 31)
    return {"year": f"Tax year {start}–{(start + 1) % 100:02d}", "days_left": (end - today).days,
            "ends": end.isoformat(),
            "missing": ["Form 130 (earlier Form 16)", "Form 168 (earlier Form 26AS)", "Health insurance premium proof"],
            "receipts": [{**r, "amount": db.rupees(r["amount"])} for r in receipts]}


@router.get("/family")
def family():
    return {"split": [{"label": "Shared", "value": 42500}, {"label": "You", "value": 18300},
                      {"label": "Partner", "value": 14650}],
            "members": [["You", "Sees shared bills and own spending"], ["Partner", "Sees shared bills and own spending"],
                        ["Parent", "Not shared"]]}


@router.get("/goals")
def goals():
    return [{"name": "Emergency fund", "target": 300000, "deposited": 120000, "by": config.sample("2027-12-31"), "monthly": 15000},
            {"name": "Family trip", "target": 80000, "deposited": 24000, "by": config.sample("2027-05-01"), "monthly": 14000}]
