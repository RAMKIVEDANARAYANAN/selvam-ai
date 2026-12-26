"""Timeouts, retries for temporary errors, and a circuit breaker for each Sarvam service."""
import logging
import random
import time

log = logging.getLogger("selvam")

TIMEOUTS = {"chat": 30, "vision": 60, "stt": 30, "tts": 30, "translate": 20, "dictate": 30, "decide": 10, "embed": 30}  # seconds
ATTEMPTS = {"chat": 3, "vision": 2, "stt": 2, "tts": 2, "translate": 2, "dictate": 2, "decide": 2, "embed": 2}
FAILURES_TO_OPEN = 3
OPEN_SECONDS = 30
TRANSIENT_STATUS = {408, 409, 425, 429, 500, 502, 503, 504}


class Unavailable(RuntimeError):
    """The breaker is open: the service is not called."""


class Breaker:
    def __init__(self):
        self.failures = 0
        self.opened_at = None

    @property
    def state(self):
        if self.opened_at is None:
            return "closed"
        return "half-open" if time.monotonic() - self.opened_at >= OPEN_SECONDS else "open"

    def success(self):
        self.failures, self.opened_at = 0, None

    def failure(self):
        self.failures += 1
        if self.failures >= FAILURES_TO_OPEN:
            self.opened_at = time.monotonic()


breakers = {name: Breaker() for name in TIMEOUTS}


def reset():
    for name in breakers:
        breakers[name] = Breaker()


def transient(error: Exception) -> bool:
    status = getattr(error, "status_code", None)
    if status is not None:
        return status in TRANSIENT_STATUS
    name = type(error).__name__
    return isinstance(error, (TimeoutError, ConnectionError)) or "Timeout" in name or "Connect" in name


def call(service: str, fn, sleep=time.sleep):
    breaker = breakers[service]
    if breaker.state == "open":
        raise Unavailable(f"{service} is paused after repeated failures")
    attempts = 1 if breaker.state == "half-open" else ATTEMPTS[service]
    for attempt in range(1, attempts + 1):
        try:
            result = fn()
        except Exception as error:
            if not transient(error):
                raise  # a bad request says nothing about the health of the service
            log.warning("Sarvam call failed", extra={"data": {"service": service, "attempt": attempt,
                                                              "error_type": type(error).__name__}})
            if attempt == attempts:
                breaker.failure()
                raise
            sleep(0.5 * 2 ** (attempt - 1) + random.random() / 4)
        else:
            breaker.success()
            return result
