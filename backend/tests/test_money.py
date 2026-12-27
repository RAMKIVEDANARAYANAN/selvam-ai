from app import config, money, sarvam

SAMPLE = config.SAMPLES / "statement_12_months.csv"


def add(client, **more):
    body = {"merchant": "Tea", "amount": 100, "category": "Food and dining", "date": "2026-12-24", **more}
    return client.post("/api/expenses", json=body)


def test_an_added_expense_moves_the_budget_and_can_be_removed(client):
    before = next(b for b in client.get("/api/budgets").json()["budgets"] if b["category"] == "Food and dining")
    assert before["state"] == "close"
    after = next(b for b in add(client, amount=600).json()["budgets"] if b["category"] == "Food and dining")
    assert after["spent"] == before["spent"] + 600 and after["state"] == "over"
    row = next(r for r in client.get("/api/transactions").json()["rows"] if "id" in r)
    client.delete(f"/api/expenses/{row['id']}")
    assert all("id" not in r for r in client.get("/api/transactions").json()["rows"])
    assert add(client, category="Nonsense").status_code == 422 and add(client, amount=-1).status_code == 422


def test_budgets_can_be_changed_and_removed(client):
    rows = client.post("/api/budgets", json={"category": "Health", "limit": 3000}).json()["budgets"]
    assert any(b["category"] == "Health" for b in rows)
    rows = client.post("/api/budgets", json={"category": "Health", "limit": 0}).json()["budgets"]
    assert all(b["category"] != "Health" for b in rows)


def test_a_statement_drives_home_and_transactions(client):
    assert client.get("/api/spending").json()["source"] == "sample data"
    r = client.post("/api/statement", files={"file": ("s.csv", SAMPLE.read_bytes(), "text/csv")})
    assert "rows" not in r.json()["analysis"]
    spent = client.get("/api/spending").json()
    assert spent["source"] == "your uploaded statement" and spent["month"] == "Dec 2026" and len(spent["months"]) == 6
    assert client.get("/api/transactions").json()["total"] == 285
    client.delete("/api/statement")
    assert client.get("/api/spending").json()["source"] == "sample data"


def test_notes_are_read_without_the_model():
    assert money.guess("டீக்கு 100 ரூபாய்") == {"amount": 100, "merchant": "டீக்கு", "category": "Food and dining"}
    assert money.guess("spent Rs 1,200 on petrol")["category"] == "Fuel and travel"
    assert money.guess("bought something")["amount"] is None


def test_a_typed_note_is_read_and_the_figure_is_not_changed(client, monkeypatch):
    monkeypatch.setattr(sarvam, "chat", lambda *a: '{"amount": 1000, "merchant": "Tea stall", "category": "Food and dining"}')
    d = client.post("/api/expenses/read", json={"text": "tea 100"}).json()
    assert d["amount"] == 100 and d["merchant"] == "Tea stall" and d["date"] == config.DEMO_TODAY
    assert all("id" not in r for r in client.get("/api/transactions").json()["rows"])  # nothing saved yet


def test_a_receipt_photo_gives_a_draft(client, monkeypatch):
    monkeypatch.setattr(sarvam, "extract", lambda *a: {"provider": "Sample Grocers", "amount": 450, "date": "2027-01-08"})
    d = client.post("/api/expenses/photo", files={"file": ("r.png", b"x", "image/png")}).json()
    assert d["amount"] == 450 and d["category"] == "Groceries" and d["date"] == config.DEMO_TODAY
