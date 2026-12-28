"""Safe-to-save, what-if and nudges."""
from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from .. import coach, smart

router = APIRouter()


@router.get("/safe-to-save")
def safe_to_save(request: Request):
    return coach.safe_to_save(request.state.sid)


class Scenario(BaseModel):
    months_without_salary: int = Field(0, ge=0, le=12)
    extra_monthly: float = Field(0, ge=0, le=1e7)
    one_time: float = Field(0, ge=0, le=1e8)


@router.post("/what-if")
def what_if(s: Scenario, request: Request):
    return coach.what_if(request.state.sid, s.months_without_salary, s.extra_monthly, s.one_time)


@router.get("/nudges")
def nudges(request: Request):
    return {"nudges": coach.NUDGES, "note": coach.NOTE, "reminders": {**coach.reminders(request.state.sid), "smart": smart.alerts(request.state.sid)}}
