"""The family's transactions, what was spent by category, and monthly budgets.

Transactions come from an uploaded bank statement when there is one, otherwise from the samples.
Expenses the family adds by voice, photo or typing are counted on top."""
import json
import re
from datetime import date

from . import config, db, planner, statement

CATEGORIES = ["Groceries", "Food and dining", "Fuel and travel", "Mobile and internet", "Utilities",
              "Rent and home", "Shopping", "Health", "Education", "Subscriptions", "Other"]
NOT_SPENDING = ("Income", "Investments")
DEFAULT_BUDGETS = {"Groceries": 12000, "Food and dining": 4000, "Fuel and travel": 8000, "Shopping": 5000,
                   "Mobile and internet": 2000}
EARLIER_MONTHS = [48200, 61500, 52900]  # sample totals for the three months before the sample transactions
TAMIL_WORDS = [("Food and dining", r"டீ|காபி|சாப்பாடு|இட்லி|தோசை|உணவு|chai|tea|coffee|idli|dosa|lunch|dinner|breakfast|snack"),
               ("Fuel and travel", r"பெட்ரோல்|டீசல்|ஆட்டோ|பஸ்|auto|bus|cab|train"),
               ("Groceries", r"காய்கறி|மளிகை|பால்|vegetable|milk|rice|fruit"),
               ("Health", r"மருந்து|மருத்துவ|medicine|doctor"),
               ("Education", r"பள்ளி|school|book")]


def sample_rows() -> list[dict]:
    def t(day, merchant, description, amount, category, **more):
        return dict(date=config.sample(day), merchant=merchant, description=description, amount=amount, category=category,
                    account="Sample Bank", **more)

    return [t("2026-12-23", "Swiggy", "UPI payment", -1850, "Food and dining"),
            t("2026-12-22", "Sample Grocers", "UPI payment", -2380, "Groceries"),
            t("2026-12-22", "Sample Grocers", "UPI payment", -2380, "Groceries", duplicate=True),
            t("2026-12-20", "Sample Mobile", "Postpaid bill", -599, "Mobile and internet"),
            t("2026-12-19", "Sample Textiles", "Card payment", -2890, "Shopping"),
            t("2026-12-18", "City Fuel", "Card payment", -3200, "Fuel and travel"),
            t("2026-12-15", "Apartment Association", "Maintenance", -3500, "Rent and home"),
            t("2026-12-14", "Sample Bank A", "Fixed deposit opened", -100000, "Investments"),
            t("2026-12-12", "Sample Grocers", "UPI payment", -4620, "Groceries"),
            t("2026-12-11", "Zomato", "UPI payment", -1640, "Food and dining"),
            t("2026-12-10", "Sample AMC", "SIP, Sample Debt Fund", -2000, "Investments"),
            t("2026-12-10", "NPS Trust (sample)", "NPS Tier I contribution", -5000, "Investments"),
            t("2026-12-09", "Sample Broker", "Bought Sample Technologies shares", -8000, "Investments"),
            t("2026-12-05", "Sample Bank", "SIP debit returned: low balance", -590, "Bank charges"),
            t("2026-12-05", "Sample Bank B", "Recurring deposit instalment", -3000, "Investments"),
            t("2026-12-02", "Sample Bank A", "FD interest", 1650, "Income", type="income"),
            t("2026-12-01", "Employer", "Salary", 145000, "Income", type="income")]


def added(sid: str) -> list[dict]:
    with db.connect() as con:
        rows = db.rows(con, "SELECT * FROM expenses WHERE sid = ? ORDER BY date DESC, id DESC", sid)
    return [{"id": r["id"], "date": r["date"], "merchant": r["merchant"], "description": f"Added by {r['source']}",
             "amount": -db.rupees(r["amount"]), "category": r["category"], "account": "Added by you"} for r in rows]


def transactions(sid: str) -> dict:
    found = planner.statement_of(sid)
    uploaded = found.get("rows") if found else None
    if uploaded:
        rows = [{"date": r["date"], "merchant": r["merchant"], "description": r["text"],
                 "amount": r["in"] or -r["out"], "category": r["category"], "account": "Your statement",
                 **({"type": "income"} if r["in"] else {})} for r in uploaded]
        source = "your uploaded statement"
    else:
        rows, source = sample_rows(), "sample data"
    rows = sorted(added(sid) + rows, key=lambda r: r["date"], reverse=True)
    return {"source": source, "rows": rows[:500], "total": len(rows)}


def months_before(first: date, back: int) -> date:
    """The first day of the month that many months before."""
    year, month = divmod(first.month - 1 - back, 12)
    return date(first.year + year, month + 1, 1)


def spending(sid: str) -> dict:
    """The latest month by category, and the months leading to it."""
    data = transactions(sid)
    found = planner.statement_of(sid) if data["source"] != "sample data" else None
    month = max([r["date"][:7] for r in data["rows"]] or [config.DEMO_TODAY[:7]])
    every = added(sid) + (sample_rows() if not found else
                          [{"date": r["date"], "amount": r["in"] or -r["out"], "category": r["category"]} for r in found["rows"]])
    by_month: dict[str, float] = {}
    by_category: dict[str, float] = {}
    for r in every:
        if r["amount"] >= 0 or r["category"] in NOT_SPENDING:
            continue
        key = r["date"][:7]
        by_month[key] = by_month.get(key, 0) - r["amount"]
        if key == month:
            by_category[r["category"]] = by_category.get(r["category"], 0) - r["amount"]
    label = lambda m: date.fromisoformat(m + "-01").strftime("%b")
    trend = [{"label": label(m), "value": round(v)} for m, v in sorted(by_month.items())[-6:]]
    if not found:
        first = date.fromisoformat(min(r["date"] for r in sample_rows())[:7] + "-01")
        earlier = [{"label": months_before(first, back).strftime("%b"), "value": value}
                   for back, value in zip((3, 2, 1), EARLIER_MONTHS)]
        trend = (earlier + trend)[-6:]
    return {"source": data["source"], "month": date.fromisoformat(month + "-01").strftime("%b %Y"),
            "total": round(by_month.get(month, 0)),
            "categories": [{"label": k, "value": round(v)} for k, v in sorted(by_category.items(), key=lambda x: -x[1])],
            "months": trend}


def limits_of(sid: str) -> dict:
    with db.connect() as con:
        row = db.one(con, "SELECT data FROM budgets WHERE sid = ?", sid)
    return json.loads(row["data"]) if row else dict(DEFAULT_BUDGETS)


def budgets(sid: str) -> dict:
    spent = spending(sid)
    used = {c["label"]: c["value"] for c in spent["categories"]}
    rows = []
    for category, limit in limits_of(sid).items():
        amount = used.get(category, 0)
        percent = round(100 * amount / limit)
        rows.append({"category": category, "limit": limit, "spent": amount, "left": limit - amount, "percent": percent,
                     "state": "over" if percent > 100 else "close" if percent >= 80 else "fine"})
    rows.sort(key=lambda r: -r["percent"])
    return {"month": spent["month"], "source": spent["source"], "budgets": rows,
            "alerts": [r for r in rows if r["state"] != "fine"], "categories": CATEGORIES}


def guess(text: str) -> dict:
    """Reads an expense without the model: the first figure is the amount and the words give the category."""
    amount = re.search(r"\d[\d,]*(?:\.\d+)?", text)
    category = next((name for name, pattern in TAMIL_WORDS if re.search(pattern, text, re.I)), None)
    if not category:
        category = statement.category(text, False)
    merchant = re.sub(r"(?i)\d[\d,]*(\.\d+)?|₹|\brs\.?\b|\brupees?\b|ரூபாய்|ரூ\.?|\b(spent|paid|for|on|at|to)\b", " ", text)
    return {"amount": float(amount.group().replace(",", "")) if amount else None,
            "merchant": " ".join(merchant.split()).strip(" .,-")[:60] or "Expense",
            "category": category if category in CATEGORIES else "Other"}
