# Design: compat-h-harness-refused

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

`scripts/cli/commands/harness/CompatCommand.ts` only.

## Mechanisms

- AC-1 — at H, after the copy's `git init`, `user.email compat@specgate` and `user.name specgate compat` are set in the copy's own config: the identity the exam already commits with. Other levels are left as they are, so what an agent's own commits do there is not changed.
- AC-2 — at H, when the harness's JSON result has no `results` and an error in `status`, the run is invalid with that error's message; the verdicts are not run.

## Channels

None.

## Decisions

The identity is the copy's, not the sandbox's global one: it travels with the copy, and the Developer's own git configuration is never written.
