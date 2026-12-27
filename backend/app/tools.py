"""Read-only tools the agents can call. None of them can approve, pay or change anything."""

TOOLS = {
    "list_bills": {
        "label": "Look up bills",
        "description": "The family's bills with amount and due date.",
        "parameters": {"within_days": {"type": "integer", "description": "Only bills due within this many days"},
                       "include_paid": {"type": "boolean", "description": "Also include bills already paid"}}},
    "list_savings": {
        "label": "Look up savings",
        "description": "Ways to save money that were found, with their state.",
        "parameters": {}},
    "safe_to_save": {
        "label": "Work out what is safe to save",
        "description": "How much of this month's salary can be saved after bills, investments, living costs and a cushion.",
        "parameters": {}},
    "small_starts": {
        "label": "Look up small ways to start",
        "description": "What can be started with a small amount such as 30 or 100 rupees: gold, index funds, saving.",
        "parameters": {}},
    "list_goals": {
        "label": "Look up life goals",
        "description": "Life goals such as a trip, a home, education or retirement, with monthly amounts and time to reach.",
        "parameters": {}},
    "list_spending": {
        "label": "Look at the bank statement",
        "description": "Monthly budgets and what is spent against them, spending from the bank statement, and payments worth questioning.",
        "parameters": {}},
    "compare_fee": {
        "label": "Calculate pay-in-full against instalments",
        "description": "Compares paying a fee in full with a discount against paying in instalments.",
        "parameters": {}},
    "list_holdings": {
        "label": "Look up investments",
        "description": "Mutual funds, deposits, NPS and shares held, with general guidance.",
        "parameters": {}},
    "list_sips": {
        "label": "Check SIPs and instalments",
        "description": "Monthly investments, including any that were missed and what that may cost.",
        "parameters": {}},
    "market_rates": {
        "label": "Check rates and prices",
        "description": "FD rates and the latest equity, gold and silver figures.",
        "parameters": {}},
    "list_receipts": {
        "label": "Look up receipts",
        "description": "Payment and donation receipts kept for tax.",
        "parameters": {}},
}


def schema(names):
    return [{"type": "function", "function": {
        "name": n, "description": TOOLS[n]["description"],
        "parameters": {"type": "object", "properties": TOOLS[n]["parameters"]}}} for n in names]


def run(name: str, args: dict, data: dict):
    """Returns (part of the records, one line for the person watching)."""
    if name == "list_bills":
        days = args.get("within_days")
        bills = data["bills"]
        if isinstance(days, (int, float)) and not isinstance(days, bool):
            bills = [b for b in bills if b["days_left"] <= days]
        if args.get("include_paid") is not True:
            bills = [b for b in bills if not b["already_paid"]]
        return {"bills": bills, "due_this_week": data["due_this_week"]}, f"{len(bills)} bills found"
    if name == "list_savings":
        savings = [{k: v for k, v in s.items() if k != "comparison"} for s in data["savings"]]
        return {"savings": savings}, f"{len(savings)} savings found"
    if name == "compare_fee":
        compared = [s for s in data["savings"] if "comparison" in s]
        return {"savings": compared}, f"{len(compared)} fee compared" if compared else "No fee with instalments"
    if name == "list_goals":
        return {"goals": data["goals"]}, f"{len(data['goals'])} goals checked"
    if name == "list_spending":
        return {"spending": data["spending"]}, "Spending and budgets checked"
    if name == "safe_to_save":
        return {"safe_to_save": data["safe_to_save"]}, "Worked out from salary and bills"
    if name == "small_starts":
        return {"small_starts": data["small_starts"]}, f"{len(data['small_starts'])} small starts"
    if name == "list_receipts":
        return {"receipts": data["receipts"]}, f"{len(data['receipts'])} receipts found"
    if name == "list_holdings":
        return {"holdings": data["holdings"], "guidance": data["guidance"]}, f"{len(data['holdings']) - 1} investments found"
    if name == "list_sips":
        missed = sum(s["status"] == "missed" for s in data["sips"])
        return {"sips": data["sips"]}, f"{missed} missed payment" if missed else "All on time"
    if name == "market_rates":
        kind = "sample" if data["market"][0]["sample"] else "live"
        return {"market": data["market"], "guidance": data["guidance"]}, f"Rates checked ({kind} figures)"
    raise ValueError(f"Unknown tool: {name}")


def merge(results: list[dict], today: str) -> dict:
    """Joins what the tools returned. A group no tool looked up is left out, so it is not read as empty."""
    out, found = {"today": today}, {}
    for result in results:
        for group, items in result.items():
            if group == "due_this_week":
                out[group] = items
                continue
            for item in items:
                found.setdefault(group, {}).setdefault(item["id"], {}).update(item)
            found.setdefault(group, {})
    out.update({group: list(items.values()) for group, items in found.items()})
    return out
