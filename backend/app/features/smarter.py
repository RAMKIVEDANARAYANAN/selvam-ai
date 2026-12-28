"""Three ways to save smarter: what Selvam has found, "Can I buy it?" by voice, and a festival jar.

Every figure and verdict here is worked out in code. Sarvam only listens, translates and speaks."""
import base64
import hashlib
import logging
import math
import re
from collections import OrderedDict
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from .. import config, limits, sarvam, settings, smart, trace, translate
from ..fallback import rupees
from .briefing import in_language
from .home import home

log = logging.getLogger("selvam")
router = APIRouter()
_audio: OrderedDict = OrderedDict()


def spoken(pairs: list[tuple[str, str]], lang: str, sid: str) -> dict:
    """The sentences in the chosen language, with Sarvam's voice reading them when it can."""
    lines, lang = in_language(pairs, lang)
    text = " ".join(lines)
    language = translate.LANGUAGES[lang][1] if lang != "en" else "en-IN"
    audio = None
    try:
        key = hashlib.sha256(f"{language}|{text}".encode()).hexdigest()
        audio = _audio.get(key) if settings.get("cache") else None
        if audio is None:
            with trace.start("voice out", sid, text), trace.span("Speak", "tool", text):
                audio = sarvam.speak(text, language)
            _audio[key] = audio
            while len(_audio) > 50:
                _audio.popitem(last=False)
    except Exception:
        log.exception("The answer could not be spoken")
    return {"lines": lines, "lang": lang, "audio": base64.b64encode(audio).decode() if audio else None}


# ---------- what Selvam has found ----------

def found_savings(request: Request) -> dict:
    sid = request.state.sid
    front = home(request)
    data = smart.load(sid)
    items = []

    def add(label: str, label_ta: str, amount: float, route: str):
        if round(amount) > 0:
            items.append({"label": label, "label_ta": label_ta, "amount": round(amount), "route": route})

    open_ones = [o for o in front["opportunities"] if o["state"] != "verified"]
    add("Discounts and cheaper plans", "தள்ளுபடி மற்றும் மலிவான திட்டங்கள்",
        sum(o["saving"] * (12 if o["per"] == "month" else 1) for o in open_ones), "save")
    buy = smart.buy_view(sid, data)
    if not buy["sample"]:  # made-up listings are never counted
        add("Buying at the cheaper shop", "மலிவான கடையில் வாங்குவது", buy["saving"], "smart/buy")
    add("Card points waiting to be used", "பயன்படுத்தாத card points",
        sum(max(c["cashback"], c["travel"]) for c in map(smart.card_view, data["cards"])), "smart/cards")
    add("Extra interest on idle money", "சும்மா இருக்கும் பணத்தின் வட்டி", smart.idle_money(sid)["extra_yearly"], "smart/find")
    seen = smart.findings(sid)
    review = round(seen.get("subscriptions_yearly", 0) + seen["charges_total"]) if seen["statement"] else 0
    return {"proven": front["verified"], "possible": sum(i["amount"] for i in items), "items": items, "review": review}


@router.get("/found")
def found(request: Request):
    return found_savings(request)


class Wanted(BaseModel):
    lang: str = Field("en", max_length=5)


@router.post("/found/listen", dependencies=[Depends(limits.ai_call)])
def listen(wanted: Wanted, request: Request):
    f = found_savings(request)
    pairs = [(f"Selvam found {rupees(f['possible'])} that your family could save within a year.",
              f"உங்கள் குடும்பம் ஒரு வருடத்தில் {rupees(f['possible'])} சேமிக்க முடியும் என்று செல்வம் கண்டுபிடித்தது."),
             (f"{rupees(f['proven'])} is already proven with a receipt.", f"{rupees(f['proven'])} ஏற்கனவே ரசீதுடன் உறுதியானது.")]
    if f["items"]:
        top = max(f["items"], key=lambda i: i["amount"])
        pairs.append((f"Start with this: {top['label']}, {rupees(top['amount'])}.",
                      f"இதிலிருந்து தொடங்குங்கள்: {top['label_ta']}, {rupees(top['amount'])}."))
    return spoken(pairs, wanted.lang, request.state.sid)


# ---------- can I buy it? ----------

WORDS = {w: i for i, w in enumerate("zero one two three four five six seven eight nine ten eleven twelve thirteen "
                                    "fourteen fifteen sixteen seventeen eighteen nineteen".split())}
WORDS.update({w: 10 * i for i, w in enumerate("twenty thirty forty fifty sixty seventy eighty ninety".split(), 2)})
UNITS = {"k": 1000, "thousand": 1000, "ஆயிரம்": 1000, "hazaar": 1000, "hazar": 1000, "lakh": 100000,
         "lakhs": 100000, "lac": 100000, "லட்சம்": 100000}
ITEMS = [(r"i ?phone|phone|mobile|போன்|ஃபோன்", "phone", "போன்"), (r"\btv\b|television|டிவி", "TV", "டிவி"),
         (r"laptop|லேப்டாப்", "laptop", "லேப்டாப்"), (r"bike|scooter|பைக்|ஸ்கூட்டர்", "two-wheeler", "பைக்"),
         (r"fridge|refrigerator|ஃபிரிட்ஜ்", "fridge", "ஃபிரிட்ஜ்"), (r"washing machine", "washing machine", "வாஷிங் மெஷின்"),
         (r"\bac\b|air conditioner|ஏசி", "AC", "ஏசி"), (r"watch|வாட்ச்", "watch", "வாட்ச்"),
         (r"\bcar\b|கார்", "car", "கார்"), (r"shoe|sneaker", "shoes", "ஷூ")]
TANGLISH = r"vaang|vang[au]l|evlo|mudiyuma|venuma|vaanga"


def amount_in(text: str) -> int | None:
    """The price said or typed: 20,000, 20k, 1.5 lakh or "twenty thousand". Storage sizes are not prices."""
    text = re.sub(r"(?<=\d),(?=\d)", "", text.lower())
    found = []
    for number, unit in re.findall(r"(\d+(?:\.\d+)?)\s*(k\b|thousand|lakhs?|lac\b|hazaa?r|ஆயிரம்|லட்சம்|gb\b|tb\b)?", text):
        if unit not in ("gb", "tb"):
            found.append(float(number) * UNITS.get(unit, 1))
    total = part = 0
    for word in re.findall(r"[a-z]+", text) + ["."]:
        if word in WORDS:
            part += WORDS[word]
        elif word == "hundred" and part:
            part *= 100
        elif word in ("thousand", "lakh", "lakhs") and part:
            total, part = total + part * UNITS[word], 0
        elif word != "and":
            if total:
                found.append(total + part)
            total = part = 0
    best = max(found, default=0)
    return round(best) if 500 <= best <= 100_000_000 else None


class Question(BaseModel):
    text: str = Field(min_length=2, max_length=200)
    lang: str = Field("en", max_length=5)


@router.post("/canibuy", dependencies=[Depends(limits.ai_call)])
def can_i_buy(q: Question, request: Request):
    sid = request.state.sid
    # A question asked in Tamil, or in Tanglish, is answered in Tamil.
    lang = "ta" if re.search(r"[\u0B80-\u0BFF]", q.text) or re.search(TANGLISH, q.text, re.I) else q.lang
    item, item_ta = next(((en, ta) for pattern, en, ta in ITEMS if re.search(pattern, q.text, re.I)), ("purchase", "பொருள்"))
    price = amount_in(q.text)
    if not price:
        return {"price": None, "item": item, **spoken([("How much does it cost? Say or type the price too.",
                                                       "அதன் விலை எவ்வளவு? விலையையும் சொல்லுங்கள்.")], lang, sid)}
    level = smart.affordability(sid, price)["level"]
    monthly = math.ceil(price / 600) * 100
    answer = {"yes": (f"Yes, you can buy the {item} for {rupees(price)}. It fits this month's spare money.",
                      f"ஆமாம், {rupees(price)} {item_ta} வாங்கலாம். இந்த மாத உபரிப் பணத்தில் அடங்கும்."),
              "careful": (f"You can, but {rupees(price)} for the {item} would come out of money already saved.",
                          f"வாங்கலாம், ஆனால் {rupees(price)} ஏற்கனவே சேமித்த பணத்திலிருந்து போகும்."),
              "wait": (f"Not now. {rupees(price)} for the {item} would eat into money needed this month.",
                       f"இப்போது வேண்டாம். {rupees(price)} {item_ta} இந்த மாதத் தேவைக்கான பணத்தைக் குறைக்கும்.")}[level]
    pairs = [answer]
    if level != "yes":
        pairs.append((f"Save {rupees(monthly)} a month for 6 months and buy it without borrowing.",
                      f"6 மாதம், மாதம் {rupees(monthly)} சேமித்தால் கடன் இல்லாமல் வாங்கலாம்."))
    return {"price": price, "item": item, "level": level, "monthly": monthly, **spoken(pairs, lang, sid)}


# ---------- festival jar ----------

# Dates for 2027. Regional calendars can differ by a day.
FESTIVALS = [("Pongal", "பொங்கல்", "2027-01-15"), ("Holi", "ஹோலி", "2027-03-22"), ("Tamil New Year", "தமிழ்ப் புத்தாண்டு", "2027-04-14"),
             ("Onam", "ஓணம்", "2027-09-12"), ("Deepavali", "தீபாவளி", "2027-10-29"), ("Christmas", "கிறிஸ்துமஸ்", "2027-12-25")]


@router.get("/festivals")
def festivals():
    today = date.fromisoformat(config.DEMO_TODAY)
    return [{"name": name, "name_ta": ta, "date": when, "days": (date.fromisoformat(when) - today).days}
            for name, ta, when in FESTIVALS if date.fromisoformat(when) > today]


# ---------- travel smart ----------

# Round figures from Chennai for a demo: one-way fare per person, a room a night, and food and local travel a person a day.
# They are not live fares; the screen lets each one be replaced with a real quote.
PLACES = {
    "Ooty": {"train": 500, "bus": 800, "flight": 0, "homestay": 1500, "hotel": 3000, "food": 700},
    "Kerala": {"train": 600, "bus": 1100, "flight": 3500, "homestay": 1800, "hotel": 3500, "food": 800},
    "Goa": {"train": 900, "bus": 1600, "flight": 4500, "homestay": 2000, "hotel": 4000, "food": 1000},
    "Delhi and Agra": {"train": 1400, "bus": 0, "flight": 6000, "homestay": 1800, "hotel": 3800, "food": 900},
    "Singapore": {"train": 0, "bus": 0, "flight": 13000, "homestay": 5000, "hotel": 9000, "food": 3000},
}
PLANS = [("train", "homestay", "Train and homestay"), ("bus", "hotel", "Bus and hotel"), ("flight", "hotel", "Flight and hotel")]


class Fares(BaseModel):
    train: float = Field(0, ge=0, le=1e6)
    bus: float = Field(0, ge=0, le=1e6)
    flight: float = Field(0, ge=0, le=1e6)
    homestay: float = Field(0, ge=0, le=1e6)
    hotel: float = Field(0, ge=0, le=1e6)
    food: float = Field(0, ge=0, le=1e6)


class Trip(BaseModel):
    place: str = Field(max_length=40)
    people: int = Field(4, ge=1, le=12)
    nights: int = Field(3, ge=1, le=30)
    month: str = Field(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")
    fares: Fares | None = None


def trip_plan(sid: str, trip: Trip) -> dict:
    fares = trip.fares.model_dump() if trip.fares else PLACES[trip.place]
    today = date.fromisoformat(config.DEMO_TODAY)
    year, month = map(int, trip.month.split("-"))
    months = max(1, (year - today.year) * 12 + month - today.month)
    rooms = math.ceil(trip.people / 2)
    plans = []
    for travel, stay, name in PLANS:
        if not fares[travel] or not fares[stay]:
            continue
        parts = {"travel": round(fares[travel] * 2 * trip.people), "stay": round(fares[stay] * rooms * trip.nights),
                 "food": round(fares["food"] * trip.people * (trip.nights + 1))}
        total = sum(parts.values())
        plans.append({"id": travel, "name": name, **parts, "total": total})
    cards = smart.load(sid)["cards"]
    points = sum(card["travel"] for card in map(smart.card_view, cards))
    for plan in plans:
        plan["points"] = min(points, plan["total"])
        plan["pay"] = plan["total"] - plan["points"]
        plan["monthly"] = math.ceil(plan["pay"] / months / 100) * 100
    cheapest = min(plans, key=lambda p: p["pay"], default=None)
    saving = max((p["pay"] for p in plans), default=0) - (cheapest["pay"] if cheapest else 0)
    tips = [f"Saving starts now: {months} months to go.",
            "Train tickets open 60 days before travel. Book then, not at the last week.",
            "Compare two nearby dates: weekdays are often cheaper than weekends."]
    if points:
        tips.append(f"Card points can take up to {rupees(points)} off, if the booking site accepts them.")
    return {"months": months, "plans": plans, "cheapest": cheapest["id"] if cheapest else None, "saving": saving, "tips": tips}


@router.get("/travel")
def places():
    return [{"name": name, "fares": fares} for name, fares in PLACES.items()]


@router.post("/travel")
def travel(trip: Trip, request: Request):
    if not trip.fares and trip.place not in PLACES:
        raise HTTPException(422, "Choose a place from the list, or enter your own fares.")
    return trip_plan(request.state.sid, trip)
