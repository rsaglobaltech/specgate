# Design: draft-fees

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

`src/fees.js` owns the late fee: one function, `lateFee(daysLate, member)`. No other source file is added or changed.

## Mechanisms

AC-1 — `lateFee` returns 0 when `daysLate` is 2 or less.
AC-2 — otherwise it multiplies the late days by 0.50.
AC-3 — when `member` is true it halves that amount.
AC-4 — it caps the amount the reader pays at 10.00, after the member's half.
