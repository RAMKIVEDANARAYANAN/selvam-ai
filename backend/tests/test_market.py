from app import config, invest, quotes

GRAPH = {"graph": [{"date": f"{day} 2026, 03:30 PM UTC+05:30", "price": price} for day, price in
                   [("Jun 29", 100), ("Jun 30", 101), ("Jul 31", 110), ("Aug 31", 105), ("Sep 30", 108),
                    ("Oct 30", 112), ("Nov 30", 118), ("Dec 23", 119), ("Dec 24", 120)]]}


def test_series_keeps_the_start_and_each_month_end():
    values, labels, last = quotes.series(GRAPH)
    assert values == [100, 110, 105, 108, 112, 118, 120]
    assert labels == ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    assert last == "2026-12-24"


def test_without_a_key_prices_are_samples_and_rates_are_dated(client):
    market = client.get("/api/investments").json()["market"]
    assert market["sample"] and not market["fd_sample"]
    assert market["fd_as_of"] == invest.FD_AS_OF
    assert all(r["url"].startswith("https://") for r in market["fd_rates"])


def test_prices_are_fetched_once_and_kept(client, monkeypatch):
    calls = []
    monkeypatch.setattr(config, "SERPAPI_KEY", "test-key")
    monkeypatch.setattr(quotes, "fetch", lambda symbol: calls.append(symbol) or GRAPH)
    first = client.get("/api/investments").json()["market"]
    client.get("/api/investments")
    assert len(calls) == 3
    assert not first["sample"] and first["as_of"] == "2026-12-24"
    assert [t["name"].split()[0].rstrip(":") for t in first["trends"]] == ["Equity", "Gold", "Silver"]


def test_a_failed_fetch_shows_samples_and_is_not_retried_at_once(client, monkeypatch):
    calls = []

    def broken(symbol):
        calls.append(symbol)
        raise OSError("offline")

    monkeypatch.setattr(config, "SERPAPI_KEY", "test-key")
    monkeypatch.setattr(quotes, "fetch", broken)
    assert client.get("/api/investments").json()["market"]["sample"]
    client.get("/api/investments")
    assert len(calls) == 3
