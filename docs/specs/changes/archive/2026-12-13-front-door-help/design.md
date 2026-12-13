# Design: front-door-help

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/lib/surface.ts`: `new` gets a `coreHelp` row in the `start` group, order 2.

## Mechanisms

- AC-1 — the row: "Your first requirement in an adopted repo; later ones come through propose."
- AC-2 — no other row changes; the test pins the seven names in order.

## Channels

None.

## Decisions

- ADR-0035 cut the short help from seven commands to four verbs plus init and check, `new` among those cut. This change puts back `new` alone, under "Start here" only, worded as the first step: daily work still enters through `propose`.
