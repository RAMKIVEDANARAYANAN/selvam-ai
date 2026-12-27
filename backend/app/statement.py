"""Reads a bank statement, sorts the spending and picks out payments worth questioning. Plain code, no model."""
import csv
import io
import re
import statistics
from collections import defaultdict
from datetime import date, datetime

MAX_ROWS = 5000
CATEGORIES = [  # first match wins
    ("Bank charges", r"charge|chrg|penalty|annual fee|amc fee|return(ed)? fee|min bal|gst on|late fee|bounce"),
    ("Income", r"salary|interest (cr|credit|paid)|dividend|refund|cashback|reversal"),
    ("Investments", r"\bsip\b|mutual|\bamc\b|zerodha|groww|\bnps\b|\bppf\b|recurring dep|\brd\b|fixed dep|\bfd\b|broker"),
    ("Loan EMI", r"\bemi\b|loan"),
    ("Insurance", r"insur|premium|\blic\b"),
    ("Rent and home", r"\brent\b|maintenance|association|society"),
    ("Utilities", r"electric|tangedco|\beb\b|water|\bgas\b|indane|bharat gas"),
    ("Mobile and internet", r"mobile|airtel|jio|broadband|fibre|fiber|recharge|postpaid"),
    ("Subscriptions", r"netflix|prime|hotstar|spotify|youtube|subscription|membership|\bgym\b|fitness|apple\.com|google play"),
    ("Education", r"school|college|tuition|\bfees?\b|academy|course"),
    ("Health", r"pharma|medical|hospital|clinic|apollo|medplus|diagnos|dental"),
    ("Food and dining", r"swiggy|zomato|restaurant|cafe|hotel|bakery|domino|pizza|biryani"),
    ("Groceries", r"grocer|supermarket|mart\b|bigbasket|blinkit|zepto|dairy|vegetable|provision"),
    ("Fuel and travel", r"fuel|petrol|diesel|uber|ola\b|rapido|irctc|metro|fastag|airline|flight"),
    ("Shopping", r"amazon|flipkart|myntra|shopping|store|textile|electronics|reliance"),
    ("Card bill", r"credit card|cc payment|card bill"),
    ("Cash", r"\batm\b|cash wdl|cash withdrawal"),
    ("Transfers", r"upi|neft|imps|rtgs|transfer"),
]
DATE_FORMATS = ("%d/%m/%Y", "%d-%m-%Y", "%Y-%m-%d", "%d-%b-%Y", "%d %b %Y", "%d/%m/%y", "%d-%b-%y", "%d-%m-%y")


def parse_date(text: str) -> date | None:
    for fmt in DATE_FORMATS:
        try:
            return datetime.strptime(text.strip(), fmt).date()
        except ValueError:
            pass
    return None


def number(text) -> float:
    cleaned = re.sub(r"[^\d.\-]", "", str(text or ""))
    try:
        return abs(float(cleaned))
    except ValueError:
        return 0.0


def mask(text: str) -> str:
    """Account, card and phone numbers are never kept."""
    return re.sub(r"\d{6,}", lambda m: "xxxx" + m.group()[-4:], " ".join(str(text).split()))[:120]


def column(header: list[str], *names) -> int | None:
    for i, cell in enumerate(header):
        if any(re.search(n, cell) for n in names):
            return i
    return None


def read_csv(text: str) -> list[dict]:
    """Finds the header row, then reads date, narration and money out or in. Banks lay these out differently."""
    lines = list(csv.reader(io.StringIO(text)))
    for start, row in enumerate(lines[:40]):
        header = [c.strip().lower() for c in row]
        when = column(header, r"date")
        what = column(header, r"narration|description|particular|details|remarks")
        out = column(header, r"withdraw|debit|^dr\b|paid out")
        came = column(header, r"deposit|credit|^cr\b|paid in")
        amount, kind = column(header, r"^amount"), column(header, r"^type$|dr ?/ ?cr|cr ?/ ?dr")
        if when is not None and what is not None and (out is not None or amount is not None):
            break
    else:
        raise ValueError("Could not find the columns. The file needs a date, a description and an amount.")
    found = []
    for row in lines[start + 1:]:
        cell = lambda i: row[i] if i is not None and i < len(row) else ""
        day = parse_date(cell(when))
        if not day:
            continue
        if out is not None:
            debit, credit = number(cell(out)), number(cell(came))
        else:
            value = number(cell(amount))
            is_credit = cell(kind).strip().lower().startswith("c") if kind is not None else not cell(amount).strip().startswith("-")
            debit, credit = (0, value) if is_credit else (value, 0)
        if debit or credit:
            found.append({"date": day, "text": mask(cell(what)), "out": debit, "in": credit})
    return found


def merchant(text: str) -> str:
    """The part of a narration that names who was paid."""
    words = [w for w in re.split(r"[/\-|:*]+", text) if w.strip()]
    skip = r"(?i)^(upi|neft|imps|rtgs|pos|ach|nach|ecs|dr|cr|debit|credit|payment|p2m|p2a|to|by|ref.*|xxxx\d+|\d+|failed|declined)$"
    words = [re.sub(r"(?i)^((upi|pos|ach|failed|declined|intl|neft|imps)\b\s*)+", "", w.strip()) for w in words]
    kept = [w.strip() for w in words if w.strip() and not re.match(skip, w.strip())]
    return (kept[0] if kept else text).strip()[:40].title()


def category(text: str, is_income: bool) -> str:
    low = text.lower()
    for name, pattern in CATEGORIES:
        if re.search(pattern, low):
            if name == "Income" and not is_income:
                continue
            return "Income" if is_income and name != "Transfers" else name
    return "Income" if is_income else "Other"


def money(n) -> str:
    from .fallback import rupees
    return rupees(int(n) if n == int(n) else round(n, 2))


def flag(found, level, kind, title, why, action, t):
    found.append({"id": len(found) + 1, "level": level, "kind": kind, "title": title, "why": why, "action": action,
                  "date": t["date"].isoformat(), "amount": t["out"], "merchant": t["merchant"], "narration": t["text"]})


def suspicious(txns: list[dict]) -> list[dict]:
    """Payments worth a second look. A flag is a question to check, not proof that anything is wrong."""
    found: list[dict] = []
    debits = [t for t in txns if t["out"]]
    seen, flagged = {}, set()
    by_category, visits = defaultdict(list), defaultdict(int)
    for t in debits:
        by_category[t["category"]].append(t["out"])
        visits[t["merchant"]] += 1
    for t in debits:
        day = t["date"].strftime("%d %b %Y")
        key = (t["merchant"], t["out"])
        if key in seen and (t["date"] - seen[key]).days <= 1 and t["category"] not in ("Cash", "Investments"):
            flag(found, "high", "duplicate", f"Charged twice: {t['merchant']}",
                 f"{money(t['out'])} was taken twice within a day, the second time on {day}.",
                 "Check your receipts. If you paid once, ask the merchant for a refund, then raise it with the bank.", t)
            flagged.add(id(t))
        seen[key] = t["date"]
        if re.search(r"(?i)fail|declin|unsuccessful", t["text"]):
            returned = any(c["in"] == t["out"] and 0 <= (c["date"] - t["date"]).days <= 7 for c in txns)
            if not returned:
                flag(found, "high", "failed", f"Failed payment not returned: {t['merchant']}",
                     f"{money(t['out'])} left the account on {day} for a payment marked failed, and no refund of it "
                     "appears in the next 7 days.", "Raise it with your bank quoting the transaction reference.", t)
                flagged.add(id(t))
        if re.search(r"(?i)\bintl\b|international|\busd\b|forex|\beur\b|\bgbp\b", t["text"]):
            flag(found, "high", "foreign", f"Overseas charge: {t['merchant']}",
                 f"{money(t['out'])} on {day} was billed in a foreign currency or from abroad.",
                 "If nobody in the family made it, block the card at once and report it.", t)
            flagged.add(id(t))
        if t["category"] == "Bank charges":
            flag(found, "medium", "fee", f"Bank charge: {money(t['out'])}",
                 f"{t['text']} on {day}.", "Ask the bank what it was for. Charges are often reversed on request.", t)
            flagged.add(id(t))
    for t in debits:
        if id(t) in flagged or t["category"] in ("Investments", "Card bill", "Rent and home"):
            continue
        day, usual = t["date"].strftime("%d %b %Y"), by_category[t["category"]]
        if visits[t["merchant"]] == 1 and t["out"] >= 15000 and t["category"] in ("Transfers", "Other", "Shopping"):
            flag(found, "medium", "new_payee", f"Large payment to a new payee: {t['merchant']}",
                 f"{money(t['out'])} on {day}. This payee appears only once.",
                 "Confirm someone in the family made it.", t)
        elif len(usual) >= 4 and t["out"] >= 5000 and t["out"] > 2.5 * statistics.median(usual):
            flag(found, "medium", "unusual", f"Much higher than usual: {t['merchant']}",
                 f"{money(t['out'])} on {day}. A usual {t['category'].lower()} payment is about "
                 f"{money(round(statistics.median(usual)))}.", "Check the bill behind it.", t)
    return sorted(found, key=lambda f: (f["level"] != "high", f["date"]), reverse=False)


def recurring(txns: list[dict]) -> list[dict]:
    groups = defaultdict(list)
    for t in txns:
        if t["out"] and t["category"] not in ("Cash", "Bank charges"):
            groups[t["merchant"]].append(t)
    found = []
    for name, items in groups.items():
        months = {(t["date"].year, t["date"].month) for t in items}
        typical = statistics.median(t["out"] for t in items)
        if len(months) < 3 or len(items) > len(months) * 1.3:
            continue
        if not all(0.7 * typical <= t["out"] <= 1.5 * typical for t in items):
            continue
        items.sort(key=lambda t: t["date"])
        first, last = items[0]["out"], items[-1]["out"]
        found.append({"merchant": name, "category": items[-1]["category"], "amount": last, "times": len(items),
                      "yearly": round(last * 12), "rose_from": first if last > first * 1.05 else None})
    return sorted(found, key=lambda r: -r["amount"])


def analyse(rows: list[dict]) -> dict:
    if not rows:
        raise ValueError("No transactions were found in this file.")
    if len(rows) > MAX_ROWS:
        raise ValueError(f"The file has more than {MAX_ROWS} transactions.")
    txns = sorted(rows, key=lambda t: t["date"])
    for t in txns:
        t["merchant"] = merchant(t["text"])
        t["category"] = category(t["text"], bool(t["in"]))
    months = sorted({t["date"].strftime("%Y-%m") for t in txns})
    n = len(months)
    spend = [t for t in txns if t["out"] and t["category"] != "Investments"]
    by_category = defaultdict(float)
    for t in spend:
        by_category[t["category"]] += t["out"]
    total = sum(by_category.values())
    income = sum(t["in"] for t in txns)
    invested = sum(t["out"] for t in txns if t["category"] == "Investments")
    flags = suspicious(txns)
    repeats = recurring(txns)
    tips = []
    subs = [r for r in repeats if r["category"] == "Subscriptions"]
    if subs:
        tips.append(f"Subscriptions cost about {money(sum(r['yearly'] for r in subs))} a year. Cancel what nobody uses.")
    for r in repeats:
        if r["rose_from"]:
            tips.append(f"{r['merchant']} rose from {money(r['rose_from'])} to {money(r['amount'])}. Check the plan.")
    if by_category.get("Food and dining"):
        tips.append(f"Eating out and delivery average {money(round(by_category['Food and dining'] / n))} a month. "
                    f"A quarter less would free about {money(round(by_category['Food and dining'] / n / 4, -2))} monthly.")
    if by_category.get("Bank charges"):
        tips.append(f"Bank charges came to {money(round(by_category['Bank charges']))}. Most are avoidable.")
    return {
        "from": txns[0]["date"].isoformat(), "to": txns[-1]["date"].isoformat(), "count": len(txns),
        "months_count": n, "income": round(income), "spending": round(total), "invested": round(invested),
        "average_income": round(income / n), "average_spending": round(total / n),
        "categories": [{"label": k, "value": round(v), "share": round(100 * v / total) if total else 0}
                       for k, v in sorted(by_category.items(), key=lambda x: -x[1])],
        "months": [{"label": datetime.strptime(m, "%Y-%m").strftime("%b %y"),
                    "value": round(sum(t["out"] for t in spend if t["date"].strftime("%Y-%m") == m))} for m in months],
        "recurring": repeats, "flags": flags, "tips": tips,
        "rows": [{"date": t["date"].isoformat(), "merchant": t["merchant"], "text": t["text"], "out": t["out"], "in": t["in"],
                  "category": t["category"]} for t in txns],
    }


def dispute_letter(f: dict) -> str:
    day = date.fromisoformat(f["date"]).strftime("%d %B %Y")
    return (f"To: The Branch Manager / Grievance Officer, [Bank name]\n"
            f"Subject: Dispute of a debit of {money(f['amount'])} on {day}\n\n"
            f"Dear Sir or Madam,\n\nMy account ending [last 4 digits] shows this debit:\n"
            f"  Date: {day}\n  Amount: {money(f['amount'])}\n  Description: {f['narration']}\n\n"
            f"I dispute it because: {f['why']}\n\n"
            f"Please investigate, reverse the amount if it is not due, and send me the complaint reference number "
            f"and your written reply.\n\nYours faithfully,\n[Name]\n[Registered mobile number]\n[Date]")


GUIDE = [
    "Report a payment you did not make to your bank at once; within 3 days matters for your liability.",
    "For online fraud, call 1930 or use cybercrime.gov.in as well.",
    "If the bank does not resolve it within 30 days, complain to the RBI Ombudsman at cms.rbi.org.in. "
    "Check the current time limits there.",
]
