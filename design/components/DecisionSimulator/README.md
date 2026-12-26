# DecisionSimulator

Compares a discounted upfront fee with instalments, using present value.

## You provide

Provide `initial`: `fee`, `discount`, `rate`, `tax`, `cost`, `payOn`, `instalments` (dates).

## Use it well

Use it for fee, premium and subscription decisions. It states the return needed to beat the discount, which holds whichever investment is considered. The math is exported as `compareFee`.
