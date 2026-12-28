from datetime import date, datetime

from app import config


def test_today_is_the_real_date_unless_pinned(client, monkeypatch):
    monkeypatch.delenv("DEMO_TODAY")
    assert config.DEMO_TODAY == datetime.now(config.INDIA).date().isoformat()


def test_the_sample_household_moves_with_the_date(client, monkeypatch):
    monkeypatch.setenv("DEMO_TODAY", "2027-08-10")
    today = date(2027, 8, 10)
    home = client.get("/api/home").json()
    due = [date.fromisoformat(b["due"]) for b in home["obligations"] if b["status"] == "unpaid"]
    assert home["today"] == "2027-08-10" and len(due) == 4 and all(0 < (d - today).days <= 30 for d in due)
    spent = client.get("/api/spending").json()
    assert spent["month"] == "Aug 2027" and spent["months"][-1]["label"] == "Aug"
    assert client.get("/api/tax").json()["ends"] == "2028-03-31"
    assert all(s["next"] > "2027-08-10" for s in client.get("/api/investments").json()["sips"])


def test_monthly_savings_are_shown_beside_one_time_ones_not_added(client):
    home = client.get("/api/home").json()
    assert home["potential"] == 0 and home["potential_monthly"] == 200
