"""The Money Twin: the household's money projected month by month, with and without life events.

Plain code, no model. It is a projection from stated assumptions, not a forecast. Each month the salary pays for
spending and the events, goals are funded in order from what is left, and the rest stays in the bank. When the bank
runs dry the emergency savings are used; when those are gone, money has run out."""
from datetime import date

from . import config, planner, seed, smart
from .fallback import rupees

SHOWN = 36        # months on the chart
HORIZON = 600     # months followed to find when a goal is reached


def defaults(sid: str) -> dict:
    flow = planner.cash_flow(sid)
    return {"income": flow["income"], "spending": flow["spending"], "balance": seed.BALANCE,
            "salary_rise": 7, "spending_rise": 6, "basis": flow["basis"]}


def start() -> date:
    return date.fromisoformat(config.DEMO_TODAY).replace(day=1)


def index(month: str) -> int:
    """Months from now to a "YYYY-MM" month."""
    year, number = map(int, month.split("-")[:2])
    return (year - start().year) * 12 + number - start().month


def label(m: int) -> str:
    return f"{smart.add_months(start(), m):%b %Y}"


def effects(events: list[dict]) -> list[dict]:
    """What each month is changed by: extra cost, one-time cost, and the share and size of the salary."""
    months = [{"cost": 0.0, "once": 0.0, "lost": 0.0, "raise": 0.0} for _ in range(HORIZON + 1)]
    for e in events:
        at = max(1, index(e["month"]))
        if e["type"] == "car":
            down = min(e["down"], e["amount"])
            emi = smart.instalment(e["amount"] - down, e["rate"], e["years"] * 12)
            months[at]["once"] += down
            for m in range(at, HORIZON + 1):
                months[m]["cost"] += e["monthly"] + (emi if m < at + e["years"] * 12 else 0)
        elif e["type"] == "job":
            for m in range(at, min(at + e["months"], HORIZON + 1)):
                months[m]["lost"] = min(100, months[m]["lost"] + e["percent"])
        elif e["type"] == "raise":
            for m in range(at, HORIZON + 1):
                months[m]["raise"] += e["percent"]
        elif e["type"] == "baby":
            months[at]["once"] += e["amount"]
            for m in range(at, HORIZON + 1):
                months[m]["cost"] += e["monthly"]
        elif e["type"] == "prepay":
            # The present instalment is already part of spending. Extra is paid until the loan closes early;
            # after that the instalment itself is freed until the date it would have ended.
            p = smart.prepayment(e["loan"], e["rate"], e["months"], e["amount"], 0)
            for m in range(at, min(at + p["months"], HORIZON + 1)):
                months[m]["cost"] += e["amount"] if m < at + p["new_months"] else -p["emi"]
    return months


def run(money: dict, goals: list[dict], events: list[dict]) -> dict:
    changes = effects(events)
    bank = float(money["balance"])
    pots = {g["id"]: float(g["saved"]) for g in goals}
    reached: dict[str, int] = {g["id"]: 0 for g in goals if g["saved"] >= g["cost"]}
    balance, dips, out = [], None, None
    for m in range(1, HORIZON + 1):
        year, change = (m - 1) // 12, changes[m]
        income = (money["income"] * (1 + money["salary_rise"] / 100) ** year
                  * (1 + change["raise"] / 100) * (1 - change["lost"] / 100))
        spending = money["spending"] * (1 + money["spending_rise"] / 100) ** year + change["cost"]
        left = income - spending
        bank -= change["once"]
        for g in goals:
            gid = g["id"]
            give = 0.0
            if gid not in reached and left > 0:
                give = min(g["needed"] * (1 + g["step_up"] / 100) ** year, left)
                left -= give
            # A finished goal is spent on what it was for, so only the emergency money keeps being watched.
            pots[gid] = pots[gid] * (1 + g["rate"] / 1200) + give
        bank += left
        if bank < 0 and "emergency" in pots:
            draw = min(-bank, pots["emergency"])
            pots["emergency"] -= draw
            bank += draw
            if draw and dips is None:
                dips = m
        if bank < -0.5 and out is None:
            out = m
        for g in goals:
            gid = g["id"]
            if pots[gid] >= planner.future(g["cost"], g["inflation"], m / 12):
                reached.setdefault(gid, m)
            elif gid == "emergency":
                reached.pop(gid, None)  # used up again, so it is not reached after all
        if m <= SHOWN:
            balance.append(round(bank + pots.get("emergency", 0)))
    low = min(range(len(balance)), key=balance.__getitem__)
    return {"balance": balance, "dips": dips if dips and dips <= SHOWN else None,
            "out": out if out and out <= SHOWN else None, "lowest": balance[low], "lowest_month": label(low + 1),
            "end": balance[-1], "reached": reached}


def troubled(result: dict) -> bool:
    return bool(result["dips"] or result["out"])


def later(money, goals, events) -> str | None:
    """Would buying the car later keep the emergency money untouched?"""
    if not any(e["type"] == "car" for e in events):
        return None
    for wait in range(3, 25, 3):
        moved = [{**e, "month": f"{smart.add_months(date.fromisoformat(e['month'] + '-01'), wait):%Y-%m}"}
                 if e["type"] == "car" else e for e in events]
        if not troubled(run(money, goals, moved)):
            return f"Buying the car {wait} months later keeps the emergency money untouched."
    return "Waiting up to two years is not enough. Try a cheaper car or a bigger down payment."


def project(sid: str, money: dict, events: list[dict]) -> dict:
    goals = planner.plan_for(sid)["goals"]
    base, plan = run(money, goals, []), run(money, goals, events)
    rows = []
    for g in goals:
        before, after = base["reached"].get(g["id"]), plan["reached"].get(g["id"])
        rows.append({"id": g["id"], "name": g["name"],
                     "before": None if before is None else label(before) if before else "Reached",
                     "after": None if after is None else label(after) if after else "Reached",
                     "slip": after - before if before is not None and after is not None else None,
                     "lost": before is not None and after is None})
    notes = []
    if events:
        if plan["out"]:
            notes.append(f"Money runs out in {label(plan['out'])}, even after using the emergency savings.")
        elif plan["dips"]:
            notes.append(f"You would have to use the emergency savings from {label(plan['dips'])}.")
        else:
            notes.append("The emergency savings are not touched in the next three years.")
        difference = plan["end"] - base["end"]
        notes.append(f"After three years you would have {rupees(abs(difference))} "
                     f"{'more' if difference >= 0 else 'less'} in hand.")
        if troubled(plan) and not troubled(base):
            advice = later(money, goals, events)
            if advice:
                notes.append(advice)
    elif troubled(base):
        notes.append("Even with no changes, spending is more than the salary can carry. Start there.")
    strip = lambda r: {k: v for k, v in r.items() if k != "reached"}
    return {"months": [label(m) for m in range(1, SHOWN + 1)], "base": strip(base), "plan": strip(plan),
            "goals": rows, "notes": notes}
