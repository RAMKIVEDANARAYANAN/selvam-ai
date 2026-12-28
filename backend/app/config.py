import os
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

_env = ROOT / ".env"
if _env.exists():
    for line in _env.read_text(encoding="utf-8-sig").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip("\"'"))

SARVAM_API_KEY = os.getenv("SARVAM_API_KEY", "")

# The sample household's dates were written as of this day. They move forward with today, so bills do not all go overdue.
SAMPLE_WRITTEN = date(2026, 12, 24)
INDIA = timezone(timedelta(hours=5, minutes=30))


def __getattr__(name: str):
    """DEMO_TODAY is today's date in India, unless the environment pins it (the tests do)."""
    if name == "DEMO_TODAY":
        return os.getenv("DEMO_TODAY") or datetime.now(INDIA).date().isoformat()
    raise AttributeError(name)


def sample(day: str) -> str:
    """A sample date, moved by the same number of days as today has moved."""
    today = date.fromisoformat(__getattr__("DEMO_TODAY"))
    return (date.fromisoformat(day) + (today - SAMPLE_WRITTEN)).isoformat()


DB_PATH = os.getenv("DB_PATH", str(ROOT / "selvam.db"))
DATABASE_URL = os.getenv("DATABASE_URL", "")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
SESSION_SECRET = os.getenv("SESSION_SECRET", "")
# A second, read-only account. Optional.
VIEWER_PASSWORD = os.getenv("VIEWER_PASSWORD", "")
# Shows the admin and viewer passwords on the login page. Only for a demo: anyone who opens it can use them.
DEMO_LOGINS = os.getenv("DEMO_LOGINS", "").lower() == "true"
DIST = ROOT / "frontend" / "dist"
SAMPLES = ROOT / "samples"
# SMS reminders. All are optional: without them messages are previewed, not sent.
TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_FROM = os.getenv("TWILIO_FROM", "")
SMS_ALLOWED_NUMBERS = {n.strip() for n in os.getenv("SMS_ALLOWED_NUMBERS", "").split(",") if n.strip()}
CRON_SECRET = os.getenv("CRON_SECRET", "")
# Optional: a serpapi.com key turns on live price search. Without it, sample listings are shown.
SERPAPI_KEY = os.getenv("SERPAPI_KEY", "")
# Optional JSON feed of FD rates and price trends. Without it, sample figures are shown.
MARKET_DATA_URL = os.getenv("MARKET_DATA_URL", "")
