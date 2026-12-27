Selvam AI helps Indian families see what they owe, find what they could save, decide, act and prove the result. Every screen serves one path: **find the obligation, find a better option, decide, approve, verify the saving.** The interface stays calm so the money is easy to read.

## The rule that outranks the rest

A saving is real only when a document proves it. Show its state every time, with `SavingsState`:

| State | Mark | Meaning | Figure |
| --- | --- | --- | --- |
| Potential | dashed ring | Selvam found it | "Est." in front, `gold-ink` or `gold-tint` |
| Approved | open ring | The person said yes; nothing has happened yet | "Est." in front |
| In progress | half-filled ring | The action is under way | "Est." in front |
| Verified | solid `green` disc with a check | A bill, receipt or statement shows it | Plain figure, source named |

- Never add figures from different states together, and never add one-time savings to monthly ones.
- Never say a payment, cancellation or tax filing is done without its proof. "Marked paid, needs proof" is the honest middle state.
- Keep money available, savings found and savings verified as three separate figures.
- Spending less is not the same as money deposited. Goals count deposits only.

## Voice

- Speak as a capable relative who is good with money: short sentences, plain words, no jokes about debt.
- Address the person as "you". Selvam refers to itself by name: "Selvam prepares the payment. You make it in your bank app."
- Lead with the answer, then the figures, then the source. Name the source exactly: "Fee notice, page 2".
- Use sentence case everywhere. Name buttons by their result: "Approve plan", "Prepare payment", "View analysis".
- Do not use emoji, exclamation marks, countdown pressure or congratulations.
- When something is unknown, say so: "Not stated on bill", "Not projected", "Can’t say".
- Describe trade-offs and do not tell people where to invest. Never suggest gold or equity for money needed within months.

## Color

- Put pages on `ivory` and content on `card`. Text is `ink`; supporting text is `ink-secondary`.
- `emerald` is the brand anchor. Use it for the Sidebar and for one block per screen.
- `green` means a primary action or a verified good outcome. Do not use it to decorate, or for estimates.
- `gold` and `gold-tint` mean an opportunity. Text in that family is `gold-ink`.
- `error-ink` on `error-tint` means overdue, missed or failed, and nothing else. Ordinary spending is `ink`. A price rise is `warning-ink`.
- Use the `-ink` colors for text and thin marks. `gold`, `warning`, `error` and `ink-muted` are too light for small text on `card`.
- Pair every status color with a word and an icon.

## Type and figures

- Set English in Manrope and Tamil in Noto Sans Tamil. `--font-sans` covers mixed text; use `--font-tamil` where Tamil leads.
- Set money with the `money-` styles and `font-variant-numeric: tabular-nums`, so columns line up.
- Group rupees the Indian way: ₹1,25,000. Never shorten to L or Cr beside an amount to be paid.
- Write dates as 15 Jan 2027, and give days left beside a due date.
- Use one `title` per screen. Nothing goes below 13px except calendar entries and Tamil mobile navigation labels, at 12px.

## Space, shape and depth

- Separate cards by `space-4` and sections by `space-6`. Pad cards by `space-5`.
- Use `radius-lg` for cards, `radius-md` for buttons and `radius-sm` for inputs. `radius-full` is for badges, avatars and the floating Ask Selvam button.
- Cards have a `border` edge and the faint `shadow-card`. Only dialogs and the floating button use `shadow-overlay`. Do not use gradients.
- Do not nest a card inside a card; use an `ivory` inset or a divider.
- Keep the main column within `content-max`. Do not fill empty space with extra charts.

## States and motion

- Primary buttons darken to `green-deep` on hover; secondary and quiet ones fill with `green-tint`.
- Focus is a 2px solid ring in `focus`, 2px clear of the control. On `emerald` it is `gold`.
- Every control is at least 44px high (`control`).
- Color changes take 150ms.
- Motion shows progress or a change: cards rise in, agent steps appear and tick off, a scan line moves while a document is read, totals count up and a tick draws when a saving is verified.
- Continuous motion is only for something that is happening or for the small coin in the illustrations. All of it stops when a person asks for reduced motion.

## Iconography

- Use the `Icon` component. The set is Lucide (ISC license), drawn at a 1.75 stroke, in one color.
- Put icons beside words. Use one icon per obligation type and keep it the same on every screen.
- There is no logo yet. Set "Selvam AI" in Manrope 800 with "செல்வம் AI" in Tamil beneath it. Do not draw a symbol for it.

## Charts

- Rank spending by category as bars in one color. Never use a pie, or a color per category.
- Use `member-1` to `member-3` for household members only, always in the same order.
- Label values directly. Mark an unfinished month, for example "Dec so far".

## Records and sources

- Every bill, opportunity, receipt and answer keeps a link to the document it came from.
- One upload feeds everything: Selvam reads it, the person checks the details, and it links to its bill, saving or tax receipt.
- Conversation stays with the record it concerns, so a question about a bill opens from that bill.
- Show a family member’s figures only if that member has shared them. Otherwise write "Not shared", with no amount.
- Put `SampleDataNotice` on every screen that uses demo data.

## Illustrations

- Draw them as inline SVG in the token colours, in `frontend/src/illustrations.tsx`. Use them for the welcome card and empty screens only.

## Marking AI

- Mark only what a model does: reading a document, answering, speech. Use the sparkle mark from `frontend/src/ai.tsx`.
- Never mark a calculation done in code, such as the fee comparison.
- The mark breathes slowly, and quickens only while the model is working.
