# selvam-ai
An AI-powered family financial assistant that helps Indian households spend smarter, discover savings, manage bills, and make better financial decisions. Built with Sarvam AI, featuring Tamil and English support with a scalable architecture designed for major Indian languages.

## What it does

Find the obligation, find a better option, decide, approve, verify the saving.

1. Upload a school fee notice. Sarvam Vision reads it, you check the details, and it becomes a bill.
2. Selvam finds the early-payment discount and compares it with paying in instalments.
3. You approve. Nothing is paid and nothing is counted yet.
4. Upload the receipt. Only a matching receipt marks the saving as verified.
5. Ask about it in Tamil, Tanglish or English, by text or voice.

## Built with

React and Vite, FastAPI, SQLite, and Sarvam (105B, Vision, Saaras v4, Bulbul v4 Flash).
Money calculations are done in Python with `Decimal`, never by the language model.

## Run locally

Put `SARVAM_API_KEY=...` in a `.env` file at the root, then:

```bash
cd frontend && npm install && npm run build && cd ../backend
python -m venv .venv && .venv/Scripts/pip install -r requirements-dev.txt   # Linux/macOS: .venv/bin/pip
.venv/Scripts/python -m uvicorn app.main:app --port 8137                    # open http://127.0.0.1:8137
.venv/Scripts/python -m pytest
```

For live reload, keep the server running and run `npm run dev` in `frontend`.

## Deploy to Render

New → Blueprint → this repository, then enter `SARVAM_API_KEY` when asked.
The free plan sleeps when idle and loses its database, which is re-seeded with sample data.

## What is simulated

- The household, its bills, transactions, goals and family members are sample data.
- There is no login, bank connection or payment. Each browser gets its own temporary copy of the sample data.
- Tax receipts are organised, never judged eligible.
- The files in `samples/` are synthetic. Do not upload real financial documents to the public demo.

The design system in `components/` was prepared before the app code. Icons are Lucide (ISC). Fonts are Manrope and Noto Sans Tamil (SIL Open Font License).
