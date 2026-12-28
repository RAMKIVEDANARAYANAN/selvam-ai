def test_need_check_answers_and_plans_a_goal(client):
    wait = client.post("/api/smart/need", json={"broken": False, "daily": False, "can_wait": True}).json()
    assert wait["level"] == "wait" and wait["suggested"] == 6
    for plan in wait["plans"]:  # every plan reaches the price, without a needless extra ₹100
        assert 0 <= plan["monthly"] * plan["months"] - wait["price"] < 100 * plan["months"]
    assert "food orders" in wait["nudge"]
    now = client.post("/api/smart/need", json={"broken": True, "daily": True, "can_wait": False}).json()
    assert now["level"] == "now" and now["suggested"] == 3
    soon = client.post("/api/smart/need", json={"broken": True, "daily": True, "can_wait": True}).json()
    assert soon["level"] == "soon"


def test_need_check_wants_a_compared_price(client):
    client.delete("/api/smart/offers")
    reply = client.post("/api/smart/need", json={"broken": True, "daily": True, "can_wait": False})
    assert reply.status_code == 409
