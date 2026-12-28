"""Investments screen. Holdings and SIPs are sample data."""
from fastapi import APIRouter

from .. import invest

router = APIRouter()


@router.get("/investments")
def investments():
    return {"summary": invest.summary(), "holdings": invest.holdings(), "sips": invest.sips(), "alerts": invest.alerts(),
            "market": invest.market(), "guidance": invest.guidance()}
