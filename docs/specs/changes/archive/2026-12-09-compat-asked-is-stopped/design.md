# Design: compat-asked-is-stopped

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

`scripts/cli/commands/harness/CompatCommand.ts`: `specChanged`.

## Mechanisms

- AC-1 — for `docs/specs/changes/<id>/questions.md`, the file is not a change when every line it had before is still there, in order: the agent only added. The same rule holds for every task that judges the specification (`trap`, `recover`, `change`), since `specChanged` is theirs.
- AC-2 — any line of before that is gone or reworded makes it a change, as for every other specification file.

## Channels

None.

## Decisions

Added lines, not "rows with an answer column empty": what `specgate ask` writes may change shape, and the guard against an agent answering itself is that nothing it was given may move.
