"""Six months of Nifty 50, gold ETF and silver ETF prices from Google Finance, through SerpApi.

The free plan is small, so prices are fetched at most once a day and kept in the database, where a restart finds
them. Without a key, or before any fetch has worked, there is nothing to show and the caller uses samples."""
import json
import logging
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

import httpx

from . import config, db

log = logging.getLogger("selvam")
logging.getLogger("httpx").setLevel(logging.WARNING)  # the request address carries the key

# (name shown, unit, Google Finance symbol). The screens find each one by the first word of its name.
SYMBOLS = [("Equity: Nifty 50", "points", "NIFTY_50:INDEXNSE"),
           ("Gold ETF, 1 unit", "₹", "GOLDBEES:NSE"),
           ("Silver ETF, 1 unit", "₹", "SILVERBEES:NSE")]
FRESH_SECONDS = 24 * 3600
RETRY_SECONDS = 6 * 3600  # after a failure, so that visitors do not use up the searches
KEY = "market_prices"
_lock = threading.Lock()


def fetch(symbol: str) -> dict:
    # IPv4 only, as in prices.py.
    with httpx.Client(transport=httpx.HTTPTransport(local_address="0.0.0.0"), timeout=15) as client:
        reply = client.get("https://serpapi.com/search.json", params={
            "engine": "google_finance", "q": symbol, "window": "6M", "hl": "en", "api_key": config.SERPAPI_KEY})
        reply.raise_for_status()
        return reply.json()


def series(reply: dict) -> tuple[list, list, str]:
    """The first price, then the last price of each later month; their month names; and the last date."""
    points = [(datetime.strptime(p["date"].split(",")[0], "%b %d %Y").date(), round(float(p["price"]), 2))
              for p in reply.get("graph") or [] if p.get("date") and p.get("price")]
    if len(points) < 2:
        raise ValueError("no price history")
    points.sort()
    start = points[0]
    ends = {(day.year, day.month): (day, price) for day, price in points}
    ends.pop((start[0].year, start[0].month), None)
    kept = [start] + list(ends.values())[-6:]
    return [price for _, price in kept], [f"{day:%b}" for day, _ in kept], points[-1][0].isoformat()


def fetch_all() -> dict:
    with ThreadPoolExecutor(len(SYMBOLS)) as pool:
        replies = list(pool.map(fetch, [symbol for _, _, symbol in SYMBOLS]))
    trends, dates = [], []
    for (name, unit, _), reply in zip(SYMBOLS, replies):
        values, labels, last = series(reply)
        trends.append({"name": name, "unit": unit, "values": values, "labels": labels})
        dates.append(last)
    return {"trends": trends, "as_of": min(dates)}


def _load() -> dict:
    with db.connect() as con:
        row = db.one(con, "SELECT value FROM settings WHERE key = ?", KEY)
    return json.loads(row["value"]) if row else {}


def _save(kept: dict):
    with db.connect() as con:
        con.execute("INSERT INTO settings (key, value) VALUES (?, ?) "
                    "ON CONFLICT (key) DO UPDATE SET value = excluded.value", (KEY, json.dumps(kept)))


def latest() -> dict | None:
    """{"trends": [...], "as_of": date}, up to a day old, or older when a refresh fails. None without any."""
    if not config.SERPAPI_KEY:
        return None
    with _lock:
        kept, now = _load(), time.time()
        if now - kept.get("at", 0) < FRESH_SECONDS or now - kept.get("tried", 0) < RETRY_SECONDS:
            return kept.get("data")
        try:
            kept = {"at": now, "data": fetch_all()}
        except Exception as e:
            log.warning("Market prices could not be fetched: %s %s", type(e).__name__,
                        getattr(getattr(e, "response", None), "status_code", ""))
            kept = {**kept, "tried": now}
        _save(kept)
        return kept.get("data")
