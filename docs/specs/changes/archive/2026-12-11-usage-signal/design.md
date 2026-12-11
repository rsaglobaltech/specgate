# Design: usage-signal

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/core/src/domain/UsageSignal.ts` (new, pure) — finds the calls in a file's text and judges each delivered scenario: found, shared (by its requirement's id), exempt, exempt with no reason, or missing. Returns the outcomes and their diagnostics.
- `packages/core/src/domain/CodeComments.ts` — `codeAndText(file, source)`: one pass of the lexer `withoutCodeComments` already uses, returning the text with comments blanked and the code with comments and strings blanked, positions and lines kept.
- `packages/core/src/infrastructure/DerivedMatrixSources.ts` — `readCodeFiles(projectDir)`: the same walk and the same `isTestFile` and gate-tooling exclusions the derived matrix uses for its code column, so "a test file" means one thing.
- `scripts/lib/gate-policy.ts` — reads `usage_signal:` into `GatePolicy.usageSignal`, with its problems; `gatePolicyTemplate` writes a commented example.
- `scripts/cli/commands/quality/ValidateSpecsCommand.ts` — under `--strict`, after the matrix checks, runs the rule on the matrix rows and the feature files, and reports.
- `scripts/cli/commands/quality/CheckCommand.ts` — shows `usage_signal_missing` and the summary under the validate stage when the rule is set, as it shows `gate_rule_reported`.

## Mechanisms

- AC-1 — `usage_signal` is not one of `RULES`, so no preset turns it on; absent from the file, `GatePolicy.usageSignal` is undefined and validate does nothing. Problems join `policy.problems`, which validate already fails on with `gate_policy_invalid`.
- AC-2 — delivered rows are the matrix's rows whose status is in `RequirementPlan.DONE_STATUSES`, or whose requirement is `--delivering`; a row whose scenario has no test is Draft in a derived matrix and so not judged. Files: `readCodeFiles` filtered by `matchesGlob` over `paths`. A call matches when its arguments name the id as a whole token (the matrix's own `mentions` rule).
- AC-3 — a scenario with no call naming its id takes the first call naming its requirement's id: `usage_signal_shared`.
- AC-4 — each call is turned into a pattern over the code view: whitespace allowed around `.` and before `(`, `?.` read as `.`, a word boundary before it. Found in the code view (comments and strings blanked), its arguments run to the matching `)` counted in the code view and are read in the text view (comments blanked, strings kept), so an id in a string argument counts and a call in a string does not. The line is that of the call's first character.
- AC-5 — `usage_signal_missing` is an error under `required: true`, a warning under `warn` or while `notEnforcedYet(policy)`. Its `target` is the scenario, its `file` the first file of the requirement's code column under `paths` when it has one. An error ends validate with exit 1 as the other checks do; a warning joins the notes.
- AC-6 — the scenario's tags and description come from `parseGherkin` on the row's feature file: description = the non-empty lines between the scenario's line and its first step.
- AC-7 — every outcome is a diagnostic: `usage_signal_found`, `usage_signal_shared`, `usage_signal_exempt` (info), `usage_signal_exempt_no_reason` (warning), `usage_signal_missing` (error or warning), `usage_signal_summary` (info). They travel in validate's `status` and so in check's validate stage. Text output prints the summary, the exempt and the missing ones; each found signal only in JSON.

## Channels

- `validate --strict [--json]` and `check [--json]`: the diagnostics above. No new command, flag or exit code.

## Decisions

- Not a `rules:` level: the rule has no meaning without `calls` and `paths`, so it is a mapping of its own, opt-in under every preset (decided in #572).
- No per-language parser: specgate has no runtime dependencies. The lexer is the one `link: strict` uses (REQ-800).
- No matrix column in this slice: the derived matrix's Markdown shape is read by specgate-studio and compared byte for byte by `validate`; the file and line of each signal are in the JSON instead. The column and the harness prompt line are left for a follow-up.
