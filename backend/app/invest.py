"""Sample investments, market figures and the alerts and general guidance worked out from them.

There is no live market feed built in: figures are samples unless MARKET_DATA_URL points to one."""
import json
import logging
import time
import urllib.request
from datetime import date

from . import config
from .fallback import rupees

log = logging.getLogger("selvam")

HOLDINGS = [
    {"kind": "Mutual fund", "name": "Sample Index Fund", "invested": 120000, "value": 134500, "note": "SIP ₹5,000 on the 5th"},
    {"kind": "Mutual fund", "name": "Sample Short Duration Debt Fund", "invested": 60000, "value": 63200, "note": "SIP ₹2,000 on the 10th"},
    {"kind": "Fixed deposit", "name": "Sample Bank A, 1 year", "invested": 100000, "value": 103650, "rate": 6.6, "note": "Matures 14 Jun 2027"},
    {"kind": "Recurring deposit", "name": "Sample Bank B", "invested": 36000, "value": 37350, "rate": 6.8, "note": "₹3,000 on the 5th, matures 5 Dec 2027"},
    {"kind": "NPS", "name": "NPS Tier I (sample)", "invested": 90000, "value": 104200, "note": "₹5,000 on the 10th"},
    {"kind": "Equity", "name": "Sample Industries, 20 shares", "invested": 28000, "value": 31400, "note": "Price can fall as well as rise"},
    {"kind": "Equity", "name": "Sample Technologies, 15 shares", "invested": 24000, "value": 22150, "note": "Price can fall as well as rise"},
]

# status "missed" means the last debit failed. Charges are typical figures; each bank and fund sets its own.
SIPS = [
    {"name": "Sample Index Fund SIP", "kind": "Mutual fund", "amount": 5000, "next": "2027-01-05", "status": "missed",
     "missed_on": "2026-12-05", "charge": 590, "missed_in_a_row": 2,
     "risk": "A third missed debit in a row usually cancels the SIP."},
    {"name": "Recurring deposit", "kind": "Recurring deposit", "amount": 3000, "next": "2027-01-05", "status": "on time"},
    {"name": "Debt Fund SIP", "kind": "Mutual fund", "amount": 2000, "next": "2027-01-10", "status": "on time"},
    {"name": "NPS contribution", "kind": "NPS", "amount": 5000, "next": "2027-01-10", "status": "on time"},
]

MONTHS = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
SAMPLE_MARKET = {
    "fd_rates": [{"bank": "Sample Bank A", "one_year": 6.6, "three_years": 6.9},
                 {"bank": "Sample Bank B", "one_year": 6.9, "three_years": 7.1},
                 {"bank": "Sample Small Finance Bank", "one_year": 7.6, "three_years": 7.9},
                 {"bank": "Sample Post Office", "one_year": 6.9, "three_years": 7.1}],
    "trends": [{"name": "Equity index", "unit": "points", "values": [24100, 24650, 24300, 25200, 25050, 25600]},
               {"name": "Gold, 10 grams", "unit": "₹", "values": [114000, 116500, 120800, 125300, 123200, 126000]},
               {"name": "Silver, 1 kg", "unit": "₹", "values": [137700, 134100, 142200, 152200, 146400, 150200]}],
}
_live = {"at": 0.0, "data": None}


def market() -> dict:
    """A feed in the same shape as SAMPLE_MARKET, if configured; otherwise the samples."""
    if config.MARKET_DATA_URL:
        if not _live["data"] or time.monotonic() - _live["at"] > 3600:
            try:
                with urllib.request.urlopen(config.MARKET_DATA_URL, timeout=5) as response:
                    data = json.load(response)
                _live.update(at=time.monotonic(), data={k: data[k] for k in ("fd_rates", "trends", "as_of")})
            except Exception:
                log.warning("Market feed could not be read")
        if _live["data"]:
            return {**_live["data"], "months": MONTHS, "sample": False}
    return {**SAMPLE_MARKET, "months": MONTHS, "as_of": config.DEMO_TODAY, "sample": True}


def alerts() -> list[dict]:
    today = date.fromisoformat(config.DEMO_TODAY)
    found = []
    for sip in SIPS:
        if sip["status"] != "missed":
            continue
        when, due = date.fromisoformat(sip["missed_on"]), date.fromisoformat(sip["next"])
        found.append({"name": sip["name"], "charge": sip["charge"], "next": sip["next"],
                      "title": f"{sip['name']} was missed on {when.day} {when:%b}",
                      "text": f"Your bank may have charged about {rupees(sip['charge'])}. {sip['risk']} "
                              f"Keep {rupees(sip['amount'])} in the account before {due.day} {due:%b}, "
                              f"{(due - today).days} days from now."})
    return found


def guidance() -> list[dict]:
    """General rules by time horizon. Nothing here names a product to buy or predicts a price."""
    total = sum(h["value"] for h in HOLDINGS)
    shares = sum(h["value"] for h in HOLDINGS if h["kind"] == "Equity")
    best = max(market()["fd_rates"], key=lambda r: r["one_year"])
    yours = next(h for h in HOLDINGS if h["kind"] == "Fixed deposit")
    tips = []
    if alerts():
        tips.append(("Fix the missed SIP first", "Charges and a cancelled SIP cost more than a better rate would earn."))
    tips += [
        ("Emergency money: keep it easy to reach",
         "Finish the emergency fund in a savings account, FD or liquid fund before adding market investments."),
        ("Needed within 3 years: prefer deposits", "FD, RD or short duration debt. Avoid shares and gold for this money."),
        ("Not needed for 5 years or more", "A spread of index funds and NPS can suit long goals. Their value can fall."),
        ("Compare your FD rate when it matures",
         f"Yours earns {yours['rate']}%. The highest one-year rate listed is {best['one_year']}% at {best['bank']}. "
         "Check the bank's safety and the penalty for early withdrawal."),
        ("Spread your money",
         f"Single company shares are {round(100 * shares / total)}% of your investments. A few shares swing more than a fund."),
    ]
    return [{"title": t, "why": w} for t, w in tips]


def summary() -> dict:
    return {"invested": sum(h["invested"] for h in HOLDINGS), "value": sum(h["value"] for h in HOLDINGS)}
