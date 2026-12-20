# Discover: java-parity

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #622, from the audit of 2026-12-13. The first outside teams build in
Java, often with Gradle. The guide's level table promised Java the same checks
whatever the build tool, but a Gradle project got far fewer. The tools' images
could drift between a laptop and CI, re-applying a level lost the team's own
thresholds, SonarQube's check was skipped unless told how to run, one setting
could not be written from the command line, and Kotlin code was never mutated.

## Use case

1. A Gradle team turns on the strict level and gets the same checks as a Maven team, or is told exactly what to add.
2. A developer's laptop and CI run the same versions of every tool.
3. A team re-applies a level and keeps its own thresholds.
4. A Kotlin change has its mutants scored.

## Acceptance criteria

- AC-1: Gradle gets every check Maven gets, or a commented check naming what to add.
- AC-2: Every tool version a level writes is exact.
- AC-3: Re-applying a level keeps the team's thresholds.
- AC-4: SonarQube's check runs without extra setup; volumes can be set from the command line; Kotlin classes count as changed classes.
