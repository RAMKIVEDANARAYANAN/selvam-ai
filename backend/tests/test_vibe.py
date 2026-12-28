from app import vibe


def earned(d):
    return {b["id"] for b in d["badges"] if b["earned"]}


def log(client, day):
    r = client.post("/api/expenses", json={"merchant": "Tea", "amount": 20, "category": "Food and dining", "date": day})
    assert r.status_code == 200, r.text


def test_a_new_household_has_no_borrowed_badges(client):
    d = client.get("/api/vibe").json()
    assert d["streak"] == 0 and earned(d) == set()
    assert d["score"]["total"] == sum(p["points"] for p in d["score"]["parts"]) <= 100
    assert all(0 <= p["points"] <= p["of"] for p in d["score"]["parts"])


def test_logging_builds_a_streak_and_badges(client):
    for day in ("2026-12-22", "2026-12-23", "2026-12-24"):
        log(client, day)
    d = client.get("/api/vibe").json()
    assert d["streak"] == 3 and {"first", "streak3"} <= earned(d)
    assert [w["done"] for w in d["week"]][-3:] == [True, True, True]


def test_yesterday_keeps_a_streak_but_a_gap_ends_it():
    assert vibe.streak({"2026-12-23"}) == 1
    assert vibe.streak({"2026-12-22"}) == 0


def test_checking_a_message_unlocks_scam_spotter(client):
    client.post("/api/smart/scam", json={"text": "You won a lottery"})
    assert "scam" in earned(client.get("/api/vibe").json())


def test_goal_cards_are_added_filled_and_removed(client):
    d = client.post("/api/vibe/wants", json={"name": "Bike", "price": 1000, "saved": 900, "monthly": 100}).json()
    bike = d["wants"][-1]
    assert bike["months"] == 1
    d = client.post(f"/api/vibe/wants/{bike['id']}/put", json={"amount": 500}).json()
    assert d["wants"][-1]["left"] == 0 and d["wants"][-1]["share"] == 1
    assert len(client.delete(f"/api/vibe/wants/{bike['id']}").json()["wants"]) == 3
    assert client.post("/api/vibe/wants/none/put", json={"amount": 1}).status_code == 404


def test_the_wrap_marks_which_cards_show_amounts(client):
    cards = {c["id"]: c for c in client.get("/api/vibe").json()["wrap"]["cards"]}
    assert cards["total"]["private"] and cards["big"]["private"] and not cards["top"]["private"]


def test_reset_clears_goal_cards(client):
    client.post("/api/vibe/wants", json={"name": "Bike", "price": 1000, "monthly": 100})
    client.post("/api/reset")
    assert len(client.get("/api/vibe").json()["wants"]) == 3
