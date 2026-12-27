"""The admin console. Only admins can open it."""
import json
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field

from .. import auth, config, db, logs, resilience, settings

router = APIRouter(prefix="/admin")


def client_ip(request: Request) -> str:
    return request.headers.get("x-forwarded-for", request.client.host if request.client else "?").split(",")[-1].strip()


class Login(BaseModel):
    username: str = Field(min_length=1, max_length=40)
    password: str = Field(min_length=1, max_length=200)


@router.post("/login")
def login(body: Login, request: Request, response: Response):
    user, token = auth.login(client_ip(request), body.username, body.password)
    response.set_cookie(auth.COOKIE, token, max_age=auth.HOURS * 3600, httponly=True, samesite="strict",
                        secure=request.headers.get("x-forwarded-proto") == "https")
    return {"username": user["username"], "role": user["role"]}


@router.get("/demo-logins")
def demo_logins():
    """Empty unless the owner has chosen to publish the passwords for a demo."""
    if not config.DEMO_LOGINS:
        return []
    return [{"username": name, "password": password, "role": role} for name, password, role in auth.built_in()]


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(auth.COOKIE)
    return {"ok": True}


@router.get("/me")
def me(user=Depends(auth.current_user)):
    return {"username": user["username"], "role": user["role"]}


@router.get("/overview", dependencies=[Depends(auth.admin)])
def overview():
    with db.connect() as con:
        traces = db.rows(con, "SELECT kind, status, ms, tokens_in, tokens_out, cost, flags, created FROM traces")
        visitors = db.one(con, "SELECT COUNT(*) AS n FROM sessions")["n"]
    days = defaultdict(lambda: {"requests": 0, "errors": 0, "tokens": 0, "cost": 0.0, "ms": 0})
    for t in traces:
        day = days[t["created"][:10]]
        day["requests"] += 1
        day["errors"] += t["status"] == "error"
        day["tokens"] += t["tokens_in"] + t["tokens_out"]
        day["cost"] += t["cost"]
        day["ms"] += t["ms"]
    times = sorted(t["ms"] for t in traces)
    return {
        "requests": len(traces), "visitors": visitors,
        "errors": sum(t["status"] == "error" for t in traces),
        "flagged": sum(bool(t["flags"]) for t in traces),
        "tokens_in": sum(t["tokens_in"] for t in traces), "tokens_out": sum(t["tokens_out"] for t in traces),
        "cost": round(sum(t["cost"] for t in traces), 4),
        "avg_ms": round(sum(times) / len(times)) if times else 0,
        "p95_ms": times[int(0.95 * (len(times) - 1))] if times else 0,
        "daily": [{"day": d, **v, "avg_ms": round(v["ms"] / v["requests"])} for d, v in sorted(days.items())][-14:],
        "services": {name: b.state for name, b in resilience.breakers.items()},
    }


@router.get("/traces", dependencies=[Depends(auth.admin)])
def traces():
    with db.connect() as con:
        found = db.rows(con, "SELECT * FROM traces ORDER BY id DESC LIMIT 100")
    return [{**t, "sid": t["sid"][:10]} for t in found]


@router.get("/traces/{tid}", dependencies=[Depends(auth.admin)])
def trace_detail(tid: int):
    with db.connect() as con:
        trace = db.one(con, "SELECT * FROM traces WHERE id = ?", tid)
        if not trace:
            raise HTTPException(404, "Trace not found")
        spans = db.rows(con, "SELECT * FROM spans WHERE trace_id = ? ORDER BY id", tid)
    return {**trace, "sid": trace["sid"][:10], "spans": spans}


def settings_view():
    values = settings.all_values()
    return {"models": settings.MODELS,
            "items": [{"key": k, "label": spec[4], "value": values[k],
                       "type": "switch" if spec[1] is bool else "choice" if k == "model" else "number"}
                      for k, spec in settings.SPEC.items()]}


@router.get("/settings", dependencies=[Depends(auth.admin)])
def read_settings():
    return settings_view()


@router.put("/settings", dependencies=[Depends(auth.admin)])
def write_settings(changes: dict[str, str]):
    try:
        settings.save(changes)
    except ValueError as e:
        raise HTTPException(422, str(e))
    return settings_view()


@router.get("/prompts", dependencies=[Depends(auth.admin)])
def prompts():
    with db.connect() as con:
        return db.rows(con, "SELECT * FROM prompts ORDER BY name, id DESC")


class Prompt(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    body: str = Field(min_length=20, max_length=6000)


@router.post("/prompts")
def new_prompt(p: Prompt, user=Depends(auth.admin)):
    with db.connect() as con:
        if not db.one(con, "SELECT id FROM prompts WHERE name = ?", p.name):
            raise HTTPException(404, "Unknown prompt")
        con.execute("UPDATE prompts SET active = 0 WHERE name = ?", (p.name,))
        db.insert(con, "prompts", name=p.name, body=p.body, active=1, created=settings.now(), author=user["username"])
    return {"ok": True}


@router.post("/prompts/{pid}/activate", dependencies=[Depends(auth.admin)])
def activate(pid: int):
    with db.connect() as con:
        p = db.one(con, "SELECT name FROM prompts WHERE id = ?", pid)
        if not p:
            raise HTTPException(404, "Unknown prompt")
        con.execute("UPDATE prompts SET active = 0 WHERE name = ?", (p["name"],))
        con.execute("UPDATE prompts SET active = 1 WHERE id = ?", (pid,))
    return {"ok": True}


@router.get("/users", dependencies=[Depends(auth.admin)])
def users():
    with db.connect() as con:
        return db.rows(con, "SELECT id, username, role, active, created FROM users ORDER BY id")


class NewUser(BaseModel):
    username: str = Field(pattern=r"^[a-z0-9_.-]{3,40}$")
    password: str = Field(min_length=auth.MIN_PASSWORD, max_length=200)
    role: str = Field(pattern="^(admin|viewer)$")


@router.post("/users", dependencies=[Depends(auth.admin)])
def add_user(u: NewUser):
    with db.connect() as con:
        if db.one(con, "SELECT id FROM users WHERE username = ?", u.username):
            raise HTTPException(409, "That name is taken.")
        db.insert(con, "users", username=u.username, password=auth.hash_password(u.password), role=u.role,
                  active=1, created=settings.now())
    return {"ok": True}


class Active(BaseModel):
    active: bool


@router.patch("/users/{uid}")
def set_active(uid: int, a: Active, user=Depends(auth.admin)):
    with db.connect() as con:
        target = db.one(con, "SELECT username FROM users WHERE id = ?", uid)
        if not target:
            raise HTTPException(404, "User not found")
        if target["username"] in ("admin", "viewer", user["username"]):
            raise HTTPException(409, "This account cannot be switched off here.")
        con.execute("UPDATE users SET active = ? WHERE id = ?", (int(a.active), uid))
    return {"ok": True}


@router.get("/sessions", dependencies=[Depends(auth.admin)])
def sessions():
    with db.connect() as con:
        found = db.rows(con, "SELECT sid, created FROM sessions ORDER BY created DESC LIMIT 100")
        used = {r["sid"]: r["n"] for r in db.rows(con, "SELECT sid, COUNT(*) AS n FROM traces GROUP BY sid")}
        blocked = {r["sid"] for r in db.rows(con, "SELECT sid FROM blocked")}
    # The full id is the visitor's cookie, so only its first characters are shown.
    return [{"key": s["sid"][:10], "created": s["created"][:19], "requests": used.get(s["sid"], 0),
             "blocked": s["sid"] in blocked} for s in found]


class Block(BaseModel):
    blocked: bool


@router.post("/sessions/{key}/block", dependencies=[Depends(auth.admin)])
def block(key: str, b: Block):
    with db.connect() as con:
        found = [r["sid"] for r in db.rows(con, "SELECT sid FROM sessions") if r["sid"][:10] == key]
        if len(found) != 1:
            raise HTTPException(404, "Session not found")
        con.execute("DELETE FROM blocked WHERE sid = ?", (found[0],))
        if b.blocked:
            db.insert(con, "blocked", sid=found[0])
    return {"ok": True}


@router.get("/evals", dependencies=[Depends(auth.admin)])
def evals():
    path = config.ROOT / "backend" / "evals" / "results.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else {}


@router.get("/logs", dependencies=[Depends(auth.admin)])
def recent_logs():
    return list(logs.RECENT)[::-1][:150]
