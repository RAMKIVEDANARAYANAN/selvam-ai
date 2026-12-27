"""An answer built from the records alone, used when the model cannot be reached."""
import re


def rupees(n) -> str:
    """1,25,000 style grouping."""
    whole, _, part = f"{n:.2f}".partition(".")
    head, tail = whole[:-3], whole[-3:]
    head = re.sub(r"(?<=\d)(?=(\d\d)+$)", ",", head)
    return "₹" + (head + "," if head else "") + tail + ("" if part == "00" else "." + part)


def answer(question: str, data: dict, checked: bool = False) -> str:
    tamil = bool(re.search(r"[\u0B80-\u0BFF]", question))
    saving_question = bool(re.search(r"(?i)sav|aagum|discount|சேமி", question))
    open_savings = [s for s in data["savings"] if s["state"] != "verified"]
    if saving_question and open_savings:
        lines = [f"{s['title']}: {rupees(s['saving'])}" for s in open_savings[:3]]
        lead = "சாத்தியமான சேமிப்பு:" if tamil else "Possible savings:"
    else:
        unpaid = [b for b in data["bills"] if not b["already_paid"]][:3]
        if not unpaid:
            return "நிலுவையில் bills இல்லை." if tamil else "No unpaid bills are on your list."
        lines = [f"{b['title']}: {rupees(b['amount'])}, {b['due']}" for b in unpaid]
        lead = "அடுத்து கட்ட வேண்டியவை:" if tamil else "Your next bills:"
    if checked:  # the model replied, but its figures did not match the records
        note = ("பதிவுகளில் இருந்து நேரடியாக:" if tamil else "Here is what your records show.")
    else:
        note = ("செல்வம் இப்போது இணைக்க முடியவில்லை. பதிவுகளில் இருந்து:" if tamil
                else "The assistant is unavailable, so this comes straight from your records.")
    return "\n".join([note, lead, *lines])
