"""Save smarter: card points, scam and EMI checks, loan prepayment, avoidable spending and things to keep track of.

Plain code, no model. Card terms, tariffs and rates are sample figures or what the family typed in."""
import calendar
import json
import math
import re
from collections import defaultdict
from datetime import date, timedelta

from . import coach, config, db, planner, seed
from .fallback import rupees

SPEND_KINDS = ["fees", "groceries", "fuel", "travel", "other"]
EMI_RATE = 15  # assumed yearly interest behind a "no-cost" EMI
CARDS = [
    {"id": "everyday", "name": "Sample Everyday Card", "points": 12400, "expiry": "2027-01-31",
     "cashback_value": 0.25, "travel_value": 0.5, "annual_fee": 500, "yearly_rewards": 2400,
     "earn": {"fees": 0.5, "groceries": 2, "fuel": 1, "travel": 1, "other": 1},
     "lounge_visits": 0, "travel_insurance": False, "fuel_waiver": True, "forex_markup": 3.5},
    {"id": "travel", "name": "Sample Travel Card", "points": 8200, "expiry": "2027-11-30",
     "cashback_value": 0.2, "travel_value": 0.8, "annual_fee": 1500, "yearly_rewards": 3200,
     "earn": {"fees": 1, "groceries": 0.5, "fuel": 0, "travel": 4, "other": 1},
     "lounge_visits": 4, "travel_insurance": True, "fuel_waiver": False, "forex_markup": 2.0},
]
POT = [
    {"id": "insurance", "name": "Vehicle insurance", "amount": 9600, "due": "2027-03-15"},
    {"id": "pongal", "name": "Pongal", "amount": 8000, "due": "2027-01-14"},
    {"id": "diwali", "name": "Diwali", "amount": 25000, "due": "2027-11-05"},
    {"id": "school", "name": "School books and uniform", "amount": 12000, "due": "2027-06-01"},
]
WARRANTIES = [
    {"id": "mixer", "name": "Mixer grinder", "shop": "Sample Electricals", "bought": "2026-12-20",
     "return_days": 7, "warranty_months": 24},
    {"id": "fridge", "name": "Refrigerator", "shop": "Sample Appliances", "bought": "2026-02-10",
     "return_days": 0, "warranty_months": 12},
]
FORGOTTEN = [
    {"id": "bank", "title": "Old bank deposits", "where": "RBI's UDGAM portal", "url": "https://udgam.rbi.org.in",
     "how": "Search with the name and PAN, date of birth or address of each family member, including elders."},
    {"id": "pf", "title": "Old PF accounts", "where": "EPFO member portal", "url": "https://www.epfindia.gov.in",
     "how": "List every past employer, then check that each PF account was moved to the current one."},
    {"id": "insurance", "title": "Unclaimed insurance", "where": "Each insurer's website",
     "url": "https://bimabharosa.irdai.gov.in",
     "how": "Insurers list unclaimed amounts on their websites. Look up old policies of parents and grandparents."},
    {"id": "shares", "title": "Unclaimed shares and dividends", "where": "IEPF Authority", "url": "https://www.iepf.gov.in",
     "how": "Dividends not claimed for seven years, and their shares, move here. They can be claimed back."},
]


# ---------- what the family has stored ----------

# Made-up prices, shown until the family enters its own.
OFFERS = [
    {"id": "a", "store": "Sample Store A", "price": 131900, "discount": 0, "cashback": 0, "exchange": 0,
     "delivery": 0, "emi_months": 0, "emi_fee": 0},
    {"id": "b", "store": "Sample Store B", "price": 134900, "discount": 5000, "cashback": 0, "exchange": 0,
     "delivery": 0, "emi_months": 6, "emi_fee": 199},
    {"id": "c", "store": "Sample Store C", "price": 133900, "discount": 0, "cashback": 2000, "exchange": 0,
     "delivery": 99, "emi_months": 0, "emi_fee": 0},
]


def load(sid: str) -> dict:
    with db.connect() as con:
        row = db.one(con, "SELECT data FROM smart WHERE sid = ?", sid)
    if row:
        return json.loads(row["data"])
    cards = [{**c, "expiry": config.sample(c["expiry"])} for c in CARDS]
    warranties = [{**w, "bought": config.sample(w["bought"])} for w in WARRANTIES]
    return json.loads(json.dumps({"cards": cards, "pot": POT, "warranties": warranties, "found": {}}))


def save(sid: str, data: dict):
    with db.connect() as con:
        con.execute("DELETE FROM smart WHERE sid = ?", (sid,))
        con.execute("INSERT INTO smart (sid, data) VALUES (?, ?)", (sid, json.dumps(data)))


def today() -> date:
    return date.fromisoformat(config.DEMO_TODAY)


def days_to(iso: str) -> int:
    return (date.fromisoformat(iso) - today()).days


def add_months(day: date, months: int) -> date:
    y, m = divmod(day.month - 1 + months, 12)
    y, m = day.year + y, m + 1
    return date(y, m, min(day.day, calendar.monthrange(y, m)[1]))


# ---------- card points and perks ----------

def card_view(card: dict) -> dict:
    left = days_to(card["expiry"]) if card.get("expiry") else None
    live = left is None or left >= 0
    points = card["points"] if live else 0
    cashback = round(points * card["cashback_value"])
    travel = round(points * card["travel_value"])
    perks = []
    if card.get("lounge_visits"):
        perks.append(f"{card['lounge_visits']} airport lounge visits a year. Check the spending condition.")
    if card.get("travel_insurance"):
        perks.append("Travel insurance comes with the card. Read what it covers before buying another.")
    if card.get("fuel_waiver"):
        perks.append("Fuel surcharge is waived, usually within an amount range.")
    if card.get("forex_markup"):
        perks.append(f"Spending abroad costs {card['forex_markup']:g}% extra on this card.")
    net = round(card.get("yearly_rewards", 0) - card.get("annual_fee", 0))
    return {**card, "days_left": left, "expired": not live, "cashback": cashback, "travel": travel,
            "best": "travel" if travel > cashback else "cashback", "perks": perks, "net": net,
            "fee_note": f"Rewards beat the annual fee by {rupees(net)} a year." if net >= 0 else
                        f"The annual fee is {rupees(-net)} more than the rewards. Ask for a waiver or a free card."}


def which_card(cards: list[dict]) -> list[dict]:
    found = []
    for kind in SPEND_KINDS:
        best = max(cards, key=lambda c: c["earn"].get(kind, 0), default=None)
        if best and best["earn"].get(kind, 0) > 0:
            found.append({"id": kind, "kind": kind, "card": best["name"], "percent": best["earn"][kind]})
    return found


def trip_link(sid: str, value: float) -> dict | None:
    """What the points would do for the foreign trip goal. The goal itself is not changed until they are used."""
    goal = next((g for g in planner.load(sid)["goals"] if g["id"] == "trip"), None)
    if not goal:
        return None
    h = planner.horizon(goal["years"])
    months = max(1, round(goal["years"] * 12))
    step = planner.STEP_UP if goal["years"] > 3 else 0
    target = planner.future(goal["cost"], goal["inflation"], goal["years"])
    before = planner.needed_monthly(target, goal["saved"], h["rate"], months, step)
    after = planner.needed_monthly(target, goal["saved"] + value, h["rate"], months, step)
    return {"name": goal["name"], "points_value": round(value), "before": before, "after": after,
            "less": before - after}


def card_warning(sid: str, cards: list[dict]) -> str | None:
    with db.connect() as con:
        row = db.one(con, "SELECT SUM(amount) AS n FROM obligations WHERE sid = ? AND type = 'card' "
                          "AND status = 'unpaid'", sid)
    due = db.rupees(int(row["n"])) if row and row["n"] else 0
    if not due:
        return None
    interest = round(due * 0.035)
    worth = sum(max(c["cashback"], c["travel"]) for c in cards)
    return (f"Pay the card bill of {rupees(due)} in full. Carried forward at about 3.5% a month (a typical rate, "
            f"check yours), it costs about {rupees(interest)} every month. All your points are worth {rupees(worth)}.")


def cards_view(sid: str, data: dict) -> dict:
    cards = [card_view(c) for c in data["cards"]]
    travel = sum(max(c["travel"], c["cashback"]) for c in cards)
    return {"cards": cards, "which": which_card(data["cards"]), "trip": trip_link(sid, travel),
            "warning": card_warning(sid, cards)}


# ---------- scam check ----------

SCAM_SIGNS = [
    ("otp", r"(share|send|tell|provide|enter|reply|type)\b.{0,30}\b(otp|pin|cvv|password)\b"
            r"|\b(otp|pin|cvv)\b.{0,30}(share|send|sollunga|anuppunga|bhej|batay)"
            r"|(OTP|PIN).{0,30}(சொல்லுங்கள்|அனுப்பு|பகிர)",
     "Asks for an OTP, PIN, CVV or password. A real bank or office never asks for these."),
    ("link", r"(https?://|www\.)\S+|\b(bit\.ly|tinyurl|t\.co|wa\.me)\b|click (here|the link|below)",
     "Has a link to tap. Open the bank or provider's own app instead."),
    ("hurry", r"urgent|immediately|within \d+ ?(hours?|hrs?|minutes?|mins?)|today only|\btonight\b|last chance"
              r"|expire[sd]? today|udane|turant|உடனே|உடனடியாக|तुरंत",
     "Pushes you to act in a hurry."),
    ("threat", r"(block|suspend|deactivat|disconnect|freez|terminat)\w*|legal action|arrest|police case|penalty will"
               r"|துண்டிக்கப்படும்|முடக்க",
     "Threatens to block, cut off or take action."),
    ("kyc", r"\bkyc\b|pan (card )?(update|link)|aadhaar (update|link|verify)",
     "Asks to update KYC, PAN or Aadhaar through a message."),
    ("prize", r"lottery|jackpot|you (have )?won|winner|prize|lucky draw|free gift|reward points.{0,30}(expir|redeem)"
              r"|பரிசு|लॉटरी",
     "Offers a prize, lottery or points that are about to lapse."),
    ("app", r"anydesk|teamviewer|quick ?support|\.apk\b|install (this|the) app|screen ?shar",
     "Asks you to install an app or share your screen."),
    ("receive", r"(scan|enter (your )?(upi )?pin|approve|accept).{0,40}(receive|refund|cashback|get (the )?money)",
     "Says a PIN or scan is needed to receive money. Receiving money never needs your PIN."),
    ("arrest", r"digital arrest|\bcbi\b|customs|narcotics|parcel.{0,30}(seized|held|illegal)|money laundering",
     "Claims to be police, customs or an agency. There is no such thing as a digital arrest."),
    ("returns", r"guaranteed (returns?|profit|income)|double your money|earn ₹?\s?\d[\d,]* (daily|per day|a day)"
                r"|work from home.{0,40}(earn|₹|rs)",
     "Promises easy or guaranteed money."),
]
WARNING_ONLY = re.compile(r"(?i)(do not|don't|never|no need to)\s+(share|send|tell|provide|enter)[^.!\n]*[.!]?")


def scam_signs(text: str) -> list[dict]:
    """Looks for common warning signs. Finding none does not make a message safe."""
    cleaned = WARNING_ONLY.sub(" ", text)  # "never share your OTP" is advice, not a request
    return [{"id": key, "text": why} for key, pattern, why in SCAM_SIGNS if re.search(pattern, cleaned, re.I)]


def scam_result(signs: list[dict]) -> dict:
    if len(signs) >= 2:
        level, verdict = "high", "Very likely a trick. Do not reply, tap or pay."
    elif signs:
        level, verdict = "medium", "Be careful. Check with the organisation on a number you already know."
    else:
        level, verdict = "unknown", ("No common warning sign was found. That does not make it safe: "
                                     "check on a number you already know before paying.")
    return {"level": level, "verdict": verdict, "signs": signs,
            "help": "If money has gone, call 1930 at once and report it at cybercrime.gov.in."}


# ---------- calculators ----------

def instalment(principal: float, yearly_rate: float, months: int) -> float:
    r = yearly_rate / 1200
    return principal / months if not r else principal * r / (1 - (1 + r) ** -months)


def emi_check(price, cash_discount, months, fee, rate, savings_rate) -> dict:
    """The usual no-cost EMI: the interest is taken off the price, the bank charges it back, and GST falls on it."""
    each, r = price / months, rate / 1200
    principal = price if not r else each * (1 - (1 + r) ** -months) / r
    interest = price - principal
    gst, fee_all = interest * 0.18, fee * 1.18
    total = price + gst + fee_all
    cash = price - cash_discount
    held = sum(max(0, cash - each * m) for m in range(months)) * savings_rate / 1200
    extra = total - cash - held
    return {"monthly": round(each, 2), "interest": round(interest, 2), "gst": round(gst, 2), "fee": round(fee_all, 2),
            "emi_total": round(total, 2), "cash_total": round(cash, 2), "earned": round(held, 2),
            "extra": round(extra, 2),
            "verdict": f"Paying now is cheaper by about {rupees(round(extra))}." if extra > 0 else
                       f"The EMI works out cheaper by about {rupees(round(-extra))}."}


def amortise(balance: float, rate: float, payment: float) -> tuple[int, float]:
    r, months, interest = rate / 1200, 0, 0.0
    while balance > 0.5 and months < 1200:
        charge = balance * r
        interest += charge
        balance -= min(balance, payment - charge)
        months += 1
    return months, interest


def prepayment(outstanding, rate, months, extra_monthly, lump_sum) -> dict:
    emi = instalment(outstanding, rate, months)
    base_months, base_interest = amortise(outstanding, rate, emi)
    new_months, new_interest = amortise(max(0, outstanding - lump_sum), rate, emi + extra_monthly)
    return {"emi": round(emi, 2), "months": base_months, "interest": round(base_interest),
            "new_months": new_months, "new_interest": round(new_interest),
            "months_saved": base_months - new_months, "interest_saved": round(base_interest - new_interest),
            "note": "Keep the emergency money first. Check whether your lender charges for paying early."}


SAMPLE_SLABS = [[100, 0], [200, 2.35], [400, 4.7], [500, 6.3], [None, 8.4]]


def slab_cost(units: float, slabs: list) -> float:
    cost, start = 0.0, 0.0
    for upto, price in slabs:
        end = units if upto is None else min(units, upto)
        cost += max(0, end - start) * price
        if upto is None or units <= upto:
            break
        start = upto
    return cost


def power(units, days, cycle, slabs=None) -> dict:
    slabs = slabs or SAMPLE_SLABS
    projected = units / days * cycle
    below = [upto for upto, _ in slabs if upto is not None and upto < projected]
    found = {"used": round(units), "projected": round(projected), "cost": round(slab_cost(projected, slabs)), "slabs": slabs,
             "cut": None, "saving": None, "advice": "You are in the lowest slab. Nothing to change."}
    if not below:
        return found
    edge = below[-1]
    cut = math.ceil(projected - edge)
    saving = round(slab_cost(projected, slabs) - slab_cost(edge, slabs))
    left, per_day_now = cycle - days, units / days
    if units >= edge or not left:
        found["advice"] = f"You have already crossed {edge} units. Use the lower figure as next cycle's aim."
    else:
        found.update(cut=cut, saving=saving, advice=(
            f"Use about {round((edge - units) / left, 1)} units a day instead of {round(per_day_now, 1)} to stay "
            f"within {edge} units and save about {rupees(saving)}."))
    return found


# ---------- yearly expense pot, warranties and forgotten money ----------

def pot_view(items: list[dict]) -> dict:
    now, found = today(), []
    for item in items:
        due = date.fromisoformat(item["due"])
        while due < now:
            due = add_months(due, 12)
        months = max(1, (due.year - now.year) * 12 + due.month - now.month)
        found.append({**item, "due": due.isoformat(), "months": months,
                      "monthly": int(-(-item["amount"] // months))})
    found.sort(key=lambda i: i["due"])
    total = sum(i["amount"] for i in found)
    return {"items": found, "yearly": round(total), "monthly": int(-(-total // 12)),
            "now": sum(i["monthly"] for i in found)}


def warranty_view(item: dict) -> dict:
    bought = date.fromisoformat(item["bought"])
    back = bought + timedelta(days=item["return_days"]) if item["return_days"] else None
    until = add_months(bought, item["warranty_months"]) if item["warranty_months"] else None
    return {**item, "return_by": back.isoformat() if back else None,
            "return_left": (back - today()).days if back else None,
            "warranty_until": until.isoformat() if until else None,
            "warranty_left": (until - today()).days if until else None}


def forgotten_view(found: dict) -> list[dict]:
    return [{**item, "status": "todo", "amount": 0, **found.get(item["id"], {})} for item in FORGOTTEN]


# ---------- before you buy ----------

def offer_view(offer: dict) -> dict:
    """What is paid today, what it really costs after cashback, and what an EMI would add."""
    pay = offer["price"] + offer["delivery"] - offer["discount"] - offer["exchange"]
    extra = 0
    if offer["emi_months"] and pay > 0:
        plan = emi_check(pay, 0, offer["emi_months"], offer["emi_fee"], EMI_RATE, 0)
        extra = round(plan["gst"] + plan["fee"])
    return {**offer, "pay": round(pay), "real": round(pay - offer["cashback"]), "emi_extra": extra}


def affordability(sid: str, pay: int) -> dict:
    spare = coach.safe_to_save(sid)["safe"]
    idle = idle_money(sid)["idle"]
    if pay <= spare:
        level, verdict = "yes", f"It fits. This month's spare money is {rupees(spare)}, leaving {rupees(spare - pay)}."
    elif pay <= idle:
        level, verdict = "careful", (f"The bank has enough, but it is more than this month's spare {rupees(spare)}. "
                                     "It comes out of money you had already saved.")
    else:
        level, verdict = "wait", "Not now. It would eat into money needed for this month."
        if spare:
            verdict += f" Putting all {rupees(spare)} of spare money aside each month gets there in {math.ceil(pay / spare)} months."
    goal = next((g for g in planner.plan_for(sid)["goals"] if g["id"] == "trip"), None)
    note = None
    if goal and goal["needed"]:
        months = round(pay / goal["needed"], 1)
        note = f"That is as much as {months:g} months of saving for {goal['name']}."
    return {"level": level, "verdict": verdict, "goal": note, "monthly": int(-(-pay // 600) * 100)}


def buy_view(sid: str, data: dict) -> dict:
    sample = data.get("offers") is None
    offers = [offer_view(o) for o in (OFFERS if sample else data["offers"])]
    offers.sort(key=lambda o: (o["real"], o["pay"]))
    found = {"sample": sample, "item": "Sample phone" if sample else data.get("item", ""), "offers": offers,
             "saving": 0, "note": None, "afford": None, "points": 0}
    if offers:
        best = offers[0]
        found["afford"] = affordability(sid, best["pay"])
        found["points"] = sum(card_view(c)["cashback"] for c in data["cards"])
        found["saving"] = offers[-1]["real"] - best["real"]
        listed = min(offers, key=lambda o: o["price"])
        if listed["price"] < best["price"]:
            found["note"] = (f"{listed['store']} shows the lowest price, but {best['store']} costs less "
                             "after offers and delivery.")
    return found


def need_check(sid: str, item: str, price: int, broken: bool, daily: bool, can_wait: bool, order: int) -> dict:
    """Is it needed now, and what would saving for it take? Rules and sums only."""
    fits = affordability(sid, price)["level"] == "yes"
    if broken and not can_wait:
        level, title = "now", "You need it now."
        why = ("It fits this month's spare money. Buy it at the cheapest shop." if fits else
               "But it is more than this month's spare money. Look at a cheaper model before borrowing.")
        suggested = 3
    elif not broken and can_wait:
        level, title = "wait", "Not needed now. Give it 30 days."
        why = "Your old one works and waiting costs you nothing. If you still want it next month, you will have started saving."
        suggested = 6
    else:
        level, title = "soon", "Useful, but plan it first."
        why = "A few months of saving gets it without touching the family's money." if daily else "It is not a daily need, so take your time."
        suggested = 6 if daily else 12
    plans = [{"months": m, "monthly": -(-price // (m * 100)) * 100, "daily": -(-price // (m * 30))} for m in (3, 6, 12)]
    monthly = next(p["monthly"] for p in plans if p["months"] == suggested)
    skips = -(-monthly // order)
    nudge = (f"Skip {skips} food orders a month and this goal is covered." if skips <= 12 else
             f"Start small: skipping 3 food orders a month puts {rupees(3 * order)} towards it. Add pocket money or a bonus when it comes.")
    return {"level": level, "title": title, "why": why, "item": item, "price": price,
            "plans": plans, "suggested": suggested, "nudge": nudge}


# ---------- what the bank statement shows ----------

STREAMING = r"netflix|prime|hotstar|jiocinema|sony ?liv|zee5|sunnxt|aha\b|youtube|spotify"
CHARGE_FIXES = [
    (r"late", "Set up auto-pay a few days before the due date."),
    (r"min ?bal|minimum", "Keep the minimum balance, or move to a zero-balance account."),
    (r"annual|amc", "Ask for the fee to be waived, or move to a free card or account."),
    (r"bounce|return", "Fund the account two days before each debit date."),
    (r"forex|markup|intl", "Use a card with a low foreign currency markup abroad."),
    (r"atm", "Use your own bank's ATM, or take out more at a time."),
]


def findings(sid: str) -> dict:
    """Subscriptions, price rises and avoidable charges, from the uploaded statement."""
    found = planner.statement_of(sid)
    if not found:
        return {"statement": False, "subscriptions": [], "rises": [], "charges": [], "charges_total": 0, "notes": []}
    repeats = found["recurring"]
    subs = [r for r in repeats if r["category"] == "Subscriptions"]
    notes = []
    streaming = [r["merchant"] for r in subs if re.search(STREAMING, r["merchant"], re.I)]
    if len(streaming) > 1:
        notes.append(f"You pay for {len(streaming)} streaming or music services: {', '.join(streaming)}. "
                     "Keep the ones the family uses.")
    groups = defaultdict(lambda: {"total": 0.0, "times": 0})
    for row in found.get("rows", []):
        if row["out"] and row["category"] == "Bank charges":
            text = row["text"].lower()
            fix = next((f for p, f in CHARGE_FIXES if re.search(p, text)),
                       "Ask the bank what it was for. Charges are often reversed on request.")
            groups[fix]["total"] += row["out"]
            groups[fix]["times"] += 1
    charges = [{"id": i, "fix": fix, "total": round(g["total"]), "times": g["times"]}
               for i, (fix, g) in enumerate(sorted(groups.items(), key=lambda x: -x[1]["total"]))]
    return {"statement": True, "from": found["from"], "to": found["to"], "subscriptions": subs,
            "subscriptions_yearly": sum(r["yearly"] for r in subs),
            "rises": [{**r, "more_yearly": round((r["amount"] - r["rose_from"]) * 12)}
                      for r in repeats if r["rose_from"]],
            "charges": charges, "charges_total": sum(c["total"] for c in charges), "notes": notes}


SAVINGS_RATE, SWEEP_RATE = 3.0, 6.5  # assumed yearly interest: savings account and sweep deposit


def idle_money(sid: str) -> dict:
    with db.connect() as con:
        bills = sum(b["amount"] for b in coach.unpaid(con, sid, 30))
    keep = round(bills + coach.EVERYDAY + coach.SALARY * coach.BUFFER_PERCENT / 100)
    idle = max(0, int((seed.BALANCE - keep) // 1000 * 1000))
    return {"balance": seed.BALANCE, "keep": keep, "idle": idle, "savings_rate": SAVINGS_RATE,
            "sweep_rate": SWEEP_RATE, "extra_yearly": round(idle * (SWEEP_RATE - SAVINGS_RATE) / 100)}


def alerts(sid: str) -> list[dict]:
    """Points about to lapse, and return or warranty dates coming up."""
    data, found = load(sid), []
    for card in map(card_view, data["cards"]):
        if card["points"] and card["days_left"] is not None and 0 <= card["days_left"] <= 45:
            found.append({"id": f"card-{card['id']}", "title": f"{card['name']}: points lapse soon",
                          "text": f"{card['points']} points, worth up to {rupees(max(card['travel'], card['cashback']))}, "
                                  f"lapse in {card['days_left']} days."})
    for item in map(warranty_view, data["warranties"]):
        for left, days, label in ((item["return_left"], 7, "Return window"), (item["warranty_left"], 45, "Warranty")):
            if left is not None and 0 <= left <= days:
                found.append({"id": f"{label}-{item['id']}", "title": f"{item['name']}: {label.lower()} ends soon",
                              "text": f"{label} ends in {left} days."})
    return found
