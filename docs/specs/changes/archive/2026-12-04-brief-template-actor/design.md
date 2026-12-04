# Design: brief-template-actor

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

`scripts/cli/commands/spec/DraftCommand.ts` only: the warning after the
front-matter explanation (the one `propose --from-brief` and `draft` share).

## Mechanisms

- AC-1, AC-2 — the message becomes: "The actor Customer is the one forja's
  template writes: keep it only if the brief has customers, and name the people
  it describes."
- AC-3, AC-4 — the condition changes from "Customer is among the actors" to
  "Customer is the only actor", still with no modules. That is the shape
  forja's template leaves.

## Channels

None.

## Decisions

Keep the warning rather than remove it: a brief from forja still arrives with
`Customer` alone, and that is what REQ-246 was written for. Detecting
Specgate's own placeholder `<Actor>` is a separate check that already exists.
