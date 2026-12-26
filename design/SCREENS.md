# Screens

Build each screen from the listed components, in this order. From 1024px use `Sidebar` with a two-column body; from 768px collapse the sidebar to icons; below 768px use one column and `BottomNav`.

| Screen | Leads with | Then |
| --- | --- | --- |
| Home | Three `MetricCard`: available, potential, verified | Compact `ObligationCard` list beside one `OpportunityCard`; `SpendingBars` and `TrendChart`; recent `TransactionRow`; missing tax documents |
| My Obligations | `Tabs` with counts, search, Add obligation | List of `ObligationCard`, or `CalendarMonth` as second view |
| Obligation detail | Full `ObligationCard` | `DocumentCard`, payment history, reminders in `ConfirmationModal`, `ActionTimeline` |
| Save More | Potential and verified `MetricCard`, kept apart | `Tabs` by savings state, then `OpportunityCard`, largest saving first |
| Money Decisions | `DecisionSimulator` | `ComparisonTable`, then `ApprovalPanel` |
| TaxSaathi | Tax year, regime and documents still missing | Regime `ComparisonTable`, `TaxReceiptCard` vault, `UploadZone` |
| Ask Selvam | `ChatMessage` thread | `EvidenceCard` in answers, `ApprovalPanel` for actions, `Composer` fixed at the bottom |
| Family | `MemberSplit` | Shared obligations, permissions per member, invitations in `ConfirmationModal` |
| Transactions | Search, date and category filters | `TransactionRow` list; possible duplicates first |
| Savings Goals | `SavingsProgress` grid | Verified spending reductions in their own section |
| Documents and Reports | `UploadZone` | `DocumentCard` grid; monthly and yearly report exports |

## The demo path

1. Home shows the school fee, due with 22 days left.
2. The `OpportunityCard` explains the 10% discount and cites the fee notice.
3. `DecisionSimulator` compares ₹90,000 now with four instalments of ₹25,000.
4. `ApprovalPanel` records consent and says that nothing has been paid.
5. `ActionTimeline` waits for the receipt before it counts ₹10,000.
6. The receipt goes into the TaxSaathi vault as "Requires verification".
7. The family asks about it in Tamil through Ask Selvam.

## Tax names

India’s Income-tax Act, 2025 applies from 1 April 2026. Label records by the year the income was earned:

| Income earned | Year label | Salary certificate | Other TDS certificate | Tax credit statement |
| --- | --- | --- | --- | --- |
| Up to 31 Mar 2026 | FY 2025–26, AY 2026–27 | Form 16 | Form 16A | Form 26AS |
| From 1 Apr 2026 | Tax year 2026–27 | Form 130 | Form 131 | Form 168 |

Show the familiar name beside the new one: "Form 130 (earlier Form 16)".

## Bilingual layout

- Every label exists in English and Tamil. Names, account numbers, amounts and document titles stay as they are written in the source.
- Allow 40% more width for Tamil, let labels wrap to two lines, and never cut them with an ellipsis. Buttons grow in height.
- Use the `ta-` type styles and set `lang="ta"` on Tamil text so its line height and screen-reader voice are right.
- Selvam answers in the language of the question. Tanglish gets a Tanglish or Tamil reply with everyday English words such as "bill" and "instalment" kept.
- Shape the Tamil for speech and family use, not for official notices.
