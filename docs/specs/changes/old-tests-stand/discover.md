# Discover: old-tests-stand

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Three silences found in the exam of 1.11.0. An agent broke a feature delivered
before and changed its test to agree, and the work was delivered: the rules
forbid it and nothing looked (SG-12). An agent wrote in the person's own copy of
the project, and the run said nothing (SG-13). An agent was told all was well
with a proposal that nobody could approve, asked for the approval, was refused,
and went on without it (SG-23).

## Use case

1. An agent delivers a requirement and, on the way, changes the test of one
   delivered before.
2. The old test is run again, as it was, on the new code. If it fails, the work
   is not delivered, and the agent is told to repair the code.
3. If the person's own copy of the project changed while the agent worked, the
   person is told which files.
4. Whoever checks a proposal that cannot be approved is told so, and why.

## Acceptance criteria

- AC-1: A feature delivered before is not broken by bending its test.
- AC-2: Adding tests, or tidying them, is not refused.
- AC-3: A change the person agreed to a delivered requirement is not refused.
- AC-4: An agent that changes no old test waits no longer than today.
- AC-5: What changed in the person's copy during a run is said.
- AC-6: A proposal that cannot be approved is never checked in silence.

## Limits

- Only for work the harness runs. An agent working by itself in the person's
  copy is judged by the review of its changes, as today.
- A test that names no requirement is not looked at, nor is a helper it uses.
- Changing how old code is called makes its old test fail, and is refused: the
  person agrees it first, as a change to that requirement.
- The run cannot tell who changed the person's copy: it may be the person. Files
  the project ignores, and anything outside the project, are not looked at.
