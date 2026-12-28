from app import sarvam, translate


def test_summary_has_the_days_facts_without_voice(client):
    reply = client.post("/api/briefing", json={"lang": "en"}).json()
    text = " ".join(reply["lines"])
    assert reply["audio"] is None and reply["lang"] == "en"
    assert "Rama Family" in text and "Electricity bill" in text and "₹2,340" in text


def test_tamil_is_written_by_hand_and_spoken(client, monkeypatch):
    spoken = []
    monkeypatch.setattr(sarvam, "speak", lambda text, language: spoken.append(language) or b"sound")
    reply = client.post("/api/briefing", json={"lang": "ta"}).json()
    assert "ராமா குடும்பம்" in reply["lines"][0] and reply["audio"] and spoken == ["ta-IN"]


def test_a_failed_translation_falls_back_to_english(client, monkeypatch):
    monkeypatch.setattr(translate, "one", lambda text, lang: None)
    reply = client.post("/api/briefing", json={"lang": "hi"}).json()
    assert reply["lang"] == "en" and reply["lines"][0].startswith("Hello")
