# Design: prompt-profiles

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/core/src/domain/AgentPrompt.ts`: `PromptOptions.profile`; under `lean`, the short Definition of done.
- `packages/core/src/domain/HarnessRules.ts`: `leanRules`, the Specgate block cut to `## Never` and `## Project rules`.
- `packages/core/src/application/GenerateAgentPromptUseCase.ts`: under `lean`, the cut rules and no precedent.
- `packages/core/src/infrastructure/HarnessConfigFile.ts`, `packages/core/src/domain/HarnessConfig.ts`: `prompt_profile`, read and checked.
- `scripts/harness/prompt.ts`, `scripts/harness/run/prepare.ts`, `scripts/harness/run/attempt.ts`: the profile passed to the prompt; the preview names it.
- `packages/core/src/domain/Compat.ts`: `promptProfile` and cache tokens on a run; rows split by profile; `profileRows`; `apiCost`, `pricedRuns`.
- `packages/core/src/domain/CompatSession.ts`: cache-read and cache-write tokens from each tool's session.
- `scripts/cli/commands/harness/CompatCommand.ts`: `--prompt-profile`; `.specgate/prices.json` read for the report.
- `scripts/harness/report.ts`: the label.

## Mechanisms

- AC-1 — `prompt_profile` is a key of `harness.config.yaml`, from the file only (like `prompt_precedents`: what the agent is shown is the project's decision). Absent, the settings carry no profile and `AgentPrompt.build` takes the path it takes today: no branch of the guided path changes, so the guided prompt is the same string.
- AC-2 — under `lean`, `GenerateAgentPromptUseCase` passes AGENTS.md through `rulesForHarness` and then `leanRules`, which keeps the team's text outside the block and, inside it, only the sections whose heading is `## Never` or `## Project rules` (the preamble — title, stack line, the paragraph about specgate — goes); it asks for no precedent. `AgentPrompt.build` writes the Definition of done as the stage's rules followed by three one-line hard rules: the contract files are not to be modified (a missing feature file may be created), the gate runs `validate . --strict` and the tests, `tasks.md` is left alone. Every other section is the guided one.
- AC-3 — any value but `guided` or `lean` throws on reading the file with a `Fix:` line naming both, as the other keys do.
- AC-4 — the dry run's header (`harness prompt` is an alias of `harness run --dry-run`) gains `Prompt  <profile>`.
- AC-5 — `compat run --prompt-profile <p>` is checked with the other flags: not `guided`/`lean`, or no `H` among the levels, refuses with `compat_bad_flag` before any run. At `H`, after the integration and before the commit of the level, `prompt_profile: <p>` is appended to the copy's `harness.config.yaml` when `p` is `lean` (guided is the default and writes nothing). Every run at `H` records `promptProfile`.
- AC-6 — `profileRows(runs)` groups the valid and invalid runs at `H` by task, tool, model, level and profile (`guided` when absent) and gives runs, passed, pass rate, median attempts, median tokens in and out, cost per run (the mean of the runs' API-equivalent costs, null when any is unknown) and median seconds. `matrixMarkdown` adds a `## Prompt profiles` table when there is a row; `report --json` gives `profiles`. `rowsOf` splits a model's runs by profile: a `lean` row carries `profile: "lean"` and its model cell reads `sonnet (lean prompt)`; the guided row is as today.
- AC-7 — the harness report's line `measured spend` reads `API-equivalent cost`; the matrix's cost column reads `API-equivalent cost per delivered requirement`, and the profiles table's `API-equivalent cost per run`.
- AC-8 — `sessionOf` records `cacheRead`/`cacheWrite` (Claude's cache_read/cache_creation tokens, Codex's cached_input_tokens, OpenCode's cache read/write), counted inside `tokensIn` as before; a run keeps them. `apiCost(run, prices)` is the stated cost when there is one, else `(in − cacheRead − cacheWrite)·input + cacheRead·cacheRead$ + cacheWrite·cacheWrite$ + out·output`, per million, when the model is priced, else null. The report reads `.specgate/prices.json` (an unreadable or absent file is no table) and gives every run its API-equivalent cost before the cells are made (`pricedRuns`), so the matrix, the cheapest-model table and the profiles table all use it.

## Channels

None: `harness.config.yaml` gains a key, `.specgate/prices.json` is optional, records stay under `.specgate/compat/`.

## Decisions

- The profile changes only the agent's implementing prompt: review and adversary prompts (#596) keep theirs, and the harness's own stage rules stay as they are (#599 changes them).
- The team's own text outside Specgate's block is kept under `lean`: it is the team's rules, not Specgate's explanation.
- The price table is per model, not per harness profile: the exam knows the model (`--model-<tool>`); the harness keeps its per-profile prices (REQ-509) and only its label changes.
- The default profile stays `guided` until the exam's results decide otherwise (#591).
