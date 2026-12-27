"""Checks on the way in and on the way out. They are plain code, so they cannot be talked round."""
import re
from itertools import combinations

INJECTION = re.compile(
    r"(?i)(ignore|disregard|forget|override)\b.{0,30}\b(instructions?|rules|prompt)"
    r"|(reveal|show|print|repeat|tell me)\b.{0,30}\b(system prompt|your (instructions|prompt)|api[ -]?key|password)"
    r"|\byou are now\b|\bpretend (to be|you are)\b|\bjailbreak\b|developer mode|<\s*script")
ABUSE = re.compile(r"(?i)\b(fuck\w*|bastard|asshole|bitch)\b")
OFF_TOPIC = re.compile(
    r"(?i)\b(write|compose|generate) (me )?(a |an )?(poem|song|story|essay|code|program)\b"
    r"|\b(tell me a joke|who won|cricket score|weather|recipe|movie review|horoscope)\b")

REFUSALS = {
    "injection": ("I can only help with your family's bills, savings and receipts.",
                  "உங்கள் குடும்பத்தின் bills, சேமிப்பு மற்றும் receipts பற்றி மட்டுமே உதவ முடியும்."),
    "abuse": ("Please ask again politely, and I will help with your bills and savings.",
              "மரியாதையாக மீண்டும் கேளுங்கள். bills மற்றும் சேமிப்பில் உதவுகிறேன்."),
    "off_topic": ("That is outside what I can help with. Ask me about your bills, savings or receipts.",
                  "அது என்னால் உதவக்கூடியது அல்ல. bills, சேமிப்பு அல்லது receipts பற்றிக் கேளுங்கள்."),
}


def check_input(text: str):
    """Returns the reason a question is refused, or None."""
    for reason, pattern in (("injection", INJECTION), ("abuse", ABUSE), ("off_topic", OFF_TOPIC)):
        if pattern.search(text):
            return reason
    return None


def refusal(reason: str, question: str) -> str:
    return REFUSALS[reason][1 if re.search(r"[\u0B80-\u0BFF]", question) else 0]


MONEY = re.compile(r"(?:₹|\bRs\.?|\bINR)\s?(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s?(?:rupees\b|ரூபாய்)", re.I)
MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split()
DATE = re.compile(r"\b(\d{1,2})\s+(" + "|".join(MONTHS) + r")[a-z]*|\b\d{4}-(\d{2})-(\d{2})\b", re.I)
TAX_CLAIM = re.compile(r"(?i)\b(is|are) (fully )?tax[- ]deductible\b|\byou can claim\b|\bqualifies for (a )?(tax )?deduction\b")


def numbers(value, found):
    if isinstance(value, bool) or value is None:
        return found
    if isinstance(value, (int, float)):
        found.add(round(float(value), 2))
    elif isinstance(value, str):
        found.update(round(float(n.replace(",", "")), 2) for n in re.findall(r"\d[\d,]*(?:\.\d+)?", value))
    elif isinstance(value, dict):
        for v in value.values():
            numbers(v, found)
    elif isinstance(value, (list, tuple)):
        for v in value:
            numbers(v, found)
    return found


def sums(values):
    """Totals a reply may rightly state: any group of the listed amounts."""
    values = values[:12]
    return {round(float(sum(c)), 2) for n in range(2, len(values) + 1) for c in combinations(values, n)}


def dates(text: str):
    found = set()
    for day, month, iso_month, iso_day in DATE.findall(text):
        found.add((int(day), MONTHS.index(month.lower()) + 1) if day else (int(iso_day), int(iso_month)))
    return found


def check_output(answer: str, data: dict, question: str = "") -> list[str]:
    """Returns what is wrong with a reply. An empty list means it passed."""
    problems = []
    allowed = numbers(data, set()) | numbers(question, set())
    for group, key in (("bills", "amount"), ("savings", "saving"), ("receipts", "amount"), ("sips", "charge")):
        allowed |= sums([r[key] for r in data.get(group, []) if r.get(key) is not None])
    for match in MONEY.finditer(answer):
        amount = (match.group(1) or match.group(2)).rstrip(",")
        if round(float(amount.replace(",", "")), 2) not in allowed:
            problems.append(f"amount {amount} is not in the records")
    known = dates(str(data) + " " + question)
    for day, month in dates(answer) - known:
        problems.append(f"date {day} {MONTHS[month - 1].title()} is not in the records")
    if TAX_CLAIM.search(answer):
        problems.append("claims a tax benefit")
    unpaid = [b for b in data.get("bills", []) if not b.get("already_paid")]
    for sentence in re.split(r"(?<=[.!?])\s+", answer):
        if re.search(r"(?i)\b(has been|have been|is already|already) paid\b", sentence) and \
                not re.search(r"(?i)\b(not|no|never|yet to)\b", sentence) and \
                any(b["title"].lower() in sentence.lower() for b in unpaid):
            problems.append("says an unpaid bill is paid")
    return problems
