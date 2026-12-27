"""The financial plan as a PDF, laid out the way a planner hands it over."""
from datetime import date
from pathlib import Path

from fpdf import FPDF
from fpdf.fonts import FontFace

from . import config
from .fallback import rupees

FONTS = Path(__file__).parent / "fonts"
EMERALD, GOLD, INK, MUTED, TINT, RED = (19, 58, 46), (214, 170, 82), (32, 42, 38), (105, 115, 110), (238, 245, 240), (163, 45, 45)


def inr(n) -> str:
    return rupees(int(round(n)))


def long_date(iso: str) -> str:
    d = date.fromisoformat(iso)
    return f"{d.day} {d:%B %Y}"


def span(months) -> str:
    if months is None:
        return "Not within 50 years"
    if months == 0:
        return "Reached"
    y, m = divmod(months, 12)
    return " ".join(p for p in (f"{y} yr" if y else "", f"{m} mo" if m else "") if p)


class Report(FPDF):
    def __init__(self):
        super().__init__(format="A4")
        for style, weight in (("", "Regular"), ("B", "Bold")):
            self.add_font("Manrope", style, FONTS / f"Manrope-{weight}-basic.ttf")
            self.add_font("Rupee", style, FONTS / f"Manrope-{weight}.ttf")
        self.set_fallback_fonts(["Rupee"])
        self.set_margins(16, 18, 16)
        self.set_auto_page_break(True, 20)

    def header(self):
        if self.page_no() == 1:
            return
        self.set_font("Manrope", "B", 8)
        self.set_text_color(*MUTED)
        self.set_xy(16, 8)
        self.cell(0, 5, "Selvam AI  |  Family financial plan")
        self.set_draw_color(*GOLD)
        self.line(16, 14, 194, 14)
        self.set_y(18)

    def footer(self):
        if self.page_no() == 1:
            return
        self.set_y(-14)
        self.set_font("Manrope", "", 7)
        self.set_text_color(*MUTED)
        self.cell(150, 4, "Prepared from sample and user-entered figures. Not advice from a SEBI-registered adviser.")
        self.cell(0, 4, f"Page {self.page_no()}", align="R")

    def section(self, number, text, note=""):
        if self.get_y() > 235:
            self.add_page()
        self.ln(3)
        self.set_font("Manrope", "B", 15)
        self.set_text_color(*EMERALD)
        self.cell(0, 8, f"{number}.  {text}", new_x="LMARGIN", new_y="NEXT")
        if note:
            self.para(note, MUTED, 8.5)
        self.ln(1)

    def para(self, text, color=INK, size=9.5):
        self.set_font("Manrope", "", size)
        self.set_text_color(*color)
        self.multi_cell(0, size * 0.55, text, new_x="LMARGIN", new_y="NEXT")

    def grid(self, rows, widths, align=None):
        self.set_font("Manrope", "", 8.5)
        self.set_text_color(*INK)
        self.set_draw_color(220, 224, 221)
        self.set_fill_color(255, 255, 255)  # or rows take the colour of the last bar drawn
        with self.table(col_widths=widths, text_align=align or ["LEFT"] + ["RIGHT"] * (len(widths) - 1),
                        borders_layout="HORIZONTAL_LINES", line_height=5.2, padding=1.2,
                        headings_style=FontFace(emphasis="BOLD", color=255, fill_color=EMERALD)) as table:
            for row in rows:
                table.row([str(c) for c in row])
        self.ln(2)

    def cards(self, items):
        width = (178 - 4 * (len(items) - 1)) / len(items)
        y = self.get_y()
        for i, (label, value) in enumerate(items):
            x = 16 + i * (width + 4)
            self.set_fill_color(*TINT)
            self.rect(x, y, width, 19, style="F", round_corners=True, corner_radius=2)
            self.set_xy(x + 3, y + 3)
            self.set_font("Manrope", "", 7.5)
            self.set_text_color(*MUTED)
            self.cell(width - 6, 4, label)
            self.set_xy(x + 3, y + 8.5)
            self.set_font("Manrope", "B", 13)
            self.set_text_color(*EMERALD)
            self.cell(width - 6, 7, value)
        self.set_xy(16, y + 23)

    def bars(self, items, unit=inr):
        top = max((v for _, v in items), default=0) or 1
        if self.get_y() + 6 * len(items) > 275:  # keep a chart on one page
            self.add_page()
        for label, value in items:
            if self.get_y() > 265:
                self.add_page()
            y = self.get_y()
            self.set_font("Manrope", "", 8.5)
            self.set_text_color(*INK)
            self.cell(48, 6, label[:32])
            self.set_fill_color(*TINT)
            self.rect(66, y + 1.2, 96, 3.6, style="F")
            self.set_fill_color(*EMERALD)
            self.rect(66, y + 1.2, max(0.8, 96 * value / top), 3.6, style="F")
            self.set_xy(164, y)
            self.cell(30, 6, unit(value), align="R", new_x="LMARGIN", new_y="NEXT")
        self.ln(2)


def build(plan: dict, statement: dict | None) -> bytes:
    pdf = Report()
    p, flow, goals = plan["profile"], plan["flow"], plan["goals"]

    pdf.add_page()
    pdf.set_fill_color(*EMERALD)
    pdf.rect(0, 0, 210, 297, style="F")
    pdf.set_fill_color(*GOLD)
    pdf.rect(16, 92, 40, 1.4, style="F")
    for y, size, style, color, text in (
            (58, 13, "B", GOLD, "SELVAM AI"), (72, 30, "B", (255, 255, 255), "Family Financial Plan"),
            (100, 13, "", (255, 255, 255), "Sample family"),
            (108, 10, "", (200, 214, 208), f"Prepared on {long_date(config.DEMO_TODAY)}"),
            (250, 8.5, "", (200, 214, 208), "A prototype report built from sample data and the goals entered in the app."),
            (256, 8.5, "", (200, 214, 208), "It is general planning information, not advice from a SEBI-registered investment adviser.")):
        pdf.set_xy(16, y)
        pdf.set_font("Manrope", style, size)
        pdf.set_text_color(*color)
        pdf.cell(0, size * 0.6, text)

    pdf.add_page()
    pdf.section(1, "Summary", "Where you stand, and what matters most.")
    pdf.cards([("Net worth", inr(plan["net_worth"])), ("Monthly income", inr(flow["income"])),
               ("Free for goals each month", inr(flow["investible"]))])
    funded = sum(g["on_track"] for g in goals)
    pdf.para(f"{funded} of {len(goals)} goals are fully funded at today's income. Together they need "
             f"{inr(plan['needed'])} a month against {inr(flow['investible'])} available"
             + (f", a shortfall of {inr(plan['short'])}." if plan["short"] else
                f", leaving {inr(plan['unallocated'])} unassigned."))
    pdf.ln(2)
    pdf.set_font("Manrope", "B", 10)
    pdf.set_text_color(*EMERALD)
    pdf.cell(0, 6, "Do these first", new_x="LMARGIN", new_y="NEXT")
    for i, step in enumerate(plan["actions"][:3], 1):
        pdf.para(f"{i}.  {step}")

    pdf.section(2, "Your profile and assumptions", f"Income and spending are taken from {flow['basis']}.")
    pdf.grid([["Item", "Value"], ["Age / planned retirement age", f"{p['age']} / {p['retire_at']}"],
              ["Dependants", p["dependants"]], ["Monthly spending, bills included", inr(flow["spending"])],
              ["Cash cushion kept each month", inr(flow["cushion"])],
              ["Assumed yearly return: within 3 years / 3 to 7 / beyond 7", "6.5% / 9% / 11%"],
              ["Yearly rise in monthly investments for goals beyond 3 years", "10%"]], (120, 58))

    pdf.section(3, "Net worth", "What you own, less what is due in the next 60 days.")
    pdf.grid([["Asset", "Value", "Share"]] + [[a["name"], inr(a["amount"]), f"{round(100 * a['amount'] / plan['total_assets'])}%"]
                                             for a in plan["assets"]]
             + [["Total assets", inr(plan["total_assets"]), "100%"], ["Less: bills due", inr(plan["owed"]), ""],
                ["Net worth", inr(plan["net_worth"]), ""]], (100, 50, 28))

    pdf.section(4, "Monthly cash flow")
    pdf.bars([("Income", flow["income"]), ("Spending and bills", flow["spending"]), ("Cash cushion", flow["cushion"]),
              ("Free for goals", flow["investible"])])

    pdf.section(5, "Financial health and protection", "Protection comes before investing.")
    shown = lambda c, k: inr(c[k]) if c.get("money") else c[k]
    pdf.grid([["Check", "You", "Planner's guide", "Status"]]
             + [[c["name"], shown(c, "value"), shown(c, "want"), "Good" if c["ok"] else "Act"] for c in plan["checks"]],
             (52, 40, 56, 30), ["LEFT", "RIGHT", "RIGHT", "CENTER"])

    pdf.section(6, "Your goals", "In order of priority. Future cost allows for inflation.")
    pdf.grid([["Goal", "Today's cost", "Years", "Future cost", "Saved", "Progress"]]
             + [[g["name"], inr(g["cost"]), f"{g['years']:g}", inr(g["target"]), inr(g["saved"]), f"{g['progress']}%"]
                for g in goals], (52, 29, 14, 32, 29, 22))
    pdf.section(7, "Savings plan", "Where the monthly money goes, and when each goal is reached at that pace.")
    pdf.grid([["Goal", "Needed / month", "Planned / month", "Reached in", "Status"]]
             + [[g["name"], inr(g["needed"]), inr(g["planned"]), span(g["months_to_reach"]),
                 "On track" if g["on_track"] else "Short"] for g in goals], (56, 34, 34, 32, 22),
             ["LEFT", "RIGHT", "RIGHT", "RIGHT", "CENTER"])
    pdf.para("Needed and planned are the starting amounts. For goals more than 3 years away they assume a 10% rise "
             "every year; without the rise the amounts needed are: "
             + "; ".join(f"{g['name']} {inr(g['level_needed'])}" for g in goals if g["step_up"]) + ".", MUTED, 8)
    pdf.ln(2)
    pdf.bars([(g["name"], g["planned"]) for g in goals])

    pdf.section(8, "Where the money should sit", "By how soon it is needed. No product is recommended by name.")
    pdf.grid([["Goal", "Horizon", "Assumed return", "Suggested mix"]]
             + [[g["name"], g["term"], f"{g['rate']}%", g["mix"]] for g in goals], (46, 28, 24, 80),
             ["LEFT", "LEFT", "RIGHT", "LEFT"])

    pdf.section(9, "Action plan")
    for i, step in enumerate(plan["actions"], 1):
        pdf.para(f"{i}.  {step}")
        pdf.ln(0.8)

    if statement:
        pdf.add_page()
        pdf.section(10, "Spending review", f"From your statement, {long_date(statement['from'])} to "
                                         f"{long_date(statement['to'])}, {statement['count']} transactions.")
        pdf.cards([("Average income a month", inr(statement["average_income"])),
                   ("Average spending a month", inr(statement["average_spending"])),
                   ("Payments to check", str(len(statement["flags"])))])
        pdf.bars([(c["label"], c["value"]) for c in statement["categories"][:9]])
        for tip in statement["tips"]:
            pdf.para(f"•  {tip}")
        if statement["flags"]:
            pdf.section(11, "Payments to question", "Each is a question to check, not proof that anything is wrong.")
            pdf.grid([["Date", "What we noticed", "Amount"]]
                     + [[long_date(f["date"]), f["title"], inr(f["amount"])] for f in statement["flags"][:25]],
                     (34, 114, 30), ["LEFT", "LEFT", "RIGHT"])

    pdf.section(12 if statement else 10, "Review schedule and important notes")
    for line in ("Monthly: check that investments were debited and no bill is overdue.",
                 "Every 6 months: compare spending with this plan.",
                 "Yearly: update goals, income, cover and the investment mix.",
                 "Returns and inflation are assumptions, not promises. Market investments can fall in value.",
                 "Speak to a SEBI-registered investment adviser and a tax professional before acting on large decisions."):
        pdf.para(f"•  {line}")
    return bytes(pdf.output())
