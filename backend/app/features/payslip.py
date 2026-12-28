"""Payslip check: Sarvam Vision reads the slip, code does every sum. Nothing from the slip is saved."""
from fastapi import APIRouter, Depends, Request, UploadFile
from pydantic import BaseModel, Field

from .. import limits
from ..fallback import rupees
from .smart import read_photo

router = APIRouter()

EARNINGS = {"basic": "Basic pay", "hra": "House rent allowance", "other_allowances": "Other allowances"}
DEDUCTIONS = {"provident_fund": "Provident fund (PF)", "income_tax": "Income tax (TDS)",
              "professional_tax": "Professional tax", "other_deductions": "Other deductions"}

SCHEMA = {"type": "object", "properties": {
    "employer": {"type": "string", "description": "Employer name"},
    "pay_month": {"type": "string", "description": "Month and year the payslip is for"},
    **{k: {"type": "number", "description": f"{label} for the month, in INR"} for k, label in EARNINGS.items()},
    "gross_pay": {"type": "number", "description": "Gross earnings for the month, in INR"},
    **{k: {"type": "number", "description": f"{label} deducted this month, in INR"} for k, label in DEDUCTIONS.items()},
    "total_deductions": {"type": "number", "description": "Total deductions, in INR"},
    "net_pay": {"type": "number", "description": "Net pay or take-home for the month, in INR"}}}


class Slip(BaseModel):
    employer: str = Field("", max_length=80)
    pay_month: str = Field("", max_length=30)
    basic: float = Field(0, ge=0, le=1e8)
    hra: float = Field(0, ge=0, le=1e8)
    other_allowances: float = Field(0, ge=0, le=1e8)
    gross_pay: float = Field(0, ge=0, le=1e8)
    provident_fund: float = Field(0, ge=0, le=1e8)
    income_tax: float = Field(0, ge=0, le=1e8)
    professional_tax: float = Field(0, ge=0, le=1e8)
    other_deductions: float = Field(0, ge=0, le=1e8)
    total_deductions: float = Field(0, ge=0, le=1e8)
    net_pay: float = Field(0, ge=0, le=1e8)


def analyse(slip: Slip) -> dict:
    v = slip.model_dump()
    earned = sum(v[k] for k in EARNINGS)
    taken = sum(v[k] for k in DEDUCTIONS)
    gross = v["gross_pay"] or earned
    deducted = v["total_deductions"] or taken
    net = v["net_pay"] or max(0, gross - deducted)
    checks = []

    def check(ok: bool, good: str, bad: str):
        checks.append({"ok": ok, "text": good if ok else bad})

    if v["gross_pay"] and earned:
        check(abs(earned - gross) <= 1, "Earnings add up to the gross pay.",
              f"Earnings add up to {rupees(earned)}, but gross pay says {rupees(gross)}. Check for a missing line.")
    if v["total_deductions"] and taken:
        check(abs(taken - deducted) <= 1, "Deductions add up to the total.",
              f"Deductions add up to {rupees(taken)}, but the total says {rupees(deducted)}. Ask HR what the rest is.")
    if v["net_pay"] and gross:
        check(abs(gross - deducted - net) <= 1, "Gross minus deductions matches the take-home.",
              f"Gross minus deductions is {rupees(gross - deducted)}, but take-home says {rupees(net)}. Ask HR.")
    if v["basic"] and v["provident_fund"]:
        expected = round(0.12 * v["basic"])
        check(abs(v["provident_fund"] - expected) <= 1 or v["provident_fund"] == 1800,
              "PF is 12% of basic pay, or the common ₹1,800 cap.",
              f"12% of basic pay would be {rupees(expected)}, but PF is {rupees(v['provident_fund'])}. Ask HR how it is worked out.")
    tips = []
    if net:
        tips.append(f"Six months of take-home is {rupees(net * 6)}. An emergency fund is usually counted in months of spending.")
    if v["income_tax"]:
        tips.append(f"Tax at this rate is {rupees(v['income_tax'] * 12)} a year. Compare the old and new regime with HR or a tax adviser.")
    if v["hra"]:
        tips.append("If you pay rent, keep the receipts. Whether rent reduces your tax depends on the regime and needs checking.")
    # The common 50-30-20 starting point; the last part takes the rounding, so the three add up to the take-home.
    needs, wants = round(net * 0.5), round(net * 0.3)
    plan = [{"label": "Needs: rent, food, bills (50%)", "value": needs}, {"label": "Wants: outings, shopping (30%)", "value": wants},
            {"label": "Save first (20%)", "value": net - needs - wants}] if net else []
    return {"plan": plan, "slip": v, "gross": gross, "deductions": deducted, "net": net,
            "share": round(100 * net / gross) if gross else 0,
            "yearly": {"gross": gross * 12, "net": net * 12, "tax": v["income_tax"] * 12,
                       "pf": v["provident_fund"] * 12},
            "earnings": [{"label": label, "value": v[k]} for k, label in EARNINGS.items() if v[k]],
            "taken": [{"label": label, "value": v[k]} for k, label in DEDUCTIONS.items() if v[k]],
            "checks": checks, "tips": tips}


@router.post("/payslip/read", dependencies=[Depends(limits.ai_call)])
def read(file: UploadFile, request: Request):
    """A draft: the person compares it with the slip and can correct any figure."""
    found = read_photo(request, file, "Read payslip", SCHEMA)
    clean = {}
    for name, field in Slip.model_fields.items():
        value = found.get(name)
        if field.annotation is str:
            clean[name] = str(value or "")[:30 if name == "pay_month" else 80]
        else:
            clean[name] = min(max(float(value), 0), 1e8) if isinstance(value, (int, float)) else 0
    return analyse(Slip(**clean))


@router.post("/payslip/check")
def check_figures(slip: Slip):
    return analyse(slip)
