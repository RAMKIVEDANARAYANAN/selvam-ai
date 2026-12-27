from app import guardrails, invest, sarvam


def test_a_missed_sip_is_reported_with_its_cost(client):
    data = client.get("/api/investments").json()
    assert data["alerts"][0]["charge"] == 590 and "20" not in data["alerts"][0]["title"]
    assert "cancels the SIP" in data["alerts"][0]["text"]
    assert data["market"]["sample"] is True
    assert data["summary"]["value"] == sum(h["value"] for h in data["holdings"])


def test_guidance_names_nothing_to_buy(client):
    text = " ".join(g["title"] + " " + g["why"] for g in invest.guidance()).lower()
    assert "buy " not in text and "guaranteed" not in text


def test_the_investments_agent_answers_a_sip_question(client, monkeypatch):
    monkeypatch.setattr(sarvam, "chat", lambda *a: "The Sample Index Fund SIP was missed. The charge is about ₹590.")
    r = client.post("/api/ask", json={"text": "Did I miss any SIP?"}).json()
    names = [s["name"] for s in r["steps"]]
    assert "Investments agent" in names and "Check SIPs and instalments" in names
    assert "590" in r["answer"] and "fallback" not in r


def test_the_reminder_mentions_the_missed_sip(client):
    assert "Sample Index Fund SIP was missed on 5 Dec" in client.get("/api/reminders").json()["preview"]
