# Discover: on-the-base

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

A timed first use, 2026-12-13: right after adopting a repository, on its main
line, the gate warned that the policy "changed on this branch, against main" —
the main line compared with itself. A reviewer is told to read a change no
pull request will ever carry. The same comparison would make a build of the
main line in CI compare it with itself.

## Use case

1. A developer adopts a project on its main line and runs the gate: no warning about a branch that does not exist.
2. CI builds the main line: the gate is green and says there was nothing to compare with.
3. A branch still compares with the main line, as before.

## Acceptance criteria

- AC-1: The main line is never compared with itself.
- AC-2: A build of the main line in CI does not fail for want of a base.
- AC-3: Branches are judged as before.
