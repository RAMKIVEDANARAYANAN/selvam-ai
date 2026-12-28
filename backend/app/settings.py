"""Settings and prompts an admin can change without a deployment."""
import os
import time
from datetime import datetime, timezone

from . import db

MODELS = ["sarvam-105b", "sarvam-105b-conversations"]

# name: (default, type, minimum, maximum, label)
SPEC = {
    "model": ("sarvam-105b", str, None, None, "Model"),
    "temperature": (0.2, float, 0, 1, "Temperature"),
    "max_tokens": (1000, int, 100, 4000, "Longest reply (tokens)"),
    "per_minute": (int(os.getenv("AI_PER_MINUTE", "20")), int, 1, 1000, "AI requests per visitor per minute"),
    "per_day": (int(os.getenv("AI_PER_DAY", "500")), int, 1, 100000, "AI requests per day, all visitors"),
    "guardrails": (True, bool, None, None, "Guardrails"),
    "planner": (True, bool, None, None, "Planner for complex questions"),
    "reflection": (True, bool, None, None, "Reflection: review and rewrite"),
    "cache": (True, bool, None, None, "Reuse answers to repeated questions"),
    "price_input": (4.0, float, 0, 100000, "₹ per million input tokens"),
    "price_cached": (2.5, float, 0, 100000, "₹ per million cached input tokens"),
    "price_output": (16.0, float, 0, 100000, "₹ per million output tokens"),
    "price_vision": (0.0, float, 0, 10000, "₹ per document read"),
    "price_stt": (0.0, float, 0, 10000, "₹ per voice question"),
    "price_sms": (0.0, float, 0, 10000, "₹ per SMS"),
    "price_tts": (0.0, float, 0, 10000, "₹ per 1,000 characters spoken"),
}
_cache = {"at": 0.0, "values": None, "key": None}


def parse(key, raw):
    default, kind, low, high, label = SPEC[key]
    if kind is bool:
        if str(raw).lower() not in ("true", "false"):
            raise ValueError(f"{label} must be on or off")
        return str(raw).lower() == "true"
    if key == "model":
        if raw not in MODELS:
            raise ValueError("Unknown model")
        return raw
    value = kind(raw)
    if not low <= value <= high:
        raise ValueError(f"{label} must be between {low} and {high}")
    return value


def all_values() -> dict:
    from . import config
    key = config.DATABASE_URL or config.DB_PATH
    if _cache["values"] is None or _cache["key"] != key or time.monotonic() - _cache["at"] > 10:
        with db.connect() as con:
            saved = {r["key"]: r["value"] for r in db.rows(con, "SELECT * FROM settings")}
        values = {k: spec[0] for k, spec in SPEC.items()}
        for k, raw in saved.items():
            if k in SPEC:
                values[k] = parse(k, raw)
        _cache.update(at=time.monotonic(), values=values, key=key)
    return _cache["values"]


def get(key):
    return all_values()[key]


def save(changes: dict):
    parsed = {k: parse(k, v) for k, v in changes.items() if k in SPEC}
    with db.connect() as con:
        for k, v in parsed.items():
            con.execute("INSERT INTO settings (key, value) VALUES (?, ?) "
                        "ON CONFLICT (key) DO UPDATE SET value = excluded.value", (k, str(v)))
    _cache["values"] = None


def now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def register_prompt(name: str, body: str):
    """The built-in text is version 1. A newer built-in text is added, but never replaces an admin's choice."""
    with db.connect() as con:
        if db.one(con, "SELECT id FROM prompts WHERE name = ? AND body = ?", name, body):
            return
        chosen = db.one(con, "SELECT author FROM prompts WHERE name = ? AND active = 1", name)
        keep = bool(chosen) and chosen["author"] != "built-in"
        if not keep:
            con.execute("UPDATE prompts SET active = 0 WHERE name = ?", (name,))
        db.insert(con, "prompts", name=name, body=body, active=0 if keep else 1, created=now(), author="built-in")


def prompt(name: str, default: str):
    """Returns (text, version id). Falls back to the built-in text if none is stored."""
    with db.connect() as con:
        row = db.one(con, "SELECT id, body FROM prompts WHERE name = ? AND active = 1", name)
    return (row["body"], row["id"]) if row else (default, None)
