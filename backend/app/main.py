import importlib
import pkgutil
import uuid

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse

from . import config, db, features, seed

app = FastAPI(title="Selvam AI")
db.init()

# Every module in app/features is picked up automatically.
for info in pkgutil.iter_modules(features.__path__):
    app.include_router(importlib.import_module(f"{features.__name__}.{info.name}").router, prefix="/api")


@app.middleware("http")
async def session(request: Request, call_next):
    if not request.url.path.startswith("/api/") or request.url.path == "/api/health":
        return await call_next(request)
    sid = request.cookies.get("sid", "")
    with db.connect() as con:
        if not db.one(con, "SELECT sid FROM sessions WHERE sid = ?", sid):
            sid = uuid.uuid4().hex
            db.insert(con, "sessions", sid=sid)
            seed.seed(con, sid)
    request.state.sid = sid
    response = await call_next(request)
    if request.cookies.get("sid") != sid:
        response.set_cookie("sid", sid, max_age=7 * 86400, httponly=True, samesite="lax")
    return response


@app.get("/api/health")
def health():
    return {"ok": True, "sarvam_key": bool(config.SARVAM_API_KEY)}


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
