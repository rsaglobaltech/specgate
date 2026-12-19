# Design: one-base-branch

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/core/src/domain/BaseBranch.ts` (new, pure): `baseCandidates(input)` — the ordered candidates, each with its source and whether it was named; `pullRequestTarget(env)`, `ciBranch(env)`, `gitflowBases(branch)`.
- `scripts/lib/base-branch.ts` (new, adapter): `resolveBaseBranch(dir, explicit, env)` asks git which candidate exists and shares history with HEAD; `freshest(dir, name)`, `almPrBase(dir)`, `currentBranch`, `originHead`, `describeBase`.
- Call sites moved to it: `quality-run.ts` (`baseRefOf`, `gateContext`), `base-ids.ts` (`checkIdsAgainstBase`), `ticket-keys.ts` (`ticketBase`, `prBase`), `affected.ts`, `CheckCommand.ts` (no longer passes `prBase` itself). `drift`, the evidence page and diagrams use `baseOf`/`baseRefOf`, so they follow.

## Mechanisms

- AC-1 — One resolver; the four orders are gone. `baseFor` stays only for `propose --from-ticket`'s choice of where to cut a new branch, which is a different question (where to start, not what to compare with).
- AC-2 — `--base`, `SPECGATE_BASE`, the CI's pull request target, `pr: base:`, gitflow by prefix, origin's default, then `main`/`master`/`develop`, de-duplicated. Explicit configuration (`pr: base:`) comes before the gitflow guess. On a detached HEAD the branch name comes from the CI's variables.
- AC-3 — Candidates from `--base`, `SPECGATE_BASE` and the pull request are `named`: if unusable, the search stops with the reason. `check --affected` already refused a named base it could not use; the id check and the quality checks now do too.
- AC-4 — `freshest` (the REQ-148 rule of `prBase`, generalised): origin's copy unless the local branch contains it.
- AC-5 — `quality run --json` gives `base: { ref, source }` and the changed files; the `quality_base_unknown` warning carries the reason, naming the ref that was not found.
- AC-6 — A branch with no gitflow prefix falls to origin's default and the usual names, as before.

## Channels

None.

## Decisions

- `pr: base:` before gitflow: a team that wrote its target down meant it.
- The harness keeps its own `--base` for where a worktree starts; it is not a comparison base.
