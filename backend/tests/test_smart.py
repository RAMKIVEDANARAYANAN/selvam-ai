from app import sarvam, smart


def test_points_are_valued_and_linked_to_the_trip(client):
    d = client.get("/api/smart").json()
    everyday = d["cards"][0]
    assert (everyday["cashback"], everyday["travel"], everyday["best"]) == (3100, 6200, "travel")
    assert d["trip"]["points_value"] == 12760
    assert d["trip"]["after"] < d["trip"]["before"]
    assert "18,450" in d["warning"]
    assert next(w for w in d["which"] if w["kind"] == "travel")["card"] == "Sample Travel Card"


def test_lapsed_points_are_worth_nothing():
    card = smart.card_view({**smart.CARDS[0], "expiry": "2026-01-01"})
    assert card["expired"] and card["cashback"] == card["travel"] == 0


def test_cards_can_be_added_and_removed(client):
    d = client.post("/api/smart/cards", json={"name": "My card", "points": 100}).json()
    new = d["cards"][-1]
    assert new["name"] == "My card" and len(d["cards"]) == 3
    assert len(client.delete(f"/api/smart/cards/{new['id']}").json()["cards"]) == 2
    assert client.delete("/api/smart/cards/nothing").status_code == 404


def test_scam_signs_in_english_and_tanglish():
    bad = smart.scam_signs("Your power will be disconnected tonight. Click http://bit.ly/x and share OTP")
    assert {s["id"] for s in bad} >= {"otp", "link", "hurry", "threat"}
    assert [s["id"] for s in smart.scam_signs("OTP sollunga sir")] == ["otp"]
    assert smart.scam_signs("Never share your OTP with anyone.") == []
    assert "not make it safe" in smart.scam_result([])["verdict"]


def test_the_model_can_add_a_warning_but_not_clear_one(client, monkeypatch):
    seen = []
    monkeypatch.setattr(sarvam, "chat", lambda system, user: seen.append(user) or
                        '{"warnings": ["The sender is unknown.", "This message is safe."]}')
    d = client.post("/api/smart/scam", json={"text": "Share your OTP for account 123456789"}).json()
    assert [s["id"] for s in d["signs"]] == ["otp", "model-0"] and d["level"] == "high"
    assert "123456789" not in seen[0]


def test_scam_check_still_works_without_the_model(client):
    d = client.post("/api/smart/scam", json={"text": "You won a lottery"}).json()
    assert d["level"] == "medium" and d["model_checked"] is False


def test_no_cost_emi_has_a_cost():
    r = smart.emi_check(price=30000, cash_discount=1500, months=6, fee=199, rate=15, savings_rate=0)
    assert r["monthly"] == 5000 and r["gst"] > 0
    assert r["extra"] == round(30000 + r["gst"] + r["fee"] - 28500, 2)


def test_prepaying_saves_months_and_interest(client):
    body = {"outstanding": 2500000, "rate": 8.5, "months": 180}
    same = client.post("/api/smart/prepay", json=body).json()
    assert same["months_saved"] == 0 and same["interest_saved"] == 0
    more = client.post("/api/smart/prepay", json={**body, "extra_monthly": 2000}).json()
    assert more["months_saved"] > 0 and more["interest_saved"] > 0


def test_electricity_slabs():
    assert smart.slab_cost(250, smart.SAMPLE_SLABS) == 100 * 2.35 + 50 * 4.7
    r = smart.power(330, 40, 60)
    assert r["projected"] == 495 and r["cut"] == 95 and r["saving"] > 0
    assert smart.power(50, 40, 60)["cut"] is None
    assert "already crossed" in smart.power(520, 58, 60)["advice"]


def test_yearly_pot_rolls_past_dates_forward():
    pot = smart.pot_view([{"id": "a", "name": "A", "amount": 1200, "due": "2026-03-01"}])
    assert pot["items"][0]["due"] == "2027-03-01" and pot["now"] == 400 and pot["monthly"] == 100


def test_warranty_dates_and_alerts(client):
    d = client.get("/api/smart").json()
    mixer = d["warranties"][0]
    assert mixer["return_by"] == "2026-12-27" and mixer["return_left"] == 3
    titles = " ".join(a["title"] for a in d["alerts"])
    assert "Mixer grinder: return window" in titles and "points lapse" in titles
    assert client.get("/api/nudges").json()["reminders"]["smart"]


def test_findings_need_a_statement_then_use_it(client):
    assert client.get("/api/smart").json()["findings"]["statement"] is False
    from app import config
    data = (config.SAMPLES / "statement_12_months.csv").read_bytes()
    assert client.post("/api/statement", files={"file": ("s.csv", data, "text/csv")}).status_code == 200
    f = client.get("/api/smart").json()["findings"]
    assert f["statement"] and f["subscriptions"] and f["charges_total"] > 0


def test_forgotten_money_is_marked(client):
    d = client.post("/api/smart/forgotten/bank", json={"status": "found", "amount": 500}).json()
    assert d["forgotten"][0]["status"] == "found"
    assert client.post("/api/smart/forgotten/nothing", json={"status": "searched"}).status_code == 404


def test_a_card_statement_gives_a_draft_only(client, monkeypatch):
    monkeypatch.setattr(sarvam, "extract_as", lambda *a: {"card_name": "Bank Card", "reward_points": 900})
    d = client.post("/api/smart/cards/read", files={"file": ("c.png", b"x", "image/png")}).json()
    assert d["points"] == 900
    assert len(client.get("/api/smart").json()["cards"]) == 2
