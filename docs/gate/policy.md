# Configure the gate

Not every team wants every rule to fail a pull request on day one. At the end
of this page your repository says what its gate requires — rule by rule,
fail, report or skip — and the gate applies it the same on a laptop and in
every CI, with a date from which the errors count.

**You need:** the gate running ([The gate](index.md)).

## The policy file

`.specgate/gate.yaml`, committed with the code. `specgate init` and
`specgate adopt` write it with the `standard` preset:

```yaml
preset: standard
rules:
  tdd: error
  scenarios: error
  requirements: error
  links: error
  coverage: warning
  ids: error
  quality: error
  use_cases: warning
  state_machines: error
  scope: warning
  controls: weakened
  acceptance: error
# enforce_from: 2026-12-31
# bdd: required
# link: strict
# evidence: required
# usage_signal: ...   # off unless written: usage-signal.md
```

Each rule is at one of these levels:

| Level | The gate |
| --- | --- |
| `error` | fails on the rule's findings |
| `warning` | reports them, with `gate_rule_reported`, and passes |
| `off` | does not run the rule |
| `weakened` | of `controls` only: fails for a change that lets more pass, reports the rest |

**No file is the `strict` preset**, which is what `validate --strict` always
meant: every rule `error` except `use_cases`, which is a warning in `strict`
too. A project that never writes a policy keeps the gate
it had.

## The rules

| Rule | Fails on | Flag |
| --- | --- | --- |
| `tdd` | A delivered requirement with no test that names it | `--strict-tdd` |
| `scenarios` | A scenario that cannot fail: placeholders, lower-case keywords, no steps | `--strict-scenarios` |
| `requirements` | A requirement with no obligation, or still the sentence Specgate wrote | `--strict-requirements` |
| `links` | A path the matrix declares that does not exist | `--strict-links` |
| `coverage` | A scenario of a declared feature file that no test names | `--strict-coverage` |
| `ids` | A requirement id that means something else on the base branch | — |
| `quality` | The quality checks of `harness.config.yaml` | — |
| `use_cases` | A requirement that names no use case of `docs/specs/use-cases.md`, or a use case nothing delivers | `--strict-use-cases` |
| `state_machines` | A state machine of `docs/specs/state-machines/` with no start, a state or requirement that does not exist, or a forbidden transition | — |
| `scope` | A new source file that the design of an approved change does not name, where a design names files | — |
| `controls` | A delivered requirement, or a control, that the branch changes without an approved change ([below](#what-a-branch-may-not-change-alone)) | — |
| `acceptance` | An acceptance test a person approved that is not as it was approved, or does not pass with `acceptance_cmd` | — |

`coverage` as a warning is for what was delivered before. A requirement being
delivered must have every scenario proved: `apply` refuses it otherwise, and
`check --base` fails for the ones the branch delivers, unless `coverage` is
`off`. A skipped test proves nothing under any rule.

An individual flag always fails on its rule, whatever the policy says: a CI
file that runs `validate --strict-tdd` keeps meaning what it meant.

## The presets

| Rule | `minimal` | `standard` | `strict` |
| --- | --- | --- | --- |
| `tdd` | error | error | error |
| `scenarios` | error | error | error |
| `requirements` | warning | error | error |
| `links` | error | error | error |
| `coverage` | off | warning | error |
| `ids` | warning | error | error |
| `quality` | warning | error | error |
| `use_cases` | off | warning | warning |
| `state_machines` | warning | error | error |
| `scope` | warning | warning | error |
| `controls` | warning | weakened | error |
| `acceptance` | warning | error | error |

`minimal` fails on what leaves a requirement unproven and reports the rest:
a team adopting the gate. `standard` reports coverage, which is a name match
rather than a run of the suite, and new files outside the design (`scope`).
`use_cases` stays a warning until a project's catalog is written. `controls`
in `standard` stops what lets more pass and reports what the work itself often
needs, such as a path alias in the test runner's configuration. `state_machines`, `scope` and
`acceptance` say nothing in a project with no state machines, no approved
design that names files, or no sealed acceptance tests. `scope` judges only the
files git sees as new — untracked, or added and not yet committed: once a file
is committed, `scope` no longer names it, so run `check` before you commit.
`rules:` overrides any rule of the preset.

**Changing `preset:` alone relaxes nothing that `init` wrote.** `specgate init`
writes every rule out in full under `rules:`, and a rule written there wins
over the preset. To move to `minimal`, delete the `rules:` lines you want the
preset to decide, or set each rule to the level you want.

## What a branch may not change alone

`check --base` compares the branch with where it left its base and, by the
rule `controls`, names each change to:

- **a delivered requirement** — its title, text or scenarios, in the
  specification or in `features/` (`contract_changed_on_branch`);
- **the controls** (`controls_changed_on_branch`) — the guard, this policy,
  evidence; the commands, checks and thresholds of `harness.config.yaml`; the
  debt accepted in a baseline; how the tests run: the test script, the
  runner's configuration, `node-options` in `.npmrc`; and the gate in the CI.

Under `weakened` these fail, and the rest is reported:

- a requirement, its text or a scenario gone, or its id given a new meaning;
- the guard switched off, a rule lowered, `enforce_from` moved later, an
  approver added, evidence removed;
- a check or a command removed, a threshold turned down, a secret accepted as
  debt;
- a test script that runs nothing, or an option that leaves tests out;
- a gate that no longer stops the CI: `continue-on-error`, `allow_failure`,
  `catchError`, `|| true`, a condition never met, or no gate at all. That job
  goes on by design, so in the CI itself you may only read it in the log: make
  the CI files code-owned too.

**An approved change of the branch allows it.** For a requirement, the change
modifies or removes it and, once archived, the specification says what its
delta says. For a control, its delta or its design names the file: it is then
reported, not failed.

The level is the one the policy has on the base, so a branch cannot lower the
rule that judges it; and a base with no `.specgate/gate.yaml` has nothing to
compare. A project whose file says `controls: warning` keeps it:
`specgate config set gate.rules.controls weakened` moves it.

Specgate reads the settings, not what they do: a test runner's configuration
that leaves tests out in a way it does not know is reported, not failed.

## The other keys

| Key | What it does |
| --- | --- |
| `preset` | `minimal`, `standard` or `strict`; `strict` when it is missing |
| `rules` | One level per rule, over the preset's |
| `enforce_from` | A date, `YYYY-MM-DD`: until then every `error` is a warning (below) |
| `bdd: required` | The scenarios are executable: the gate runs them with `bdd_cmd` of `harness.config.yaml` (the Scenarios stage). `specgate init` writes it when the project has a runner for its feature files; otherwise `specgate migrate bdd`, which also tags an adopted project's baseline scenario `@skip`: no step runs it, the test command keeps it (`bdd_baseline_runs` until then) |
| `link: strict` | A test links a requirement, or a scenario, only where it names the id outside a comment: in a test's name, a tag, a string or the code. A comment saying `// REQ-007` no longer makes the file REQ-007's test, and `apply` says so when it refuses. `test=` in the trace still links. Without it, or with `link: mention`, any mention links |
| `evidence: required` | `specgate archive` refuses a change with a requirement delivered with no before (`archive_no_before`); `--force` archives it as it is. Without it, or with `evidence: optional`, the archive names that requirement and goes on. Either way, when the scenarios run, `archive` writes the change's `EVIDENCE.md` ([Evidence before and after](../evidence.md)) |
| `usage_signal` | Each delivered scenario ships with a usage event named after it: `required: true` or `warn`, the `calls:` that emit one, the `paths:` of the code. Off under every preset until written ([Usage signals](usage-signal.md)) |
| `trust` | Each module's trust level, 1 to 5, for the harness: `trust: { payments: 2, catalog: 4 }`. Each key must be a capability under `docs/specs/capabilities/`; any other fails the gate (`payments is not a capability of this project`). `specgate trust` shows what each module has earned. A project with no `trust:` is untouched |
| `branches` | A stricter policy per branch or pattern (below) |
| `waivers` | Findings accepted by name, with a reason, an owner and an expiry (below) |

| `approval` | Who may approve a change, checked in a pull request's CI: `approval: { via: github_review, approvers: [ana, luis] }` (below). A project with no `approval:` is untouched |

Any other key fails the gate: on the terminal `check` names the key
(`` `foo` is not a key of the gate policy ``) and fails with
`check_validate_failed`; with `--json`, the finding is `gate_policy_invalid`.

## Approvals a reviewer backs

`change approve` wants a terminal, and the studio its own page; a process that
lies on purpose can fake both. With `approval:`, an approval counts in CI only
when a listed approver approved, on GitHub, the pull request that carries it:
the agent can write `approvals.json`, it cannot review with your account.

```yaml
approval:
  via: github_review
  approvers: [ana, luis]   # GitHub logins
```

`check` takes as carried each change whose approval the branch adds or
changes against the merge base, one archived on the branch included; an
approval already on the base is not asked again. In the pull request's CI
(`on: pull_request`, with `GITHUB_TOKEN` and `permissions: pull-requests: read`)
it reads the reviews; each approver's last review that approves, requests
changes or is dismissed decides.

| Finding | When | The gate |
| --- | --- | --- |
| `approval_review_missing` | No listed approver approved the pull request; names the change and who may | fails |
| `approval_review_unavailable` | In a pull request, no token, or GitHub refused | fails |
| `approval_review_not_checked` | No pull request: a laptop, or the push to main after the merge | warns, passes |

Make it a required check, and turn on "Dismiss stale pull request approvals"
in the branch protection if a review must cover the last commit.

## Tighten it on a date

```yaml
preset: strict
enforce_from: 2026-12-15
```

Until that date every `error` is reported as a warning, and the gate says
until when. On the date, the errors fail it. The team sees exactly what will
fail, for as long as it needs to fix it, and nobody has to remember to edit
the CI file.

## A stricter policy per branch

Relaxed on feature branches, strict where the code ships:

```yaml
preset: standard
rules:
  coverage: off
branches:
  main:
    preset: strict
  "release/*":
    preset: strict
    enforce_from: 2027-01-15
```

Each entry takes `preset`, `rules` and `enforce_from`. The first entry, in
the file's order, that matches the branch applies. An entry with `preset:`
starts from that preset — `main` above is the whole `strict` gate, coverage
included; an entry without one starts from the file's own rules and changes
the ones it lists. In a pattern, `*` is any characters but `/`
(`release/*` matches `release/1.10`, not `release/1.10/hotfix`) and `**` is
any characters.

**Which branch.** In GitHub Actions, a pull request is judged by the branch
it merges into (`GITHUB_BASE_REF`): a pull request into `main` meets `main`'s
policy, whatever its own branch is called. Otherwise the branch the run is on
(`GITHUB_REF_NAME`), and on a laptop the branch git has checked out. Every
entry is checked on every branch, so a typo in `release/*` fails the gate on
a feature branch too, as `gate_policy_invalid`. YAML's `{ … }` form is not
read here: write each entry as an indented block.

## Waive one finding

When the team decides to live with one finding for a while, it says so by
name instead of lowering the whole rule:

```yaml
waivers:
  - rule: tdd                 # or code: strict_tdd_1
    requirement: REQ-003      # or file: src/legacy/** (both: both must match)
    reason: legacy import; tests come with the rewrite
    owner: ana
    expires: 2027-01-31       # the last day it holds
```

A finding it matches is reported as `gate_finding_waived` — the finding, the
reason, the owner and the date — and does not fail the gate. From the day
after `expires`, the waiver itself fails the gate with `gate_waiver_expired`,
whether a finding still matches it or not: renew it, with a new date and the
reason it still holds, or fix the finding and remove it.

A waiver names a `rule` or a `code`, a `requirement` or a `file`, and all
three of `reason`, `owner` and `expires`; one that does not fails the gate
with `gate_policy_invalid`, naming it (`waivers[2]: has no owner`). Waivers
cover the rules of `validate --strict` — `tdd`, `scenarios`, `requirements`,
`links`, `coverage`, `use_cases`, `state_machines`; the stages of `check`
(`ids`, `quality`, `controls`, `scope`, `acceptance`) are set by their level.
Unlike a [baseline](baselines.md), which accepts today's findings in bulk, a
waiver has a name, a reason and an end.

## Change it without opening the file

```bash
specgate config set gate.preset minimal
specgate config set gate.rules.coverage off
specgate config set gate.enforce_from 2026-12-15
```

A value the policy could not read is refused before the file is written,
with `config_value_invalid` and the values to use. `specgate config keys`
lists the keys.

## What the gate says

`check` names the policy in force and what it relaxes, under its header:

```text
  ·  Policy         .specgate/gate.yaml (strict): tdd warning
  ✔  Specification   validate --strict
  ▲  1 tdd finding(s) reported, not failed: .specgate/gate.yaml sets tdd to warning.
```

With `--json`, the reported findings are in `status` as warnings, each with
its own code, plus one `gate_rule_reported` per rule. A policy that cannot be
read fails the gate with `gate_policy_invalid` and every problem in it.

With `branches:`, the line names the branch and the entry that applied, and
`validate --strict` says the same in a `gate_policy_branch` note:

```text
  ·  Policy         .specgate/gate.yaml (strict, branch main → main)
  ·  Policy         .specgate/gate.yaml (standard, branch feat/cancel, no entry of branches: matches)
```

To see the findings on the pull request's lines and in code scanning, see
[In CI](ci.md#annotations-and-sarif).

## Next

- [Read a failure](failures.md)
- [In CI](ci.md)
