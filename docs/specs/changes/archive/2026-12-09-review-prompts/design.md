# Design: review-prompts

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/core/src/domain/AgentPrompt.ts`: a `role` option (`implement`, the default; `review`; `adversary`).
- `scripts/harness/run/gate.ts`: `builtin:review` and `builtin:adversary` ask for their role.
- `scripts/harness/run/attempt.ts`: the probe asks for `adversary`; the advisory reviewer's step asks for `review`, with its instruction.

## Mechanisms

- AC-1, AC-2, AC-3 — the title is `Implement`, `Review` or `Try to break` the requirement; the opening paragraph says the role's job and, for review and adversary, that the harness puts the worktree back after them. The instruction each caller passes is rendered as `## Your task`, not `## Suggested approach`.
- AC-4 — for review and adversary: no "This requirement changed" section (it tells the implementer how to rework), no Definition of done, no reviewer findings.
- AC-3 — the advisory reviewer keeps the previous failure, retitled "Why the gate rejected the previous attempt" and without "fix … do not start over", which is the implementer's voice.
- AC-5 — the requirement, its facts, scenarios, project rules, decision rights and precedent are built as for the implementer.

## Channels

None.

## Decisions

- One builder with a role, not three: the context every role judges against stays one thing, and a fix to it reaches all of them.
- The advisory reviewer's instruction lives with its step in `attempt.ts`, beside the lane instructions, rather than in the core.
