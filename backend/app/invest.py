"""Sample investments, market figures and the alerts and general guidance worked out from them.

The holdings are samples. Prices are fetched when a SerpApi key is set (quotes.py) and are samples otherwise.
FD rates are a dated table kept by hand below. MARKET_DATA_URL, if set, replaces both."""
import json
import logging
import time
import urllib.request
from datetime import date

from . import config, quotes
from .fallback import rupees

log = logging.getLogger("selvam")

HOLDINGS = [
    {"kind": "Mutual fund", "name": "Sample Index Fund", "invested": 120000, "value": 134500, "note": "SIP ₹5,000 on the {sip_a}"},
    {"kind": "Mutual fund", "name": "Sample Short Duration Debt Fund", "invested": 60000, "value": 63200, "note": "SIP ₹2,000 on the {sip_b}"},
    {"kind": "Fixed deposit", "name": "Sample Bank A, 1 year", "invested": 100000, "value": 103650, "rate": 6.6, "note": "Matures {fd_end}"},
    {"kind": "Recurring deposit", "name": "Sample Bank B", "invested": 36000, "value": 37350, "rate": 6.8, "note": "₹3,000 on the {sip_a}, matures {rd_end}"},
    {"kind": "NPS", "name": "NPS Tier I (sample)", "invested": 90000, "value": 104200, "note": "₹5,000 on the {sip_b}"},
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

def holdings() -> list[dict]:
    """The sample holdings, with the days and dates in their notes moved to match today."""
    def nth(day: str) -> str:
        n = date.fromisoformat(config.sample(day)).day
        return f"{n}{'th' if 10 < n < 14 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"

    def on(day: str) -> str:
        d = date.fromisoformat(config.sample(day))
        return f"{d.day} {d:%b %Y}"

    words = {"sip_a": nth("2027-01-05"), "sip_b": nth("2027-01-10"), "fd_end": on("2027-06-14"), "rd_end": on("2027-12-05")}
    return [{**h, "note": h["note"].format(**words)} for h in HOLDINGS]


def sips() -> list[dict]:
    return [{**s, **{k: config.sample(s[k]) for k in ("next", "missed_on") if k in s}} for s in SIPS]


def months() -> list[str]:
    """The last six months, for the price charts."""
    now = date.fromisoformat(config.DEMO_TODAY)
    return [date(2000, (now.month - 1 - back) % 12 + 1, 1).strftime("%b") for back in range(5, -1, -1)]
# Deposits below ₹3 crore, general public, early withdrawal allowed. Update the rates and the date together.
# "official" says whether the figure was read on the bank's own page or in a news report.
FD_AS_OF = "2026-12-28"
FD_RATES = [
    {"bank": "State Bank of India", "one_year": 6.5, "three_years": 6.3, "official": False,
     "url": "https://upstox.com/news/personal-finance/investing/state-bank-of-india-hikes-fixed-deposit-rates-by-up-to-30-bps-check-revised-sbi-fd-interest-rates-for-general-and-senior-citizens-effective-15-december-2026/article-205028/"},
    {"bank": "ICICI Bank", "one_year": 6.25, "three_years": 6.45, "official": True,
     "url": "https://www.icici.bank.in/personal-banking/deposits/fixed-deposit/fd-interest-rates"},
    {"bank": "Post Office (until 31 Dec 2026)", "one_year": 6.9, "three_years": 7.1, "official": False,
     "url": "https://www.indianpaycalculator.in/govt-news/post-office-time-deposit-rates-oct-dec-2026"},
]
SAMPLE_TRENDS = [
    {"name": "Equity index", "unit": "points", "values": [24100, 24650, 24300, 25200, 25050, 25600]},
    {"name": "Gold ETF, 1 unit", "unit": "₹", "values": [114, 116.5, 120.8, 125.3, 123.2, 126]},
    {"name": "Silver ETF, 1 unit", "unit": "₹", "values": [137.7, 134.1, 142.2, 152.2, 146.4, 150.2]},
]
_live = {"at": 0.0, "data": None}


def market() -> dict:
    """"sample" and "as_of" describe the price trends; "fd_sample" and "fd_as_of" the deposit rates."""
    if config.MARKET_DATA_URL:
        if not _live["data"] or time.monotonic() - _live["at"] > 3600:
            try:
                with urllib.request.urlopen(config.MARKET_DATA_URL, timeout=5) as response:
                    data = json.load(response)
                _live.update(at=time.monotonic(), data={k: data[k] for k in ("fd_rates", "trends", "as_of")})
            except Exception:
                log.warning("Market feed could not be read")
        if _live["data"]:
            feed = _live["data"]
            return {**feed, "months": months(), "sample": False, "fd_sample": False, "fd_as_of": feed["as_of"]}
    found = quotes.latest()
    prices = {**found, "sample": False} if found else {"trends": SAMPLE_TRENDS, "as_of": config.DEMO_TODAY, "sample": True}
    return {**prices, "months": months(), "fd_rates": FD_RATES, "fd_as_of": FD_AS_OF, "fd_sample": False}


def alerts() -> list[dict]:
    today = date.fromisoformat(config.DEMO_TODAY)
    found = []
    for sip in sips():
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
