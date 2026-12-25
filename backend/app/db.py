"""SQLite storage. Money is stored as integer paise. Every row belongs to one browser session."""
import sqlite3
from contextlib import contextmanager
from decimal import Decimal, ROUND_HALF_UP

from . import config

SCHEMA = """
CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY, sid TEXT, name TEXT, kind TEXT, hash TEXT, uploaded TEXT,
  status TEXT, fields TEXT, note TEXT, UNIQUE(sid, hash));
CREATE TABLE IF NOT EXISTS obligations (
  id INTEGER PRIMARY KEY, sid TEXT, type TEXT, title TEXT, provider TEXT, amount INTEGER,
  due TEXT, status TEXT DEFAULT 'unpaid', late_fee INTEGER, source TEXT, document_id INTEGER);
CREATE TABLE IF NOT EXISTS opportunities (
  id INTEGER PRIMARY KEY, sid TEXT, obligation_id INTEGER, category TEXT, title TEXT, why TEXT,
  source TEXT, current INTEGER, alternative INTEGER, saving INTEGER, per TEXT, discount TEXT,
  pay_on TEXT, instalments TEXT, state TEXT DEFAULT 'potential', evidence TEXT);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY, sid TEXT, opportunity_id INTEGER, at TEXT, title TEXT, note TEXT);
CREATE TABLE IF NOT EXISTS receipts (
  id INTEGER PRIMARY KEY, sid TEXT, organisation TEXT, date TEXT, amount INTEGER, purpose TEXT,
  method TEXT, registration TEXT, relevance TEXT, eligibility TEXT, document_id INTEGER);
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY, sid TEXT, date TEXT, text TEXT, amount INTEGER, category TEXT);
CREATE TABLE IF NOT EXISTS translations (lang TEXT, source TEXT, text TEXT, PRIMARY KEY (lang, source));
"""


def paise(rupees) -> int:
    return int((Decimal(str(rupees)) * 100).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def rupees(p):
    if p is None:
        return None
    return p // 100 if p % 100 == 0 else p / 100


@contextmanager
def connect():
    con = sqlite3.connect(config.DB_PATH, timeout=10)
    con.row_factory = sqlite3.Row
    try:
        with con:
            yield con
    finally:
        con.close()


def init():
    with connect() as con:
        con.executescript(SCHEMA)


def rows(con, sql, *args):
    return [dict(r) for r in con.execute(sql, args)]


def one(con, sql, *args):
    r = con.execute(sql, args).fetchone()
    return dict(r) if r else None


def insert(con, table, **values):
    cols = ", ".join(values)
    marks = ", ".join("?" * len(values))
    return con.execute(f"INSERT INTO {table} ({cols}) VALUES ({marks})", list(values.values())).lastrowid
