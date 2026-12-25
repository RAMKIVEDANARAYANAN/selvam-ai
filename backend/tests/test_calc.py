from app.calc import compare_fee

DATES = ["2027-01-15", "2027-04-15", "2027-07-15", "2027-10-15"]


def test_matches_design_system_compare_fee():
    r = compare_fee(100000, 10, 7, 31.2, 0, DATES[0], DATES)
    assert r["upfront"] == 90000
    assert r["each"] == 25000
    assert r["afterTax"] == 4.816
    assert abs(r["pv"] - 98271.13) < 0.01
    assert abs(r["benefit"] - 8271.13) < 0.01
    assert abs(r["breakEven"] - 33.86) < 0.01
