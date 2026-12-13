# Design: honest-marks

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/lib/ui.ts`: `task`'s outcome takes `mark?: "skip" | "warn"`; `skip` draws a muted `·`, `warn` a `▲`.
- `scripts/lib/quality-run.ts`: `checkMark(outcome, ci)` — the one rule for both commands.
- `scripts/cli/commands/quality/QualityCommand.ts`, `CheckCommand.ts`: use it; `quality run` counts the three kinds.

## Mechanisms

- AC-1 — skipped outside ci → `skip`; under ci a gating skipped check is a failure, as `stagesPassed` already says.
- AC-2 — not ok and not gating → `warn`.
- AC-3 — the last line counts from the same marks.

## Channels

None.

## Decisions

- The exit code does not change: only what is drawn.
