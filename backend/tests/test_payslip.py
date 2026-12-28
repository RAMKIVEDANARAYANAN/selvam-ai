from app import sarvam

SLIP = {"basic": 50000, "hra": 20000, "other_allowances": 15000, "gross_pay": 85000, "provident_fund": 6000,
        "income_tax": 4500, "professional_tax": 200, "total_deductions": 10700, "net_pay": 74300}


def test_a_payslip_that_adds_up(client):
    found = client.post("/api/payslip/check", json=SLIP).json()
    assert [c["ok"] for c in found["checks"]] == [True, True, True, True]
    assert (found["net"], found["share"], found["yearly"]["tax"]) == (74300, 87, 54000)
    assert sum(p["value"] for p in found["plan"]) == 74300 and found["plan"][2]["value"] == 14860


def test_a_payslip_that_does_not_add_up_is_flagged(client):
    found = client.post("/api/payslip/check", json={**SLIP, "net_pay": 70000, "provident_fund": 7500}).json()
    assert sum(not c["ok"] for c in found["checks"]) == 3


def test_reading_keeps_only_numbers(client, monkeypatch):
    monkeypatch.setattr(sarvam, "extract_as", lambda *a: {**SLIP, "employer": "Sample Infotech", "hra": "a lot"})
    found = client.post("/api/payslip/read", files={"file": ("p.png", b"x", "image/png")}).json()
    assert found["slip"]["hra"] == 0 and found["slip"]["employer"] == "Sample Infotech"
