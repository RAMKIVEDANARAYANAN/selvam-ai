import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

_env = ROOT / ".env"
if _env.exists():
    for line in _env.read_text(encoding="utf-8-sig").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip("\"'"))

SARVAM_API_KEY = os.getenv("SARVAM_API_KEY", "")
DEMO_TODAY = os.getenv("DEMO_TODAY", "2026-12-24")
DB_PATH = os.getenv("DB_PATH", str(ROOT / "selvam.db"))
DIST = ROOT / "frontend" / "dist"
SAMPLES = ROOT / "samples"
