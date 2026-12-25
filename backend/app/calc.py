"""Upfront discount versus instalments. Same method as compareFee in components/bundle.js."""
from datetime import date
from decimal import Decimal, getcontext

getcontext().prec = 28


def compare_fee(fee, discount, rate, tax, cost, pay_on: str, instalments: list[str]) -> dict:
    fee, discount, rate, tax, cost = (Decimal(str(x)) for x in (fee, discount, rate, tax, cost))
    if not instalments:
        raise ValueError("At least one instalment date is needed")
    upfront = fee * (1 - discount / 100)
    each = fee / len(instalments)
    after_tax = rate / 100 * (1 - tax / 100)
    start = date.fromisoformat(pay_on)
    years = [Decimal((date.fromisoformat(d) - start).days) / 365 for d in instalments]

    def present_value(r: Decimal) -> Decimal:
        return sum(each / (1 + r) ** t for t in years)

    low, high = Decimal(0), Decimal(5)
    for _ in range(60):
        mid = (low + high) / 2
        if present_value(mid) + cost > upfront:
            low = mid
        else:
            high = mid
    money = Decimal("0.01")
    pv = present_value(after_tax)
    return {
        "upfront": float(upfront.quantize(money)),
        "each": float(each.quantize(money)),
        "afterTax": float((after_tax * 100).quantize(Decimal("0.001"))),
        "pv": float(pv.quantize(money)),
        "benefit": float((pv + cost - upfront).quantize(money)),
        "breakEven": float((low * 100).quantize(money)),
    }
