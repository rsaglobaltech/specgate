# Discover: clear-results

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The documentation was checked against what Specgate does, on 2026-12-24. Two
messages on the screen say more than what happened:

- Turning on the strict quality checks answers as if all were on. On a Python or
  Go project, and on a Node project tested with `node --test`, the two checks
  that find a test which checks nothing — coverage and mutation — are left off.
  Only a comment inside the settings file says so.
- Delivering a requirement prints "Implemented" at the top before anything is
  checked, and it stays there when the delivery is refused.

## Use case

1. A developer turns on the quality checks and reads, in the answer, which checks
   of that level are not on and what each needs.
2. A developer, or an agent, delivers a requirement. "Implemented" appears only
   if it was delivered.

## Acceptance criteria

- AC-1: Nobody believes mutation or coverage is on when it is not.
- AC-2: A refused delivery never shows the word "Implemented" as its result.
- AC-3: Nothing that passes today is refused, and no command or option is added.

## Open points

- Assumed: turning on the checks still succeeds when some are left off. It informs, it does not refuse.
- Assumed: SonarQube is not listed as missing: it is optional on every project.
- Assumed: no support for mutation in other languages is added here.
