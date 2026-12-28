"""Finds listed prices through SerpApi's Google Shopping search. Without a key it returns made-up listings.

Only the product name typed by the person is sent. Results are what a search returned, not checked prices:
the person ticks the right ones. The key is in the request address, so that address is never logged."""
import logging
import re
import time

import httpx
from fastapi import HTTPException

from . import config

log = logging.getLogger("selvam")
# httpx logs each request address, and this one carries the key.
logging.getLogger("httpx").setLevel(logging.WARNING)

SEARCHES_PER_DAY = 20   # the free plan is small, and the app is public
KEEP_SECONDS = 6 * 3600
_kept: dict[str, tuple[float, list]] = {}
_used = {"date": "", "count": 0}

SAMPLE_ITEM = "Sample Phone 256 GB"
SAMPLE = [("Sample Store A", 131900, 0, ""), ("Sample Store B", 134900, 0, ""), ("Sample Store C", 133900, 99, ""),
          ("Sample Resale Shop", 109900, 0, "refurbished")]


def sample() -> dict:
    return {"sample": True, "item": SAMPLE_ITEM, "results": [
        {"title": SAMPLE_ITEM, "store": store, "price": price, "delivery": delivery, "condition": condition, "link": ""}
        for store, price, delivery, condition in SAMPLE]}


def delivery_fee(text: str) -> int:
    """The charge printed beside a listing; 0 when it is free or not stated."""
    found = re.search(r"₹\s?([\d,]+)(?:\.\d+)?\s*delivery", text or "", re.I)
    return int(found.group(1).replace(",", "")) if found else 0


def listings(reply: dict) -> list[dict]:
    found = []
    for row in reply.get("shopping_results") or []:
        price = row.get("extracted_price")
        if not isinstance(price, (int, float)) or price <= 0 or "₹" not in str(row.get("price", "")):
            continue
        link = str(row.get("product_link") or "")
        found.append({"title": str(row.get("title") or "")[:120], "store": str(row.get("source") or "Store")[:40],
                      "price": round(price), "delivery": delivery_fee(str(row.get("delivery") or "")),
                      "condition": str(row.get("second_hand_condition") or "")[:20],
                      "link": link if link.startswith("https://") else ""})
        if len(found) == 12:
            break
    return found


def fetch(query: str) -> dict:
    # IPv4 only: where IPv6 is advertised but does not work, each search would wait over 40 seconds for it to fail.
    with httpx.Client(transport=httpx.HTTPTransport(local_address="0.0.0.0"), timeout=20) as client:
        reply = client.get("https://serpapi.com/search.json", params={
            "engine": "google_shopping", "q": query, "gl": "in", "hl": "en", "google_domain": "google.co.in",
            "api_key": config.SERPAPI_KEY})
        reply.raise_for_status()
        return reply.json()


def search(query: str) -> dict:
    if not config.SERPAPI_KEY:
        return sample()
    query = " ".join(query.split())
    key, now = query.lower(), time.time()
    if key in _kept and now - _kept[key][0] < KEEP_SECONDS:
        return {"sample": False, "item": query, "results": _kept[key][1]}
    today = time.strftime("%Y-%m-%d")
    if _used["date"] != today:
        _used.update(date=today, count=0)
    if _used["count"] >= SEARCHES_PER_DAY:
        raise HTTPException(429, "Today's price searches are used up. Type the prices or add a screenshot instead.")
    _used["count"] += 1
    try:
        reply = fetch(query)
        results = listings(reply)
        if reply.get("error") and not results:
            log.warning("Price search returned: %s", str(reply["error"])[:200])
    except Exception as e:
        log.warning("Price search failed: %s %s", type(e).__name__, getattr(getattr(e, "response", None), "status_code", ""))
        raise HTTPException(502, "Prices could not be fetched just now. Type them or add a screenshot instead.")
    if results:
        _kept[key] = (now, results)
    return {"sample": False, "item": query, "results": results}
