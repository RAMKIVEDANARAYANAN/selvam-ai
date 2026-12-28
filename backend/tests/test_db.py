from app import config, db


def test_an_expenses_table_from_an_earlier_version_is_upgraded(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DB_PATH", str(tmp_path / "old.db"))
    monkeypatch.setattr(config, "DATABASE_URL", "")
    with db.connect() as con:
        con.execute("CREATE TABLE expenses (id INTEGER PRIMARY KEY, sid TEXT, date TEXT, text TEXT, amount INTEGER, category TEXT)")
        con.execute("INSERT INTO expenses (sid, date, text, amount, category) VALUES ('a', '2026-12-01', 'Tea', 2000, 'Other')")
    db.init()
    db.init()  # running it again changes nothing
    with db.connect() as con:
        assert db.one(con, "SELECT merchant, source FROM expenses") == {"merchant": "Tea", "source": "typing"}
        db.insert(con, "expenses", sid="a", date="2026-12-02", merchant="Bus", amount=1000, category="Other", source="voice")
