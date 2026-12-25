from fastapi.testclient import TestClient

from app import config, db, sarvam
from app.features.spending import amount_in
from app.main import app


def test_the_amount_is_read_from_what_was_said():
    assert amount_in("I spent ₹1,250 on 2 bags of rice") == 1250
    assert amount_in("காய்கறிக்கு 250 ரூபாய்") == 250
    assert amount_in("vegetables") is None


def test_an_expense_is_saved_only_when_confirmed(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DB_PATH", str(tmp_path / "t.db"))
    db.init()
    monkeypatch.setattr(sarvam, "dictate", lambda *a: "Spent 250 rupees on vegetables")
    monkeypatch.setattr(sarvam, "decide", lambda *a: {"choice": "Groceries"})
    client = TestClient(app)
    before = len(client.get("/api/transactions").json())
    heard = client.post("/api/expenses/hear", files={"file": ("a.webm", b"x", "audio/webm")}).json()
    assert (heard["amount"], heard["category"]) == (250, "Groceries")
    assert len(client.get("/api/transactions").json()) == before
    client.post("/api/expenses", json={k: heard[k] for k in ("text", "amount", "category")})
    assert client.get("/api/transactions").json()[0]["amount"] == -250


def test_an_off_topic_question_never_reaches_the_model(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DB_PATH", str(tmp_path / "t.db"))
    db.init()
    monkeypatch.setattr(sarvam, "decide", lambda *a: {"noul": 0.02})
    monkeypatch.setattr(sarvam, "chat", lambda *a: (_ for _ in ()).throw(AssertionError("called")))
    reply = TestClient(app).post("/api/ask", json={"text": "Who won the match?"}).json()
    assert reply["evidence"] == [] and "family" in reply["answer"]
