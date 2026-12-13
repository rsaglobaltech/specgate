# Design: never-green-unchecked

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/core/src/domain/QualityChecks.ts`: `CheckContext` gains `baseKnown?: boolean`; `nothingToMutate(run, ctx)` says whether every changed-file placeholder of a command expands to nothing.
- `scripts/lib/quality-run.ts`: `gateContext` sets `baseKnown` and, with no base inside git, `changedKnown: false`; `changedLineMap` diffs against `HEAD` when there is no base; `runCheck` handles AC-2's commits skip, AC-3 and AC-5; `runStages` adds the `quality_base_unknown` outcome under `ci`; `baseUnknownMessage()` holds the fix.
- `scripts/harness/run/gate.ts`: the agent checks return `skipped` instead of `ok: true` when they have no agent (AC-4).
- `scripts/cli/commands/quality/CheckCommand.ts`, `QualityCommand.ts`: print the warning outside CI (AC-1).

## Mechanisms

- AC-1 — Under a `ci` stage, `runStages` puts first an outcome named `base`, `gate: true`, not ok, whose output is `quality_base_unknown` and the fix: `fetch-depth: 0`, `--base`, `SPECGATE_BASE`. `stagesPassed` then fails like for any failed gating check. Outside CI the commands print the same text as a warning once.
- AC-2 — `changedKnown: false` already makes every finding not in the baseline count, whatever the scope (the outside-git rule). The changed lines come from `git diff HEAD` plus untracked files, so diff coverage measures the uncommitted work instead of nothing. `runCheck` returns the `commits` check as skipped with the reason when `baseKnown` is false.
- AC-3 — The REQ-267 branch drops its `exit != 0` condition: a named `sarif:` absent after the run is `couldNotRun` ("exited 0 without writing …"). The harness already stops on `couldNotRun` without blaming the agent. The "judged by the exit code" fallback goes.
- AC-4 — `builtin:review` with no command and `builtin:adversary` with no agent or test command return `{ skipped: reason }`; `runCheck` passes `skipped` through. Skipped gating checks fail under `ci` (existing `stagesPassed`) and show as skipped in the live view and report.
- AC-5 — Before resolving a runner, `runCheck` asks `nothingToMutate(check.run, ctx)`: the command names at least one of `{changed_classes}`, `{changed_src}` or their `@folder` forms and every one expands to "". It then returns ok with `nothing changed to mutate` and no measure.
- AC-6 — Each branch is reached only in its own condition; existing tests stay green.

## Channels

None.

## Decisions

- The missing-coverage-entry case of #618 moves to #621: JaCoCo leaves out classes with no code on purpose, so "absent from the report" cannot mean "not run" without a stack-aware rule.
- No base outside CI warns instead of failing: a first commit or a fresh local repository is normal, and judging every non-baselined finding is already the strict reading.
