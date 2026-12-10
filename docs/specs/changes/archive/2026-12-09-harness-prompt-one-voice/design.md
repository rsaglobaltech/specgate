# Design: harness-prompt-one-voice

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/core/src/domain/HarnessRules.ts` (new, pure): what of AGENTS.md the harness quotes.
- `packages/core/src/application/GenerateAgentPromptUseCase.ts`: uses it on AGENTS.md; AI_RULES.md is quoted as before.
- `packages/core/src/domain/AgentPrompt.ts`: the statement before the quoted rules.
- `scripts/harness/prompt.ts`: passes the gate's test command on to the use case.

## Mechanisms

- AC-1, AC-2 — `rulesForHarness(agentsMd, testCmd?)` finds Specgate's block by its markers (`<!-- specgate:begin … -->`, `<!-- specgate:end -->`), splits the block at its `## ` headings and drops the sections headed `Work` and `From a brief…`. What precedes the first heading (title, stack line, the contract sentence) and every other section stay. Text outside the block is kept untouched, markers included, so the team's own rules read as they wrote them.
- AC-4 — in the kept block, the generated line `- The test command is \`…\`.` is rewritten with the gate's command when one is given and it differs.
- AC-5 — with no block, the file is returned whole.
- AC-3 — when the rules come from AGENTS.md, the prompt's rules section opens with: "From AGENTS.md, which your tool may also show you in full. Where it describes Specgate's workflow (`specgate status`, `propose`, `check`, `apply`, `archive`, how commits are written), the harness runs it in this run: the Definition of done below says what is yours."

## Channels

None.

## Decisions

- Filter rather than drop AGENTS.md: `claude -p` reads AGENTS.md only through a CLAUDE.md that imports it, so a project without one would lose its stack rules.
- Sections by heading, not by phrase: the template's headings are Specgate's own and stable; a phrase list would miss a reworded step.
- Measured on the exam's `deliver` task: the prompt's size before and after goes in the pull request.
