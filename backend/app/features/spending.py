"""Search transactions by meaning, in any language, with EmbeddingGemma 2 on Sarvam Token Factory."""
import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from .. import limits, money, sarvam
from .money import SPENT_ON

router = APIRouter()
log = logging.getLogger("selvam")
_vectors = {}  # text -> vector, so each description is embedded once
# Seen with EmbeddingGemma 2: real matches scored 0.67 or more, unrelated words 0.65 or less.
MIN_SCORE = 0.66


class Search(BaseModel):
    text: str = Field(min_length=2, max_length=100)


@router.post("/transactions/search", dependencies=[Depends(limits.ai_call)])
def search(query: Search, request: Request):
    rows = money.transactions(request.state.sid)["rows"]
    docs = [f"title: none | text: {r['merchant']}. {r['category']}: {SPENT_ON.get(r['category'], r['description'])}"
            for r in rows]
    new = list(dict.fromkeys(d for d in docs if d not in _vectors))
    try:
        fresh = {}
        for i in range(0, len(new), 64):  # a statement can hold hundreds of rows
            fresh.update(zip(new[i:i + 64], sarvam.embed(new[i:i + 64])))
        wanted = sarvam.embed([f"task: search result | query: {query.text}"])[0]
    except Exception:
        log.exception("Search failed")
        raise HTTPException(502, "Search is not available just now.")
    if len(_vectors) > 2000:
        _vectors.clear()
    _vectors.update(fresh)
    known = {**_vectors, **fresh}
    scored = sorted(((sum(a * b for a, b in zip(wanted, known[d])), i) for i, d in enumerate(docs)), reverse=True)
    return [rows[i] for score, i in scored[:6] if score >= max(scored[0][0] - 0.04, MIN_SCORE)]
