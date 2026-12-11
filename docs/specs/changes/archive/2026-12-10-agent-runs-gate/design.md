# Design: agent-runs-gate

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/harness/gate.ts` (new) — `specgate harness gate <REQ>`: reads the harness settings as `harness run` does (`runSettings`, dry), finds the requirement in the plan, and calls `runGate` on the current directory.
- `scripts/harness/run/gate.ts` — `GateSettings.agentChecks: false` passes no agent checks to the quality stages, which then report them skipped.
- `scripts/harness/prompt.ts` — the rules name the gate command when it is given one (`gateCommand`), and `ask` through the same path.
- `scripts/lib/agent-permission.ts` — `withTestPermission` adds the gate command to Claude Code's allowed tools.
- `scripts/lib/surface.ts` — the sub-command in the registry and its help.

## Mechanisms

- AC-1 — the same `runGate` the attempt calls, with the project's settings; the only difference is `agentChecks: false` and no `controlsBefore` (the harness's own reading of the controls, which the agent does not have).
- AC-2 — `runGate` writes one file: the derived traceability matrix it refreshes. The command keeps that file's bytes (or its absence) and puts them back after the gate. Validation already runs in a judged copy. Nothing marks or commits.
- AC-3 — `specgate` when the PATH resolves it to this package's `bin/specgate.js`; otherwise `node <root>/bin/specgate.js` (bare `node` when the PATH's is the running one). The short form is what a person's own `--allowedTools` already allows. The attempt passes it to the prompt only when `settings.sandbox` is absent; in a sandbox neither path exists inside the container.
- AC-4 — the attempt's gate is not touched: same call, same settings.

## Channels

- stdout: the gate report, or with `--json` one object `{ requirement, ok, stage, output, hint, steps }`. Exit 0 green, 1 red, 2 usage.

## Decisions

- Not `specgate check`: it judges the whole project for CI, not the attempt's gate (no `--delivering`, no harness test command substitution, no quality stages).
- The agent checks are skipped rather than run: they start another agent, cost as much as an attempt, and the harness runs them anyway.
- No `sandbox` path mapping now: mounting the package into the container is a separate change.
