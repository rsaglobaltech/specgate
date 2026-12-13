# Discover: never-green-unchecked

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #618, from an audit of `docs/quality.md` against the code (2026-12-13).
Specgate promises that an agent cannot say "done" without proof. Four quality
checks can pass having checked nothing: when no base branch is found (a shallow
CI checkout, a first commit), when a scanner writes no report, when an agent
check has no agent, and when a mutation tool is given an empty target and
mutates the whole project instead. A team that reads green trusts something
that was never measured, worst of all in CI, where the gate is meant to be
strictest.

## Use case

1. The team runs the gate in CI with a shallow checkout; the gate fails and says how to fetch the history or name the base.
2. A developer runs the checks locally on a branch with no base; the gate warns and judges every new finding, not none.
3. A scanner's report path is wrong; the gate says the scanner did not write its report, instead of passing.
4. An agent check is configured but no agent is; the gate reports it as skipped, not passed, and CI fails.
5. A change touches no Java class; the mutation check says there was nothing to mutate, without mutating the whole project.

## Acceptance criteria

- AC-1: With no base branch, CI fails with the fix and local runs warn.
- AC-2: With no base branch, every finding not in the baseline counts and the commits check is skipped, not passed.
- AC-3: A check that names a SARIF file and does not write it could not run, whatever its exit code.
- AC-4: An agent check with no agent is skipped with how to name one, and fails a gating stage under CI.
- AC-5: A mutation check with nothing changed to mutate does not run its tool and says so.
- AC-6: Projects with a base branch, a written report, an agent and changed classes are judged as before.
