from app.features import smarter


def test_prices_are_understood_the_ways_people_say_them():
    for said, price in (("20,000-ku phone vaangalama?", 20000), ("can I buy a 55k TV", 55000),
                        ("a bike for 1.5 lakh", 150000), ("laptop twenty five thousand rupees", 25000),
                        ("iPhone 17 256 GB", None), ("can I buy a phone", None)):
        assert smarter.amount_in(said) == price, said


def test_what_was_found_adds_up(client):
    found = client.get("/api/found").json()
    assert found["possible"] == sum(i["amount"] for i in found["items"]) > 0
    assert not any(i["route"] == "smart/buy" for i in found["items"])  # sample listings are not counted


def test_can_i_buy_says_wait_or_yes(client, monkeypatch):
    monkeypatch.setattr(smarter.sarvam, "speak", lambda text, language: b"voice")
    big = client.post("/api/canibuy", json={"text": "2,00,000-ku bike vaangalama?"}).json()
    assert big["level"] == "wait" and big["lang"] == "ta" and big["audio"] and len(big["lines"]) == 2
    small = client.post("/api/canibuy", json={"text": "can I buy a watch for 600"}).json()
    assert small["level"] == "yes" and small["item"] == "watch" and small["lang"] == "en"
    assert client.post("/api/canibuy", json={"text": "can I buy a phone"}).json()["price"] is None


def test_the_next_festival_comes_first(client):
    found = client.get("/api/festivals").json()
    assert found[0]["name"] == "Pongal" and all(f["days"] > 0 for f in found)


def test_a_trip_is_compared_and_planned(client):
    trip = {"place": "Goa", "people": 4, "nights": 3, "month": "2027-05"}
    found = client.post("/api/travel", json=trip).json()
    assert [p["id"] for p in found["plans"]] == ["train", "bus", "flight"] and found["cheapest"] == "train"
    train = found["plans"][0]
    assert (train["travel"], train["stay"], train["food"]) == (7200, 12000, 16000)
    assert train["pay"] == train["total"] - train["points"] and train["monthly"] * found["months"] >= train["pay"]
    abroad = client.post("/api/travel", json={**trip, "place": "Singapore"}).json()
    assert [p["id"] for p in abroad["plans"]] == ["flight"]
    assert client.post("/api/travel", json={**trip, "place": "Mars"}).status_code == 422
