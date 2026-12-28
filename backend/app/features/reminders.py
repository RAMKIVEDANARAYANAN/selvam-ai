"""SMS reminders a week before a bill is due, so the family can plan ahead."""
import hmac
import logging
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from .. import config, db, invest, limits, settings, sms, smart, trace

router = APIRouter()
log = logging.getLogger("selvam")
DAYS_AHEAD = 7


def rupees(paise: int) -> str:
    from ..fallback import rupees as grouped
    return grouped(db.rupees(paise)).replace("₹", "Rs ")  # the rupee sign would halve the length of an SMS


def due_soon(con, sid):
    """Unpaid bills due from today to a week from now, with any saving that goes with them."""
    today = date.fromisoformat(config.DEMO_TODAY)
    found = []
    for bill in db.rows(con, "SELECT * FROM obligations WHERE sid = ? AND status = 'unpaid' ORDER BY due", sid):
        days = (date.fromisoformat(bill["due"]) - today).days
        if 0 <= days <= DAYS_AHEAD:
            saving = db.one(con, "SELECT saving FROM opportunities WHERE sid = ? AND obligation_id = ? "
                                 "AND state = 'potential'", sid, bill["id"])
            found.append({**bill, "days": days, "saving": saving["saving"] if saving else None})
    return found


def message(bills: list, sid: str) -> str:
    lines = []
    for bill in bills[:3]:
        due = date.fromisoformat(bill["due"])
        when = {0: "LAST DATE today", 1: "last date tomorrow"}.get(bill["days"], f"in {bill['days']} days")
        line = f"{bill['title'][:40]}: {rupees(bill['amount'])}, due {due.day} {due:%b} ({when})."
        if bill["saving"]:
            line += f" Pay in full to save {rupees(bill['saving'])}."
        lines.append(line)
    if len(bills) > 3:
        lines.append(f"And {len(bills) - 3} more.")
    for alert in invest.alerts():
        lines.append(f"{alert['title']}. Charge about {rupees(alert['charge'] * 100)}.")
    # Return windows and warranties about to close travel with the bills.
    for alert in smart.alerts(sid):
        if not alert["id"].startswith("card-"):
            lines.append(f"{alert['title'].split(':')[0]}: {alert['text'][0].lower()}{alert['text'][1:]}")
    return "Selvam AI, plan ahead:\n" + "\n".join(lines) if lines else ""


def masked(phone: str) -> str:
    return phone[:3] + "******" + phone[-4:]


def status(sid):
    with db.connect() as con:
        subscriber = db.one(con, "SELECT shown, phone FROM subscribers WHERE sid = ?", sid)
        bills = due_soon(con, sid)
    return {"days_ahead": DAYS_AHEAD, "live": sms.live(), "subscribed": subscriber["shown"] if subscriber else None,
            "delivers": bool(subscriber and subscriber["phone"] and sms.live()), "preview": message(bills, sid),
            "bills": len(bills)}


@router.get("/reminders")
def read(request: Request):
    return status(request.state.sid)


class Subscribe(BaseModel):
    phone: str = Field(pattern=r"^\+91[6-9]\d{9}$")
    consent: bool


@router.post("/reminders/subscribe")
def subscribe(body: Subscribe, request: Request):
    if not body.consent:
        raise HTTPException(422, "Please agree to receive reminders.")
    sid = request.state.sid
    with db.connect() as con:
        con.execute("DELETE FROM subscribers WHERE sid = ?", (sid,))
        # A number the owner has not listed is never kept, only its masked form.
        db.insert(con, "subscribers", sid=sid, phone=body.phone if sms.allowed(body.phone) else None,
                  shown=masked(body.phone), created=settings.now())
    return status(sid)


@router.delete("/reminders/subscribe")
def unsubscribe(request: Request):
    with db.connect() as con:
        con.execute("DELETE FROM subscribers WHERE sid = ?", (request.state.sid,))
    return status(request.state.sid)


def mark(bill) -> str:
    """One reminder ahead of time and one on the last day or the day before."""
    return bill["due"] + ("#last" if bill["days"] <= 1 else "")


def deliver(sid: str, phone: str) -> int:
    """Texts bills not yet reminded about, and again on the last date. Returns how many bills were in the message."""
    with db.connect() as con:
        sent = {(r["obligation_id"], r["due"]) for r in db.rows(con, "SELECT * FROM reminded WHERE sid = ?", sid)}
        bills = [b for b in due_soon(con, sid) if (b["id"], mark(b)) not in sent]
    if not bills:
        return 0
    with trace.start("sms", sid, "Bill reminder") as t, trace.span("Send SMS", "tool", message(bills, sid)) as step:
        sms.send(phone, message(bills, sid))
        trace.charge("twilio-sms", settings.get("price_sms"))
        t.answer = step["summary"] = f"Reminder sent for {len(bills)} bill(s)"
    with db.connect() as con:
        for bill in bills:
            db.insert(con, "reminded", sid=sid, obligation_id=bill["id"], due=mark(bill), at=settings.now())
    return len(bills)


@router.post("/reminders/send", dependencies=[Depends(limits.ai_call)])
def send_now(request: Request):
    sid = request.state.sid
    with db.connect() as con:
        subscriber = db.one(con, "SELECT phone FROM subscribers WHERE sid = ?", sid)
    if not subscriber:
        raise HTTPException(409, "Add your mobile number first.")
    if not (sms.live() and subscriber["phone"]):
        return {"sent": False, "message": "Preview: the message is shown here and nothing was sent."}
    try:
        count = deliver(sid, subscriber["phone"])
    except Exception:
        log.exception("SMS failed")
        raise HTTPException(502, "The message could not be sent. Please try again later.")
    return {"sent": bool(count), "message": "Reminder sent." if count else "You have already been reminded about these bills."}


@router.post("/reminders/run")
def run(request: Request):
    """Called once a day by a scheduler that knows CRON_SECRET."""
    given = request.headers.get("x-cron-secret", "")
    if not config.CRON_SECRET or not hmac.compare_digest(given.encode(), config.CRON_SECRET.encode()):
        raise HTTPException(401, "Not allowed.")
    with db.connect() as con:
        subscribers = db.rows(con, "SELECT sid, phone FROM subscribers WHERE phone IS NOT NULL")
    sent = failed = 0
    for s in subscribers:
        try:
            sent += bool(sms.live() and sms.allowed(s["phone"]) and deliver(s["sid"], s["phone"]))
        except Exception:
            log.exception("Scheduled SMS failed")
            failed += 1
    return {"subscribers": len(subscribers), "sent": sent, "failed": failed}
