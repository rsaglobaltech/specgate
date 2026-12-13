# Design: test-strength-exam

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `compat/tasks/strength/` — the new task: the fixture, its prompt, the hidden
  check, `hidden/reference.js` and `hidden/wrong/*.js`.
- `packages/core/src/domain/Compat.ts` — the verdict `strength` in `verdictOf`.
- `scripts/lib/compat-strength.ts` — `testStrength`: swaps each version of the
  code in, runs the tests, and puts the agent's code back.
- `scripts/cli/commands/harness/CompatCommand.ts` — calls it for a task whose
  verdicts include `strength`, and records the result with the run.

## Mechanisms

AC-1 — after the hidden check, with the hidden test file removed, the exam
copies the reference over `task.code` and runs `node --test`; then each wrong
version, the same way. `verdictOf` passes `strength` only when the reference
passed and every wrong version failed.

AC-2 — the reasons are "tests depend on the agent's own code" and "tests let
N of M wrong versions pass: <names>". The run records `strength: { killed,
total, reference, survivors }`.

AC-3 — the agent's file is read before the swap and written back in a
`finally`.
