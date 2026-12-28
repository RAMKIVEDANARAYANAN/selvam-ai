"""Today's summary, spoken. Code picks the facts and does the sums; Sarvam only translates and reads them out."""
import base64
import hashlib
import logging
from collections import OrderedDict
from datetime import date

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field

from .. import config, invest, limits, sarvam, settings, trace, translate
from ..fallback import rupees
from .home import home

log = logging.getLogger("selvam")
router = APIRouter()
_audio: OrderedDict = OrderedDict()


def day(iso: str) -> str:
    d = date.fromisoformat(iso)
    return f"{d.day} {d:%B}"


TAMIL_MONTHS = ("ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்", "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்",
                "நவம்பர்", "டிசம்பர்")


def tamil_day(iso: str) -> str:
    d = date.fromisoformat(iso)
    return f"{TAMIL_MONTHS[d.month - 1]} {d.day}"


def sentences(data: dict) -> list[tuple[str, str]]:
    """Each fact in English and in Tamil."""
    today = date.fromisoformat(data["today"])
    out = [("Hello, Rama Family. Here is your money today.", "வணக்கம், ராமா குடும்பம். இன்றைய பண நிலவரம் இதோ.")]
    unpaid = [o for o in data["obligations"] if o["status"] == "unpaid"]
    late = [o for o in unpaid if o["due"] < data["today"]]
    if late:
        total = rupees(sum(o["amount"] for o in late))
        out.append((f"Overdue bills: {len(late)}, {total} in all. Please clear these first.",
                    f"தாமதமான பில்கள்: {len(late)}, மொத்தம் {total}. இவற்றை முதலில் கட்டுங்கள்."))
    coming = [o for o in unpaid if o["due"] >= data["today"]]
    if coming:
        o = coming[0]
        left = (date.fromisoformat(o["due"]) - today).days
        out.append((f"Your next bill is {o['title']}, {rupees(o['amount'])}, due on {day(o['due'])}. Days left: {left}.",
                    f"அடுத்த பில் {o['title']}, {rupees(o['amount'])}. கடைசி நாள் {tamil_day(o['due'])}. மீதம் உள்ள நாட்கள்: {left}."))
    else:
        out.append(("No bills are waiting.", "நிலுவையில் பில் எதுவும் இல்லை."))
    money = rupees(data["available"])
    out.append((f"Money available after the bills of the next 30 days is {money}.",
                f"அடுத்த 30 நாள் பில்கள் போக கையில் உள்ள பணம் {money}."))
    for sip in [s for s in invest.sips() if s["status"] == "missed"][:1]:
        out.append((f"{sip['name']} was missed. Keep {rupees(sip['amount'])} in the account before {day(sip['next'])}.",
                    f"{sip['name']} தவறிவிட்டது. {tamil_day(sip['next'])}-க்கு முன் கணக்கில் {rupees(sip['amount'])} வையுங்கள்."))
    for idea in [o for o in data["opportunities"] if o["state"] == "potential"][:1]:
        monthly = idea["per"] == "month"
        out.append((f"One way to save: {idea['title']}. You could save {rupees(idea['saving'])}{' a month' if monthly else ''}.",
                    f"சேமிக்க ஒரு வழி: {idea['title']}. {'மாதம் ' if monthly else ''}{rupees(idea['saving'])} சேமிக்கலாம்."))
    return out


def in_language(pairs: list[tuple[str, str]], lang: str) -> tuple[list[str], str]:
    """The sentences and the language they ended up in. English if any sentence could not be translated."""
    english = [en for en, _ in pairs]
    if lang == "ta":
        return [ta for _, ta in pairs], "ta"
    if lang not in translate.LANGUAGES:
        return english, "en"
    found = translate.cached(english, lang)
    missing = [text for text in english if text not in found]
    if missing:
        found.update(translate.many(missing, lang))
    return ([found[text] for text in english], lang) if all(text in found for text in english) else (english, "en")


class Wanted(BaseModel):
    lang: str = Field("en", max_length=5)


@router.post("/briefing", dependencies=[Depends(limits.ai_call)])
def briefing(wanted: Wanted, request: Request):
    lines, lang = in_language(sentences(home(request)), wanted.lang)
    text = " ".join(lines)
    language = translate.LANGUAGES[lang][1] if lang != "en" else "en-IN"
    audio = None
    try:
        key = hashlib.sha256(f"{language}|{text}".encode()).hexdigest()
        audio = _audio.get(key) if settings.get("cache") else None
        if audio is None:
            with trace.start("voice out", request.state.sid, text), trace.span("Speak", "tool", text):
                audio = sarvam.speak(text, language)
            _audio[key] = audio
            while len(_audio) > 50:
                _audio.popitem(last=False)
    except Exception:
        log.exception("The summary could not be spoken")
    return {"lines": lines, "lang": lang, "day": config.DEMO_TODAY,
            "audio": base64.b64encode(audio).decode() if audio else None}
