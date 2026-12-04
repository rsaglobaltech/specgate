# Discover: studio-report-gate

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The studio's report is what a team keeps or sends to say what was built and
how it was proven. It said "Gate passes" after checking the specification
alone, while the last real gate run — with the project's tests and scenarios —
could have failed: the report claimed more than was proven. And the two gaps
(spec → implementation, intent → spec) were computed but shown nowhere.
Found on 2026-12-02, auditing the studio.

## Use case

1. A person runs the gate, then opens Report: it says what that run found, when and on which commit, stage by stage.
2. Where the gate was never run, Report says only the specification was checked.
3. Report and its download show both gaps.

## Acceptance criteria

- AC-1: When the gate has been run, Report's gate is that run's result, with its date, commit and each stage.
- AC-2: When it has not, Report gives the specification's gate and says it checked only the specification.
- AC-3: Both gaps appear on the page and in the downloaded report; nothing appears when there is no ledger.
