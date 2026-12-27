"""Goal planner and the financial plan report."""
import uuid

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response
from pydantic import BaseModel, Field

from .. import planner, report

router = APIRouter()


def view(sid):
    plan = planner.plan_for(sid)
    state = planner.health(sid, plan)
    return {**plan, **state, "actions": planner.actions(plan, state), "statement": bool(planner.statement_of(sid))}


@router.get("/plan")
def read(request: Request):
    return view(request.state.sid)


class Goal(BaseModel):
    id: str = Field("", max_length=40)
    name: str = Field(min_length=2, max_length=60)
    cost: float = Field(gt=0, le=1e10)
    years: float = Field(ge=0.25, le=50)
    saved: float = Field(0, ge=0, le=1e10)
    inflation: float = Field(6, ge=0, le=20)


@router.post("/plan/goals")
def save_goal(goal: Goal, request: Request):
    sid = request.state.sid
    stored = planner.load(sid)
    data = goal.model_dump()
    for i, g in enumerate(stored["goals"]):
        if g["id"] == goal.id:
            stored["goals"][i] = data
            break
    else:
        if len(stored["goals"]) >= 10:
            raise HTTPException(409, "Ten goals is the most a plan can hold.")
        stored["goals"].append({**data, "id": uuid.uuid4().hex[:8]})
    planner.save(sid, stored)
    return view(sid)


@router.post("/plan/goals/{gid}/first")
def make_first(gid: str, request: Request):
    """Moves a goal up one place; money goes to goals in order."""
    sid = request.state.sid
    stored = planner.load(sid)
    at = next((i for i, g in enumerate(stored["goals"]) if g["id"] == gid), None)
    if at is None:
        raise HTTPException(404, "Goal not found")
    if at:
        stored["goals"][at - 1], stored["goals"][at] = stored["goals"][at], stored["goals"][at - 1]
        planner.save(sid, stored)
    return view(sid)


@router.delete("/plan/goals/{gid}")
def remove_goal(gid: str, request: Request):
    sid = request.state.sid
    stored = planner.load(sid)
    stored["goals"] = [g for g in stored["goals"] if g["id"] != gid]
    planner.save(sid, stored)
    return view(sid)


class Profile(BaseModel):
    age: int = Field(ge=18, le=80)
    retire_at: int = Field(ge=30, le=85)
    dependants: int = Field(ge=0, le=20)
    term_cover: float = Field(ge=0, le=1e10)
    health_cover: float = Field(ge=0, le=1e10)


@router.post("/plan/profile")
def save_profile(profile: Profile, request: Request):
    if profile.retire_at <= profile.age:
        raise HTTPException(422, "Retirement age must be later than your age.")
    sid = request.state.sid
    stored = planner.load(sid)
    stored["profile"] = profile.model_dump()
    for g in stored["goals"]:
        if g["id"] == "retirement":
            g["years"] = profile.retire_at - profile.age
    planner.save(sid, stored)
    return view(sid)


@router.get("/report/plan.pdf")
def plan_pdf(request: Request):
    sid = request.state.sid
    data = report.build(view(sid), planner.statement_of(sid))
    return Response(data, media_type="application/pdf",
                    headers={"Content-Disposition": 'attachment; filename="selvam-financial-plan.pdf"'})
