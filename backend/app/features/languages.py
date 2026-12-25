"""On-screen text in the chosen language."""
from typing import Annotated

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from .. import limits, translate

router = APIRouter()
translate.load_saved()


class Batch(BaseModel):
    lang: str = Field(pattern=f"^({'|'.join(translate.LANGUAGES)})$")
    texts: list[Annotated[str, Field(min_length=1, max_length=400)]] = Field(min_length=1, max_length=40)


@router.post("/translate")
def on_screen(batch: Batch, request: Request):
    texts = list(dict.fromkeys(batch.texts))
    found = translate.cached(texts, batch.lang)
    new = [t for t in texts if t not in found]
    # Only text that has to be sent to Sarvam counts against the limit.
    allowed = limits.translation(request, len(new))
    if allowed:
        found.update(translate.many(new[:allowed], batch.lang))
    return {"texts": found}
