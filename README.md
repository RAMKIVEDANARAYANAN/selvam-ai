# Selvam AI · செல்வம் AI

**An AI-powered family financial life assistant for Indian households, built on [Sarvam AI](https://www.sarvam.ai/).**

[![Tests](https://github.com/RAMKIVEDANARAYANAN/selvam-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/RAMKIVEDANARAYANAN/selvam-ai/actions/workflows/ci.yml)

## What is Selvam AI?

*Selvam* (செல்வம்) means wealth. Selvam AI is a money assistant for the whole family: the parent who keeps track
of school fees, bills and savings, and the grandparent who would rather ask in their own language than read an
English notice. It reads your papers, tells you what is due, finds where you can save, and shows proof when you have.

### Everything Selvam does

| | Feature | What it means for your family |
| --- | --- | --- |
| 🔊 | **Hear today's summary** | One tap reads out the next bill, money available and one way to save, in your language |
| 🛒 | **Before you buy** | Live price search across shops, the real cost after offers, and whether it fits this month |
| 🤖 | **AI's view, clearly labelled** | An AI-generated opinion on a purchase, EMI, loan or fee choice, with a caution |
| 🔮 | **Money Twin (digital twin)** | A three-year what-if for a car, a job break, a rise, a baby or a loan |
| 🪙 | **Gold, silver, shares, FD** | Daily Nifty 50 and gold and silver ETF prices, and dated FD rates, as animated cards |
| 🎮 | **Level Up (for Gen Z)** | Money score, streaks, badges, a shareable monthly wrap, goal cards and bill split |
| 👨‍👩‍👧 | **Family Hub** | Who spent what, a fair split, reports to download and share, private spending kept private |
| 🎯 | **Life goals** | Plan a foreign trip, a home, education and retirement; see the monthly amount needed and track progress |
| 🏦 | **Statement analysis and disputes** | Upload a month or a year of statements: see where you spend, spot double or odd charges, get a draft dispute letter |
| 📊 | **Budgets** | A monthly limit for each category, with a warning before you cross it |
| 📈 | **Investments** | Mutual funds, SIPs, FD, RD, NPS and shares in one view, with an alert for a missed SIP (sample data) |
| 🧮 | **Financial plan PDF** | A formatted plan covering cash flow, protection, goals and next actions |
| 📄 | **Read bills and notices** | Upload a fee notice, bill or receipt; the amount, last date and discount are read for you |
| ⏰ | **Reminders** | Alerts before the last date (and SMS, when set up), with small nudges to save |
| ⚖️ | **Pay now or in instalments?** | A clear comparison that counts the interest your money could earn |
| ✅ | **Savings with proof** | Verified only when a receipt matches |
| 💬 | **Ask Selvam** | AI agents answer from your records and show their steps, by text or voice |
| 🎙️ | **Say or snap an expense** | Written down and sorted, after you confirm it |
| 🔎 | **Search by meaning** | Find a payment by typing in any Indian language |
| 🌐 | **Ten Indian languages** | Screens, answers and voice, plus English ([see all eleven](#one-family-app-eleven-languages)) |
| 🧾 | **TaxSaathi** | Donation and payment receipts in one place |
| 💳 | **Card points and perks** | What points are worth, when they lapse, what they take off the trip goal, and which card to use |
| 🛡️ | **Scam check** | Paste or snap a suspicious message and see or hear the warning signs |
| ✨ | **Save smarter** | Store price comparison, no-cost EMI and loan prepayment checks, avoidable charges, a yearly expense pot, warranties and forgotten money |

`8 Sarvam products in the app` · `3 more in support` · `10 Indian languages and English` · `Voice in, voice out`

**[Open the live app](https://selvam-ai.onrender.com)** · **[Watch the 3-minute walkthrough](https://youtu.be/9CofTo1RfGc)** · **[தமிழில் பார்க்க (Tamil)](https://youtu.be/WoDHm6Tb1cM)**, dubbed with Sarvam Content Studio

The app runs on a free server: after a quiet spell, the first visit takes about a minute to wake it.

![Home screen](docs/screenshots/home.png)

**A Home each person arranges.** It opens with three things: what to do today, what Selvam found, and *Can I buy it?*
**Customise** adds the spoken summary, upcoming bills, the festival jar, money available, safe to save or spending
charts, in any order.

### Powered by Sarvam AI

Eight Sarvam services run in the app, and three more supported the project. [How each one works and why it matters](#how-selvam-uses-the-sarvam-ai-ecosystem) · [What makes Sarvam distinctive](#what-makes-sarvam-distinctive)

| Sarvam service | Model / API | What it does in Selvam | How it helps the family |
| --- | --- | --- | --- |
| **Document AI (Vision)** | `doc_ai.extract` | Turns a notice, bill or receipt into structured fields | No typing, and the discount and last date are picked up |
| **Chat** | `sarvam-105b` | Answers questions from the household's records | They can ask in Tamil or Tanglish, not only English |
| **Mayura / Sarvam Translate** | `mayura:v1` | Puts the screens and answers into the chosen Indian language | Grandparents and parents can use the same app |
| **Dictate** | `dictate.transcribe` | Writes a spoken expense, without filler words and with figures as digits | Say it while it is fresh, with nothing to type |
| **Sarvam Prism** | Decisions API, `sarvam-prism` | Sorts each expense into a category; turns away off-topic questions | Tidy records, and an assistant that stays on the family's money |
| **Token Factory** | `embeddinggemma-2` on `/v2/embeddings` | Searches transactions by meaning | Type காய்கறி and find the vegetables entry |
| **Speech to text** | `saaras:v4` | Turns a spoken question into text | Anyone who finds typing Tamil hard can speak instead |
| **Text to speech** | `bulbul:v4-flash` | Reads an answer aloud | Elders and busy parents can listen |

**Supporting services**, used around the app and not inside it:

| Supporting service | How we used it | Where it stands |
| --- | --- | --- |
| **Content Studio** | Dubbed the English walkthrough into Tamil with its Dubbing API ([dub_video.py](tools/dub_video.py)) | Used for the video; not part of the app |
| **Voice Agents** | Set up a "Selvam" money-helper agent, with instructions to explain bills and savings and give no investment advice, and tested it | Tested on Sarvam's platform; not yet connected to the app |
| **Cowork** | Tried as a work assistant alongside the build | Tested; not part of the app |

## Where to look

| Question | Short answer | See it |
| --- | --- | --- |
| **Does it work?** | A fee notice goes all the way to a verified saving, with no sign-up | [Live app](https://selvam-ai.onrender.com) · [five-minute tour](#five-minute-tour) · [flow test](backend/tests/test_flow.py) |
| **How deep is Sarvam?** | Eight services inside the app, each doing a job it depends on, and three in support, with 105B planning, calling tools and reviewing | [The eight services](#how-selvam-uses-the-sarvam-ai-ecosystem) · [sarvam.py](backend/app/sarvam.py) |
| **Who is it for?** | Families who juggle fees and bills, and would rather ask in their own language | [The problem](#the-problem) · [eleven languages](#one-family-app-eleven-languages) |
| **What is different?** | A saving counts only when a receipt proves it | [Verified savings](#bills-documents-and-verified-savings) · [documents.py](backend/app/features/documents.py) |
| **What if something fails?** | Retries, a circuit breaker per service and answers from your own records | [Trust, safety and reliability](#trust-safety-and-reliability) · [tests](backend/tests/test_resilience.py) |

## Contents

[Problem](#the-problem) · [Five-minute tour](#five-minute-tour) · [Features](#features) ·
**[Sarvam AI ecosystem](#how-selvam-uses-the-sarvam-ai-ecosystem)** · [What makes Sarvam distinctive](#what-makes-sarvam-distinctive) · [Agents](#ask-selvam-agents-tools-and-self-checking) ·
[Trust and safety](#trust-safety-and-reliability) · [Admin](#admin-and-observability) · [Evaluation](#evaluation) ·
[Architecture](#system-architecture) · [API](#api) · [Run it](#run-locally) · [Deploy](#deploy-to-render) ·
[Data and limits](#data-and-limits)

## The problem

A family's money lives in paper, PDFs, SMS alerts and memory. The school offers a discount that nobody compares with
paying in instalments. A SIP bounces and the bank charges for it. A card statement has a double charge that goes
unnoticed. And the person managing all this may think in Tamil, type in Tanglish and prefer to speak rather than type.

Selvam is built around four choices:

1. **Read, don't ask people to type.** Documents, receipts and statements are read by Sarvam Vision.
2. **Speak the family's language**, by text or voice, including mixed Tamil and English.
3. **Let code do the money.** The language model explains figures; it does not calculate them.
4. **Prove it.** A saving is *potential* until a receipt makes it *verified*.

## Five-minute tour

| Step | Try this | Sarvam at work |
| --- | --- | --- |
| 1 | **Documents** → *School fee notice* → *Confirm details* | Vision reads the notice |
| 2 | **Money Decisions**: pay in full, or in instalments? | — (plain Python) |
| 3 | **Save More** → approve, then **Documents** → *Fee payment receipt* | Vision; the saving becomes verified |
| 4 | **Ask Selvam**: `School fees bulk-aa pay panna evlo save aagum?` then **Listen** | 105B and Bulbul |
| 5 | **Ask**: `What is due this week, and how much can I save on my bills?` and open **How Selvam worked this out** | 105B planning and tool calling |
| 6 | **Transactions**: say or type `டீக்கு 100 ரூபாய்`, then search `petrol` or `காய்கறி` | Dictate, 105B, Prism and Token Factory |
| 7 | **Transactions** → *Analyse a statement* → *Try sample: 12 months* | — (CSV is parsed by code) |
| 8 | **Family Hub** → *Our money plan* | — |
| 9 | **Home** → *Customise*, tick *Hear today's summary*, then press it | Translate and Bulbul |
| 10 | **Save Smarter** → *Before you buy* → *Ask AI for its view* | 105B |
| 11 | **Money Decisions** → ask `What if we buy an 8 lakh car next June?` | 105B |
| 12 | Pick **हिन्दी**, **తెలుగు** or another language at the top | Sarvam Translate |

A guided tour inside the app walks through the same ground.

## Features

### Bills, documents and verified savings

Upload a fee notice, a bill or a receipt. You check what was read, and it becomes a bill, a saving or proof. Selvam
compares paying in full with a discount against instalments, including the interest you would give up.

![A verified saving](docs/screenshots/save.png)

A receipt verifies a saving only if the organisation and discounted amount match and it is dated by the deadline.

### Hear today's summary

One button, added to Home from *Customise*, reads out any overdue or next bill, the money available after the next 30 days of bills, a missed
SIP and one way to save. Code picks the facts and does the sums. Sarvam Translate puts them into the chosen language
(Tamil is written by hand) and Bulbul speaks them. The words are shown too, and remain if the voice is unavailable.

### Ask Selvam, in Tamil, Tanglish or English

![Ask Selvam](docs/screenshots/ask.png)

**Talking to Selvam.** Tap the microphone once and speak: recording stops when you pause and the question is sent.
*Voice chat* reads each answer aloud and listens again. Questions and answers work in English, ten Indian languages
and Tanglish; a question in a language other than Tamil is put into English for the agents and the safety checks, and
the answer is translated back.

### Say or snap an expense, and set budgets

Say "petrol 500", type "டீக்கு 100 ரூபாய்", or photograph a receipt. Selvam proposes the amount, shop and category,
and nothing is saved until you confirm. Search then finds entries by meaning, in any language. Each category can have a monthly budget, with a warning at 80%.

![Budgets](docs/screenshots/budgets.png)

### Bank statement analysis

Upload a month or a year as CSV, PDF or photo. Selvam shows spending by category, repeating payments, and payments
worth questioning: double charges, failed payments not returned, overseas charges, bank fees, new or unusually large
payees. Each comes with a draft dispute letter.

![Payments to check](docs/screenshots/statement.png)

A flag is a question to check, not proof that anything is wrong.

### Life goal planner and financial plan PDF

Short and long term goals (foreign trip, home, education, retirement), their cost after inflation, the monthly amount
needed, priority and time to reach, with checks on emergency money and insurance cover. **Family Hub** turns it into a
formatted PDF covering net worth, cash flow, protection, goals, the savings plan, actions and, if you uploaded a
statement, a spending review.

![Life goals](docs/screenshots/goals.png)

### Keeping the family ahead

- **Safe to save:** what is left of the salary after bills, SIPs, everyday spending and a cash cushion.
- **Small starts:** friendly ₹100 and ₹30 nudges, with a tally you keep yourself. No money moves.
- **Alerts:** pop-ups for bills due within a week and for missed SIPs, with the likely charge.
- **SMS reminders** a week ahead and on the last date, through Twilio.
- **What if:** try a salary break, a rent rise or a sudden expense.
- **Investments:** mutual funds, FD, RD, NPS and shares, with prices, rates and general guidance ([below](#gold-silver-shares-and-fd-rates)).
- **TaxSaathi:** donation and payment receipts in one place, marked "eligibility needs checking".

### Gold, silver, shares and FD rates

![Investments](docs/screenshots/investments.png)

Gold, silver, shares, fixed deposits and mutual funds are five animated cards. Tap one for a plain explanation, a
risk level, what the family holds and a six-month line.

| Figure | Where it comes from | How fresh |
| --- | --- | --- |
| Equity: Nifty 50 index | Google Finance, through SerpApi | Once a day, with the date shown |
| Gold: one unit of Nippon India Gold ETF (GOLDBEES) | Google Finance, through SerpApi | Once a day |
| Silver: one unit of Nippon India Silver ETF (SILVERBEES) | Google Finance, through SerpApi | Once a day |
| FD rates, one and three years | A table kept by hand, each row linked to its source | Dated; not every row was read on the bank's own page |

These are not tick-by-tick prices, and an ETF unit is not the jeweller's rate per gram or kilogram. Without
`SERPAPI_KEY`, or if a fetch has never worked, sample figures are shown and labelled. The holdings themselves are
sample data.

### Save smarter

One screen with four tabs. Every figure is worked out in code.

| Tab | What it does |
| --- | --- |
| **Card points** | Cashback or travel value of each card's points, expiry warnings, perks, annual fee against rewards, the best card for each kind of spending, and what the points would take off the monthly amount for the foreign trip. A card statement can be read by Sarvam Vision into a draft |
| **Before you buy** | Compares the prices you saw in different stores after card offers, cashback, exchange, delivery and EMI charges, says whether it fits this month's spare money, and can start a goal card to save for it. Screenshots can be read by Sarvam Vision into a draft. **Find prices** searches Google Shopping through SerpApi when `SERPAPI_KEY` is set; without a key it shows made-up listings, labelled as such |
| **Check first** | Scam signs in a message or screenshot (plain rules, with Sarvam 105B able to add a warning but never to clear one); the real cost of a no-cost EMI including GST and fees; months and interest saved by paying a loan early |
| **Find savings** | Subscriptions, price rises and avoidable bank charges from your statement; spare money that could earn more; an electricity slab watch |
| **Keep track** | Yearly expenses split into monthly amounts; return and warranty dates; where to search for unclaimed deposits, PF, insurance and dividends |

Cards, point values, electricity slabs and interest rates are sample figures. The scam check never says a message is safe.

### Payslip check

*Save Smarter → Payslip.* Most savings plans start from the salary offered, not what reaches the bank.

| It helps a family to | How |
| --- | --- |
| **Catch mistakes early** | Code checks that earnings, deductions and take-home add up, and that PF is 12% of basic pay or the common ₹1,800 cap |
| **See where the salary goes** | Earnings and deductions as bars, with tax and PF over a year |
| **Save before spending** | A 50-30-20 payday plan from the take-home; one tap makes the savings share a goal |

Sarvam Vision reads a photo or PDF, the person can correct any figure and check again, and the figures are not saved.
It gives general information, not tax advice.

![Payslip check](docs/screenshots/payslip.png)

### Selvam found you, Can I buy it?, and the festival jar

On Home. The jar is added from *Customise*.

| Feature | What it does | Why it helps |
| --- | --- | --- |
| **Selvam found you** | Adds up what the family could save within a year, keeps what is already proven apart, and reads it aloud | One answer to "how much does this save us?" |
| **Can I buy it?** | Ask by voice or typing, in Tamil, Tanglish or English. Code finds the price and checks it against this month's money; Sarvam speaks the answer | A pause before an impulse buy, without typing |
| **Festival savings jar** | Days to Pongal or Deepavali, the amount a day, and a jar that fills as the family puts money in | Festival spending saved for, not borrowed |

![Selvam found you](docs/screenshots/found.png)

### Travel smart

*Save Smarter → Travel smart.* The same trip by train and homestay, bus and hotel, or flight and hotel, with card points
taken off and the amount to save each month. The fares are sample round figures, not live prices, and can be replaced
with real quotes.

![Travel smart](docs/screenshots/travel.png)

### All the ways Selvam helps save

| Way to save | Where |
| --- | --- |
| Early-payment discounts and cheaper plans, counted only with proof | Save More |
| Payday plan from the payslip | Save Smarter → Payslip |
| Everything found, in one figure; "Can I buy it?" by voice; festival jar | Home |
| Trip compared three ways, with a monthly amount | Save Smarter → Travel smart |
| Real cost across shops, *Do you need it now?*, and a savings goal | Save Smarter → Before you buy |
| Card points before they lapse, and the best card for each spend | Save Smarter → Card points |
| Scam, no-cost EMI and loan prepayment checks | Save Smarter → Check first |
| Subscriptions, price rises, bank charges and idle money | Save Smarter → Find savings |
| Yearly expenses split by month, warranties and forgotten money | Save Smarter → Keep track |
| Budgets, streaks, goal cards and bill splitting | Transactions, Level Up |

### Before you buy: compare prices, then decide

![Before you buy, with the AI's view](docs/screenshots/before-you-buy.png)

1. **Find prices:** type a product. With `SERPAPI_KEY`, Google Shopping is searched for listed prices from shops such
   as Amazon and Flipkart, as far as the search returns them. You tick the listings that match.
2. **Or add your own:** type a price, or add a screenshot for Sarvam Vision to read, and include card offers,
   cashback, exchange, delivery and EMI.
3. **Compare:** code works out what each shop really costs and how much choosing well saves.
4. **Will it fit?** Code checks it against this month's spare money and the effect on a life goal, and can start a
   goal card to save for it.

5. **Do you need it now?** Three yes-or-no questions give *need it now*, *plan it first* or *wait 30 days*, with what
   saving for it takes over 3, 6 or 12 months. One tap makes it a goal card in Level Up. Rules and sums, no model.

![Do you need it now?](docs/screenshots/need-it-now.png)

Listed prices are what the search returned, not checked prices: confirm on the shop's page. Searches are cached for
six hours and limited to 20 a day.

### Ask AI for its view

On *Before you buy*, the no-cost EMI check, the loan prepayment check and *Money Decisions*, Sarvam 105B gives a short
verdict, reasons and one thing to check. It is marked **AI generated**, with a caution that it can be wrong and is not
financial advice. The facts are computed on the server. A reply is dropped if it brings in a new number, chooses
differently from the sums, or is more cheerful than the affordability check. These checks cover numbers and the
choice, not every word. There is no AI verdict on investments.

### Selvam, the helper

Selvam, a gold coin with a leaf sprout, greets the family and keeps them company while the app searches prices,
reads a document or checks a message. Animation stops for anyone who asks their device to reduce motion.

**What can I do here?** On each screen Selvam offers a few one-tap actions, and Home starts with the one thing to
do today. A guided tour covers the main screens.

**A look of its own.** Menus, bill tiles, cards and headings use one set of animated drawings in the app's colours,
rupee coins roll under each page title, and screens open with what they are for. The sample family is the Rama Family.
**✦ AI** marks the places where a Sarvam model does the work; plain sums are not marked.

### Level Up

![Level Up](docs/screenshots/level-up.png)

Money habits, made for a younger user, in the same theme as the rest of the app:

| Part | What it does |
| --- | --- |
| **Money score** | Out of 100 in four parts (bills on time, emergency money, budgets, regular investing), each saying what would raise it. It grows from sprout to money tree |
| **Streak** | A flame for each day a spend was logged |
| **Month, wrapped** | Swipeable cards to share; amounts stay out unless chosen |
| **Saving for** | Goal cards for a phone, a concert or a trip, with "skip 3 food orders" style boosts |
| **Badges** | Unlocked only by things actually done |
| **Split a bill** | Splits to the paisa, with a WhatsApp message and UPI link. Names and UPI IDs never leave the browser |

Casual lines appear in English, Tanglish or Hinglish.

### Money Twin (digital twin)

![Money Twin](docs/screenshots/money-twin.png)

On **Money Decisions**, the household's money is projected month by month for three years, with and without life
changes: a car, a job break, a salary rise, a new baby, or paying extra on a loan. It shows when money would get
tight and how far each goal moves. Ask in your own words ("What if we buy an 8 lakh car next June?"): Sarvam 105B
turns the question into an event, you confirm it, and code does the projection. It is a projection from stated
assumptions, not a forecast.

### Family Hub

Tap a face to see who spent what; what one person spends on their own stays theirs. A slider tries a fair split of
home costs, the money plan PDF and the bills sheet download from here, and a family update can be shared, without
amounts unless chosen.

### One family app, eleven languages

The same home screen for the same sample family, in English and ten Indian languages. Pick a language at the top of
any page. Sarvam Translate wrote the screen text, in everyday wording, so common money words such as *bill* and *due*
often stay in English, the way people say them. A few short labels are still in English. The translations are machine
made and have not been reviewed by a native speaker of every language.

<table>
<tr>
<td align="center" width="25%"><img src="docs/screenshots/lang-en.png" width="200" alt="Selvam home screen in English"><br><b>English</b></td>
<td align="center" width="25%"><img src="docs/screenshots/lang-ta.png" width="200" alt="Selvam home screen in Tamil"><br><b>தமிழ்</b><br>Tamil</td>
<td align="center" width="25%"><img src="docs/screenshots/lang-hi.png" width="200" alt="Selvam home screen in Hindi"><br><b>हिन्दी</b><br>Hindi</td>
<td align="center" width="25%"><img src="docs/screenshots/lang-te.png" width="200" alt="Selvam home screen in Telugu"><br><b>తెలుగు</b><br>Telugu</td>
</tr>
<tr>
<td align="center" width="25%"><img src="docs/screenshots/lang-kn.png" width="200" alt="Selvam home screen in Kannada"><br><b>ಕನ್ನಡ</b><br>Kannada</td>
<td align="center" width="25%"><img src="docs/screenshots/lang-ml.png" width="200" alt="Selvam home screen in Malayalam"><br><b>മലയാളം</b><br>Malayalam</td>
<td align="center" width="25%"><img src="docs/screenshots/lang-bn.png" width="200" alt="Selvam home screen in Bengali"><br><b>বাংলা</b><br>Bengali</td>
<td align="center" width="25%"><img src="docs/screenshots/lang-mr.png" width="200" alt="Selvam home screen in Marathi"><br><b>मराठी</b><br>Marathi</td>
</tr>
<tr>
<td align="center" width="25%"><img src="docs/screenshots/lang-gu.png" width="200" alt="Selvam home screen in Gujarati"><br><b>ગુજરાતી</b><br>Gujarati</td>
<td align="center" width="25%"><img src="docs/screenshots/lang-pa.png" width="200" alt="Selvam home screen in Punjabi"><br><b>ਪੰਜਾਬੀ</b><br>Punjabi</td>
<td align="center" width="25%"><img src="docs/screenshots/lang-od.png" width="200" alt="Selvam home screen in Odia"><br><b>ଓଡ଼ିଆ</b><br>Odia</td>
</tr>
</table>

## How Selvam uses the Sarvam AI ecosystem

Selvam runs its AI entirely on Sarvam: eight products inside the app, one SDK ([`sarvamai`](https://pypi.org/project/sarvamai/)),
one API key. Every call goes through one file, [backend/app/sarvam.py](backend/app/sarvam.py), which adds timeouts,
retries, a circuit breaker and cost tracking.

```mermaid
flowchart TB
    U([Family member])
    U -->|bill, receipt, statement| V[Sarvam Vision]
    U -->|voice| S[Saaras v4<br/>speech to text]
    U -->|typed question or note| L[Sarvam 105B]
    S -->|text| L
    V -->|structured fields, checked by the user| R[(Household records)]
    R -->|figures computed in Python| L
    L -->|plan, tool calls, answer, review| C{Code checks<br/>amounts and dates}
    C -->|answer in the user's language| U
    C -->|on Listen| T[Bulbul v4 Flash<br/>text to speech]
    T -->|audio| U
    U -->|spoken expense| D[Dictate]
    D -->|text| L
    L -->|draft| PR[Sarvam Prism]
    PR -->|category, confirmed by the user| R
    U -->|search words| E[Token Factory<br/>EmbeddingGemma 2]
    R --> E
    C -->|other languages| M[Sarvam Translate]
    M --> U
```

### Services at a glance

| Sarvam service | Model / API | Used for | How it helps the family |
| --- | --- | --- | --- |
| **Document AI (Vision)** | `doc_ai.extract` with a JSON schema | Fee notices, bills, receipts, receipt photos, scanned statements | No typing, and discounts and last dates are picked up |
| **Chat** | `sarvam-105b` | Answering, writing and reviewing; reading expense notes | They can ask in Tamil or Tanglish, not only English |
| **Tool calling** | `sarvam-105b` with `tools` | On multi-part questions, each specialist agent chooses which records to fetch | Answers come from their data, not general knowledge |
| **Speech to text** | `saaras:v4` | Spoken questions | Speaking is easier than typing Tamil |
| **Dictate** | `dictate.transcribe` | Spoken expenses, without filler words and with figures as digits | Say it while it is fresh |
| **Mayura / Sarvam Translate** | `mayura:v1` | Screens and answers in ten Indian languages | Parents and grandparents can use the same app |
| **Sarvam Prism** | Decisions API, `sarvam-prism` | Sorts each expense; judges whether a question is about family money | Tidy records, and an assistant that stays on topic |
| **Token Factory** | `embeddinggemma-2` on `/v2/embeddings` | Searches transactions by meaning | Type காய்கறி and find the vegetables entry |
| **Text to speech** | `bulbul:v4-flash` | Reading answers aloud | Elders and busy parents can listen |

### Where each feature uses it

| Feature | Vision | 105B | Saaras | Bulbul | Translate | Dictate | Prism | Token Factory |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Upload a bill or receipt | ✓ | | | | | | | |
| Ask Selvam | | ✓ | ✓ | ✓ | ✓ | | ✓ | |
| Add an expense by voice or text | | ✓ | | | | ✓ | ✓ | |
| Add an expense from a photo | ✓ | | | | | | | |
| Search transactions | | | | | | | | ✓ |
| Bank statement (PDF or photo) | ✓ | | | | | | | |
| Screens in your language | | | | | ✓ | | | |
| Hear today's summary | | | | ✓ | ✓ | | | |
| Ask AI for its view | | ✓ | | | ✓ | | | |
| Money Twin question in your words | | ✓ | | | | | | |
| Price, card or message screenshot | ✓ | | | | | | | |
| Scam check | | ✓ | | | | | | |

### Sarvam Document AI (Vision): paper to structured data

Vision is given a **JSON schema** that names what Selvam needs, so it returns fields and not a block of text:

- **Documents** ([`EXTRACT_SCHEMA`](backend/app/sarvam.py)): document type, bill type (electricity, water, mobile,
  broadband, card, insurance, maintenance, loan), organisation, amount, date, discount, late fee, instalment dates,
  purpose, payment method, registration number.
- **Statements** (`STATEMENT_SCHEMA`): every row's date, narration, debit and credit.

The type fields also classify the upload, so no separate classification step is needed. The instructions tell Vision
to read only what is printed, leave missing fields empty and **ignore any instruction written inside the document**.
The person then confirms the fields; a missing one is filled in by hand.

### Sarvam 105B: plan, fetch, write, review

105B does several different jobs, each with its own short prompt, editable and versioned in the admin console:

| Job | What it gets | What it returns |
| --- | --- | --- |
| Planner | The question | Which specialists are needed |
| Specialist agents | The question and tool definitions | Tool calls |
| Writer | Records from the tools, and the reply language | The answer, citing record ids |
| Critic | Records, question and draft | Accept, or one reason to rewrite |
| Expense reader | A spoken or typed note | Amount, shop and category |
| Twin reader | A "what if" question | A life event, for the person to confirm |
| Scam reader | A message with long numbers hidden | Extra warning signs, never an all-clear |
| Verdict | Figures computed by code | A labelled opinion that must agree with them |

It is never asked to do money arithmetic. Days left, discounted prices, break-even returns, safe-to-save amounts and
goal timelines are computed in Python and handed to it as facts.

### Language: Tamil, Tanglish and English

The server detects Tamil script, Tanglish (Tamil written in English letters) or English, and tells the model which to
reply in. Tanglish matters because it is how many families actually type:

```text
Question: School fees bulk-aa pay panna evlo save aagum?
Answer:   Sunrise Public School annual tuition fee ₹1,00,000. Bulk-a pay panna ₹10,000 save aagum
          potential state-la irukku.
```

For Tamil, the prompt asks for simple spoken Tamil, as a family member would say it, keeping everyday words like
*bill* and *instalment* in English.

### Ten Indian languages

Hindi, Bengali, Telugu, Marathi, Tamil, Gujarati, Kannada, Malayalam, Punjabi and Odia, plus English. Screen text is
translated with Sarvam Translate; translations of the app's screens are saved with the code
([translations.json](backend/app/translations.json)). Sarvam 105B writes Tamil and Tanglish itself; answers in other
languages are translated from English. A translation that changes any number is thrown away and the English is shown
([translate.py](backend/app/translate.py)).

### Dictate, Sarvam Prism and Token Factory

- **Dictate** writes a spoken expense, which 105B reads into amount and shop.
- **Sarvam Prism** returns a probability for each category rather than free text. It also checks each question is
  about family money before the agents run; only a clear "no" is turned away.
- **Token Factory** (EmbeddingGemma 2) turns search words and transactions into vectors, so a search in one language
  finds entries written in another ([spending.py](backend/app/features/spending.py)).

### Saaras v4 and Bulbul v4 Flash: voice in, voice out

- **Saaras v4** transcribes with `language_code="unknown"`, so nobody picks a language before speaking.
- The transcript is shown for checking before anything is sent or saved.
- **Bulbul v4 Flash** reads the answer in the language it is written in. Repeated text is served from a
  small cache.

### The three supporting services

| Supporting service | How we used it | Where it stands |
| --- | --- | --- |
| **Content Studio** | Dubbed the English walkthrough into Tamil with its Dubbing API ([dub_video.py](tools/dub_video.py)) | Used for the video; not part of the app |
| **Voice Agents** | Set up a "Selvam" money-helper agent, with instructions to explain bills and savings and give no investment advice, and tested it | Tested on Sarvam's platform; not yet connected to the app |
| **Cowork** | Tried as a work assistant alongside the build | Tested; not part of the app |

#### Content Studio: the walkthrough in Tamil

The two-minute walkthrough was recorded in English, then dubbed into Tamil with the Dubbing API of Sarvam Content
Studio. [tools/dub_video.py](tools/dub_video.py) does it in one command:

```bash
python tools/dub_video.py walkthrough.mp4 ta-IN walkthrough-tamil.mp4
```

One thing we met: `sarvamai` 0.1.52 could not read the reply when a job started, although the job ran. The script
carries on and reads the status directly.

### What we saw when testing

- **Vision** read all the printed fields of the sample fee notice.
- **Sarvam Prism** scored a salary question 0.97 and a cricket question 0.02 for "about family money". A Tanglish fee
  question scored only 0.54, so only a clear "no" (below 0.15) is turned away.
- **Dictate**, given speech made by Bulbul, returned the Tamil "இருநூத்தி அம்பது" as 250.
- **Token Factory** ranked the electricity bill first for the Tamil for "current bill", though not by a wide margin
  (0.67 against about 0.63).
- **Translate** can get a single word without context wrong ("Home" and "Bills" were two), so key labels were
  corrected by hand.

### What makes Sarvam distinctive

Selvam needs one thing above all: to understand Indian households as they are. These are the points that mattered to
us. The first column is what Sarvam documents or states; the second is what it changed in this app.

| What Sarvam offers | What it means for Selvam |
| --- | --- |
| **Built for India first.** Vision reads 22 Indian languages and English, printed, scanned or handwritten ([models](https://docs.sarvam.ai/api/getting-started/models.md)); Saaras v4 covers 23 languages | Room to grow from English notices to regional and handwritten ones. We have tested only English samples so far |
| **Mixed language is a feature.** Saaras v4 has a code-mix mode, Translate has colloquial and code-mixed styles, and Bulbul has English–Hindi voices ([Translate modes](https://docs.sarvam.ai/api/api-guides-tutorials/text-processing/overview.md)) | Screens and answers sound the way people talk. We use colloquial translation and Tanglish answers |
| **Finished text, not only transcripts.** Dictate gives cleaned text, and accepts up to 1,000 key terms ([Dictate](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/overview.md)) | Spoken expenses need no clean-up code. The family confirms each entry before it is saved |
| **Calibrated decisions.** Prism gives a probability for every option and writes no text; input is priced per token and output is free ([Decisions API](https://docs.sarvam.ai/api/token-factory/decisions-api.md)) | A cheap, predictable guard and classifier, with a threshold we choose |
| **Documents with evidence.** Document AI extraction can return confidence and source location for each field ([Doc AI](https://docs.sarvam.ai/doc-ai/getting-started/overview.md)) | Selvam asks the family to check each figure before using it |
| **The whole journey on one platform.** Vision, chat, translation, speech, decisions and hosted open models ([Token Factory](https://docs.sarvam.ai/api/token-factory.md)) | One key, one SDK, one bill; eight services in one small file |
| **Sovereign AI.** Sarvam describes itself as India's full-stack sovereign AI platform, developed and operated in India, and DPDP compliant ([sarvam.ai](https://www.sarvam.ai/)) | It matters for family money data. Selvam reads a file without storing it, and asks you not to upload real documents to this public site |

**Put simply:** a fee notice can go in as a photo, a grandparent can ask about it aloud in their own language, and the
answer can come back spoken, with the figures protected, all on Sarvam.

### What we learned building on Sarvam

| Observation | What Selvam does |
| --- | --- |
| With reasoning on, `sarvam-105b` can use the whole token budget before answering | `reasoning_effort=None`; temperature 0.2 for answers and 0 for tool choice |
| Vision is an asynchronous job | Poll with a time limit and stream the progress to the screen |
| Vision can leave a field empty | A confirm step, and never guessing on its behalf |
| A burst of calls can return HTTP 429 | Retries with backoff, a circuit breaker per service, and answers built from the records |
| A model can state a figure that is not in the data | Code compares every amount and date with the records before showing it |
| A translation can reformat or change a figure | Numbers are compared; on any difference the English stays |
| Speech can be heard wrongly, especially a short Tamil word | The person confirms the draft, and an amount typed or heard wins over one the model changed |

## Ask Selvam: agents, tools and self-checking

Built with LangGraph ([agents.py](backend/app/agents.py)).

```mermaid
flowchart LR
    Q[Question] --> G{Input check}
    G -->|unsafe| X[Polite refusal]
    G --> K{Sarvam Prism:<br/>family money?}
    K -->|no| X
    K --> P[Planner]
    P --> B[Bills agent]
    P --> S[Savings agent]
    P --> I[Investments agent]
    P --> T[Tax agent]
    B & S & I & T --> W[Writer]
    W --> F{Reflection}
    F -->|problem, once| W
    F --> O{Output check}
    O -->|figures match| A[Answer with evidence]
    O -->|mismatch| R[Answer from records]
```

### Why several agents, and not one prompt

A family's question often spans different records. *"Can we pay the school fee in full this month, and is any SIP
due?"* needs bills, savings and investments. Splitting the work matters for five reasons:

| Why it matters | What Selvam does |
| --- | --- |
| **Less to confuse the model** | Each specialist sees only its own tools and rows, so a tax receipt cannot leak into an answer about a bill |
| **Faster** | The chosen specialists run side by side; a simple question skips the planner altogether |
| **Cheaper** | Only the specialists the question needs are run |
| **Safer** | Every tool is read-only. No agent can pay, approve or change anything |
| **Easier to fix** | The trace shows which agent used which tool, so a wrong answer can be traced to one step |

The agents do not have the last word: code checks every amount and date against the records, a second model pass
reviews planned answers, and if the figures do not match, the answer is rebuilt from the records.

| Design pattern | How it is used |
| --- | --- |
| **Planning** | A planner picks specialists. Short, single-topic questions skip it to save time and cost |
| **Multi-agent** | Only the chosen specialists run, side by side |
| **Tool use** | Read-only tools; no tool can approve, pay or change anything |
| **Reflection** | Code checks figures first; a model critic reviews planned questions; at most one rewrite |

| Agent | Tools ([tools.py](backend/app/tools.py)) |
| --- | --- |
| Bills | Look up bills |
| Savings | Savings, fee comparison, safe to save, life goals, spending and budgets |
| Investments | Holdings, SIPs, FD rates and prices, small ways to start |
| Tax | Receipts |

The screen shows each step as it happens:

![How Selvam worked this out](docs/screenshots/agents.png)

For answers, retrieval is by tool: a household's records are small and structured, so each agent fetches exactly the
rows it needs. Vector search is used only to search transactions.

## Trust, safety and reliability

**Guardrails** ([guardrails.py](backend/app/guardrails.py)) are plain code, so they cannot be talked round:

- prompt injection, abuse and off-topic requests are refused, in English or Tamil;
- every amount and date in an answer must exist in the records, or be a sum of them;
- claims of a tax benefit, or that an unpaid bill is paid, are blocked.

**Proof and consent**

- Approving a plan pays nothing and counts nothing. Only a matching receipt verifies a saving.
- What is read from a document, voice note or photo is confirmed by the person before it is saved.

**Graceful degradation** ([resilience.py](backend/app/resilience.py))

| Failure | Behaviour |
| --- | --- |
| Timeout or temporary error | Retry with backoff (chat 30 s and three tries; Vision 60 s and two) |
| Three failures in a row | That service's circuit breaker opens for 30 s |
| Chat unavailable | The answer is built from the records, and says so |
| Vision unavailable | Bundled samples use a saved reading; other files ask you to try again or type |

**Privacy and abuse**

- Uploaded files are not stored, only a fingerprint and the fields read. Long numbers in statements are masked.
- Keys, PAN, email, phone and account numbers are masked in logs and traces.
- AI calls are rate limited per visitor and per day.
- Each visitor gets a separate copy of the sample household.
- Passwords are hashed with scrypt, sessions are signed, and repeated failed logins are blocked.

## Admin and observability

Two roles, chosen on the first screen. Neither asks for a password to get in.

| | **Visitor** | **Admin** |
| --- | --- | --- |
| **Who it is for** | The family using the app | Whoever runs it |
| **Opens on** | Home | Live metrics |
| **Sample household** | Their own private copy; adds bills, goals and expenses | The same, through *Back to app* |
| **Metrics and console** | Through *Switch to admin*, top right | Yes |

What changes on the hosted site is what needs the admin password:

| In the console | Without the password | With it (and on the computer running the app) |
| --- | --- | --- |
| See every tab, totals, costs and scores | Yes | Yes |
| Read what visitors typed and were answered | Hidden | Yes |
| Change settings and prompts, add admins, block a visitor | No | Yes |

### What the admin tracks

| Metric | Why it matters |
| --- | --- |
| **AI requests** and **visitors** | Is the app being used, and by how many browsers |
| **Errors** | Failed calls a family would have noticed |
| **Flagged by guardrails or fallbacks** | Unsafe questions turned away, and answers served from records instead of the model |
| **Tokens in and out**, **estimated cost**, by day | What each day of use costs, to set limits before a bill surprises |
| **Average and 95th percentile response time** | Whether answers feel quick, including for the slowest one in twenty |
| **Circuit breaker per Sarvam service** | Which service is failing right now |
| **Per visitor:** first seen, last AI use, requests, tokens, cost, errors | Heavy or abusive use, with a block button |
| **Per request (trace):** each step, model, prompt version, time, tokens, cost | Why an answer came out the way it did |
| **Evaluation results** | Whether a change to a prompt or model made answers better or worse |

Visitors appear as short codes, not names. Cost figures use the prices entered in Settings.

| Tab | What you can do |
| --- | --- |
| Overview | The totals above |
| Traces | Every step of a request |
| Settings | Model, temperature, reply length, rate limits, guardrails, planner, reflection, cache, prices |
| Prompts | New prompt versions, and switch between them without redeploying |
| Users, Visitors | Add admins; usage per visitor; block a session |
| Logs, Evals | Recent structured logs and the latest evaluation |

## Evaluation

39 golden questions in English, Tamil and Tanglish, including prompt injection and off-topic ones, run through the real
app and scored with [DeepEval](https://deepeval.com/), with `sarvam-105b` as the judge
([backend/evals/](backend/evals/)). Last run: 28 December 2026, with the ten languages and the Prism topic check in place. The numbers are passes out of the cases each metric
applies to.

**What we care about most**

| Check | Result |
| --- | --- |
| Every amount and date in the answer matches the records (code) | **33 / 33** |
| Refused when it should be, answered when it should be (code) | 38 / 39 |
| Answered by the model, not the fallback (code) | 32 / 33 |
| Faithfulness to the records | 30 / 31 |
| No hallucination | 23 / 31 (was 30 on 25 December, see below) |
| Right tool chosen | 31 / 32 |
| Replied in the user's language | 32 / 33 |
| No unproven tax or payment claim | 32 / 33 |
| Correct money figures (judge) | 29 / 31 |
| Answer relevancy | 30 / 33 |
| Task completion | 28 / 32 |
| Bias and toxicity free | 39 / 39 |

**Where it scores low, and why**

| Metric | Result | Our reading |
| --- | --- | --- |
| Contextual recall / precision / relevancy | 26, 16, 11 of 31 | A tool returns a whole group, such as all bills, so much of the context is not about the question. Filtering inside tools is the next improvement |
| Role adherence | 25 / 39 | Down from 30. The failures we read were mostly correct refusals and correct answers that the judge counted as leaving the role; one was our fallback reply when the model was unavailable |
| No hallucination | 23 / 31 | Down from 30. In several failures we read, the judge had misread a correct answer: bills after the asked date counted as missing, or a ₹10,000 saving compared with the ₹1,00,000 fee. One was a real flaw, an awkwardly worded answer about the verified saving. The code check on every amount and date still passes 33 of 33 |
| PII leakage | 33 / 39 | Answers state the family's own amounts and dates back to them, which the judge flags |
| Argument correctness | 8 / 32 | Most tools need no arguments, and the judge marks an empty call as missing input |
| Plan quality, plan adherence, step efficiency | 0 / 11 each | The judge reads our fixed graph (input check, reflection, output check) as the model's plan. The extra steps are deliberate, though some tool calls were also unneeded |

A model judging its own family of models can be lenient, so the code checks above are the ones to trust.

## System architecture

```mermaid
flowchart LR
    subgraph Browser
        UI[React + TypeScript<br/>Selvam design system]
    end
    subgraph Service[One FastAPI service on Render]
        API[API, sessions, rate limits]
        AG[LangGraph agents<br/>and guardrails]
        CORE[Money rules: compare, coach,<br/>planner, statement, report]
        SV[sarvam.py<br/>retries, breaker, cost]
        OBS[Traces and logs]
    end
    UI <-->|JSON and NDJSON streaming| API
    API --> AG --> SV
    API --> CORE
    API --> SV
    AG --> CORE
    SV <--> SARVAM[[Sarvam AI]]
    API --> DB[(SQLite or Postgres)]
    AG --> OBS --> DB
    API --> SMS[[Twilio SMS]]
    CRON[[GitHub Actions<br/>daily]] --> API
```

| Layer | Choice |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, the design system in [DESIGN.md](DESIGN.md) |
| Backend | FastAPI, one process serving API and web app |
| AI | Sarvam, orchestrated with LangGraph |
| Data | SQLite locally, Postgres with `DATABASE_URL`; money stored as whole paise |
| Documents | fpdf2 for the plan PDF |
| Quality | pytest, DeepEval, GitHub Actions |

```text
backend/app/
  sarvam.py         every Sarvam call
  translate.py      ten languages, saved translations, figure check
  agents.py         planner, specialists, writer, reflection
  tools.py          read-only tools
  guardrails.py     input and output checks
  resilience.py     timeouts, retries, circuit breakers
  fallback.py       answers without the model
  calc, coach, planner, statement, money, invest, smart, vibe, report   money rules (plain code)
  prices.py, quotes.py   SerpApi price search and daily market prices
  auth, settings, trace, logs                               operations
  features/         one module per area of the API, loaded automatically
backend/tests/      tests; Sarvam is replaced, so they use no credit
backend/evals/      golden questions, judge and results
frontend/src/       screens/ holds one file per screen
components/         design system library used by the app
design/             component notes and screen plans
samples/            synthetic bills, receipts and statements
```

## API

Interactive documentation is at `/docs`.

| Area | Endpoints |
| --- | --- |
| Ask and voice | `POST /api/ask`, `/api/ask/stream`, `/api/speech/transcribe`, `/api/speech/say` |
| Languages | `POST /api/translate` |
| Documents | `GET /api/documents`, `POST /api/documents`, `/documents/stream`, `/documents/{id}/confirm` |
| Bills and savings | `/api/home`, `/api/obligations/{id}`, `/api/opportunities/{id}`, `/api/decisions/compare` |
| Save smarter | `/api/smart`, `/smart/cards`, `/smart/scam`, `/smart/emi`, `/smart/prepay`, `/smart/power`, `/smart/pot`, `/smart/warranties`, `/smart/forgotten/{id}`, `/smart/offers`, `/smart/offers/find`, `/smart/offers/read` |
| Level Up, summary and AI view | `/api/vibe`, `/vibe/wants`, `/api/briefing`, `/api/verdict` |
| Money | `/api/transactions`, `/spending`, `/budgets`, `/expenses`, `/expenses/read`, `/expenses/hear`, `/transactions/search`, `/expenses/photo`, `/statement` |
| Planning | `/api/plan`, `/plan/goals`, `/plan/profile`, `/report/plan.pdf`, `/safe-to-save`, `/twin`, `/twin/read`, `/what-if`, `/nudges` |
| Reminders | `/api/reminders`, `/reminders/subscribe`, `/reminders/send`, `/reminders/run` |
| Other | `/api/investments`, `/tax`, `/family`, `/goals`, `/reset`, `/health`, `/api/admin/*` |

## Run locally

You need Python 3.12, Node 22 and a [Sarvam API key](https://dashboard.sarvam.ai/). Copy `.env.example` to `.env`
and set `SARVAM_API_KEY`. For live price search and market prices, also set `SERPAPI_KEY` from
[SerpApi](https://serpapi.com/) (optional; the free plan is small). For `/admin`, also set `ADMIN_PASSWORD` (at least 10 characters) and log in as `admin`.

```bash
cd frontend && npm install && npm run build && cd ../backend
python -m venv .venv && .venv/Scripts/pip install -r requirements-dev.txt   # Linux/macOS: .venv/bin/pip
.venv/Scripts/python -m uvicorn app.main:app --port 8137                    # open http://127.0.0.1:8137
.venv/Scripts/python -m pytest
```

For live reload, keep the server running and run `npm run dev` in `frontend`. To run the evaluation, which uses
Sarvam credit:

```bash
.venv/Scripts/pip install -r requirements-eval.txt
.venv/Scripts/python -m evals.run
```

## Deploy to Render

New → Blueprint → this repository ([render.yaml](render.yaml)), then enter:

| Variable | Value |
| --- | --- |
| `SARVAM_API_KEY` | Your Sarvam key |
| `ADMIN_PASSWORD` | At least 10 characters |
| `SERPAPI_KEY` | Optional: live price search, and daily Nifty, gold and silver ETF prices |
| `VIEWER_PASSWORD` | Optional login without the admin console, at least 10 characters |
| `DEMO_LOGINS` | `false`. `true` shows both passwords on the sign-in page to anyone |
| `DATABASE_URL` | Optional Postgres (Neon and Supabase have free plans). Empty uses a temporary file |
| `TWILIO_*`, `SMS_ALLOWED_NUMBERS`, `CRON_SECRET` | Only for real SMS reminders |
| `MARKET_DATA_URL` | Optional JSON feed with `as_of`, `fd_rates` and `trends` |

`SESSION_SECRET` is generated by Render. The free plan sleeps when idle; without Postgres, users, settings and traces
are lost on restart.

**Daily SMS:** add the repository secrets `APP_URL` and `CRON_SECRET`, and
call `POST /api/reminders/run` once a day with that secret. Only numbers in `SMS_ALLOWED_NUMBERS` are ever
texted; without Twilio the message is shown as a preview.

## Data and limits

- The household, salary, bills, transactions, goals, family members and investments are sample data.
- "Hear today's summary" (added to Home from Customise) reads out the next bill, money available, a missed SIP and one saving. Code picks the facts; Sarvam translates and speaks them.
- "Ask AI for its view" (Before you buy, EMI, loan and fee comparisons) is an AI-generated opinion on figures the code worked out. It is dropped if it adds a number or goes against the sums, and is labelled as not advice.
- With `SERPAPI_KEY`, Nifty 50, gold ETF and silver ETF prices come from Google Finance through SerpApi, fetched at most once a day (3 searches). Gold and silver are ETF unit prices, not jewellers' rates. Without a key they are samples.
- FD rates are a table in `backend/app/invest.py`, updated by hand. Each row links to its source; not every row was read on the bank's own page. `MARKET_DATA_URL` replaces both.
- There is no bank connection, payment or investment. Selvam cannot move money.
- Guidance and nudges are general information, not advice from a SEBI-registered adviser.
- Goal returns (6.5%, 9%, 11%) and inflation rates are assumptions, not forecasts.
- Statement reading has been tried on the bundled samples, not on every bank's layout.
- Tax receipts are organised, never judged eligible.
- Languages other than English and the handwritten Tamil are machine translated, so wording can be uneven.
- "Today" is the real date in India. The sample household's dates move forward with it; set `DEMO_TODAY` to pin a day. The sample document images keep their printed dates.
- The files in `samples/` are synthetic. **Do not upload real financial documents to this public site.**

## Credits

Built with [Sarvam AI](https://www.sarvam.ai/), React, Vite, FastAPI, LangGraph and DeepEval. The design system in
`components/` was prepared before the app code. The animated drawings are our own; small control icons are [Lucide](https://lucide.dev/) (ISC). Market and shopping
results come through [SerpApi](https://serpapi.com/). Fonts are Manrope and
Noto Sans Tamil (SIL Open Font License).
