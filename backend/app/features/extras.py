"""Tax vault, family, transactions and goals. Family, transactions and goals are sample data."""
from fastapi import APIRouter, Request

from .. import db

router = APIRouter()


@router.get("/tax")
def tax(request: Request):
    with db.connect() as con:
        receipts = db.rows(con, "SELECT * FROM receipts WHERE sid = ? ORDER BY date DESC", request.state.sid)
    return {"year": "Tax year 2026–27",
            "missing": ["Form 130 (earlier Form 16)", "Form 168 (earlier Form 26AS)", "Health insurance premium proof"],
            "receipts": [{**r, "amount": db.rupees(r["amount"])} for r in receipts]}


@router.get("/family")
def family():
    return {"split": [{"label": "Shared", "value": 42500}, {"label": "You", "value": 18300},
                      {"label": "Partner", "value": 14650}],
            "members": [["You", "Sees shared bills and own spending"], ["Partner", "Sees shared bills and own spending"],
                        ["Parent", "Not shared"]]}


@router.get("/transactions")
def transactions():
    t = lambda date, merchant, description, amount, category, **x: dict(
        date=date, merchant=merchant, description=description, amount=amount, category=category,
        account="Sample Bank", **x)
    return [t("2026-12-22", "Sample Grocers", "UPI payment", -2380, "Groceries"),
            t("2026-12-22", "Sample Grocers", "UPI payment", -2380, "Groceries", duplicate=True),
            t("2026-12-20", "Sample Mobile", "Postpaid bill", -599, "Mobile"),
            t("2026-12-18", "City Fuel", "Card payment", -3200, "Fuel"),
            t("2026-12-15", "Apartment Association", "Maintenance", -3500, "Home"),
            t("2026-12-01", "Employer", "Salary", 145000, "Income", type="income")]


@router.get("/goals")
def goals():
    return [{"name": "Emergency fund", "target": 300000, "deposited": 120000, "by": "2027-12-31", "monthly": 15000},
            {"name": "Family trip", "target": 80000, "deposited": 24000, "by": "2027-05-01", "monthly": 14000}]
