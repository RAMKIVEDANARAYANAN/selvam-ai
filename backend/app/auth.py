"""Admin and viewer logins. Visitors never log in. Only admins reach the admin console."""
import base64
import hashlib
import hmac
import json
import logging
import secrets
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

from . import config, db, settings

log = logging.getLogger("selvam")
COOKIE = "admin"
HOURS = 8
MIN_PASSWORD = 10
_secret = config.SESSION_SECRET or secrets.token_hex(32)
_attempts = defaultdict(deque)


def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    key = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return f"{salt.hex()}${key.hex()}"


def matches(password: str, stored: str) -> bool:
    salt = bytes.fromhex(stored.split("$")[0])
    return hmac.compare_digest(hash_password(password, salt), stored)


def built_in():
    """(name, password, role) of each account whose password is set in the environment."""
    accounts = (("admin", config.ADMIN_PASSWORD, "admin"), ("viewer", config.VIEWER_PASSWORD, "viewer"))
    return [a for a in accounts if len(a[1]) >= MIN_PASSWORD]


def ensure_admin():
    """The built-in accounts take their passwords from the environment each time the app starts."""
    for name, password, role in (("admin", config.ADMIN_PASSWORD, "admin"), ("viewer", config.VIEWER_PASSWORD, "viewer")):
        if password and len(password) < MIN_PASSWORD:
            log.warning(f"The {name} password is shorter than {MIN_PASSWORD} characters, so no login was created")
    with db.connect() as con:
        for name, password, role in built_in():
            user = db.one(con, "SELECT id, password FROM users WHERE username = ?", name)
            if not user:
                db.insert(con, "users", username=name, password=hash_password(password), role=role,
                          active=1, created=settings.now())
            elif not matches(password, user["password"]):
                con.execute("UPDATE users SET password = ? WHERE id = ?", (hash_password(password), user["id"]))


def sign(payload: dict) -> str:
    body = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode()
    return body + "." + hmac.new(_secret.encode(), body.encode(), hashlib.sha256).hexdigest()


def read(token: str):
    body, _, mac = token.partition(".")
    expected = hmac.new(_secret.encode(), body.encode(), hashlib.sha256).hexdigest()
    if not mac or not hmac.compare_digest(mac.encode(), expected.encode()):
        return None
    payload = json.loads(base64.urlsafe_b64decode(body))
    return payload if payload["exp"] > time.time() else None


def login(ip: str, username: str, password: str):
    attempts = _attempts[ip]
    while attempts and time.time() - attempts[0] > 300:
        attempts.popleft()
    if len(attempts) >= 5:
        raise HTTPException(429, "Too many attempts. Wait five minutes.")
    with db.connect() as con:
        user = db.one(con, "SELECT * FROM users WHERE username = ? AND active = 1", username)
    # Hash even for an unknown name, so the reply takes the same time.
    valid = matches(password, user["password"] if user else hash_password("not the password"))
    if not (user and valid):
        attempts.append(time.time())
        log.warning("Failed admin login", extra={"data": {"ip": ip}})
        raise HTTPException(401, "Wrong name or password.")
    attempts.clear()
    return user, sign({"uid": user["id"], "exp": int(time.time()) + HOURS * 3600})


THIS_COMPUTER = ("127.0.0.1", "::1", "localhost")


def at_this_computer(request: Request) -> bool:
    """True for a browser on the machine running the app. Never true behind a proxy, as on a hosted site."""
    origin = request.headers.get("origin")
    return (request.client is not None and request.client.host in THIS_COMPUTER
            and "x-forwarded-for" not in request.headers and request.url.hostname in THIS_COMPUTER
            and origin in (None, f"{request.url.scheme}://{request.url.netloc}"))


def current_user(request: Request):
    payload = read(request.cookies.get(COOKIE, ""))
    if payload:
        with db.connect() as con:
            user = db.one(con, "SELECT id, username, role FROM users WHERE id = ? AND active = 1", payload["uid"])
        if user:
            return user
    if at_this_computer(request):  # running it yourself needs no password
        return {"id": 0, "username": "this computer", "role": "admin"}
    raise HTTPException(401, "Please log in.")


def admin(request: Request):
    user = current_user(request)
    if user["role"] != "admin":
        raise HTTPException(403, "Only an admin can open this.")
    return user


def full(request: Request) -> bool:
    """May this caller see what visitors typed? The console itself can be looked at by anyone."""
    try:
        return current_user(request)["role"] == "admin"
    except HTTPException:
        return False
