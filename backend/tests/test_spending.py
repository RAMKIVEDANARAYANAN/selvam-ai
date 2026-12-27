from app import sarvam


def test_dictate_hears_an_expense_and_prism_sorts_it(client, monkeypatch):
    monkeypatch.setattr(sarvam, "dictate", lambda *a: "Spent 250 rupees on vegetables")
    monkeypatch.setattr(sarvam, "decide", lambda *a: {"choice": "Groceries"})
    heard = client.post("/api/expenses/hear", files={"file": ("a.webm", b"x", "audio/webm")}).json()
    assert (heard["amount"], heard["category"]) == (250, "Groceries")


def test_an_off_topic_question_never_reaches_the_model(client, monkeypatch):
    monkeypatch.setattr(sarvam, "decide", lambda *a: {"noul": 0.02})
    monkeypatch.setattr(sarvam, "chat", lambda *a: (_ for _ in ()).throw(AssertionError("called")))
    assert client.post("/api/ask", json={"text": "Which is the tallest mountain?"}).json()["refused"] is True


def test_search_returns_the_closest_transactions(client, monkeypatch):
    monkeypatch.setattr(sarvam, "embed", lambda texts: [[1.0, 0.0] if "petrol" in t or "City Fuel" in t else [0.0, 1.0] for t in texts])
    found = client.post("/api/transactions/search", json={"text": "petrol"}).json()
    assert [r["merchant"] for r in found] == ["City Fuel"]
