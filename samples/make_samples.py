"""Draws the synthetic sample documents. Run: python make_samples.py (needs Pillow)."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).parent
DOCS = {
    "fee_notice.png": ["Fee notice - Academic year 2027-28", "Student: Sample Child, Class 6", "Annual tuition fee: Rs 1,00,000",
                       "Pay the full fee on or before 15 January 2027 and get a 10% discount.", "Or pay 4 instalments of Rs 25,000 each:",
                       "15 Jan 2027, 15 Apr 2027, 15 Jul 2027, 15 Oct 2027", "Late fee: Rs 500 after the due date."],
    "electricity_bill.png": ["Electricity bill - December 2026", "Consumer: Sample Household", "Units used: 420",
                             "Amount payable: Rs 3,120", "Due date: 8 January 2027", "Late fee: Rs 100 after the due date."],
    "card_statement.png": ["Credit card statement", "Card ending 0000", "Statement period: 16 Nov to 15 Dec 2026",
                           "Total amount due: Rs 12,740", "Payment due date: 4 January 2027", "Late payment charge: Rs 750"],
    "payment_receipt.png": ["PAYMENT RECEIPT", "Received from: Sample Parent", "Amount paid: Rs 90,000",
                            "Payment date: 10 January 2027", "Towards: Annual tuition fee (full payment with discount)", "Paid by: UPI"],
    "donation_receipt.png": ["DONATION RECEIPT", "Received from: Sample Donor", "Amount: Rs 5,000", "Date: 12 December 2026",
                             "Purpose: Anna Prasadam donation", "Paid by: UPI"],
    "payslip.png": ["Payslip for November 2026     Employee: Sample Person", "Basic pay: Rs 50,000     House rent allowance: Rs 20,000",
                    "Other allowances: Rs 15,000     Gross pay: Rs 85,000", "Provident fund: Rs 6,000     Income tax (TDS): Rs 4,500",
                    "Professional tax: Rs 200     Total deductions: Rs 10,700", "Net pay: Rs 74,300"],
}
NAMES = {"donation_receipt.png": "Sample Temple Trust (SAMPLE)", "payslip.png": "Sample Infotech Pvt Ltd (SAMPLE)",
         "electricity_bill.png": "Sample Power Board (SAMPLE)", "card_statement.png": "Sample Travel Card (SAMPLE)"}


def font(name, size):
    try:
        return ImageFont.truetype(name, size)
    except OSError:
        return ImageFont.load_default(size)


for file, lines in DOCS.items():
    img = Image.new("RGB", (1240, 900), "white")
    draw = ImageDraw.Draw(img)
    draw.text((80, 60), NAMES.get(file, "Sunrise Public School (SAMPLE)"), font=font("arialbd.ttf", 44), fill="black")
    for i, line in enumerate(lines):
        draw.text((80, 170 + i * 80), line, font=font("arial.ttf", 32), fill="black")
    img.save(OUT / file)
