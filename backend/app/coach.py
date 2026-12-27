"""Safe-to-save, what-if scenarios, payment reminders and small-amount nudges. All arithmetic is here, not in a model.

Income, everyday spending and the emergency money are sample figures, like the rest of the household."""
from datetime import date

from . import config, db, invest
from .fallback import rupees

SALARY = 145000
EVERYDAY = 42000          # groceries, fuel, school and home: a sample monthly average, bills not included
BUFFER_PERCENT = 10       # of salary, always left in the account
EMERGENCY_FUND = 120000   # the deposited part of the emergency goal
DEPOSIT = 103650          # the fixed deposit, which can be broken early with a penalty


def unpaid(con, sid, days: int) -> list[dict]:
    today = date.fromisoformat(config.DEMO_TODAY)
    found = []
    for bill in db.rows(con, "SELECT * FROM obligations WHERE sid = ? AND status = 'unpaid' ORDER BY due", sid):
        left = (date.fromisoformat(bill["due"]) - today).days
        if 0 <= left <= days:
            found.append({"id": bill["id"], "title": bill["title"], "amount": db.rupees(bill["amount"]),
                          "due": bill["due"], "days": left,
                          "late_fee": db.rupees(bill["late_fee"]) if bill["late_fee"] else None})
    return found


def safe_to_save(sid: str) -> dict:
    """What is left of a month's salary after bills, monthly investments, living costs and a cushion."""
    with db.connect() as con:
        bills = sum(b["amount"] for b in unpaid(con, sid, 30))
    sips = sum(s["amount"] for s in invest.SIPS)
    buffer = SALARY * BUFFER_PERCENT // 100
    left = round(SALARY - bills - sips - EVERYDAY - buffer, 2)
    return {"income": SALARY, "safe": max(0, int(left // 100 * 100)), "short": max(0, round(-left, 2)),
            "lines": [{"key": "bills", "label": "Bills due in 30 days", "amount": bills},
                      {"key": "sips", "label": "SIPs, RD and NPS", "amount": sips},
                      {"key": "everyday", "label": "Everyday spending", "amount": EVERYDAY},
                      {"key": "buffer", "label": "Cash cushion to keep", "amount": buffer}]}


def what_if(sid: str, months_without_salary: int, extra_monthly: float, one_time: float) -> dict:
    base = safe_to_save(sid)
    line = {x["key"]: x["amount"] for x in base["lines"]}
    essentials = round(line["bills"] + line["everyday"] + extra_monthly, 2)
    cushion = EMERGENCY_FUND + DEPOSIT
    needed = round(essentials * months_without_salary + one_time, 2)
    spare = base["income"] - sum(line.values()) - extra_monthly   # while the salary is still coming
    actions = []
    if months_without_salary:
        left = round(cushion - needed, 2)
        if line["sips"]:
            actions.append(f"Ask to pause the SIPs before their dates. That keeps {rupees(line['sips'])} a month "
                           "and avoids bounce charges.")
        actions.append("Pay essential bills first: electricity, rent or maintenance, school and insurance.")
        actions.append("Your emergency money covers this." if left >= 0 else
                       f"You would be short by about {rupees(-left)}. Cut everyday spending early and avoid card debt.")
    else:
        left = round(cushion - one_time, 2)
        if spare < 0:
            actions.append(f"Each month you would be short by {rupees(round(-spare))}. Lower everyday spending "
                           "or pause a SIP before its date.")
        else:
            actions.append(f"You could still set aside about {rupees(int(spare // 100 * 100))} a month.")
            if one_time:
                actions.append(f"Refilling the emergency money would take about {int(-(-one_time // max(spare, 1)))} "
                               "months at that pace.")
    return {"essentials": essentials, "cushion": cushion, "needed": needed, "left": left,
            "lasts_months": round(max(0, cushion - one_time) / essentials, 1) if essentials else None,
            "monthly_spare": int(spare // 100 * 100), "actions": actions}


# Minimums differ between funds and change over time, so every card says "some" and asks the reader to check.
NUDGES = [
    {"id": "jar", "amount": 100,
     "title": ["Got ₹100? That is a chai and idli", "₹100 இருக்கா? ஒரு டீயும் இட்லியும்"],
     "text": ["Set it aside today. ₹100 a day is about ₹3,000 a month for your emergency fund.",
              "இன்று எடுத்து வையுங்கள். தினமும் ₹100 என்றால் மாதம் சுமார் ₹3,000."]},
    {"id": "gold", "amount": 100,
     "title": ["Gold for the price of chai and idli", "டீ, இட்லி செலவில் தங்கம்"],
     "text": ["Some gold mutual funds accept ₹100. No need to wait until you can buy a coin.",
              "சில gold mutual fund-கள் ₹100 முதல் ஏற்கின்றன."]},
    {"id": "nifty50", "amount": 30,
     "title": ["India's top 50 companies for under ₹30", "₹30-க்குள் இந்தியாவின் முதல் 50 நிறுவனங்கள்"],
     "text": ["One unit of some Nifty 50 ETFs costs less than ₹30. You need a demat account, and charges may apply.",
              "சில Nifty 50 ETF unit ஒன்று ₹30-க்கும் குறைவு. Demat account தேவை; கட்டணங்கள் உண்டு."]},
    {"id": "nifty500", "amount": 100,
     "title": ["500 companies with ₹100 a month", "மாதம் ₹100-ல் 500 நிறுவனங்கள்"],
     "text": ["Some Nifty 500 index funds start a SIP at ₹100. Others ask for ₹500 or more.",
              "சில Nifty 500 index fund SIP ₹100-ல் தொடங்கும். சில ₹500 கேட்கும்."]},
]
NOTE = ["General information, not advice from a SEBI-registered adviser. Keep emergency money first. "
        "Values can fall, and minimums change, so check before you invest.",
        "இது பொதுத் தகவல் மட்டும்; SEBI பதிவு பெற்ற ஆலோசனை அல்ல. விலை குறையலாம்; முதலீட்டுக்கு முன் சரிபாருங்கள்."]


def reminders(sid: str) -> dict:
    """What a pop-up should warn about: bills whose last date is within a week, and missed SIPs."""
    with db.connect() as con:
        bills = unpaid(con, sid, 7)
    return {"bills": bills, "sips": invest.alerts()}
