# Discover: draft-fees

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Members and visitors return books late and the library has no agreed late fee. Staff work it out by hand, and not always the same way.

## Use case

1. A reader returns a book some days late.
2. The system works out the late fee, the same way every time.

## Acceptance criteria

- AC-1: a book returned up to 2 days late costs nothing.
- AC-2: from the third late day, every late day costs 0.50, the first two included.
- AC-3: a member pays half.
- AC-4: the fee a reader pays is never more than 10.00.
