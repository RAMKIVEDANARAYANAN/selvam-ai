from app import sarvam

CAR = {"type": "car", "month": "2027-06", "amount": 800000, "down": 160000, "rate": 9.5, "years": 5, "monthly": 6000}


def project(client, *events, **money):
    body = {"events": list(events)}
    if money:
        body["money"] = {**client.get("/api/twin").json()["money"], **money}
    r = client.post("/api/twin", json=body)
    assert r.status_code == 200, r.text
    return r.json()


def test_no_events_gives_two_equal_lines(client):
    d = project(client)
    assert len(d["months"]) == 36 and d["months"][0] == "Jan 2027"
    assert d["base"] == d["plan"] and not d["notes"]


def test_a_car_costs_money_and_delays_goals(client):
    d = project(client, CAR)
    assert d["plan"]["balance"][:5] == d["base"]["balance"][:5]
    assert d["plan"]["end"] < d["base"]["end"]
    assert any(g["lost"] or (g["slip"] or 0) > 0 for g in d["goals"])


def test_a_long_job_loss_uses_emergency_money_then_runs_out(client):
    d = project(client, {"type": "job", "month": "2027-01", "months": 24, "percent": 100})
    assert d["plan"]["dips"] and d["plan"]["out"] and d["plan"]["dips"] <= d["plan"]["out"]
    assert "runs out" in d["notes"][0]


def test_a_raise_helps_and_so_does_closing_a_loan_early(client):
    assert project(client, {"type": "raise", "month": "2027-01", "percent": 20})["plan"]["end"] > project(client)["base"]["end"]
    d = project(client, {"type": "prepay", "month": "2027-01", "amount": 20000, "loan": 500000, "rate": 9, "months": 36})
    assert d["plan"]["balance"][0] < d["base"]["balance"][0]


def test_a_later_car_is_suggested_when_money_is_tight(client):
    d = project(client, {**CAR, "month": "2027-01", "down": 500000})
    assert d["plan"]["dips"] and any("later" in n or "cheaper" in n for n in d["notes"])


def test_events_outside_three_years_are_refused(client):
    for month in ("2026-12", "2030-01", "2027-13"):
        assert client.post("/api/twin", json={"events": [{**CAR, "month": month}]}).status_code == 422


def test_a_question_becomes_events_to_confirm(client, monkeypatch):
    monkeypatch.setattr(sarvam, "chat", lambda *a: '{"events": [{"type": "car", "month": "2027-06", "amount": 1000000},'
                        ' {"type": "lottery"}, {"type": "raise", "month": "2040-01"}]}')
    events = client.post("/api/twin/read", json={"text": "What if we buy a 10 lakh car in June?"}).json()["events"]
    assert len(events) == 1 and events[0]["down"] == 200000 and events[0]["years"] == 5


def test_a_question_with_no_change_is_turned_back(client, monkeypatch):
    monkeypatch.setattr(sarvam, "chat", lambda *a: '{"events": []}')
    assert client.post("/api/twin/read", json={"text": "How are you?"}).status_code == 422
