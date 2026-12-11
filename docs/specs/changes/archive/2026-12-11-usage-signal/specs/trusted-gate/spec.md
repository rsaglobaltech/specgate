# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-885 — The gate policy reads `usage_signal`

The system SHALL accept in `.specgate/gate.yaml` a `usage_signal:` mapping with `required:` (`true` or `warn`), `calls:` (a non-empty list of the calls that emit a usage event, such as `posthog.capture(`) and `paths:` (a non-empty list of globs where the code is); SHALL report any other key, a missing or empty list, or another `required:` value as a problem of the policy with the value to write; SHALL, with no `usage_signal:`, check no usage signal under every preset, `strict` included; and SHALL write in the file `specgate init` creates a commented `usage_signal:` example that says what it does.

> Asked on 2026-12-01 (issue #572): a team that names its analytics events after its scenarios wants the gate to check that each delivered behaviour ships with its event; the rule stays opt-in because it needs `calls` and `paths` before a finding can be acted on.

#### Scenario: SCN-885a — Off unless written

- GIVEN a project with `.specgate/gate.yaml` saying `preset: strict` and no `usage_signal:`, and a delivered scenario no call names
- WHEN `specgate validate . --strict --json` runs
- THEN it passes, and no finding has a code starting with `usage_signal`

#### Scenario: SCN-885b — A value the policy does not know

- GIVEN `.specgate/gate.yaml` with `usage_signal:` whose `required:` is `maybe` and that has no `calls:`
- WHEN the policy is read
- THEN it has the problems "usage_signal.required `maybe` is not true or warn" and "usage_signal.calls is not a list of calls", each with its fix

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-885.feature actor=Developer kind=functional -->

### Requirement: REQ-886 — A delivered scenario's usage signal is found by its id

The system SHALL, when `usage_signal:` is set and the gate judges the specification, give each delivered scenario (its row Implemented, Verified or Released, or being delivered) a usage signal when a source file under `paths:` that is not a test file — a test file as the derived matrix means it — holds one of `calls:` whose arguments name the scenario's id; SHALL, when no call names the scenario but one names its requirement's id, give the scenario that call and say it is shared by the requirement's scenarios; and SHALL report each signal found with the scenario, the file and the line of the call.

#### Scenario: SCN-886a — The scenario's own call

- GIVEN `usage_signal:` with `calls: ["analytics.track("]` and `paths: ["src/**"]`, delivered SCN-001a, and `src/checkout.js` whose line 3 is `analytics.track("SCN-001a", { plan });`
- WHEN `specgate validate . --strict --json` runs
- THEN it passes with `usage_signal_found` for SCN-001a, file `src/checkout.js`, line 3

#### Scenario: SCN-886b — A call in a test file does not count

- GIVEN the same policy, delivered SCN-001a, and `analytics.track("SCN-001a")` only in `src/checkout.test.js`
- WHEN `specgate validate . --strict --json` runs
- THEN SCN-001a has no usage signal

#### Scenario: SCN-886c — The requirement's id covers its scenarios, shared

- GIVEN the same policy, delivered SCN-001a and SCN-001b of REQ-001, and `src/checkout.js` with `analytics.track("checkout", { req: "REQ-001" })` on line 5
- WHEN `specgate validate . --strict --json` runs
- THEN both scenarios have `usage_signal_shared` at `src/checkout.js` line 5, each saying it shares REQ-001's signal

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-886.feature actor=Developer kind=functional -->

### Requirement: REQ-887 — A usage call is read as code

The system SHALL match a call of `calls:` with its arguments up to the parenthesis that closes it, across line breaks; SHALL read `?.` in the code as `.`, so `posthog?.capture(` matches `posthog.capture(`; SHALL not count a call written inside a comment (`//`, `/* … */`, `#`) or inside a string, while an id inside the call's string arguments still counts; and SHALL report the line where the call starts.

#### Scenario: SCN-887a — Split across lines, with optional chaining

- GIVEN `calls: ["posthog.capture("]`, and `src/save.ts` whose lines 4 to 7 are `posthog?.capture(`, `  "note_saved",`, `  { scenario: "SCN-001a" },`, `);`
- WHEN the usage signals are found
- THEN SCN-001a's signal is `src/save.ts` line 4

#### Scenario: SCN-887b — Not in a comment, not in a string

- GIVEN `calls: ["analytics.track("]`, and `src/a.js` holding `// analytics.track("SCN-001a")` and `const doc = 'analytics.track("SCN-001a")';` and nothing else
- WHEN the usage signals are found
- THEN SCN-001a has no usage signal

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-887.feature actor=Developer kind=functional -->

### Requirement: REQ-888 — A delivered scenario with no usage signal fails or warns

The system SHALL, for a delivered scenario with no usage signal and no `@no-usage-signal` tag, report `usage_signal_missing` naming the scenario, its requirement, the calls and the paths searched, with a fix that says to emit one of the calls naming the scenario's id in its code; SHALL fail the gate with it under `required: true`, and report it as a warning and pass under `required: warn` or before the policy's `enforce_from` date; and SHALL report one `usage_signal_summary` with how many scenarios have a signal, share one, are exempt and miss one.

#### Scenario: SCN-888a — Required: the gate fails

- GIVEN `usage_signal:` with `required: true`, `calls: ["analytics.track("]`, `paths: ["src/**"]`, and delivered SCN-001a that no call names
- WHEN `specgate validate . --strict --json` runs
- THEN it exits 1 with the error `usage_signal_missing` for SCN-001a, whose message names `analytics.track(` and `src/**`

#### Scenario: SCN-888b — Warn: reported, the gate passes

- GIVEN the same project with `required: warn`
- WHEN `specgate validate . --strict --json` runs
- THEN it exits 0 with the warning `usage_signal_missing` for SCN-001a and a `usage_signal_summary` counting one missing

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-888.feature actor=Developer kind=functional -->

### Requirement: REQ-889 — `@no-usage-signal` exempts a scenario, listed with its reason

The system SHALL not require a usage signal of a scenario whose feature file tags it `@no-usage-signal`; SHALL list it as `usage_signal_exempt` with the reason its description gives — the lines between the scenario's title and its first step — and its feature file; and SHALL report `usage_signal_exempt_no_reason` as a warning when it gives none.

#### Scenario: SCN-889a — Exempt, with its reason

- GIVEN `usage_signal:` with `required: true`, and delivered SCN-001a tagged `@no-usage-signal` whose description is `An internal rule: nothing a person does.`
- WHEN `specgate validate . --strict --json` runs
- THEN it passes, with `usage_signal_exempt` for SCN-001a whose message holds that reason

#### Scenario: SCN-889b — Exempt without a reason

- GIVEN the same project, the scenario with no description
- WHEN `specgate validate . --strict --json` runs
- THEN it passes, with the warning `usage_signal_exempt_no_reason` for SCN-001a

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-889.feature actor=Developer kind=functional -->
