import pytest
from fastapi.testclient import TestClient

from app import config, resilience, sarvam

FEE = {"doc_type": "fee_notice", "provider": "Sunrise Public School", "amount": 100000, "date": "2027-01-15",
       "discount_percent": 10, "late_fee": 500,
       "instalment_dates": ["2027-01-15", "2027-04-15", "2027-07-15", "2027-10-15"]}
RECEIPT = {"doc_type": "payment_receipt", "provider": "Sunrise Public School", "amount": 90000, "date": "2027-01-10"}


@pytest.fixture
def client(tmp_path, monkeypatch):
    resilience.reset()
    monkeypatch.setattr(config, "DB_PATH", str(tmp_path / "test.db"))
    from app import db, main
    db.init()
    with TestClient(main.app) as c:
        yield c


def upload(client, monkeypatch, fields, content):
    monkeypatch.setattr(sarvam, "extract", lambda *a: fields)
    doc = client.post("/api/documents", files={"file": (f"{content}.png", content.encode(), "image/png")}).json()
    return client.post(f"/api/documents/{doc['id']}/confirm", json=fields)


def test_saving_is_verified_only_by_a_matching_receipt(client, monkeypatch):
    assert upload(client, monkeypatch, FEE, "notice").status_code == 200
    home = client.get("/api/home").json()
    assert home["potential"] == 10000
    oid = next(o["id"] for o in home["opportunities"] if o["saving"] == 10000)

    assert client.post(f"/api/opportunities/{oid}/approve").json()["state"] == "approved"
    assert client.get("/api/home").json()["verified"] == 1200

    upload(client, monkeypatch, {**RECEIPT, "amount": 25000}, "wrong")
    assert client.get("/api/home").json()["verified"] == 1200

    upload(client, monkeypatch, RECEIPT, "receipt")
    assert client.get("/api/home").json()["verified"] == 11200


def test_same_file_is_not_added_twice(client, monkeypatch):
    upload(client, monkeypatch, FEE, "notice")
    again = client.post("/api/documents", files={"file": ("n.png", b"notice", "image/png")}).json()
    assert again["duplicate"] is True


def test_visitors_do_not_see_each_others_data(client, monkeypatch):
    upload(client, monkeypatch, FEE, "notice")
    client.cookies.clear()
    assert client.get("/api/documents").json() == []


def test_dismissed_saving_is_not_shown(client):
    oid = next(o["id"] for o in client.get("/api/home").json()["opportunities"] if o["state"] == "potential")
    assert client.post(f"/api/opportunities/{oid}/dismiss").status_code == 200
    assert oid not in [o["id"] for o in client.get("/api/home").json()["opportunities"]]


def test_questions_are_answered_from_records_when_the_model_is_down(client, monkeypatch):
    def down(*a):
        raise TimeoutError()
    monkeypatch.setattr(sarvam, "chat", down)
    r = client.post("/api/ask", json={"text": "What is due?"}).json()
    assert r["fallback"] is True
    assert "Electricity bill: ₹2,340" in r["answer"]


def test_marking_an_unknown_bill_as_paid_is_refused(client):
    assert client.post("/api/obligations/999999/mark-paid").status_code == 404


def test_search_returns_nothing_when_no_entry_is_close(client, monkeypatch):
    monkeypatch.setattr(sarvam, "embed", lambda texts: [[1.0, 0.0]] + [[0.5, 0.0]] * (len(texts) - 1))
    from app.features import spending
    spending._vectors.clear()
    assert client.post("/api/transactions/search", json={"text": "cricket"}).json() == []
    spending._vectors.clear()

