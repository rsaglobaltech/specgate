# Discover: one-base-branch

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #619, from the audit of 2026-12-13. The branch a change is measured
against was found in four places, each with its own order. In a gitflow
project — work branches from `develop`, releases go to `main` — the id check
compared with `develop` while the quality checks compared with `main`, so diff
coverage, mutation and the new-findings rule judged everything merged since
the last release, not the change. A typo in `--base` was quietly replaced by
`main`, and a local `develop` nobody had updated made colleagues' commits look
like the change's.

## Use case

1. A developer on `feature/cart` runs the gate with no options; it measures against `develop`.
2. A hotfix on `hotfix/1.0.1` is measured against `main`.
3. In CI, a pull request into `develop` is measured against `develop`, even on a detached checkout.
4. A trunk-based team sees no difference.
5. A developer who mistypes `--base` is told the base was not found, instead of being measured against another branch.

## Acceptance criteria

- AC-1: Every command that compares with a base uses the same order.
- AC-2: The order follows gitflow by branch name, after anything named explicitly, the pull request's target and `pr: base:`.
- AC-3: A base named by the person or the CI is never replaced by another.
- AC-4: A local branch behind origin's is not the base.
- AC-5: The gate says which base it took and why.
- AC-6: Trunk-based projects keep their base.
