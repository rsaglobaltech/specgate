# Design: compat-harness-level

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/core/src/domain/Compat.ts`: the level, what it integrates, the run's new fields, the cell's medians and their text.
- `scripts/cli/commands/harness/CompatCommand.ts`: running a run at `H`.

## Mechanisms

- AC-1 — `H` joins `COMPAT_LEVELS`, after `M`, not in `DEFAULT_LEVELS` (a run with no `--level` stays as it is). `integrationOf(tool, "H")` gives the rules and nothing else, as L0: the harness is the integration under test. In `oneRun`, at `H` the command started is this checkout's `specgate harness run --req <requirement> --chain --max-attempts 3 --setup-cmd none --skip-doctor --format json --agent "<tool command>"`. `--chain` merges a green result into the copy, where the verdicts look. The tool's command is the same as at every level, its prompt file the one the harness writes; `{extra}` is empty. In a sandbox the harness runs inside it, with the Specgate installed there.
- AC-3 — the agent command ends `> <sessions>/session-$SPECGATE_ATTEMPT.jsonl`: one session per attempt, in a folder of the run (the sandbox's workspace when there is one), copied to the run's log folder. `sessionOf` reads each; calls, tokens and cost are summed; cost is null when any attempt's is. `attempts` comes from the harness's JSON result, `promptChars` from the first `prompt` event in `.harness/events/<REQ>.jsonl`. `testFirst` is left null: it is measured from one session.
- AC-2 — after the harness ends, the verdicts run on the copy exactly as for any level (`check`, scenarios, hidden check, spec unchanged).
- AC-6 — when every session carries a provider error and no attempt made a call, the run is invalid with the first error's words.
- AC-4 — `oneRun` returns a run that did not run (`ran: false`) for a task with no requirement at `H`; the cell is then `—`.
- AC-5 — `Cell` gains `attempts` and `promptChars`, medians over valid runs, null when none recorded them. `cellText` adds `attempts n · prompt n chars` at `H`. The report's legend names `H`.

## Channels

None: records under `.specgate/compat/` and the internal report, as today.

## Decisions

- `--chain` rather than reading the harness branch: the verdicts already judge the copy; the chain's merge puts the result there, and a red result is undone, which is what a team sees.
- `--setup-cmd none`: the exam installs the task's dependencies before the agent starts (REQ-731); a second install per attempt would only add time.
- `--skip-doctor`: the exam already proves the tool answers (REQ-730); the doctor's probe would be one more paid call per run.
- Comparing two prompts (#591, part two) waits for the prompt changes of 1.10; this change gives the baseline they are measured against.
