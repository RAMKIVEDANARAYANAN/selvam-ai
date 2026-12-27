from app import config, planner, sarvam

SAMPLE = config.SAMPLES / "statement_12_months.csv"


def upload(client, data, name="s.csv"):
    return client.post("/api/statement", files={"file": (name, data, "text/csv")})


def test_the_monthly_amount_reaches_the_goal():
    need = planner.needed_monthly(100000, 0, 6.5, 24, 0)
    assert planner.balance(0, need, 6.5, 24, 0) >= 100000 > planner.balance(0, need - 100, 6.5, 24, 0)
    assert planner.needed_monthly(1000, 5000, 6.5, 12, 0) == 0
    assert planner.months_to_reach({"cost": 1000, "saved": 0, "inflation": 0}, 0, 6.5, 0) is None


def test_the_plan_funds_goals_in_order_and_never_overspends(client):
    d = client.get("/api/plan").json()
    assert sum(g["planned"] for g in d["goals"]) + d["unallocated"] == d["flow"]["investible"]
    assert d["goals"][0]["id"] == "emergency" and d["goals"][0]["on_track"]
    assert d["net_worth"] == d["total_assets"] - d["owed"]
    assert any("term insurance" in a for a in d["actions"])


def test_goals_can_be_added_changed_and_removed(client):
    d = client.post("/api/plan/goals", json={"name": "New car", "cost": 900000, "years": 4}).json()
    car = d["goals"][-1]
    assert car["name"] == "New car" and car["term"] == "Medium term" and car["target"] > 900000
    d = client.post(f"/api/plan/goals/{car['id']}/first").json()
    assert d["goals"][-2]["id"] == car["id"]
    d = client.delete(f"/api/plan/goals/{car['id']}").json()
    assert all(g["id"] != car["id"] for g in d["goals"])
    assert client.post("/api/plan/goals", json={"name": "x", "cost": -1, "years": 1}).status_code == 422


def test_a_statement_is_sorted_and_odd_payments_are_flagged(client):
    r = upload(client, SAMPLE.read_bytes())
    a = r.json()["analysis"]
    assert a["months_count"] == 12 and a["average_income"] == 145000
    kinds = {f["kind"] for f in a["flags"]}
    assert {"duplicate", "failed", "foreign", "fee", "new_payee", "unusual"} <= kinds
    assert "9876543210" not in r.text and "Dispute of a debit" in a["flags"][0]["letter"]
    assert any(x["merchant"].startswith("Netflix") and x["rose_from"] == 499 for x in a["recurring"])
    assert client.get("/api/plan").json()["flow"]["basis"] == "your uploaded statement"
    client.delete("/api/statement")
    assert client.get("/api/statement").json()["analysis"] is None


def test_a_bad_file_is_refused_politely(client):
    assert upload(client, b"hello,world\n1,2\n").status_code == 422
    assert upload(client, b"x", "a.exe").status_code == 415


def test_a_scanned_statement_goes_to_vision(client, monkeypatch):
    monkeypatch.setattr(sarvam, "extract_statement", lambda *a: [
        {"date": "2026-12-05", "description": "SMS CHARGES 123456789", "debit": 25}])
    a = upload(client, b"%PDF", "d.pdf").json()["analysis"]
    assert a["flags"][0]["kind"] == "fee" and "123456789" not in a["flags"][0]["narration"]


def test_the_report_is_a_pdf(client):
    r = client.get("/api/report/plan.pdf")
    assert r.content.startswith(b"%PDF") and len(r.content) > 20000
    upload(client, SAMPLE.read_bytes())
    assert len(client.get("/api/report/plan.pdf").content) > len(r.content)


def test_ask_can_say_when_the_trip_is_reached(client, monkeypatch):
    monkeypatch.setattr(sarvam, "chat", lambda *a: "The family foreign trip is reached in 18 months.")
    r = client.post("/api/ask", json={"text": "When can we go on the trip?"}).json()
    assert "Look up life goals" in [s["name"] for s in r["steps"]] and "fallback" not in r


def test_a_dispute_question_reads_the_statement(client, monkeypatch):
    monkeypatch.setattr(sarvam, "chat", lambda *a: "No statement has been uploaded.")
    r = client.post("/api/ask", json={"text": "Any payment I should dispute?"}).json()
    assert "Look at the bank statement" in [s["name"] for s in r["steps"]]


def test_the_sample_statements_are_intact():
    assert (config.SAMPLES / "statement_december.pdf").read_bytes().startswith(b"%PDF")
