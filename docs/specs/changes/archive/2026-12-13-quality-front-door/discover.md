# Discover: quality-front-door

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

A timed first use on a TypeScript project, 2026-12-13, turned on the quality
level that catches tests that test nothing. The first run worked and caught a
useless test. The second hung for more than ten minutes: it was mutating the
coverage report the first run had left behind, which nothing kept out of git.
Mutation ran the whole test command for every mutant, and a check whose
install failed said nothing at all.

## Use case

1. A developer turns on the strict level, runs it twice, and the second run is as fast as the first.
2. The tools' output never shows up as a change to commit.
3. When a check cannot install the project, it says why.

## Acceptance criteria

- AC-1: Generated files are never treated as code, and stay out of git.
- AC-2: Mutation uses the project's own test runner.
- AC-3: A failed install shows its error.
