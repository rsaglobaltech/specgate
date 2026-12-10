# Design: no-silent-failures

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/lib/agent-plan.ts`: `readAnswer` returns the answer or why it could not be read; `agentAsk` asks once more; `answerAgainPrompt`.
- `scripts/plugin/gate-hook.ts`: `hookOutput(decision)` — exit code, stdout, stderr — used by `main`.

## Mechanisms

- AC-1 — only when the agent changed a file: an agent that changed nothing has nothing to explain, and `plan_empty` already says so. The second run is the same command, same copy, same time limit.
- AC-2 — `ask_answer_unreadable`, a warning: the changes are still the person's to read in the diff.
- AC-3 — unchanged: the per-message marker in the temp directory.
- AC-4 — on the allowed stop the hook prints `{"systemMessage": "…"}` on stdout with exit 0. Claude Code shows `systemMessage` to the user as a warning; Codex's Stop hook expects JSON on stdout at exit 0 and shows `systemMessage` in its UI. Standard error at exit 0 reaches neither the agent nor the person.

## Channels

None.

## Decisions

- Keep once per message (the issue's alternative was to block while red): the harness gate is the lock no agent passes; this hook is a reminder inside an interactive session, and a session that cannot end is worse than one that ends red and says so.
- The re-ask is once: a second broken answer is an agent that cannot follow the format, and asking again only spends.
