# Design: gate-policy-waivers

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/lib/gate-policy.ts`: `parseGatePolicy` reads `branches:` and `waivers:` beside the keys it read; `readGatePolicy` resolves the branch only when the file has `branches:`; `describePolicy` names the branch. The known keys move to one list, `POLICY_KEYS`.
- `scripts/lib/gate-branch.ts` (new): `gateBranch(projectDir, env)` — the branch and where it came from; `branchMatches(pattern, name)`.
- `scripts/lib/gate-waivers.ts` (new): `parseWaivers`, `waiverFor(waivers, rule, finding)`, `expiredWaivers`, `waivedFinding`, `describeWaiver`.
- `scripts/lib/sarif.ts` (new): `toSarif(findings, opts)` and `githubAnnotations(findings)`.
- `scripts/cli/commands/quality/ValidateSpecsCommand.ts`: `reportOnly(rule, findings)` becomes `judge(rule, findings)`, which waives, then reports a `warning` rule, and returns what still fails; the expired waivers and the branch note under `--strict`.
- `scripts/cli/commands/quality/CheckCommand.ts`: `--sarif <file>`; the findings of every stage written as SARIF and, under GitHub Actions with `--ci`, as annotations, before the pass or the failure is answered.

## Mechanisms

- AC-1 — `branches:` is a block mapping (YamlLite reads no flow mappings; a `{ … }` value is reported with the block form as its fix). A key's quotes are dropped. `*` is `[^/]*`, `**` is `.*`, everything else literal. The first entry in the file's order that matches wins: the order a person wrote is the order they meant. An entry with `preset:` starts from that preset — `main: { preset: strict }` means the strict gate, not the file's relaxations under a new name; without one it starts from the file's rules. Every entry is checked, whether it matches or not, so a typo in `release/*` is found on a feature branch.
- AC-2 — `GITHUB_BASE_REF` (set only on `pull_request` events) wins: a pull request's gate guards what enters its target, so a PR into `main` meets `main`'s policy whatever the head branch is called; `GITHUB_REF_NAME` on a pull request is `<n>/merge`, which names no branch. Then `GITHUB_REF_NAME` (a push), then `git rev-parse --abbrev-ref HEAD` (`HEAD`, detached, is no branch). No branch: the file's policy, said so.
- AC-3 — `describePolicy` appends `branch main → main` or `branch feat/x, no entry of branches: matches`; `check` prints it on its `Policy` line; `validate --strict` adds a `gate_policy_branch` info note and prints the same line, only when the file has `branches:`.
- AC-4 — Waivers apply where a rule's findings are judged in `validate --strict`: the seven rule families that go through `judge`. A waiver matches a finding when its `rule` is the family's or its `code` is the finding's, and its `requirement` is the finding's target or a word of its message, and its `file` (a glob) is the finding's file; both when both are given. A waived finding becomes `gate_finding_waived`, a warning with the original code, message, target and file, the reason, the owner and the expiry. `check` reads validate's findings, so it inherits them, and prints them under the stage as it does `gate_rule_reported`.
- AC-5 — `expires` is the last day the waiver holds: `today() > expires` is expired. `today()` already honours `SPECGATE_TODAY`. Each expired waiver is a `gate_waiver_expired` error of `validate --strict`, before any rule runs, whether a finding matches it or not — a waiver nobody renews is a decision nobody made.
- AC-6 — `parseWaivers` adds one problem per missing or wrong field, `waivers[1]` counting from 1; the existing `gate_policy_invalid` lists them with their fixes.
- AC-7 — `check --sarif <file>` collects the findings of `gate.list()` and the verdicts, de-duplicated by code, message and file; `toSarif` writes `version: "2.1.0"`, `$schema`, one run, `tool.driver` with name, version, informationUri and one rule per code, and results with `ruleId`, `level` (error, warning, note), `message.text` and `locations`. A finding with no file is placed on its requirement's `### Requirement:` line in a capability spec when it names one, else on `.specgate/gate.yaml` — GitHub code scanning refuses a result with no location. `gate_finding_waived` results carry `suppressions: [{ kind: "external", justification }]`. Written on pass and on fail, before the answer.
- AC-8 — `githubAnnotations` writes `::error file=…,line=…,title=<code>::<message>` with GitHub's escaping (`%`, CR, LF; and `:` `,` in properties); info and waived findings are not annotated. Only with `--ci`, `GITHUB_ACTIONS=true` and without `--json`, where stdout must stay JSON.
- AC-9 — No `branches:`: no git call, no note, the same description. No `waivers:`: `judge` is `reportOnly`.

## Channels

None. The SARIF file is for `github/codeql-action/upload-sarif`; nothing is sent from the CLI.

## Decisions

- Unknown keys of gate.yaml stay a problem (REQ-604): `branches` and `waivers` join the list. Parallel work adding keys adds them to the same list.
- Waivers cover the specification's rules for now; check's own stages (ids, quality, controls, scope, acceptance) are not waivable, and a waiver naming them is a problem saying so. Extending is the same `judge` at those stages.
- A waived finding is its own code, `gate_finding_waived`, rather than the original code at a lower severity: a reader of `--json` or SARIF can tell waived from relaxed.
- `check --ci` alone writes no SARIF file: a file appears only where it is asked for.
