import json

from app import sarvam


def reply(**change):
    return json.dumps({"choice": "wait", "summary": "Hold on for now.", "reasons": ["Spare money matters more."],
                       "check": "Check the warranty.", **change})


def test_a_view_on_the_purchase(client, monkeypatch):
    monkeypatch.setattr(sarvam, "chat", lambda system, user: reply())
    found = client.post("/api/verdict", json={"kind": "buy"}).json()
    assert found["choice"] == "wait" and found["lang"] == "en"


def test_a_made_up_figure_is_not_shown(client, monkeypatch):
    monkeypatch.setattr(sarvam, "chat", lambda system, user: reply(summary="A sale will cut ₹7,777 off."))
    assert client.post("/api/verdict", json={"kind": "buy"}).status_code == 502


def test_the_model_cannot_overrule_the_sums(client, monkeypatch):
    emi = {"price": 30000, "cash_discount": 1500, "months": 6, "fee": 199}
    monkeypatch.setattr(sarvam, "chat", lambda system, user: reply(choice="emi"))
    assert client.post("/api/verdict", json={"kind": "emi", "inputs": emi}).status_code == 502
    monkeypatch.setattr(sarvam, "chat", lambda system, user: reply(choice="pay_now"))
    assert client.post("/api/verdict", json={"kind": "emi", "inputs": emi}).status_code == 200


def test_views_on_a_loan_and_a_fee(client, monkeypatch):
    loan = {"outstanding": 2500000, "rate": 8.5, "months": 180, "extra_monthly": 2000}
    monkeypatch.setattr(sarvam, "chat", lambda system, user: reply(choice="pay_early"))
    assert client.post("/api/verdict", json={"kind": "prepay", "inputs": loan}).status_code == 200
    fee = {"fee": 100000, "discount": 10, "pay_on": "2027-01-15", "instalments": ["2027-01-15", "2027-04-15"]}
    monkeypatch.setattr(sarvam, "chat", lambda system, user: reply(choice="pay_in_full"))
    assert client.post("/api/verdict", json={"kind": "fee", "inputs": fee}).status_code == 200
    assert client.post("/api/verdict", json={"kind": "fee", "inputs": {}}).status_code == 422
