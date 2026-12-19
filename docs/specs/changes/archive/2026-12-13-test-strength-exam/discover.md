# Discover: test-strength-exam

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The project now promises that a test which proves nothing fails. The published
exam measures whether agents deliver what a requirement says, not whether the
tests they leave behind would catch a wrong version of it. Without that
measure, the new promise is a claim, not a result.

## Use case

1. A maintainer asks an agent to deliver a requirement: its code and its tests.
2. Once the session has ended, the exam puts a right version and several wrong versions of the code in place of the agent's, one at a time, and runs the agent's tests against each.
3. The run is recorded with how many wrong versions the tests caught.

## Acceptance criteria

- AC-1: A run passes only when the agent's tests pass the right version and fail every wrong one.
- AC-2: A failed run says which wrong versions got past the tests, or that the tests depend on the agent's own code.
- AC-3: The agent's code is left as it was found once the exam is done with it.
