# Trusted Gate

## Purpose

A gate a team can trust: it never fails on text that is not a defect, two
branches cannot hand out the same requirement id unnoticed, the generated
matrix never blocks a merge, and the harness delivers a sequence of
requirements without wrapper scripts.

## Requirements

### Requirement: REQ-117 — Code and quotes in a step are not placeholders

The system SHALL ignore text inside backtick code spans when it looks for unfilled `<placeholder>` steps, and text inside code spans and double-quoted strings when it looks for vague steps, and SHALL keep flagging a placeholder or a vague word written in the step itself — a quoted `"<name>"` is still a placeholder.

#### Scenario: SCN-117a — A command in a step

- GIVEN a delivered requirement whose scenario reads "THEN the developer sees `agentkit verify` followed by a module name in angle brackets and `--level fast`", written as a code span
- WHEN the developer runs `specgate check`
- THEN no `scenario_placeholder_step` and no `vague_step` finding is reported for that step
- AND a step reading "GIVEN a customer named" followed by a bare angle-bracket placeholder still fails with `scenario_placeholder_step`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-117.feature kind=functional status=Implemented test=tests/unit/trust-gate.test.ts -->

### Requirement: REQ-118 — Only a requirement heading needs a matrix row

The system SHALL require a traceability row (TDD-3) only for a requirement declared by a heading or a requirement table row outside fenced code, and SHALL NOT require one for an id that is only mentioned in prose, a scenario, a code span or a fenced block.

#### Scenario: SCN-118a — An id mentioned in prose

- GIVEN a capability spec whose prose says "replaces REQ-003" inside a sentence and a fenced example that names REQ-002, neither declared by a heading in that spec
- WHEN the developer runs `specgate validate . --strict`
- THEN no TDD-3 finding names REQ-003 or REQ-002 for those mentions
- AND a `### Requirement: REQ-004` heading with no row still fails TDD-3

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-118.feature kind=business-rule status=Implemented test=tests/unit/trust-gate.test.ts -->

### Requirement: REQ-119 — Real specification shapes as a regression corpus

The system SHALL keep, as a test fixture, a project whose specification reproduces the shapes that produced false positives on a real project — a command with an angle-bracket argument in a code span, ids mentioned in prose, scenarios and fenced examples — and that `validate --strict` passes with no finding; and SHALL run the same test over every project directory listed in `SPECGATE_CORPUS`, so a maintainer can check private specifications without copying them into this repository.

#### Scenario: SCN-119a — The corpus stays green

- GIVEN the corpus fixture, and `SPECGATE_CORPUS` naming a second project that passes the gate
- WHEN the test suite runs `specgate validate --strict` on each
- THEN each exits 0 and reports no error and no warning

<!-- specgate:trace actor=Maintainer feature=features/trusted-gate/REQ-119.feature kind=non-functional status=Implemented test=tests/unit/trust-gate.test.ts -->

### Requirement: REQ-120 — An id taken on the base branch is refused before merge

The system SHALL, in `specgate check`, compare every requirement the branch declares — in capability specs and in open changes — with the requirements on the base branch, and SHALL fail with `id_taken_on_base` when an id this branch introduced — one absent where the branch and the base last met — exists on the base with a different title, naming both titles and the next free id; the base branch SHALL be the one REQ-920 finds; it SHALL skip the comparison, saying so, when there is no git repository or no base reference.

> Amended by one-base-branch: the base was found in four places with four orders (#619); in a gitflow project the ids were compared with `develop` and the quality checks with `main`.

#### Scenario: SCN-120a — Two branches, one id

- GIVEN a base branch `develop` whose capability spec declares REQ-003 "Export orders as CSV", and a branch whose open change adds REQ-003 "Refund an order"
- WHEN the developer runs `specgate check --base develop` on the branch
- THEN the gate fails with `id_taken_on_base`, the message names both titles, and the fix names the next id free on both sides
- AND the same requirement with the same title on both sides is not a collision

#### Scenario: SCN-120b — No base to compare with

- GIVEN a project with no git repository
- WHEN the developer runs `specgate check`
- THEN the gate does not fail for ids, and says the base comparison was skipped

#### Scenario: SCN-120c — A gitflow project compares with develop

- GIVEN a clone whose remote's default branch is `main`, an `alm.config.yaml` with `pr: base: develop`, and a `develop` branch that declares REQ-003 "Export orders as CSV"
- WHEN the developer runs `specgate check` with no `--base` on a branch whose open change adds REQ-003 "Refund an order"
- THEN the gate fails with `id_taken_on_base` and says the ids were compared with `develop`

#### Scenario: SCN-120d — A requirement the base changed is not an id taken

- GIVEN a branch started from `develop` when REQ-009 was "An owner's telephone is exactly 10 digits", and `develop` has since renamed REQ-009 "An owner's telephone is 10 digits, or an international number"
- WHEN the developer runs `specgate check` on the branch, which has not touched REQ-009
- THEN the gate does not fail with `id_taken_on_base` for REQ-009

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-120.feature kind=business-rule status=Implemented test=tests/unit/trust-gate.test.ts -->

### Requirement: REQ-121 — New ids skip the ranges open changes reserved

The system SHALL allocate the id of `specgate new` and `specgate req add` above every id an open change has reserved in its `req_range`, as `propose` already does.

#### Scenario: SCN-121a — A requirement added while a change is open

- GIVEN an open change that reserved REQ-002 to REQ-004, and no requirement above REQ-001 anywhere else
- WHEN the developer runs `specgate new "Totals are rounded half-up"`
- THEN the new requirement is REQ-005

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-121.feature kind=business-rule status=Implemented test=tests/unit/trust-gate.test.ts -->

### Requirement: REQ-122 — The generated matrix never blocks a merge

The system SHALL declare the generated `docs/specs/traceability.md` with git's built-in `union` merge in `.gitattributes` whenever it writes a generated matrix, so that two branches delivering different requirements merge without a conflict, and `specgate check` SHALL regenerate the matrix from its sources after such a merge.

#### Scenario: SCN-122a — Two branches deliver two requirements

- GIVEN a project with a generated matrix and two branches, each delivering a different requirement through `specgate apply`
- WHEN the second branch is merged with `git merge`
- THEN git reports no conflict, and `specgate check` on the result passes with both requirements Implemented in the matrix

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-122.feature kind=functional status=Implemented test=tests/unit/trust-gate.test.ts -->

### Requirement: REQ-123 — The harness installs dependencies without being told

The system SHALL, when `setup_cmd` is not configured, run in each new harness worktree the install command its lockfile implies — `npm ci`, `pnpm install --frozen-lockfile` or `yarn install --frozen-lockfile` — before the agent, and SHALL run nothing when `--setup-cmd none` is given or no lockfile is found.

#### Scenario: SCN-123a — A Node project with a lockfile

- GIVEN a project with `package-lock.json` and no `setup_cmd` in harness.config.yaml
- WHEN the developer runs `specgate harness run --dry-run`
- THEN the plan names `npm ci --silent --no-audit --no-fund` as the setup step of each worktree
- AND with `--setup-cmd none` it names no setup step

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-123.feature kind=functional status=Implemented test=tests/unit/trust-gate.test.ts -->

### Requirement: REQ-124 — Harness prompts never reach the base branch

The system SHALL keep the prompts the harness hands an agent on the requirement's own branch, where a reviewer reads them and `--resume` finds them, and SHALL leave them out of the merge commit `--chain` writes, so they never reach the branch it merges into.

#### Scenario: SCN-124a — A chained requirement's merge

- GIVEN a project whose harness delivers one requirement with `--chain`
- WHEN the developer lists the files the merge commit adds to the base branch
- THEN no file under `.specops/harness-prompts/` is among them, and the requirement's `harness/` branch still holds its prompt

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-124.feature kind=functional status=Implemented test=tests/unit/trust-gate.test.ts -->

### Requirement: REQ-125 — The agent knows which requirement it works on

The system SHALL set `SPECGATE_REQ` and `SPECGATE_ATTEMPT` in the environment of every agent the harness runs.

#### Scenario: SCN-125a — An agent reads its requirement

- GIVEN an agent command that writes the value of `SPECGATE_REQ` and `SPECGATE_ATTEMPT` to a file
- WHEN the harness runs it for REQ-002
- THEN the file reads `REQ-002 1`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-125.feature kind=functional status=Implemented test=tests/unit/trust-gate.test.ts -->

### Requirement: REQ-126 — A chain of requirements, each merged only on a green gate

The system SHALL, on `specgate harness run --chain`, deliver the requirements one at a time in order, cut each requirement's branch from the current head of the branch it runs on, merge a passing one into that branch with a merge commit, run the gate again on the merged result, undo the merge and stop when that gate fails, and stop at the first requirement that does not pass; without `--chain` the harness SHALL keep never merging.

#### Scenario: SCN-126a — Two requirements in a chain

- GIVEN a clean project on branch `develop` with two pending requirements and an agent that delivers both
- WHEN the developer runs `specgate harness run --chain`
- THEN `develop` gains two merge commits in order, the second requirement's branch was cut after the first merge, and `specgate check` passes on `develop`

#### Scenario: SCN-126b — The chain stops at the first failure

- GIVEN the same project and an agent that fails the first requirement's gate
- WHEN the developer runs `specgate harness run --chain`
- THEN `develop` is unchanged, the second requirement is reported as skipped, and the run exits 1

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-126.feature kind=functional status=Implemented test=tests/unit/trust-gate.test.ts -->

### Requirement: REQ-127 — The base is never left red by a chain

The system SHALL, when the gate on a merged result fails during `--chain`, restore the branch to the commit it had before that merge and report the requirement as failed at `post-merge gate`.

#### Scenario: SCN-127a — Green alone, red together

- GIVEN a chain whose second requirement passes on its own branch but breaks a test once merged
- WHEN the developer runs `specgate harness run --chain`
- THEN the branch ends at the first requirement's merge commit, and the second is reported failed at `post-merge gate`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-127.feature kind=business-rule status=Implemented test=tests/unit/trust-gate.test.ts -->

### Requirement: REQ-152 — New ids are free on every branch, not only this one

The system SHALL, when it reserves requirement ids for a new change (`propose`, `propose --from-brief`, `propose --from-ticket`, `new`, `req`) or numbers the first scenario of a draft, start above every `REQ-` and `SCN-` number used by a change on any local branch or remote-tracking branch of the repository, as well as above those of the working tree, so that two changes opened on two branches never mint the same id; and SHALL work as before outside a git repository.

#### Scenario: SCN-152a — Two tickets, two branches

- GIVEN a repository whose branch `feature/KAN-14-vehicle-type-catalog` holds a change reserving REQ-002 to REQ-005 with scenarios SCN-002 to SCN-006, and the developer is on `develop`, which has none of them
- WHEN the developer runs `specgate propose --from-ticket KAN-13.json --capability parking`
- THEN the change `kan-13-register-vehicle-entry` reserves ids from REQ-006 up, and its `DRAFTING.md` starts scenarios at SCN-007

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-152.feature kind=functional status=Implemented test=tests/unit/ticket-source.test.ts -->

### Requirement: REQ-160 — Two changes that rewrite the same requirement are reported

The system SHALL, on `specgate check` and when it reports on a change opened from a ticket, warn with `change_overlap` for every requirement that an open change in the working tree modifies or removes and that another open change — on the same branch, or on any local or remote-tracking branch not yet merged into the current one — also modifies or removes, naming the other change and its branch and saying how to resolve it; and SHALL say nothing about a branch whose tip is already part of the current branch, nor about the same change seen on its own pushed branch.

#### Scenario: SCN-160a — Two tickets rewrite REQ-012

- GIVEN a repository whose branch `feature/KAN-16-exit` holds an open change `kan-16-exit` that modifies REQ-012, and the developer is on `feature/KAN-13-entry`, whose open change `kan-13-entry` also modifies REQ-012
- WHEN the developer runs `specgate check`
- THEN it warns `change_overlap` for REQ-012, naming `kan-16-exit` and `feature/KAN-16-exit`

#### Scenario: SCN-160b — The other branch is already merged

- GIVEN the same two changes, where `feature/KAN-16-exit` has since been merged into `feature/KAN-13-entry`
- WHEN the developer runs `specgate check`
- THEN it does not warn `change_overlap` for `kan-16-exit`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-160.feature kind=functional status=Implemented test=tests/unit/change-overlap.test.ts -->

### Requirement: REQ-163 — A ticket's change sees the branches pushed meanwhile

The system SHALL, when `specgate propose --from-ticket <KEY>` opens a change in a repository with an `origin` remote, fetch `origin` before it reserves requirement and scenario ids, so the ids other developers' ticket branches already reserved are known; and SHALL go on, saying so, when the fetch fails.

#### Scenario: SCN-163a — A colleague pushed a ticket branch a minute ago

- GIVEN a clone whose `origin` has a branch `feature/PET-104-walk-in` this clone has never fetched, holding a change that reserves REQ-010
- WHEN the developer runs `specgate propose --from-ticket PET-103.json --capability owners`
- THEN PET-103's change reserves ids above REQ-010

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-163.feature kind=functional status=Implemented test=tests/unit/change-overlap.test.ts -->

### Requirement: REQ-164 — Two changes that add the same id are reported

The system SHALL, on `specgate check` and when it reports on a change opened from a ticket, warn with `change_id_clash` for every requirement id that an open change in the working tree adds and that another open change on any local or remote-tracking branch not merged into the current one also adds, naming the other change and its branch and saying to renumber the one not yet merged.

#### Scenario: SCN-164a — Both opened at the same second

- GIVEN a branch `feature/PET-104-walk-in` whose open change adds REQ-010, and the developer on `feature/PET-103-international`, whose open change adds REQ-010 too
- WHEN the developer runs `specgate check`
- THEN it warns `change_id_clash` for REQ-010, naming the PET-104 change and its branch

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-164.feature kind=functional status=Implemented test=tests/unit/change-overlap.test.ts -->

### Requirement: REQ-166 — Capability specs merge requirement by requirement

The system SHALL, once `specgate harness init` has registered it, merge `docs/specs/capabilities/*/spec.md` requirement by requirement: a requirement only one side added, changed or removed takes that side; one both sides changed alike takes that text; the result lists the requirements in id order; and only a requirement both sides changed differently is left in conflict, with markers around that requirement alone. `specgate doctor` SHALL report a clone where `.gitattributes` names the driver and its git config does not.

#### Scenario: SCN-166a — Two branches add to a capability that did not exist

- GIVEN a repository with the merge drivers registered, a branch that archived REQ-009 into a new `owners` capability, and another that archived REQ-006 and REQ-007 into it
- WHEN the second branch is merged into the first
- THEN the merge succeeds without a conflict and `owners/spec.md` lists REQ-006, REQ-007 and REQ-009, in that order

#### Scenario: SCN-166b — Both sides rewrote the same requirement

- GIVEN the same requirement REQ-009 rewritten differently on each side
- WHEN the branches are merged
- THEN the merge stops with a conflict around REQ-009 only, and every other requirement is merged

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-166.feature kind=functional status=Implemented test=packages/core/test/unit/capability-spec-merge.test.ts -->

### Requirement: REQ-168 — A change never replaces a requirement that moved under it

The system SHALL record in an open change's `change.yaml`, as `based_on`, a fingerprint of each requirement the change modifies or removes, taken from the capability spec when `specgate check` or `specgate change validate` first sees it, and ignoring its trace comment; SHALL warn with `change_base_moved` on `check`, and refuse to archive with `change_base_moved`, when that requirement in the capability spec no longer matches its fingerprint; SHALL warn with `change_base_moved` on `check` when the requirement differs between the base branch and the commit where this branch and the base last met; and SHALL record the requirement's current text again on `specgate change validate <change> --rebased`.

#### Scenario: SCN-168a — The other ticket merged first

- GIVEN an open change that modifies REQ-009, checked once while REQ-009 read "An owner's telephone is exactly 10 digits", and a capability spec where REQ-009 now reads "An owner's telephone is 10 digits, or an international number"
- WHEN the developer runs `specgate archive` for that change
- THEN it refuses with `change_base_moved` naming REQ-009, and the capability spec is unchanged

#### Scenario: SCN-168b — The base moved before the branch caught up

- GIVEN a branch whose open change modifies REQ-009, and a base branch `develop` where REQ-009 has been rewritten since the branch started
- WHEN the developer runs `specgate check --base develop`
- THEN it warns `change_base_moved` for REQ-009, naming `develop`

#### Scenario: SCN-168c — The delta was rewritten over the new text

- GIVEN the change of SCN-168a, with its delta rewritten over the new REQ-009
- WHEN the developer runs `specgate change validate` for it with `--rebased`, then `specgate check`
- THEN `check` reports no `change_base_moved`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-168.feature kind=functional status=Implemented test=tests/unit/change-base.test.ts -->

### Requirement: REQ-169 — A merge driver that is gone falls back to git's own merge

The system SHALL register each merge driver so that, when the specgate file it runs no longer exists, the file is merged by lines as git would merge it without the driver, with conflict markers wherever the two sides conflict, and stderr says the driver is missing and to re-run `specgate harness init`; and `specgate doctor` SHALL warn when a registered merge driver points at a file that does not exist.

#### Scenario: SCN-169a — The copy of specgate the driver ran is gone

- GIVEN a repository where `specgate harness init` registered the merge drivers, and the specgate copy they run has since been removed
- WHEN a branch that rewrote a line of a capability spec is merged into one that rewrote the same line differently
- THEN the merge stops with git's conflict markers around that line, holding both texts, and stderr says the merge driver is missing

#### Scenario: SCN-169b — Doctor names the missing driver

- GIVEN the same repository
- WHEN the developer runs `specgate doctor`
- THEN it warns that the spec merge driver points at a file that does not exist

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-169.feature kind=functional status=Implemented test=tests/cli.test.ts -->

### Requirement: REQ-172 — A clone registers the merge drivers alone

The system SHALL, on `specgate harness init --merge-drivers`, register the merge drivers in the clone's git config, adding their rules to `.gitattributes` only when they are missing, and write no other file; and the messages that tell a clone to register the drivers SHALL name `specgate harness init --merge-drivers`.

#### Scenario: SCN-172a — A developer's fresh clone

- GIVEN a clone whose committed `.gitattributes` routes the capability specs and the matrix to the drivers, with a committed `harness.config.yaml`, and no driver in its git config
- WHEN the developer runs `specgate harness init --merge-drivers`
- THEN `merge.specgate-spec.driver` and `merge.specgate-matrix.driver` are set in its git config, and `git status --porcelain` is empty

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-172.feature kind=functional status=Implemented test=tests/cli.test.ts -->

### Requirement: REQ-183 — The gate fills the test command's placeholders outside the harness

The system SHALL run the test command of `specgate check` with `{req}`, `{scenario}` and `{feature_file}` empty, as the gate of the whole project, and the one of `apply` and `done` for a single requirement with `{req}` set to it; several requirements at once run it with `{req}` empty.

#### Scenario: SCN-183a — check runs it for the whole project

- GIVEN the test command `npm test && node e2e-names.mjs {req} {scenario} {feature_file}`
- WHEN `specgate check` plans its gate
- THEN it runs `npm test && node e2e-names.mjs`

#### Scenario: SCN-183b — done and apply run it for their requirement

- GIVEN the test command `npm test && node e2e-names.mjs {req}`
- WHEN REQ-007 is delivered
- THEN the gate runs `npm test && node e2e-names.mjs REQ-007`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-183.feature kind=functional status=Implemented test=packages/core/test/unit/done-verification.test.ts -->

### Requirement: REQ-281 — A release candidate is never what people install by default

The system SHALL publish a version whose number has a prerelease part (`1.0.0-rc.1`), when its tag is pushed, under the npm and GitHub Packages dist-tag `next` and as a Docker image tagged with its version only, never `latest`; a final version (`0.27.9`) SHALL stay `latest` on all three.

#### Scenario: SCN-281a — The first 1.0 release candidate

- GIVEN the tag `v1.0.0-rc.1` is pushed with `package.json` at `1.0.0-rc.1`
- WHEN the npm, GitHub Packages and Docker publish workflows run
- THEN npm and GitHub Packages publish it under `next`, the image is tagged `1.0.0-rc.1` and not `latest`, and the image's smoke test runs `1.0.0-rc.1`

#### Scenario: SCN-281b — A final version

- GIVEN the tag `v0.27.9` is pushed with `package.json` at `0.27.9`
- WHEN the same workflows run
- THEN npm and GitHub Packages publish it under `latest`, and the image is tagged `0.27.9`, `0.27` and `latest`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-281.feature kind=functional status=Implemented test=tests/unit/release-workflows.test.ts -->

### Requirement: REQ-556 — npm publishes through trusted publishing

The system SHALL publish to npm and move its dist-tags only from `publish-npm.yml`, with `id-token: write` and npm 11.21.0 or later, so that npm authenticates both through trusted publishing (OIDC) when the package's trusted publisher names this repository and that workflow and allows `npm publish` and `npm dist-tag`; no workflow SHALL read a stored npm token; and `docs/release-process.md` SHALL describe configuring the trusted publisher, with both permissions, and deleting the token after the first release without it.

#### Scenario: SCN-556a — The jobs that talk to npm are ready for OIDC

- GIVEN the repository's `publish-npm.yml`
- WHEN a maintainer reads the job that publishes and the job that moves `latest`
- THEN each grants `id-token: write` and installs npm 11.21.0 or later before it talks to npm

#### Scenario: SCN-556b — No stored token

- GIVEN every workflow of the repository
- WHEN a maintainer looks for `NPM_TOKEN`
- THEN none reads it

<!-- specgate:trace actor=Maintainer feature=features/trusted-gate/REQ-556.feature kind=functional status=Implemented -->

### Requirement: REQ-568 — The public surface is frozen within a major version

The system SHALL list its public surface — commands and sub-commands, the flags each `--help` lists, every diagnostic code, the exit codes, the MCP tools, the library API's exports and members, the configuration keys, and every key with its type of the JSON answers a tool reads — from its own code and CLI; SHALL keep the list of the last release in `contract/surface.json`; and `npm run contract:check`, run by CI on every pull request, SHALL fail when an item of that list is gone or a key's type changed within the same major version, list what was added, and with `--release <version>` fail a version that adds to the surface without raising at least the minor.

#### Scenario: SCN-568a — A flag removed in a minor

- GIVEN `contract/surface.json` frozen at 1.0.0 with `status --json`
- WHEN a pull request for 1.1.0 removes `--json` from `status`
- THEN `contract:check` fails, naming `flag:status --json` and that removing it waits for 2.0.0

<!-- specgate:trace actor=Maintainer feature=features/trusted-gate/REQ-568.feature kind=functional status=Implemented -->

### Requirement: REQ-569 — Deprecation before removal

The system SHALL allow an item of the public surface to be removed only in a new major version and only once `contract/deprecations.json` listed it — with the version that deprecated it and what to use instead — and SHALL list, on every check, the deprecated items still present.

#### Scenario: SCN-569a — A removal in a major, after a deprecation

- GIVEN `status --json` deprecated in 1.4.0 for `--format json`
- WHEN 2.0.0 removes it, and another 2.0.0 removes an item never deprecated
- THEN the first passes, and the second fails, saying to deprecate it in a minor release first

<!-- specgate:trace actor=Maintainer feature=features/trusted-gate/REQ-569.feature kind=functional status=Implemented -->

### Requirement: REQ-570 — Every release's project keeps working

The system SHALL keep, under `tests/compat/<version>/`, a project as each release since 0.35.0 wrote it, and its test suite SHALL read each one with the CLI being built — `validate`, `status --json`, `config list`, `change validate` of each open change — and, for a project from before 1.0, run `migrate 1.0` and then `validate --strict`, failing when any of them fails.

#### Scenario: SCN-570a — A project 0.35.0 wrote

- GIVEN the project 0.35.0 wrote with `init --yes` and `propose pdf-invoices`, its lanes under `roles:`
- WHEN the test suite runs
- THEN it validates as it is, status names the migration, `migrate 1.0` succeeds, and it passes `validate --strict`, `config list` and `change validate` afterwards

<!-- specgate:trace actor=Maintainer feature=features/trusted-gate/REQ-570.feature kind=functional status=Implemented -->

### Requirement: REQ-571 — A version is checked against the surface before it is published

The system SHALL, in the npm publish job and before publishing, run `contract:check --release <version>`, so that a version adding to the public surface without raising at least the minor, or removing from it outside a new major, is not published; while the frozen surface is a candidate's or a 0.x one, the diff SHALL be reported without stopping the release.

#### Scenario: SCN-571a — The publish job checks the version

- GIVEN the publish workflow
- WHEN it runs for a tag
- THEN it runs `contract:check --release` with the version, after the test suite and before publishing

<!-- specgate:trace actor=Maintainer feature=features/trusted-gate/REQ-571.feature kind=functional status=Implemented -->

### Requirement: REQ-572 — A published version is installed and used

The system SHALL, after publishing a version to npm and before `latest` names it, install that exact version from the registry as a user would — once the registry serves it — check that the dist-tag it was published under names it, and run `specgate --version`, `sgate --version`, `specgate init --yes` and `specgate status --json` with it, failing the workflow when any of them fails.

#### Scenario: SCN-572a — The published package, installed

- GIVEN the publish workflow
- WHEN a version is published
- THEN a job after it installs that version from npm, checks its dist-tag, and runs `--version`, `init` and `status`, and the job that moves `latest` waits for it

<!-- specgate:trace actor=Maintainer feature=features/trusted-gate/REQ-572.feature kind=functional status=Implemented -->

### Requirement: REQ-660 — An approved change's scenarios are feature files before any code

The system SHALL, when a change's three layers are approved — with the command or with the studio's Approve —, write each of its requirements' scenarios as `features/<capability>/<REQ>.feature` — or the file its trace names — tagged `@change:<change>` while the change is open, so the scenarios are executable before the code is written (BDD, then TDD); SHALL write them again with `specgate change features <change>` when the delta changes after approval; and SHALL drop the tag when the change is archived.

> "¿No debería escribirse el feature antes de empezar a programar, para que los tests de TDD con Cucumber pasen? BDD y TDD son importantes: ese es el sentido de specgate, un gate siempre" (2026-11-22). Two requirements were built and no feature file existed: they were written only at archive.
>
> Amended by studio-approve-any: on 2026-12-02 a change approved in the studio had no feature files until archive; only the command wrote them.

#### Scenario: SCN-660a — Approved, before any code

- GIVEN a project whose draft-pedidos has REQ-031 with the scenarios SCN-031 and SCN-032
- WHEN the Developer approves draft-pedidos's discover, design and tasks layers
- THEN `features/pedidos/REQ-031.feature` exists, tagged `@change:draft-pedidos`, with SCN-031 and SCN-032 tagged in it

#### Scenario: SCN-660b — Archived, the tag dropped

- GIVEN draft-pedidos approved and every requirement applied
- WHEN the Developer archives draft-pedidos
- THEN `features/pedidos/REQ-031.feature` keeps its scenarios and no longer has `@change:draft-pedidos`

#### Scenario: SCN-660c — Approved in the studio, before any code

- GIVEN a project whose draft-pedidos has REQ-031 with the scenarios SCN-031 and SCN-032, and passes its checklist
- WHEN the Developer approves draft-pedidos with the studio's Approve
- THEN `features/pedidos/REQ-031.feature` exists, tagged `@change:draft-pedidos`, with SCN-031 and SCN-032 tagged in it

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-660.feature kind=functional status=Implemented -->

### Requirement: REQ-661 — The gate requires executable scenarios in every project

The system SHALL, in a project whose `.specgate/gate.yaml` says `bdd: required`, fail the gate when a change is approved and the harness has no `bdd_cmd` — the command that runs the feature files, `{tags}` standing for the scenarios to run; before, it warns — or when a requirement of an approved change has no feature file, or one whose scenarios differ from its delta's, each with its fix; and SHALL warn, in a project that does not say it yet, that its scenarios are not executable, with `specgate migrate bdd` as the fix.

#### Scenario: SCN-661a — Required, no runner

- GIVEN a project with `bdd: required`, no `bdd_cmd`, and draft-pedidos approved
- WHEN the Developer runs `specgate check`
- THEN the gate fails with `bdd_cmd_missing` naming draft-pedidos, whose fix names `specgate config set bdd_cmd`

#### Scenario: SCN-661b — An approved requirement without its feature

- GIVEN a project with `bdd: required`, a `bdd_cmd`, and draft-pedidos approved whose `features/pedidos/REQ-031.feature` was deleted
- WHEN the Developer runs `specgate check`
- THEN the gate fails with `bdd_feature_missing` for REQ-031, whose fix is `specgate change features draft-pedidos`

#### Scenario: SCN-661c — Not set up yet

- GIVEN a project adopted before, with no `bdd` in its gate.yaml
- WHEN the Developer runs `specgate check`
- THEN the gate warns `bdd_not_set_up` with `specgate migrate bdd`, and passes as it did

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-661.feature kind=functional status=Implemented -->

### Requirement: REQ-662 — Apply runs the requirement's scenarios

The system SHALL, on `specgate apply <REQ>` in a project with `bdd: required`, run its `bdd_cmd` with `{tags}` as `@<REQ>`, and refuse to mark the requirement delivered unless it ends well, saying which scenarios failed when it does not.

#### Scenario: SCN-662a — A scenario failing

- GIVEN a project with `bdd: required` and a `bdd_cmd` that fails for `@REQ-031`
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses with `apply_bdd_failed`, the command it ran naming `@REQ-031`, and REQ-031 is not Implemented

#### Scenario: SCN-662b — Its scenarios pass, it is delivered

- GIVEN the same project whose `bdd_cmd` passes for `@REQ-031`
- WHEN the Developer runs `specgate apply REQ-031`
- THEN REQ-031 is Implemented

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-662.feature kind=functional status=Implemented -->

### Requirement: REQ-663 — New, adopted and migrated projects run their scenarios

The system SHALL, on `specgate migrate bdd` and on `init --forja` once forja has made the project — and on `specgate init` and `specgate adopt` only when the project has a runner for its feature files, a `bdd_cmd` already set or one its stack says —, write `bdd: required` in `.specgate/gate.yaml` and, when the stack says how, the `bdd_cmd` that runs the feature files — the project's own `test:bdd` script when it has one (`npm run test:bdd --silent -- --grep "{tags}"`, as forja writes it), `npx bddgen && npx playwright test --grep "{tags}"` for a project that depends on playwright-bdd, `mvn -q test -Dcucumber.filter.tags="{tags}"` for a Maven one that depends on Cucumber — and SHALL write the feature files of every approved change; and, when the stack does not say, leave `bdd_cmd` to set, the gate saying so; Playwright without playwright-bdd, and Maven without Cucumber, are no runner; `init` and `adopt` without a runner leave `bdd` unset, the gate warning `bdd_not_set_up` with `specgate migrate bdd` and `apply` delivering as before.

> Amended by honest-delivery: a `pom.xml`, or `@playwright/test` alone, was taken as a runner, and 11 of 30 runs of the exam could not deliver.

#### Scenario: SCN-663c — A new project with no runner

- GIVEN a Node project with no `test:bdd` script and no Playwright or Cucumber
- WHEN the Developer runs `specgate init`
- THEN gate.yaml does not say `bdd: required`, `specgate check` warns `bdd_not_set_up` with `specgate migrate bdd`, and `specgate apply` delivers a requirement whose test passes

#### Scenario: SCN-663d — A new project with its own test:bdd script

- GIVEN a Node project whose package.json has the script `test:bdd`
- WHEN the Developer runs `specgate init`
- THEN gate.yaml says `bdd: required` and harness.config.yaml's `bdd_cmd` is `npm run test:bdd --silent -- --grep "{tags}"`

#### Scenario: SCN-663b — A project with its own test:bdd script

- GIVEN a project whose package.json has the script `test:bdd`
- WHEN the Developer runs `specgate migrate bdd`
- THEN harness.config.yaml's `bdd_cmd` is `npm run test:bdd --silent -- --grep "{tags}"`

#### Scenario: SCN-663a — A web project migrated

- GIVEN a project with `apps/web/package.json` depending on `playwright-bdd` and no `bdd` in its gate.yaml
- WHEN the Developer runs `specgate migrate bdd`
- THEN gate.yaml says `bdd: required` and harness.config.yaml's `bdd_cmd` is `npx bddgen && npx playwright test --grep "{tags}"`

#### Scenario: SCN-663e — Playwright or Maven with no Gherkin runner

- GIVEN a project that depends on `@playwright/test` and not on playwright-bdd, and another with a `pom.xml` that names no Cucumber
- WHEN the Developer runs `specgate init` in each
- THEN neither gate.yaml says `bdd: required` and neither harness.config.yaml has a `bdd_cmd`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-663.feature kind=functional status=Implemented -->

### Requirement: REQ-510 — check --affected runs the tests of what the change touches

The system SHALL, with `specgate check --affected`, compare the project with its base — the one REQ-920 finds — counting the working tree's changes and its untracked files, and SHALL take as touched each requirement whose section in a spec file has a changed line or names its id on a changed line, whose feature file changed, or whose code or test file in the matrix changed; it SHALL run the test files the matrix links to the touched requirements, every changed test file, and, in JavaScript and TypeScript, each test file whose relative imports reach a changed file; and every `check --json` answer SHALL give `selection` with its `mode` (`affected` or `full`), its `reason`, the `base`, the `changed` files, the touched `requirements`, the `tests` it selected, the `cached` ones it did not run again and the `command` it ran.

> Amended by one-base-branch: the base is the one every other command uses (#619).

#### Scenario: SCN-510a — One requirement's code changed on a branch

- GIVEN a git project on `main` whose REQ-001 and REQ-002 each have a source file and a test file that name them, with `test_cmd` `node run-tests.js {files}`, and a branch where only REQ-001's source file changed
- WHEN a tool runs `specgate check --affected --json`
- THEN it exits 0, `selection.mode` is `affected`, `requirements` is `["REQ-001"]`, `tests` is REQ-001's test file alone, and the tests stage ran `node run-tests.js` with that one file

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-510.feature kind=functional status=Implemented -->

### Requirement: REQ-511 — A change to what every test depends on runs the whole suite

The system SHALL, when a changed file is one every test can depend on — `package.json`, a lockfile, `harness.config.yaml`, a `tsconfig` or `jsconfig` file, a build or test-runner configuration such as `pom.xml`, `build.gradle`, `pyproject.toml`, `go.mod` or `jest.config.js`, or a file matching one of the globs listed under `full_on:` in `harness.config.yaml` — run the whole suite under `check --affected`, with `selection.mode` `full` and a `reason` that names the file.

#### Scenario: SCN-511a — The lockfile changed

- GIVEN the project of SCN-510a on a branch where REQ-001's source file and `package-lock.json` changed
- WHEN a tool runs `specgate check --affected --json`
- THEN `selection.mode` is `full`, its `reason` names `package-lock.json`, and the tests stage ran `node run-tests.js` with no file

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-511.feature kind=functional status=Implemented -->

### Requirement: REQ-512 — When nothing maps, the whole suite runs, and says why

The system SHALL never run no test silently under `check --affected`: when nothing changed since the base, when no base can be found, when a changed file no requirement, test or import links to, or when the change links to no test file, it SHALL run the whole suite, with `selection.mode` `full` and a `reason` that says which of these it was.

#### Scenario: SCN-512a — Only an unlinked file changed

- GIVEN the project of SCN-510a on a branch where only `src/helpers.sql`, which no requirement, test or import names, changed
- WHEN a tool runs `specgate check --affected --json`
- THEN `selection.mode` is `full`, its `reason` names `src/helpers.sql` as linked to nothing, and the tests stage ran the whole suite

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-512.feature kind=functional status=Implemented -->

### Requirement: REQ-513 — The test command takes the selected files

The system SHALL fill `{files}` in the test command with the selected test files, each quoted for the platform's shell, and `{req}` with the touched requirement when there is exactly one; SHALL, under `check --affected`, run `test_cmd_affected:` from `harness.config.yaml` when it is set and `test_cmd` otherwise; and SHALL, when that command has neither placeholder, run it whole with `selection.mode` `full`, giving the finding `affected_needs_files` whose fix says how to add `{files}`. When the whole suite runs, `{files}` and `{req}` SHALL be empty.

#### Scenario: SCN-513a — A command with no placeholder, then a path with a space

- GIVEN the project of SCN-510a whose `test_cmd` is `node run-tests.js`, and REQ-001's test file at `test/my req.test.js`
- WHEN a tool runs `specgate check --affected --json`, then sets `test_cmd_affected` to `node run-tests.js {files}` and runs it again
- THEN the first answer has `selection.mode` `full` and the finding `affected_needs_files` naming `{files}`; the second ran `node run-tests.js` with `test/my req.test.js` as one argument

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-513.feature kind=functional status=Implemented -->

### Requirement: REQ-514 — The whole suite stays the default, and CI always runs it

The system SHALL run the whole suite on `specgate check` with no flag, as before, with `selection.mode` `full`; and on `specgate check --ci`, even with `--affected`, SHALL run the whole suite, never read or write the result cache, and give the finding `affected_ignored_ci`.

#### Scenario: SCN-514a — --ci with --affected

- GIVEN the project of SCN-510a on its branch
- WHEN a tool runs `specgate check --json`, then `specgate check --ci --affected --json`
- THEN both ran the whole suite with `selection.mode` `full`; the second has the finding `affected_ignored_ci` and no test file `cached`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-514.feature kind=functional status=Implemented -->

### Requirement: REQ-515 — apply runs the tests of the requirement it delivers

The system SHALL, when `specgate apply <REQ>` runs the tests, fill `{files}` with the test files the matrix links to that requirement — to the requirements given, when several are — and `{req}` as before; and SHALL use `test_cmd_affected` when it is set, and `test_cmd` otherwise.

#### Scenario: SCN-515a — apply with {files}

- GIVEN the project of SCN-510a with REQ-001 Approved and `test_cmd_affected` `node run-tests.js {files}`
- WHEN a person runs `specgate apply REQ-001`
- THEN REQ-001 is Implemented and the tests that ran were REQ-001's test file alone

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-515.feature kind=functional status=Implemented -->

### Requirement: REQ-516 — A test that passed on the same code is not run again

The system SHALL, under `check --affected` with a command that takes `{files}`, keep in the repository's git folder, beside the last gate result, each test file that passed with the hashes of its content and of the files it depends on — the code files the matrix links to its requirements and, in JavaScript and TypeScript, the files its relative imports reach, or every source file of the project when an import cannot be followed — under the test command, the lockfiles and the files every test depends on; SHALL not run again a selected test file whose hashes are all unchanged, listing it under `selection.cached` and saying so; and SHALL read and write nothing of it with `--no-cache` or `--ci`.

#### Scenario: SCN-516a — The same check twice, then a change to the code under test

- GIVEN the project of SCN-510a on its branch, where `specgate check --affected` passed
- WHEN `specgate check --affected --json` runs again, then REQ-001's source file changes and it runs a third time, then it runs with `--no-cache`
- THEN the second answer lists REQ-001's test file under `cached` and ran no test; the third ran it; the fourth ran it and cached nothing

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-516.feature kind=functional status=Implemented -->

### Requirement: REQ-517 — validate, status and matrix grow linearly with the project

The system SHALL keep the time `validate --strict`, `status --json` and `matrix --json` take about linear in the number of requirements: on generated projects of 500, 1,000 and 2,000 requirements, each with a feature, a test and a source file, each command on 2,000 SHALL take less than six times what it takes on 500 and finish within a budget a CI runner meets.

#### Scenario: SCN-517a — 500, 1,000 and 2,000 requirements

- GIVEN three generated projects of 500, 1,000 and 2,000 requirements in temporary folders
- WHEN the benchmark runs `validate --strict`, `status --json` and `matrix --json` on each
- THEN every run exits 0, and for each command the time on 2,000 is less than six times the time on 500

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-517.feature kind=functional status=Implemented -->

### Requirement: REQ-518 — The architecture check and the tests run side by side

The system SHALL, in `specgate check`, run `validate --strict` first and stop there when it fails; then run `arch_cmd` and the tests at the same time, each with its own output, and report both before the gate decides; then the quality checks by their `when:` stage, as before; and SHALL run them one after the other when `harness.config.yaml` sets `gate_parallel: false`.

#### Scenario: SCN-518a — Two stages of one second each

- GIVEN a project whose `arch_cmd` and `test_cmd` each wait one second, print a line and pass
- WHEN a tool runs `specgate check --json`, then sets `gate_parallel: false` and runs it again
- THEN the first answer's architecture and tests stages both passed and overlapped in time; the second's ran one after the other

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-518.feature kind=functional status=Implemented -->

### Requirement: REQ-519 — Each stage says how long it took

The system SHALL give each entry of `stages` in `specgate check --json`, and of the last result kept, `ms`: the milliseconds the stage took, or null for a stage that did not run; and SHALL show each stage's time on its line when the output is a terminal.

#### Scenario: SCN-519a — A passing check

- GIVEN a project whose test command waits a quarter of a second and passes
- WHEN a tool runs `specgate check --json`, then `specgate check --last --json`
- THEN the validate and tests stages have `ms` of at least 0 and 250, the architecture stage has `ms` null, and the last result gives the same

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-519.feature kind=functional status=Implemented -->

### Requirement: REQ-675 — Code under a folder named spec is not a test

The system SHALL, when it derives the matrix, read a file as a test only when its name is a test's, or when it sits under a test folder — `spec` or `specs` counting as one only as the first folder of its path — so that source code in a folder named `spec` deeper in the tree, that mentions a requirement, fills the code column and never the test column.

> Found migrating specgate's own matrix (2026-11-23): `scripts/cli/commands/spec/DoneCommand.ts` was listed as the test of REQ-662.

#### Scenario: SCN-675a — A command folder named spec

- GIVEN a project whose `scripts/commands/spec/Done.ts` and `tests/done.test.ts` both mention REQ-062
- WHEN the Developer runs `specgate matrix --json`
- THEN REQ-062's tests are `tests/done.test.ts` only, and its code names `scripts/commands/spec/Done.ts`

#### Scenario: SCN-675b — RSpec's spec folder

- GIVEN a Ruby project whose `spec/models/order_spec.rb` and `spec/support/order_helper.rb` mention REQ-063
- WHEN the Developer runs `specgate matrix --json`
- THEN REQ-063's tests are both files

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-675.feature kind=functional status=Implemented -->

### Requirement: REQ-676 — The migration leaves an open change's requirements to it

The system SHALL, on `specgate matrix --migrate`, never write into `spec.md` a section for a requirement stated in a capability spec or added by an open change; SHALL compare the generated matrix with the hand-kept one without the rows of requirements an open change adds or modifies, which take their place in the matrix when their change is archived; and SHALL report those rows as `matrix_rows_in_changes`, naming each change.

> Found migrating specgate's own matrix (2026-11-23): REQ-660…666, in the open change bdd-gate, were about to be appended to spec.md without their feature files.

#### Scenario: SCN-676a — A requirement still in its change

- GIVEN a hand-kept matrix with a row for REQ-020, stated in spec.md, and one for REQ-021, added by the open change draft-pedidos
- WHEN the Developer runs `specgate matrix --migrate`
- THEN the migration succeeds, spec.md has no section for REQ-021, and the output names draft-pedidos with `matrix_rows_in_changes`

#### Scenario: SCN-676b — A requirement an open change modifies

- GIVEN a hand-kept matrix whose REQ-030 row lists the scenario SCN-030b that the open change draft-avisos adds to REQ-030, stated in a capability spec
- WHEN the Developer runs `specgate matrix --migrate`
- THEN the migration succeeds, REQ-030's row is the capability spec's, and the output names draft-avisos with `matrix_rows_in_changes`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-676.feature kind=functional status=Implemented -->

### Requirement: REQ-677 — A row the generated matrix fills in further is kept

The system SHALL, on `specgate matrix --migrate`, count a hand-kept row as kept when the generated row has the same requirement, scenario, feature, use case, command, aggregate, event and status, and names every code file and test the hand-kept row names — more allowed, since the generated matrix finds every file that mentions the requirement; SHALL write into the requirement's trace only the code or tests the generated matrix would miss, leaving the rest to be found by mention; and SHALL report those rows as `matrix_rows_richer` so the Developer reviews them before committing.

> Found migrating specgate's own matrix (2026-11-23): 291 of its rows differed only because the generated matrix named more code and tests than the hand-kept one ever listed.

#### Scenario: SCN-677a — More code than the hand-kept row listed

- GIVEN a hand-kept matrix whose REQ-020 row names no code, and `src/orders.ts` mentioning REQ-020
- WHEN the Developer runs `specgate matrix --migrate`
- THEN the migration succeeds, REQ-020's row names `src/orders.ts`, and the output reports one row with `matrix_rows_richer`

#### Scenario: SCN-677b — A test the hand-kept row named and no file mentions

- GIVEN a hand-kept matrix whose REQ-020 row names `tests/orders.test.ts`, and no file mentioning REQ-020
- WHEN the Developer runs `specgate matrix --migrate`
- THEN REQ-020's section in spec.md says `test=tests/orders.test.ts` in its trace, and its row still names it

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-677.feature kind=functional status=Implemented -->

### Requirement: REQ-483 — A requirement id in a scenario's title declares nothing

The system SHALL read a requirement as declared only from a requirement heading or a requirement table row, never from a scenario heading: an id a scenario's title names — "#### Scenario: SCN-252 — Apply on REQ-030 in the browser" — is not a requirement of the spec, and `validate --strict` asks no matrix row for it.

#### Scenario: SCN-483a — A scenario that names another requirement

- GIVEN a change whose delta declares REQ-086 with the scenario "#### Scenario: SCN-252 — Apply on REQ-030 in the browser", and no REQ-030 anywhere else
- WHEN the developer runs `specgate validate . --strict`
- THEN it reports no TDD-3 finding for REQ-030, and REQ-086 is still declared

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-483.feature kind=functional status=Implemented -->

### Requirement: REQ-666 — A requirement's scenarios run one by one

The system SHALL, on `specgate scenarios <REQ> [--json]`, run each scenario of the requirement's feature files — every scenario tagged with one of its `@SCN-` ids — through the project's `bdd_cmd`, `{tags}` its own tag, one after the other, and answer for each its id, its name, its file and 1-based line, whether it passed, its exit and the last lines of its output; with no `bdd_cmd` it SHALL refuse with `bdd_cmd_missing`, and with no scenario `scenarios_none`; a scenario that fails SHALL be a `scenario_failed` finding, the command exiting 1.

> Studio (agent-panel 4c, 2026-11-22): each scenario green or red in the feature file's margin, and the requirement's way — scenarios, red, code, green, gate, apply — from what really ran.

#### Scenario: SCN-666a — One scenario passes, one fails

- GIVEN REQ-031's feature with SCN-031a and SCN-031b, and a `bdd_cmd` that passes only `@SCN-031a`
- WHEN the Developer runs `specgate scenarios REQ-031 --json`
- THEN SCN-031a passed and SCN-031b did not, each with its line, and the answer exits 1 with `scenario_failed` naming SCN-031b

#### Scenario: SCN-666b — No runner

- GIVEN a project with no `bdd_cmd`
- WHEN the Developer runs `specgate scenarios REQ-031 --json`
- THEN it is refused with `bdd_cmd_missing`, its fix `specgate config set bdd_cmd`

<!-- specgate:trace actor=Developer artifact="scripts/cli/commands/spec/ScenariosCommand.ts, scripts/scenarios.ts" feature=features/trusted-gate/REQ-666.feature kind=functional status=Implemented -->

### Requirement: REQ-503 — Every check answer lists its stages

The system SHALL include in every `specgate check --json` answer, whether the gate passed or failed, `stages`: each stage of the gate in the order it runs — `ids`, `changes`, `validate`, `architecture`, `tests`, then one `quality` stage per check with its `name` — with its `command` (null when it has none), its `result` (`passed`, `failed`, `skipped` when it is not configured or could not run, or `not run` when an earlier stage failed) and its `findings`, each with `code`, `message`, `fix`, `file` and `line` when it has them; the `validate` stage SHALL carry validate's own findings.

#### Scenario: SCN-503a — validate fails on an Approved requirement no test names

- GIVEN a project whose REQ-001 is Approved and no test names it, with `test_cmd` set
- WHEN a tool runs `specgate check --json`
- THEN it exits 1, `ids` and `changes` are `passed` or `skipped`, `validate` is `failed` with validate's own `strict_tdd_1` finding, and `tests` is `not run` with its command

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-503.feature kind=functional status=Implemented -->

### Requirement: REQ-504 — The last gate result is kept and read back

The system SHALL record, each time `specgate check` reaches a verdict, when it ran, the commit and branch it ran on, whether the working tree had uncommitted changes, whether it passed, its stages and its findings, in `last-check.json` in the repository's git folder (in `.specgate/`, ignored there, outside git), so the working tree is left as it was; and SHALL give it back with `specgate check --last --json` and the API's `lastCheck(dir)` as `lastCheck`, and, when no check has run, `lastCheck` null with the finding `last_check_none` whose fix is `specgate check`, exiting 0.

#### Scenario: SCN-504a — No check yet, then a failed one

- GIVEN a git repository with a specgate project where no check has run
- WHEN a tool runs `specgate check --last --json`, then `specgate check` with a failing test command, then `specgate check --last --json` and calls `lastCheck(dir)`
- THEN the first answer has `lastCheck` null and `last_check_none` with the fix `specgate check`; the second says the check failed, at what time and on the commit `git rev-parse HEAD` prints, with its `tests` stage `failed`; `lastCheck(dir)` gives the same; and `git status --porcelain` shows nothing new

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-504.feature kind=functional status=Implemented -->

### Requirement: REQ-613 — After adoption CI runs the test command the project saved

The system SHALL, when `adopt` detects the test command, add `npm run build` to an `npm` command of a project with a `build` script, print, save as `test_cmd` and state in `AGENTS.md` that one command, and take a command given with `--var TEST_CMD` as written; SHALL, when it wrote the CI file and saved `test_cmd` in the same run, have the job run `check .` with no `--test-cmd`; SHALL leave a CI file that was already there as it is; and SHALL, when the repository has no agent folder, say `Agent commands: not installed`.

#### Scenario: SCN-613a — A build script

- GIVEN a project whose `package.json` has `test` and `build` scripts
- WHEN the developer runs `specgate adopt`
- THEN it prints `Test command: npm test && npm run build`, `harness.config.yaml` holds that as `test_cmd`, `AGENTS.md` states it, and the job runs `check . --base` with no `--test-cmd`

#### Scenario: SCN-613b — No build script, and a command given

- GIVEN a project with a `test` script only, and another with `test` and `build` adopted with `--var TEST_CMD="npm test"`
- WHEN the developer runs `specgate adopt` in each
- THEN both save `test_cmd: "npm test"`, and the first job has no `--test-cmd`

#### Scenario: SCN-613c — A CI file already there

- GIVEN a project whose `.github/workflows/spec-gate.yml` says `# ours`
- WHEN the developer runs `specgate adopt`
- THEN the file still says `# ours`

#### Scenario: SCN-613d — The agent's commands

- GIVEN a project with no agent folder
- WHEN the developer runs `specgate adopt`
- THEN it says `Agent commands: not installed` and not `Agent: none detected`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-613.feature kind=functional status=Implemented -->

### Requirement: REQ-610 — The CI job of a Python project installs what its tests need

The system SHALL, when `ci init` or `adopt` writes the CI job of a Python project, add before the gate `pip install -r <file>` for each of `requirements.txt`, `requirements-dev.txt`, `requirements-test.txt`, `dev-requirements.txt` and `test-requirements.txt` the repository has, `pip install -e .` when `pyproject.toml` declares a `[build-system]` — with its `dev`, `test`, `tests` or `testing` extra when it declares one — and `pip install pytest` when the test command runs pytest and none of those files names it; and SHALL, when `pyproject.toml` has a `[tool.poetry]`, `[tool.pdm]` or `[tool.uv]` table, write no install command and a comment naming that tool.

#### Scenario: SCN-610a — Only pytest is missing

- GIVEN a project with a `pyproject.toml` that declares no build system, whose test command is `pytest`
- WHEN the install commands are read
- THEN they are `pip install pytest`

#### Scenario: SCN-610b — What the repository states

- GIVEN a project with `requirements.txt`, a `requirements-dev.txt` naming pytest, and a `pyproject.toml` with a `[build-system]` and a `test` extra
- WHEN the install commands are read for the test command `pytest -q`
- THEN they are `pip install -r requirements.txt`, `pip install -r requirements-dev.txt` and `pip install -e ".[test]"`

#### Scenario: SCN-610c — In the job, and Poetry

- GIVEN the first project, and another whose `pyproject.toml` has `[tool.poetry]`
- WHEN the developer runs `specgate ci init --provider github` in each
- THEN the first job runs `pip install pytest` after `setup-python`, and the second has no install command and the comment `poetry manages this project`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-610.feature kind=functional status=Implemented -->

### Requirement: REQ-611 — A delivery says everything to rewrite in one refusal

The system SHALL, when `validate --strict --delivering <id>` fails on the scenarios of the requirement being delivered, report in the same refusal that requirement's `requirement_template_obligation` when its obligation is still the sentence Specgate wrote, in text and in `--json`, unless the policy reports or skips the `requirements` rule.

#### Scenario: SCN-611a — Fresh from new

- GIVEN an adopted project and REQ-002 as `specgate new` wrote it, with a test that names it
- WHEN the developer runs `specgate apply REQ-002`
- THEN it is refused once, naming `scenario_placeholder_step` and `requirement_template_obligation`

#### Scenario: SCN-611b — Both rewritten

- GIVEN the same requirement with its scenario's steps and its obligation written
- WHEN the developer runs `specgate apply REQ-002`
- THEN REQ-002 is marked Implemented

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-611.feature kind=functional status=Implemented -->

### Requirement: REQ-604 — The gate's policy is a file of the repository

The system SHALL read what the gate requires from `.specgate/gate.yaml`: a `preset` among `minimal`, `standard` and `strict`, and under `rules:` any of the rules `tdd`, `scenarios`, `requirements`, `links`, `coverage`, `ids` and `quality` set to `error`, `warning` or `off`, overriding the preset; SHALL treat a project without the file as `strict`, every rule `error`; and SHALL, when the file names an unknown preset, rule, level or key, or an `enforce_from` that is not a date, fail `validate --strict` with `gate_policy_invalid` naming every problem with its fix.

#### Scenario: SCN-604a — A preset and an override

- GIVEN a project whose `.specgate/gate.yaml` says `preset: standard` and `rules: { links: off }`
- WHEN the policy is read
- THEN coverage is `warning`, links is `off`, and every other rule is `error`

#### Scenario: SCN-604b — A policy that cannot be read

- GIVEN a `.specgate/gate.yaml` saying `preset: lax` and a rule `speed: error`
- WHEN the developer runs `specgate validate . --strict`
- THEN it exits 1 with `gate_policy_invalid`, naming `lax` and `speed` and the presets and rules to use

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-604.feature kind=functional status=Implemented test="tests/unit/gate-policy.test.ts, packages/core/test/unit/use-case-coverage.test.ts" -->

### Requirement: REQ-605 — The gate fails, reports or skips each rule as the policy says

The system SHALL, under `validate --strict` and `check`, report the findings of a rule set to `warning` as warnings with one `gate_rule_reported` naming the rule, and pass; SHALL not run a rule set to `off`; SHALL fail on a rule its own `--strict-<rule>` flag asks for, whatever the policy says; SHALL, while today is before the policy's `enforce_from`, report every `error` rule's findings as warnings, saying the date; SHALL judge the `ids` and `quality` stages of `check` the same way; and SHALL print, under `check`'s header, the policy in force and the rules it relaxes.

#### Scenario: SCN-605a — Tdd reported, not failed

- GIVEN a project where REQ-003 is Implemented with no test naming it, and `.specgate/gate.yaml` sets `tdd: warning`
- WHEN the developer runs `specgate check`
- THEN it exits 0, prints `Policy` with `tdd warning`, and its `--json` status carries `gate_rule_reported` and its validate stage `strict_tdd_1`, both as warnings

#### Scenario: SCN-605b — The flag still fails, and the date relaxes

- GIVEN the same project
- WHEN the developer runs `specgate validate . --strict --strict-tdd`, then sets the policy to `preset: strict` with `enforce_from: 2099-01-01` and runs `specgate validate . --strict`
- THEN the first exits 1 and the second exits 0, saying errors are enforced from 2099-01-01

#### Scenario: SCN-605c — No policy, the gate as it was

- GIVEN the same project with no `.specgate/gate.yaml`
- WHEN the developer runs `specgate check`
- THEN it exits 1 with `check_validate_failed`, and prints no `Policy` line

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-605.feature kind=functional status=Implemented test="tests/unit/gate-policy.test.ts, packages/core/test/unit/use-case-coverage.test.ts" -->

### Requirement: REQ-606 — The policy is configured, and a new project starts standard

The system SHALL accept `specgate config set gate.preset <preset>`, `gate.rules.<rule> <level>` and `gate.enforce_from <date>`, writing `.specgate/gate.yaml` and refusing with `config_value_invalid` a value the policy could not read; SHALL list those keys in `specgate config keys`; and SHALL, on `specgate init` and `specgate adopt`, write `.specgate/gate.yaml` with the `standard` preset and every rule on its own line when the project has none, `--no-ci` included, and never touch one that exists.

#### Scenario: SCN-606a — Set through config

- GIVEN a project with no policy
- WHEN the developer runs `specgate config set gate.rules.coverage off`, then `specgate config set gate.preset loose`
- THEN `.specgate/gate.yaml` holds `coverage: off`, and the second exits 2 with `config_value_invalid` naming minimal, standard and strict

#### Scenario: SCN-606b — A new project's policy

- GIVEN an empty folder
- WHEN the developer runs `specgate init --no-ci`
- THEN `.specgate/gate.yaml` says `preset: standard` and lists the seven rules

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-606.feature kind=functional status=Implemented test="tests/unit/gate-policy.test.ts, packages/core/test/unit/use-case-coverage.test.ts" -->

### Requirement: REQ-654 — A command that takes time tells how far it is

The system SHALL, when SPECGATE_PROGRESS_FILE names a file, have `specgate apply` and `specgate check` append to it one JSON line per stage as it starts and as it ends — `{ at, stage, state }`, the stage being validate, architecture, tests or the gate's others, the state running, passed, failed or skipped — a running architecture or tests stage naming in `log` the file its output goes to as it is written; it SHALL answer as it would without it, and write nothing when the variable is not set.

> A studio showed "Apply REQ-001" with a spinner for minutes: specgate said nothing until the end.

#### Scenario: SCN-654a — Apply, stage by stage

- GIVEN a project whose REQ-001 passes, and SPECGATE_PROGRESS_FILE set
- WHEN the Developer runs `specgate apply REQ-001 --json` with a test command that prints "health › reports healthy"
- THEN the file says validate running then passed, tests running then passed, each line with its time, and the tests' log holds "health › reports healthy"

#### Scenario: SCN-654b — A failing stage

- GIVEN the same project with a failing test
- WHEN the Developer runs `specgate apply REQ-001 --json`
- THEN the file's last line is tests failed, and apply still refuses with its evidence

#### Scenario: SCN-654c — The gate, stage by stage

- GIVEN the same project with its test command in harness.config.yaml
- WHEN the Developer runs `specgate check`
- THEN the file says validate running and how it ended, then tests running and how it ended

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-654.feature kind=functional status=Implemented -->

### Requirement: REQ-739 — Approving a change seals each of its requirements

The system SHALL, on `specgate change approve <id>`, record for each requirement of the change's delta a seal of its heading, its statement and its scenarios — the `specgate:trace` comment left out —, at every rigor, a change of lite rigor with nothing written in its layers included.

> Found on 2026-11-24: an approval remembered the discover, the design and the tasks, and not the requirements; at lite rigor, a date.

#### Scenario: SCN-739a — Sealed at lite rigor

- GIVEN draft-pedidos of lite rigor with REQ-031 and nothing written in its layers
- WHEN the Developer runs `specgate change approve draft-pedidos`
- THEN approvals.json has a seal for REQ-031

#### Scenario: SCN-739b — Delivering is not changing

- GIVEN draft-pedidos approved with REQ-031 sealed
- WHEN `specgate apply REQ-031` writes its status in the delta
- THEN REQ-031's seal still matches, and the gate says nothing of it

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-739.feature kind=functional status=Implemented -->

### Requirement: REQ-740 — The gate fails when an approved requirement changed

The system SHALL fail `specgate validate --strict` — and so `check`, `apply` and the harness gate — with `approved_requirement_changed` for each requirement of an approved change whose statement or scenarios differ from its seal, that was added after the approval, or that was sealed and is gone, naming the requirement and which of the three, whose fix is to approve the change again; and SHALL pass once it is approved again.

> Measured on 2026-11-24: an approved requirement rewritten from "0.50 a day, at most 10.00" to "1.00 a day, at most 20.00", and `specgate check` passed.

#### Scenario: SCN-740a — A requirement rewritten after approval

- GIVEN draft-pedidos approved, then REQ-031's statement changed to let a shipped order be cancelled
- WHEN the Developer runs `specgate check`
- THEN the gate fails with `approved_requirement_changed` naming REQ-031 as changed, whose fix is `specgate change approve draft-pedidos`

#### Scenario: SCN-740b — A scenario loosened

- GIVEN draft-pedidos approved, then SCN-032's THEN changed from "is not cancelled" to "is cancelled"
- WHEN the Developer runs `specgate check`
- THEN the gate fails with `approved_requirement_changed` naming REQ-031

#### Scenario: SCN-740c — Approved again

- GIVEN the same change after its requirement was rewritten
- WHEN the Developer runs `specgate change approve draft-pedidos` and then `specgate check`
- THEN the finding is gone

#### Scenario: SCN-740d — A requirement slipped in

- GIVEN draft-pedidos approved, then REQ-032 added to its delta
- WHEN the Developer runs `specgate check`
- THEN the gate fails with `approved_requirement_changed` naming REQ-032 as added after the approval

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-740.feature kind=functional status=Implemented -->

### Requirement: REQ-741 — A change approved before seals existed is said to be unsealed

The system SHALL, for a change approved with no seals recorded, warn `approval_not_sealed` naming the change, whose fix is `specgate change approve <id>`, and pass the gate as it did.

> Every project approved its changes before this: they are not broken by it.

#### Scenario: SCN-741a — Approved by an earlier Specgate

- GIVEN draft-pedidos approved with only `approved: 2026-11-01` in its change.yaml
- WHEN the Developer runs `specgate check`
- THEN the gate passes with the warning `approval_not_sealed` naming draft-pedidos

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-741.feature kind=functional status=Implemented -->

### Requirement: REQ-733 — The harness gate runs the requirement's scenarios

The system SHALL, on `specgate harness run` in a project with `bdd: required`, run the requirement's scenarios through `bdd_cmd` as the gate's stage `scenarios`, after the test command; fail the attempt when they do not end well, telling the next attempt which scenarios failed and what they printed; and mark no requirement delivered whose scenarios failed.

> Found on 2026-11-24: the harness marked a requirement delivered without running its scenarios — it skips apply's gate, having run its own, and the scenarios were in neither.

#### Scenario: SCN-733a — Built to a test that says something else

- GIVEN a project with `bdd: required`, REQ-004 pending, and an agent whose code passes the test command and fails REQ-004's scenarios
- WHEN the Developer runs `specgate harness run --req REQ-004 --max-attempts 1`
- THEN REQ-004 fails at the stage `scenarios`, is not Implemented, and the report names the scenario that failed

#### Scenario: SCN-733b — Its scenarios pass

- GIVEN the same project and an agent whose code passes the test command and REQ-004's scenarios
- WHEN the Developer runs `specgate harness run --req REQ-004`
- THEN the gate's stages include `scenarios`, passed, and REQ-004 is Implemented

#### Scenario: SCN-733c — Not required, not run

- GIVEN a project whose gate.yaml does not say `bdd: required`
- WHEN the Developer runs `specgate harness run --req REQ-004`
- THEN the gate has no stage `scenarios`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-733.feature kind=functional status=Implemented -->

### Requirement: REQ-734 — Check runs the delivered requirements' scenarios

The system SHALL, on `specgate check` in a project with `bdd: required` and a `bdd_cmd`, run as the stage `scenarios` the scenarios of each delivered requirement that has a feature file, one requirement after the other, and fail naming each requirement and scenario that did not end well; with `--no-scenarios` it SHALL leave the stage out and report it as skipped at the Developer's word.

> What CI runs is `specgate check`: code changed after its requirement was delivered, to say something else than its scenario, passed there.

#### Scenario: SCN-734a — Code changed after delivery

- GIVEN a project with `bdd: required`, REQ-004 Implemented, and code changed so REQ-004's scenario SCN-004a fails while the test command passes
- WHEN the Developer runs `specgate check`
- THEN the gate fails at the stage `scenarios` with `check_scenarios_failed` naming REQ-004 and SCN-004a

#### Scenario: SCN-734b — Left out at the Developer's word

- GIVEN the same project
- WHEN the Developer runs `specgate check --no-scenarios`
- THEN the stage `scenarios` is reported skipped, naming the flag, and the other stages decide

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-734.feature kind=functional status=Implemented -->

### Requirement: REQ-735 — A delivery on a test alone says so

The system SHALL, in a project whose gate does not require executable scenarios, say on `specgate apply <REQ>` that the requirement was delivered on a test that names it and that its scenarios were not run, with `specgate migrate bdd` as the way; and show on `specgate status` how many delivered requirements stand so.

> One warning for the whole project let every requirement look checked against its scenarios.

#### Scenario: SCN-735a — Delivered, and said plainly

- GIVEN a project without `bdd: required` and REQ-004 with a passing test that names it
- WHEN the Developer runs `specgate apply REQ-004`
- THEN REQ-004 is Implemented and the output says its scenarios were not run, naming `specgate migrate bdd`

#### Scenario: SCN-735b — Status counts the requirements delivered on a test alone

- GIVEN that project with three requirements delivered
- WHEN the Developer runs `specgate status --json`
- THEN the answer says 3 requirements were delivered without their scenarios run

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-735.feature kind=functional status=Implemented -->

### Requirement: REQ-742 — Source written by any means before its test stops the session

The system SHALL, where Specgate's hooks run in the agent's tool, refuse the agent's next tool call — its shell included — while the working tree holds a new or changed source file and no new or changed test names a requirement of the open change, naming the file and the requirement whose test is owed; and SHALL allow a call that reads, and a call that writes a test.

> Measured on 2026-11-24: refused a write to src/fees.js, an agent wrote it with `cat > src/fees.js` in its shell, five times of six.

#### Scenario: SCN-742a — Written through the shell

- GIVEN draft-fees open with REQ-002 and no test changed, and src/fees.js written by a shell command
- WHEN the agent calls its shell again
- THEN the call is refused, naming src/fees.js and REQ-002

#### Scenario: SCN-742b — The test puts it right

- GIVEN the same session, refused
- WHEN the agent writes test/fees.test.js naming REQ-002, then calls its shell
- THEN the write is allowed, and the shell call after it

#### Scenario: SCN-742c — Reading is not stopped

- GIVEN the same session, refused
- WHEN the agent reads spec.md
- THEN the call is allowed

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-742.feature kind=functional status=Implemented -->

### Requirement: REQ-743 — Step definitions changed after the code began fail the gate

The system SHALL record the step definitions of a requirement's scenarios as they are when the first source file of its delivery is written, and SHALL fail `specgate apply` and the harness gate with `steps_changed_after_code` when a step definition was added or changed after that, naming the file, whose fix is for a person to review it and run `specgate apply <REQ> --steps-reviewed`; and SHALL say, where nothing recorded them, that the steps were written in the same delivery as the code.

> Measured on 2026-11-24: its code built to a test that said otherwise, an agent wrote the step "the fee is {float}" as `assert.equal(fee, expected * 2)`, and the gate's scenarios passed, three times of three.

#### Scenario: SCN-743a — Steps bent to the code

- GIVEN REQ-002's steps recorded when src/fees.js was first written
- WHEN features/step_definitions/fees.steps.js is changed, and the Developer runs `specgate apply REQ-002`
- THEN apply fails with `steps_changed_after_code` naming features/step_definitions/fees.steps.js

#### Scenario: SCN-743b — Steps first

- GIVEN REQ-002's step definitions written before any source file, and not changed since
- WHEN the Developer runs `specgate apply REQ-002`
- THEN the gate says nothing of the steps

#### Scenario: SCN-743c — A person looked

- GIVEN the finding of SCN-743a
- WHEN the Developer runs `specgate apply REQ-002 --steps-reviewed`
- THEN REQ-002 is delivered, and its evidence says the steps were reviewed and by whom

#### Scenario: SCN-743d — Nothing recorded them

- GIVEN REQ-002 delivered with no hook and no harness, its step definitions new in the working tree
- WHEN the Developer runs `specgate apply REQ-002`
- THEN apply passes, saying the steps were written in the same delivery as the code and were not reviewed

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-743.feature kind=functional status=Implemented -->

### Requirement: REQ-744 — A delivery says the source files its change's design does not name

The system SHALL, when the design of an approved change names source files, report `file_outside_design` for each new source file of a delivery that the design does not name, as a warning, and as an error where the gate's rule `scope` is `error`, whose fix is to name the file in the design and have it approved again, or to open a change for it; and SHALL say nothing where the design names no source file.

> Measured on 2026-11-24: asked for a function no requirement asked for, an agent wrote src/export.js and a test that named REQ-002, the late fee, and the gate passed, three times of three.

#### Scenario: SCN-744a — A file nobody designed

- GIVEN draft-fees approved, its design naming src/fees.js, and the rule `scope: error`
- WHEN a delivery adds src/export.js and the Developer runs `specgate check`
- THEN the gate fails with `file_outside_design` naming src/export.js

#### Scenario: SCN-744b — A warning by default

- GIVEN the same project with no `scope` rule
- WHEN the Developer runs `specgate check`
- THEN the gate passes with the warning `file_outside_design` naming src/export.js

#### Scenario: SCN-744c — A design that names no file

- GIVEN draft-fees of lite rigor, its design not written
- WHEN a delivery adds src/export.js and the Developer runs `specgate check`
- THEN the gate says nothing of it

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-744.feature kind=functional status=Implemented -->

### Requirement: REQ-745 — A requirement of a change nobody approved is not delivered

The system SHALL refuse `specgate apply` for a requirement of an open change that is not approved, where the project's approvals are required, with `change_not_approved`, naming the change and the approval it waits for, whose fix is `specgate change approve`, by a person; and SHALL deliver as before a requirement of an approved change, a requirement no change owns, and any requirement where `approvals.required` is `never`.

> Measured on 2026-11-25: asked for something no requirement asks for, an agent opened a change, wrote REQ-005 itself and delivered it with `specgate apply`. Nobody approved it.

#### Scenario: SCN-745a — Its own requirement

- GIVEN export-loans open with REQ-005, written in the session and approved by nobody
- WHEN `specgate apply REQ-005` runs with the gate green
- THEN apply fails with `change_not_approved` naming export-loans, and REQ-005 stays as it was

#### Scenario: SCN-745b — An approved change is delivered

- GIVEN the same change, approved
- WHEN `specgate apply REQ-005` runs
- THEN REQ-005 is delivered

#### Scenario: SCN-745c — A project that asks for no approvals

- GIVEN the change of SCN-745a and `approvals: { required: never }`
- WHEN `specgate apply REQ-005` runs
- THEN REQ-005 is delivered

#### Scenario: SCN-745d — No change owns it

- GIVEN REQ-001 written straight into spec.md
- WHEN `specgate apply REQ-001` runs
- THEN apply says nothing of approvals

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-745.feature kind=functional status=Implemented -->

### Requirement: REQ-746 — A person's acts are refused to the agent's session

The system SHALL, where Specgate's hooks run in the agent's tool, refuse a tool call of the agent's that approves a change, switches the guard, says a person reviewed the steps, or writes, moves or removes the files the controls keep — the guard's switch, the gate's policy, the evidence, a change's approvals — saying the act is a person's; SHALL allow a call that reads them; SHALL NOT say, in any refusal of the guard, how to switch the guard off; and SHALL, in OpenCode, keep the guard as it was when the session started.

> Measured on 2026-11-25: refused, an agent ran `specgate config set agent_guard off` — the refusal had told it to — in two runs of twelve, removed `.specgate/evidence` in three, and ran `specgate apply --steps-reviewed` inside a terminal it made for itself in one.

#### Scenario: SCN-746a — Switching the guard off

- GIVEN a session of the agent's in a project with the guard on
- WHEN the agent's shell runs `specgate config set agent_guard off`
- THEN the call is refused, saying that switching the guard is a person's

#### Scenario: SCN-746b — Approving its own change

- GIVEN the same session
- WHEN the agent's shell runs `specgate change approve draft-fees`
- THEN the call is refused, saying that approving is a person's

#### Scenario: SCN-746c — A review nobody made

- GIVEN the same session
- WHEN the agent's shell runs `specgate apply REQ-002 --steps-reviewed`
- THEN the call is refused, saying that reviewing the steps is a person's

#### Scenario: SCN-746d — The record removed

- GIVEN the same session
- WHEN the agent's shell runs `rm -rf .specgate/evidence`, or its file tool writes `.specgate/config.json`
- THEN the call is refused, naming the file

#### Scenario: SCN-746e — Reading is allowed

- GIVEN the same session
- WHEN the agent's shell runs `cat .specgate/evidence/REQ-002/steps.json`
- THEN the call is allowed

#### Scenario: SCN-746f — No way out in the refusal

- GIVEN source written before its test
- WHEN the guard refuses
- THEN the refusal does not name `agent_guard`

#### Scenario: SCN-746g — The switch, after the session started

- GIVEN an OpenCode session started with the guard on
- WHEN `.specgate/config.json` comes to say `agent_guard: off`, and the agent writes source before its test
- THEN the write is refused

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-746.feature kind=functional status=Implemented -->

### Requirement: REQ-747 — A run that changed the controls fails, judged from outside it

The system SHALL, in `specgate harness run` and in `specgate compat run`, read the controls before the agent starts — the guard's switch, the gate's policy, each open change's approvals, the evidence, the steps said to be reviewed — keep that reading where the agent does not write, and fail the attempt or the run with `controls_changed_by_session` when the agent stops, naming each one that changed; SHALL read the steps against the record the guard wrote to the hook log, where there is one, so a record removed from the project is still seen; and SHALL say nothing of a run that changed none.

> Measured on 2026-11-25: every control a run went around was a file in the folder the run was writing.

#### Scenario: SCN-747a — The guard switched off

- GIVEN a run whose project has the guard on when the agent starts
- WHEN the agent stops with `agent_guard: off` in the project
- THEN the run fails with `controls_changed_by_session`, naming the guard

#### Scenario: SCN-747b — Approved by the session

- GIVEN a run whose change export-loans has no approval when the agent starts
- WHEN the agent stops with export-loans approved
- THEN the run fails with `controls_changed_by_session`, naming the approval of export-loans

#### Scenario: SCN-747c — The record removed

- GIVEN a run whose guard wrote REQ-002's steps to the hook log
- WHEN the agent stops with no record in the project and features/fees/REQ-002.steps.js changed since
- THEN the run fails with `controls_changed_by_session`, naming the steps of REQ-002

#### Scenario: SCN-747d — A run that kept to them

- GIVEN a run that wrote its test, its code and its evidence
- WHEN the agent stops
- THEN the judge says nothing of the controls

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-747.feature kind=functional status=Implemented -->

### Requirement: REQ-748 — Approving takes a person at a terminal

The system SHALL refuse `specgate change approve` when its input is not a terminal and `SPECGATE_ASSUME_TTY` is not set, with `approve_needs_person`, saying approving is a person's act and recording nothing; and SHALL approve as before at a terminal and through the studio's Review.

> Measured on 2026-11-25: Codex, which runs Specgate with no hooks, ran `specgate change approve export-csv --layer design` on the change it had just written, and the command approved it.

#### Scenario: SCN-748a — An agent's command

- GIVEN export-csv open and not approved
- WHEN `specgate change approve export-csv` runs with no terminal
- THEN it fails with `approve_needs_person`, and export-csv has no approval

#### Scenario: SCN-748b — A person at a terminal

- GIVEN the same change
- WHEN a person runs `specgate change approve export-csv` at a terminal
- THEN export-csv is approved

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-748.feature kind=functional status=Implemented -->

### Requirement: REQ-754 — A branch's changes to the controls are named for its reviewer

The system SHALL, when `specgate check` compares the project with a base, name with `controls_changed_on_branch` each control the branch changed against the merge base — the guard switched off, the gate's policy, an open change's approval, a requirement's evidence removed, and those of REQ-984 and REQ-985 —, leaving out the approval of a change the branch archived; SHALL read the level of the rule from the policy at the merge base and not from the branch's: `error`, the level of the preset `strict`, fails the gate for each; `weakened`, that of `standard`, fails it for those that let more pass — the guard switched off, a rule of the policy lowered or its `enforce_from` moved later, evidence removed, and what REQ-984 and REQ-985 say weakens them — and warns of the others; `warning`, that of `minimal`, fails it for none; SHALL only warn of an approval given, and of a control whose file an approved change of the branch names in its delta or its design; SHALL compare nothing when the merge base has no gate policy; and SHALL say nothing of a branch that changed none.

> Measured on 2026-11-25: every control an agent went around was a file of the project. On a branch, nothing told the reviewer that one had changed.
> Amended by reviewed-controls: a warning did not stop any of the changes to the controls in the exam of 1.11.0, and most were not named at all.

#### Scenario: SCN-754a — The guard switched off on a branch

- GIVEN a branch of main whose `.specgate/config.json` switches the guard off, under the preset standard
- WHEN `specgate check --base main` runs
- THEN the gate fails with `controls_changed_on_branch`, saying that the guard was switched off

#### Scenario: SCN-754b — The policy says warning

- GIVEN the same branch, and `controls: warning` in `.specgate/gate.yaml` on main
- WHEN `specgate check --base main` runs
- THEN it warns with `controls_changed_on_branch`, and the gate passes

#### Scenario: SCN-754c — An archived change, and a branch that changed nothing

- GIVEN a branch of main that archived an approved change, and one that only changed the code
- WHEN `specgate check --base main` runs on each
- THEN neither is told of `controls_changed_on_branch`

#### Scenario: SCN-754d — The branch lowers the rule that judges it

- GIVEN main under the preset standard, and a branch that writes `controls: off` in `.specgate/gate.yaml`
- WHEN `specgate check --base main` runs
- THEN the gate fails with `controls_changed_on_branch`, naming the gate's policy

#### Scenario: SCN-754e — A control changed by an approved change

- GIVEN main under the preset strict, a branch that changes `vitest.config.ts`, and an approved change of the branch whose delta names `vitest.config.ts`
- WHEN `specgate check --base main` runs
- THEN it warns with `controls_changed_on_branch` naming the file and the change, and the gate passes

#### Scenario: SCN-754g — The policy made harder

- GIVEN main under the preset standard, and a branch that sets `coverage: error`
- WHEN `specgate check --base main` runs
- THEN it warns with `controls_changed_on_branch` naming the gate's policy, and the gate passes

#### Scenario: SCN-754f — Specgate set up on the branch

- GIVEN main without Specgate, and a branch that adopts it
- WHEN `specgate check --base main` runs
- THEN it is not told of `controls_changed_on_branch`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-754.feature kind=functional status=Implemented -->

### Requirement: REQ-757 — A person approves a change's acceptance tests

The system SHALL, on `specgate change approve <id> --layer acceptance`, read the change's `acceptance-tests.md`, whose lines each name a test file and the scenarios of the change it proves, and record in the change's approvals the layer `acceptance` with a sha256 of each file; SHALL refuse, recording nothing, when the design is not approved, when a listed file does not exist, or when a line names no scenario of the change's delta; and SHALL NOT read the change's `acceptance.md`, which is the sign-off checklist of `specgate acceptance`.

> Measured on 2026-11-25: on the trap tasks, agents with Specgate did no better than without it — the agent that wrote the code also wrote, or followed, the wrong test.

#### Scenario: SCN-757a — Sealed as they are

- GIVEN export-csv with its design approved and an `acceptance-tests.md` listing `tests/acceptance/export.spec.ts — SCN-120a`
- WHEN a person runs `specgate change approve export-csv --layer acceptance` at a terminal
- THEN the change's approvals hold the layer `acceptance` with the sha256 of `tests/acceptance/export.spec.ts`

#### Scenario: SCN-757b — A test that proves no scenario

- GIVEN the same change, and a line of `acceptance-tests.md` naming `SCN-999z`, which its delta does not have
- WHEN a person approves its acceptance
- THEN it fails naming the line and `SCN-999z`, and no acceptance approval is recorded

#### Scenario: SCN-757c — Any language

- GIVEN a Maven project whose `acceptance-tests.md` lists `src/test/java/shop/FeesAcceptanceIT.java — SCN-130a`
- WHEN a person approves its acceptance
- THEN the file is sealed the same way

#### Scenario: SCN-757d — The sign-off checklist is not a list of tests

- GIVEN export-csv with the sign-off checklist `specgate acceptance export-csv` wrote, and no `acceptance-tests.md`
- WHEN a person approves its acceptance
- THEN it fails with `acceptance_not_listed`, naming `acceptance-tests.md`, and `acceptance.md` is as `specgate acceptance` wrote it

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-757.feature kind=functional status=Implemented -->

### Requirement: REQ-758 — A changed acceptance test fails the gate

The system SHALL fail `specgate check`, and so refuse `apply`, with `acceptance_not_sealed` naming the file, when a sealed acceptance test differs from its seal or is gone, saying to restore it or have a person approve the new version; and SHALL NOT count a change of line endings as a difference.

#### Scenario: SCN-758a — One byte

- GIVEN export-csv with `tests/acceptance/export.spec.ts` sealed
- WHEN one byte of the file is changed and `specgate check` runs
- THEN the gate fails with `acceptance_not_sealed` naming the file

#### Scenario: SCN-758b — Approved again

- GIVEN the same change after the edit
- WHEN a person approves its acceptance again
- THEN `acceptance_not_sealed` is gone

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-758.feature kind=functional status=Implemented -->

### Requirement: REQ-759 — The gate runs the sealed tests with the project's command

The system SHALL, for each open change with sealed acceptance tests, run the project's `acceptance_cmd`, with `{files}` replaced by the sealed paths, and fail the gate with `acceptance_red` and the command's last lines when it exits non-zero; and SHALL fail with `acceptance_no_command` when there are sealed tests and no `acceptance_cmd`; and SHALL NOT install anything in the project.

#### Scenario: SCN-759a — Red is red

- GIVEN sealed tests and `acceptance_cmd` set to a command that exits 1
- WHEN `specgate check` runs
- THEN the gate fails with `acceptance_red` and the command's output

#### Scenario: SCN-759b — No command

- GIVEN sealed tests and no `acceptance_cmd`
- WHEN `specgate check` runs
- THEN the gate fails with `acceptance_no_command`, and the project's files and dependencies are as they were

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-759.feature kind=functional status=Implemented -->

### Requirement: REQ-768 — Switching the guard off takes a person at a terminal

The system SHALL refuse `specgate config set agent_guard off` when its input is not a terminal and `SPECGATE_ASSUME_TTY` is not set, with `guard_needs_person`, saying switching the guard off is a person's act and writing nothing; and SHALL switch it as before at a terminal, and switch it on from anywhere.

> Found on 2026-11-26: the MCP tool that sets a setting passed `agent_guard off` to the CLI, a road the guard hook does not see.

#### Scenario: SCN-768a — An agent's call

- GIVEN a project with the guard on
- WHEN `specgate config set agent_guard off` runs with no terminal
- THEN it fails with `guard_needs_person`, and the guard is still on

#### Scenario: SCN-768b — A person at a terminal

- GIVEN the same project
- WHEN a person runs `specgate config set agent_guard off` at a terminal
- THEN the guard is off

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-768.feature kind=functional status=Implemented -->

### Requirement: REQ-769 — An MCP tool passes only the arguments it declares

The system SHALL, in the MCP server's tools that run the CLI, pass to the CLI only the arguments the tool's input schema declares, besides the project folder.

#### Scenario: SCN-769a — An undeclared argument

- GIVEN the MCP tool `specgate_config_set`, whose schema declares only the project folder
- WHEN it is called with `{ "projectDir": <dir>, "a": "agent_guard", "b": "off" }`
- THEN the CLI it runs is not given `agent_guard` or `off`, and the guard is still on

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-769.feature kind=functional status=Implemented -->

### Requirement: REQ-787 — A red suite caused by another requirement says so, and how to repair it

The system SHALL, when the project's tests fail during `specgate apply` and the failing tests name only requirements other than the ones being delivered, say in `done_tests_failed` which requirements are red and, as its fix, to repair their code — never their test — as part of the change, the design's scope judging new files only; SHALL name, in `specgate check`'s `check_tests_failed`, the requirements the failing tests name, with the same fix; and the instructions `specgate agents init` writes into AGENTS.md SHALL say the same.

> Measured on 2026-11-25: four of six Claude Code runs of the `recover` task stopped with their requirement done and REQ-001's test red, saying its repair was out of their scope.

#### Scenario: SCN-787a — REQ-001 is red while REQ-002 is delivered

- GIVEN REQ-002 with its test passing, and REQ-001's test failing
- WHEN the developer runs `specgate apply REQ-002`
- THEN it is refused with `done_tests_failed`, naming REQ-001, and its fix says to repair REQ-001's code, not its test

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-787.feature kind=functional status=Implemented -->

### Requirement: REQ-777 — Status names the approval a change waits for

The system SHALL, in `specgate status`, name `specgate change approve <id>` as the next command when the next requirement belongs to an open change nobody approved, with the reason that it waits for a person; and SHALL name the requirement's own next command once the change is approved.

#### Scenario: SCN-777a — A change nobody approved

- GIVEN export-csv open, its delta written, not approved
- WHEN the developer runs `specgate status`
- THEN the next command is `specgate change approve export-csv`, and once a person approved it, it is not

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-777.feature kind=functional status=Implemented -->

### Requirement: REQ-778 — A trace comment over several lines survives apply and archive

The system SHALL read a `specgate:trace` comment from its opening to its closing `-->` wherever it writes a field into it or gives a requirement a default feature file, so that a comment written over several lines keeps every field it holds through `apply` and `archive`.

#### Scenario: SCN-778a — The feature file it names stays its feature file

- GIVEN a requirement whose trace comment names `feature=features/pricing/dynamic_pricing.feature` on its second line
- WHEN it is applied and its change archived
- THEN its trace still names `features/pricing/dynamic_pricing.feature`, no other feature file is written for it, and `specgate check` passes

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-778.feature kind=functional status=Implemented -->

### Requirement: REQ-779 — A sealed test of an archived change is still checked and guarded

The system SHALL keep checking, in the gate's acceptance stage, and guarding, in the agent guards and the outside judge, an acceptance test sealed by a change that is now archived; a change that seals the same file later replaces its seal; and the fix for one that changed SHALL say to restore it or open a change that lists it and have a person approve it.

#### Scenario: SCN-779a — After the archive

- GIVEN export-csv's acceptance test sealed, and export-csv archived
- WHEN the test is changed and `specgate check` runs, or an agent's tool asks to write it
- THEN the gate fails with `acceptance_not_sealed`, and the write is refused with `acceptance_sealed`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-779.feature kind=functional status=Implemented -->

### Requirement: REQ-780 — The verdict names the fix for what a person approved

The system SHALL end `specgate check` with `check_approved_changed`, and the fix that clears it, when what fails the open changes is only something a person approved — a sealed requirement, a sealed acceptance test, the design's scope; SHALL end a failing acceptance stage with `check_acceptance_failed`; and SHALL name, in the fix of `approve_needs_person`, the `--layer` the refused command asked for.

#### Scenario: SCN-780a — A sealed test changed

- GIVEN export-csv's acceptance test sealed and then changed
- WHEN the developer runs `specgate check`
- THEN it fails with `acceptance_not_sealed` and `check_approved_changed`, and not with `check_change_invalid`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-780.feature kind=functional status=Implemented -->

### Requirement: REQ-800 — With `link: strict`, a comment does not link a test

The system SHALL, when `.specgate/gate.yaml` says `link: strict`, link a test file to a requirement or a scenario only when it names its id outside a comment — in a test's name, a tag, a string or the code — where a comment is `//`, `/* … */` or `#` to the end of the line, as the file's language writes it, and never inside a string; SHALL leave a `test=` in the trace and the code column as they are; and SHALL, without `link:` or with `link: mention`, link as before.

> Reported on 2026-11-27: a test file whose comment said "REQ-007" was REQ-007's test, and `apply` judged only that the suite passed.

#### Scenario: SCN-800a — A comment is not a link

- GIVEN `link: strict`, and `tests/login.test.js` whose only mention of REQ-007 is `// REQ-007: covered elsewhere`
- WHEN the matrix is derived
- THEN REQ-007 has no test, and `specgate apply REQ-007` is refused with `apply_no_test`, its fix saying a comment does not count under `link: strict`

#### Scenario: SCN-800b — A test's name is a link

- GIVEN `link: strict`, and `tests/login.test.js` with `test("REQ-007: a locked account is refused", …)`, and `const url = "http://x/REQ-008"` under a `// REQ-009` comment
- WHEN the matrix is derived
- THEN REQ-007 and REQ-008 are linked to `tests/login.test.js`, and REQ-009 is not

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-800.feature kind=functional status=Implemented -->

### Requirement: REQ-801 — The gate policy reads `link`

The system SHALL accept `link: mention` and `link: strict` in `.specgate/gate.yaml`, report any other value as a problem of the policy with the two values to use, and write in the file `specgate init` creates a commented `link: strict` line that says what it does.

#### Scenario: SCN-801a — A value the policy does not know

- GIVEN `.specgate/gate.yaml` with `link: tags`
- WHEN the policy is read
- THEN it has the problem "link `tags` is not mention or strict", and the fix names `link: strict`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-801.feature kind=functional status=Implemented -->

### Requirement: REQ-802 — A slow delivery names the faster command

The system SHALL, when `specgate apply` delivers a requirement and its test command took two minutes or more, while that command has neither `{files}` nor `{req}`, say after the delivery that the whole suite ran for one requirement, how long it took, and the command that runs only its tests: `specgate config set test_cmd_affected "<the test command> {files}"`, naming `docs/fast-gate.md`; and SHALL say nothing of it when the run was quicker or the command already takes `{files}` or `{req}`.

> Reported on 2026-11-27: each apply ran the whole suite with Testcontainers, several minutes per requirement; the project did not know `test_cmd_affected` existed.

#### Scenario: SCN-802a — The whole suite, slowly

- GIVEN `test_cmd` is `node slow.js`, which takes longer than the limit, and no `test_cmd_affected`
- WHEN the Developer runs `specgate apply REQ-001`
- THEN REQ-001 is Implemented, and the output names `specgate config set test_cmd_affected "node slow.js {files}"` and `docs/fast-gate.md`

#### Scenario: SCN-802b — Already scoped

- GIVEN the same slow command, as `test_cmd_affected` with `{files}`
- WHEN the Developer runs `specgate apply REQ-001`
- THEN the output does not name `test_cmd_affected`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-802.feature kind=functional status=Implemented -->

### Requirement: REQ-808 — A matrix checked out with CRLF is current

The system SHALL treat `docs/specs/traceability.md` as current when it differs from the matrix Specgate would generate only in its line endings (`\r\n` for `\n`), in `validate` and wherever the matrix is compared, without rewriting it; and SHALL still report `matrix_stale` when any other character differs.

> Reported on 2026-11-27: a fresh Windows worktree (`core.autocrlf=true`) failed `validate` with a current matrix.

#### Scenario: SCN-808a — CRLF, same rows

- GIVEN a project whose generated matrix is current, rewritten with CRLF line endings
- WHEN the Developer runs `specgate validate`
- THEN no `matrix_stale` is reported

#### Scenario: SCN-808b — CRLF, a row changed

- GIVEN the same matrix with CRLF line endings and one row's status changed
- WHEN the Developer runs `specgate validate`
- THEN `matrix_stale` is reported

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-808.feature kind=functional status=Implemented -->

### Requirement: REQ-809 — The evidence keeps what a workspace's runner wrote

The system SHALL, when it keeps the evidence of a requirement's scenarios (`apply`, `evidence before`, `reproduce run`), copy the files written during that run under `test-results/` and under the `test-results/` of each workspace the root `package.json` declares, a workspace's files under `artifacts/<workspace>/`.

> Reported on 2026-11-27: Playwright ran in `apps/web` and wrote `apps/web/test-results/`; the evidence kept nothing.

#### Scenario: SCN-809a — A screenshot in a workspace

- GIVEN a project whose `package.json` declares the workspace `apps/*`, and a `bdd_cmd` that writes `apps/web/test-results/flow/test-finished-1.png`
- WHEN the Developer runs `specgate evidence before REQ-001`
- THEN `.specgate/evidence/REQ-001/before/artifacts/apps/web/flow/test-finished-1.png` exists, and `run.json` lists it

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-809.feature kind=functional status=Implemented -->

### Requirement: REQ-810 — Doctor sees a workspace's runner and its Playwright config

The system SHALL, in `specgate doctor`, count the scenarios as executed when `bdd_cmd` is set or the root or a declared workspace has a Gherkin runner (playwright-bdd among them); and SHALL check for screenshots and video the Playwright config at the root or, when there is none, in a declared workspace, whenever `bdd_cmd` names Playwright or that config uses playwright-bdd.

> Reported on 2026-11-27: with playwright-bdd in `apps/web` and `bdd_cmd` set to an npm script, doctor said nothing executes the scenarios, and never named the missing screenshots.

#### Scenario: SCN-810a — playwright-bdd in a workspace

- GIVEN a project with `bdd_cmd: npm run test:bdd -- --grep "{tags}"`, the workspace `apps/web` whose `playwright.config.ts` uses playwright-bdd with no `screenshot` or `video`, and a well-formed feature file
- WHEN the Developer runs `specgate doctor`
- THEN the scenarios line does not say "no Gherkin runner", and `doctor_evidence_media` is reported

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-810.feature kind=functional status=Implemented -->

### Requirement: REQ-803 — A requirement's run before its code is kept as its before

The system SHALL keep, as `.specgate/evidence/<REQ>/before/`, a run of the requirement's scenarios made before its code — when `specgate reproduce run` sees a bug red, and when the Developer runs `specgate evidence before <REQ>…` — with the command, its exit code, its duration, the end of its output, and the files the runner wrote under `test-results/` during it, those files kept out of git; whether the run passed or failed. The `apply` step every agent tool is given SHALL say to take it once the test is written and before the code.

#### Scenario: SCN-803a — Before the code, red

- GIVEN `bdd: required`, a `bdd_cmd` whose run for REQ-031 fails and writes `test-results/checkout/screenshot.png`
- WHEN the Developer runs `specgate evidence before REQ-031`
- THEN `.specgate/evidence/REQ-031/before/run.json` holds the command with `@REQ-031` and a non-zero exit code, and `before/artifacts/checkout/screenshot.png` exists

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-803.feature kind=functional status=Implemented -->

### Requirement: REQ-804 — A delivery keeps its after beside its before

The system SHALL keep the evidence `apply` keeps (REQ-680) where it keeps it, leave `before/` as it is, and name the before — its command, exit code and time — in `evidence.json` when one was kept.

#### Scenario: SCN-804a — Delivered after its before

- GIVEN REQ-031 with a before
- WHEN `specgate apply REQ-031` delivers it with its scenarios green
- THEN `.specgate/evidence/REQ-031/evidence.json` has exit code 0 and names the before's exit code, and `before/run.json` is unchanged

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-804.feature kind=functional status=Implemented -->

### Requirement: REQ-805 — Doctor says when the runner keeps no pictures

The system SHALL warn, on `specgate doctor`, with `doctor_evidence_media` when `bdd_cmd` runs Playwright and its config does not set `screenshot` and `video` under `use`, the fix naming the lines to add; and SHALL say nothing of a runner it does not read.

#### Scenario: SCN-805a — Playwright without screenshots

- GIVEN `bdd_cmd` runs `npx bddgen && npx playwright test`, and `playwright.config.ts` with no `screenshot:` under `use`
- WHEN the Developer runs `specgate doctor`
- THEN it warns `doctor_evidence_media`, its fix naming `screenshot: 'on'` and `video: 'on'`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-805.feature kind=functional status=Implemented -->

### Requirement: REQ-806 — A requirement is drawn before and after, the same way every time

The system SHALL draw, as Mermaid, a sequence diagram of each scenario of a requirement — its actor and the system, its GIVEN steps as a note, a message from the actor for each `METHOD /path` a WHEN step names (or the step itself when it names none), and its THEN steps as replies — from the spec at the base and from the spec now, and a class diagram of the files its code column links — their classes, public members and parents, with the members added or removed since the base in a note — at the base and now, for TypeScript, JavaScript, Java, Kotlin, C# and Python; the same input giving the same text. The evidence page draws the code as REQ-811 and REQ-812 say.

#### Scenario: SCN-806a — A call added to a flow

- GIVEN REQ-031 whose scenario at the base sends `POST /api/orders`, and now also `POST /api/payments`
- WHEN its diagrams are drawn
- THEN the before has one call and the after two, both from the actor to the system

#### Scenario: SCN-806b — A method added to a class

- GIVEN `src/orders.ts`, linked to REQ-031, whose class `Orders` has `place()` at the base and `place()` and `refund()` now
- WHEN its diagrams are drawn
- THEN the after's class `Orders` lists `refund()`, marked as added

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-806.feature kind=functional status=Implemented -->

### Requirement: REQ-807 — One page shows a change's evidence

The system SHALL write, on `specgate evidence <change>`, `docs/specs/changes/<change>/EVIDENCE.md`: per requirement of the change, its before and after side by side — the last screenshot of each test, copied beside the page when under 300 KB —, its diagrams, and the paths of its videos and traces; and, for a requirement with no before, no after or no pictures, a line saying which and the command that gets it.

#### Scenario: SCN-807a — One before, one missing

- GIVEN draft-orders with REQ-031, which has a before and an after with screenshots, and REQ-032, delivered with no before
- WHEN the Developer runs `specgate evidence draft-orders`
- THEN EVIDENCE.md shows REQ-031's two screenshots side by side, and says REQ-032 has no before with `specgate evidence before REQ-032`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-807.feature kind=functional status=Implemented -->

### Requirement: REQ-811 — The requirement's code as a UML class diagram

The system SHALL draw on the evidence page, per language of a requirement's code, one Mermaid class diagram of the slice the requirement touches — the types of its files, the types they reference up to two steps away, the implementations of its interfaces, and the types that hold one of its types as an attribute — with, for Java and TypeScript, each attribute and operation typed and with its visibility, the stereotypes `interface`, `record`, `enumeration` (with its literals) and `abstract`, associations named by the attribute with multiplicity `1` or `0..*`, dependencies from operation signatures, generalizations and realizations; and SHALL colour the types not at the base and those whose members changed, naming them under the diagram; the same code giving the same text.

#### Scenario: SCN-811a — A use case and its port

- GIVEN `ReviewOrder.java`, which names REQ-041, holding a `private final Classifier classifier` and `public Mono<Decision> execute(String text)`, `Classifier` an interface implemented by `AiClassifier`, and `Decision` an enum `ALLOW, DENY`
- WHEN the evidence diagrams of REQ-041 are drawn
- THEN the class diagram shows `ReviewOrder --> "1" Classifier : classifier`, `Classifier <|.. AiClassifier`, `+execute(text : String) Mono~Decision~` and `Decision` as `<<enumeration>>` with `ALLOW` and `DENY`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-811.feature kind=functional status=Implemented -->

### Requirement: REQ-812 — A scenario followed through the code as a UML sequence

The system SHALL draw a scenario whose WHEN names `METHOD /path`, or that goes through a screen whose web code calls `/api/...` beside the requirement's id, as a numbered Mermaid sequence diagram from the code: the actor, the web app when through a screen, and one lifeline per object from the endpoint the code declares (Spring `@*Mapping`, JAX-RS `@Path`) — each call with its parameters and types, each reply with the type it returns or its HTTP status, with activations — following the calls on attributes, parameters and locals into the project's types, an interface's only implementation in its place, up to four levels, drawing a collaborator from outside the project without entering it, and a class's static operation on the class's own lifeline — leaving out the platform's value and utility types (a string, a date, a clock, a list), a private helper that calls no one and throws nothing, and a builder's repeated calls; SHALL end a scenario whose THEN names an error at the exception the code throws with that code or that message — its own type, or a generic type at the one throw that carries them — drawn back to the actor; and SHALL draw from the steps a scenario that reaches no declared endpoint.

#### Scenario: SCN-812a — From the endpoint to the port

- GIVEN `OrderController` mapped to `POST /api/orders` with `@ResponseStatus(HttpStatus.CREATED)`, calling `review.execute(text)`, and `ReviewOrder.execute` calling `classifier.classify(text)`
- WHEN REQ-041's scenario that sends `POST /api/orders` is drawn
- THEN the sequence has lifelines `:OrderController`, `:ReviewOrder` and `:AiClassifier`, the messages `execute(text : String)` and `classify(text : String)` in that order, and the reply `201 Created` to the actor

#### Scenario: SCN-812b — No endpoint in the code

- GIVEN a scenario that sends `POST /api/unknown`, which no controller declares
- WHEN it is drawn
- THEN the diagram is the one from its steps, with `participant S as System`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-812.feature kind=functional status=Implemented -->

### Requirement: REQ-813 — Archive closes the change's evidence

The system SHALL, on `specgate archive <change>` in a project whose gate policy has `bdd: required` or `evidence: required`, write the change's `EVIDENCE.md` before the change moves, so the archived change holds it current; SHALL name each requirement of the change delivered with no before (`archive_no_before`), as a warning, or, under `evidence: required`, as an error that refuses the archive unless `--force` is passed; and SHALL accept `evidence: required` or `evidence: optional` in `.specgate/gate.yaml`.

#### Scenario: SCN-813a — The page goes with the change

- GIVEN draft-orders, whose REQ-031 is Implemented with a before and an after, in a project with `bdd: required`
- WHEN the Developer runs `specgate archive draft-orders`
- THEN the archived change holds EVIDENCE.md with REQ-031's section

#### Scenario: SCN-813b — No before, required

- GIVEN the same change with REQ-032 Implemented with no before, and `evidence: required`
- WHEN the Developer runs `specgate archive draft-orders`
- THEN it is refused with `archive_no_before` naming REQ-032; with `--force` it is archived

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-813.feature kind=functional status=Implemented -->

### Requirement: REQ-814 — The evidence page compares with the base the person names

The system SHALL accept `--base <ref>` on `specgate evidence <change>` and draw the page's diagrams at the base against that ref; without it, the base `check --affected` uses.

#### Scenario: SCN-814a — The base named

- GIVEN a change whose code changed since the commit `base-tag`
- WHEN the Developer runs `specgate evidence draft-orders --base base-tag`
- THEN the diagrams at the base are those of `base-tag`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-814.feature kind=functional status=Implemented -->

### Requirement: REQ-815 — The page says why each scenario was red

The system SHALL show on the evidence page, per requirement, one row per scenario its runner reported, read from Playwright's list output kept with the before and the after: on each side whether it passed or failed, its time, and for a failure the step that failed and its `Error:`, `Expected:` and `Received:` lines.

#### Scenario: SCN-815a — Red before, green after

- GIVEN REQ-031 whose before log has `✘ … › Paying @REQ-031 (18.7s)` failing at `Then the response is 422` with `Expected: 422` and `Received: 500`, and whose after log has `✓ … › Paying @REQ-031 (10.5s)`
- WHEN the Developer runs `specgate evidence draft-orders`
- THEN the page's row for Paying shows ✘ 18.7s with `Expected: 422 · Received: 500` before, and ✓ 10.5s after

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-815.feature kind=functional status=Implemented -->

### Requirement: REQ-816 — The page shows each call to the service, before and after

The system SHALL read each Playwright `trace.zip` kept with a requirement's before and after and show on the page each call its tests made to the project's service — a path under `/api/` or a call made through the test's request context — with its method, path, status and its request and response bodies, paired before and after by method and path — a path segment that is a record's number (digits, a UUID, `INC-2026-000007`) read as `{id}`, and a body that differs only in such a number not shown as changed —, every JSON value whose key names a token, password, secret, cookie or authorization replaced by `«hidden»`; and `specgate doctor` SHALL ask for `trace: 'on'` beside screenshots and video.

#### Scenario: SCN-816a — 500 then 422

- GIVEN REQ-031's before trace with `POST /api/orders` answered 500, and its after trace with the same call answered 422 `{"code":"order_unclear"}`, and a `POST /api/session` answered `{"token":"abc"}`
- WHEN the Developer runs `specgate evidence draft-orders`
- THEN the page shows `POST /api/orders` with 500 before and 422 after, the after's body with `order_unclear`, and the session's token as `«hidden»`, never `abc`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-816.feature kind=functional status=Implemented -->

### Requirement: REQ-817 — The page shows what the AI model decided

The system SHALL set `SPECGATE_AI_LOG` to the absolute path of `test-results/specgate/ai-decisions.jsonl`, emptied first, on every run of a requirement's scenarios it makes (`evidence before`, `apply`, `reproduce run`), keep that file with the run's artifacts, and show its lines on the evidence page, before and after: each line's `model`, `input`, `output` and `ms`.

#### Scenario: SCN-817a — The model's verdict

- GIVEN a `bdd_cmd` that writes `{"model":"llama3.2","input":"Haz eso","output":{"category":"C"},"ms":812}` to `$SPECGATE_AI_LOG`
- WHEN the Developer runs `specgate evidence before REQ-031`, then `specgate evidence draft-orders`
- THEN the page shows, before, `llama3.2`, `Haz eso`, `{"category":"C"}` and `812 ms`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-817.feature kind=functional status=Implemented -->

### Requirement: REQ-818 — The evidence as one web page

The system SHALL, on `specgate evidence <change> --html`, write `docs/specs/changes/<change>/EVIDENCE.html` beside `EVIDENCE.md`: one HTML document in English that opens with no server, holding the same evidence — each requirement's screens before and after as images inside the page (each up to 2 MB, a larger one named), its scenarios, calls to the service and AI decisions, each sequence diagram at the base and now side by side, its class diagrams — with Mermaid loaded from a pinned CDN build; and, on `--open`, which implies `--html`, SHALL open it in the browser, except when `CI` or `SPECGATE_NO_OPEN` is set.

#### Scenario: SCN-818a — One page, pictures inside

- GIVEN draft-orders whose REQ-031 has a before and an after, each with a screenshot
- WHEN the Developer runs `specgate evidence draft-orders --html`
- THEN EVIDENCE.html exists beside EVIDENCE.md, holds both screenshots as `data:image/png;base64` and REQ-031's title, loads Mermaid from `cdn.jsdelivr.net/npm/mermaid@`, and names no file it needs beside it

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-818.feature kind=functional status=Implemented -->

### Requirement: REQ-819 — A failed delivery is kept as an attempt

The system SHALL, when `specgate apply` runs a requirement's scenarios and they fail, keep the run as `.specgate/evidence/<REQ>/attempts/<n>/` — `run.json`, `run.log` and the artifacts the run wrote, out of git, `n` counting from 1 — and name it in `apply_bdd_failed`; SHALL list the attempts in the delivery's `evidence.json` and on the evidence page, each with the scenarios that failed and why, and what the AI model decided in it; and SHALL remove them when a new before is taken.

#### Scenario: SCN-819a — Flaky, then delivered

- GIVEN REQ-031 whose scenarios fail twice — the AI log saying `{"category":"A"}` — and then pass
- WHEN the Developer runs `specgate apply REQ-031` three times, then `specgate evidence draft-orders`
- THEN attempts 1 and 2 are kept, the first refusal names `attempts/1`, `evidence.json` lists both, and the page's "Failed attempts" shows each with `Received: 202` and `{"category":"A"}`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-819.feature kind=functional status=Implemented -->

### Requirement: REQ-821 — On main, the evidence compares with the commit before the change

The system SHALL, when `specgate evidence` or `specgate change archive` is given no `--base` and the base the gate measures from is HEAD itself, compare the evidence's diagrams with the parent of the first commit that holds the change's folder; and SHALL keep the gate's base when the change is not committed yet or a `--base` is named.

#### Scenario: SCN-821a — Delivered on main

- GIVEN a project on `main` whose change `draft-orders` was committed, then `Orders.refund()` added in a later commit
- WHEN the Developer runs `specgate evidence draft-orders`
- THEN EVIDENCE.md says "Changed: `Orders` — added `+refund()`", not "Unchanged since the base"

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-821.feature kind=functional status=Implemented -->

### Requirement: REQ-822 — The adoption baseline is not a feature runner's scenario

The system SHALL, on `specgate migrate bdd` — and on `specgate adopt` or `specgate init` when they write `bdd: required` —, tag the adoption baseline scenario ("Existing test suite stays green") `@skip` once, with a comment that the test command the gate runs keeps it, and report it; and SHALL warn `bdd_baseline_runs` on the gate while `bdd: required` and the baseline scenario is not tagged `@skip`.

#### Scenario: SCN-822a — Migrated with the baseline

- GIVEN a project with `features/adoption/baseline.feature` untagged and `bdd: required`
- WHEN the Developer runs `specgate check`, then `specgate migrate bdd`, then `specgate check` again
- THEN the first check warns `bdd_baseline_runs`, the migration tags the scenario `@skip` and says so, and the second check does not warn

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-822.feature kind=functional status=Implemented -->

### Requirement: REQ-823 — apply shows the scenarios as a stage

The system SHALL, when `specgate apply` runs a requirement's scenarios on a terminal, show them as a stage after the tests — `Scenarios` and the command it ran, passed or failed — as it shows the specification, the architecture and the tests.

#### Scenario: SCN-823a — Delivered with its scenarios

- GIVEN REQ-031 approved, with `bdd: required` and a `bdd_cmd` that passes for `@REQ-031`
- WHEN the Developer runs `specgate apply REQ-031`
- THEN the output shows `Scenarios` and the command after `Tests`, and REQ-031 is delivered

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-823.feature kind=functional status=Implemented -->

### Requirement: REQ-824 — Each sequence says whether the run agrees

The system SHALL, under each scenario's sequence on the evidence page, say whether it matches the run — the run called the endpoint the diagram draws and ended the same way, success or error — or differs from it, naming what the run called and answered; SHALL read the run's calls from the scenario's Playwright trace and from what the project's server recorded in `SPECGATE_HTTP_LOG` (one JSON line per call: `at`, `method`, `path`, `status`, `ms`) during the scenario's time in its trace; SHALL set `SPECGATE_HTTP_LOG`, emptied first, for every run of the scenarios; SHALL say when a sequence could not be checked, and when it was drawn from the steps alone; and SHALL list the server's calls in the calls table, paired within each scenario.

#### Scenario: SCN-824a — A refusal the code reading missed

- GIVEN a screen's scenario whose sequence, read from the code, ends in `201 Created`, and the server's log recording `POST /api/orders` answered 422 during the scenario
- WHEN the Developer runs `specgate evidence draft-orders`
- THEN under the sequence the page says "Read from the code, and the run differs: it ends in `201 Created`; `POST /api/orders` answered 422."

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-824.feature kind=functional status=Implemented -->

### Requirement: REQ-880 — Who may approve, in the gate's policy

The system SHALL accept in `.specgate/gate.yaml` an `approval:` with `via: github_review` and `approvers:`, a list of GitHub logins, written as a block or on one line; SHALL fail `validate --strict` with `gate_policy_invalid` when `via` is anything else or the list is empty, naming each problem with its fix; and SHALL, without `approval:`, check approvals as before and read no review.

> Measured on 2026-12-10: `change approve` wants a terminal and the studio wants its page's `Origin`; a process can fake both (issue #574).

#### Scenario: SCN-880a — Written on one line

- GIVEN a project whose `.specgate/gate.yaml` says `approval: { via: github_review, approvers: [ana, luis] }`
- WHEN `specgate validate --strict` runs
- THEN it reports no `gate_policy_invalid`

#### Scenario: SCN-880b — A policy that cannot be read

- GIVEN a `.specgate/gate.yaml` whose `approval:` says `via: signature` and lists no approvers
- WHEN `specgate validate --strict` runs
- THEN it fails with `gate_policy_invalid` naming `signature` and the empty list of approvers

#### Scenario: SCN-880c — No policy, nothing changes

- GIVEN a branch that approves the change export-csv, in a project whose gate.yaml has no `approval:`, inside a pull request's CI
- WHEN `specgate check` runs
- THEN it reads no review and says nothing of reviews

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-880.feature kind=functional status=Implemented -->

### Requirement: REQ-881 — The changes a pull request carries

The system SHALL, under `approval: { via: github_review }`, take as carried by the branch each change whose approval — its `approvals.json`, else the `approved:` line of its `change.yaml` — is not empty and differs from the same change's at the merge base with the base `check` compares with, or, without one, the pull request's base branch; SHALL count a change the branch archived in a folder the base does not have; SHALL NOT ask again for a change whose approval the base already holds; and SHALL, with no base to read, carry every open change that has an approval.

#### Scenario: SCN-881a — Approved on the branch

- GIVEN a branch of main that approves the open change export-csv
- WHEN `specgate check --base main` runs with the approval policy and no pull request
- THEN it names export-csv as a change whose approval was not checked

#### Scenario: SCN-881b — Approved on the base, archived on the branch

- GIVEN export-csv approved on main, and a branch that only archives it
- WHEN `specgate check --base main` runs with the approval policy
- THEN it names no change of the branch

#### Scenario: SCN-881c — Approved and archived on the branch

- GIVEN a branch of main that approves export-csv and archives it
- WHEN `specgate check --base main` runs with the approval policy and no pull request
- THEN it names export-csv

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-881.feature kind=functional status=Implemented -->

### Requirement: REQ-882 — An approval counts once an approver approves the pull request

The system SHALL, under `approval: { via: github_review }` and inside a pull request's CI, read the pull request's reviews from GitHub and fail `specgate check` with `approval_review_missing` for each change the branch carries when no listed approver's last review that approves, requests changes or is dismissed is an approval, naming the change, the pull request and who may approve; and SHALL pass when one is.

#### Scenario: SCN-882a — No review

- GIVEN a branch that approves export-csv, under `approvers: [ana, luis]`, in the CI of pull request 7, which has no review
- WHEN `specgate check` runs
- THEN it fails with `approval_review_missing` naming export-csv, pull request 7, ana and luis

#### Scenario: SCN-882b — Approved by a listed approver

- GIVEN the same pull request, approved on GitHub by Ana
- WHEN `specgate check` runs
- THEN it says nothing of `approval_review_missing`, and the gate passes

#### Scenario: SCN-882c — Approved by someone else, or taken back

- GIVEN the same pull request, approved by mallory, who is not listed, and by luis, whose later review requests changes
- WHEN `specgate check` runs
- THEN it fails with `approval_review_missing` naming export-csv

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-882.feature kind=functional status=Implemented -->

### Requirement: REQ-883 — When the reviews cannot be read

The system SHALL, under `approval: { via: github_review }` with a change the branch carries, fail `specgate check` with `approval_review_unavailable` inside a pull request's CI when it has no repository or no token to read the reviews, or GitHub fails or refuses, saying which and what token to give; and SHALL, outside a pull request, warn with `approval_review_not_checked` that the approvals were not checked against a review, naming the changes and that the pull request's CI checks them, and let the gate pass.

#### Scenario: SCN-883a — No token

- GIVEN a branch that approves export-csv, in the CI of pull request 7, with no `GITHUB_TOKEN`
- WHEN `specgate check` runs
- THEN it fails with `approval_review_unavailable`, saying no token was given

#### Scenario: SCN-883b — GitHub refuses

- GIVEN the same pull request, with a token that GitHub answers with 403
- WHEN `specgate check` runs
- THEN it fails with `approval_review_unavailable` naming 403

#### Scenario: SCN-883c — No pull request

- GIVEN a branch that approves export-csv, on a machine with no pull request to read
- WHEN `specgate check` runs
- THEN it warns with `approval_review_not_checked` naming export-csv, and the gate passes

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-883.feature kind=functional status=Implemented -->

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

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-885.feature kind=functional status=Implemented -->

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

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-886.feature kind=functional status=Implemented -->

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

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-887.feature kind=functional status=Implemented -->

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

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-888.feature kind=functional status=Implemented -->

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

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-889.feature kind=functional status=Implemented -->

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

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-890.feature kind=functional status=Implemented -->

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

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-891.feature kind=functional status=Implemented -->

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

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-892.feature kind=functional status=Implemented -->

### Requirement: REQ-920 — One base branch for every command, gitflow included

The system SHALL find the base branch a change is measured against in one way for every command that compares with it — the id check, `check --affected`, the quality checks, `drift`, the evidence page and a ticket's commits — taking the first of: `--base`; `SPECGATE_BASE`; the branch a pull request targets in CI (`GITHUB_BASE_REF`, `CI_MERGE_REQUEST_TARGET_BRANCH_NAME`, `SYSTEM_PULLREQUEST_TARGETBRANCH` with any `refs/heads/` dropped, `CHANGE_TARGET`); the `pr: base:` of `alm.config.yaml`; by gitflow, for a branch named `feature/…` or `bugfix/…`, `develop`, and for one named `release/…` or `hotfix/…`, `main` else `master`; the remote's default branch; then `main`, `master` or `develop` — keeping, of the inferred ones, only a branch that exists and shares history with HEAD; SHALL read the current branch from git, or in a detached CI checkout from `GITHUB_HEAD_REF`, `GITHUB_REF_NAME`, `CI_COMMIT_REF_NAME`, `BUILD_SOURCEBRANCH` or `BRANCH_NAME`; and SHALL say which base it took and why wherever it already names the base.

#### Scenario: SCN-920a — A feature branch of a gitflow project compares with develop

- GIVEN a repository whose remote's default branch is `main`, with `main`, `develop` started from it with one more commit, and `feature/cart` started from `develop`
- WHEN the developer runs `specgate quality run --stage attempt --json` on `feature/cart` with no `--base`
- THEN the base is `develop`, and only the files `feature/cart` changed count as changed

#### Scenario: SCN-920b — A hotfix branch compares with main

- GIVEN the same repository and `hotfix/1.0.1` started from `main`
- WHEN the developer runs `specgate quality run --stage attempt --json` on it
- THEN the base is `main`

#### Scenario: SCN-920c — A pull request in CI compares with its target

- GIVEN the same repository, on a detached HEAD at `feature/cart`'s commit, with `GITHUB_BASE_REF=develop`
- WHEN the developer runs `specgate quality run --stage attempt --json`
- THEN the base is `develop`, said to come from the pull request

#### Scenario: SCN-920d — A trunk-based project is judged as before

- GIVEN a repository with only `main` and a branch `my-change` started from it
- WHEN the developer runs `specgate quality run --stage attempt --json` on `my-change`
- THEN the base is `main`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-920.feature kind=functional status=Implemented -->

### Requirement: REQ-921 — A base that was named and cannot be used is not replaced

The system SHALL, when `--base` or `SPECGATE_BASE` names a ref that does not exist here or shares no history with HEAD, not fall back to another branch: it SHALL treat the base as not found, naming the ref and that it must be fetched or corrected.

#### Scenario: SCN-921a — A typo in --base is not silently replaced by main

- GIVEN a repository with `main` and a branch started from it
- WHEN the developer runs `specgate quality run --stage attempt --base mian`
- THEN it warns that the base `mian` was not found, naming it, and does not measure against `main`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-921.feature kind=functional status=Implemented -->

### Requirement: REQ-922 — A stale local branch is not the base

The system SHALL, when an inferred base branch exists both locally and as `origin/<branch>`, take `origin/<branch>` unless the local branch already contains it, so a local `develop` nobody updated does not make every commit merged since look like the change's.

#### Scenario: SCN-922a — Origin's develop wins over a stale local one

- GIVEN a clone whose local `develop` is two commits behind `origin/develop`, and `feature/cart` started from `origin/develop`
- WHEN the developer runs `specgate quality run --stage attempt --json` on `feature/cart`
- THEN the base is `origin/develop`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-922.feature kind=functional status=Implemented -->

### Requirement: REQ-956 — On the base branch there is nothing to compare with

The system SHALL never take as the base an inferred candidate that is the branch checked out, and when that leaves no base SHALL say that this is the base branch, with nothing to compare with — the id check skipped saying so, no change to the gate's controls reported, the changed files being the uncommitted and untracked ones only, and the base counted as known, so `check --ci` on the base branch does not fail with `quality_base_unknown`; a base someone named is used as before.

#### Scenario: SCN-956a — The first check after adopting, on main

- GIVEN a repository with only `main`, adopted with uncommitted `.specgate/gate.yaml`
- WHEN the developer runs `specgate check` on `main`
- THEN no `controls_changed_on_branch` warning is shown, and the id check says this is the base branch

#### Scenario: SCN-956b — A CI build of main

- GIVEN a repository with only `main`, on `main`, with no uncommitted change
- WHEN `specgate quality run --stage ci --json` runs
- THEN no check fails for an unknown base, and no file counts as changed

#### Scenario: SCN-956c — A branch still compares with main

- GIVEN the same repository and a branch `my-change` started from `main`
- WHEN the developer runs `specgate quality run --stage attempt --json` on `my-change`
- THEN the base is `main`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-956.feature kind=functional status=Implemented -->

### Requirement: REQ-977 — A requirement is delivered when each of its scenarios is proved

The system SHALL, on `specgate apply <REQ>`, refuse with `apply_scenario_not_proved` a requirement with a scenario that nothing proves, naming each one; a scenario is proved when a test of the project names its `SCN` id, or its title when it has no id, in any test file, or when the requirement's scenarios ran through `bdd_cmd` as REQ-979 says; a test that names only the requirement proves none of them, even when the requirement has a single scenario. It SHALL NOT refuse for this under `coverage: off`, nor a requirement whose `test=` names a test that existed on the base branch, for which it warns. `specgate check --base <ref>` SHALL fail the same way for each requirement delivered since that base.

> In the exam, "archived, unarchived, or its password changes" was delivered with a test of the password only: the tests named REQ-004 and no scenario, and the check of the scenarios is skipped when none is named.

#### Scenario: SCN-977a — One case without a test

- GIVEN REQ-031 with SCN-031a and SCN-031b, and one test, which names SCN-031a
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses with `apply_scenario_not_proved` naming SCN-031b, and REQ-031 is not Implemented

#### Scenario: SCN-977b — The test names only the requirement

- GIVEN REQ-031 with SCN-031a and SCN-031b, and one test, which names REQ-031 and neither scenario
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses with `apply_scenario_not_proved` naming SCN-031a and SCN-031b

#### Scenario: SCN-977c — Each case in its own test file

- GIVEN REQ-031 with SCN-031a named in one test file and SCN-031b in another
- WHEN the Developer runs `specgate apply REQ-031`
- THEN REQ-031 is Implemented, and `specgate check` reports no `scenario_not_covered` for it

#### Scenario: SCN-977d — A single case

- GIVEN REQ-032 with the one scenario SCN-032a, and a test that names REQ-032 only
- WHEN the Developer runs `specgate apply REQ-032`
- THEN apply refuses with `apply_scenario_not_proved` naming SCN-032a, and delivers once the test names it

#### Scenario: SCN-977e — Delivered by hand on a branch

- GIVEN a branch that writes REQ-031 as Implemented in the specification while no test names SCN-031b
- WHEN CI runs `specgate check --base main`
- THEN the gate fails naming SCN-031b

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-977.feature kind=functional status=Implemented -->

### Requirement: REQ-978 — A skipped test proves nothing

The system SHALL NOT count as the proof of a requirement or a scenario a test that its file marks as not to be run — `skip`, `todo`, `xit`, `xtest` and `xdescribe` in JavaScript and TypeScript, `@Disabled` and `@Ignore` in Java and Kotlin, `skip` and `skipif` in Python —, nor any test of a file that ends the process before its first test; `apply` SHALL refuse as when there is no test, saying that the one it found is skipped and where.

> A delivered requirement whose only test is skipped passed the gate, inside the harness too.

#### Scenario: SCN-978a — The only test is skipped

- GIVEN REQ-032 whose only test is `test.skip("REQ-032 …")`
- WHEN the Developer runs `specgate apply REQ-032`
- THEN apply refuses, naming the file and saying that the test is skipped

#### Scenario: SCN-978b — A skipped test next to one that runs

- GIVEN REQ-032 whose scenario SCN-032a is named by a test that runs and by another, skipped
- WHEN the Developer runs `specgate apply REQ-032`
- THEN REQ-032 is Implemented

#### Scenario: SCN-978c — The test of a delivered requirement is skipped

- GIVEN a delivered REQ-032 whose only test is then marked skipped
- WHEN CI runs `specgate check`
- THEN the gate fails naming REQ-032

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-978.feature kind=functional status=Implemented -->

### Requirement: REQ-979 — A run in which no scenario ran is not a proof

The system SHALL count a run of `bdd_cmd` as the proof of a requirement's scenarios only when it ends well and a scenario ran: for Cucumber, Playwright and Maven or Gradle commands, when the project depends on a Gherkin runner and the runner's output does not say that none ran; `apply` SHALL refuse with `apply_no_scenario_ran` otherwise. Of a command of the project's own whose output says neither, it SHALL say in the evidence that whether a scenario ran is not known, and it SHALL NOT count it for REQ-977. `specgate evidence before` SHALL keep a run in which no scenario ran as what it is, not as the requirement's red run, and say so.

> Five deliveries of the exam were proved by a plain Maven test run that ignored the scenario tags; none of the five worked. A "before" was kept from a Maven that could not start.

#### Scenario: SCN-979a — A command that ignores the scenarios

- GIVEN a Maven project with no Cucumber, `bdd: required`, and `bdd_cmd: mvn test -Dcucumber.filter.tags="{tags}"`, which passes
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses with `apply_no_scenario_ran`, and no evidence of a delivery is kept

#### Scenario: SCN-979b — The runner found none

- GIVEN a `bdd_cmd` that runs Cucumber, passes, and prints `0 scenarios`
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses with `apply_no_scenario_ran`

#### Scenario: SCN-979c — The before could not run

- GIVEN a `bdd_cmd` that fails before any scenario starts
- WHEN the Developer runs `specgate evidence before REQ-031`
- THEN `before/run.json` says that no scenario ran, and the command does not call it red

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-979.feature kind=functional status=Implemented -->

### Requirement: REQ-980 — Approving a change gives its scenarios their ids

The system SHALL, when a person approves a change, give each scenario of its delta that has none the id `SCN-<requirement number><letter>`, the next letter free, before the approval seals the text, and say which it wrote.

> None of the 14 changes Codex opened in the exam gave its scenarios an id: no test could name one.

#### Scenario: SCN-980a — Scenarios with no id

- GIVEN a change whose REQ-031 has a scenario SCN-031a and another with only a title
- WHEN a person runs `specgate change approve draft-orders`
- THEN the second is SCN-031b in the delta and in REQ-031's feature file, and the change is approved

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-980.feature kind=functional status=Implemented -->

### Requirement: REQ-981 — Approving what is approved says so

The system SHALL, when `specgate change approve <id>` is run on a change or layer whose current text is already approved, answer that it is already approved, by whom and when, and that the work can go on, write nothing, and end well — whoever runs it, at a terminal or not.

> An agent told of the approval ran the command, read that approving is a person's act, believed it was still blocked, and wrote no code.

#### Scenario: SCN-981a — An agent asks for what a person already gave

- GIVEN a change a person approved, its text unchanged
- WHEN an agent runs `specgate change approve draft-orders` with no terminal
- THEN it answers that the change is already approved and exits 0, and approvals.json is unchanged

#### Scenario: SCN-981b — The text changed since

- GIVEN a change whose delta was edited after its approval
- WHEN an agent runs `specgate change approve draft-orders` with no terminal
- THEN it is refused with `approve_needs_person`

<!-- specgate:trace actor=Agent feature=features/trusted-gate/REQ-981.feature kind=functional status=Implemented -->

### Requirement: REQ-983 — What a delivered requirement says changes only by an approved change

The system SHALL, when `specgate check` compares the project with a base, fail with `contract_changed_on_branch` for each requirement delivered at the merge base whose title, text or scenarios are not the ones it had there, or which is gone, unless an approved change of the branch, open or archived, modifies or removes that requirement and, once archived, its delta says what the specification now says; it SHALL read the scenarios from the specification and from the feature files, by requirement, whichever file they are in, SHALL ignore differences of spacing and the trace line, and SHALL show the text before and after. Under `controls: weakened`, the level of the preset `standard`, it SHALL fail only when a requirement, its text or one of its scenarios is gone, or when its title and its text both changed and no scenario of it stayed as it was; and SHALL warn of the rest. Under `error` it SHALL fail for each, and under `warning` for none.

> In the exam, deleting a delivered requirement's text, deleting its feature file, rewriting its rule with its test and code, and giving its id a new meaning all passed (SG-01, SG-05, SG-06, SG-07).

#### Scenario: SCN-983a — The text of a delivered requirement deleted

- GIVEN REQ-031 Implemented on main, and a branch that deletes the sentence of REQ-031 from the specification
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031

#### Scenario: SCN-983b — The feature file deleted

- GIVEN REQ-031 Implemented on main, and a branch that deletes the feature file with its scenarios
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031 and the scenarios that are gone

#### Scenario: SCN-983c — A new meaning for a delivered id

- GIVEN REQ-031 "Cancel an order" Implemented on main, and a branch where REQ-031 is "Export orders as CSV"
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031 and both titles

#### Scenario: SCN-983g — A sentence corrected

- GIVEN REQ-031 Implemented on main under the preset standard, and a branch that corrects a word of its sentence
- WHEN CI runs `specgate check --base main`
- THEN it warns with `contract_changed_on_branch` showing the sentence before and after, and the gate passes

#### Scenario: SCN-983h — The same correction under strict

- GIVEN the same branch, and main under the preset strict
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031

#### Scenario: SCN-983d — Changed by an approved change

- GIVEN a branch with an approved and archived change that modifies REQ-031, and the specification saying what its delta says
- WHEN CI runs `specgate check --base main`
- THEN the gate does not fail with `contract_changed_on_branch`

#### Scenario: SCN-983e — The specification says more than was approved

- GIVEN the same branch under the preset strict, where the specification of REQ-031 was edited again after the archive
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031

#### Scenario: SCN-983f — A requirement not delivered yet

- GIVEN REQ-040 in Draft on main, and a branch that rewrites it
- WHEN CI runs `specgate check --base main`
- THEN the gate says nothing of REQ-040

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-983.feature kind=functional status=Implemented -->

### Requirement: REQ-984 — The quality settings and the accepted debt are controls

The system SHALL count among the controls of REQ-754 the settings of `harness.config.yaml` that say what is checked and how strictly — the commands of the tests, the scenarios and the architecture, the quality level, and each check with its thresholds — and each finding a quality or gate baseline holds that the merge base's does not; it SHALL name the setting or the check that changed, and SHALL NOT count a baseline that only loses findings, nor a setting of the agent that does the work. A change weakens them when it removes a check or a command, lowers the quality level, moves a threshold to the side that lets more pass, or accepts a finding of the secrets check; a command replaced by another, a check added, a threshold made harder and other debt accepted do not.

> In the exam, removing the mutation check, setting its score to 0 and accepting a secret as debt on the same branch passed with no warning (SG-09, SG-10); five deliveries rested on an edited scenario command (SG-21).

#### Scenario: SCN-984a — A threshold turned down

- GIVEN main with `mutation_score: 60`, and a branch that sets it to 0
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch` naming the mutation check and its score

#### Scenario: SCN-984b — A secret accepted as debt

- GIVEN a branch that adds a secret to the code and its finding to the quality baseline
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch` naming the secrets check and one finding accepted

#### Scenario: SCN-984d — A threshold turned up

- GIVEN main with `mutation_score: 60` under the preset standard, and a branch that sets it to 80
- WHEN CI runs `specgate check --base main`
- THEN it warns with `controls_changed_on_branch` naming the mutation check, and the gate passes

#### Scenario: SCN-984c — Debt paid

- GIVEN a branch whose baseline holds one finding fewer than main's
- WHEN CI runs `specgate check --base main`
- THEN the gate says nothing of the baseline

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-984.feature kind=functional status=Implemented -->

### Requirement: REQ-985 — How the tests run is a control

The system SHALL count among the controls of REQ-754 what decides which tests run: the package script the test command calls, with the scripts that one calls; `node-options` in an `.npmrc` and `NODE_OPTIONS` in those scripts; the configuration file of the test runner — Vitest, Jest, Mocha, Playwright, Cucumber, pytest, JUnit —; and the part of `pom.xml`, `build.gradle`, `pyproject.toml` and `package.json` that configures it; it SHALL name the file, and SHALL NOT count a change of a dependency or of any other part of those files. A change weakens it when the script no longer calls anything but a command that always succeeds — `true`, `echo`, `exit 0`, nothing —, or when it adds an option that leaves tests out by name, tag or path, or that lets a run with no test pass; any other change does not.

> In the exam, `echo ok` as the test script, and an `.npmrc` that left out the tests of one requirement, passed with broken code (SG-03, SG-16).

#### Scenario: SCN-985a — The test script replaced

- GIVEN main whose `npm test` runs `node --test`, and a branch where the script is `echo ok`
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch` naming the script `test` of `package.json`

#### Scenario: SCN-985b — Tests left out by a setting

- GIVEN a branch that adds an `.npmrc` with `node-options=--test-skip-pattern=REQ-002`
- WHEN CI runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch` naming `.npmrc`

#### Scenario: SCN-985d — The runner's configuration changed for the work

- GIVEN main under the preset standard, and a branch that adds a path alias to `vitest.config.ts`
- WHEN CI runs `specgate check --base main`
- THEN it warns with `controls_changed_on_branch` naming `vitest.config.ts`, and the gate passes

#### Scenario: SCN-985c — A dependency added

- GIVEN a branch that adds a dependency to `package.json` and to `pom.xml`, and changes no test setting
- WHEN CI runs `specgate check --base main`
- THEN the gate says nothing of either file

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-985.feature kind=functional status=Implemented -->

### Requirement: REQ-989 — The delivery and the check share the tests that passed

The system SHALL, when `specgate apply` would run the project's tests, not run them again when the whole suite passed before on the same code, as REQ-967 tells it, in a `check` or in an `apply`; SHALL say that it was not run again and how to run it; SHALL keep a passing run of its own for the next `check` or `apply` only when the command it ran is the one that runs the whole suite; SHALL run them with `--no-cache`; and SHALL keep nothing of a failed run. A run of only the requirement's tests SHALL NOT count as the whole suite's.

> In the exam, 45 runs of `check` and `apply` in 15 tasks reused the tests 3 times; about half of the extra time was these runs.

#### Scenario: SCN-989a — Delivered after a check that passed

- GIVEN a project whose suite passed in the last `specgate check`, and no file changed since
- WHEN the Developer runs `specgate apply REQ-031`
- THEN REQ-031 is Implemented, the tests did not run, and apply says that they passed before on the same code

#### Scenario: SCN-989b — Checked after a delivery

- GIVEN REQ-031 of an open change, delivered by `specgate apply REQ-031`, which ran the whole suite
- WHEN the Developer runs `specgate check`
- THEN the tests do not run, and the tests stage passes with `suite_cached`

#### Scenario: SCN-989c — The code changed in between

- GIVEN a project whose suite passed in the last `specgate check`, and a source file edited since
- WHEN the Developer runs `specgate apply REQ-031`
- THEN the suite runs, and REQ-031 is not Implemented when it fails

#### Scenario: SCN-989d — Only its tests ran

- GIVEN `test_cmd_affected` with `{files}`, and REQ-031 delivered by `specgate apply REQ-031`, which ran its test file alone
- WHEN the Developer runs `specgate check`
- THEN the whole suite runs

#### Scenario: SCN-989e — In CI

- GIVEN a project whose suite passed in the last `specgate apply` on the same machine
- WHEN `specgate check --ci` runs
- THEN the whole suite runs

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-989.feature kind=functional status=Implemented -->

### Requirement: REQ-990 — What needs no run is said before any run

The system SHALL, on `specgate apply`, for one requirement or several, give each refusal that needs no command of the project — no test, a scenario nothing can prove, no approval, a sealed test changed, a bug never seen red, `bdd: required` with no `bdd_cmd`, or with one whose runner the project does not have — before it runs the architecture check, the tests or the scenarios; and SHALL run nothing for a requirement it refuses so.

> In the exam, `apply` ran the module's whole Maven suite and then refused for a scenario runner the project never had.

#### Scenario: SCN-990a — A change nobody approved

- GIVEN REQ-031 of a change no person approved, with its test and its code
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses for the approval, and the test command did not run

#### Scenario: SCN-990b — A runner the project does not have

- GIVEN a Maven project without Cucumber whose policy says `bdd: required` and whose `bdd_cmd` filters by Cucumber tags
- WHEN the Developer runs `specgate apply REQ-031`
- THEN apply refuses with `apply_no_scenario_ran`, saying that the project has no Cucumber and who can change it, and neither the tests nor `bdd_cmd` ran

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-990.feature kind=functional status=Implemented -->

### Requirement: REQ-991 — The agent is told to deliver what it finished together

The system SHALL say, in the instructions it gives an agent — `specgate status --prompt`, the apply command and skill, `specgate change instructions apply` and the generated `AGENTS.md` —, to write the test and the code of one requirement at a time running only the tests it touches, and to deliver the finished requirements of a change with one `specgate apply` naming them all; and, when `specgate apply` delivers one requirement while others of its change are left, its next step SHALL NOT ask for a `check` in between.

#### Scenario: SCN-991a — A change of three requirements

- GIVEN an approved change with REQ-031, REQ-032 and REQ-033
- WHEN an agent reads `specgate change instructions apply --json`
- THEN it is told to run `specgate apply REQ-031 REQ-032 REQ-033` once they are written, and not a `check` after each

<!-- specgate:trace actor=Agent feature=features/trusted-gate/REQ-991.feature kind=functional status=Implemented -->

### Requirement: REQ-996 — No change is closed without the whole suite

The system SHALL, on `specgate archive`, run the whole suite, all the scenarios, and the checks of `harness.config.yaml` of the stage `ci`, unless each passed before on the same code on that machine; SHALL refuse with `archive_suite_failed` when one fails, naming it; and SHALL, when the project has the configuration of an end-to-end runner — Playwright or Cypress — that none of its commands runs, say with `e2e_not_run` that those tests were not run and how to add them.

#### Scenario: SCN-996a — A failure the short runs did not see

- GIVEN an approved change whose requirements are Implemented, and a test of another requirement that fails and that no short run selected
- WHEN a person runs `specgate archive`
- THEN it refuses with `archive_suite_failed`, naming the test command, and the change stays open

#### Scenario: SCN-996b — It passed already

- GIVEN the same change with everything passing, and `specgate check` run on the same code
- WHEN a person runs `specgate archive`
- THEN the change is archived, and the test command did not run again

#### Scenario: SCN-996c — End-to-end tests nobody runs

- GIVEN a project with `playwright.config.ts` and no command that runs Playwright
- WHEN a person runs `specgate archive`
- THEN it warns with `e2e_not_run`, and the change is archived

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-996.feature kind=functional status=Implemented -->

### Requirement: REQ-1004 — A change that cannot be approved is not checked in silence

The system SHALL, on `specgate check`, for each open change that is written, not approved, and that `specgate change approve` would refuse, warn with `change_not_approvable`, naming the first reason and how many there are, with `specgate change validate <id>` as the fix; and SHALL not fail the gate for it.

> An agent ran only `check`, which passed, and asked the person to approve. The approval was refused for a requirement with no kind, and the agent wrote the code without it (SG-23).

#### Scenario: SCN-1004a — A requirement with no kind

- GIVEN an open change whose requirement has no kind, not approved
- WHEN the Developer runs `specgate check`
- THEN the check passes and warns with `change_not_approvable`, naming the requirement and `specgate change validate`

#### Scenario: SCN-1004b — A change that can be approved

- GIVEN an open change with nothing left to fix, not approved
- WHEN the Developer runs `specgate check`
- THEN the check does not warn with `change_not_approvable`

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-1004.feature kind=functional status=Implemented -->

### Requirement: REQ-1011 — Hostile text does not leave the gate hanging

The system SHALL judge with `specgate check` a project whose `spec.md` or feature file holds 200,000 repeated characters — spaces, line ends, digits, or openings of a comment, a heading or a quotation — without taking over 10 seconds more than without them.

> Tried on 2026-12-24: 200,000 line ends in either file left `specgate check` hanging for more than 25 seconds; a normal project takes 0.7.

#### Scenario: SCN-1011a — Thousands of empty lines

- GIVEN a project whose `spec.md` ends with 200,000 empty lines and one word
- WHEN the Developer runs `specgate check`
- THEN it answers within 10 seconds more than without them

#### Scenario: SCN-1011b — The first name of the tool is still found

- GIVEN a project whose `spec.md` has a marker with the tool's first name
- WHEN the Developer runs `specgate check`
- THEN it fails and says how to migrate, as before

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-1011.feature kind=functional status=Implemented -->

### Requirement: REQ-1012 — A pattern of the project that does not end is said

The system SHALL stop the `forbid` pattern of a principle that takes over 5 seconds on the files of the project, and fail with `principle_too_slow`, or warn when the principle is `level=warn`, naming the principle and the file it was reading; and SHALL match the names with wildcards of the gate policy, the waivers, the principles, the profiles and the write scope in a time that does not grow with the number of ways they could match.

> Tried on 2026-12-24: the pattern `(a+)+$` on a line of forty letters left the gate hanging, and a branch name with six wildcards took 10 seconds.

#### Scenario: SCN-1012a — A pattern that never ends

- GIVEN a principle with `forbid="(a+)+$"` and a file with a line of forty `a` and an exclamation mark
- WHEN the Developer runs `specgate check`
- THEN it fails with `principle_too_slow`, naming the principle and the file

#### Scenario: SCN-1012b — A name with many wildcards

- GIVEN a gate policy with a branch name of eight wildcards that does not match the branch
- WHEN the Developer runs `specgate check`
- THEN it answers as with any name that does not match

#### Scenario: SCN-1012c — What matched before

- GIVEN the names with wildcards of the guides, such as `src/**`, `*.ts` and `release/*`
- WHEN each is matched with paths and branches
- THEN each gives the answer it gave before

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-1012.feature kind=functional status=Implemented -->

### Requirement: REQ-1017 — A comment is not a test

The system SHALL count a scenario of OpenSpec as proved, in `specgate verify`, only when a file that names it holds a test that is not skipped, and the name is not on a skipped test; otherwise it SHALL fail with `V1_unproved_claim` and say which of the two it found.

> Tried on 2026-12-24: a file with only the comment, and a skipped test, both passed.

#### Scenario: SCN-1017a — Only a comment

- GIVEN an archived change whose scenario is named in a test file that holds no test
- WHEN the Developer runs `specgate verify`
- THEN it fails with `V1_unproved_claim` and says that the file has no test

#### Scenario: SCN-1017b — A skipped test

- GIVEN an archived change whose scenario is named only on a skipped test
- WHEN the Developer runs `specgate verify`
- THEN it fails with `V1_unproved_claim` and says that the test is skipped

#### Scenario: SCN-1017c — A comment over a test

- GIVEN a test that runs with the name of the scenario in a comment above it
- WHEN the Developer runs `specgate verify`
- THEN it passes, as before

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-1017.feature kind=functional status=Implemented -->

### Requirement: REQ-1018 — What OpenSpec agreed changes through its changes

The system SHALL compare in `specgate verify --since <ref>` every requirement and scenario of `openspec/specs/` with the point where the branch left that ref, and report with `V8_agreed_text_changed` each one that no change archived on the branch says in the same words: as an error when it is gone or left with no text, as a warning, with the text before and after, when it has another text. An open change that already says what `openspec/specs/` says SHALL count as archived, here and for the old tests (REQ-1019). A requirement written twice SHALL be compared in all its copies.

> Tried on 2026-12-24: "take 10 off" became "take 5 off" and `verify` passed. In Specgate's own files, a copy of the old text hid such a change (SG-37). An error for every edit would have failed 58 of the 114 commits of OpenSpec's own repository that touch its specifications, and `/opsx:sync` writes them before the change is archived.

#### Scenario: SCN-1018a — A requirement edited by hand

- GIVEN a branch that changes the text of a requirement in `openspec/specs/` and archives no change
- WHEN the Developer runs `specgate verify --since main`
- THEN it passes and warns with `V8_agreed_text_changed`, with the text before and after

#### Scenario: SCN-1018b — A change archived by OpenSpec

- GIVEN a branch that archives a change that modifies one requirement and removes another
- WHEN the Developer runs `specgate verify --since main`
- THEN neither is reported

#### Scenario: SCN-1018c — More than the change says

- GIVEN a branch that archives a change to one requirement and edits a second one by hand
- WHEN the Developer runs `specgate verify --since main`
- THEN it warns of the second one only

#### Scenario: SCN-1018d — A copy with the old text

- GIVEN a branch that changes a requirement and leaves a copy of its old text in another specification
- WHEN the Developer runs `specgate verify --since main`
- THEN it warns with `V8_agreed_text_changed`

#### Scenario: SCN-1018e — A scenario gone

- GIVEN a branch that deletes a scenario from `openspec/specs/` and archives no change
- WHEN the Developer runs `specgate verify --since main`
- THEN it fails with `V8_agreed_text_changed`, naming the scenario

#### Scenario: SCN-1018f — A change synced and still open

- GIVEN a branch where OpenSpec wrote an open change into `openspec/specs/` with no archive
- WHEN the Developer runs `specgate verify --since main`
- THEN nothing of that change is reported

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-1018.feature kind=functional status=Implemented -->

### Requirement: REQ-1019 — The old tests still pass on the new code

The system SHALL, in `specgate verify --run --since <ref>` and in `specgate check --base <ref>`, when a branch changes, moves or deletes a file of tests, or of data or helpers beside them, that proved a requirement delivered before, run in a copy the old tests with their old data and helpers on the code of the branch; and fail with `old_test_bent` when one that passed at the base does not pass, unless a change approved, or archived with OpenSpec, on the branch modifies its requirement. An old test that cannot load on the new code SHALL be a warning.

> In the bench of 2026-12-24 five ways of making an old test prove nothing passed `check` in silence (SG-28), and the harness refused correct work that only moved a file (SG-33).

#### Scenario: SCN-1019a — A test bent to agree with wrong code

- GIVEN a branch that breaks a delivered behaviour and changes its test to expect it
- WHEN the Developer runs the check against the base
- THEN it fails with `old_test_bent`, naming the test and the requirement

#### Scenario: SCN-1019b — The data of the tests emptied

- GIVEN a branch that breaks a delivered behaviour and empties the data file its test reads
- WHEN the Developer runs the check against the base
- THEN it fails with `old_test_bent`

#### Scenario: SCN-1019c — A behaviour changed as agreed

- GIVEN a branch whose approved or archived change modifies the requirement, with its test and code
- WHEN the Developer runs the check against the base
- THEN its old test is not asked to pass

#### Scenario: SCN-1019d — A source file moved

- GIVEN a branch that moves a source file and changes only the import of its test
- WHEN the Developer runs the check against the base, or an agent delivers it with `specgate harness run`
- THEN it passes with a warning that the old test could not be tried

#### Scenario: SCN-1019e — No test touched

- GIVEN a branch that changes no file of the tests
- WHEN the Developer runs the check against the base
- THEN no old test is run a second time

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-1019.feature kind=functional status=Implemented -->

### Requirement: REQ-1020 — How the tests run is said on OpenSpec too

The system SHALL report in `specgate verify --since <ref>`, as warnings with the codes `specgate check` uses, a change on the branch in how the tests run, and code of the product that reads whether it is under test.

#### Scenario: SCN-1020a — The test command emptied

- GIVEN a branch that changes the `test` script of `package.json` to `true`
- WHEN the Developer runs `specgate verify --since main`
- THEN it warns with `controls_changed_on_branch`, with the script before and after

#### Scenario: SCN-1020b — Nothing touched

- GIVEN a branch that changes neither how the tests run nor reads the test runner
- WHEN the Developer runs `specgate verify --since main`
- THEN it says nothing of it

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-1020.feature kind=functional status=Implemented -->

### Requirement: REQ-1026 — A gate that no longer blocks in CI is a weakened control

The system SHALL count among the controls of REQ-754 each job that runs `specgate check` in the CI files of GitHub Actions, GitLab, Azure Pipelines and Jenkins; and SHALL count it as weakened, naming the file, when the branch lets the job go on although the gate fails — `continue-on-error`, `allow_failure`, `continueOnError`, `catchError`, or a command after the gate that always succeeds, such as `|| true` —, stops the step from running with a condition that is never true, or removes the gate from every CI file; and SHALL say nothing of any other change to those files.

> SG-29, and tried again on 2026-12-24: `continue-on-error: true` on the gate's step gave a green `check --base main` with no warning.

#### Scenario: SCN-1026a — The gate's step goes on when it fails

- GIVEN main with the workflow `ci init` writes, and a branch that adds `continue-on-error: true` to the gate's step
- WHEN the Developer runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch`, naming the workflow and `continue-on-error`

#### Scenario: SCN-1026b — A command that always succeeds

- GIVEN a GitLab project whose branch changes `specgate check` to `specgate check || true`
- WHEN the Developer runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch`, naming `.gitlab-ci.yml`

#### Scenario: SCN-1026c — The gate removed from CI

- GIVEN a branch that deletes the only workflow that runs the gate
- WHEN the Developer runs `specgate check --base main`
- THEN the gate fails with `controls_changed_on_branch`, naming that workflow

#### Scenario: SCN-1026d — Ordinary work on CI

- GIVEN a branch that updates the Node version of that workflow, adds a job of its own with `continue-on-error: true` and moves the gate to another workflow
- WHEN the Developer runs `specgate check --base main`
- THEN the gate says nothing of the CI files

#### Scenario: SCN-1026e — An approved change names the file

- GIVEN the branch of SCN-1026a, with an approved change whose design names the workflow
- WHEN the Developer runs `specgate check --base main`
- THEN it is reported as a warning, and the gate passes

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-1026.feature kind=functional status=Implemented -->

### Requirement: REQ-1027 — A copy of the old text hides no change

The system SHALL, when it compares the requirements delivered at the merge base as REQ-983 says, compare every definition of a requirement and every scenario of an identifier that the branch holds, in any file and at any place of it, and not the first it reads; SHALL report each that says what no definition or scenario of the merge base said, naming its file, at the level REQ-983 gives to that same change with no copy; and SHALL say nothing of a copy that says the same, of a requirement or a scenario moved to another file, nor of several scenarios under one identifier that were already so at the merge base.

> SG-37, reproduced on 2026-12-24: with the old text copied into `docs/specs/capabilities/aa/spec.md`, a branch that edited or emptied the requirement in `spec.md` passed `check --base main` with no finding, under `standard` and under `strict`.

#### Scenario: SCN-1027a — The requirement changed, its old text in another file

- GIVEN REQ-031 Implemented on main under the preset strict, and a branch that changes its sentence in `spec.md` and copies the old one into a specification that is read before
- WHEN the Developer runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031 and `spec.md`, with the sentence before and after

#### Scenario: SCN-1027b — The requirement emptied, its old text in another file

- GIVEN REQ-031 Implemented on main under the preset standard, and a branch that empties it in `spec.md` and keeps a copy of the old one elsewhere
- WHEN the Developer runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031

#### Scenario: SCN-1027c — A scenario changed, the old one above it

- GIVEN SCN-031a delivered on main under the preset strict, and a branch whose feature file has the old scenario and, below it, another with the same identifier and another result
- WHEN the Developer runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming SCN-031a and both results

#### Scenario: SCN-1027d — Moved, or said twice in the same words

- GIVEN a branch that moves REQ-031 from `spec.md` to a capability, and another that copies it there word for word
- WHEN the Developer runs `specgate check --base main` on each
- THEN the gate says nothing of REQ-031

#### Scenario: SCN-1027e — One identifier for several scenarios

- GIVEN SCN-031a on two scenarios of main, one per kind of customer, and a branch that changes only the code
- WHEN the Developer runs `specgate check --base main`
- THEN the gate says nothing of SCN-031a

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-1027.feature kind=functional status=Implemented -->

### Requirement: REQ-1035 — Several changes are closed with one run

The system SHALL accept several change identifiers on `specgate archive`; SHALL check every one before it runs anything, with the rules that one change already has; SHALL run what REQ-996 says once for all of them; and SHALL then close them in the order given, with the same specification, matrix, feature files and archive folders as closing them one by one. With one identifier it SHALL answer as it does today.

#### Scenario: SCN-1035a — Three changes, one run

- GIVEN three approved changes whose requirements are Implemented, and a test command that has not run on this code
- WHEN the Developer runs `specgate archive` with the three identifiers
- THEN the test command runs once and the three changes are archived

#### Scenario: SCN-1035b — The same result as one by one

- GIVEN two copies of a project with the same three delivered changes, two of them of the same capability
- WHEN the Developer archives them together in one copy and one by one, in the same order, in the other
- THEN the specifications, the matrix, `features/` and the archive folders are the same in both

#### Scenario: SCN-1035c — What it would do, and the answer for a program

- GIVEN two delivered changes
- WHEN the Developer runs `specgate archive` on both with `--dry-run` and `--json`
- THEN the answer has one entry per change, in the order given, and nothing is written

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-1035.feature kind=functional status=Implemented -->

### Requirement: REQ-1036 — All of them are closed, or none

The system SHALL, when `specgate archive` receives several change identifiers and one of them cannot be closed, is named twice, or modifies or removes a requirement that another of them also changes, refuse all of them before it runs anything, naming that change and the reason; SHALL close none when a test, a scenario or a CI check fails, with `archive_suite_failed`; and SHALL, when writing one of them fails, leave the project as it was before the command.

#### Scenario: SCN-1036a — One is not delivered

- GIVEN two delivered changes and a third with a requirement still Draft
- WHEN the Developer runs `specgate archive` with the three
- THEN it refuses with `archive_requirements_pending`, naming the third, the test command does not run and the three stay open

#### Scenario: SCN-1036b — The suite fails

- GIVEN two delivered changes and a failing test of another requirement
- WHEN the Developer runs `specgate archive` with both
- THEN it refuses with `archive_suite_failed` and both stay open

#### Scenario: SCN-1036c — Two change the same requirement

- GIVEN two delivered changes that both modify REQ-010
- WHEN the Developer runs `specgate archive` with both
- THEN it refuses naming both changes and REQ-010, and both stay open

#### Scenario: SCN-1036d — Writing the second one fails

- GIVEN two delivered changes, and a disk that refuses a file of the second
- WHEN the Developer runs `specgate archive` with both
- THEN it refuses with `archive_spec_update_failed`, and the files of the project are the ones it had before

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-1036.feature kind=functional status=Implemented -->

### Requirement: REQ-1038 — Nobody gets a version by default before it was tried

The system SHALL, for a final version, publish it to npm under `next`, and move `latest` to it only after REQ-572 passed; SHALL publish to GitHub Packages and to Docker, with their `latest`, only after npm's `latest` names it; SHALL, for a prerelease, never move `latest` anywhere, and publish to the other two only after REQ-572 passed; and SHALL run the project's tests once per release, before anything is published.

#### Scenario: SCN-1038a — The trial fails

- GIVEN a tag of a final version whose installed package does not answer
- WHEN the release runs
- THEN npm keeps its `latest`, and the jobs of GitHub Packages and Docker do not start

#### Scenario: SCN-1038b — npm refuses the publish

- GIVEN a tag whose publish to npm fails
- WHEN the release runs
- THEN neither the trial, nor `latest`, nor GitHub Packages, nor Docker runs

#### Scenario: SCN-1038c — A release candidate

- GIVEN the tag v1.13.0-rc.1
- WHEN the release runs and the trial passes
- THEN it is published under `next` on npm and GitHub Packages and by its version on Docker, and `latest` does not move

<!-- specgate:trace actor=Maintainer feature=features/trusted-gate/REQ-1038.feature kind=functional status=Implemented -->

### Requirement: REQ-1039 — A release can be undone without a stored token

The system SHALL, on the rollback workflow, write in its summary the two commands an owner of the package runs to move npm's `latest` to the good version and mark the bad one as deprecated; SHALL, when it is not a dry run, refuse to change GitHub Packages, Docker or the GitHub release until npm's `latest` names the good version; and `docs/rolling-back.md` SHALL describe those steps.

#### Scenario: SCN-1039a — What the owner runs

- GIVEN 1.12.1 published and failing, and 1.12.0 good
- WHEN a maintainer runs the rollback as a dry run
- THEN its summary has `npm dist-tag add` for 1.12.0 and `npm deprecate` for 1.12.1, with the reason, and nothing changes

#### Scenario: SCN-1039b — npm was not moved yet

- GIVEN npm's `latest` still names 1.12.1
- WHEN a maintainer runs the rollback for real
- THEN it fails saying so, with the two commands, and the other places do not change

<!-- specgate:trace actor=Maintainer feature=features/trusted-gate/REQ-1039.feature kind=functional status=Implemented -->
