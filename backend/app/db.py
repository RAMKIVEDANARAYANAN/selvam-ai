"""SQLite locally, Postgres when DATABASE_URL is set. Money in records is integer paise."""
import sqlite3
import threading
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
CREATE TABLE IF NOT EXISTS translations (lang TEXT, source TEXT, text TEXT, PRIMARY KEY (lang, source));
CREATE TABLE IF NOT EXISTS traces (
  id INTEGER PRIMARY KEY, rid TEXT, sid TEXT, kind TEXT, question TEXT, answer TEXT, status TEXT,
  flags TEXT, ms INTEGER, tokens_in INTEGER, tokens_out INTEGER, tokens_cached INTEGER,
  cost DOUBLE PRECISION, created TEXT);
CREATE TABLE IF NOT EXISTS spans (
  id INTEGER PRIMARY KEY, trace_id INTEGER, name TEXT, kind TEXT, status TEXT, ms INTEGER, input TEXT,
  output TEXT, model TEXT, prompt_version INTEGER, tokens_in INTEGER, tokens_out INTEGER,
  cost DOUBLE PRECISION);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS prompts (
  id INTEGER PRIMARY KEY, name TEXT, body TEXT, active INTEGER, created TEXT, author TEXT);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, username TEXT UNIQUE, password TEXT, role TEXT, active INTEGER, created TEXT);
CREATE TABLE IF NOT EXISTS blocked (sid TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS plans (sid TEXT PRIMARY KEY, data TEXT);
CREATE TABLE IF NOT EXISTS statements (sid TEXT PRIMARY KEY, data TEXT);
CREATE TABLE IF NOT EXISTS budgets (sid TEXT PRIMARY KEY, data TEXT);
CREATE TABLE IF NOT EXISTS smart (sid TEXT PRIMARY KEY, data TEXT);
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY, sid TEXT, date TEXT, merchant TEXT, amount INTEGER, category TEXT, source TEXT);
CREATE TABLE IF NOT EXISTS subscribers (sid TEXT PRIMARY KEY, phone TEXT, shown TEXT, created TEXT);
CREATE TABLE IF NOT EXISTS reminded (
  id INTEGER PRIMARY KEY, sid TEXT, obligation_id INTEGER, due TEXT, at TEXT)
"""

_pool = None
_lock = threading.Lock()


def paise(rupees) -> int:
    return int((Decimal(str(rupees)) * 100).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def rupees(p):
    if p is None:
        return None
    return p // 100 if p % 100 == 0 else p / 100


def postgres_schema() -> str:
    return SCHEMA.replace("id INTEGER PRIMARY KEY", "id BIGSERIAL PRIMARY KEY").replace(" INTEGER", " BIGINT")


class Postgres:
    """Gives a psycopg connection the small part of the sqlite3 interface the app uses."""

    def __init__(self, con):
        self.con = con

    def execute(self, sql, args=()):
        return self.con.execute(sql.replace("?", "%s"), tuple(args) or None)


def pool():
    global _pool
    with _lock:
        if _pool is None:
            from psycopg.rows import dict_row
            from psycopg_pool import ConnectionPool
            # A free hosted database drops idle connections, so each one is checked before use.
            _pool = ConnectionPool(config.DATABASE_URL, min_size=1, max_size=8, open=True,
                                   check=ConnectionPool.check_connection,
                                   kwargs={"row_factory": dict_row, "prepare_threshold": None})
    return _pool


@contextmanager
def connect():
    if config.DATABASE_URL:
        with pool().connection() as con:  # commits on success, rolls back on error
            yield Postgres(con)
        return
    con = sqlite3.connect(config.DB_PATH, timeout=10)
    con.row_factory = sqlite3.Row
    try:
        with con:
            yield con
    finally:
        con.close()


def init():
    with connect() as con:
        for statement in (postgres_schema() if config.DATABASE_URL else SCHEMA).split(";"):
            con.execute(statement)
    upgrade()


def upgrade():
    """A database made by an earlier version keeps its old expenses table, so the newer columns are added to it."""
    try:
        with connect() as con:
            con.execute("SELECT merchant, source FROM expenses LIMIT 0")
        return
    except Exception:
        pass
    with connect() as con:
        con.execute("ALTER TABLE expenses ADD COLUMN merchant TEXT")
        con.execute("ALTER TABLE expenses ADD COLUMN source TEXT")
        con.execute("UPDATE expenses SET merchant = text, source = 'typing'")


def rows(con, sql, *args):
    return [dict(r) for r in con.execute(sql, args)]


def one(con, sql, *args):
    r = con.execute(sql, args).fetchone()
    return dict(r) if r else None


def insert(con, table, **values):
    """Inserts a row and returns its id, where the table has one."""
    cols = ", ".join(values)
    marks = ", ".join("?" * len(values))
    row = con.execute(f"INSERT INTO {table} ({cols}) VALUES ({marks}) RETURNING *", list(values.values())).fetchone()
    return dict(row).get("id")
