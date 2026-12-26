# Daily Surface

## Purpose

The commands a developer uses every day: one loop of four verbs — propose,
apply, archive, status — over the gates Specgate already has.

## Requirements

### Requirement: REQ-107 — The default help shows four verbs

The system SHALL show, in `specgate --help`, only `init` and then `new` under "Start here",
`propose`, `apply`, `status` and `archive` under "Every day" in that order, and
`check` under "CI", and SHALL name `specgate --help --all` as the place for
every other command.

> Amended by front-door-help: the Start page and the README write the first requirement of an adopted project with `new`, which the default help did not show (first-use run, 2026-12-13).

#### Scenario: SCN-107a — A new developer reads the help

- GIVEN a project initialised with `specgate init --yes`
- WHEN the developer runs `specgate --help`
- THEN the developer sees exactly 7 commands: `init`, `new`; `propose`, `apply`, `status`, `archive`; `check`
- AND a last line naming `specgate --help --all`
- AND `specgate --help --all` still lists `draft`, `done`, `change` and every other command

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-107.feature kind=functional status=Implemented -->

### Requirement: REQ-108 — propose opens a change, from an idea or from the brief

The system SHALL, on `specgate propose` with a change id, open the same change
folder that `specgate change new` opens, with a delta skeleton for the
capability `--capability` names or, without it, for a capability named after
the change, and SHALL, on
`specgate propose --from-brief`, do what `specgate draft` does: name the next
module of `docs/brief.md`, or open that module's draft change when it is named.

#### Scenario: SCN-108a — Propose from an idea

- GIVEN a project with no open change
- WHEN the developer runs `specgate propose add-dynamic-pricing`
- THEN the developer sees `docs/specs/changes/add-dynamic-pricing/` with `proposal.md`, `tasks.md`, `change.yaml`, a delta skeleton at `specs/add-dynamic-pricing/spec.md`, and a reserved REQ range
- AND the output ends with the next step, `specgate apply`, once the delta is written

#### Scenario: SCN-108b — Propose from the brief

- GIVEN a project whose `docs/brief.md` has the modules billing and shipping, neither drafted
- WHEN the developer runs `specgate propose --from-brief` and then `specgate propose --from-brief billing`
- THEN the first run names billing as the next module, and the second opens the draft change `draft-billing` with `DRAFTING.md`, exactly as `specgate draft billing` does

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-108.feature kind=functional status=Implemented test=tests/unit/compact-use.test.ts -->

### Requirement: REQ-109 — An open change's requirements count while it is in flight

The system SHALL treat the ADDED and MODIFIED requirements of every open
change as pending requirements for `status`, `apply`, `check` and
`harness run`, validated
with the same rules as the capability specs, and SHALL NOT write them into a
capability spec, `spec.md` or `features/` before `archive`.

#### Scenario: SCN-109a — Status shows the change's requirement

- GIVEN an open change `add-dynamic-pricing` that adds REQ-002 with one scenario, and no capability spec holding REQ-002
- WHEN the developer runs `specgate status --json`
- THEN REQ-002 is listed as pending, with change `add-dynamic-pricing`
- AND the capability specs and `features/` are byte-for-byte unchanged

#### Scenario: SCN-109b — Check validates the change's requirement

- GIVEN the same change, whose scenario for REQ-002 has no THEN line
- WHEN the developer runs `specgate check`
- THEN the gate fails naming REQ-002 and the change's delta file

#### Scenario: SCN-109c — The harness delivers the change's requirement

- GIVEN the open change with REQ-002 committed, and an agent that writes a test naming REQ-002 and SCN-002a and the code
- WHEN the developer runs `specgate harness run --req REQ-002`
- THEN the run reports 1 passed, and on the branch `harness/REQ-002` REQ-002's status in the change's delta is Implemented
- AND once that branch is merged, `specgate archive add-dynamic-pricing` succeeds

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-109.feature kind=functional status=Implemented test=tests/unit/compact-use.test.ts -->

### Requirement: REQ-110 — apply delivers one requirement: test first, gate, Implemented

The system SHALL, on `specgate apply` with a requirement id, refuse when no
test names that requirement, run the gate for it otherwise (strict validation
for that requirement, the architecture command, the test command), and mark it
Implemented when the gate passes; without an id it SHALL take the next pending
requirement that `status` names.

#### Scenario: SCN-110a — No test yet

- GIVEN pending REQ-002 and no test that mentions REQ-002
- WHEN the developer runs `specgate apply REQ-002`
- THEN the command exits 1 with code `apply_no_test`
- AND the last line reads `fix: write a test that names REQ-002 (and its scenario SCN-002a), then run specgate apply REQ-002`

#### Scenario: SCN-110b — Green gate, Implemented

- GIVEN pending REQ-002, a test that names REQ-002 and SCN-002a, and a test command that passes
- WHEN the developer runs `specgate apply REQ-002`
- THEN REQ-002's status is Implemented, the command exits 0, and its output ends with the next step naming the next pending requirement

#### Scenario: SCN-110c — Red gate, nothing written

- GIVEN pending REQ-002, a test that names it, and a test command that fails
- WHEN the developer runs `specgate apply REQ-002`
- THEN the command exits 1, REQ-002's status is unchanged, and the last line is a `fix:` line naming the failing check

#### Scenario: SCN-110d — No id: the next one

- GIVEN pending REQ-002 and REQ-003, REQ-002 first in `specgate status`
- WHEN the developer runs `specgate apply`
- THEN the command works on REQ-002 and says so in its first line

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-110.feature kind=functional status=Implemented test=tests/unit/compact-use.test.ts -->

### Requirement: REQ-111 — done is apply under its old name

The system SHALL treat `specgate done` with a requirement id as
`specgate apply` with that id, with the same checks, exit codes, output and
`--json` document, and SHALL keep the existing `done` flags for scripts.

#### Scenario: SCN-111a — Same result under both names

- GIVEN two copies of a project with pending REQ-002, a test that names it and a passing test command
- WHEN the developer runs `specgate done REQ-002 --json` in one and `specgate apply REQ-002 --json` in the other
- THEN both exit 0, both leave REQ-002 Implemented, and the two JSON documents are equal apart from the command name

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-111.feature kind=functional status=Implemented test=tests/unit/compact-use.test.ts -->

### Requirement: REQ-112 — archive waits for the code

The system SHALL, on `specgate archive` with a change id, merge the change into
the capability specs, the traceability matrix and `features/` only when every
requirement it adds or modifies is Implemented, keeping those statuses; it
SHALL otherwise refuse, list the requirements still pending, and offer no flag
that skips this rule. Unchecked tasks SHALL only be a warning when the change
has a requirement to deliver, since the gate is the evidence; a change with
none keeps refusing unchecked tasks.

#### Scenario: SCN-112a — A requirement still pending

- GIVEN an open change that adds REQ-002 (Implemented) and REQ-003 (pending)
- WHEN a person runs `specgate archive add-dynamic-pricing`
- THEN the command exits 1 with code `archive_requirements_pending`, nothing is merged, and the message lists REQ-003
- AND the last line reads `fix: specgate apply REQ-003`

#### Scenario: SCN-112b — Everything delivered

- GIVEN the same change with REQ-002 and REQ-003 both Implemented
- WHEN a person runs `specgate archive add-dynamic-pricing`
- THEN both requirements are in the capability spec with status Implemented, their `.feature` files are in `features/`, and the change is under `docs/specs/changes/archive/`
- AND an unchecked task in its `tasks.md` is reported as a warning, not a refusal

#### Scenario: SCN-112c — A change that only removes

- GIVEN an open change whose delta only removes REQ-002
- WHEN a person runs `specgate archive retire-legacy-export`
- THEN the change is archived without waiting for any requirement

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-112.feature kind=business-rule status=Implemented test=tests/unit/compact-use.test.ts -->

### Requirement: REQ-113 — Every refusal says the fix in one line

The system SHALL end every refusal of `propose`, `apply`, `status`, `archive`
and `check` with exactly one line that starts with `fix:` and names the
command to run or the file to edit, and SHALL carry the same text in the
`fix` field of the diagnostic in the `--json` document.

#### Scenario: SCN-113a — One fix line, human and JSON

- GIVEN a project where `specgate archive add-dynamic-pricing` is refused because REQ-003 is pending
- WHEN the developer runs it once plainly and once with `--json`
- THEN the plain output's last line is the only line starting with `fix:`, and the JSON diagnostic's `fix` holds the same text on one line

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-113.feature kind=non-functional status=Implemented test=tests/unit/compact-use.test.ts -->

### Requirement: REQ-114 — The four verbs and check speak JSON

The system SHALL accept `--json` on `propose`, `apply`, `status`, `archive` and
`check`, writing exactly one JSON document in the agent contract envelope to
stdout and any prose to stderr, on success and on refusal alike.

#### Scenario: SCN-114a — One document per verb

- GIVEN a project with an open change and one pending requirement
- WHEN an agent runs each of `propose`, `apply`, `status`, `archive` and `check` with `--json`
- THEN each stdout parses as exactly one JSON document carrying the command's own key and a `status` array of diagnostics (ADR-0017), whether the command succeeded or was refused

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-114.feature kind=non-functional status=Implemented test=tests/unit/compact-use.test.ts -->

### Requirement: REQ-115 — The old names keep working

The system SHALL keep `draft`, `change new`, `change archive` and `done`
working for scripts with the behaviour of the verb that replaces them, and
SHALL name that verb in the first line of each old name's `--help`.

#### Scenario: SCN-115a — A script written for 0.20

- GIVEN a CI script that runs `specgate change new add-dynamic-pricing` and later, the change approved, `specgate done REQ-002`
- WHEN it runs against this version
- THEN both commands succeed as `propose` and `apply` would
- AND `specgate change archive --help` starts with "Same as specgate archive"

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-115.feature kind=functional status=Implemented test=tests/unit/compact-use.test.ts -->

### Requirement: REQ-116 — One loop: four verbs and an approval

The system SHALL let a developer take a requirement from nothing to archived
and Implemented using only `init`, `propose`, `apply`, `archive` and `status`,
and the approval of the change, `change approve`, before `apply`, editing only
the change's delta, a test and the code.

#### Scenario: SCN-116a — The loop end to end

- GIVEN a Node.js repository with code, a `package.json` and a passing `npm test`
- WHEN the developer runs `specgate init`, `specgate propose add-greeting`, writes one requirement in the change's delta, a test naming it and the code, then runs `specgate status`, `specgate change approve add-greeting`, `specgate apply` and `specgate archive add-greeting`
- THEN every command exits 0, the requirement is Implemented in its capability spec, and `specgate status` no longer lists it as pending
- AND no other specgate command was run

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-116.feature kind=functional status=Implemented test=tests/unit/compact-use.test.ts -->

### Requirement: REQ-173 — Approved owes a test, as the strict gate says

The system SHALL refuse `specgate apply` and `specgate done` with a `--status` that is not Draft, Approved, Implemented, Verified, Released or Deprecated, and SHALL refuse a status that owes a test under TDD-1 (Approved, Implemented, Verified, Released) while no test names the requirement, naming TDD-1 and the fix and writing nothing; with `--no-check` the status is written and a warning says that `validate --strict` fails TDD-1 until a test names the requirement.

#### Scenario: SCN-173a — Approved before the test is refused

- GIVEN a project with REQ-002 in Draft and no test that names it
- WHEN the developer runs `specgate apply REQ-002 --status Approved`
- THEN the command exits 1 naming TDD-1 and the fix "write a test that names REQ-002", and REQ-002 is still Draft

#### Scenario: SCN-173b — Approved once a test names it

- GIVEN the same project with a test that names REQ-002 and SCN-002
- WHEN the developer runs `specgate apply REQ-002 --status Approved`
- THEN REQ-002 is Approved

#### Scenario: SCN-173c — An unknown status is refused

- GIVEN the same project
- WHEN the developer runs `specgate apply REQ-002 --status Aproved`
- THEN the command exits 2 naming the statuses it accepts, and REQ-002 is still Draft

#### Scenario: SCN-173d — `--no-check` writes it and warns

- GIVEN the project with no test that names REQ-002
- WHEN the developer runs `specgate apply REQ-002 --status Approved --no-check`
- THEN REQ-002 is Approved and stderr warns that `validate --strict` fails TDD-1 until a test names REQ-002

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-173.feature kind=functional status=Implemented test=tests/unit/approved-needs-test.test.ts -->

### Requirement: REQ-178 — Three papercuts on a first project

The system SHALL not warn B9_actor_unnamed about the only declared actor of a brief written in the first person, and with several actors SHALL say in the fix that the author is to be named; `specgate harness init` SHALL keep an existing `.harness/prompt-prefix.md` that differs from the generated one, saying it was kept, unless `--force` is given; and `specgate validate` without a directory SHALL exit 2 naming `specgate validate .` with the flags it was given.

#### Scenario: SCN-178a — A first-person brief with one actor

- GIVEN a brief with the one actor Fahrschüler, written "Soy hispanohablante… Quiero una web personal…"
- WHEN the brief is checked
- THEN no B9_actor_unnamed warning is given, and with a second actor Prüfer both are warned with a fix that names the first person

#### Scenario: SCN-178b — An edited prompt prefix survives harness init

- GIVEN a project where `harness init` ran and `.harness/prompt-prefix.md` was then edited
- WHEN the developer runs `specgate harness init --project-dir .`
- THEN it exits 0, the prefix is unchanged, and the output says it was kept; with `--force` it is replaced

#### Scenario: SCN-178c — Validate without a directory

- GIVEN any folder
- WHEN the developer runs `specgate validate --strict`
- THEN it exits 2 and stderr names `specgate validate . --strict`

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-178.feature kind=functional status=Implemented test=tests/unit/adopter-papercuts.test.ts -->

### Requirement: REQ-193 — Status names the module of the next use case

The system SHALL, in a forja project, propose for the next requirement `specgate add usecase <module>/<Name>` with the module taken from the open change that holds it (`draft-diario` → `diario`) or from its feature's folder (`features/diario/…`), and SHALL print `<module>` only when neither says.

#### Scenario: SCN-193a — The module from the change or the feature's folder

- GIVEN REQ-022 is in change draft-diario, or its feature is features/diario/registrar-clase.feature
- WHEN status proposes the next command
- THEN it is `specgate add usecase diario/<Name> --req REQ-022`, or `specgate add usecase diario/RegistrarClase --req REQ-022`

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-193.feature kind=functional status=Implemented test=tests/unit/forja-front-door.test.ts -->

### Requirement: REQ-194 — DRAFTING.md gives the draft's real limit

The system SHALL say in DRAFTING.md how many requirement ids the draft holds — its range, never more than the review limit — and how to grow the range, instead of a review limit larger than the range.

#### Scenario: SCN-194a — The range is the limit

- GIVEN a draft reserving REQ-002 to REQ-011 with a review limit of 25
- WHEN DRAFTING.md is written
- THEN it says "`REQ-002` … `REQ-011`: 10 ids, no others" and names `specgate draft --reserve <n>`, and not "at most 25 requirements"

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-194.feature kind=functional status=Implemented test=tests/unit/forja-front-door.test.ts -->

### Requirement: REQ-195 — No inline code split across lines in the changelog

The system's CHANGELOG.md SHALL open and close every inline code span on one line, checked by a test.

#### Scenario: SCN-195a — Every code span on one line

- GIVEN CHANGELOG.md
- WHEN its lines outside code fences are read
- THEN none has an odd number of backticks

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-195.feature kind=non-functional status=Implemented test=tests/unit/changelog-format.test.ts -->

### Requirement: REQ-197 — Opening a module says which drafts stop growing

The system SHALL, when `specgate draft <module>` opens a draft while another open draft holds no requirement yet, add a note naming it, saying it can no longer grow its range, and how to avoid it.

#### Scenario: SCN-197a — Opening the second module warns about the first

- GIVEN draft-bookings is open and unwritten
- WHEN `specgate draft coupons` opens a draft
- THEN its status has draft_other_unwritten naming draft-bookings, with `--reserve` in its fix

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-197.feature kind=functional status=Implemented test=tests/unit/draft-from-brief.test.ts -->

### Requirement: REQ-236 — forja is found, or the person is told how to get it

The system SHALL run forja, for `specgate init --forja` and `specgate add`, from `SPECGATE_FORJA_CMD` when it is set, else from a `forja` on the PATH, else with npx at the pinned major; and SHALL, before running npx for `init --forja`, ask npm whether that package exists and, when it does not, stop with an error that says how to install forja from its GitHub releases and names `SPECGATE_FORJA_CMD`, instead of npm's 404; and SHALL give forja its own version in `SPECGATE_VERSION`, so the project forja generates depends on the Specgate that generated it.

#### Scenario: SCN-236a — No forja anywhere

- GIVEN no `forja` on the PATH, no `SPECGATE_FORJA_CMD`, and an npm registry that does not have `@rsaglobaltech/forja`
- WHEN `specgate init --forja fleet --backend spring` runs
- THEN it exits with an error naming `https://github.com/rsaglobaltech/forja/releases` and `SPECGATE_FORJA_CMD`, and runs nothing

#### Scenario: SCN-236b — forja learns the Specgate that called it

- GIVEN a forja that records its environment
- WHEN `specgate init --forja shop` runs
- THEN forja sees `SPECGATE_VERSION` set to Specgate's own version

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-236.feature kind=functional status=Implemented test=tests/unit/forja-front-door.test.ts -->

### Requirement: REQ-243 — status points at a brief still to fill in

The system SHALL, when `docs/brief.md` exists and its front matter lists no modules, give as `status`'s next step to fill in the brief and run `specgate draft`, instead of the adoption path.

#### Scenario: SCN-243a — A project forja just generated

- GIVEN `docs/brief.md` with the client's text and `modules: []`, and only the adoption baseline REQ-001
- WHEN `specgate status` runs
- THEN its next step names `docs/brief.md` and `specgate draft`, not `specgate new`

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-243.feature kind=functional status=Implemented test=tests/unit/brief-cards.test.ts -->

### Requirement: REQ-249 — init --yes where code exists adopts it

The system SHALL, when `specgate init --yes` runs in a folder that already has code, adopt that folder in place as plain `specgate init` does, and scaffold a separate project there only with `--new` (or `--out`, `--config`, `--multi-stack`, `--forja`, which describe the project to create).

#### Scenario: SCN-249a — A package.json and --yes

- GIVEN a folder with `package.json`
- WHEN `specgate init --yes --dry-run` runs
- THEN it says it adopts the folder in place and writes no sub-folder project

#### Scenario: SCN-249b — --new still scaffolds

- GIVEN a folder with `package.json`
- WHEN `specgate init --yes --new --dry-run` runs
- THEN it scaffolds a separate project, as before

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-249.feature kind=functional status=Implemented test=tests/unit/rc2-change.test.ts -->

### Requirement: REQ-255 — A command that starts with ./ runs on Windows

The system SHALL, on Windows, run a test, architecture, setup, agent or check command whose program is written `./name` as `.\name`, so cmd.exe finds it — `mvnw.cmd` beside `mvnw` — and SHALL leave the command unchanged on every other platform.

#### Scenario: SCN-255a — ./mvnw -B test

- GIVEN the test command `./mvnw -B test` and the architecture command `cd apps/api && ./mvnw -q test`
- WHEN they are run on Windows
- THEN cmd.exe runs `.\mvnw -B test` and `cd apps/api && .\mvnw -q test`, and on Linux and macOS they run as written

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-255.feature kind=functional status=Implemented test=tests/unit/shell-command.test.ts -->

### Requirement: REQ-256 — check leaves the working tree as it was

The system SHALL keep what `specgate check` records for the pet in the repository's git folder, so that after a check `git status` shows nothing new; outside a git repository it SHALL keep it in `.specgate/`, ignored there.

#### Scenario: SCN-256a — A check in a clean repository

- GIVEN a git repository with nothing to commit
- WHEN `specgate check` records its result for the pet
- THEN `git status --porcelain` is still empty, and the pet reads the result back

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-256.feature kind=functional status=Implemented test=tests/unit/pet.test.ts -->

### Requirement: REQ-265 — A ./ inside a quoted argument stays as written

The system SHALL, on Windows, rewrite `./name` as `.\name` only where a command starts — at the beginning, or after `&&`, `||`, `;`, `|` or `(` — outside quotes, so an argument such as an agent's tool allowance `'Bash(./mvnw:*)'` reaches the program as written.

#### Scenario: SCN-265a — An agent's allowance for the Maven wrapper

- GIVEN the agent command `claude -p --allowedTools 'Bash(./mvnw:*)' "Bash(./gradlew:*)" < {prompt_file}`
- WHEN it is run on Windows
- THEN it runs as written, while `(./mvnw -q test)` still runs as `(.\mvnw -q test)`

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-265.feature kind=functional status=Implemented test=tests/unit/shell-command.test.ts -->

### Requirement: REQ-337 — Adopt one area of a large system

The system SHALL, with `specgate adopt --scope <path>`, list in `docs/specs/adoption.md` only the areas under that path — proposing no requirement, as any adoption — write a baseline scenario that names it, and record the scope in spec.md; a path that does not exist is refused before anything is written.

#### Scenario: SCN-337a — The billing area only

- GIVEN a repository with src/billing/invoices, src/billing/payments and src/shipping/routes, each holding source files
- WHEN the developer runs `specgate adopt --scope src/billing`
- THEN docs/specs/adoption.md lists invoices and payments, not routes, spec.md names src/billing as the scope, and features/adoption/baseline.feature names src/billing

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-337.feature kind=functional status=Implemented test=tests/unit/org-steering.test.ts -->

### Requirement: REQ-338 — A specification too big to review is said

The system SHALL warn `adopt_too_big`, when adoption finds more areas than the eight it proposes, naming how many it left out and `specgate adopt --scope <area>` as the way to start with the part being touched.

#### Scenario: SCN-338a — Ten areas

- GIVEN a repository whose src holds ten areas with source files
- WHEN the developer runs `specgate adopt`
- THEN it proposes eight and warns `adopt_too_big` naming the two left out and `adopt --scope`

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-338.feature kind=functional status=Implemented test=tests/unit/org-steering.test.ts -->

### Requirement: REQ-555 — sgate is a short alias of specgate

The system SHALL install the command `sgate` next to `specgate`, running the same entry point with the same arguments and output, and `specgate completion bash|zsh|fish` SHALL complete `sgate` as it completes `specgate`.

#### Scenario: SCN-555a — The short alias

- GIVEN the package installed
- WHEN a developer runs `sgate --version` and `specgate --version`
- THEN both print the same version, and the completion script for each shell registers `sgate`

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-555.feature kind=functional status=Implemented -->

### Requirement: REQ-557 — A requirement an open change removes owes nothing to validate

The system SHALL, in `specgate validate`, judge a requirement that an open change's delta lists under `## REMOVED Requirements` as it judges a `Deprecated` one — its feature file, technical artifact and test may be gone, and no strict-TDD rule applies to it — so that the tree `specgate check` passes while the change is open, with those files deleted, also passes `specgate validate --strict`.

#### Scenario: SCN-557a — Removing a delivered requirement

- GIVEN a delivered requirement with a feature file and a test, and an open change that removes it
- WHEN its feature file and its test are deleted, and a developer runs `specgate validate . --strict`
- THEN it passes, with no `declared_artifact_missing` and no strict-TDD violation for that requirement

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-557.feature kind=functional status=Implemented -->

### Requirement: REQ-558 — The after-archive copy keeps a symlink

The system SHALL, when it copies the project to judge it after archive (`check`, `apply`, `status`), recreate each symlink git lists as a symlink to the same target, instead of copying what it points at, so a linked folder such as `node_modules` never stops the command.

#### Scenario: SCN-558a — A linked node_modules

- GIVEN a project in git with an open change and an untracked symlink `node_modules` pointing at a folder
- WHEN a developer runs `specgate check`
- THEN the gate runs, and does not fail copying the symlink

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-558.feature kind=functional status=Implemented -->

### Requirement: REQ-563 — An unreadable harness config is said, not answered as empty

The system SHALL, when `harness.config.yaml` cannot be read, have `specgate config list --json` report the finding `harness_config_invalid` naming the file and the fix the reader gives, and exit 1, instead of answering the settings as unset.

#### Scenario: SCN-563a — A 0.35 lanes key

- GIVEN a project whose harness config has `roles: [tester, implementer]`
- WHEN a tool runs `specgate config list --json`
- THEN it exits 1 with `harness_config_invalid` on harness.config.yaml, whose fix names `lanes: [tester, implementer]`

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-563.feature kind=functional status=Implemented -->

### Requirement: REQ-565 — The next step as data

The system SHALL add to `specgate status --json` the field `next`: the next command, its arguments without `specgate` (null when the next step is not a command), and whether an argument is still a `<…>` placeholder for a person to fill in; `nextCommand` SHALL stay as it is.

#### Scenario: SCN-565a — The next step as data

- GIVEN a project whose next step is `specgate apply REQ-007`
- WHEN a tool runs `specgate status --json`
- THEN `next.argv` is `["apply", "REQ-007"]`, `next.placeholder` is false, and `next.command` equals `nextCommand`

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-565.feature kind=functional status=Implemented -->

### Requirement: REQ-465 — After apply, Next stays in the change

The system SHALL, after `specgate apply` delivers a requirement of an open change, name as the next step the next requirement of that same change that is still to do and not waiting for an answer; only when that change has none SHALL it name the project's next requirement, and when every requirement of the change is delivered it SHALL name `specgate archive` for it, as before.

#### Scenario: SCN-465a — The change's last requirement before the project's

- GIVEN the open change `draft-specgate-port` with REQ-014 still to do, and the project's REQ-000 still to do outside any change
- WHEN `specgate apply REQ-016` delivers a requirement of `draft-specgate-port`
- THEN the next step it prints is `specgate apply REQ-014`, not `specgate apply REQ-000`

#### Scenario: SCN-465b — The rest of the change waits for an answer

- GIVEN the open change `draft-specgate-port` whose only requirement left, REQ-014, waits for the answer to Q2, and the project's REQ-000 still to do
- WHEN `specgate apply REQ-016` delivers a requirement of `draft-specgate-port`
- THEN the next step it prints is `specgate apply REQ-000`

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-465.feature kind=functional status=Implemented -->

### Requirement: REQ-498 — The matrix answers one row per scenario

The system SHALL list in `specgate matrix --json` and the API's `matrix(dir)`, as `matrix.scenarios`, one row per scenario of the traceability matrix, derived or kept by hand, with the requirements of the open changes as `status` counts them — a requirement with no scenario as one row whose `scenario` is null — each with `requirement`, `scenario`, `feature`, `tests` (the test files it names), `code` (the code files it names), `status`, `gaps` (which of `feature`, `test` and `code` the row does not link to a file that exists) and `waiting` (the open question that blocks its requirement, with its change, or null); and SHALL keep `matrix.rows` as the number of rows.

#### Scenario: SCN-498a — Two scenarios, one with its test and code, one without

- GIVEN a derived project whose REQ-001 has the scenarios SCN-001a and SCN-001b in `features/orders/REQ-001.feature`, a test that names REQ-001 and code that names REQ-001, and whose REQ-002 has a feature and no test or code
- WHEN a tool runs `specgate matrix --json --dry-run` and calls `matrix(dir)`
- THEN both list a row for SCN-001a and one for SCN-001b with the feature, the test and the code and no gap, and a row for REQ-002 whose `gaps` are `test` and `code`

#### Scenario: SCN-498b — Q2 blocks REQ-002

- GIVEN that project with the open change `draft-orders`, whose open question Q2 blocks REQ-002
- WHEN a tool runs `specgate matrix --json --dry-run`
- THEN REQ-002's row has `waiting` with `question` Q2 and `change` `draft-orders`, and REQ-001's rows have `waiting` null

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-498.feature kind=functional status=Implemented -->

### Requirement: REQ-500 — status names each requirement's capability

The system SHALL give each requirement of `specgate status --json` and the API's `status(dir)` its `capability`: the folder of the capability spec that states it under `docs/specs/capabilities/`, or of the delta of the open change that adds it, and null for a requirement stated only in `spec.md`.

#### Scenario: SCN-500a — An archived requirement, an open one and one in spec.md

- GIVEN a project whose REQ-001 is in `spec.md`, REQ-002 in `docs/specs/capabilities/orders/spec.md`, and REQ-003 in the delta `specs/billing/spec.md` of an open change
- WHEN a tool runs `specgate status --json`
- THEN REQ-001 has `capability` null, REQ-002 has `orders` and REQ-003 has `billing`

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-500.feature kind=functional status=Implemented -->

### Requirement: REQ-612 — The baseline of adopted code is not work to do

The system SHALL, in the text of `status`, show the pending baseline requirement of a project adopted with code apart from the "To do" list, saying the test suite holds it on every check and that a test naming it that starts the product closes it, and leave it out of the count of requirements; SHALL keep `status --json` as it was; and SHALL list the first requirement of a project adopted with no code under "To do" as any other.

#### Scenario: SCN-612a — After adoption

- GIVEN a project with code, just adopted
- WHEN the developer runs `specgate status` and `specgate status --json`
- THEN the text says `0 of 0 done` and `REQ-001 Preserve existing behaviour: your test suite holds it on every check`, says `To close it, name REQ-001 in a test that starts the product`, has no "To do" list, and the JSON counts 1 requirement

#### Scenario: SCN-612b — No code

- GIVEN an empty folder, just adopted
- WHEN the developer runs `specgate status`
- THEN it says `0 of 1 done` and lists REQ-001 under "To do"

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-612.feature kind=functional status=Implemented -->

### Requirement: REQ-615 — Status counts requirements, not scenarios

The system SHALL, in the text of `status`, count each requirement once in the progress line whatever its number of scenarios, count it as done only when every scenario of it is, and name it once in each list; and SHALL keep one entry per scenario in `status --json`.

#### Scenario: SCN-615a — One requirement, two scenarios, nothing built

- GIVEN an adopted project with one new requirement that has two scenarios
- WHEN the developer runs `specgate status`
- THEN it says `0 of 1 done` and names the requirement once under `To do`

#### Scenario: SCN-615b — Half of a requirement

- GIVEN a requirement with one scenario done and one not, and another with both done
- WHEN its progress is counted
- THEN one of two requirements is done

#### Scenario: SCN-615c — What programs read

- GIVEN the project of the first scenario
- WHEN the developer runs `specgate status --json`
- THEN `requirements` holds one entry for each scenario of the requirement

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-615.feature kind=functional status=Implemented -->

### Requirement: REQ-992 — A command that takes time shows that it works

The system SHALL, in every command, when a step has run for more than one second and the output is a terminal, show under the step's name, redrawn as it goes, the time it has run and what it is on; SHALL erase those lines when the step ends, is stopped or fails, leaving on the screen what the command prints today; and SHALL show none of it when `CI` is set, with `--json`, when the output is not a terminal, or with `NO_COLOR` or `TERM=dumb`. It SHALL NOT change a command's exit code, its result, or the output its steps are judged by.

#### Scenario: SCN-992a — The tests of a delivery

- GIVEN a terminal, and a project whose tests take ten seconds
- WHEN a person runs `specgate apply REQ-031`
- THEN while the tests run the screen shows the time they have run, growing, and once they end only the line `Tests` with its result and time

#### Scenario: SCN-992b — Any other command

- GIVEN a terminal, and an agent that takes a minute to draft a module
- WHEN a person runs `specgate propose --from-brief orders --agent "<command>"`
- THEN the screen shows the step, the time it has run and the last thing the agent said

#### Scenario: SCN-992c — In CI

- GIVEN the same project, with `CI` set
- WHEN `specgate check` runs
- THEN its output is byte for byte the one it gives today

#### Scenario: SCN-992d — A quick command

- GIVEN a terminal
- WHEN a person runs a command that ends in less than a second
- THEN no live line is drawn

#### Scenario: SCN-992e — Stopped by hand

- GIVEN the live lines on the screen
- WHEN the person presses Ctrl-C
- THEN the lines are erased, the cursor is visible, and nothing the command started is left running

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-992.feature kind=functional status=Implemented -->

### Requirement: REQ-993 — The time left is an estimate from the last run

The system SHALL keep on the machine, for each project and each command it runs as a step, how long its last passing run took; SHALL show, when it has one, a bar with the time run against it and the time left after `~`; SHALL show neither on the first run; and SHALL, once a step takes longer than its last run, replace the bar by `longer than last time` and the time that one took.

#### Scenario: SCN-993a — The first run

- GIVEN a project whose tests never ran through specgate on this machine
- WHEN a person runs `specgate check`
- THEN the live lines show the time run and no time left

#### Scenario: SCN-993b — The second

- GIVEN tests that took 3 minutes in the last run that passed, and have run for 1
- WHEN the live lines are drawn
- THEN they show a bar a third full and `~2m left`

#### Scenario: SCN-993c — Slower than before

- GIVEN tests that took 3 minutes in the last run, and have run for 4
- WHEN the live lines are drawn
- THEN they show `longer than last time (3m)` and no bar

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-993.feature kind=functional status=Implemented -->

### Requirement: REQ-994 — What the step is on

The system SHALL show, under a step that runs a command, the last line that command printed, without its control characters and cut to the terminal's width; under a step that goes over the project's files, the file it is on; and nothing when the command has printed nothing. It SHALL NOT read the format of any test runner.

#### Scenario: SCN-994a — A runner that names its files

- GIVEN tests that print `PASS src/orders/cancel.spec.ts` while they run
- WHEN the live lines are drawn
- THEN they show `PASS src/orders/cancel.spec.ts`

#### Scenario: SCN-994b — A line that would break the screen

- GIVEN tests that print a line of 400 characters with colours and a cursor movement
- WHEN the live lines are drawn on a terminal 80 wide
- THEN one line of at most 80 characters is shown, without either

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-994.feature kind=functional status=Implemented -->

### Requirement: REQ-1022 — A delivery is called Implemented only once it is

The system SHALL, on `specgate apply`, with one requirement or several, print the status a requirement was given only after it was written; the heading, printed before the checks, SHALL name the requirement and no status; and the `--json` answer SHALL not change.

> Checking the documentation, 2026-12-24: `apply REQ-003` refused for a red test under the heading "apply REQ-003   Implemented".

#### Scenario: SCN-1022a — A red test refuses the delivery

- GIVEN REQ-003, whose test fails
- WHEN the Developer runs `specgate apply REQ-003`
- THEN the first line names REQ-003 without "Implemented", and the last says it was not marked Implemented, with the reason

#### Scenario: SCN-1022b — A green test delivers the requirement

- GIVEN REQ-003, whose test passes, in an approved change
- WHEN the Developer runs `specgate apply REQ-003`
- THEN the heading names no status, and a line after the checks says `REQ-003 → Implemented`

#### Scenario: SCN-1022c — Several at once, one refused

- GIVEN REQ-003, which can be delivered, and REQ-004, which no test names
- WHEN the Developer runs `specgate apply REQ-003 REQ-004`
- THEN the heading names no status, and "Implemented" is the result of REQ-003 only

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-1022.feature kind=functional status=Implemented -->

### Requirement: REQ-1025 — A folder with source files has code, whatever its build file

The system SHALL take a folder as one that already has code, for REQ-249, when it holds a build file it knows, a `requirements.txt`, a `setup.py`, a `composer.json` or a `Gemfile`, or a source file outside the folders of dependencies and build output; SHALL then adopt it in place on `specgate init`, with `--yes` too; SHALL state in the header of `AGENTS.md` the language it recognises, and `TBD` when it recognises none; and SHALL create a new project there only with a flag that asks for one.

> Reproduced on 2026-12-24: with `app.py`, tests and a `requirements.txt`, `init --yes` wrote `my-spec-driven-app/`, on Java 21 and Spring Boot, inside the project.

#### Scenario: SCN-1025a — A Python project with requirements.txt

- GIVEN a repository with `app.py` and a `requirements.txt`, and no `pyproject.toml`
- WHEN `specgate init --yes` runs
- THEN the folder is adopted in place, no other folder is created, and `AGENTS.md` states Python

#### Scenario: SCN-1025b — Source files with no build file

- GIVEN a repository with source files and no build file of any kind
- WHEN `specgate init --yes` runs
- THEN the folder is adopted in place, and `AGENTS.md` states the stack as `TBD` or the language recognised

#### Scenario: SCN-1025c — A new project asked for

- GIVEN the repository of SCN-1025a
- WHEN `specgate init --yes --new --dry-run` runs
- THEN it says it would create a new project

#### Scenario: SCN-1025d — A folder with no code

- GIVEN a folder with only a `README.md`
- WHEN `specgate init --yes` runs
- THEN it creates the project it creates today

<!-- specgate:trace actor=Developer feature=features/daily-surface/REQ-1025.feature kind=functional status=Implemented -->
