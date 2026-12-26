"""Say an expense (Dictate), sort it (Sarvam Prism) and search by meaning (Token Factory)."""
import logging
import re
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile
from pydantic import BaseModel, Field

from .. import config, db, limits, sarvam, transactions

router = APIRouter()
log = logging.getLogger("selvam")
_vectors = {}  # text -> vector, so each transaction is embedded once
# Seen with EmbeddingGemma 2: real matches scored 0.67 or more, unrelated words 0.65 or less.
MIN_SCORE = 0.66


def amount_in(text: str):
    """The largest figure that is not part of a date. None when nothing was said."""
    plain = re.sub(r"(?<=\d),(?=\d)", "", text)
    money = re.findall(r"(?:₹|Rs\.?\s*)\s*(\d+(?:\.\d+)?)", plain) or re.findall(r"\d+(?:\.\d+)?", plain)
    return max((float(n) for n in money), default=None)


def category_of(text: str) -> str:
    try:
        choice = sarvam.decide(text, {"type": "choice", "instructions": "What was this money spent on?",
                                      "criteria": transactions.CATEGORIES})["choice"]
        return choice if choice in transactions.CATEGORIES else "Other"
    except Exception:
        log.exception("Sorting an expense failed")
        return "Other"


@router.post("/expenses/hear", dependencies=[Depends(limits.ai_call)])
def hear(file: UploadFile):
    data = file.file.read(2 * 1024 * 1024 + 1)
    if len(data) > 2 * 1024 * 1024:
        raise HTTPException(413, "The recording is too long.")
    try:
        text = sarvam.dictate(data, (file.content_type or "audio/webm").split(";")[0])
    except Exception:
        log.exception("Dictation failed")
        raise HTTPException(502, "Selvam could not hear that. Please try again.")
    if not text:
        raise HTTPException(422, "Nothing was heard. Please try again.")
    # Nothing is saved until the person confirms.
    return {"text": text[:200], "amount": amount_in(text), "category": category_of(text),
            "categories": list(transactions.CATEGORIES)}


class Expense(BaseModel):
    text: str = Field(min_length=1, max_length=200)
    amount: Decimal = Field(gt=0, le=10_000_000)
    category: str = Field(max_length=20)


@router.post("/expenses")
def add(expense: Expense, request: Request):
    if expense.category not in transactions.CATEGORIES:
        raise HTTPException(422, "Choose a category from the list.")
    with db.connect() as con:
        if db.one(con, "SELECT COUNT(*) AS n FROM expenses WHERE sid = ?", request.state.sid)["n"] >= 100:
            raise HTTPException(409, "This demo holds up to 100 expenses.")
        db.insert(con, "expenses", sid=request.state.sid, date=config.DEMO_TODAY, text=expense.text,
                  amount=db.paise(expense.amount), category=expense.category)
    return {"ok": True}


class Search(BaseModel):
    text: str = Field(min_length=2, max_length=100)


@router.post("/transactions/search", dependencies=[Depends(limits.ai_call)])
def search(query: Search, request: Request):
    """The transactions closest in meaning to the words typed, in any language."""
    rows = transactions.all_for(request.state.sid)
    docs = [f"title: none | text: {r['merchant']}. {r['category']}: {transactions.CATEGORIES.get(r['category'], r['description'])}"
            for r in rows]
    new = list(dict.fromkeys(d for d in docs if d not in _vectors))
    try:
        vectors = sarvam.embed([f"task: search result | query: {query.text}"] + new)
    except Exception:
        log.exception("Search failed")
        raise HTTPException(502, "Search is not available just now.")
    if len(_vectors) > 2000:
        _vectors.clear()
    _vectors.update(zip(new, vectors[1:]))
    scored = sorted(((sum(a * b for a, b in zip(vectors[0], _vectors[d])), i) for i, d in enumerate(docs)), reverse=True)
    best = scored[0][0]
    return [rows[i] for score, i in scored[:4] if score >= max(best - 0.04, MIN_SCORE)]
