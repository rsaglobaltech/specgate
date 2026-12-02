# Design: studio-report-gate

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/lib/studio-route.ts` — `report()` and `reportHtml()`.
- `studio/src/sections/Report.tsx` — the page.

## Mechanisms

- AC-1 — `report()` reads the last gate result the way `specgate check --last`
  does (the record `check` writes in the repository's git folder). When there
  is one, `gate` is `{ ok: passed, source: "check", ranAt, commit, stages:
  [{ stage, result }], findings }`, the findings taken from its failed stages.
- AC-2 — Without one, `gate` is today's specification gate with
  `source: "spec"`; the page and the download say "Specification only — run
  the gate for the tests".
- AC-3 — `Report.tsx` and `reportHtml()` render `gaps` as two figures, each a
  share or "—", and nothing when `gaps` is null.

## Channels

`/api/report`'s `gate` gains `source`, `ranAt`, `commit` and `stages`; old fields stay.

## Decisions

The report reads the last run and does not run the gate itself: a full check
runs the project's tests and is too slow for a page. A run on another commit
than HEAD is shown with its commit, not hidden.
