"""Level Up. Goal cards are the family's own tally: no money moves."""
import uuid

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from .. import smart, vibe

router = APIRouter()


@router.get("/vibe")
def read(request: Request):
    return vibe.view(request.state.sid)


def change(sid: str, edit):
    data = smart.load(sid)
    data["wants"] = edit(data.get("wants", [dict(w) for w in vibe.WANTS]))
    smart.save(sid, data)
    return vibe.view(sid)


class Want(BaseModel):
    name: str = Field(min_length=2, max_length=40)
    emoji: str = Field("🎯", max_length=4)
    price: float = Field(gt=0, le=1e8)
    saved: float = Field(0, ge=0, le=1e8)
    monthly: float = Field(gt=0, le=1e7)


@router.post("/vibe/wants")
def add(want: Want, request: Request):
    def edit(wants):
        if len(wants) >= 8:
            raise HTTPException(409, "Eight goal cards is the most. Remove one first.")
        return [*wants, {**want.model_dump(), "id": uuid.uuid4().hex[:8]}]
    return change(request.state.sid, edit)


class Add(BaseModel):
    amount: float = Field(gt=0, le=1e7)


@router.post("/vibe/wants/{wid}/put")
def put_in(wid: str, body: Add, request: Request):
    def edit(wants):
        if not any(w["id"] == wid for w in wants):
            raise HTTPException(404, "Goal card not found")
        return [{**w, "saved": w["saved"] + body.amount} if w["id"] == wid else w for w in wants]
    return change(request.state.sid, edit)


@router.delete("/vibe/wants/{wid}")
def remove(wid: str, request: Request):
    return change(request.state.sid, lambda wants: [w for w in wants if w["id"] != wid])
