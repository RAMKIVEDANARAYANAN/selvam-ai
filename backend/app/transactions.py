"""The household's transactions: sample ones, plus the expenses this visitor added."""
from . import db

CATEGORIES = {
    "Groceries": "vegetables, fruit, milk, rice and other household provisions",
    "Food": "meals, tea, snacks and restaurants",
    "Fuel": "petrol, diesel or gas for a vehicle",
    "Transport": "bus, train, auto or taxi fares",
    "Mobile": "phone recharge, phone bill or internet",
    "Home": "rent, maintenance, electricity, water and household items",
    "Health": "medicines, doctor and hospital",
    "Education": "school or college fees, books and classes",
    "Other": "anything else",
}


def sample():
    t = lambda date, merchant, description, amount, category, **x: dict(
        date=date, merchant=merchant, description=description, amount=amount, category=category,
        account="Sample Bank", **x)
    return [t("2026-12-22", "Sample Grocers", "UPI payment", -2380, "Groceries"),
            t("2026-12-22", "Sample Grocers", "UPI payment", -2380, "Groceries", duplicate=True),
            t("2026-12-20", "Sample Mobile", "Postpaid bill", -599, "Mobile"),
            t("2026-12-18", "City Fuel", "Card payment", -3200, "Fuel"),
            t("2026-12-15", "Apartment Association", "Maintenance", -3500, "Home"),
            t("2026-12-01", "Employer", "Salary", 145000, "Income", type="income")]


def all_for(sid):
    with db.connect() as con:
        mine = db.rows(con, "SELECT * FROM expenses WHERE sid = ? ORDER BY id DESC", sid)
    added = [{"date": e["date"], "merchant": e["text"], "description": "Added by you", "account": "Cash",
              "amount": -db.rupees(e["amount"]), "category": e["category"]} for e in mine]
    return added + sample()
