"""A trace per AI request: its steps, tokens, cost and time. Text is masked before it is stored."""
import json
import logging
import threading
import time
from contextlib import contextmanager
from contextvars import ContextVar

from . import db, logs, settings

log = logging.getLogger("selvam")
KEEP = 1000  # older traces are deleted
LIMIT = 4000  # characters kept of each text
current: ContextVar = ContextVar("trace", default=None)
_lock = threading.Lock()  # agents run side by side
_span: ContextVar = ContextVar("span", default=None)


def short(value) -> str:
    if value is None:
        return ""
    text = value if isinstance(value, str) else json.dumps(value, ensure_ascii=False, default=str)
    return logs.mask(text)[:LIMIT]


class Trace:
    def __init__(self, kind, sid, question="", listener=None):
        self.kind, self.sid, self.question, self.listener = kind, sid, question, listener
        self.answer, self.status, self.flags, self.spans, self.context = "", "ok", [], [], []
        self.started = time.perf_counter()

    def emit(self, span):
        """Sends a visitor what a step is doing. Prompts, tokens and cost are never included."""
        if self.listener:
            self.listener({"type": "step", **{k: span[k] for k in ("key", "name", "kind", "status", "ms", "summary", "parent")}})


@contextmanager
def start(kind, sid, question="", listener=None):
    trace = Trace(kind, sid, question, listener)
    token = current.set(trace)
    try:
        yield trace
    except Exception:
        trace.status = "error"
        raise
    finally:
        current.reset(token)
        save(trace)


@contextmanager
def span(name, kind, input=None, parent=None):
    trace = current.get()
    data = {"key": 0, "name": name, "kind": kind, "status": "running", "ms": 0, "input": input, "output": None,
            "summary": "", "parent": parent, "model": None, "prompt_version": None,
            "tokens_in": 0, "tokens_out": 0, "tokens_cached": 0, "cost": 0.0}
    if trace:
        with _lock:
            trace.spans.append(data)
            data["key"] = len(trace.spans)
        trace.emit(data)
    token = _span.set(data)
    started = time.perf_counter()
    try:
        yield data
        if data["status"] == "running":
            data["status"] = "ok"
    except Exception as error:
        data["status"] = "error"
        data["output"] = type(error).__name__
        raise
    finally:
        _span.reset(token)
        data["ms"] = round((time.perf_counter() - started) * 1000)
        if trace:
            trace.emit(data)


def usage(model, tokens_in, tokens_out, tokens_cached=0):
    data = _span.get()
    if data is None:
        return
    fresh = max(tokens_in - tokens_cached, 0)
    data["model"] = model
    data["tokens_in"] += tokens_in
    data["tokens_out"] += tokens_out
    data["tokens_cached"] += tokens_cached
    data["cost"] += (fresh * settings.get("price_input") + tokens_cached * settings.get("price_cached")
                     + tokens_out * settings.get("price_output")) / 1_000_000


def charge(model, amount):
    """Cost of a service that is not billed by tokens."""
    data = _span.get()
    if data is not None:
        data["model"] = model
        data["cost"] += amount


def total(trace, key):
    return sum(s[key] for s in trace.spans)


def save(trace):
    try:
        with db.connect() as con:
            tid = db.insert(con, "traces", rid=logs.request_id.get(), sid=trace.sid, kind=trace.kind,
                            question=short(trace.question), answer=short(trace.answer), status=trace.status,
                            flags=", ".join(trace.flags), ms=round((time.perf_counter() - trace.started) * 1000),
                            tokens_in=total(trace, "tokens_in"), tokens_out=total(trace, "tokens_out"),
                            tokens_cached=total(trace, "tokens_cached"), cost=total(trace, "cost"),
                            created=settings.now())
            for s in trace.spans:
                db.insert(con, "spans", trace_id=tid, name=s["name"], kind=s["kind"], status=s["status"], ms=s["ms"],
                          input=short(s["input"]), output=short(s["output"]), model=s["model"],
                          prompt_version=s["prompt_version"], tokens_in=s["tokens_in"],
                          tokens_out=s["tokens_out"], cost=s["cost"])
            con.execute("DELETE FROM spans WHERE trace_id <= ?", (tid - KEEP,))
            con.execute("DELETE FROM traces WHERE id <= ?", (tid - KEEP,))
    except Exception:
        log.exception("Trace could not be saved")  # tracing must never break a request
