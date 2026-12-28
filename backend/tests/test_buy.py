from app import config, prices, sarvam


def buy(client):
    return client.get("/api/smart").json()["buy"]


def add(client, **over):
    return client.post("/api/smart/offers", json={"product": "Phone", "store": "A", "price": 100000, **over})


def test_the_sample_is_labelled_and_the_lowest_real_price_comes_first(client):
    d = buy(client)
    assert d["sample"] and d["offers"][0]["store"] == "Sample Store B"
    assert (d["offers"][0]["pay"], d["saving"]) == (129900, 2099)
    assert d["offers"][0]["emi_extra"] > 0
    assert "Sample Store A shows the lowest price" in d["note"]


def test_your_own_prices_replace_the_sample(client):
    d = add(client, discount=4000, exchange=6000, delivery=100).json()["buy"]
    assert not d["sample"] and d["item"] == "Phone" and len(d["offers"]) == 1
    assert d["offers"][0]["pay"] == 90100
    assert len(add(client, price=95000).json()["buy"]["offers"]) == 1  # same store again
    offers = add(client, store="B", cashback=9000).json()["buy"]["offers"]
    assert [o["store"] for o in offers] == ["B", "A"]
    assert len(client.delete(f"/api/smart/offers/{offers[0]['id']}").json()["buy"]["offers"]) == 1
    assert client.delete("/api/smart/offers").json()["buy"]["offers"] == []


def test_affordability_follows_the_spare_money(client):
    assert add(client, price=1000).json()["buy"]["afford"]["level"] == "yes"
    big = add(client, price=5_000_000).json()["buy"]["afford"]
    assert big["level"] == "wait" and "months" in big["verdict"] and big["monthly"] > 0


def test_impossible_offers_are_refused(client):
    assert add(client, discount=100000).status_code == 422
    assert client.delete("/api/smart/offers/a").status_code == 404


def test_a_screenshot_is_only_a_draft(client, monkeypatch):
    monkeypatch.setattr(sarvam, "extract_as", lambda *a: {"product": "Phone", "store": "A", "price": 500})
    d = client.post("/api/smart/offers/read", files={"file": ("s.png", b"\x89PNG\r\n\x1a\n" + b"0" * 20, "image/png")}).json()
    assert d["price"] == 500 and buy(client)["sample"]


def find(client, query="Phone X 256 GB"):
    return client.post("/api/smart/offers/find", json={"query": query})


def test_without_a_key_the_listings_are_marked_as_made_up(client, monkeypatch):
    monkeypatch.setattr(config, "SERPAPI_KEY", "")
    d = find(client).json()
    assert d["sample"] and d["item"] == prices.SAMPLE_ITEM and len(d["results"]) == 4


def test_live_listings_keep_only_rupee_prices_and_are_reused(client, monkeypatch):
    calls = []
    reply = {"shopping_results": [
        {"title": "Phone X", "source": "Shop", "price": "₹90,000", "extracted_price": 90000,
         "delivery": "+ ₹99 delivery", "product_link": "javascript:alert(1)"},
        {"title": "Phone X", "source": "Abroad", "price": "$900", "extracted_price": 900}]}
    monkeypatch.setattr(config, "SERPAPI_KEY", "k")
    monkeypatch.setattr(prices, "fetch", lambda q: calls.append(q) or reply)
    prices._kept.clear()
    d = find(client).json()
    assert [r["store"] for r in d["results"]] == ["Shop"]
    assert d["results"][0]["delivery"] == 99 and d["results"][0]["link"] == ""
    find(client, "phone x  256 gb")
    assert len(calls) == 1


def test_a_failed_search_says_what_to_do_and_does_not_show_the_key(client, monkeypatch):
    def fail(q):
        raise OSError("https://serpapi.com/?api_key=secret-key")
    monkeypatch.setattr(config, "SERPAPI_KEY", "secret-key")
    monkeypatch.setattr(prices, "fetch", fail)
    prices._kept.clear()
    r = find(client)
    assert r.status_code == 502 and "secret-key" not in r.text


def test_searches_stop_at_the_daily_limit(client, monkeypatch):
    monkeypatch.setattr(config, "SERPAPI_KEY", "k")
    monkeypatch.setattr(prices, "SEARCHES_PER_DAY", 0)
    prices._kept.clear()
    assert find(client).status_code == 429
