# ObligationCard

A bill or fee with its amount, due date, reminders and source.

## You provide

Provide `type`, `title`, `provider`, `amount`, `due`, `today`, `status`; optional `lateFee`, `reminders`, `source`. `compact` gives a list row.

## Use it well

Sort by due date with overdue first. If the bill states no late fee, leave `lateFee` out so the card says so. The button is "Prepare payment" because Selvam does not pay.
