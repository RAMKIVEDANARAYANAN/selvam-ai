import pytest

from app import config, limits, resilience


@pytest.fixture(autouse=True)
def fresh(monkeypatch):
    """No test spends Sarvam credit, and limits and breakers do not carry over between tests."""
    monkeypatch.setattr(config, "SARVAM_API_KEY", "")
    limits._recent.clear()
    limits._translated.clear()
    resilience.reset()
