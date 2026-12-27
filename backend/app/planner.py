"""Goal planning the way a financial planner works: where you stand, what each goal will cost, what to put aside
each month, in what order, and when you get there. All arithmetic is here. Returns and inflation are assumptions."""
import json

from . import coach, db, invest, seed

MONTHLY_BILLS = 23000        # sample average of household bills
STEP_UP = 0.10               # yearly rise in the amount set aside, usual with a salary
DEFAULT_PROFILE = {"age": 36, "retire_at": 60, "dependants": 3, "term_cover": 5000000, "health_cover": 500000}
DEFAULT_GOALS = [
    {"id": "emergency", "name": "Emergency fund (6 months)", "cost": 390000, "years": 1.5, "saved": 223650, "inflation": 0},
    {"id": "trip", "name": "Family foreign trip", "cost": 300000, "years": 1.5, "saved": 24000, "inflation": 7},
    {"id": "home", "name": "Home down payment", "cost": 800000, "years": 6, "saved": 37350, "inflation": 6},
    {"id": "education", "name": "Child's higher education", "cost": 2000000, "years": 12, "saved": 197700, "inflation": 10},
    {"id": "retirement", "name": "Retirement", "cost": 15000000, "years": 24, "saved": 157750, "inflation": 6},
]


def horizon(years: float) -> dict:
    """Assumed yearly return and the kind of place the money can sit, by how soon it is needed."""
    if years <= 3:
        return {"term": "Short term", "rate": 6.5, "mix": "FD, RD, liquid or short duration debt funds"}
    if years <= 7:
        return {"term": "Medium term", "rate": 9.0, "mix": "About half deposits or debt, half broad index funds"}
    return {"term": "Long term", "rate": 11.0, "mix": "Mostly broad index funds and NPS; move to deposits 3 years before"}


def load(sid: str) -> dict:
    with db.connect() as con:
        row = db.one(con, "SELECT data FROM plans WHERE sid = ?", sid)
    if row:
        return json.loads(row["data"])
    return {"profile": dict(DEFAULT_PROFILE), "goals": [dict(g) for g in DEFAULT_GOALS]}


def save(sid: str, plan: dict):
    with db.connect() as con:
        con.execute("DELETE FROM plans WHERE sid = ?", (sid,))
        con.execute("INSERT INTO plans (sid, data) VALUES (?, ?)", (sid, json.dumps(plan)))


def statement_of(sid: str) -> dict | None:
    with db.connect() as con:
        row = db.one(con, "SELECT data FROM statements WHERE sid = ?", sid)
    return json.loads(row["data"]) if row else None


def cash_flow(sid: str) -> dict:
    """Monthly figures: from an uploaded statement covering 3 months or more, otherwise the sample household."""
    found = statement_of(sid)
    if found and found["months_count"] >= 3 and found["average_income"] > 0:
        income, spending, basis = found["average_income"], found["average_spending"], "your uploaded statement"
    else:
        income, spending, basis = coach.SALARY, coach.EVERYDAY + MONTHLY_BILLS, "sample household figures"
    cushion = round(income * coach.BUFFER_PERCENT / 100)
    return {"income": round(income), "spending": round(spending), "cushion": cushion, "basis": basis,
            "investible": max(0, int((income - spending - cushion) // 100 * 100))}


def future(cost, inflation, years):
    return cost * (1 + inflation / 100) ** years


def balance(saved, monthly, rate, months, step_up):
    r = rate / 1200
    total = saved
    for m in range(months):
        total = total * (1 + r) + monthly * (1 + step_up) ** (m // 12)
    return total


def needed_monthly(target, saved, rate, months, step_up) -> int:
    """The starting monthly amount that reaches the target in time, rounded up to the next 100."""
    if balance(saved, 0, rate, months, 0) >= target:
        return 0
    low, high = 0.0, float(target)
    for _ in range(50):
        mid = (low + high) / 2
        low, high = (mid, high) if balance(saved, mid, rate, months, step_up) < target else (low, mid)
    return int(-(-high // 100) * 100)


def months_to_reach(goal, monthly, rate, step_up) -> int | None:
    """Months until savings catch up with the rising cost, or None if not within 50 years."""
    r, total = rate / 1200, goal["saved"]
    for m in range(601):
        if total >= future(goal["cost"], goal["inflation"], m / 12):
            return m
        total = total * (1 + r) + monthly * (1 + step_up) ** (m // 12)
    return None


def plan_for(sid: str) -> dict:
    stored, flow = load(sid), cash_flow(sid)
    left, goals = flow["investible"], []
    for priority, g in enumerate(stored["goals"], 1):
        h = horizon(g["years"])
        months = max(1, round(g["years"] * 12))
        step = STEP_UP if g["years"] > 3 else 0
        target = future(g["cost"], g["inflation"], g["years"])
        need = needed_monthly(target, g["saved"], h["rate"], months, step)
        given = min(need, left)
        left -= given
        reach = months_to_reach(g, given, h["rate"], step)
        goals.append({**g, **h, "priority": priority, "step_up": int(step * 100), "target": round(target, -2),
                      "progress": min(100, round(100 * g["saved"] / g["cost"])),
                      "needed": need, "level_needed": needed_monthly(target, g["saved"], h["rate"], months, 0),
                      "planned": given, "months_to_reach": reach,
                      "on_track": given >= need,
                      "projection": [round(balance(g["saved"], given, h["rate"], 12 * y, step))
                                     for y in range(0, int(min(g["years"], 30)) + 1)]})
    needed = sum(g["needed"] for g in goals)
    return {"profile": stored["profile"], "goals": goals, "flow": flow, "needed": needed,
            "unallocated": left, "short": max(0, needed - flow["investible"])}


def health(sid: str, plan: dict) -> dict:
    """Net worth, cover and the ratios a planner checks first."""
    p, flow = plan["profile"], plan["flow"]
    with db.connect() as con:
        owed = sum(b["amount"] for b in coach.unpaid(con, sid, 60))
    assets = [{"name": "Money in bank accounts", "amount": seed.BALANCE}]
    for h in invest.HOLDINGS:
        row = next((a for a in assets if a["name"] == h["kind"]), None)
        if row:
            row["amount"] += h["value"]
        else:
            assets.append({"name": h["kind"], "amount": h["value"]})
    total = sum(a["amount"] for a in assets)
    emergency = next((g["saved"] for g in plan["goals"] if g["id"] == "emergency"), 0)
    yearly = flow["income"] * 12
    cover = 10 * yearly
    checks = [
        {"name": "Savings rate", "value": f"{round(100 * (flow['investible'] + flow['cushion']) / flow['income'])}%",
         "want": "20% or more", "ok": flow["investible"] + flow["cushion"] >= 0.2 * flow["income"]},
        {"name": "Emergency money", "value": f"{emergency / max(flow['spending'], 1):.1f} months",
         "want": "6 months of spending", "ok": emergency >= 6 * flow["spending"]},
        {"name": "Term life cover", "value": p["term_cover"], "want": cover, "ok": p["term_cover"] >= cover, "money": True},
        {"name": "Health cover", "value": p["health_cover"], "want": 1000000, "ok": p["health_cover"] >= 1000000,
         "money": True},
        {"name": "Missed investments", "value": f"{len(invest.alerts())}", "want": "None", "ok": not invest.alerts()},
    ]
    return {"assets": assets, "total_assets": total, "owed": owed, "net_worth": round(total - owed, 2), "checks": checks}


def actions(plan: dict, state: dict) -> list[str]:
    """What to do next, in the order a planner would: protect, then build, then grow."""
    from .fallback import rupees
    todo = []
    check = {c["name"]: c for c in state["checks"]}
    if not check["Missed investments"]["ok"]:
        todo.append("This week: fund the missed SIP's account before the next debit date to avoid another charge.")
    if not check["Term life cover"]["ok"]:
        gap = check["Term life cover"]["want"] - check["Term life cover"]["value"]
        todo.append(f"Within a month: compare pure term insurance for about {rupees(gap)} more cover.")
    if not check["Health cover"]["ok"]:
        todo.append("Within a month: raise family health cover to at least ₹10,00,000, for example with a top-up plan.")
    if not check["Emergency money"]["ok"]:
        todo.append("Over the next months: complete six months of spending in a savings account, FD or liquid fund.")
    for g in plan["goals"]:
        if g["planned"] and g["id"] != "emergency":
            todo.append(f"Set up {rupees(g['planned'])} a month for {g['name']}, dated just after salary day"
                        + (f", rising {g['step_up']}% each year." if g["step_up"] else "."))
    if plan["short"]:
        todo.append(f"The goals need {rupees(plan['short'])} a month more than you have. Move a date later, lower "
                    "a target or raise income; keep the higher priorities funded first.")
    todo.append("Every year: review goals, cover and the mix of investments, and whenever a big life event happens.")
    return todo
