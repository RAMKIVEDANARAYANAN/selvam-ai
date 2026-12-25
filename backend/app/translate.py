"""Sarvam Translate with a saved cache. A translation that changes a figure is never used."""
import json
import logging
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from . import db, sarvam

log = logging.getLogger("selvam")
SAVED = Path(__file__).with_name("translations.json")

# The ten Indian languages the app offers: code -> (name, Sarvam language code)
LANGUAGES = {
    "hi": ("Hindi", "hi-IN"), "bn": ("Bengali", "bn-IN"), "te": ("Telugu", "te-IN"), "mr": ("Marathi", "mr-IN"),
    "ta": ("Tamil", "ta-IN"), "gu": ("Gujarati", "gu-IN"), "kn": ("Kannada", "kn-IN"), "ml": ("Malayalam", "ml-IN"),
    "pa": ("Punjabi", "pa-IN"), "od": ("Odia", "od-IN"),
}


def numbers(text: str) -> list[int]:
    return sorted(int(n) for n in re.findall(r"\d+", re.sub(r"(?<=\d),(?=\d)", "", text)))


def one(text: str, lang: str) -> str | None:
    """The translation, or None when the service failed or a figure changed."""
    try:
        out = sarvam.translate(text, LANGUAGES[lang][1])
    except Exception:
        log.exception("Translation failed")
        return None
    return out if out and numbers(out) == numbers(text) else None


def load_saved():
    """Fills the cache from the translations committed with the app."""
    if not SAVED.exists():
        return
    with db.connect() as con:
        for lang, pairs in json.loads(SAVED.read_text(encoding="utf-8")).items():
            con.executemany("INSERT OR IGNORE INTO translations (lang, source, text) VALUES (?, ?, ?)",
                            [(lang, source, text) for source, text in pairs.items()])


def cached(texts: list[str], lang: str) -> dict[str, str]:
    marks = ", ".join("?" * len(texts))
    with db.connect() as con:
        found = db.rows(con, f"SELECT source, text FROM translations WHERE lang = ? AND source IN ({marks})",
                        lang, *texts)
    return {r["source"]: r["text"] for r in found}


def many(texts: list[str], lang: str) -> dict[str, str]:
    """Translates texts that are not cached yet and remembers them."""
    with ThreadPoolExecutor(4) as pool:
        done = {source: out for source, out in zip(texts, pool.map(lambda t: one(t, lang), texts)) if out}
    with db.connect() as con:
        con.executemany("INSERT OR IGNORE INTO translations (lang, source, text) VALUES (?, ?, ?)",
                        [(lang, source, text) for source, text in done.items()])
    return done
