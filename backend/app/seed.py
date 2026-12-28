"""Sample household. The school fee is left out on purpose: uploading its notice creates it."""
from . import config
from .db import insert, paise

BALANCE = 185000  # sample money in the household's accounts, in rupees


def seed(con, sid):
    bills = [
        ("electricity", "Electricity bill", "TANGEDCO (sample)", 2340, "2026-12-29", "unpaid", 100),
        ("card", "Credit card bill", "Sample Bank Card", 18450, "2027-01-05", "unpaid", 750),
        ("broadband", "Home broadband", "FibreNet (sample)", 999, "2027-01-02", "unpaid", None),
        ("maintenance", "Apartment maintenance", "Green Meadows Association", 3500, "2027-01-10", "unpaid", 200),
        ("mobile", "Mobile postpaid", "Sample Mobile", 599, "2026-12-20", "verified", None),
    ]
    for type_, title, provider, amount, due, status, late in bills:
        insert(con, "obligations", sid=sid, type=type_, title=title, provider=provider, amount=paise(amount),
               due=config.sample(due), status=status, late_fee=paise(late) if late else None, source="Sample data")
    insert(con, "opportunities", sid=sid, category="Broadband", title="Move to the 100 Mbps yearly plan",
           why="Your sample usage stays well inside the lower plan.", source="Sample data", current=paise(999),
           alternative=paise(799), saving=paise(200), per="month", state="potential")
    insert(con, "opportunities", sid=sid, category="Insurance", title="Paid the yearly premium at once",
           why="The yearly price was lower than twelve monthly payments.", source="Sample data",
           current=paise(14400), alternative=paise(13200), saving=paise(1200), state="verified",
           evidence="Premium receipt (sample)")
