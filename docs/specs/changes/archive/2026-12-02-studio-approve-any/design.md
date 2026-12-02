# Design: studio-approve-any

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `studio/src/sections/Changes.tsx` — the detail of a change that is not one of the brief's modules.
- `scripts/cli/commands/spec/StudioCommand.ts` — the `/api/approve` write.

## Mechanisms

- AC-1 — `/api/drafts` already returns every open change not approved, with its
  requirements, layers and blockers (`drafts()`), not only the brief's. The
  detail of a change picked from "Other changes" renders `Review` for its draft
  — found by `draft.change === id` — above its `ChangePanel`, as a module's
  detail does.
- AC-2 — After `approveChange` records the approval, `/api/approve` calls
  `syncIfApproved(dir, change)` — the function the command calls (REQ-660) —
  and returns the files it wrote with the result. In a team, `dir` is the
  user's branch, so the feature files travel in the same pull request.
- AC-3 — A module's detail is not touched.

## Channels

`/api/approve`'s answer gains `features: string[]`, as `change approve --json` has.

## Decisions

One function writes the feature files for both doors, so they cannot drift.
