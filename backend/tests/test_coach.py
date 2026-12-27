from app import coach, sarvam


def test_safe_to_save_adds_up(client):
    d = client.get("/api/safe-to-save").json()
    left = d["income"] - sum(x["amount"] for x in d["lines"])
    assert d["safe"] == int(left // 100 * 100) == 48200 and d["short"] == 0


def test_a_salary_break_is_worked_out(client):
    r = client.post("/api/what-if", json={"months_without_salary": 2}).json()
    assert r["needed"] == r["essentials"] * 2 and r["left"] == r["cushion"] - r["needed"]
    assert any("pause the SIPs" in a for a in r["actions"])
    long = client.post("/api/what-if", json={"months_without_salary": 12}).json()
    assert long["left"] < 0 and any("short by" in a for a in long["actions"])
    assert client.post("/api/what-if", json={"months_without_salary": 13}).status_code == 422


def test_reminders_list_what_is_due_this_week(client):
    d = client.get("/api/nudges").json()
    assert [b["title"] for b in d["reminders"]["bills"]] == ["Electricity bill"]
    assert d["reminders"]["sips"][0]["charge"] == 590 and "SEBI" in d["note"][0]


def test_nudges_promise_nothing(client):
    text = " ".join(n["title"][0] + " " + n["text"][0] for n in coach.NUDGES).lower()
    assert "guarantee" not in text and "return" not in text


def test_ask_can_say_what_is_safe_to_save(client, monkeypatch):
    monkeypatch.setattr(sarvam, "chat", lambda *a: "It is safe to save ₹48,200 this month.")
    r = client.post("/api/ask", json={"text": "How much is safe to save?"}).json()
    assert "Work out what is safe to save" in [s["name"] for s in r["steps"]]
    assert "48,200" in r["answer"] and "fallback" not in r
