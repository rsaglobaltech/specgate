# Design: on-the-base

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/core/src/domain/BaseBranch.ts`: `baseCandidates` leaves out an unnamed candidate equal to the branch, and says it did (`skippedSelf`).
- `scripts/lib/base-branch.ts`: `BaseResolution.onBase`; reason "this is <branch>, the base branch: nothing to compare with".
- `scripts/lib/base-ids.ts`: the skipped reason is that one.
- `scripts/lib/quality-run.ts` `gateContext`: on the base, `baseKnown` and `changedKnown` are true and the changed files are the uncommitted ones.

## Mechanisms

- AC-1 — the candidate equal to the checked-out branch is dropped unless named, so the id check and the controls check, which need a base, are skipped.
- AC-2 — `baseKnown` true on the base: the CI base check does not fail.
- AC-3 — other branches get the same candidates as before.

## Channels

None.

## Decisions

- A named base equal to the branch (`--base main` on `main`) is kept: the person asked for it.
- What measures a diff from the base — `check --affected`, `drift`, the evidence diagrams — takes HEAD on the base branch, as it did when the base was the branch itself: only what is not committed has changed. Only the id check, the controls check and the quality gate are told they are on the base.
