# Design: agent-deadlines

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/lib/agent-timeout.ts` (new): `agentTimeoutMs()` from `SPECGATE_AGENT_TIMEOUT`, default 1200 s, and `timedOutMessage()`.
- `scripts/lib/run-with-deadline.ts`, `deadline-runner.ts`: a `stdinFile` option (the runner gives the command that file as its input) and a `show` option (the command writes to this process's stdout and stderr).
- `scripts/draft/confined-agent.ts`: runs the agent through `runWithDeadline`; a new problem `agent_timed_out`.
- `scripts/cli/commands/change/ChangeCommand.ts`: `change author` the same; error `author_agent_timed_out`.
- `packages/core/src/domain/AgentPrompt.ts`: `limits` option, rendered as `## Your limits`.
- `packages/core/src/domain/AttemptBudget.ts`: `snapshot()` — ceilings and what is spent.
- `scripts/harness/run/attempt.ts`: passes the session's time limit, attempt, maximum and budget snapshot.

## Mechanisms

- AC-1 — the runner the harness already uses kills the agent's whole process group at the deadline; a bare `spawnSync` timeout would end only the shell and leave the agent holding the pipes.
- AC-2 — a timed-out run takes the path of a failed one: everything outside scope put back, the message says the limit and `SPECGATE_AGENT_TIMEOUT`.
- AC-3, AC-4 — `## Your limits` after the Definition of done: seconds and `timeouts.agent`; attempt n of max; budget lines only for the ceilings that are set.

## Channels

None.

## Decisions

- One environment variable for every non-harness agent rather than a flag per command: these commands share the runner, and a hung agent is rare enough that one knob suffices. The harness keeps `timeouts.agent`.
- 1200 s matches the harness's default session limit.
