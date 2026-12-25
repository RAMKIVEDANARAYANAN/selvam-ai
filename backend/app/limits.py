"""Keeps strangers on the public URL from using up the Sarvam credit."""
import os
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

PER_MINUTE = int(os.getenv("AI_PER_MINUTE", "8"))
PER_DAY = int(os.getenv("AI_PER_DAY", "500"))
_recent = defaultdict(deque)
_day = {"date": "", "count": 0}


def ai_call(request: Request):
    now = time.time()
    ip = request.headers.get("x-forwarded-for", request.client.host if request.client else "?").split(",")[-1].strip()
    calls = _recent[ip]
    while calls and now - calls[0] > 60:
        calls.popleft()
    today = time.strftime("%Y-%m-%d")
    if _day["date"] != today:
        _day.update(date=today, count=0)
    if len(calls) >= PER_MINUTE or _day["count"] >= PER_DAY:
        raise HTTPException(429, "Too many requests. Please try again in a minute.")
    calls.append(now)
    _day["count"] += 1
