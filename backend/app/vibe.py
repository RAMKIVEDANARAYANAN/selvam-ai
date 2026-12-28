"""Level Up: a money score, streaks, badges, goal cards and a monthly wrap.

Plain code over the household's own records. Good habits are rewarded, never spending, and nothing is compared
between people."""
from datetime import date, timedelta

from . import config, db, invest, money, planner, smart
from .fallback import rupees

WANTS = [
    {"id": "phone", "emoji": "📱", "name": "New phone", "price": 30000, "saved": 8000, "monthly": 3000},
    {"id": "concert", "emoji": "🎤", "name": "Concert tickets", "price": 6000, "saved": 1500, "monthly": 1500},
    {"id": "goa", "emoji": "🏖️", "name": "Goa with friends", "price": 18000, "saved": 3000, "monthly": 2500},
]
ORDER = 300  # assumed cost of one food delivery order


def streak(days: set[str]) -> int:
    """Days in a row with an expense written down, up to today. Yesterday still counts, as today is not over."""
    today = date.fromisoformat(config.DEMO_TODAY)
    at = today if today.isoformat() in days else today - timedelta(days=1)
    count = 0
    while at.isoformat() in days:
        count, at = count + 1, at - timedelta(days=1)
    return count


def score(sid: str) -> dict:
    """Out of 100, in four parts, each saying what would raise it."""
    with db.connect() as con:
        bills = db.rows(con, "SELECT due, status FROM obligations WHERE sid = ?", sid)
    late = sum(b["status"] == "unpaid" and b["due"] < config.DEMO_TODAY for b in bills)
    goals = planner.load(sid)["goals"]
    emergency = next((g["saved"] for g in goals if g["id"] == "emergency"), 0)
    months = emergency / max(planner.cash_flow(sid)["spending"], 1)
    budgets = money.budgets(sid)["budgets"]
    within = sum(b["state"] != "over" for b in budgets)
    missed = sum(s["status"] == "missed" for s in invest.SIPS)
    parts = [
        {"id": "bills", "name": "Bills on time", "of": 30, "points": max(0, 30 - 10 * late),
         "tip": "Clear the overdue bill first." if late else "Nothing overdue. Keep it that way."},
        {"id": "cushion", "name": "Emergency money", "of": 25, "points": round(25 * min(1, months / 6)),
         "tip": f"{months:.1f} months saved. Six months gets full marks."},
        {"id": "budgets", "name": "Inside budget", "of": 25,
         "points": round(25 * within / len(budgets)) if budgets else 0,
         "tip": f"{within} of {len(budgets)} budgets are on track." if budgets else "Set a budget to score here."},
        {"id": "invest", "name": "Investing regularly", "of": 20,
         "points": round(20 * (len(invest.SIPS) - missed) / len(invest.SIPS)),
         "tip": "Fund the missed SIP before its date." if missed else "Every SIP went through."},
    ]
    return {"total": sum(p["points"] for p in parts), "parts": parts}


def badges(sid: str, days: set[str], run: int) -> list[dict]:
    data = smart.load(sid)
    with db.connect() as con:
        # Only savings the family proved, not the ones that came with the sample household.
        proved = db.one(con, "SELECT COALESCE(SUM(o.saving), 0) AS n FROM opportunities o JOIN events e "
                             "ON e.opportunity_id = o.id WHERE o.sid = ? AND e.title = 'Saving verified'", sid)["n"]
        planned = db.one(con, "SELECT sid FROM plans WHERE sid = ?", sid)
    earned = [
        ("first", "✍️", "First log", "Write down one expense.", bool(days)),
        ("streak3", "🔥", "3-day streak", "Log three days in a row.", run >= 3),
        ("streak7", "⚡", "7-day streak", "Log seven days in a row.", run >= 7),
        ("scam", "🕵️", "Scam spotter", "Check a suspicious message.", bool(data.get("scam_checks"))),
        ("proof", "🧾", "Proof collector", "Prove one saving with a receipt.", proved > 0),
        ("grand", "💰", "₹1,000 proven", "Prove ₹1,000 of savings.", proved >= 100000),
        ("goal", "🎯", "Goal setter", "Change or add a life goal.", bool(planned)),
        ("hunter", "🗺️", "Treasure hunter", "Search for forgotten money.",
         any(f.get("status") != "todo" for f in data["found"].values())),
    ]
    return [{"id": i, "emoji": e, "name": n, "how": how, "earned": got} for i, e, n, how, got in earned]


def want_view(want: dict) -> dict:
    left = max(0, want["price"] - want["saved"])
    months = lambda each: int(-(-left // each)) if each else None
    now = months(want["monthly"])
    boosted = months(want["monthly"] + 3 * ORDER)
    weeks = round((now - boosted) * 52 / 12) if now is not None and boosted is not None else 0
    return {**want, "left": left, "share": min(1, want["saved"] / want["price"]), "months": now,
            "boost": f"Skip 3 food orders a month (about {rupees(3 * ORDER)}) and get there about {weeks} weeks sooner."
            if weeks > 0 else None}


def wrap(sid: str) -> dict:
    """The latest month as a few cards."""
    spent = money.spending(sid)
    rows = money.transactions(sid)["rows"]
    month = max((r["date"][:7] for r in rows), default=config.DEMO_TODAY[:7])
    paid = [r for r in rows if r["date"][:7] == month and r["amount"] < 0 and r["category"] not in money.NOT_SPENDING]
    cards = [{"id": "total", "emoji": "💸", "title": f"Your {spent['month']}", "figure": rupees(spent["total"]),
              "line": f"spent across {len(paid)} payments", "private": True}]
    if spent["categories"]:
        top = spent["categories"][0]
        share = round(100 * top["value"] / max(spent["total"], 1))
        cards.append({"id": "top", "emoji": "🏆", "title": "Main character", "figure": top["label"],
                      "line": f"{share}% of your spending", "private": False})
    if paid:
        big = min(paid, key=lambda r: r["amount"])
        cards.append({"id": "big", "emoji": "😮", "title": "Biggest hit", "figure": rupees(-big["amount"]),
                      "line": f"to {big['merchant']}", "private": True})
    food = sum(r["category"] == "Food and dining" for r in paid)
    if food:
        cards.append({"id": "food", "emoji": "🍜", "title": "Food runs", "figure": str(food),
                      "line": "payments for food this month", "private": False})
    now = score(sid)
    weakest = min(now["parts"], key=lambda p: p["points"] / p["of"])
    cards.append({"id": "score", "emoji": "✨", "title": "Money score", "figure": f"{now['total']}/100",
                  "line": f"Next move: {weakest['tip']}", "private": False})
    return {"month": spent["month"], "source": spent["source"], "cards": cards}


def view(sid: str) -> dict:
    days = {r["date"] for r in money.added(sid)}
    run = streak(days)
    today = date.fromisoformat(config.DEMO_TODAY)
    week = [{"day": f"{today - timedelta(days=n):%a}", "done": (today - timedelta(days=n)).isoformat() in days}
            for n in range(6, -1, -1)]
    return {"score": score(sid), "streak": run, "week": week, "badges": badges(sid, days, run),
            "wants": [want_view(w) for w in smart.load(sid).get("wants", WANTS)], "wrap": wrap(sid)}
