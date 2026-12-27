import importlib
import logging
import pkgutil
import time
import uuid

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse

from . import auth, config, db, features, logs, resilience, seed, settings

logs.setup()
log = logging.getLogger("selvam")
app = FastAPI(title="Selvam AI")
db.init()
auth.ensure_admin()

# Every module in app/features is picked up automatically.
for info in pkgutil.iter_modules(features.__path__):
    module = importlib.import_module(f"{features.__name__}.{info.name}")
    app.include_router(module.router, prefix="/api")
    for name, text in getattr(module, "PROMPTS", {}).items():
        settings.register_prompt(name, text)


@app.middleware("http")
async def session(request: Request, call_next):
    path = request.url.path
    if not path.startswith("/api/") or path in ("/api/health", "/api/reminders/run") \
            or path.startswith("/api/admin/"):
        return await call_next(request)
    sid = request.cookies.get("sid", "")
    with db.connect() as con:
        if not db.one(con, "SELECT sid FROM sessions WHERE sid = ?", sid):
            sid = uuid.uuid4().hex
            db.insert(con, "sessions", sid=sid)
            seed.seed(con, sid)
        elif db.one(con, "SELECT sid FROM blocked WHERE sid = ?", sid):
            return JSONResponse({"detail": "This session has been blocked."}, 403)
    request.state.sid = sid
    response = await call_next(request)
    if request.cookies.get("sid") != sid:
        response.set_cookie("sid", sid, max_age=7 * 86400, httponly=True, samesite="lax")
    return response


@app.middleware("http")
async def access_log(request: Request, call_next):
    rid = logs.new_request_id()
    start = time.perf_counter()
    response = await call_next(request)
    if request.url.path.startswith("/api/") and request.url.path != "/api/health":
        log.info("request", extra={"data": {"method": request.method, "path": request.url.path,
                                            "status": response.status_code,
                                            "ms": round((time.perf_counter() - start) * 1000)}})
    response.headers["x-request-id"] = rid
    return response


@app.get("/api/health")
def health():
    return {"ok": True, "sarvam_key": bool(config.SARVAM_API_KEY),
            "services": {name: b.state for name, b in resilience.breakers.items()}}


@app.get("/{path:path}")
def site(path: str):
    """Serves the built React app."""
    if path.startswith("api/"):
        raise HTTPException(404)
    for base, rel in ((config.SAMPLES, path.removeprefix("samples/") if path.startswith("samples/") else None),
                      (config.DIST, path)):
        if rel:
            file = (base / rel).resolve()
            if file.is_relative_to(base.resolve()) and file.is_file():
                return FileResponse(file)
    if (config.DIST / "index.html").is_file():
        return FileResponse(config.DIST / "index.html")
    raise HTTPException(404, "Frontend is not built. Run: npm run build")
