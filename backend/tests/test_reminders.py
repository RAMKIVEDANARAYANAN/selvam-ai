from app import config, sms

PHONE = "+919800000000"


def live(monkeypatch, sent, listed=(PHONE,)):
    for name in ("TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_FROM", "CRON_SECRET"):
        monkeypatch.setattr(config, name, "x-test-value")
    monkeypatch.setattr(config, "SMS_ALLOWED_NUMBERS", set(listed))
    monkeypatch.setattr(sms, "send", lambda phone, text: sent.append((phone, text)))


def subscribe(client, phone=PHONE):
    return client.post("/api/reminders/subscribe", json={"phone": phone, "consent": True})


def test_the_preview_lists_only_bills_due_within_a_week(client):
    preview = client.get("/api/reminders").json()["preview"]
    assert "Electricity bill: Rs 2,340, due 29 Dec (in 5 days)." in preview
    assert "Credit card" not in preview


def test_without_twilio_nothing_is_sent_and_the_number_is_not_kept(client):
    assert subscribe(client).json()["subscribed"] == "+91******0000"
    assert client.post("/api/reminders/send").json()["sent"] is False


def test_each_bill_is_reminded_once(client, monkeypatch):
    sent = []
    live(monkeypatch, sent)
    subscribe(client)
    headers = {"x-cron-secret": "x-test-value"}
    assert client.post("/api/reminders/run", headers=headers).json()["sent"] == 1
    assert client.post("/api/reminders/run", headers=headers).json()["sent"] == 0
    assert len(sent) == 1 and sent[0][0] == PHONE


def test_an_unlisted_number_is_never_texted(client, monkeypatch):
    sent = []
    live(monkeypatch, sent)
    subscribe(client, "+919811111111")
    assert client.post("/api/reminders/send").json()["sent"] is False
    assert sent == []


def test_the_scheduler_needs_the_secret(client, monkeypatch):
    assert client.post("/api/reminders/run").status_code == 401
    live(monkeypatch, [])
    assert client.post("/api/reminders/run", headers={"x-cron-secret": "wrong"}).status_code == 401


def test_consent_and_an_indian_mobile_number_are_needed(client):
    assert client.post("/api/reminders/subscribe", json={"phone": PHONE, "consent": False}).status_code == 422
    assert subscribe(client, "+15551234567").status_code == 422


def test_reset_forgets_the_number(client):
    subscribe(client)
    client.post("/api/reset")
    assert client.get("/api/reminders").json()["subscribed"] is None

def test_return_and_warranty_dates_are_in_the_message(client):
    preview = client.get("/api/reminders").json()["preview"]
    assert "Mixer grinder: return window ends in" in preview
