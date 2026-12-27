"""Structured logs with a request id. Keys and personal details are masked before anything is written."""
import json
import logging
import re
import sys
import time
import uuid
from collections import deque
from contextvars import ContextVar

request_id: ContextVar[str] = ContextVar("request_id", default="-")
RECENT = deque(maxlen=300)  # the latest entries, for the admin screen

MASKS = [
    (re.compile(r"\bsk_[A-Za-z0-9_\-]{8,}"), "[key]"),
    (re.compile(r"(?i)(api[-_ ]?(?:subscription[-_ ]?)?key|password|authorization)([\"'=: ]+)[^\s\"',}]+"), r"\1\2[hidden]"),
    (re.compile(r"postgres(?:ql)?://[^\s\"']+"), "[database]"),
    (re.compile(r"(?i)(twilio[_ ]?auth[_ ]?token|cron[_ ]?secret)([\"'=: ]+)[^\s\"',}]+"), r"\1\2[hidden]"),
    (re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b"), "[pan]"),
    (re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+"), "[email]"),
    (re.compile(r"(?<![\d.₹,])(?:\+91[ -]?)?[6-9]\d{9}(?!\d)"), "[phone]"),
    (re.compile(r"(?<![\d.₹,])(?:\d[ -]?){12,19}(?<=\d)(?!\d)"), "[number]"),
]


def mask(text) -> str:
    text = str(text)
    for pattern, replacement in MASKS:
        text = pattern.sub(replacement, text)
    return text


class JsonFormatter(logging.Formatter):
    def format(self, record):
        entry = {"at": time.strftime("%Y-%m-%dT%H:%M:%S", time.gmtime(record.created)) + "Z",
                 "level": record.levelname, "request_id": request_id.get(), "message": mask(record.getMessage())}
        entry.update({k: mask(v) if isinstance(v, str) else v for k, v in getattr(record, "data", {}).items()})
        if record.exc_info:
            entry["error"] = mask(self.formatException(record.exc_info))[-1500:]
        RECENT.append(entry)
        return json.dumps(entry, ensure_ascii=False)


def setup():
    log = logging.getLogger("selvam")
    if not log.handlers:
        handler = logging.StreamHandler(sys.stdout)
        handler.setFormatter(JsonFormatter())
        log.addHandler(handler)
        log.setLevel(logging.INFO)
        log.propagate = False


def new_request_id() -> str:
    value = uuid.uuid4().hex[:12]
    request_id.set(value)
    return value
