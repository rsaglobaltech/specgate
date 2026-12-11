# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-890 — The gate's policy can be stricter on some branches

The system SHALL read, under `branches:` in `.specgate/gate.yaml`, a mapping from a branch name or pattern — `*` standing for any characters but `/`, `**` for any — to a `preset`, `rules:` and `enforce_from`, and SHALL judge the gate by the first entry, in the file's order, that matches the branch: its preset with its rules over it when it names a preset, else the file's own rules with its rules over them, and its `enforce_from` when it gives one; SHALL take as the branch, for a pull request in GitHub Actions, the branch it merges into (`GITHUB_BASE_REF`), else `GITHUB_REF_NAME`, else the branch `git` has checked out; SHALL say, in `check`'s `Policy` line and in a `gate_policy_branch` note of `validate --strict`, the branch and the entry that matched, or that none did; and SHALL report an entry that names an unknown key, preset, rule or level, or that is not a mapping, as a problem of the policy with its fix.

#### Scenario: SCN-890a — A pull request into main is judged by main's policy

- GIVEN a project where REQ-002 is Implemented with no test naming it, and a gate.yaml with `preset: strict`, `rules: { tdd: warning }` and `branches:` giving `main` `preset: strict`
- WHEN the developer runs `specgate validate . --strict` with `GITHUB_BASE_REF=main` and `GITHUB_REF_NAME=7/merge`
- THEN it exits 1 on `strict_tdd_1`, and says the policy is the one of branch `main`

#### Scenario: SCN-890b — A feature branch keeps the file's policy

- GIVEN the same project, with `release/*` as a second entry
- WHEN the developer runs `specgate validate . --strict` with `GITHUB_REF_NAME=feat/cancel`, and with `GITHUB_REF_NAME=release/1.10`
- THEN the first exits 0, reporting `strict_tdd_1` as a warning and saying no entry of `branches:` matches `feat/cancel`, and the second exits 1 under `release/*`

#### Scenario: SCN-890c — A branch entry that cannot be read

- GIVEN a gate.yaml whose `branches:` gives `main` `preset: lax` and `speed: fast`
- WHEN the developer runs `specgate validate . --strict`
- THEN it exits 1 with `gate_policy_invalid`, naming `branches.main`, `lax` and `speed`

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-890.feature actor=Developer kind=functional -->

### Requirement: REQ-891 — A finding is waived by name, with a reason, an owner and an expiry

The system SHALL read, under `waivers:` in `.specgate/gate.yaml`, a list of waivers, each naming a `rule` of `validate --strict` — `tdd`, `scenarios`, `requirements`, `links`, `coverage`, `use_cases` or `state_machines` — or a finding's `code`, a `requirement` or a `file`, a `reason`, an `owner` and an `expires` date; SHALL, under `validate --strict` and `check`, report a finding of those rules that a waiver matches as `gate_finding_waived` — a warning with the finding, the reason, the owner and the expiry — and not fail on it, through the expiry date; SHALL, from the day after, fail the gate with `gate_waiver_expired` naming the waiver, its owner and its date; and SHALL report a waiver missing its reason, owner or expiry, with a date that is not one, naming neither a rule nor a code or neither a requirement nor a file, or with an unknown key or rule, as a problem of the policy with its fix.

#### Scenario: SCN-891a — A waived finding does not fail the gate

- GIVEN a project where REQ-002 is Implemented with no test naming it, and a waiver of rule `tdd` for REQ-002 with reason `legacy import`, owner `ana` and expiry 2027-01-31
- WHEN the developer runs `specgate validate . --strict` on 2026-12-10
- THEN it exits 0 and reports `gate_finding_waived` naming REQ-002, `legacy import`, `ana` and 2027-01-31

#### Scenario: SCN-891b — An expired waiver fails the gate

- GIVEN the same waiver
- WHEN the developer runs `specgate validate . --strict` on 2027-02-01
- THEN it exits 1 with `gate_waiver_expired` naming the waiver of `tdd` for REQ-002, `ana` and 2027-01-31

#### Scenario: SCN-891c — A waiver with no owner

- GIVEN a waiver of rule `tdd` for REQ-002 with a reason and an expiry and no owner
- WHEN the developer runs `specgate validate . --strict`
- THEN it exits 1 with `gate_policy_invalid`, naming the first waiver and its missing `owner`

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-891.feature actor=Developer kind=functional -->

### Requirement: REQ-892 — The gate's findings as GitHub annotations and SARIF

The system SHALL, on `specgate check --sarif <file>`, write every finding of the gate's stages, pass or fail, to the file as SARIF 2.1.0 — one run of the tool `specgate` with a rule per finding code, each result with its rule, its level (`error`, `warning` or `note`), its message and a location: the finding's file and line, else the spec line of the requirement it names, else `.specgate/gate.yaml` — a waived finding carrying a suppression with its justification; and SHALL, on `specgate check --ci` with `GITHUB_ACTIONS=true` and without `--json`, print each error as an `::error` annotation and each warning as a `::warning` one, titled with its code, with the file and line when it has them.

#### Scenario: SCN-892a — A failed gate written as SARIF

- GIVEN a project where REQ-002 is Implemented with no test naming it, and no gate.yaml
- WHEN the developer runs `specgate check --sarif gate.sarif`
- THEN it exits 1, and gate.sarif is SARIF 2.1.0 with one run of `specgate`, a result of rule `strict_tdd_1` at level `error`, and every result with a message and a location

#### Scenario: SCN-892b — Annotations in GitHub Actions

- GIVEN the same project
- WHEN the developer runs `specgate check --ci` with `GITHUB_ACTIONS=true`
- THEN it exits 1 and prints `::error` annotations, one for `strict_tdd_1` with `title=strict_tdd_1`

#### Scenario: SCN-892c — A waived finding is suppressed in SARIF

- GIVEN the same project with a waiver of rule `tdd` for REQ-002 that has not expired
- WHEN the developer runs `specgate check --sarif gate.sarif`
- THEN it exits 0, and gate.sarif has a result of rule `gate_finding_waived` with a suppression whose justification names the reason

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-892.feature actor=Developer kind=functional -->
