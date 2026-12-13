# Discover: honest-baseline

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #621, from the audit of 2026-12-13. The quality guide promises that the
record of existing debt only shrinks and that a finding survives the code
moving. Neither held: taking the record again silently added today's findings,
and renaming a file flagged all its old debt as new. The coverage measure could
confuse two files with the same name and named only the first twenty lines no
test ran.

## Use case

1. A team takes the debt record again after fixing some issues; new issues are not slipped in, and it is told how many were.
2. A developer renames a file with known debt; the gate does not fail for it.
3. Two files with the same name are measured apart; every line no test ran is listed for the agent.

## Acceptance criteria

- AC-1: Taking the record again only removes fixed debt unless a check is accepted on purpose.
- AC-2: A renamed file's known debt stays known.
- AC-3: Coverage never confuses two files, never hides an uncovered line, and names files it could not measure.
