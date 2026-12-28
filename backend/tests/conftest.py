import os

import pytest
from fastapi.testclient import TestClient

from app import agents, auth, config, limits, resilience, settings


@pytest.fixture(autouse=True)
def fresh(monkeypatch):
    """No test spends Sarvam credit, and limits and breakers do not carry over between tests."""
    monkeypatch.setattr(config, "SARVAM_API_KEY", "")
    monkeypatch.setattr(config, "SERPAPI_KEY", "")
    monkeypatch.setattr(config, "MARKET_DATA_URL", "")
    monkeypatch.setenv("DEMO_TODAY", "2026-12-24")  # the date the expected figures were worked out for
    limits._recent.clear()
    limits._translated.clear()
    resilience.reset()


@pytest.fixture
def client(tmp_path, monkeypatch):
    """A fresh database for each test. Set TEST_DATABASE_URL to run the same tests on Postgres."""
    limits._recent.clear()
    auth._attempts.clear()
    resilience.reset()
    agents._cache.clear()
    monkeypatch.setattr(config, "DB_PATH", str(tmp_path / "test.db"))
    monkeypatch.setattr(config, "DATABASE_URL", os.getenv("TEST_DATABASE_URL", ""))
    monkeypatch.setattr(config, "ADMIN_PASSWORD", "a-long-test-password")
    from app import db, main
    with db.connect() as con:
        if config.DATABASE_URL:
            con.execute("DROP SCHEMA public CASCADE")
            con.execute("CREATE SCHEMA public")
    db.init()
    settings._cache["values"] = None
    auth.ensure_admin()
    for router_module in (main.features.ask,):
        for name, text in getattr(router_module, "PROMPTS", {}).items():
            settings.register_prompt(name, text)
    with TestClient(main.app) as c:
        yield c
