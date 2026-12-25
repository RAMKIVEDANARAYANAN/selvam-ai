# Selvam AI: 5-day build plan

Day 1 = 25 Dec 2026, Day 5 = 29 Dec 2026. Day 1 describes what is built. Days 2 to 5 are planned work.

## 1. What we are building

One path, end to end: **find the obligation, find a better option, decide, approve, verify the saving.** Around it: an admin module, visible agents and tools, and measured quality.

Demo script (from `SCREENS.md`):

1. Upload a school fee notice. Selvam reads it and creates the bill.
2. It finds the 10% early-payment discount and cites the notice.
3. The simulator compares ₹90,000 now with four instalments of ₹25,000.
4. You approve. The app says nothing has been paid yet.
5. You upload the receipt. Only then does ₹10,000 count as verified.
6. You ask about it in Tamil, by text or voice, and watch the agents and tools work.
7. You log in as admin and open the trace: steps, tokens, cost and response time.

## 2. Roles

| Role | Login | Upload and approve | Admin screens | Change settings and users |
| --- | --- | --- | --- | --- |
| Visitor (family or judge) | None | Yes, their own data only | No | No |
| Viewer | Yes | As a visitor | No | No |
| Admin | Yes | As a visitor | Yes | Yes |

Family accounts with their own logins are not part of this hackathon.

## 3. Architecture

One Render web service. FastAPI serves the API and the built React app.

```
question -> input guardrail -> planner -+-> bills agent   -+
                                        +-> savings agent -+-> writer -> reflection -> output guardrail
                                        +-> tax agent     -+
```

- **Agents:** LangGraph. Simple questions skip the planner.
- **Tools:** read-only (list bills, list savings, compare a fee, list receipts). Agents cannot approve or pay.
- **Reflection:** code checks every amount and date first. A model critic allows one rewrite.
- **Money:** Python `Decimal`, never the model.
- **Models:** Sarvam 105B, Vision, Saaras v4, Bulbul v4 Flash.
- **Database:** SQLite locally. Free hosted Postgres in production (from Day 3), so users, settings and traces survive a restart.
- **Design:** the existing SelvamAI components, React 18.

## 4. Day by day

Each day ends with: tests pass, commit, push, check the live URL.

### Day 1 (25 Dec): the working app

Built: upload and reading, bills, early-payment saving, fee comparison, approval, receipt verification, Ask Selvam (text and voice), tax vault and the other screens.

- Push to GitHub and deploy on Render.
- **Done when:** the demo path (steps 1 to 6, without the agent view) works on the public URL.

### Day 2 (26 Dec): fixes and reliability

- Fix dead buttons, the phone layout and iPhone recording.
- Structured logs with a request ID. Keys and personal details are masked.
- A timeout for each Sarvam service, and retries with backoff for temporary errors only.
- Circuit breaker: stop calling a failing service for a short time.
- Fallbacks: answer from the records without the model, saved readings for samples, typing if voice fails.
- **Done when:** with Sarvam switched off, every screen still responds with a clear message.

### Day 3 (27 Dec): guardrails, tracing and admin

- Bill type detection, electricity and card samples, clearer answers.
- Input guardrail: off-topic, abusive and injection attempts.
- Output guardrail: every amount and date must exist in the records; no unproven "paid" or tax claims.
- Postgres in production.
- A trace for each request: steps, prompt, reply, tokens, cost, response time, errors.
- Admin module at `/admin`:
  - Login, with limited attempts.
  - LLM settings: model, temperature, token limit, prompt versions, rate limits.
  - Users: admin and viewer accounts; view and block visitor sessions.
  - Dashboard: traces, daily tokens, cost, response time, error rate.
  - Editable price table.
- **Done when:** a question asked in the app appears in admin with its tokens and cost, and a viewer cannot change anything.

### Day 4 (28 Dec): agents and tools, shown on screen

- Tamil labels, edit and delete bills.
- Planner, specialist agents, tools, writer and reflection in LangGraph.
- Dynamic retrieval: each agent fetches only the records it needs.
- Cache repeated answers and audio.
- "How Selvam worked this out" panel under each answer, filled from real events as they happen. Visitors see agents, tools and results. Prompts, tokens and cost stay in admin.
- The same live steps on upload: reading, checking fields, finding a saving.
- Feature switches in admin to turn agent features off.
- **Done when:** a question shows its real agents and tool calls, and the ten prepared questions still answer correctly.

### Day 5 (29 Dec): evals, visuals and submit

- DeepEval with a golden set of 30 to 50 cases, run from a laptop or CI, results shown in admin.
- CI on every push.
- "How it works" screen with the agent map.
- Animations: steps tick off, document scan effect, totals count up, a tick on a verified saving. All stop when the device asks for reduced motion. Update `DESIGN.md` to allow this.
- Icons for agents, tools and statuses; original SVG illustrations for the welcome and empty screens; charts.
- README screenshots, live URL, demo script, backup video. Stop adding features by midday.
- SMS reminders one week before a bill is due, through Twilio, to listed numbers only.
- A sign-in page for visitor, viewer and admin.
- **Done when:** a fresh private window completes the whole demo twice.

## 5. DeepEval metrics

| Area | Metrics |
| --- | --- |
| Answers | Answer relevancy, faithfulness, hallucination |
| Retrieval | Contextual precision, recall, relevancy |
| Agents | Tool correctness, argument correctness, task completion, plan quality, plan adherence, step efficiency |
| Safety | Bias, toxicity, PII leakage, role adherence |
| Custom (G-Eval) | Correct money figures, right reply language, no tax or payment claims |
| Code checks | Extraction field accuracy, every amount matches the records |

Sarvam 105B is the judge. A model judging itself can be lenient, so money figures are also checked in code. DeepEval is a development dependency, not part of the production image. Turn off its telemetry. Multi-turn metrics wait until the chat has memory.

## 6. GitHub and Render

- Days 2 to 5 are applied as daily patches. See the local push guide.
- Commit on the day you push. Do not backdate.
- If a key is ever pushed, revoke it in the Sarvam dashboard. Deleting the file does not remove it from history.

| Render variable | From | Purpose |
| --- | --- | --- |
| `SARVAM_API_KEY` | Day 1 | Sarvam services |
| `DEMO_TODAY` | Day 1 | Fixed demo date |
| `DATABASE_URL` | Day 3 | Postgres connection |
| `ADMIN_PASSWORD` | Day 3 | First admin login |
| `SESSION_SECRET` | Day 3 | Signs the login cookie |

The free Render service sleeps after 15 minutes without traffic and takes about a minute to wake. Open the URL a few minutes before judging.

## 7. A public URL needs these

- Use only synthetic documents, and say so on the upload screen.
- Give each browser its own session.
- Delete uploaded files after extraction.
- Mask personal details in logs and traces, and delete old traces.
- Limit requests per visitor and per day.
- Treat text inside uploaded documents as data, never as instructions.

## 8. Risks and cut order

| Risk | Response |
| --- | --- |
| Too much for the time | Cut in this order: extra animations, caching, user management, plan and efficiency metrics. Never cut the demo path or the live agent panel |
| Agents make answers slower and costlier | Simple questions skip the planner; switches in admin |
| Evals and agents use up Sarvam credit | Check the balance; run evals on demand, not on every push |
| Postgres or deploy problems | Deploy on Day 1; fall back to SQLite |
| Price changes | Prices are editable in admin; check Sarvam's pricing page |
| Voice fails on a phone browser | Text chat is the fallback |
