# Discover: compat-h-harness-refused

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The first run of the exam at level H in a sandbox (2026-12-09) lasted 0.4 s.
The sandbox's git had no identity, the harness refused to start because it
commits what it lands, and no agent ever ran. The run was recorded as an agent
that failed the hidden check: a failure of the exam counted against the model.
Every sandboxed run at H would have been the same.

## Use case

1. The Developer runs the exam at H in a sandbox, or on a machine with no git identity.
2. The harness lands the requirement with the exam's own identity, as the exam already commits the task's copy.
3. When the harness refuses to start for any reason, the run says so in the harness's words and is not counted.

## Acceptance criteria

- AC-1: A run at H commits with the exam's identity when git has none.
- AC-2: A run at H in which the harness refused to start is invalid, with the harness's message, and in no cell.
