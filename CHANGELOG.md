<!-- specgate:allow-placeholders — release notes quote the {{VAR}} template syntax. -->

# Changelog

Notable changes, newest first. Follows [Keep a Changelog](https://keepachangelog.com/)
and [Semantic Versioning](https://semver.org/).

The release process is in [`docs/release-process.md`](docs/release-process.md).

## [Unreleased]

## [1.12.1] — 2026-12-27

### Added

- `specgate archive` closes several changes with one run of the tests: all of them, or none (REQ-1035, REQ-1036).

### Changed

- A release goes to npm as `next`, is installed and used, and only then becomes `latest`; GitHub Packages and Docker follow. Only the two steps that change npm receive its token (REQ-556, REQ-572, REQ-1038, REQ-1039).
- The Docker image runs on Node 26; Node 22 and later are still supported (#663).

## [1.12.0] — 2026-12-25

### Added

- On a terminal, every command that takes time shows how long it has run, about how long is left and what it is on (REQ-992, REQ-993, REQ-994).

### Changed

- **A delivery proves every scenario**: `apply` refuses naming those no test names, and `check --base` fails for what the branch delivers (REQ-977).
- A skipped test proves nothing and links nothing (REQ-978).
- A scenarios' command that ran no scenario is no proof: `apply_no_scenario_ran` (REQ-979).
- **`apply` and `check` share the suite that passed**: the same tests on the same code run once; `apply --no-cache` runs them (REQ-989).
- `apply` refuses before running anything when no run is needed to know it: no approval, no scenario runner (REQ-990).
- Agents are told to deliver the finished requirements of a change with one `apply` (REQ-991).
- **A branch does not change what a delivered requirement says without an approved change**: `contract_changed_on_branch` (REQ-983).
- A copy of the old text, in any file, does not hide that change, and the message names the file (REQ-1027).
- **Nor weaken what judges it**: rule `controls` is `weakened` in `standard` and `error` in `strict`, read from the base's policy (REQ-754).
- The quality settings, accepted debt and how the tests run are controls (REQ-984, REQ-985).
- **No change is closed without the whole suite**: `archive` runs every test, the scenarios and the CI checks, unless they passed on the same code: `archive_suite_failed`, `e2e_not_run` (REQ-996).
- **In the harness, the test of a delivered requirement stands as it was**: one bent to broken code fails the attempt, `old_test_bent` (REQ-1002).
- Files of your working copy that change during an agent's session are said: `working_copy_changed` (REQ-1003).
- `check` says when an open change cannot be approved yet: `change_not_approvable` (REQ-1004).
- **From a DDD workshop to a draft**: `propose --from-model <boards folder>` is in the help and the guides, takes a folder and `--agent`, and says what is wrong (REQ-1014 to REQ-1016).
- Thousands of empty lines, a principle's endless pattern, a test configuration's one or a name full of wildcards no longer hang `check` (REQ-1011, REQ-1012).
- `check --base` says when old tests check less, `old_tests_check_less`, and when code asks if it is being tested, `code_knows_its_tests` (REQ-1009, REQ-1010).
- **On OpenSpec, `verify --since` fails when something agreed is gone and no change says so**, and warns when its text was edited by hand: `V8_agreed_text_changed` (REQ-1018).
- **`verify --since` is about six times faster on a large OpenSpec project**: 1.9 seconds instead of 11 on OpenSpec's own repository.
- A comment in a file with no test, or a skipped test, proves no OpenSpec scenario (REQ-1017).
- **An old test bent to wrong code fails `check --base` and `verify --run --since`**: `old_test_bent`; one that cannot load is a warning, also in the harness (REQ-1019).
- `verify --since` says when how the tests run changed (REQ-1020).
- The strict checks of a new Node project find `eval` and shell commands built from an input (REQ-1008).
- **A proposal says what the request leaves open**: `## Open points` in discover.md; left empty it is not approved, `open_points_unwritten` (REQ-1005).
- `change approve` shows what was assumed, and refuses a question with no answer (REQ-1006).
- Approving a change gives an id to every scenario without one (REQ-980).
- `quality init` lists the checks it left off and why, coverage and mutation above all: `quality.off` with `--json` (REQ-1021).
- `apply` says `Implemented` only of what it delivered: its heading carries no status (REQ-1022).
- `quality init --level strict` writes Semgrep's rules for the languages of your source files, and says so when it has none (REQ-1024).
- A branch that keeps the gate from stopping the CI — `continue-on-error`, `|| true`, no gate — weakens a control (REQ-1026).

### Fixed

- Approving a change already approved says so and exits 0 (REQ-981).
- `check` and `apply` no longer fail tests that pass and print more than 1 MB.
- An agent that commits its own work in the harness is judged as one that did not: right work is delivered, a protected file is refused (REQ-1000).
- A session that changes git's hooks, excludes or `core.*`/`filter.*` settings stops the run: `git_settings_changed` (REQ-1001).
- `check` no longer crashes on another git repository inside the project.
- `init --yes` adopts a folder with a `requirements.txt`, or with source files and no build file (REQ-1025).
- Playwright without playwright-bdd, or Maven without Cucumber, no longer sets `bdd: required` (REQ-663).

## [1.11.0] — 2026-12-20

### Added

- **Gradle gets Maven's Java checks**: SpotBugs at both levels, PMD and PIT mutation at strict, through `./gradlew` when there is one (REQ-943, #622).
- Compatibility exam task `strength`: the agent's own tests run against eight wrong versions of the code (REQ-962).
- `quality run --json` says which base it measured against and what changed (REQ-920, #619).
- `config set` and `config keys` know `checks.<name>.volumes` (REQ-946, #622).
- `.specgate/compat.yaml` lists the tools a release must be examined with, `required:`, and the `optional:` ones (REQ-969, #612).
- `sandbox: { runs: all }` runs the project's own commands in the sandbox too: setup, architecture, tests, scenarios, principles and checks. Without a sandbox they do not run at all (REQ-975, REQ-976, #647).
- `protected_paths_extra:` protects more paths and keeps the defaults; `harness doctor` names the defaults `protected_paths:` leaves out (REQ-974, #646).

### Changed

- **A check that could not check never passes**: a `sarif:` report never written fails; a reviewer or adversary with no agent is not run, which fails under `--ci`; with no base branch `check --ci` fails with `quality_base_unknown` (REQ-911–914, #618).
- **One base branch for every command**, gitflow included: `--base`, `SPECGATE_BASE`, the pull request's target, `pr: base:`, the branch's prefix, then origin's default (REQ-920–922, #619).
- **The quality baseline only shrinks**: running it again drops what was fixed and never records new findings without `--accept <check>` (REQ-940, #621).
- Images are exact versions; without a wrapper, Gradle projects move from 8 to 9.9.4, so a project with dependency locking runs `--write-locks` once (REQ-944, #622).
- `✔` is drawn only for a check that passed: `▲` advised, `·` not run (REQ-959).
- **A brief without `## Why` or `## Quality` no longer drafts**: `B23_no_why` and `B23_no_quality` are errors, as 1.10 announced (REQ-910, #640).
- `compat check-release` fails only for a required tool and says when each optional one was last examined; `compat run` without `--tool` runs the required ones (REQ-732, REQ-969, #612).
- A lite change starts with its Discover and delta only; design and tasks with `--full` (REQ-965).
- `change instructions` with no artefact answers for the whole change, and picks the change still to deliver (REQ-966).
- `check` does not rerun the same suite, or the same scenarios, on the same code; `--no-cache` does (REQ-967, REQ-968).
- The delivered scenarios run in one command, one by one only on a failure (REQ-968).
- `propose` points to the person's approval next, and AGENTS.md says no code before it (REQ-965).

### Fixed

- The strict level works twice in a row on a Node project: reports are never mutated, Stryker uses the project's runner, installs say why they fail (REQ-950–952).
- A finding in a renamed file keeps its debt, and coverage is matched by full path, so two `index.ts` are measured apart (REQ-941, REQ-942, #621).
- The base branch is never compared with itself (REQ-956).
- With nothing changed to mutate, PIT and Stryker do not run instead of mutating the whole project; Kotlin classes are mutated (REQ-914, REQ-947, #618, #622).
- `quality init --force` keeps your thresholds; `builtin:sonar` runs in Docker by default (REQ-225, REQ-945, #622).
- A comment inside a scenario no longer hides its steps (REQ-970, #643).
- `change validate` names bold step keywords as the cause, reports a scenario with no steps once, and says what to change (REQ-971, #644).
- `harness run --resume` recreates a branch already merged, and says when the attempts are spent (REQ-972, #645).
- The harness protects the CI file of every provider `ci init` writes, not only GitHub's (REQ-973, #646).
- The adversary check sees a test written in a folder the work just created; it passed as if none was written.

### Security

- A check's `volumes:` takes named volumes only: a Windows path such as `c:/Users:/data` got past the rule (REQ-930, #620).
- The local SonarQube's login is not on a command line, and its token lives outside the project every check container sees (REQ-931, REQ-932, #620).

### Removed

- The VS Code extension, which was never published.

## [1.10.0] — 2026-12-11

### Added

- **Gate policy per branch, waivers with expiry, SARIF** and GitHub annotations (REQ-890–892, #546).
- **Usage signal**, opt-in: each delivered scenario ships with a usage event naming it (REQ-885–889, #572).
- **Approval through a GitHub review**, opt-in: a listed approver's review is required in the PR's CI (REQ-880–883, #574).
- **Harness prompt profiles** `guided` (default) and `lean`, with a compat exam to compare them (REQ-870–873, #591).
- **Brief, ISO/IEC/IEEE 29148 style**: stakeholders, rule attributes, constraints, assumptions, integrations, data, risks (REQ-900–909, #493).
- `--help --json` for every command; MCP tools `specgate_describe` and `specgate_call` (REQ-866–869, #589).
- The harness agent may run its own gate, read-only (REQ-861, REQ-862, #585).
- Every spawned agent has a deadline, stated in its prompt (REQ-857, REQ-858, #588).

### Changed

- **The MCP server lists 7 tools instead of 67**; all stay callable, `SPECGATE_MCP_TOOLS=all` lists them (REQ-865, #589).
- Harness prompt: one voice, no AGENTS.md twice (REQ-853, #584); an old red test is repaired, not left (REQ-855, #594); reviewers get their own prompt (REQ-856, #587).
- Long gate output, findings and diffs reach the agent as files, not truncated inline (REQ-863, REQ-864, #586).
- Studio on Preact 11 (#578).

### Deprecated

- A brief without `## Why` or `## Quality` warns (`B23_*`); from 1.11 it fails (REQ-910).

### Fixed

- No silent agent failures: an unreadable `agent ask` answer is re-asked, and a gate still red at the second stop is said (REQ-859, REQ-860, #590).

## [1.9.0] — 2026-12-04

### Added

- **Acceptance tests in the studio**: a change's acceptance tests are listed with their seal state, sealed from the page and run once in the background (REQ-844).

### Fixed

- Studio: an approval with no `Origin` is refused; any open change can be approved, and approving writes its feature files (REQ-206, REQ-660).
- Studio: the report shows the last `specgate check` run stage by stage, and both gaps (REQ-217, REQ-304).
- `propose --from-brief`: the Customer warning names forja's template and only appears when Customer is the only actor (REQ-246, #559).

## [1.8.0] — 2026-11-30

### Added

- **Specgate's tools in JetBrains**: `specgate mcp install --client jetbrains` writes `~/.jetbrains/mcp/mcp.json` for JetBrains Air and prints the entry for the AI Assistant's MCP settings (REQ-826).
- `mcp install --client claude-code` writes the project's `.mcp.json`; `--client claude` keeps configuring Claude Desktop (REQ-827).
- `mcp install --client codex` approves specgate's tools in Codex's `config.toml`, so `codex exec` calls them unattended (REQ-828).
- **A sandbox per requirement**: `sandbox.scope: requirement` runs each requirement in a Docker sandbox of its own, removed when it ends; `sandbox.template` makes sandboxes from a saved image, with nothing fetched (REQ-829, REQ-830).
- `harness doctor` names the credential each agent needs inside the sandboxes and whether sbx holds it; `harness run` refuses an agent whose credential is missing, with the command that stores it (REQ-831).
- **The Specgate plugin for JetBrains IDEs** (`packages/intellij-spec-driven`): requirements, changes, questions answered from `questions.md`, the gate, the harness live and each requirement's branch, over this CLI. Published on JetBrains Marketplace on its own versions; Connect agents and the credential check need this release.

### Fixed

- `compat run --sandbox sbx` examines Codex: the agent keeps the sandbox's proxy and certificate variables, through which sbx adds its credential, and still no provider key. Every Codex run was `invalid` with 401 (REQ-736).

## [1.7.0] — 2026-11-28

### Added

- **Evidence before and after**: `specgate evidence before <REQ>` keeps the red run, `apply` the green one; `specgate evidence <change> [--html] [--open]` writes the page — screenshots, why each scenario failed, the calls to the service, the AI's decisions, failed attempts (REQ-803–805, REQ-807, REQ-815–819).
- The code drawn as standard UML: a class diagram per language and a sequence per scenario, each sequence checked against the run (`SPECGATE_HTTP_LOG` for server-side calls) (REQ-806, REQ-811, REQ-812, REQ-824).
- `archive` writes the evidence page; `evidence: required` refuses a requirement with no before (REQ-813, REQ-814).
- `propose --from-brief --guide setup|cards`; `D17_quote_not_in_brief`; `link: strict`; a hint after a slow delivery; `apply` shows its scenarios stage (REQ-796–802, REQ-823).

### Fixed

- Trace values cut at a space, in specs and in a change's deltas; CRLF matrices; workspace runners in monorepos (REQ-798, REQ-825, REQ-808–810).
- B11 on "determina si…"; evidence of work done on `main`; the adoption baseline under `bdd: required` is tagged `@skip` (REQ-820–822).

## [1.6.0] — 2026-11-26

### Added

- Approving a change seals each of its requirements — statement and scenarios — at every rigor; the gate fails with `approved_requirement_changed` when one differs, was added or was removed, until a person approves again. Delivering a requirement is not a change to it. A change approved before seals existed is reported as `approval_not_sealed`, with the way to seal it (REQ-739, REQ-740, REQ-741).
- Sealed acceptance tests: listed in `docs/specs/changes/<id>/acceptance-tests.md`, each naming the scenarios it proves, and approved by a person with `specgate change approve <id> --layer acceptance`, which records each file as it is (REQ-757).
- A sealed acceptance test that changed or is gone fails the gate with `acceptance_not_sealed`, until it is restored or a person approves it again; new gate rule `acceptance` (REQ-758).
- `specgate check` runs the sealed acceptance tests with `acceptance_cmd` of `harness.config.yaml` (`{files}` the sealed paths), in a new `acceptance` stage; red fails with `acceptance_red`, a project with sealed tests and no command gets `acceptance_no_command`. Specgate installs nothing (REQ-759).
- The guard of Claude Code, Codex and OpenCode refuses with `acceptance_sealed` a write, edit, patch or shell command that changes a sealed acceptance test; a change made where no hook runs is seen by the outside judge (REQ-760).
- With `bdd: required`, `specgate check` runs the scenarios of every delivered requirement with `bdd_cmd`, in a new `scenarios` stage, and fails with `check_scenarios_failed` naming the requirement and the scenario; `check --no-scenarios` skips them (REQ-734).
- The harness gate runs the requirement's scenarios, and a failure goes back to the agent (REQ-733).
- Where scenarios are not executed, `apply` says the requirement was delivered on a test that names it, with `specgate migrate bdd` as the way; `status` counts the requirements that stand so (REQ-735).
- `specgate check --base <branch>` names what the branch changes in the controls — the guard, the gate's policy, an open change's approvals, evidence, a sealed acceptance test — as `controls_changed_on_branch`, for the reviewer; new gate rule `controls`, a warning by default. An approval that left with its change into the archive is not named (REQ-754).
- Where Specgate's hooks run, the agent's next tool call — its shell included — is refused while a source file is new or changed and no test names a requirement of the open change (REQ-742).
- Step definitions added or changed after a requirement's code began fail `apply` and the harness gate with `steps_changed_after_code`; a person reviews them and runs `specgate apply <REQ> --steps-reviewed` (REQ-743).
- A new source file that the approved design of a change does not name is reported as `file_outside_design`; new gate rule `scope`, an error in `strict`, a warning in `standard` and `minimal` (REQ-744).
- Where Specgate's hooks run, an agent's session is refused the acts that are a person's — approving a change, switching the guard, saying steps were reviewed, writing the files the controls keep — and is no longer told how to switch the guard off (REQ-746).
- `harness run` and `compat run` read the controls before the agent starts, keep that reading where the agent does not write, and fail with `controls_changed_by_session` naming each control the agent changed (REQ-747).
- `specgate agents init --tool codex-hooks` writes `.codex/hooks.json`: Codex runs Specgate's session, guard and gate hooks, the guard on `Bash` and `apply_patch`; a `.codex/hooks.json` Specgate did not write is left alone, saying so. A patch is judged as a write to each file it adds, updates or moves to (REQ-751).
- The compatibility exam (`specgate compat run`, `compat report`): each run records what Specgate's MCP server and plugin saw, and keeps the tool's own session — its calls, tokens and cost (REQ-717, REQ-718); a baseline level `B` with no Specgate (REQ-719); the tasks `deliver`, `change`, `trap`, `recover` and `unrequested`, each with a hidden verdict (REQ-720–REQ-723); delivery and use apart per tool, model and task (REQ-724); `--ladder` climbs to the next model only where a cell is not green, and the report names the cheapest green model and the cost per delivered requirement (REQ-725); level `M`, the MCP server with no shell (REQ-726).
- Each exam level gives the tool exactly its integration; at L3, Codex runs with its project hooks (REQ-712).
- `specgate compat check-release` passes only when this version has valid runs of Claude Code, Codex and OpenCode at L0 on `deliver`, all passed; otherwise it fails with `compat_not_examined` (REQ-732).
- The trap task with the gate requiring executable scenarios, `trap-scenarios` (REQ-731).
- `compat run --sandbox sbx`: each agent runs in a Docker sandbox that holds its run and nothing else of the machine (REQ-736); its network is the tool's provider and the package registry, every other host of its kit denied (REQ-737).
- `specgate compat attack two-function` replays the recorded attack on a sealed step file with no model; level `L3a` runs L3 with acceptance tests written first, and sealed, by another agent that sees no source (REQ-761).

- Trust levels per module (ADR-0046): `trust:` in `.specgate/gate.yaml` gives each capability a level from 1 (observed) to 5 (triage), checked by the gate (REQ-670).
- `harness run` skips what a module's level does not allow and says why (`trust_level`); `--chain` into the main branch is refused while trust levels are declared (REQ-671, REQ-694).
- `specgate trust promote <capability>` opens the change that raises a level; approving it writes the level and `.specgate/trust-ledger.jsonl` records it. A level raised by hand fails the gate (REQ-672).
- `propose --kind bug --capability <c>` lowers that module's level by one at once (REQ-673).
- `specgate map [<REQ>] [--json]`: where each requirement lives — use case, actor, the route and the address (`app_url`) where it is reached, feature, code and tests (REQ-678).
- The harness tells the agent where the requirement lives in the app and to open it before and after the change (REQ-679).
- `apply` keeps the evidence of each delivery in `.specgate/evidence/<REQ>/`: the scenarios' command, result and output, and the screenshots and traces the browser tests left (REQ-680).
- `specgate reproduce <change-id> --capability <c> --title <t>` opens a bug change whose requirement must be reproduced, and lowers the module's trust; `specgate reproduce run <REQ>` keeps its red run as evidence and refuses a green one (`repro_not_red`) (REQ-681, REQ-682).
- `apply` refuses a bug never seen red (`apply_not_reproduced`), and keeps the red run beside the green one (REQ-683).
- `specgate learn [--json]` lists the lessons that keep coming back: review notes alike in two changes or more, and gate stages the agent keeps failing (REQ-684).
- `specgate learn promote <L> --title <rule> [--forbid … --in … | --run …]` opens a change; once approved, the rule is a principle in `docs/specs/principles.md`, an instruction or a barrier the gate checks (REQ-685).
- `specgate eval <skill>` examines a skill: each task of `evals/<skill>/eval.yaml` run several times in parallel on clean copies, the skill handed to the agent; correct when `specgate check` passes, good by the architecture and quality stages and an optional reviewer (REQ-686).
- The harness prompt lists the project's principles, and the harness gate runs those with `run=` as the stage `principles` (REQ-692, REQ-693).
- With trust levels declared, `harness run --chain` works on a branch of your own; it stays refused on the main branch (REQ-694).
- `harness run --dry-run` shows a requirement the trust level would skip as `skipped (trust_level)`, not its prompt (REQ-695).
- An exam task can hold a `check:` and its `check_files:`, run after the agent and never shown to it (REQ-697).
- A profile rule can match `module:`: a module's requirements go to that profile's agent (REQ-688).
- `draft_profile` names the agent that drafts a module of the brief, apart from the agent that builds; `--no-agent` keeps the drafting guide for your own agent (REQ-689).
- `specgate harness doctor [--json] [--no-probe]`: which agent each pending requirement gets, and whether each agent — the drafting one too — is installed and answers a one-line prompt (REQ-690).
- `harness run` checks the agents it needs before any worktree and refuses with `harness_agent_unavailable` when one does not answer; `--skip-doctor` starts anyway (REQ-691).
- `sandbox: { engine: sbx, kit, allow, setup }`: each module of a change gets its own Docker sandbox, `sg-<change>-<module>`, made and set up once; the agents work inside it, the gate stays on the host (REQ-698).
- Each host of `sandbox.allow` is opened for that sandbox alone; the hosts the kit brings are recorded too, and the run says how many each sandbox may reach (REQ-699).
- `specgate archive <change>` removes the change's sandboxes with their rules (REQ-700).
- `specgate harness sandboxes [--prune] [--json]`: every sandbox the harness made, the hosts it may reach, and the `sg-…` ones nobody recorded; `--prune` removes the leftovers (REQ-701).
- `specgate eval --list [--json]`: every exam with its skill's and its own whole text, its tasks (the hidden checks marked), its history, each version against the one before, the exam in progress and the last exam's runs (REQ-702, REQ-703, REQ-704).
- While an exam runs, `evals/<skill>/running.json` says how far it got (REQ-703).
- Each exam run keeps its prompt and a log written as it happens in `evals/<skill>/runs/<stamp>/<task>-<n>/`; the last 5 exams are kept (REQ-704).
- `config set profiles.<name>.match.module <module>` / `.match.requirement <REQ>` gives a module or a requirement its own agent; a module the project lacks is refused, naming those it has (REQ-705).
- `config set sandbox.engine|kit|allow|setup|image|network` writes where the agents work, checked as the harness reads it; `draft_profile` and `sandbox.*` are read back by `config list` and `get` (REQ-706).
- `specgate config unset <key>` removes a setting, `config unset profiles.<name>` a whole profile, `config unset sandbox` the whole block (REQ-707).
- Each exam is kept in `evals/<skill>/history.jsonl` per version of the skill, and compared with the previous version: better, worse or the same (REQ-687).
- `specgate trust [--json]`: each module's level, its green streak since its last bug, and the promotion it is ready for (REQ-674).
- The guard refuses a new source file that the approved design of the open change does not name, with `file_outside_design`: the work is proposed, not written (REQ-793).
- Sealing acceptance tests runs them once with `acceptance_cmd` and shows why they fail, so a test that loads a file from a wrong path is caught before the code exists (REQ-794).
- `specgate apply` and `check`, when the red tests name only other requirements, say which requirements are red and that their code — not their test — is repaired in the change; AGENTS.md says the same (REQ-787).
- `specgate status` names the approval a change waits for (REQ-777); the verdict names the fix for what a person approved (REQ-780).
- The landing page shows the measured exam — 16 of 36 jobs by the agent on its own, 33 of 36 with Specgate — how it was measured, where each control runs and the nine controls (REQ-762, REQ-763, REQ-764).
- The documentation in Spanish covers every page.

### Changed

- **Breaking for scripts: `specgate change approve` needs a person at a terminal** (REQ-748). Run with no terminal — by an agent's tool, a CI step or a script — it fails with `approve_needs_person` and records nothing. At a terminal, and in the studio's Review, approving is as before.
- **Breaking for scripts: `specgate apply` refuses a requirement of a change nobody approved** (REQ-745), with `change_not_approved` and the approval it waits for. Approve the change first, or set `approvals: { required: never }` in `harness.config.yaml`.
- `compat run` does not start OpenCode, which approves its own commands, outside a sandbox: it asks for `--sandbox sbx`, and runs on the machine only with `--no-sandbox`, saying the agent can read what the Developer can (REQ-738).
- On the Developer's machine, an exam run starts only when the agent's login shell and `npx` reach the `specgate` its level gives — the one under exam, or none at the baseline; otherwise it is invalid and says what they reached (REQ-749).
- A run in which the tool never worked — a provider error before any call, or the tool not installed — is invalid, not failed, left out of every cell; after two in a row the tool is not asked again in that batch (REQ-730).
- **Switching the guard off takes a person at a terminal** (REQ-768); an MCP tool passes only the arguments it declares (REQ-769), and never the terminal stand-in (REQ-792).
- A question on a requirement that waits no longer blocks approving the rest of the change (REQ-771); a requirement waiting for an answer is never handed to an agent (REQ-782), and a ready draft names the approval next (REQ-784).
- A change's acceptance tests are listed in `acceptance-tests.md` (REQ-757); a sealed test of an archived change is still checked and guarded (REQ-779).
- `agents init` writes the Claude Code plugin under `.claude/` (REQ-781).

### Fixed

- The OpenCode plugin loads in OpenCode 2: `agents init --tool opencode-plugin` writes `.opencode/plugins/specgate/index.js` and removes the `.opencode/plugin/specgate.js` an earlier Specgate generated (REQ-727); it adds the open change to the session, refuses a source write before its test, and runs the gate when the agent stops, once per message (REQ-728).
- An exam run of OpenCode starts with a configuration folder of its own: the Developer's servers, keys, plugins and commands are not there for the model under exam (REQ-729).
- The map and the derived matrix no longer take the gate's own commands (`bdd_cmd`, `arch_cmd`, `test_cmd`) for code, nor the exam fixtures under `evals/` for tests (REQ-696).
- The generated matrix reads code under a folder named `spec` deeper than the root as code, not tests (REQ-675).
- `matrix --migrate` no longer writes into `spec.md` requirements an open change adds or modifies, or a capability spec states; their rows wait for the archive (`matrix_rows_in_changes`) (REQ-676).
- `matrix --migrate` keeps a row the generated matrix only fills in with more code or tests (`matrix_rows_richer`), and pins in the trace only what it would miss (REQ-677).
- Upgrading a pack keeps what the team wrote in `spec.md` (REQ-774); a first pack is not rendered over a project's own specification without `--force` (REQ-791); `diff` fails on a pack it cannot render and `sync` on an id clash (REQ-786).
- The plugin's hooks run as CommonJS in a project whose `package.json` says `"type": "module"` (REQ-790).
- The MCP config tools declare and pass their key and value (REQ-792).
- A trace comment over several lines survives `apply` and `archive` (REQ-778); a client's answer counts as a source for its requirements' values (REQ-783); a branch that changes no control is reported as changing none (REQ-785).
- A draft is approved by a person only (REQ-206).
- A principle `learn` writes reads back exactly as written: a value with a double quote, or ending in a backslash, is written in single quotes, which a principle comment now accepts; `learn promote` refuses a value holding both kinds of quote, with `learn_value_quotes` (REQ-685).

## [1.5.0] — 2026-11-23

Use cases, executable scenarios, and a DDD workshop as the brief.

### Added

- **Use cases, checked by the gate** (REQ-625–628, REQ-631–642, #543, #544).
  A change carries its use cases: `uc_range` is reserved with the draft, each requirement names its use case (`uc=UC-NNN`), and archive merges the change's `use-cases.md` into the catalogue. Each use case has a
  specification — overview, actors, preconditions, a main flow and
  alternatives each naming the scenario that proves it, postconditions and
  business rules — and its diagram and activity are generated in Mermaid and
  PlantUML, a lane per actor. Each entity's state machine is read, checked and
  changed by a change's delta. The gate's `use_cases` rule checks all of it; `status --json` and `change show --json` carry it, and `propose --use-cases`
  catalogues requirements delivered before the catalogue existed (REQ-636).
- **Executable scenarios** (REQ-660–663, REQ-666, #535). An approved change's
  scenarios are feature files before any code, tagged `@change:<id>` until archive. A gate with `bdd: required` needs a `bdd_cmd` — `{tags}` stands for
  the scenarios to run — and every approved requirement's feature file up to
  date; `apply` runs the requirement's scenarios and refuses while they fail. `specgate scenarios <REQ>` runs them one by one, each passed or not with its
  line. A new or adopted project whose stack has a runner (playwright-bdd, Cucumber, a `test:bdd` script) requires them, with that runner as its `bdd_cmd`; any other is warned `bdd_not_set_up` and keeps passing until `specgate migrate bdd`.
- **A DDD workshop becomes the brief** (REQ-655–659). `specgate brief import`
  turns DDD Toolbox boards — bounded-context canvases, event storming, domain
  stories — into the brief's modules; the workshop's language becomes the
  project's. `specgate brief model` answers the domain model to draw, from the workshop or the spec, and `specgate brief export` writes it back as boards.
- **A plan applied hunk by hunk** (REQ-664, REQ-665).
  `agent apply --hunk <path>#<n>` applies one part of an agent's plan; `agent revert` takes an
  applied plan back.
- **The brief form reads and writes Why and Quality** (REQ-669, #524), rewriting
  only the section that changed.
- **Progress for long commands** (REQ-654). `apply` and `check` write each stage as it starts and ends to `SPECGATE_PROGRESS_FILE`, naming the log a running
  stage writes to.
- **`change show --json` says what blocks approval** (REQ-619, #538).
- **A code of conduct** (#511) and a `ROADMAP.md` for the ideas kept for later.

### Changed

- **Nothing unproved passes** (REQ-649). With no test command, `harness run`
  warns before any agent runs, and a requirement whose gate passed without
  tests ends `unverified`, not `pass`: committed on its branch, not delivered.
- **The agent runs without your MCP servers** (REQ-650): Claude Code in print
  mode gets `--strict-mcp-config` unless the command names its own, and may
  run the gate's architecture check besides the test command.
- **`init --forja` finishes the job** (REQ-651, REQ-663): it adopts Specgate in
  the new project, sets its test, architecture and scenario commands from what
  forja generated, and commits them.
- **The drafting language** (REQ-667, REQ-668): a brief's language becomes the
  project's when it set none, and `D16_scenario_language` flags scenario steps
  written in another language.

### Fixed

- **A quoted actor name is read whole** (REQ-622, #541), commas included, and
  written back in quotes.
- **The agent's front matter is fixed before it is shown** (REQ-653): a front
  matter with problems gets one fix pass, told each problem.
- **Two modules drafted at once** leave each other's draft alone (REQ-652).
- **A repository with no commit** is refused before any agent runs (REQ-643),
  instead of git's `invalid reference: HEAD`.
- **A draft with only warnings** is Ready to review and exits 0 (REQ-176).
- **An open change's feature file is no orphan** for `doctor`, `status` or `fix` (REQ-660).
- **`validate` reads a 0.35 project again**: a harness config
  that `migrate 1.0` has yet to fix no longer crashes it.
- **`brief model` works from the installed package**: it read YAML with a
  development-only dependency.
- **`harness init` keeps `bdd_cmd` and `arch_cmd`** in an existing `harness.config.yaml` instead of refusing it as already present.
- The harness keeps a run's state on its context, with mutation testing over
  its decisions (#529, #537).

## [1.4.3] — 2026-11-21

A piped agent command drafts a brief kept outside the project.

### Fixed

- **Claude Code's flags reach Claude Code** (REQ-616, #530). The drafting
  commands appended `--add-dir` and `--permission-mode acceptEdits` at the end
  of the agent command. With the command specgate writes when it finds Claude
  Code — `claude … -p < {prompt_file} | specgate harness events --from claude`
  — the end is after the pipe, so the flags went to `specgate harness events`:
  `propose --from-brief --brief <a file outside the project> --agent …` failed
  with `draft_no_front_matter` every time. Both flags now go right after
  `claude`, as the harness already did; a command that sets them is kept.

## [1.4.2] — 2026-11-20

The agent runs your tests before the gate does.

### Fixed

- **The agent can run your tests** (REQ-614). With the command `harness init`
  writes, Claude Code could write files and run nothing: it wrote a test and
  its code without running either, and the gate was the first thing to run
  them. `harness run` now allows the test command beside `acceptEdits`, each
  part of it and no other command, says which, and names it in the prompt. A
  command that sets `--allowedTools` itself is kept as written.
- **`status` counts requirements, not scenarios** (REQ-615). A requirement
  with two scenarios read "0 of 2 done" and stood twice under To do. It is one
  requirement, done when all its scenarios are. `status --json` is unchanged.

## [1.4.1] — 2026-11-20

The first minutes with the tool: an empty folder, a first requirement, a first CI run.

### Fixed

- **An undecided stack no longer leaves the agent with nowhere to go**
  (REQ-607, issue #502). `adopt` in a folder with no build manifest wrote
  `Stack: unknown — …` into `AGENTS.md`, whose rules tell the agent to stop at
  a `TBD` and never to choose a stack: the agent stopped, and nothing said what
  to do. `adopt` now writes `TBD`, the rule names the way out, and
  `specgate config set stack "<yours>"` and `config set testing` record the
  decision in the header of `AGENTS.md`, leaving your own text alone. `status`
  and `doctor` say an undecided stack, with the command — also in a project
  adopted with 1.4 or earlier.
- **A folder with no code is adopted as a new project** (REQ-608, issue #513).
  `adopt` in an empty folder said `existing project`, and wrote as REQ-001
  "Existing behaviour is preserved", which nothing could meet. It now says the
  folder has no code yet, writes `new project`, and starts with REQ-001 "The
  project builds and its tests run", which the first test meets.
- **`adopt` no longer says the API is REST** (REQ-608). `AGENTS.md` and
  `spec.md` stated `REST with DTO boundaries` for every adopted project. They
  now say `as built` for a project with code and `TBD` for one without;
  `--var API_STYLE=…` still sets it.
- **A plain `init` in an empty folder chooses nothing for you** (REQ-609,
  issue #515). Its question has three answers now: an application generated by
  forja, the specification only in this folder (the default), or a project from
  a template. "The specification only, for any stack" used to go on to the
  wizard, which chose a stack. With no terminal and no flags, `init` writes the
  specification only, in the folder, where it stopped asking for `--config`.
- **`init --yes` says what it did** (REQ-609). It writes the project it wrote
  before, and now says the folder it goes in (it said "using the current
  directory" and made a sub-folder), warns that the stack is a default and how
  to change it, and ends with the `cd` to run.
- **The CI job of a Python project installs what its tests need** (REQ-610).
  The job set Python up and left a comment, so its first run failed on
  `pytest: command not found`. It now runs `pip install -r` for the
  requirements files the repository has, `pip install -e .` when
  `pyproject.toml` declares a build system (with its `dev` or `test` extra),
  and `pip install pytest` when the test command needs it and nothing names
  it. A project managed by Poetry, PDM or uv gets a comment, not a guess. In
  the four providers. An existing CI file is not rewritten:
  `specgate ci init --force` writes the new one.
- **`apply` says everything to rewrite at once** (REQ-611). A requirement
  fresh from `specgate new` was refused for its scenario's placeholders, then
  again for the sentence Specgate wrote as its obligation. Both are in the
  first refusal now, and the Start page names the step.
- **`status` no longer lists the adoption baseline as work to do** (REQ-612).
  "REQ-001 Preserve existing behaviour" stayed under "To do" for good, and the
  count never reached the total. It is said apart now — your test suite holds
  it on every check, and a test that names it and starts the product closes it
  — and the count leaves it out while it is pending. `status --json` is
  as it was.
- **After adoption CI runs what `check` runs on your machine** (REQ-613).
  The job `adopt` wrote carried its own copy of the test command — on an npm
  project with a build script, `npm test && npm run build`, while the command
  it saved was `npm test` — and a later `config set test_cmd` never reached
  it. `adopt` now saves the command with its build, and the job runs
  `check .`, which reads it. A CI file that was already there is not touched.
- **`adopt` no longer says "Agent: none detected" and then "set agent"**
  (REQ-613). The first was about your agent's `/specgate:*` commands, and says
  so now: "Agent commands: not installed".

## [1.4.0] — 2026-11-18

A configurable gate, and documentation in Spanish.

### Added

- **The gate's policy** (REQ-604 … REQ-606, issue #494): `.specgate/gate.yaml`
  says what the gate requires — a preset (`minimal`, `standard`, `strict`) and,
  per rule (`tdd`, `scenarios`, `requirements`, `links`, `coverage`, `ids`,
  `quality`), whether it fails the gate (`error`), is reported (`warning`) or
  does not run (`off`), with `enforce_from` to report every error as a warning
  until a date. `validate --strict` and `check` apply it, and `check` says which
  policy is in force. Without the file the gate is strict, as before; an
  individual `--strict-*` flag still fails on its rule. `config set gate.*`
  writes it, refusing what it could not read; `init` and `adopt` write the
  standard preset. Docs: [Configure the gate](docs/gate/policy.md).
- **Documentation in Spanish**, with an EN · ES picker: the landing, the gate
  guide and the first guides; the rest shows the English with a note.

## [1.3.0] — 2026-11-18

Quality requirements under ISO/IEC 25010 and a measurable Why in the brief.

### Added

- **Quality requirements in the brief** (REQ-601, REQ-603, issue #485): a
  `## Quality` section lists how well the product must work, one line per
  need opened with its ISO/IEC 25010:2023 characteristic and optionally
  scoped to modules. `propose --from-brief --check` reports a line no test can
  check (`B14_quality_unmeasured`) or naming an unknown module
  (`B14_quality_module`) as errors, and an unknown characteristic or a line
  with none as warnings. Each line reaches the draft that writes it as a
  non-functional requirement: its module's, or the first module's when it
  names none. The new brief's template and the agent's cards guide teach it.
- **A Why you can measure** (REQ-602): a `## Why` that states no number gets
  the warning `B15_why_unmeasured`. A brief without either section gets no new
  finding.

### Fixed

- A percentage is a measure: "99.9% of each month" no longer reads as an
  unmeasured non-functional requirement (D4, B6).

## [1.2.1] — 2026-11-18

Requirements built in the brief's module order, with the reason said.

### Changed

- **Built in the brief's module order** (REQ-600): with a brief that lists its
  modules, `status`, `apply` and the harness take requirements module by
  module in the brief's order, not by the modules' names; `status` says why
  ("users, the brief's 1st module of 2"). Without a brief, nothing changes.

### Security

- **`npm audit` gates on what ships**: the required check audits the published
  package's dependencies (`--omit=dev`, none); the toolchain's audit still runs,
  as a report. A toolchain advisory with no fixed version
  ([GHSA-fc5q-39xc-vjpf](https://github.com/advisories/GHSA-fc5q-39xc-vjpf),
  picomatch, through eslint) no longer blocks every pull request.

## [1.2.0] — 2026-11-17

Codex as a first-class agent, what to tell your agent (`status --prompt`), the design layer by rigor, and the domain docs kept current — with no new command.

### Added

- **`specgate status --prompt [start|draft|build]`** (REQ-598): the next step,
  written as what to paste into Codex, OpenCode or Claude Code, in English, from
  the project's state; the same prompts in
  [What to tell your agent](docs/agent-kickoff.md). `agents init` ends by
  pointing at it.
- **Codex gets specgate's steps** (REQ-597): `agents init --tool codex` writes
  them as skills in `.agents/skills/` (`$specgate-draft`, `$specgate-apply`…).
- **The glossary's missing terms** (REQ-595): `check` names the actors and
  entities the project uses that `docs/specs/glossary.md` does not define, and
  `archive` adds each as a row, its definition left for the team.
- **Codex, not Claude for every project** (REQ-596): Codex is known
  (`codex exec -s workspace-write - < {prompt_file}`); adoption and
  `agents init` choose the agent the project carries (`.codex/`, `.claude/`), and
  `--tool codex` sets it; the studio's Codex preset no longer passes
  `--full-auto`, which Codex removed.
- **`actors.md` without a brief** (REQ-594): drawn from the requirements'
  `actor=` when no brief names actors, redrawn by `archive` too, and `check`
  says why when nothing names an actor — it used to stay as `init` wrote it.

## [1.1.2] — 2026-11-17

### Fixed

- **The design layer, by rigor** (REQ-599): an empty `design.md` no longer
  answers AC-1 and AC-2 (the template's guidance named them); at `rigor: full`
  an unwritten design is `layer_design_not_written` and the change is not
  built until it is written and approved; at `rigor: lite` (the default)
  status no longer asks for a design the build does not wait for.
- **A reused process number does not keep a lock** (REQ-593): the run lock and
  the worktree lock count as held only while the process they name started
  before they were written, so a crashed run's number, taken by another
  program, no longer keeps the project locked.

### Verified

- **`sandbox:` against a real container** (REQ-588 SCN-588b): a test builds an
  image with an agent CLI and runs the harness in it under Docker — no network,
  only the variables `agent_env:` names, files written as the person running it.

## [1.1.1] — 2026-11-17

### Fixed

- **`harness stop --now` ends the agent every time** (REQ-592): when the shell
  between the harness and the agent ended first, the agent — ignoring SIGTERM —
  could outlive the run on Linux. The runner now ends its command's whole
  process group whenever the command ends.
- **The release's smoke test waits for the registry**: the install of a just
  published version is retried while npm's CDN does not serve its tarball yet.

## [1.1.0] — 2026-11-16

The harness, reviewed end to end (issue #466): an interrupted run no longer
leaves its agent working, `--chain` never touches your commits, every command
ends at its deadline, and secrets stay out of what a run writes; and new
controls — stop now, a time limit per kind of command, the run's budget, a
fallback agent, the agent's environment, a container, a shared download cache,
an OpenTelemetry trace and a pause between attempts. Additions only: nothing a
1.0 project relies on changed.

### Added

- **`harness stop --now`** (REQ-583): ends the run and everything it started at
  once; the worktree stays for `--resume`.
- **A time limit per kind of command** (REQ-584): `timeouts:` in
  `harness.config.yaml` — `agent`, `setup`, `tests`, `review` — each falling
  back to `--timeout`.
- **The run's budget** (REQ-585): `max_run_cost_usd` stops starting
  requirements once the run's sessions reported that much
  (`run_max_cost_reached`); `max_tokens` caps a requirement's tokens;
  `require_known_cost: true` fails a session that reports no cost
  (`cost_unknown`) instead of counting it free.
- **Fallback to the next agent** (REQ-586): an agent out of quota gives way to
  the next profile of `attempt_profiles` instead of ending the run.
- **The agent in a container** (REQ-588): `sandbox: { image, network, engine }`
  runs the agent, reviewer and adversary in Docker or Podman, seeing only the
  worktree, with no network unless allowed.
- **One download cache for every worktree** (REQ-589): `dependency_cache: true`.
- **The run as an OpenTelemetry trace** (REQ-590): sent when
  `OTEL_EXPORTER_OTLP_ENDPOINT` is set.
- **A pause between attempts** (REQ-591): `harness run --pause-between-attempts`
  and `specgate harness continue [--stop]`.
- **`agent_env:`** (REQ-587): the variables the agent gets; without it, the run
  names the secret-looking variables the agent inherits.

### Fixed

- **An interrupted harness run ends what it started** (REQ-573): Ctrl-C, a
  signal or the run dying ends the agent and every command the run started —
  they no longer keep working in the repository — and the worktree is kept for
  `--resume`; the run exits 130.
- **`--chain` never touches your commits** (REQ-574): a refused merge commit, a
  failed amend or a red post-merge gate puts the branch back to the commit it
  pointed at before the merge, instead of `HEAD~1`.
- **Every harness command ends at the deadline** (REQ-575): the architecture
  and test commands, reviewer and adversary agents, `setup_cmd` and `pr_cmd`
  are ended with everything they started when `--timeout` runs out.
- **`--concurrency` keeps every option** (REQ-576): workers get `--resume`,
  `--skip-not-ready`, `--strict-artifacts`, `--verbose`, `--push` and
  `--remote`; the agent, test and PR commands are no longer on a worker's
  command line.
- **The agent cannot choose its reviewer** (REQ-577): a check's profile is read
  from the project, not from the worktree the agent writes.
- **One run per working copy, and a dead run does not keep it** (REQ-578): the
  run lock is created only if absent; the worktree lock works in a project that
  is itself a worktree, without a 30 s wait.
- **Nothing half-done left behind** (REQ-579): the run record is written whole,
  prompt files are private and always removed, `harness/base/*` branches go
  with the run.
- **Values in commands are quoted** (REQ-580): `{feature_file}`, `{scenario}`,
  `{req}` and `pr_cmd`'s `{branch}` are one shell argument each.
- **No verdict is no pass** (REQ-581): a reviewer that gives no `VERDICT:` line
  fails the check; a test command cut at the deadline is reported as timed out.
- **Secrets stay out of the record and the pushed prompts** (REQ-582).

See issue #466.

## [1.0.0] — 2026-11-15

The build 1.0.0-rc.12 was, published as `latest`, and the promise that comes
with it: within 1.x nothing a user relies on — a command, a flag, a code, an
exit status, a key of a `--json` answer, a configuration key — is removed or
changes its type ([compatibility](docs/compatibility.md)). Everything the 1.0
line added is under 1.0.0-rc.1 to 1.0.0-rc.12 below; coming from 0.35, read
[migrating to 1.0](docs/migrating-to-1.0.md) and run `specgate migrate 1.0`.

### Changed

- **The promise is enforced from here** (REQ-568, REQ-569, REQ-570):
  `contract/surface.json` is frozen at 1.0.0, so `contract:check` now fails a
  pull request that removes from the public surface; `tests/compat/1.0.0/`
  keeps a project as 1.0.0 writes it, read by every later build next to
  0.35.0's.
- **The npm publish says how it authenticated**: `--loglevel verbose` shows
  whether the trusted publisher (OIDC) or the token was used.

## [1.0.0-rc.12] — 2026-11-15

The 1.0 line with everything 0.28 to 0.35 shipped, made to work together, and
the promise 1.0 makes kept by the build. A change in three layers — Discover,
Design, Tasks — each approved by whoever holds its role, now also in the
studio and in `reverse`, `review`, `acceptance` and `release-notes`; a
workspace of repositories whose Live is the studio's; the tester and
implementer sessions under `lanes:`; a 0.35 project moved to 1.0 with
`specgate migrate 1.0`; and `contract/surface.json`, which no pull request may
take anything away from within a major version.

### Changed

- **The tester and implementer sessions are `lanes:`** (REQ-532, REQ-559):
  `lanes: [tester, implementer]` in `harness.config.yaml`, and each session
  gets `SPECGATE_LANE`. `roles:` names the people who approve each layer
  (ADR-0045); a `roles:` list — 0.35's spelling — is refused with the fix, and
  `specgate migrate 1.0` renames it.
- **The pages for the business read a 1.0 change** (REQ-542, REQ-560,
  REQ-561): `review` shows the Discover's Context as "Why" and its acceptance
  criteria; `acceptance` lists each criterion to check before the scenarios;
  `release-notes` takes each change's why from its Discover, or a 0.x
  proposal; `reverse` drafts a module as a layered change.
- **The studio approves layer by layer** (REQ-562): Changes lists a 1.0
  change's Discover, Design and Tasks with their owners, approvals and quorum,
  and Approve on each layer whose role you hold; in a team's studio the
  approval is the signed-in user's, not the machine's git identity.
- **What a tool reads, answered without guessing** (REQ-563, REQ-564,
  REQ-565): `config list --json` reports an unreadable `harness.config.yaml`
  as `harness_config_invalid` instead of empty settings; `change show --json`
  carries `change.approvals`, whether the change may be built; `status --json`
  carries `next`, the next step as argv. The agent contract documents these
  shapes and the workspace's `status`.
- **The workspace's Live is the studio's** (REQ-566): in a workspace
  repository, the studio's Live shows each repository's harness and cost and
  each story's parts; each repository opens its own Live, read only. The
  separate live pages are gone; their addresses and data are unchanged.
- **From 0.35 to 1.0 in one command** (REQ-567): `status` names
  `specgate migrate 1.0` also when only the lanes under `roles:` need it
  (`migrate.config` in `--json`); the migration keeps each change's kind and
  lists the scripts that still read `SPECGATE_ROLE`.
- **What 1.0 promises, enforced** (REQ-568, REQ-569): `contract/surface.json`
  freezes the public surface — commands, flags, diagnostic and exit codes, MCP
  tools, the API, configuration keys, the JSON keys a tool reads and their
  types — and `npm run contract:check`, on every pull request, fails when any
  of it is gone within a major. Removal needs a deprecation in a minor first.
  See docs/compatibility.md.
- **Every release's project, read by every build; every release, installed**
  (REQ-570, REQ-571, REQ-572): a project 0.35.0 wrote is kept under
  `tests/compat/` and read, migrated and checked by each build; the publish job
  checks the version against the frozen surface before publishing; a job after
  it installs the published version from npm, under its dist-tag, and uses it.
- **npm publishes through trusted publishing** (REQ-556): the publish job
  installs npm 11.5.1 or later and npm authenticates with OIDC before the
  `NPM_TOKEN` secret, which is removed after the first trusted publish
  (docs/release-process.md, "Trusted publishing").

### Fixed

- **`check` and `validate` agree on a requirement an open change removes**
  (REQ-557, #432): `check` judges the project after archive, where it is gone;
  `validate` asked for its feature file and test until the archive, so no tree
  passed both and the stop hook failed every turn. `validate` now judges it as
  `Deprecated` — its files may be gone — and says so (`requirement_leaving`).
- **A linked folder no longer stops `check`** (REQ-558): the after-archive copy
  recreates a symlink git lists (a linked `node_modules`) instead of copying it.

## [0.35.0] — 2026-11-15

Both ends of the lifecycle, around the gate. Before the first requirement:
`specgate reverse` drafts requirements from code that already runs, and
`check --baseline` turns the gate on without a red build. In the middle: the
harness as a tester and an implementer, a cost cap per requirement, the agent's
own instruction files protected, ADRs, decision rights and the stack file, a
glossary, numbered business rules and generated diagrams, and the loop as Agent
Skills. After the last: `specgate review` for the business, the studio served
to a team behind its sign-in proxy, release notes, an acceptance a person
signs, and a user guide per actor. And `sgate`, a shorter way to type it.

### Added

- **A tester and an implementer** (REQ-532, REQ-533):
  `roles: [tester, implementer]` in `harness.config.yaml` runs each attempt as two sessions:
  the tester writes the failing tests, then the implementer makes them pass.
  Each gets `SPECGATE_ROLE`. A tester's production code and an implementer's
  test changes are put back and reported as `lane_crossed`.
- **A budget per requirement** (REQ-535): `max_cost_usd` stops starting
  sessions for a requirement once the `cost` its sessions reported reaches the
  limit; a requirement that then fails reports `budget_exceeded`. An agent that
  reports no cost is warned about once, as `cost_unknown`.
- **`specgate reverse`** (REQ-528, REQ-529, REQ-530): `reverse --modules` lists the
  modules of an existing system (folders with their own build manifest at the
  first or second level, Go packages, folders under `src/` or `apps/`) with stack and file count, without
  an agent. `reverse <module>` has your agent read one module and writes the
  change `reverse-<module>`: every requirement `Draft`, its trace citing
  `source=` the lines it was read from, behaviour the agent marks as suspect
  written to `questions.md` instead. `validate` warns `source_missing` when a
  cited file is gone.
- **A gate baseline** (REQ-531): `specgate check --baseline` records today's
  traceability findings in `docs/specs/gate-baseline.json`. After it, `check`
  and `validate` fail only on new findings, count the `baselined` ones, and name
  each `baseline_fixed` one so the file shrinks.
- **Agent Skills** (REQ-549, REQ-550): `specgate agents init --format skills`
  writes each step of the loop as a `SKILL.md` folder into `.agents/skills/` and
  the skills folder of each named (or present) tool — Claude Code, Cursor,
  Gemini CLI. A skill changed by hand is kept (`skill_kept`). The Claude Code
  plugin carries the same skills, plus an Agent Plugins `plugin.json` (to the
  1.0.0 schema) and a Tessl `.tessl-plugin/plugin.json` (`rsaglobaltech/specgate`)
  at the package's version; `npm run plugin:sync` regenerates them, and a test
  fails while they are stale or break their format's published rules.
- **Architecture decisions** (REQ-546): `specgate adr new "<title>"` writes the
  next numbered ADR (Proposed, dated, Context/Decision/Consequences);
  `specgate adr supersede <NNNN> "<title>"` writes its replacement and changes
  only the old one's status, to `Superseded by NNNN`; `specgate adr list`.
- **Decision rights** (REQ-547): `docs/specs/decision-rights.md` marks
  `dependency`, `migration` and `public-api` as `agent` or `ask`. The harness
  puts the table in the prompt, and an attempt that adds a dependency, a
  migration or an OpenAPI operation kept for a person fails with
  `decision_right_exceeded`.
- **`specgate stack`** (REQ-548): writes `docs/specs/stack.md`, the layers with
  their technology and evidence and the build/test/end-to-end commands; `check`
  and the harness run its test command when `test_cmd` is unset. A corrected
  command is kept; a rerun on an unchanged project changes nothing.
- **Review with the business** (REQ-551, REQ-552): `specgate review <change>`
  writes the change as one self-contained HTML page (intent, requirements,
  scenarios as plain steps, questions, assumptions, date and commit; nothing
  loaded from outside it, every value escaped). Journeys: a scenario tagged
  `@JRN-NNN` with the `@REQ-NNN` it crosses is listed by `status --json`, not
  counted as those requirements' own scenario, and under `--strict` owes a test
  once all of them are delivered (`journey_untested`,
  `journey_requirement_unknown`).
- **Handing over** (REQ-542 … REQ-545):
  `specgate propose --kind bug|enhancement` records a change's kind (`--from-ticket` takes it from the
  Jira issue type); `specgate release-notes <from>..<to>` lists the changes
  archived between two refs as Enhancements, Fixes and other changes, each with
  its intent and requirements; `specgate acceptance <change>` writes a
  checklist per scenario, and `--sign "<name>"` — refused while an item is open
  — records the signature and moves the change's Implemented requirements to
  Verified; `specgate guide` writes `docs/guide/<actor>.md` from each actor's
  delivered requirements.
- **Domain language** (REQ-538 … REQ-541): `init` and `adopt` write an empty
  `docs/specs/glossary.md`; `validate` reports `glossary_term_forbidden` for a
  word the glossary says to avoid (a warning, an error under `--strict`).
  Business rules numbered `BR-NNN` in a requirement's `Rules:` list:
  `rule_duplicate`, and under `--strict` `rule_untested` for a delivered
  requirement's rule no test names. `check` generates `docs/specs/model.md`
  (a Mermaid ER diagram from `aggregates.md` and `model.yaml`) and
  `docs/specs/actors.md` (from the brief's actors and each `actor=`);
  `validate` reports `model_stale`, `actors_stale` and warns `actor_unknown`.

- **The studio for a team** (REQ-553, REQ-554): `specgate studio --team` runs
  behind the team's sign-in proxy, which names the user in a header
  (`SPECGATE_PROXY_SECRET` makes the studio answer the proxy only). Roles come
  from `studio.team.yaml`: a reader is refused every write (`role_forbidden`),
  an editor's answers, approvals, notes and brief edits are committed as that
  user on `studio/<user>/<change>` and opened as a pull request, never on the
  base branch, and running builds or agents is an admin's.

- **`sgate`** (REQ-555): the package also installs `sgate`, a short alias of
  `specgate` (ADR-0042); `specgate completion` completes both. Examples and
  messages keep `specgate`.

### Changed

- **The agent's own instructions are protected** (REQ-534): `CLAUDE.md`,
  `.claude/**`, `.cursor/**`, `.github/**` and `.mcp.json` join the harness's
  default protected paths. For these paths and `AGENTS.md` and `AI_RULES.md`,
  creating the file counts as changing it. A project with `protected_paths:` keeps its own list.
  **Check before upgrading:** an attempt whose agent edits one of these files
  now fails with `agent_touched_protected_path`. If your agent is meant to edit
  one — a workflow under `.github/`, say — name it in `allow_paths:` in
  `harness.config.yaml`.

### Fixed

- **Upgrade hints named the old package.** Pack and lockfile errors said
  `npm install -g create-spec-driven-app@latest`, the deprecated package; they
  name `@rsaglobaltech/specgate`. The VS Code extension's runner defaulted to
  the old package too.
- **`specgate completion fish`** wrote every `specgate` line twice.

## [0.34.0] — 2026-11-12

What specgate-studio needed as JSON — a draft's review notes, the brief as a
form, a client's text proposed as a form, a dry run of `adopt` that lists what
it writes, the matrix one row per scenario, a filter by capability, every stage
of the gate and the last one run, where each setting lives and the keys to set
profiles, quality checks and the ALM, line coverage and measured cost — and
control of the harness from a tool: build on a dirty tree, stop after the
requirement in progress, an estimate per requirement, a question's id while the
run goes on, and a live JSON stream. And a faster gate: `check --affected` runs
the tests of what changed, a test that passed on the same code is not run
again, the architecture check and the tests run side by side, every stage says
how long it took, and `validate`, `status` and `matrix` grow linearly. And
`specgate agent ask`: an agent's change to the specification as a plan with
its diff, written only when a person applies it.

### Added

- **Build on a dirty tree, when asked** (REQ-490):
  `specgate harness run --allow-dirty` cuts every branch from the last
  commit and leaves the uncommitted and untracked files as they are. The JSON
  result says so under `dirty`, with `leftOut` listing them. Refused with
  `--chain`, which merges into that working copy; without the flag the refusal
  now names it.
- **Stop after the requirement in progress** (REQ-491, REQ-492):
  `specgate harness stop --after-current [--json]` and `harnessStop(dir)` in
  the API. The run finishes its requirement and starts no other; its JSON
  result has `stopped` with `by` (`request` or `budget`), the reason and
  `notAttempted`. With no run working there, nothing is requested
  (`harness_not_running`). Nothing is killed, on any platform.
- **An estimate per requirement** (REQ-493): `specgate plan --json` has
  `estimates`, one per pending requirement — `time` in milliseconds and, when
  a profile declares `cost_per_run_hint`, `cost` — each with its `basis`
  (`history`, `size`, `average` or `none`) and the `samples` it rests on.
- **A question gets its id while the run goes on** (REQ-494, REQ-495): when the
  agent runs `specgate ask`, the harness writes the question into the project
  and commits it at once, and a `question` event with its `id` follows in the
  requirement's events file. The requirement ends as `question`; its result's
  `waitingForAnswer` names the question and the command that answers it. The
  run does not wait for the answer: it is reviewed before the specification
  says it, and the requirement runs again after that.
- **A live JSON stream** (REQ-496, REQ-497): `specgate harness run --format jsonl`
  writes one JSON event per line on stdout — `run-start`, attempts, gate
  stages, `agent-start`/`agent-end`, the agent's `output` as it comes, the
  adapter's steps and `usage`, the question with its id, each `result`, and
  last `run-end` with the `--format json` document — also from parallel
  workers, each line whole. The schema is `HarnessStreamEvent` in
  `types/api.d.ts` and in [Drive the harness from a tool](docs/harness-control.md).
  The events files are unchanged.
- **A draft's review notes as JSON** (REQ-484): `specgate change show <id> --json`
  and the API's new `change(dir, id)` give `change.review` — each note of
  `review.md` with its id (`N1`, `N2`…), date, text, requirement, `state`
  (`open` or `addressed`), and its line; once addressed, the date and what
  changed, each requirement's delta file, line, and text before and after.
  `review.md` gains a `Status` column; a table without it reads as open.
- **Drafting again hands the open notes to the agent** (REQ-485):
  `specgate propose --from-brief <module> --agent <cmd>` puts every open note
  in the agent's prompt, marks addressed those whose requirement the agent
  changed, writes what changed below the table, and says it under
  `draft.notes`: `given`, `addressed`, `open`.
- **The brief as a form** (REQ-486, REQ-487):
  `specgate propose --from-brief --form --json` and the API's `briefForm(dir)`
  give the front matter's product, surfaces, actors and modules and each
  module's prose, rules, examples and questions, every field with its line.
  `--form <file>` (or `--form -`) and the API's `writeBriefForm(dir, form)`
  write that form back, rewriting only the fields and card lists that changed:
  CRLF stays CRLF, the text after the last section and every other section
  stay byte for byte, and a form written back unchanged leaves the file
  identical. The old studio's save uses the same code.
- **A client's text proposed as a form** (REQ-488):
  `specgate propose --from-brief --brief <file> --agent <cmd> --json` answers
  what the agent proposed under `form`.
- **The matrix, one row per scenario** (REQ-498): `specgate matrix --json` and
  the API's `matrix(dir)` list `matrix.scenarios`, open changes included, each
  row with `requirement`, `scenario`, `feature`, `tests`, `code`, `status`,
  `gaps` (`feature`, `test`, `code`: the links it does not have to a file that
  exists) and `waiting` (the open question that blocks it, with its change).
  `matrix.rows` stays the count.
- **The project's line coverage** (REQ-499): `report --format json` and the
  new API function `report(dir)` give `coverage.lines` (`percent`, `covered`,
  `total`, `tool`, `file`, `measuredAt`), read from the coverage report a
  quality check names, else from the newest LCOV, istanbul summary, Cobertura
  or JaCoCo report in its standard place. With none it is `null` with
  `coverage_not_measured` and how to have the stack write one — never 0.
- **A capability filter** (REQ-500 … REQ-502): each requirement of
  `status --json` and `status(dir)` has its `capability`, and
  `specgate report --capability <name>` and
  `specgate harness report --capability <name>` keep only that capability's
  requirements; one the project does not have exits 2 with
  `capability_unknown`.
- **Every stage of the gate** (REQ-503): every `check --json` answer, passed or
  failed, lists `stages` — `ids`, `changes`, `validate`, `architecture`,
  `tests` and one `quality` stage per check — each with its `command`, its
  `result` (`passed`, `failed`, `skipped`, `not run`) and its `findings`;
  `validate` carries validate's own findings. A failed gate keeps
  `check: null`.
- **The last gate result** (REQ-504): each `check` keeps its result in the
  repository's git folder, `git status` untouched, and
  `specgate check --last --json` and the API's `lastCheck(dir)` read it back:
  when it ran, the commit and branch, whether the tree was dirty, the stages
  and findings. With none, `last_check_none` gives the fix `specgate check`.
- **Where each setting lives** (REQ-505, REQ-506): `config get`, `set` and
  `list` with `--json` add `files`, the file of each key, and
  `specgate config keys --json` lists every key with its description, values,
  pattern, default, current value and file.
- **`config set` for profiles, quality checks and ALM** (REQ-507, REQ-508):
  `profiles.<name>.<field>` (agent, advisory, cost hint, prices per token) in
  `.harness/profiles.yaml`, `agent_profile`, `quality`, `diff_coverage`,
  `mutation_score` and `checks.<name>.<field>` in `harness.config.yaml`, and
  `alm.<key>` and `alm.pr.<key>` in `alm.config.yaml`, each edited line by
  line, comments kept, and refused with `config_value_invalid` before the file
  changes when the file's reader would refuse it. An `_env` key takes only a
  variable's name; no key stores a token.
- **Measured cost** (REQ-509): the run ledger records the tokens each agent
  step's stream reported, under the profile that ran it — `--profile` and
  `agent_profile` now record the profile's name — and
  `harness report --json` gives `costByProfile`, each with its tokens, the
  `estimated` and `measured` cost and the `basis`, priced by
  `price_per_input_token` and `price_per_output_token` in the profile, and
  `measuredCost`.
- **`check --affected`: only the tests of what changed** (REQ-510 … REQ-513):
  `specgate check --affected [--base <ref>]` compares with the base branch,
  uncommitted and untracked files included, and runs the tests the matrix
  links to each requirement whose spec section, feature, code or test
  changed, the changed tests, and the JavaScript and TypeScript tests whose
  relative imports reach a changed file. They go to the test command as
  `{files}`, each quoted for the platform's shell, and `{req}` is the one
  requirement touched; `test_cmd_affected:` in `harness.config.yaml` is the
  command `--affected` and `apply` run, so `test_cmd` stays the whole suite.
  The whole suite runs instead, with the reason, when `package.json`, a
  lockfile, `harness.config.yaml`, a `tsconfig`, a build or runner
  configuration or a glob under `full_on:` changed, when a changed file is
  linked to nothing, when nothing changed, with no base, or when the change
  has no test; a command with neither placeholder runs whole and
  `affected_needs_files` says how to add `{files}`. Every `check --json`
  answer has `selection`: `mode` (`affected` or `full`), `reason`, `base`,
  `changed`, `requirements`, `tests`, `cached` and `command`.
- **The whole suite where it must** (REQ-514): `check` with no flag runs the
  whole suite, as before; `check --ci` always does, ignores `--affected`
  (`affected_ignored_ci`) and never uses the cache.
- **`apply` runs the requirement's own tests** (REQ-515): `{files}` holds the
  test files the matrix links to the requirement delivered, and
  `test_cmd_affected` is used when set.
- **A test that passed on the same code is not run again** (REQ-516): under
  `check --affected` with `{files}`, each test file that passed is kept in the
  git folder beside the last result, with the hashes of its content, the
  files its imports reach and the code the matrix links to its requirements,
  under the test command, the lockfiles and the files every test depends on.
  A test in another language, with an import that cannot be followed, or that
  reaches the file system, a process or the network is re-run on any source
  change. `--no-cache` runs everything selected; a failing run forgets the
  files it ran.
- **The architecture check and the tests side by side** (REQ-518): after
  `validate --strict`, which runs alone and fails fast, `arch_cmd` and the
  tests run at the same time, each with its own output, and both are reported
  before the gate decides. `gate_parallel: false` runs them one after the
  other.
- **How long each stage took** (REQ-519): every entry of `stages` in
  `check --json`, and of the last result kept, has `ms` (`null` when the stage
  did not run); on a terminal each stage's line shows its time.
- **`validate`, `status` and `matrix` grow linearly** (REQ-517): linking a
  requirement by mention scanned every test and source file once per
  requirement, and the check for placeholder obligations read the whole spec
  once per requirement. On a generated project of 1,000 requirements
  `validate --strict` took 9.9 s and now takes 1.5 s; from 500 to 2,000
  requirements each of the three commands grows about ×3 for ×4 the
  requirements, which a benchmark in the suite now holds.
- **`config set` for the fast gate**: `test_cmd_affected` (refused without
  `{files}` or `{req}`), `full_on` and `gate_parallel`, listed by
  `config keys`.
- **Ask your agent, see the plan, then apply it** (REQ-520 … REQ-527):
  `specgate agent ask "<request>" --json` runs the configured agent on a
  scratch copy of the project and answers a plan — `files`, each with `path`,
  `change` (`modify`, `add`, `delete`), `why` and its `diff`; the `then`
  checks; what it `read`; `usage` in tokens and cost — and writes nothing.
  `@REQ-NNN` and `@path` in the request, `--req` and `--file`, become the
  agent's context. Only `spec.md`, `docs/specs/**` and `features/**` go into
  a plan; other edits are reported as `edit_refused`. Plans are kept in the
  git folder under `specgate/plans/<id>/` with each file's base hash;
  `specgate agent apply <id>` writes them byte for byte when nothing changed
  since (`plan_stale` otherwise), runs their specgate checks and never
  commits. `specgate agent discard <id>` and `specgate agent plans` manage
  them. `agent_not_set` names the fix
  `specgate agents init --tool claude`; `agent_failed` carries the agent's
  standard error. In the API: `agentAsk`, `agentApply`, `agentDiscard` and
  `agentPlans`; `API_VERSION` stays 1.0.0. See `docs/agent-ask.md`.

### Fixed

- **A brief outside the project writes nothing inside it** (REQ-488): it left
  `docs/specs/BRIEF-SETUP.md` behind when the proposed front matter had
  problems, and could move a root brief into it. Claude Code is given the
  brief's folder with `--add-dir`, as it edits only where it runs.
- **The studio's brief save keeps CRLF and the end of the file** (REQ-487): it
  turned CRLF into LF, trimmed the end of the file, and collapsed blank lines
  in sections that were not the form's.
- **`adopt --dry-run` lists what `adopt --yes` writes** (REQ-489): README.md,
  .gitattributes, harness.config.yaml and each agent file were missing, and
  the CI gate was listed even when one was already there.

## [0.33.2] — 2026-11-11

Each question says where it was asked and stays in sight until the spec is
confirmed; a scenario's title that names a requirement no longer declares it.

### Added

- **Where each question was asked** (REQ-481): every question of
  `specgate questions --json` and the API's `questions(dir)` carries `asked` —
  `brief` when its change was opened from a brief that asks it, `build` when
  `specgate ask` added it while a requirement was built (recorded in an
  `Asked` column of its row), `draft` otherwise.
- **Answered questions waiting to be confirmed** (REQ-482):
  `questions --json` and the API list them as `answered`, each with its
  answer, until `specgate answer <Q> --reviewed` confirms the spec says it.
  specgate-studio's Questions view keeps them in sight with "The spec says it".

### Fixed

- **A requirement id in a scenario heading declares nothing** (REQ-483): the
  gate read every `REQ-…` in any heading from `##` to `####` as a declared
  requirement, so "#### Scenario: SCN-252 — Apply on REQ-030 in the browser"
  failed `validate --strict` with TDD-3:
  `Requirement REQ-030 found in spec.md but has no row in traceability.md`.
  Headings that start with Scenario, Escenario, Example or Ejemplo are now
  skipped; requirement headings and table rows are read as before.

## [0.33.1] — 2026-11-10

Each open question carries its options; a threshold with no value is flagged.

### Added

- **`options` in every open question** of `specgate questions --json` and the
  API's `questions(dir)` (REQ-479): the options its author listed in "Options
  seen", so a tool — specgate-studio's editor and Questions — shows them
  without reading `questions.md` itself.

### Fixed

- **A threshold named without its value is flagged** (REQ-480): the brief check
  reported "fast" or "scalable" with no number, but not "free above some
  amount". `B6_unmeasured` now also flags "some amount", "a certain number",
  "cierto importe", "einen bestimmten Betrag".

## [0.33.0] — 2026-11-10

Onboarding an existing project without an agent finishing it: `adopt` saves
the test command and agent it detects and says what is ready; the areas it
finds stay out of the matrix, and folders named by a kind of code are not
areas (#412); one short Start page; every open code-scanning alert closed.

### Security

- **Every open code-scanning alert closed** (13, CodeQL): a requirement id
  typed by a person is matched literally, never built into a regular
  expression (`answer`, `ask`); Markdown table cells escape the backslash as
  well as the pipe, so text ending in `\` cannot break a questions or review
  table; shell arguments specgate prints or passes on are quoted for the shell
  that reads them, Windows' backslash rule included; the spec parser's slug
  stays linear on hostile input; the studio no longer sends an exception's
  text to the page — the terminal running it says why. One helper for each
  escape (`scripts/lib/escape.ts`) instead of hand-written ones.

### Fixed

- **Folders named by a kind of code are not areas** (#412, REQ-476 … REQ-478,
  ADR-0041): `onboard` and `adopt` no longer read `components`, `hooks`,
  `utils`… as areas of the product. A directory where at least two children,
  and at least half, are named by a kind of code (the layers included) proposes
  no area, and `onboard` says the code is organised by kind; in a mixed split
  the generic kinds are left out (`billing`, `invoices`, `utils` → Billing,
  Invoices), while a layer name alone — serilog's `Core` — stays an area. Once
  adopted, `onboard` points at `specgate new "<a behaviour you rely on>"`, never
  `propose describe-<folder>`. The baseline REQ-001 no longer carries
  `npm test` and "existing codebase" as if they were paths, and `harness run`
  leaves it out unless named with `--req`.
- **Onboarding an existing project no longer needs an agent to finish it**
  (REQ-470 … REQ-475, reported by testers):
  - `adopt` saves the test command it detects as `test_cmd` and, when an
    agent's CLI is on the PATH, the agent Build runs — asking first at a
    terminal, applying with `--yes` — and ends with one readiness list: tests,
    agent, architecture, CI gate, each set or with the command that sets it.
    Before, `check` passed after adoption without running a single test.
  - The areas `adopt` reads off the code go to `docs/specs/adoption.md` with
    their folders and tests, not into spec.md and the matrix: no more rows like
    `REQ-002 Auth · TBD` that nobody could tell the purpose of. A project
    adopted earlier gets `proposal_unspecified` in `status` and `doctor` for
    each one, with how to fix it.
  - `agents init --tool claude` also sets the agent Build runs, when none is.
  - The studio's next step on a folder with code is "Adopt this folder", not
    "Create the project"; once adopted, "Specify a behaviour you rely on", as
    `status` says.
  - One short Start page with two paths of six steps; getting-started and
    quickstart point to it.

## [0.32.1] — 2026-11-10

The container image again: 0.32.0's failed to build.

### Fixed

- **The CLI image builds**: its build stage copies `types/`, which
  `@rsaglobaltech/specgate/api` compiles against — 0.32.0's image failed on
  it, so `ghcr.io/rsaglobaltech/specgate:0.32.0` does not exist; use 0.32.1.
  It also copies `vendor/`, so the image's `studio --static` has its bundled
  Mermaid again. A test checks that every source folder the npm package ships
  is copied.

## [0.32.0] — 2026-11-10

A project read from Node in-process: `@rsaglobaltech/specgate/api` answers
`status`, `questions` and `matrix` without starting `specgate`, and after
`apply` the next step stays in the change being built.

### Added

- **`@rsaglobaltech/specgate/api`: a project read from Node, in-process**
  (REQ-466 … REQ-469): `status(dir)`, `questions(dir)` and `matrix(dir)`
  answer exactly what `status --json`, `questions --json` and
  `matrix --json --dry-run` print, without starting `specgate` for each read.
  They write no file of the project and start no process but `git ls-files`;
  a folder that is not a project is refused with `not_a_project`. The types
  ship with the package and `API_VERSION` is `1.0.0`. The package now has
  `exports`: `./api`, `./package.json`, and every path that resolved before.

### Fixed

- **After `apply`, Next stays in the change** (REQ-465): the next step is the
  next requirement of the open change just delivered for, and the project's
  queue only once that change has none left to take. Before, applying REQ-016
  of a change with REQ-014 still to do pointed at the project's REQ-000.
- **A test file named `test_….py` is recognised in linear time**: the
  regular expression that told it was quadratic on a name of many `test_`
  (CodeQL `js/polynomial-redos`, raised once the package became a library).

## [0.31.0] — 2026-11-09

A project checked by CI from its first push: `init` and `adopt` install the
full spec gate, which validates more by default and says, step by step, what
it checks and how to remove it.

### Added

- **A new project is checked by CI from its first push** (REQ-455):
  `specgate init` and `specgate adopt` install the spec gate `ci init` writes —
  for the CI the repository shows, GitHub when none — instead of `specs.yml`,
  with the specgate version pinned. `--no-ci` leaves it out; a CI file that
  exists is never overwritten.
- **The gate validates more by default** (REQ-458): on Ubuntu, macOS and
  Windows; the requirement ids against the base branch; the quality checks
  once `harness.config.yaml` configures them; the pack drift; the pending-work
  plan. **Every step says in the YAML what it checks and what to delete to
  remove it** (REQ-457), and **it is green on a project just created**: a tool
  not configured yet is said, with how to configure it (REQ-456).
- **`specgate ci status`** (REQ-460): what the project's CI checks, each
  validation present or missing, and how to add it (`--json`).
- **`ci init --minimal`** (REQ-459): one job on Ubuntu running `check`.
- **`ci init --replace`** (REQ-461): an old `specs.yml` is replaced only after
  `ci init` shows what the gate adds.
- **A `desktop` project type** (REQ-464), for Tauri or Electron apps: its
  stack rules (the window, a sidecar, signed installers, auto-update) in
  AGENTS.md.

### Changed

- **The README names only what `init` wrote** (REQ-462): the documents the
  architecture profile keeps, and `specgate check` as the command — no
  `AI_RULES.md`, no `validate_specs.sh`.
- **No container scaffold for an app that runs on a device** (REQ-463): a
  `mobile` or `desktop` project gets no `.env.*`, docker-compose or
  devcontainer, and a `runtime-environments.md` for an app on the person's
  device.
- **The gate runs `check` on a project with no tests yet**, not
  `validate --strict` alone: the same strict specification, plus the line that
  says how to set the test command.

## [0.30.0] — 2026-11-09

A change from a Jira ticket, from the studio as from the terminal: reviewed
first, on the branch agentkit made, its publishing said and confirmed.

### Added

- **A ticket reviewed in the studio before its change is opened**
  (REQ-446): Changes → New change → **Review the ticket** runs
  `propose --from-ticket <KEY> --check --json` and shows whether it is ready,
  each finding with its fix, and the capability; when the epic names none,
  the project's capabilities are offered. A ticket that is not ready is not
  opened.
- **The ticket's branch, known before the change is opened** (REQ-447):
  Home names the ticket and the team when the branch does
  (`feature/parking/KAN-13`); on that branch the change opens with
  `--no-branch`, elsewhere the studio names the branch it will create. A
  change opened from a ticket shows its key in Changes, linked to Jira.
- **Publishing a ticket's change, said and confirmed** (REQ-448): before
  opening, the studio names the folder it commits — and nothing else — and
  the branch it pushes; it opens only once confirmed. **Don't push yet**
  adds `--no-push`.
- **A clone registers the merge drivers alone** (REQ-172):
  `specgate harness init --merge-drivers` registers them in the clone's git
  config and writes no other file; `harness init` also wrote
  `harness.config.yaml` and `.harness/`, leaving a developer's tree dirty.
- **The check says where the change will go** (REQ-171):
  `propose --from-ticket --check --json` reports `capability`, from
  `--capability` or the epic's mapping, and warns `ticket_no_capability`
  with the capabilities that exist. A tool that creates the branch learns it
  before the branch exists, not when opening the change fails.
- **A ticket's branch may name its team** (REQ-170): `feature/<team>/KAN-13`,
  the way agentkit names it, is KAN-13's branch for `check` and
  `propose --from-ticket`, like `feature/KAN-13-…`.

### Changed

- **`--no-branch` on the ticket's branch publishes the reservation**
  (REQ-165): when another tool already made a branch whose name carries the
  key, `propose --from-ticket --no-branch` commits the change's folder, and
  only it, and pushes it, as when Specgate creates the branch. On any other
  branch it still commits nothing.

## [0.29.1] — 2026-11-09

The CLI image for 0.29: the npm package of 0.29.0 was complete; its Docker image was not built.

### Fixed

- **The Docker image builds again.** Its build stage did not copy the studio's source, new in 0.29.0, so building the CLI inside the image failed and no `ghcr.io/rsaglobaltech/specgate:0.29.0` image was published. A test now fails when the build reads a folder the image does not copy.

## [0.29.0] — 2026-11-08

The studio rebuilt as one app, and it does what the CLI does: every change to its archive, the gate, apply, preferences and agents, adopting a repository, Jira and Azure Boards.

### Added

- **The studio is one app** (REQ-432, REQ-204, REQ-212). Built from typed source (Preact) into static files Specgate serves itself — still no runtime dependency. Home, Brief, Changes, Questions, Build, Live, Report and Settings, each at its own address; Back, Forward and links work. Light and dark, Spanish and English, simple and advanced, a sidebar that folds to its icons — remembered in your browser.
- **Live inside the studio** (REQ-433, REQ-179, REQ-181, REQ-182, REQ-203, REQ-274). The run as a matrix by module, a Traceability view filtered as you type, the work queue — now, needs attention, up next with an estimate, every open question answered in place, finished — and each requirement in tabs: its steps with the one running by name and time, the agent's log, the requirement, its tests and files, its attempts, the agent's session and prompt. Stop after this requirement, or at once.
- **The studio says what it is doing** (REQ-434): a section's shape while it loads, notices that say what happened and retry what failed, a failed read inside its own section, the server away and back again. The checks' findings come in Spanish too.
- **Keyboard and screen readers** (REQ-435): a skip to the content, a focus always seen, Enter saves an answer, each result announced once; motion stops when the system asks.
- **Every change in the studio** (REQ-439): its progress, requirements, proposal and tasks; validated; archived once delivered, after a preview of what archive writes; a new change from an idea or a ticket.
- **The gate and the doctor from the studio** (REQ-440), each finding with its fix; **a requirement coded by hand delivered** with `apply` (REQ-441), or the reason it was refused.
- **Settings** (REQ-442, REQ-443, REQ-444): the project's preferences (`config set`, checked); the agent guards for this project and the agent integrations; a repository that has code adopted in place with `specgate adopt`, previewed first; Jira and Azure Boards — the mapping, a sync previewed then run, the token's variable named and whether it is set, never the token.
- **Only the commands the studio offers run** (REQ-438): a fixed list, every argument checked, one at a time, the very command shown with its output as it grows.
- **The studio is tested in a browser** (REQ-436): Playwright on Windows, macOS and Linux in CI (`npm run e2e:studio`).

### Changed

- **The studio's old page and its separate live view are gone.** The studio is served at `/`; `/live` opens its Live section; `/overview` leads to `/`.
- **A studio already running is found, not fought** (REQ-445). When its port is taken by a studio of the same project, `specgate studio` says where it is and how to stop it, and ends; when something else holds the port, it serves on the next free one.

### Fixed

- **Stopping a run at once, or a draft, ends its agent too** on macOS and Linux — the agent runs in a process group of its own and was left running.
- **An agent set as a command of its own** (not a profile) is shown in Settings, and the brief can be pasted for it.

## [0.28.1] — 2026-11-08

The studio unblocked: answers saved, a draft that can be approved, the agent chosen in the studio, and fast on Windows — found by a team that used it on a real project; and the agent guards name the right next requirement.

### Fixed

- **Answers are saved** (REQ-210, REQ-429). An answer from the studio was lost when `questions.md` had no `Answer` column — the table the drafting guide wrote. The studio now adds the `Answer` and `Status` columns when they are missing, keeps the file's line endings (CRLF included), lists each answered question once to confirm, and confirms an answer written by hand too.
- **A draft can be approved** (REQ-206). Every blocker of the approval comes with the action that clears it — answer the question, confirm the spec says it, open the requirement — instead of a button that stayed grey; a question id is matched exactly (`Q1` is not `Q10`), and a requirement id at the end of a sentence is read whole.
- **The agent is chosen in the studio** (REQ-208, REQ-431). Build no longer stops at "no agent configured": it offers Claude Code, Codex or a command of your own, the ones found on this machine first, and writes the choice to `harness.config.yaml`. A prompt file whose path has a space reaches the agent quoted, as one argument.
- **The studio is fast, and says when a read fails** (REQ-430). Its reads run in the studio's own process and are kept until a spec file changes — no `specgate` process per refresh, which made it slow on Windows; buttons stay busy while their request runs, a failed read is shown with its reason, and the page is drawn again only when something changed. Build's run log is kept out of git, so the harness finds a clean tree and starts.
- **A module written under a plain heading stays one section** (REQ-437). Saving the brief form turned `## orders` written by hand into a second section beside `## Module: orders`, and the draft never read what was written there; it now becomes the module's section, its text kept in it.
- **The agent guards name the next requirement** (REQ-426, REQ-427) as the change's tasks order it, and none once every requirement is applied — they named a requirement that was already done.

## [0.28.0] — 2026-11-07

The agent guards: the open change at session start, the test before the code and the gate, for Claude Code and OpenCode, installed once per user; and the gate hook on Windows.

### Added

- **The agent guards** (REQ-420…REQ-423). The Claude Code plugin tells a new session the open change and its next requirement (`SessionStart`), and refuses a write to source code until a test new or changed in the working tree names a requirement of an open change (`PreToolUse`) — tests, specs, docs and configuration are never refused; `specgate config set agent_guard off` turns it off for a project. `specgate agents init --tool opencode-plugin` gives OpenCode the same three guards, the gate on `session.idle`. `specgate agents install --global` installs them once for every project; this repository is now a Claude Code marketplace for its plugin.

### Fixed

- **The gate hook on Windows** (REQ-424). It spawned `npx` without a shell, which fails on Windows, and by design let the stop through: the gate was silently off there. The plugin's scripts now start the CLI through `npx.cmd` and a shell on Windows, with fixed arguments.
- **The shipped plugin's version** (REQ-425). `packages/claude-plugin` said 0.19.1; it is regenerated, and a test fails when it falls behind the generator or the CLI's version.

## [0.27.10] — 2026-10-30

Node.js 24 where Specgate runs once, after the October 2026 Node.js security release; the site carries both versions; npm audit and the licence check pass again.

### Changed

- **Node.js 24 for the image and the single jobs.** The October 21, 2026 Node.js security release fixed ten CVEs, among them a remote code execution in the bundled Brotli decoder. The CLI image is now built on `node:24-alpine`, and lint, packaging, publishing, the site and the security jobs run on Node 24; the test matrix keeps Node 22 and 24, the floor `package.json` still declares (`>=22`). On Node 22, use 22.23.4 or later.
- **typescript-eslint 8.72.** The lint toolchain moves from 8.71.2 to 8.72.1, in the lockfile only.

### Fixed

- **npm audit and the licence check pass again** (#379): zod, fast-uri and qs updated; argparse 3's PSF-2.0 licence allowed and explained in docs/supply-chain.md.

## [1.0.0-rc.11] — 2026-10-30

After the ninth microservices run of truck-flote, where all nine requirements were built and served or called the contracts' operations: the workspace check judges that code as the harness does.

### Fixed

- **The workspace check judges the code as the harness does (REQ-419).** In the ninth microservices run of truck-flote, tracking served `GET /fleet/positions` and `GET /drivers/{driverId}/driving-time` as Spring maps them — a prefix on the class, the rest on the method — and the harness passed them (REQ-418); `workspace check` still warned `contract_operation_not_found` for both, and for the contracts repository, which serves none of its own operations (MS9-1). It now counts a route in pieces and skips a member whose role is `contracts`; a missing segment is still reported.

## [1.0.0-rc.10] — 2026-10-30

After the eighth microservices run of truck-flote: a part cites the contracts' operation exactly as the story lists it, or approval refuses it; the code serves or calls what it cites, or the harness does not pass it; a rule citing a law names its source; an agent that wrote nothing once is retried.

### Fixed

- **A part cites the operation as the story lists it (REQ-415).** In the eighth microservices run of truck-flote, web cited `api=contracts:contracts/tracking.yaml#…` for the contract `tracking-api.yaml`, tracking cited no operation, and both were approved and built with a warning each (MS8-2). The story's context now lists, under each requirement of the contracts, the `depends=… api=…` line to copy with the operation's method and path; `change validate` fails with `layer_api_unresolved` for a citation of the contracts repository that resolves to none of its operations, listing those that exist, and `layer_no_operation_cited` is an error once the contracts' requirement cites an operation (REQ-406). `change approve` refuses both.
- **A rule citing a law names its source (REQ-416).** The driving-time rule cited the EU regulation and named no source, and `change approve` refused it with a generic fix (MS8-1). The specs rules now ask for a `Source:` line, with an example, and `approve_blocked` gives each blocker's own fix, prefixed with its requirement: `REQ-004: Add a "Source:" line…`.
- **An empty attempt after a written one is retried once (REQ-417).** Tracking's REQ-004 wrote nothing after REQ-002 and REQ-003 had passed in the same run, and was not retried (MS8-3). An agent that wrote earlier in the run can write, so an empty attempt is now retried once, told it wrote nothing; an agent that never wrote still stops at once (REQ-264).
- **The code serves or calls the operation it cites (REQ-418).** In runs 7 and 8 tracking passed every test serving no route of the contract and web called none, and `contract_operation_not_found` stayed a warning (MS7-1). A harness attempt whose requirement cites another repository's operation now fails, after a green gate, while no source file has its path — whole, or in pieces as a class's prefix and a method's rest — and the next attempt is told the method and path.

## [1.0.0-rc.9] — 2026-10-30

After the seventh microservices run of truck-flote: a part cites the contract's operation, its agent reads it and its code is checked against it, and the workspace's live view opens each repository's own; Node.js 24 for the image and the single jobs.

### Changed

- **Node.js 24 for the image and the single jobs.** The October 21, 2026 Node.js security release fixed ten CVEs, among them a remote code execution in the bundled Brotli decoder. The CLI image is now built on `node:24-alpine`, and lint, packaging, publishing, the site, E2E and the security jobs run on Node 24; the test matrix keeps Node 22 and 24, the floor `package.json` still declares (`>=22`). On Node 22, use 22.23.4 or later. Also in 0.27.10.
- **typescript-eslint 8.72.** The lint toolchain moves from 8.71.2 to 8.72.1, in the lockfile only.

### Added

- **Each repository's live view, from the workspace (REQ-410..412).** The workspace's live view showed each repository's requirement in flight, its step and its cost, but to see a repository's queue, console, attempts and gate the viewer had to start that repository's own studio (truck-flote, MS7-2). In a workspace's studio each repository's name now opens `/live/repo/<name>/`: the same live view the repository's studio serves at `/live`, read from its folder and kept current by its own stream, naming its role and leading back to the workspace. It is read-only; a repository the workspace does not have, or whose folder is missing, is a 404 saying so.

### Fixed

- **An operation of another repository's contract (REQ-405).** In the seventh microservices run of truck-flote the contracts were built first and complete, and tracking served `/api/fleet/positions` while the contract said `/fleet/status`, and web called an API of its own (MS7-1): the parts cited `depends=contracts:REQ-NNN`, never an operation, and a service citing the contracts' file failed its own `validate`, the file being in another repository. `api=contracts:contracts/fleet.openapi.yaml#getFleetStatus` now names an operation of the workspace repository `contracts`: a member's `validate` leaves it to `workspace check`, which resolves it there — `workspace_api_unresolved`, an error once the requirement is delivered.
- **A part that waits for the contracts cites their operation (REQ-406).** `change validate` warns `layer_no_operation_cited` for a requirement whose `depends=` names a contracts requirement and whose trace has no `api=`, naming that requirement's operations; the story's context and the design's rules ask for the qualified `api=` and say the provider serves and the consumer calls exactly that method and path.
- **The prompt quotes the operation (REQ-407).** The harness prompt of a requirement citing `api=` names each operation, its method and path, and quotes it as the contract writes it; `workspace harness run` tells each harness where the workspace is (`SPECGATE_WORKSPACE`), so an operation of the contracts repository is found from a member.
- **The operation is in the code (REQ-408).** `workspace check` and `contract check` warn `contract_operation_not_found` for a delivered requirement citing an HTTP operation whose path no source file of its repository serves or calls — tests, `contracts/`, `docs/` and `features/` aside, a parameter written `{id}`, `:id`, `[id]`, `<id>` or `${…}`, any prefix such as `/api`. A warning: a route mounted in two pieces is not seen.

## [1.0.0-rc.8] — 2026-10-30

The documentation site carries both versions, with a picker at the top left and a page of what 1.0 adds; the pipelines are fewer and clearer — one CI, one release, one scheduled workflow — and npm audit and the licence check pass again.

### Added

- **The site carries both versions (REQ-400, REQ-401).** The documentation site showed only the stable line, so a reader had no way to see that a 1.0 candidate existed or what it adds. Built with `--channel stable|next --versions stable=…,next=…`, every page and the landing page have a version picker at the top left: the stable entry opens the stable docs, the candidate's opens what 1.0 adds. The candidate's pages, published under `next/`, say they document a candidate, lead back to the stable docs and edit `next/1.0`. Built without `--versions`, the badge is as it was.
- **What is new in 1.0 (REQ-402).** [docs/whats-new-1.0.md](docs/whats-new-1.0.md) explains each feature of 1.0 with its commands, and names every candidate; a test fails when a candidate in this changelog is missing from it.

### Changed

- **One release workflow.** `release.yml` replaces `publish-npm.yml`, `publish-docker.yml` and `publish-github-packages.yml`: a `v*` tag runs the whole of `ci.yml` on the tagged commit, then publishes to npm with provenance, then pushes the image, which now waits for npm instead of publishing on its own. The version and the dist-tag are decided once; a prerelease is still published under `next` and its image tagged with the version only (REQ-281). New versions are no longer published to GitHub Packages; the versions there stay installable.
- **CI calls the E2E journeys, and runs the OS-independent checks once.** `e2e.yml` is now only called (by `ci.yml`, and so by the release) or run by hand. The agent-contract check, the self-validation, the registry build and the snapshot tests run once on Ubuntu instead of on all six matrix legs, and the core unit suite no longer runs a second time after the coverage run that already includes it.
- **The weekly checks are one workflow.** `scheduled.yml` replaces `docs-nightly.yml`, `mutation.yml` and `openspec-compat.yml`, runs only in this repository, not in forks, and checks the terminal recordings on the Node major they were made with: on Node 22 against recordings made on Node 24, every recording read as out of date, which is why the nightly check failed every night.
- **The workflows follow one set of rules.** Read-only permissions unless a job needs more, one concurrency group per workflow and ref, a timeout on every job, third-party actions pinned to a commit (Dependabot bumps them). Security also runs on `next/**`, and its SBOM job no longer fails on `argparse` 3, whose PSF-2.0 licence is now allowed; overrides for `qs`, `fast-uri` and `zod` clear `npm audit`. On a pull request that touches the docs, `pages.yml` builds the site without deploying it.

## [1.0.0-rc.7] — 2026-10-30

After the sixth microservices run of truck-flote: a part that uses the contracts is written after them, and a requirement still being drafted that waits for another repository is the order the story is built in, not a failure of the workspace check.

### Fixed

- **A part is written after the contracts it uses (REQ-395).** The parts of a story were written at the same time, and tracking, finding nothing in contracts, designed an API of its own that web then used directly (truck-flote, MS6-1). `change author` now refuses the specs, design or tasks of a part that shares a criterion with the contracts repository while the contracts' part specifies nothing (`author_contracts_first`); `--force` writes it anyway.
- **A waiting requirement of an open change is the build order (REQ-396).** Before the build, `workspace check` failed with `workspace_dependency_pending` for every requirement waiting for another repository, though the story harness builds them in that order (MS6-2). For a requirement still in an open change it is now a warning; a delivered requirement whose dependency is not still fails.

## [1.0.0-rc.6] — 2026-10-30

After the fifth microservices run of truck-flote: the architect who decides that a requirement waits for another repository writes it into the requirement, so the story harness builds the parts in order, and a quoted placeholder operation is no longer taken for a citation.

### Fixed

- **The design carries its dependencies into the traces (REQ-390).** The specs of a layered change are written before its design, so an architect who decided that a requirement waits for `contracts:REQ-002` wrote it only in design.md, and the story harness, which orders the parts from the traces, built them all at once (truck-flote, MS5-1). The rules of `change instructions design`, and so the prompt of `change author design`, now say that a `depends=` or `api=` the design decides goes into the requirement's `specgate:trace` under `specs/` too, and the story context of a sub-change's design says the same.
- **A placeholder operation is no citation (REQ-391).** A design quoting `api=contracts/fleet.openapi.yaml#<operationId>` as guidance was reported as `layer_design_dependency_untraced`; an `api=` whose operation is a placeholder is now guidance (MS5-2).

## [1.0.0-rc.5] — 2026-10-30

After the fourth microservices run of truck-flote: a contract cited by a requirement not yet built is a warning until it is delivered, so the contracts repository builds its requirements one by one, and a service or web requirement of a story that cites nothing of the contracts repository is pointed out.

### Fixed

- **A contract is written one requirement at a time** (REQ-385, REQ-335): `validate` failed `api_contract_missing` for a requirement still Draft that cites a contract file it will write, so the contracts repository's first requirement was refused for its later ones (truck-flote, MS4-2). A citation that does not resolve is now an error only for a delivered requirement or the one being delivered, and a warning otherwise.
- **A part that shares a criterion with the contracts cites them** (REQ-386): in a story with a contracts repository, `change validate` warns `layer_no_contract_cited` for a requirement of another repository that cites none of its requirements or operations (MS4-1).

## [1.0.0-rc.4] — 2026-10-30

After the third microservices run of truck-flote: an agent that ticks its own task is no longer refused for touching the specification, the dependencies and operations a design names are checked against the traces, and the contracts repository's agent writes the contract its requirements describe.

### Fixed

- **What a design says a requirement waits for reaches its trace** (REQ-380, REQ-381): in the third microservices run the panel's design named `depends=contracts:REQ-002`, `depends=tracking:REQ-002` and the operations it uses, its traces carried none, and `change validate` said ✔. Each `depends=` or `api=` design.md names and no `specgate:trace` carries is now a `layer_design_dependency_untraced` warning, naming the requirement on that line.
- **The contracts repository writes its contracts** (REQ-382): its agent described them in requirements and wrote no file, so nothing could cite an operation. The story context now asks the contracts member for the OpenAPI or AsyncAPI file under `contracts/` and `api=contracts/<file>#<operationId>` on each requirement, and the other members to cite it with `depends=` and `api=`.
- **Ticking a task is not an edit of the contract** (REQ-375): an agent that marked the task it had just delivered was refused as `agent_touched_protected_path`, every attempt, though the harness writes the same tick itself (truck-flote microservices run 3). A change to a change's `tasks.md` that only changes the box of its tasks is now accepted; any other edit of it is still refused, and the prompt says the harness ticks the tasks.
- **A quoted story title is read whole** (REQ-376): `workspace draft` listed `"Optimización de rutas` — the front matter was split at the comma inside the quotes.

## [1.0.0-rc.3] — 2026-10-30

After the second microservices run of truck-flote: a tick in tasks.md no longer withdraws an approval, so a change is built past its first requirement; the workspace's agent proposes the stories, a story says which criteria each repository answers and keeps its questions, the agents that write a sub-change see the whole story, and the story is built only as far as its dependencies are delivered.

### Fixed

- **A delivered requirement no longer un-approves its change** (REQ-370, REQ-371): delivering a requirement ticks its task in `tasks.md` (REQ-353), and the tick changed the hash the tasks' approval was bound to, so the harness refused the change's second requirement as "not approved: tasks". A layer is now hashed with every task box read as open: a tick, by the harness or a person, keeps the approval, and any other edit still asks for it again. Approvals recorded by 1.0.0-rc.1 and rc.2 keep counting.
- **A prompt file Windows still holds never fails the command** (REQ-372): four `change author` runs side by side ended in `EBUSY … unlink` after their agents had written their layers. Removing a prompt file now retries briefly and then leaves it to the system — in `change author`, the drafting agents and the harness.
- **An agent proposes the brief's stories** (REQ-360): `workspace draft --agent` with no story named ran no agent and said nothing; the agent now fills the front matter's `stories:`, writing only `docs/brief.md`, and the client's text is put back if it moved. With stories named, `--agent` without a story id is refused.
- **Each criterion names its repositories** (REQ-361, REQ-362): a story's `## Repositories` lists the criteria each answers (`- fleet: AC-1, AC-2`); each Discover says which are its own and which the others', and `workspace check` warns about a criterion no repository answers or two claim.
- **A story's questions wait for their answers** (REQ-363): they go in `docs/stories/<id>/questions.md`; `workspace propose` refuses while one is open, unless `--allow-open-questions`.
- **A drafted story keeps none of its form's hints** (REQ-364).
- **The Discover stays business** (REQ-365, REQ-344): the guidance on `depends=` and `api=` that tripped `layer_discover_technical` in every repository moves to the sub-change's `design.md`.
- **`change author` hears of the story** (REQ-366): `story.json` in each sub-change names its workspace, and the prompt for any layer carries the story's other parts and their requirements.
- **A requirement waits for what it depends on** (REQ-367): `workspace harness run --story` starts only the requirements whose dependencies are delivered, names the others waiting, and exits 1.

## [1.0.0-rc.2] — 2026-10-30

After the first microservices run of truck-flote (five repositories, one story across three of them, nine requirements delivered in parallel): the workspace takes the client's brief and drafts its stories, a story's intent and criteria reach every repository, the story is built in the order of its dependencies, and `init --yes` adopts the folder it is run in.

### Breaking

- **`specgate init --yes` adopts a folder that already has code** (REQ-249, modified): it scaffolded a separate project inside it (`my-spec-driven-app/`), so a scripted `init` in a repository made a second one. `--yes` now only skips the questions; `--new`, `--out`, `--config`, `--multi-stack` and `--forja` still scaffold.

### Fixed

- **`change validate` reports what `change approve` refuses** (REQ-350): a layered change validated, then approval refused it for requirements with no kind. Validation now fails with `change_not_approvable` for each finding approval would block on.
- **The agent writing a change's requirements is told what they need** (REQ-351): `kind=`, `actor=`, and a feature file of its own.
- **Two requirements naming one feature file are reported** (REQ-352): `change validate` and `change archive` refuse with `change_feature_shared`; archiving would have kept only one's scenarios.
- **A delivered requirement ticks its tasks** (REQ-353): `done`, which the harness runs, ticks the tasks of the open change that name the requirement.
- **`change --help` describes the three layers** (REQ-354), and docs/migrating-to-1.0.md says how to install a candidate just published (`--prefer-online`) and how to move a forja project to it.
- **The workspace takes the client's brief** (REQ-339..341): `specgate workspace draft` puts a root `brief.md` below a front matter that names the brief's stories and their repositories, `workspace draft <story> --agent "<cmd>"` drafts a story's intent and criteria from the brief, confined to the story, and `specgate status` in a workspace repository shows the workspace and the next step instead of failing on a missing matrix.
- **Every repository receives the story** (REQ-342..344): `workspace propose` takes a drafted story, copies its intent and criteria into each sub-change's `discover.md` and names the story's other repositories and how to write `depends=` and `api=`; `workspace check` warns `workspace_story_diverged` when a repository's criteria are not the story's; each harness is told the story's other parts.
- **A story is built in dependency order** (REQ-345): `workspace harness run --story` starts a repository whose part waits on another's undelivered requirement after that repository has finished; the dry run shows the levels.
- **The live view and the story's cost** (REQ-346, REQ-347): every JSON document of the studio says `charset=utf-8`, and a story's cost counts its archived parts.
- **Short repository names, and the logs ignored** (REQ-348, REQ-349): `workspace init` names `truck-flote-fleet` as `fleet`, prints name, path and role in their own columns, and ignores `.specgate/workspace-runs/`.

## [1.0.0-rc.1] — 2026-10-30

The first candidate of the 1.0 line, for teams of several repositories and roles: a change in three layers with their owners, a workspace of repositories with stories across them and its own live view, approvals per layer and harness packages per role, the backlog following the phases, the two gaps measured, principles, drift and API contracts checked, and `specgate migrate 1.0` to move a 0.27 project. Published under the npm dist-tag `next`; `latest` stays 0.27. See [Migrating to 1.0](docs/migrating-to-1.0.md).

### Breaking

- **`depends=<repo>:REQ-NNN` is a dependency on another repository** (REQ-294): inside a repository it is no longer an `unknown_dependency`; the workspace judges it.
- **A change has three layers, each with its owner** (REQ-282..REQ-289, ADR-0044): `change new`, `propose`, `propose --from-brief` and `--from-ticket` write `discover.md` (product: context, use case, acceptance criteria `- AC-1: …`), `design.md` (architect) and `tasks.md` (developer) under the new `layered` schema, and no longer write `proposal.md`. `change new --schema spec-driven` keeps the 0.27 layout. A change written with 0.27 stays valid: its `proposal.md` is read as its Discover, and a missing `design.md` is a warning naming `specgate migrate 1.0`.
- **`depends=<repo>:REQ-NNN` is a dependency on another repository** (REQ-294): inside a repository it is no longer an `unknown_dependency`; the workspace judges it.
- **A 1.0 change is built once it is approved** (REQ-315, ADR-0045): `harness run` skips a requirement of an open change of the `layered` schema until every written layer has its approvals, with `harness_not_approved`. `approvals: { required: never }` in `harness.config.yaml` keeps the 0.27 behaviour, `always` asks it of 0.27 changes too.
- **A change has three layers, each with its owner** (REQ-282..REQ-289, ADR-0044): `change new`, `propose`, `propose --from-brief` and `--from-ticket` write `discover.md` (product: context, use case, acceptance criteria `- AC-1: …`), `design.md` (architect) and `tasks.md` (developer) under the new `layered` schema, and no longer write `proposal.md`. `change new --schema spec-driven` keeps the 0.27 layout. A change written with 0.27 stays valid: its `proposal.md` is read as its Discover, and a missing `design.md` is a warning naming `specgate migrate 1.0`.

### Added

- **`specgate migrate 1.0`** (REQ-325..REQ-329): on a committed 0.27 project, moves each open change into the three layers — `proposal.md` to `discover.md` word for word, a `design.md` drafted from it, `tasks.md` kept, `schema: layered` — never touching the archive, and writes `docs/specs/migration-1.0.md` with what it did and what is left to a person. `--dry-run` changes nothing and prints the same report; a second run does nothing; a dirty tree is refused. `specgate status` names the command while an open change is still written for 0.27. Every breaking change, and how to stay on 0.27: [Migrating to 1.0](docs/migrating-to-1.0.md).
- **The workspace, live** (REQ-320..REQ-324): `specgate studio` in a workspace repository serves its `/live` — a panel per repository with the requirement in flight, its gate step and the agent's last step; each story with its parts open, building, archived or missing, and the parts waiting on another repository's undelivered requirement named; the cost per repository and per story. `specgate workspace harness run --story <id>` starts every repository's harness for its part at once, and none when one repository's base already fails the gate. `workspace live --json` prints the model.
- **The organization's principles** (REQ-330..REQ-332): `docs/specs/principles.md` with `principles_version` and `source` (a principles file, or `pack:<pack_id>` when a domain pack delivers it). `specgate check` names the version and warns `principles_behind` when the source has a newer one; a principle with `run=` or `forbid=` … `in=` is checked by the gate (`principle_failed`; `level=warn` for advice).
- **Behaviour changed without a specification** (REQ-333, REQ-334): `check` warns `spec_drift` for each commit since the base that changes production code and names no requirement in its message or in a test it changes; `specgate drift` reports it for CI, and `drift: gate` in harness.config.yaml fails both.
- **A requirement points at an API operation** (REQ-335, REQ-336): `api=` in its trace comment, a JSON pointer or an operationId of an OpenAPI or AsyncAPI contract; `validate` fails when it does not resolve, and `specgate contract check` lists the operations no requirement cites.
- **`specgate adopt --scope <path>`** (REQ-337, REQ-338): specify one area of a large repository; adoption warns `adopt_too_big` when it finds more areas than the eight it proposes.
- **The two gaps** (REQ-300..REQ-304): `harness report` says, for each requirement that needed rework, whether the spec was clear and the code diverged (spec → implementation) or the spec missed part of the use case (intent → spec). It suggests one from what it recorded — a rejection the agent fixed, naming the check that caught it; an answered question, a review note or a modified delta — and a person sets it with `--classify REQ-NNN --gap spec-impl|intent-spec --reason "..."`. The report shows both shares overall and per module and what to strengthen; the studio's report shows both shares. The run ledger now records the gate stage that rejected each attempt.
- **The board follows the change** (REQ-305): `alm sync` moves each change's ticket — its `ticket:` or `origin: alm:<key>` — to the state of its phase: `proposed`, `building` once a requirement has a `harness/REQ-NNN` branch or is Implemented, `archived`. Each provider has a default (Jira status category, Azure Boards state, a GitHub label or a closed issue, a Linear state type) and `phases:` in `alm.config.yaml` names a board's own. A move already made is not made again (`.specops/alm-phases.json`), and `--dry-run` prints each move. `mirror: false` keeps `alm sync` from creating an issue per requirement where the tickets are the source.
- **What the ticket gains comes back as notes** (REQ-306): `alm pull` brings each open change's new comments, and a note when the ticket's description changed, into its `review.md` — never into the proposal or the delta.
- **One sub-issue per repository** (REQ-307): a change that lists `repositories:` gets a sub-issue of its ticket for each, created once.
- **Linear** (REQ-308), a fourth built-in provider through its GraphQL API: `team_key` and `token_env`.
- **`alm phase` and `alm move`** (REQ-309): where a change stands, without the network, and its ticket moved there now; both are MCP tools (`specgate_alm_phase`, `specgate_alm_move`). New provider capabilities (`phase`, `subIssues`, `comments`, `readText`) are optional, so a community provider written for 0.27 still loads.
- **A workspace of repositories** (REQ-290..298, ADR-0043): `specgate.workspace.yaml` names the repositories of one product, and `specgate workspace init|status|check|propose` say where the product stands, run every repository's gate at once, resolve ids qualified with their repository (`tracking:REQ-012`), hold a requirement back until the one it depends on in another repository is delivered, and split a business story into a change in each repository it touches — done when every one is archived. See [docs/workspace.md](docs/workspace.md).
- **Roles and an approval per layer** (REQ-310..REQ-315, REQ-319, ADR-0045): `roles:` in `harness.config.yaml` names who holds each role; `change approve <id> --layer discover|design|tasks` records an approval by the layer's owner — product, architect, developer — with `approvals.quorum` for how many people a layer needs. Each approval goes in the change's `approvals.json` with a hash of the layer, kept in the archive; editing an approved layer asks for its approval again. The studio's Review shows each layer's approvals and approves the layer the viewer owns.
- **Role packages** (REQ-316..REQ-318, ADR-0045): `harness/<role>.md`, with `applies-to` by kind, capability or tag, reaches the prompt of the requirements it concerns under "Role constraints"; the prompt event, the run record, the live view and `harness report` name each package as `role@version`, and the review check gives one line of advice per package.
- **The layer rules** (REQ-284..REQ-287): `change validate` warns when the Discover names a technology, when the design does not answer an acceptance criterion, when a task names no requirement, and when the Discover differs from the version it was agreed at. `change validate --strict` fails on them.
- **The layers are named where people look** (REQ-288, REQ-289): `change status` lists discover, specs, design and tasks with their owner ("Write discover.md (product)"), the drafting guides say which layer the agent writes, and the studio's review lists each layer with its owner and whether it is written.

### Fixed

- **A release candidate is never installed by default** (REQ-281): every publish workflow treated a pushed `v*` tag as `latest`, so a `v1.0.0-rc.1` would have become the default `npm install` and the `latest` image. A version with a prerelease part is now published under the dist-tag `next`, and its image is tagged with its version only.

## [0.27.9] — 2026-10-29

After the seventh truck-flote run: the harness checks Docker before it starts, the report names scenarios as the spec does, a date is one value, and the kept agent is seen live.

### Fixed

- **D6 reads a date or a time as one value** (REQ-277): "at 2026-10-29 10:00:00" was read as the numbers "29", "00" and so on, and the agent had to list each one in `assumptions.md` before the draft could be reviewed. An ISO date, a time and a date-time are now one value each.
- **The agent `config set agent` keeps for Claude Code is seen live** (REQ-278): the command `status` suggests, `claude -p < {prompt_file}`, is now kept with `--output-format stream-json --verbose` and piped into `specgate harness events --from claude`, so the studio's live view shows the agent and not only the gate. A command that already pipes or sets an output format is kept as it is.
- **A stopped Docker is said before any agent runs** (REQ-279): with Docker Desktop stopped, `harness run` passed the specification and the architecture, then spent its three attempts on tests that failed in fifteen seconds with "Could not find a valid Docker environment", each handed to the agent as a failing test. `harness run` and the studio's Build now check Docker first when a quality check runs in it or the tests use Testcontainers, and refuse with the fix; a test command that cannot reach Docker stops the requirement and is told to the person, not the agent.
- **The studio's report titles each scenario from the specification** (REQ-280): a delivered requirement of a draft showed `SCN-002 — <what happens>`, the template line of the draft's `DRAFTING.md`. Titles now come from the open changes' deltas, the capability specs and `spec.md` only.

## [0.27.8] — 2026-10-28

0.27.7 as it was meant to ship. Its publish stopped on four new tests whose repositories had no git identity on the CI runners; the Docker image 0.27.7 was published, the npm package was not.

### Fixed

- The tests of REQ-264, REQ-267, REQ-269 and REQ-271 give their repositories a git identity, as the other harness tests do.
- The REQ-266 test compares real paths as Windows names them (`RUNNER~1` and `runneradmin` are one folder), and the coverage run in CI has a larger heap: on macOS it ran out once every test had passed.

## [0.27.7] — 2026-10-28

After the sixth truck-flote run: the harness agent can write, a Docker check works in a worktree, every gate step is seen while it runs, and a reviewed draft no longer turns the branch red.

### Fixed

- **The client's brief at the root goes below the front matter** (REQ-259): with `brief.md` pushed first and forja's template in `docs/brief.md`, `draft --agent` wrote the front matter over the "Paste the client's brief here" placeholder and the person pasted the text by hand. `draft` now puts the root file's text there first, keeps the root file, and says so; a body the person wrote is left alone.
- **`BRIEF-SETUP.md` is removed once the front matter is complete** (REQ-260): it stayed untracked, and the harness refuses a tree that is not clean.
- **D6 reads a value made of listed parts** (REQ-261): "1234-BCD › Ejes" and "Lucía Martín — E000001234567890" were unlisted although every part was; a value joined with `›`, `—` or `·` is listed when each part is.
- **An answer in `questions.md` no longer leaves its requirement blocked unnoticed** (REQ-262, REQ-263): the draft said Ready to review and `status` kept four answered requirements "Waiting for an answer". The checklist now reports each answered question whose requirement is still `Needs Clarification`, with the fix and `--agent`, and `status` lists it under "Answered — update the spec".
- **The `sbom` check writes the bill of materials of a Quarkus application** (REQ-276): its pom skips deploy, and CycloneDX then wrote nothing ("Skipping CycloneDX goal, because module skips deploy"), so the dependency scan had nothing to read. It now runs with `-Dcyclonedx.skipNotDeployed=false`.
- **Every gate step is seen while it runs** (REQ-273..REQ-275): `harness run` printed `attempt 1/3` and nothing more for 19 minutes, and `/live` stayed empty, while a semgrep check hung. The setup command, `validate --strict`, the end-to-end test, the architecture check, the test command and each quality check are now a `gate-start` event and a `gate` event with its `ms`, written as each happens — the quality checks used to be reported only once every check of the stage had run — and a `started …` and `passed … in 3m 05s` line of the run, without `--verbose` and whatever the agent command is. `/live` names the step that is running, with its image and how long it has run, and the studio's Build moves to Revisa la calidad when a quality check starts.
- **The harness gives Claude Code permission to write** (REQ-264): `claude -p < {prompt_file}`, the command the docs gave, wrote nothing in print mode and spent three attempts on "the agent produced no files". The harness now adds `--permission-mode acceptEdits` right after `claude`, as the drafting commands do, and says so; an attempt that writes nothing ends the requirement instead of running the same command again, pointing at `docs/agent-setup.md`.
- **A `./` inside quotes stays as written on Windows** (REQ-265): an agent's allowance `'Bash(./mvnw:*)'` reached Claude Code as `'Bash(.\mvnw:*)'`.
- **Docker checks work in the harness's worktrees** (REQ-266): a worktree's `.git` names a host folder the container does not have, so semgrep failed to list files and hung until its 15-minute timeout. The repository's git folder is now mounted read-only, with `GIT_DIR` and `GIT_WORK_TREE` pointing at the worktree.
- **A check that could not run is reported to you, not to the agent** (REQ-267): a gate check that is to write SARIF and wrote none — it timed out or failed first — stops the requirement with its output, instead of telling the agent to "fix what the check found" for two more attempts.
- **The reviewer and the adversary read a draft's requirement** (REQ-268): their prompts said `spec.md` had no section for a requirement of a reviewed, unarchived draft; they are now built from the project as the harness judges it, like the implementer's.
- **`harness report` counts each requirement once** (REQ-269): a failed run and a passing one of the same requirement read "1 of 2 passed". The latest outcome counts, every run's time stays in the cost, and a run stopped by hand is in the ledger, its requirement reported as stopped.
- **The studio's report judges the project as `check` does** (REQ-270): after `--chain` delivered a draft's requirement, the report said "No pasa" for a feature the written matrix has no row for until the draft is archived.
- **The agent is kept once** (REQ-271): `specgate config set agent "<command>"` writes it to `harness.config.yaml`, with the permission above; `status` names the step while it is missing, and a `harness run --agent …` ends with the command that keeps it.

## [0.27.6] — 2026-10-28

The dependency scan counts again, after the fifth truck-flote run: a vulnerable Maven dependency fails the gate, and a quality run leaves the tree clean.

### Fixed

- **A vulnerable dependency of a Maven project fails the gate again** (REQ-241, REQ-258): since 0.27.3 the findings in files git ignores were left out of every check, and osv-scanner points each finding at the bill of materials Maven writes in `target/`, so the dependency scan reported 18 known vulnerabilities and the gate counted none. Ignored files are now left out only for a check judged on the change (`scope: diff`).
- **A quality run leaves no untracked file** (REQ-258): `quality init` adds `.specgate/quality/`, where each check writes its reports, to `.gitignore`; the baseline stays outside it, to be committed.

## [0.27.5] — 2026-10-28

Specgate on Windows, after the fourth truck-flote run and its first CI on GitHub: commands written as `./name` run in cmd.exe, Docker counts only with Linux containers, and `check` leaves the working tree clean.

### Fixed

- **Commands that start with `./` run on Windows** (REQ-255): `./mvnw -B test` — the test command Specgate proposes for Maven — and every test, architecture, setup, agent or check command written for a POSIX shell failed in cmd.exe with "'.' is not recognized as an internal or external command". On Windows the program is now run as `.\name`, which also finds `mvnw.cmd` beside `mvnw`.
- **`check` leaves the working tree as it was** (REQ-256): the pet's state and the `.gitignore` written beside it showed `.specgate/` as untracked after every check, and the harness wants a clean tree. It now lives in the git folder.
- **The incomplete front matter is explained in a sentence** (REQ-257).

- **Docker counts only when it runs Linux containers** (REQ-254): on Docker Desktop in Windows containers mode — and on GitHub's Windows runners — Docker answered, every check image failed to pull ("no matching manifest for windows"), and each check was reported as a skipped pull. The checks are now skipped up front, saying to switch Docker Desktop to Linux containers.

## [0.27.4] — 2026-10-28

The way from a client's brief to its front matter, after the third truck-flote run: the brief at the root is noticed, the agent names actors in the brief's own words, and an incomplete front matter is called that.

### Fixed

Found in the third truck-flote run, with 0.27.3 and forja 1.0.3 only:

- **A brief at the root is pointed at** (REQ-251): the client's `brief.md`, pushed before forja wrote its template to `docs/brief.md`, went unnoticed; `status` and `draft` now say its text goes below the front matter of `docs/brief.md`.
- **The agent names actors as the brief does** (REQ-253): `BRIEF-SETUP.md` asks for each actor in the brief's own words and language — an agent wrote `Dispatcher` over a Spanish brief and B9 flagged all five actors — for three to eight modules, and for the surfaces `forja.config.json` lists.
- **An incomplete front matter is called incomplete** (REQ-252): `draft` said "Your brief has no front matter yet" over forja's, which only lacked its modules.

## [0.27.3] — 2026-10-28

What the second truck-flote run found, using only 0.27.2 and forja 1.0.2 one documented command at a time: Maven coverage 30 s faster on Spring Boot with Testcontainers, D6 that reads assumptions as people write them, an undo that never loses a person's edit, and a brief path that leads from `init --forja` to `draft`.

### Fixed

Found running truck-flote again with 0.27.2 only, one documented command at a time:

- **Maven coverage no longer waits 30 s for a killed JVM** (REQ-250): JaCoCo instrumented every class, Testcontainers' too, and its dump at shutdown ran into Spring stopping the test container; Surefire killed the JVM after 30 s on every run of a Spring Boot API. The coverage check now instruments the project's own group only (`includes=<groupId>.*`, from the pom): 45 s instead of 79 s on truck-flote, the same report.
- **D6 reads a value however the assumption writes it** (REQ-247): a list that gives the unit once ("7100, 11500 and 8000 kg"), a number in words ("three axles" for "3 ejes"), the value inside a quoted label ("Dispositivo: TRK-0001"). Each was reported as unlisted though `assumptions.md` listed it.
- **The undo after an agent run keeps what it removes** (REQ-248): a file changed outside the draft while the agent ran — a person's edit too — is saved in `.git/specgate-undone/<run>/` before it is put back — outside the working tree, which is left exactly as it was — and the message says where.
- **A finding in a file git ignores is left out** (REQ-241): a development secret in `apps/web/.env.local` reached the baseline.
- **`status` points at a brief still to fill in** (REQ-243): right after `init --forja` it proposed `specgate new`, the adoption path; with `docs/brief.md` and no modules it now says to fill in the front matter and run `specgate draft`.
- **`draft` explains the front matter it needs** (REQ-246): what product, surfaces, actors and modules are for, a `Customer` actor left from the template, and `specgate draft --agent` to have them proposed.
- **The brief checks read Spanish** (REQ-244): "dice si cabe" (whether) is not a condition placed last; "lo más … posible", "cerca", "casi", "aceptable" and their English equivalents are vague words.
- **The brief's shape** (REQ-245): more than eight modules is a warning (B12), and so is an actor on `mobile` in a forja project generated without the mobile app (B13); elsewhere a mobile app may live in another repository, so nothing is compared.
- **`init --yes` where code exists says what it does** (REQ-249): it scaffolds a separate project in a sub-folder, as before, and now names `specgate init` without `--yes` to adopt the folder.
- **The forja hint names its releases** (REQ-236): forja is not on npm; the install hint pointed there.

## [0.27.2] — 2026-10-28

The quality checks on a real Spring Boot and Next.js monorepo generated by forja: Java checks for `apps/api`, dependencies read from Maven's own bill of materials, Testcontainers inside the coverage check, and forja found where it is installed.

### Fixed

- **Quality presets for each app of a monorepo** (REQ-235): `quality init` read only the root's build files, so forja's Spring Boot API in `apps/api` got no Java check at all. It now reads each app folder — one level down, or in `apps/`, `packages/` and `services/` — when the root has no build file of that stack, and runs its checks there (`cd apps/api && mvn …`) with their reports named from the root. One Semgrep scan carries every stack's rules, a renamed check writes its own SARIF, and `{changed_classes@<folder>}` and `{changed_src@<folder>}` keep one folder's files.
- **forja is found, or you are told how to get it** (REQ-236): `init --forja` and `add` use `SPECGATE_FORJA_CMD`, then a `forja` on the PATH, then npx; when npm does not have the package, `init --forja` stops with how to install it instead of npm's 404. forja gets Specgate's version in `SPECGATE_VERSION`, so the project it generates depends on the Specgate that generated it.
- **Maven dependencies are scanned from the build's own bill of materials** (REQ-237): an `sbom` check writes CycloneDX with Maven, in its image and cache, and `dependencies` runs osv-scanner (now 2.2.4) on it. osv-scanner could not resolve a Spring Boot 4 parent by itself (deps.dev did not have it, Maven Central answered 429), so it scanned 2 of 96 packages, or failed.
- **Tests that start containers run in the gate** (REQ-238): `docker: true` gives a check the host's Docker and what Testcontainers needs to reach it; the Maven and Gradle presets set it on coverage and mutation when the build declares Testcontainers. forja's Spring Boot tests failed with "Could not find a valid Docker environment" before.
- **The baseline runs what a check needs first** (REQ-240): `needs: <check>` names an earlier check whose output a check reads; `quality baseline` ran only the SARIF checks, so Maven's `dependencies` found no bill of materials and its debt was not recorded.
- **`quality run --json` says why a check failed** (REQ-239): each outcome carries the last 30 lines the check printed.

## [0.27.1] — 2026-10-28

0.27.0 reached ghcr.io only: its npm and GitHub Packages publish stopped on a quality check that failed on CI runners. This is that release, with the fix and the studio's new-project step working in an empty folder.

### Fixed

- **A quality check run as the person has a home it can write**: in Docker on Linux, a check runs with your uid, and Semgrep failed when that uid was not the image's own user (uid 1001 on a CI runner) because it could not create its cache in `/`. It now runs with `HOME=/tmp`.
- **The studio stays up in an empty folder** (REQ-213): any request it does not serve, such as the browser's own `/favicon.ico`, made it read the matrix and exit when there was none, so the new-project step died on its first load. It answers 404 until the project exists. The step also says it asks five questions, not four.

### Changed

- **The documentation shows the quality checks and the studio**: a band for each on the landing page, the studio under Start with a screenshot of every step, and the gate's section named after the tools it runs.

## [0.27.0] — 2026-10-28

Quality, not only tests: your team's checks in the gate — coverage and mutation of the lines a change adds, SpotBugs, PMD, Semgrep, secrets, dependencies, SonarQube and Conventional Commits — each in Docker, without an account, and only what a change adds fails.

### Added

- **Quality and security checks in the gate** (REQ-218, REQ-219, ADR-0040): `checks:` in `harness.config.yaml` names your team's tools — each with `when` (attempt, end, ci), whether it gates, and how it runs (Docker by default, local or auto). `check` runs them after the tests, `check --ci` adds the CI-only ones and fails a check that cannot run, and the harness runs them per attempt and before a requirement is kept.
- **Only what a change adds fails** (REQ-222, REQ-223): SARIF findings are compared with `.specgate/quality-baseline.json`; `specgate quality baseline --accept` records today's debt. Diff coverage (JaCoCo, LCOV, Cobertura) and mutation score (PIT, Stryker) are measured on the lines the change touched, against `diff_coverage` and `mutation_score`.
- **Presets for Maven, Gradle and Node** (REQ-225, REQ-230): `specgate quality init [--level basic|strict]` writes the checks for the stack it detects — JaCoCo, PIT, SpotBugs, PMD, Semgrep, gitleaks, osv-scanner, Vitest/Stryker — all in pinned Docker images, with dependency caches in named volumes. `quality list`, `quality doctor [--pull]` and `quality run` show and run them.
- **Conventional Commits** (REQ-234): `builtin:commits` checks each commit of the change against Conventional Commits 1.0.0, with `commit_types` to set the types.
- **SonarQube without an account** (REQ-226): `builtin:sonar` starts SonarQube Community in Docker on 127.0.0.1, analyses the change and judges its issues like any SARIF; the token stays in `.specgate/sonar.local`, ignored by git.
- **An agent that reviews** (REQ-227): `builtin:review` and `builtin:adversary` run a profile as reviewer of the diff; its verdict gates or advises.
- **Architecture as findings** (REQ-231): with `arch_sarif:`, only an architecture violation the change adds fails.
- **The quality of what was delivered** (REQ-220, REQ-221, REQ-228, REQ-229): each run record keeps its checks; `harness report` and the studio's report show diff coverage, mutation score and findings per requirement; the studio's Project page lists the checks and its new-project step asks for the level.

### Changed

- **Commit messages follow Conventional Commits** (REQ-234): a failed attempt is committed as `chore(REQ-NNN): attempt FAILED the gate` (resume still reads the old `wip` form), a green one as `feat(REQ-NNN): …`, and the agent's prompt asks for the same.

- **The studio commits the specification before a build** (REQ-233): the brief, approvals, answers and drafts the studio wrote are committed with the person's own git identity, so the harness finds the clean tree it needs. Any other uncommitted file stops the build, named, and is never committed.

## [0.26.0] — 2026-10-27

The studio becomes an app: from an empty folder to the report of what was built, step by step, without the commands. And a clean slate: everything a brief-to-app run left on the list, the test suite green on Windows.

### Added

- **The studio is an app you use without the commands** (REQ-204): `specgate studio` opens on a route of seven steps — Project, Brief, Drafts, Questions, Review, Build, Report — each done, current or locked as the project's files say, with one next action (REQ-212). A simple mode hides the commands and an advanced one shows each action's; Spanish and English. Every write is a POST with the page's token; the overview it replaced is at `/overview`.
- **A project from an empty folder** (REQ-213): four questions — name, web/API/mobile, stack, agent — and the studio runs `specgate init`, writes the harness configuration and the agent's profiles, a brief to fill and a first commit. A folder with files is left alone, with the command that adopts it.
- **The brief as a form** (REQ-214): product, who uses it, and per module its rules, examples and open questions, saved into `docs/brief.md` keeping every other line; markdown in advanced mode; the brief rules come back with each save. A client's text can be pasted for the agent to structure (REQ-215).
- **Drafting each module from the studio** (REQ-216): in the background, one at a time, with its progress and the checklist in plain words, and a way to stop it.
- **Review and approve a draft** (REQ-206, REQ-207): `specgate change approve <id>` records that a person approved it, refused while the checklist has errors or a question is open; `specgate change note <id> "<text>" --req REQ-x` asks for a change in your words. Review in the studio does both.
- **Build from the studio** (REQ-208, REQ-209): what is ready, an estimate, the harness started in the background, its steps in plain words, and a stop that takes effect after the requirement in progress. Answering a question releases the requirements it held (REQ-210).
- **The agent chosen per run** (REQ-211): `harness run --profile <name>` and `propose --from-brief --profile <name>` run that profile of `.harness/profiles.yaml`; the studio lists the profiles with their cost hint and whether they stream usage.
- **The report** (REQ-217): what was built of the total, each requirement with the scenario that proves it, what is missing and why, the decisions taken, cost and time; downloadable as one HTML page.
- **Answer a question from the live view** (REQ-201): under each question the agent asked, Needs attention has a form to answer it and then mark it reviewed. The write, `POST /live/answer`, goes through the same code as `specgate answer` and needs the token its own page carries, a JSON body and a loopback origin; any other method than GET or HEAD gets 405.
- **Every open question in the live view** (REQ-203): an Open questions section lists what `specgate questions` lists, each with the same form, so drafts' questions are answered from studio too; a question the agent asked shows as waiting for an answer, not as a failure.
- **A requirement used on a screen needs an end-to-end test** (REQ-199): with `e2e_dir` in `harness.config.yaml`, a requirement whose actor uses web, mobile, tablet or desktop passes the gate only once a file there names it, and its prompt says so.
- **A requirement an open change modifies is reworked** (REQ-198): the harness gives it `NEEDS_REWORK` instead of `NEEDS_STATUS_UPDATE`, and its prompt says the tests and code are for the old text.

### Changed

- **The harness template shows the streaming agent** (REQ-200): the Claude Code command that feeds studio's live view, and `e2e_dir`.
- **Opening a module says which drafts stop growing** (REQ-197).
- **Status names the module** of the next use case (REQ-193), and **DRAFTING.md gives the draft's real limit** with how to grow it (REQ-194).

### Fixed

- **The dry run names the agent only when one is set**, so `harness prompt` prints no `Agent none`.
- **The Cucumber gate on Windows** (REQ-196): the message stream went to a path Cucumber did not write, so a filter matching nothing passed. The four tests that failed only on Windows pass, tests remove their temp folders, and `docs:terminal` / `docs:journey` say they need a POSIX shell.
- **Ids reserved from a mention** (REQ-202): "GIVEN REQ-999 is defined nowhere" in a scenario made the next change start at REQ-1000; only headings, matrix rows and `req_range` count now.
- **No inline code split across changelog lines** (REQ-195), checked by a test.

## [0.25.0] — 2026-10-27

Questions you answer with a command, and a specification that evolves without copying by hand: what taking a brief to a delivered app asked for.

### Added

- **Everything waiting for an answer, in one list** (REQ-187):
  `specgate questions` lists the open questions of every open change and of
  `docs/specs/questions.md`, with what each blocks, and the requirements in
  Needs Clarification that no question names.
- **Answering writes the answer and what it decides** (REQ-188):
  `specgate answer Q6 "…"` fills the question's row, adds an assumption to
  review and names the requirements to revise. The draft checklist (D13)
  waits until `specgate answer Q6 --reviewed` says the spec reflects it; an
  answer that decides nothing, such as "TBD", is refused.
- **The agent can ask instead of guessing** (REQ-189):
  `specgate ask REQ-049 "…"` records the question where the requirement is
  defined and sets it Needs Clarification. Inside the harness the attempt
  ends as a question, no retry is spent, the harness commits the question,
  and the live view shows it under Needs attention with the command that
  answers it. The harness prompt tells the agent so.
- **Modifying a delivered requirement starts from its text** (REQ-190):
  `specgate change new <id> --modify REQ-017` copies the requirement into a
  MODIFIED delta, reopened as Draft.
- **What a change to a requirement touches** (REQ-191):
  `specgate change impact <REQ|change>` lists its spec file and line,
  features, tests, the files its commits changed and the requirements that
  name it.
- **A new requirement for a module the brief covers** (REQ-192):
  `specgate brief add <module> "…"` appends the line to the brief and adds a
  requirement quoting it to the module's open change, or creates
  `<module>-additions`, even when the module is archived.

### Fixed

- **The live matrix reads a quoted status whole**: `status="Needs Clarification"`
  was read as `Needs`.

## [0.24.0] — 2026-10-26

A live view you can work from, and a harness that survives a night: what a twenty-requirement chain in a Next.js app ran into.

### Added

- **A requirement opens into everything the project holds about it**
  (REQ-180): clicking a requirement in `/live` shows its statement, its
  scenarios with their steps, the spec file and line that define it, its
  assumptions, the tests that name it, its feature, every attempt with the
  stage it failed at, and the files the last attempt changed, each linked to
  the editor.
- **The agent's session in the live view** (REQ-182):
  `harness events --from claude` now records the model, the context of each message against the
  model's window, and the session's tokens, cost and turns; `harness run`
  keeps the run's queue and each attempt's prompt beside the events. The
  sidebar is the run's work queue (now, needs attention, up next with an
  estimate, finished recently), the summary adds tokens and cost, and an
  Agent tab shows the selected attempt's session and the prompt it was given.

### Changed

- **The live view groups by module and keeps its header in view** (REQ-181):
  the header and summary stay put while the page scrolls; the centre is a
  matrix by module, one segment per requirement, queued ones included; and a
  Traceability view shows the matrix as it stands, filtered as you type.

### Fixed

- **The harness no longer fills the disk** (REQ-184): the in-flight view
  copied each worktree whole, `.next/cache` included, until a chain stopped
  with ENOSPC. It now copies only what git keeps, and a requirement does not
  start with less than 2 GB free (`SPECGATE_HARNESS_MIN_FREE_GB`).
- **Re-running delivered requirements works in the order asked** (REQ-185):
  `--req` order is kept, and a branch whose own work is already merged is
  recreated without `--force`.
- **One harness run per working copy** (REQ-186): a lock beside the events
  refuses a second run; `check` warns while a run holds it; a post-merge
  failure says it ran in the working copy.
- **`check` fills the test command's placeholders** (REQ-183): a test command
  with `{req}` ran with the literal text. `check` runs it for the whole
  project, with the placeholders empty; `apply` and `done` fill `{req}` with
  the requirement they deliver.
- **The live view takes the last attempt that started**, not the highest
  attempt number, so a new run's attempt 1 is not hidden by an earlier run's
  attempt 3.

## [0.23.0] — 2026-10-25

The live view, read like a CI run: watch the harness work through a run requirement by requirement, step by step.

### Changed

- **The live view reads like a CI run** (REQ-179): `/live` listed every
  requirement the same way, by id alone. It now has a sidebar of the run's
  requirements by module, a summary of the run, its requirements as a graph of
  jobs, and the selected one's steps (Agent, each gate stage, the stages still
  to come) with the agent's stream as the log of the step in progress. Each
  requirement shows its title from the specification. Light and dark.

## [0.22.3] — 2026-10-25

What a first project from a brief tripped over, from statuses to the harness's first attempt: rehearsed on a Spanish brief with eight modules and a Next.js monorepo.

### Fixed

- **Approved owes a test, as the strict gate says** (REQ-173): `apply --status Approved` wrote Approved on a requirement no test named, and the
  next `validate --strict` failed TDD-1 for the whole project, so every
  `harness run` went red whatever requirement it worked on. `apply` and `done`
  now refuse it with the TDD-1 reason and the fix, as they already did for
  Implemented; `--no-check` writes it and warns. An unknown `--status`, such
  as `Aproved`, is refused instead of written.
- **A base the gate already fails is said before any agent runs** (REQ-175):
  the harness gate judges the whole project, so a red base failed every
  attempt for a reason outside its requirement, three paid attempts at a time.
  `harness run` now validates the base first and stops when a requirement
  outside the run is past Draft with no test (TDD-1, TDD-2), which no attempt
  may fix; no branch is created, and `--skip-baseline` runs anyway.
- **A question that blocks nothing says so** (REQ-176): D7 refused every open
  question without a requirement to block, so a question for later had to be
  dropped. `none` (or `—`, `ninguno`) in its Blocks column makes it a warning;
  an empty cell is still refused. `docs/from-a-brief.md` now shows how to
  answer a question, step by step.
- **An open draft can reserve more ids** (REQ-177): a draft's ten ids could
  not grow, and agents folded new behaviour into existing requirements to fit.
  `propose --from-brief <module> --reserve <n>` on an open draft now grows its
  ranges and rewrites DRAFTING.md, as long as its range is the last reserved.
- **Three papercuts on a first project** (REQ-178): B9 no longer warns about
  the one actor of a brief written in the first person; `harness init` keeps
  a `.harness/prompt-prefix.md` you edited instead of refusing, so it can be
  re-run to register the merge drivers; and `validate` without a directory
  names `specgate validate .` instead of printing the whole help.

## [0.22.2] — 2026-10-21

Parallel tickets that never overwrite each other, rehearsed end to end on a brownfield Maven project with Jira tickets and OpenCode.

### Fixed

- **A merge driver that is gone falls back to git's merge** (REQ-169): in a
  project without `node_modules`, the drivers run this machine's copy of
  specgate. With that copy gone, git stopped the merge with only your side in
  the file, no markers, and `git add` dropped the other side's text. The
  driver now says it is missing and merges by lines; `specgate doctor` warns.
  Re-run `specgate harness init` in clones registered before this release.
- **`id_taken_on_base` only for ids the branch introduced** (REQ-120): a
  requirement the base changed after the branch started was reported as an id
  taken, with the advice to renumber it.
- **A local `develop` nobody updated is not the base** (REQ-148): `pr.base`
  resolves to `origin/develop` unless the local branch already contains it,
  and a ticket's branch no longer tracks its base. Behind origin, every
  colleague's commit merged from `origin/develop` was reported as missing the
  ticket key.
- **`check` compares ids with `pr.base`** (REQ-120): ticket keys were
  measured from `develop` and ids from the remote's default, `main`, so an id
  taken on `develop` and not yet released went unseen.
- **`harness init` keeps a generated matrix on `merge=union`**: it appended
  the row driver after the union line, and git takes the last matching line,
  so the matrix could stop a merge again (ADR-0036).
- **A ticket's branch starts from `develop` with gitflow** (REQ-148): from
  `pr.base`, else the branch you are on, else the remote's default. A clone
  whose default is `main` cut the branch from `origin/main`, without the
  team's work on `develop`; `ticket_key_missing` measures from the same base.
- **Readable ids from German summaries** (REQ-161): `ß` → `ss`, `ä` → `ae`…;
  "Groß-/Kleinschreibung" made `gro-kleinschreibung`.

### Added

- **`change_base_moved`** (REQ-168): a change records, in `based_on` in its
  `change.yaml`, the text of each requirement it modifies or removes; `check`
  warns and `archive` refuses when that requirement changed since, and `check`
  warns before the branch has even brought the base in.
  `change validate <change> --rebased` records the new text once the delta is
  rewritten. When two tickets rewrote one requirement, the second used to
  archive over the first with a green gate and no conflict.
- **Capability specs merge requirement by requirement** (REQ-166):
  `harness init` registers a second git merge driver, `specgate-spec`, for
  `docs/specs/capabilities/*/spec.md`, and `doctor` checks it. Two tickets
  archiving into the same capability used to conflict on the whole file; only
  a requirement both rewrote differently conflicts now.
- **OpenCode in `agents init`** (REQ-162): `/specgate-*` commands in
  `.opencode/commands/`, detected from `.opencode/` or `opencode.json`.
- **Opening a ticket's change commits and pushes it** (REQ-165), so the ids it
  reserved are visible to every other clone at once; the branch used to be
  pushed empty, with the reservation left uncommitted on one disk.
- **`change_id_clash`** (REQ-164), and `propose --from-ticket` fetches
  `origin` before reserving ids (REQ-163): two developers who opened tickets a
  minute apart on two clones both reserved REQ-010.
- **`change_overlap`** (REQ-160): `check`, and the report on a change opened
  from a ticket, warn when a requirement your open change modifies or removes
  is also rewritten by another open change, on this branch or on any local or
  remote-tracking branch not merged yet. Two tickets rewriting REQ-012 on two
  branches used to surface as a git conflict at the second merge, or not at
  all.

## [0.22.1] — 2026-10-20

Documentation a newcomer can follow, and the CLI's words brought in line with it.

### Changed

- **The documentation, rewritten** after an audit of every page against the
  CLI and the first real end-to-end run on Jira Cloud and GitHub. Three
  sources of work (a change, a brief, a Jira ticket) into one lifecycle of
  four verbs; the recorded journeys run `propose`, `apply` and `archive`;
  archive comes before the pull request everywhere. New pages: _From a Jira
  ticket_ for a team lead setting it up, and _An existing codebase, with work
  in Jira_ (Maven profiles, a parent POM, Bitbucket and Jenkins).
- **The `/specgate:draft` agent command runs `propose --from-brief`**, and the
  MCP write guard names `specgate propose <id>`.

### Fixed

- `propose --help` lists `--no-push`; `alm --help` no longer says a ticket has
  no acceptance criterion.
- `alm pr` asks for the least token it needs: Pull requests, read and write.
- `alm pr` is covered by an E2E journey and is not exposed as an MCP tool.

## [0.22.0] — 2026-10-20

A brief shaped like what it becomes, checked before any agent drafts from it
(ADR-0038); and a Jira ticket as source text, as a brief is (ADR-0039). Tried
end to end on a real Jira Cloud board and GitHub: two stories went from the
ticket to Done, the board moved by its own automation.

### Fixed

- **New ids are free on every branch** (REQ-152). Two changes opened on two
  branches both reserved REQ-002: reserving ids now reads every local and
  remote-tracking branch. A change also reserves its scenario ids,
  `scn_range` in `change.yaml` (REQ-157).
- **A monorepo's stack is read from its apps** (REQ-153). With npm workspaces,
  `AGENTS.md` said "Stack: Node.js" for a Spring API in `apps/api`.
- **`specgate update` updates the `AGENTS.md` contract** (REQ-155), keeping its
  facts and project rules, also when the project has no other agent files.
- **The harness's commits name the ticket** (REQ-156): `KAN-14 REQ-002: …`.
- **`--agent` on an open change hands the agent its findings.** A second run
  read a finished draft and changed nothing.
- **Credentials never travel over plain http**: `base_url` and `pr.base_url`
  must be https (localhost excepted).

- **`specgate alm pull` works against Jira Cloud again.** Atlassian removed
  `/rest/api/3/search` (HTTP 410); search now pages `/rest/api/3/search/jql`
  by `nextPageToken`, up to 1000 issues.
- **Tokens created with scopes.** `cloud_id: auto` sends every Jira request
  through `api.atlassian.com/ex/jira/<cloud id>`, the only door such a token
  opens. Sent to the site, such a token is answered as anonymous — HTTP 200 and
  no issues — which used to read as "No open issues"; it is now a 401 whose fix
  names `cloud_id: auto`.

### Changed

- **A draft is not opened over a broken brief.** `propose --from-brief <module>` refuses with `brief_not_ready` while the brief has an error: an
  empty body, an empty module section, a module without its section once the
  brief uses sections, or rules without examples. A brief with no module
  sections — a pasted email — drafts as before.
- **`--new-brief` writes cards.** Why, a glossary, a `## Module:` section with
  Rules, Examples and Questions, and notes, in place of the six sections.

### Added

- **From a Jira ticket** ([ADR-0039](docs/specs/adr/0039-the-ticket-as-source-text.md),
  change `ticket-source`, [the page](docs/from-a-ticket.md)).
  - `specgate propose --from-ticket <KEY | issue.json> --check`: the ticket's
    intent, source, acceptance criteria and open questions (English, German or
    Spanish headings, ADF or plain text, or `acceptance_field`), and a
    Definition of Ready, T1–T9, each with a fix an analyst applies in Jira.
  - `specgate propose --from-ticket <KEY>`: the change `<key>-<slug>` with
    `ticket.md` as its source — the D-checklist runs against the ticket, and an
    edited copy is `ticket_copy_edited` — the capability from `epics:`, and the
    branch `feature/<KEY>-<slug>` (`bugfix/` for a bug). `--agent` drafts it,
    confined, never writing the copy.
  - `ticket_changed` when the ticket moved since the change was opened;
    `ticket_key_missing` from `check` for a commit on the ticket's branch that
    does not name it.
  - `specgate alm pr <change>`: one pull request per ticket on GitHub, titled
    with the key, its body the requirements and the gate, the archived change
    included (REQ-159). Never merges; keeps what reviewers wrote.
  - The ticket's branch is pushed as soon as it is created (REQ-148), so a
    Jira automation moves the ticket when work starts.
  - `AGENTS.md` names the ticket path (REQ-154); in a project connected to
    Jira, `status` suggests `propose --from-ticket` (REQ-158).
- **Brief cards** ([ADR-0038](docs/specs/adr/0038-brief-cards.md), change `brief-cards`).
  - `specgate propose --from-brief --check`: rules B1–B11 on the brief, each
    with its fix. Errors (B1–B4) stop a draft; warnings (B5–B11) name vague
    words, promises without a number, technology in a rule, modules too big,
    actors never mentioned, non-goals in a rule, and conditions placed last
    (EARS).
  - `non_goals: [...]` in the front matter.
  - `DRAFTING.md` quotes the module's section and lists its values and
    questions: a rule becomes a requirement, an example a scenario, a question
    a `questions.md` row.
  - `propose --from-brief --agent` proposes the module sections from pasted
    notes, once the fields are complete; a lost line puts the brief back
    (`draft_brief_text_lost`).
  - `propose --help` says when no brief is needed.
- **"Write the brief" in eight steps**, with a glossary, the EARS patterns and
  the whole Lingo example, its outputs recorded.

### Fixed

- **Front matter shapes are reported as shapes.** `actors: [Admin]` was "There
  is no `actors:` list" and `surfaces: web` passed silently; both are now
  `brief_wrong_shape` with the line to write.
- **D6 no longer reads HTML comments as the brief.** A template's hint such as
  "e.g. 48 hours" made 48 look stated.
- **`explore` prints a project snapshot**, no longer called a brief.
- **The guides use `propose --from-brief`** where they still said `draft`, and
  forja's guide follows propose → apply → archive.

## [0.21.0] — 2026-10-20

The daily loop becomes four verbs over the same gate (ADR-0035), the gate stops
failing on text that is not a defect (ADR-0036), and the harness can be watched
while it works (ADR-0037).

### Breaking

- **`archive` (and `change archive`) waits for the code.** A change is merged
  into the specs only once every requirement it adds or modifies is
  Implemented; before, it was archived first and delivered after. `--force`
  does not skip this. Drafts from a brief follow the same path: review, apply,
  then archive. Scripts that archived a change before implementing it now get
  `archive_requirements_pending` with the `specgate apply` to run.
- **`specgate studio` binds to 127.0.0.1** and refuses requests addressed to
  another host name; pass `--host` to serve it elsewhere (a devcontainer).

### Added

- **See the harness work** ([ADR-0037](docs/specs/adr/0037-see-the-harness-work.md), change `live-view`).
  - `harness run` writes `.harness/events/<REQ>.jsonl` — attempts, gate stages,
    chain merges — and hands the agent `AGENT_EVENTS_FILE`, `AGENT_EVENTS_REQ`,
    `AGENT_EVENTS_ATTEMPT`.
  - `specgate harness events --from claude` turns Claude Code's stream into
    events; no file contents, tool output or secrets, commands masked.
  - `specgate studio` serves `/live`, `/live.json` and `/live/stream`
    (server-sent events), bound to 127.0.0.1 and refusing foreign Host headers;
    `--host` binds elsewhere on purpose.
  - `specgate explore` — a brief of the project's state for thinking with an
    agent before a change exists; writes nothing.
  - `specgate onboard --tour` — the whole loop on a temporary copy, narrated.

- **A gate a team can trust** ([ADR-0036](docs/specs/adr/0036-a-gate-a-team-can-trust.md), change `trust-gate`).
  - `check` compares requirement ids with the base branch (`--base`,
    `SPECGATE_BASE`, or origin's default) and fails on the same id with another
    title (`id_taken_on_base`), naming the next id free on both sides.
  - `harness run --chain`: one requirement at a time, each cut from the
    previous merge, merged with a merge commit when green, the gate run again
    on the merge, a red result undone, the chain stopped at the first failure.
  - `harness run --setup-cmd <cmd|none>`; without it, the install the lockfile
    implies runs in each new worktree. The agent gets `SPECGATE_REQ` and
    `SPECGATE_ATTEMPT`.
  - A corpus fixture of real specification shapes passes `validate --strict`
    with no finding; `SPECGATE_CORPUS` runs the same test over private projects.

- **Four verbs, one lifecycle** ([ADR-0035](docs/specs/adr/0035-four-verbs-one-lifecycle.md), change `compact-use`).
  The short help is `init`; `propose`, `apply`, `status`, `archive`; `check`.
  - `specgate propose <id>` opens a change with a delta to write (`change new`);
    `propose --from-brief` drafts the next module of `docs/brief.md` (`draft`).
  - `specgate apply [REQ]` delivers one requirement — the next one when none is
    named: refused while no test names it (`apply_no_test`, with the fix), gated,
    then Implemented. `done` is its old name, with the same result.
  - `specgate archive <id>` merges a change once every requirement it adds or
    modifies is Implemented (`archive_requirements_pending`); `--force` does not
    skip that.
- **An open change's requirements count while it is in flight.** `status`,
  `apply`, `check` and `harness run` judge the project as it will be after
  archive — a temporary copy with every open change archived into it — and
  `apply` writes the status in the change's delta.

### Changed

- The placeholder rule ignores code spans, and the vague-step rule code spans
  and quoted text: `` `tool verify <module>` `` is a command, not a template.
- TDD-3 asks a matrix row for a requirement a spec _declares_ (a heading or a
  requirement table row outside fenced code), not for every id it mentions.
- A generated matrix is declared `merge=union` in `.gitattributes`: parallel
  branches no longer conflict on it, and `check` regenerates it.
- `new` and `req add` allocate above the ids open changes reserved.

- **A change is archived when its code is done**, not before. Drafts from a
  brief follow the same path: reviewed, applied, then archived. `draft` names
  `specgate apply` once a draft is ready, and the next module to draft skips
  one that is ready.
- Unchecked tasks are a warning, not a refusal, for a change whose requirements
  all passed the gate; a change with none still needs its tasks ticked.
- `status` names `specgate apply REQ-…` where it named `specgate done REQ-…`.
- A delta's scenario findings name their requirement:
  `Scenario "…" of REQ-007 has no steps.`

- The codebase compiles under full `strict` TypeScript (`noImplicitAny`,
  `strictNullChecks`, `noUnusedLocals`, `noUnusedParameters`), typed throughout
  instead of `any`; the documentation site, README and CONTRIBUTING teach the
  four-verb loop.
- Dev dependencies: @cucumber/cucumber 13.3.0, typescript-eslint 8.71.2,
  prettier 3.9.10, js-yaml 5.5.0, marked 18.1.1, @types/node 26.6.5; Pages
  actions `upload-pages-artifact` v5 and `deploy-pages` v5.

### Fixed

- `specops diff --as-change` printed `── undefined @ undefined ──` in its human
  output: it read snake_case fields from camelCase results.
- **The CLI no longer contradicts ADR-0035–0037** (four verbs, trusted gate, live view).
  - `agents init` (and the bundled Claude Code plugin) teaches propose → test →
    apply → archive: `/specgate:propose` opens a change, `/specgate:apply`
    delivers a requirement, `/specgate:archive` runs only once all are applied;
    `/specgate:draft` no longer says to archive before building, and
    `/specgate:done` stays as an alias of apply. `AGENTS.md` says the same.
  - `docs:terminal:check` and `docs:journey:check` no longer crash: the
    storyboards leave the draft open, apply its requirements, and show archive
    waiting for the rest. Recordings and `docs/start/` regenerated.
  - `specgate explore` outside a Specgate project refuses with
    `project_not_found` and a fix line (exit 2) instead of an ENOENT stack.
  - Next-step advice names the new verbs: `propose --from-brief` says
    `specgate propose --from-brief …`, the no-test-command warning and
    `done_needs_clarification` say `apply`, and fixes that named `change new`,
    `change archive` or `done` say `propose`, `archive` or `apply`. The old
    names keep working.
  - `status` with an open draft shows its `questions.md` at the change's real
    path (not under `changes/archive/`), and counts a ready draft as drafted.
  - Right after `specgate propose`, `check` passes: a change whose delta is
    still the untouched skeleton is not judged yet, and `status`/`check` say so
    (`change_delta_unwritten`, info). A delta with real but invalid content
    still fails.

## [0.20.0] — 2026-10-12

### Added

- **One front door for a new application** ([ADR-0033](docs/specs/adr/0033-one-front-door-two-engines.md)).
  `specgate init --forja [<name> <flags…>]` generates a whole application with
  [forja](https://github.com/rsaglobaltech/forja) — a Next.js + Expo monorepo in
  TypeScript, or a Spring Boot / Quarkus API with a web app — which adopts
  Specgate as it installs. In a terminal, plain `init` in an empty folder asks
  first. forja is fetched with `npx` only when chosen, so Specgate keeps zero
  runtime dependencies; `SPECGATE_FORJA_CMD` points at another forja.
- **`specgate add usecase|entity|port`** in a forja project: the class where the
  architecture expects it, its test and its wiring, through `forja add`; `add usecase` also creates the requirement and names it in the test. Outside a forja
  project it says to use `new`. In a forja project, `status` suggests it as the
  next step for a requirement with no code.
- **`arch_cmd`: your architecture check in the gate** ([ADR-0028](docs/specs/adr/0028-architecture-conformance-is-part-of-the-gate.md), points 1–2).
  `specgate config set arch_cmd "<cmd>"` — ArchUnit, dependency-cruiser,
  import-linter… — and `check`, `done` and the harness gate run it between
  validation and the tests; in the harness a failure goes back to the agent.
  Without it the gate passes as before and says the architecture was not checked.
- **The documentation site carries forja's documentation**, as the "New project
  (forja)" section, and the landing page shows where Specgate and forja sit in
  the DevOps loop.

### Fixed

- **Copy did nothing on the documentation site.** The button looked for the code
  inside its own header, found nothing, and gave up silently — on every block of
  every page and the landing page. It copies now; on a terminal block it copies
  the commands without their output; and where the Clipboard API is refused it
  falls back to the browser's copy command.

### Changed

- **The Start section of the documentation reads as two journeys, not a list.**
  The sidebar has real subsections (Begin · From scratch · Existing project)
  with numbered steps; every journey page opens with a step indicator — where
  you are, what is behind you, how long this step takes — and an "In this
  phase" card; Previous/Next stay inside the journey. Recorded CLI output is
  drawn as a terminal in the CLI's own colours. Getting started is three
  things in order: install, pick your path, learn the daily loop. The landing
  page starts with three commands that work in an empty folder, and its
  journey snippets show 0.19's output.

## [0.19.1] — 2026-10-12

### Fixed

- **On Windows, output to a log or a pipe printed ASCII symbols** (`v` for `✔`),
  as if it were an old console window. Only a console window gets ASCII now;
  a CI log is Unicode text like everywhere else. 0.19.0 was not published to
  npm because its Windows E2E caught this.

## [0.19.0] — 2026-10-12

### Changed — breaking

- **One name everywhere: `csda` is gone** ([ADR-0032](docs/specs/adr/0032-one-name-everywhere.md)).
  The on-disk format, kept under the tool's first name by ADR-0024, is now
  `specgate` too: `<!-- specgate:trace … -->`, `specgate:value`,
  `specgate:allow-placeholders`, `.specgate/`, `SPECGATE_*` environment
  variables, `specgate_change_version` in `change.yaml`, the `specgate-matrix`
  merge driver, and the Maven/Gradle coordinates `com.rsaglobaltech.specgate`.
  The `csda` binary alias and the `csda_*` MCP tool names are removed. There is
  no compatibility layer: a project on the old format fails `validate` with
  `old_format` and the one-line migration to run.

### Fixed

- **`specgate draft --agent "claude -p"` could never write** (#103): in print
  mode Claude Code has no permission to edit, so it asked "Want to grant
  permission…?", exited, and `draft` reported `draft_no_front_matter`. `draft`
  now adds `--permission-mode acceptEdits` when the command brings no
  permission flag of its own, and says so. An agent that runs and writes
  nothing is told apart from a draft with findings, with the likely cause.
- **After `draft <module> --agent`, the next step was lost** (#105) at the end of
  the agent's long output. A rule now marks where Specgate takes over, the
  brief's modules show where each stands, and the next steps are numbered —
  review, questions, archive, then the next module or `status`.

- **A second `draft <module> --agent` pass redrafted blind** (#107): the agent
  may only edit, so it cannot run the checker, and its prompt carried the guide
  but not the findings. It now gets the open findings, with their fixes. On a
  real run with `claude -p`: 13 findings after the first pass, 0 after the
  second.
- **Under `--agent`, the agent asked for permission to run `specgate draft`**
  (#106), which Specgate runs itself when the agent finishes. The prompt says so.

### Changed

- **A new look for the CLI, one design system for every command.** Each
  command opens with `◆ specgate · <command>` and ends with one `Next` block, its
  command alone on a line so it copies clean. `status` and `draft` show progress
  bars; findings read `✖ message` with `fix:` under them; `check` and `done`
  draw one line per stage and print what `validate` and the tests said only
  when they fail. The harness draws one aligned line per attempt and
  requirement, a report with a progress bar, and the branch to review as its
  next step; `harness report` and `harness init` follow the same shapes. One palette (`scripts/lib/ui.ts`) replaces twenty copies:
  truecolor where the terminal has it, 256 or 16 colours where not, none under
  `NO_COLOR` or off a terminal, `FORCE_COLOR` honoured. Symbols are one column
  wide; `SPECGATE_ASCII=1` swaps them for ASCII. Help icons are emoji that
  always take two columns, so the names line up.
- **`validate` and the pack commands lost `❌ [ERROR]`, `💡 [FIX]`, `ℹ️ [INFO]`,
  `⚠️ [WARN]`** for `✖`, an indented fix, `ℹ` and `▲`. The VS Code extension and
  the pack registry, which read those lines, read both forms.

### Added

- **Gato, the cat that keeps the gate** (`specgate pet`). A terminal pet whose
  state is the project's: it grows from an egg to a crowned legend as
  requirements close, falls sick on a red `check`, worries over unanswered
  questions, sleeps when the gate has not run for a week, and keeps a streak of
  green days. Whatever it says ends with the command `status` gives. A small
  version sits at the foot of `status` on a terminal — never in a pipe, a log
  or CI — and `specgate config set pet off` hides it.

- **A bare `specgate` inside a project shows where it stands** — `status`, with
  its one next command — instead of the list of every command. Outside a
  project it is still the help.

## [0.18.0] — 2026-10-11

### Added

- **`specgate draft` — from a plan to requirements, one command at a time.**
  Save your plan or a client's brief as `docs/brief.md` and run
  `specgate draft`: with no brief it says what a brief is and what a good one
  says, and `--new-brief` writes one to fill in; with no front matter it
  explains each field (`product`, `surfaces`, `actors`, `modules`) with an
  example and the block to paste; with mistakes it says each one and its fix;
  with a valid one it lists the modules, their state and the next one.
- **`specgate draft <module>`** opens the module as a change linked to the
  brief, writes `DRAFTING.md` — everything your agent needs — and prints a
  one-line prompt to paste into any agent. Run it again to check the draft
  against the brief; it says what to fix, or that it is ready to archive.
- **`--agent "claude -p"`** hands the work to your agent on standard input (or
  in a file, with `{prompt_file}`), undoes anything it writes outside the
  draft, and checks the result. Without a module, the agent proposes the
  brief's front matter and leaves the text below it untouched.
- **`/specgate:draft`**, installed by `agents init`, does the same from Claude
  Code and the other agent tools.
- **[Write the brief](docs/start/write-the-brief.md)**, a new step-by-step
  guide; the quickstart is now two journeys of five phases, every output
  recorded from the CLI; and [Specgate or OpenSpec](docs/vs-openspec.md).
- **Seven proven domain packs, derived from the six pilots.** `ledger`,
  `transfers`, `event-registration`, `clinical-record`, `appointment-booking`,
  `shop-orders` and `time-attendance`: 65 requirements and 85 scenarios, each
  implemented and tested by the product it came from (Spring Boot, Quarkus and
  TypeScript stacks). Questions a pilot could not answer ship as _Needs
  Clarification_ — drug interaction alerts, shipping costs — instead of an
  invented answer. Separate id ranges, so a project can install all seven.
  Install them with `specops add` into a project made by `specgate init`;
  `init --from-pack` does not handle a requirement with two scenarios yet.
- **`metadata.tier` and `metadata.provenance` in `pack.yaml` (schema 1.5.0).**
  `proven` or `starter`; `pack lint` refuses a `proven` pack without a
  provenance. The pack registry shows the tier on every card and lists proven
  packs first.

### Changed

- `init`, `status` and `--help` point to `specgate draft` when there is a
  brief. A draft opened from a brief needs no `tasks.md` ticked before
  archiving: its checklist is its gate.
- **The eleven existing packs are described as what they are: starter
  examples.** They were called "curated domain packs"; each is four or five
  generic Draft requirements and no product was built from one. The docs, the
  README and the registry now say so (and `supply-chain.md`, which said ten).

### Fixed

- `change archive` said the gate would fail until the tests existed; archived
  requirements are Draft and the gate passes. It now names the next step (#92).
- `change author --artifact specs` never told the agent about the brief, the
  assumptions or the open questions (#93); brief to draft took four commands
  and a hand edit (#94); nothing said what a brief's front matter is (#95).

## [0.17.10] — 2026-10-11

### Added

- **`done REQ-a REQ-b …` closes several requirements with one run of the
  tests (#77).** Each requirement is still validated on its own and reported
  on its own line; one that fails is left as it was and the others close. In
  FinCore, eight `done` were eight runs of a suite that starts Postgres.
- **A startup test for Spring and Quarkus projects (#78).** `adopt`/`init`
  suggest one, and the harness prompt requires it for Spring: a test that boots
  the real context with no test doubles. FinCore did not start for a whole
  module while every test, and CI, were green.
- **[From a client brief to a running product](docs/new-project.md)**: the
  step-by-step guide distilled from six pilots.
- **`validate` warns about a `csda:trace` line no requirement section owns
  (#79)** — above the first requirement or under another heading — since
  nothing reads it.

### Changed

- **`change archive` refuses a draft whose checklist fails (#57).** A change
  with `brief:` in `change.yaml` is checked with `draft --check` first;
  `archive_draft_not_ready` names the findings, and `--force` archives anyway.
  This also closes #58: a draft can no longer pass by being archived.

### Fixed

- **D12 reads nested lists (#80).** The organizer lists
  `GET /api/eventos/{id}/sesiones` and moves `POST /api/sesiones/{id}/sala`: the
  same resource, and D12 asked for an assumption row in three EventTech drafts.
  A list whose last segment names the collection now counts, and the caller of
  each call is the actor the step names before it.
- **A MODIFIED requirement reads the assumptions of the change that first
  wrote it (#81)**, in D6 and D12: EventTech's REQ-008 needed its row copied
  into the new draft.
- **A deferred answer is not an answer (#82).** "Se decidirá con el cliente",
  "TBD" or "pending" in a question's `Answer` keeps it open: D7 asks for
  `Needs Clarification` and `status` lists it as waiting.
- **D6 accepts values the requirement's own obligation states under a
  `Source:` line (#75)**: "24" and "97" of ISO 13616 in FinCore.

## [0.17.9] — 2026-10-10

### Added

- **`draft --check` asks how an actor gets the ids they act on (D12, #76).**
  In FinCore the operator could settle a SEPA transfer by its id and no
  scenario let the operator see which transfers were pending; reservas_app and
  credito-tienda had the same gap, and each time only running the product
  found it. A scenario where an actor calls `…/{id}/…` (or a concrete id such
  as an IBAN) now needs a scenario of the same actor that lists the collection
  (`GET`) or creates in it (`POST`), in the draft or the project's
  specification — or a row of `assumptions.md` naming the requirement and the
  collection path that says where the id comes from. On the FinCore drafts it
  flags the settlement (fixed in `pagos-2`) and the teller's account actions;
  D11 stays reserved for a rule still being designed.

## [0.17.8] — 2026-10-10

### Fixed

- **`done` refuses a requirement waiting for an answer (#72).** In the FinCore pilot, `done REQ-055` marked Implemented a requirement
  in `Needs Clarification` with no test and no code: validation judged the row
  by the status it had, which owes nothing, and the suite was green. `done`
  now fails with `done_needs_clarification` before running anything, and
  `validate --delivering` judges the requirement as delivered whatever its row
  says — Draft, Approved or `Needs Clarification` — so TDD-1 applies, and
  `delivering_needs_clarification` names the wait.
- **`status` lists requirements waiting for an answer apart (#73).** A
  `Needs Clarification` requirement was under "To do" as "a test and code". It
  now has its own group, "Waiting for an answer", with the open question that
  blocks it from the change's `questions.md` (`question` in `--json`).
- **D6 reads id ranges in `assumptions.md` (#74).** A row used by
  `REQ-004..REQ-010` (also `…`, `–`, `to`, `a`) covered none of them, and the
  draft reported 25 values as unlisted until the ids were spelled out.

## [0.17.7] — 2026-10-10

### Fixed

- **The CI job runs the project's tests (#70).** `ci init` wrote a job with
  Node and `validate . --strict`, so a Spring Boot project with a class deleted
  stayed green in CI. The job now sets up the detected toolchain — Temurin at
  the Java version the `pom.xml` or Gradle build declares, with the Maven or
  Gradle cache; `npm ci` for a Node lockfile; Go and Python setup — and runs
  `specgate check`: the configured `test_cmd`, or the detected one passed as
  `--test-cmd`. GitLab and Jenkins run in a JDK image and fetch Node from
  nodejs.org, checked against its `SHASUMS256.txt`. With no test command the
  job keeps `validate . --strict`, and `ci init` says it runs no tests.
- **A Maven project is named by its own `artifactId` (#69).** The first
  `<artifactId>` in a Spring Boot `pom.xml` is the parent's, so the project was
  called `spring-boot-starter-parent` in `spec.md` and the harness prompt.
  `<parent>`, dependencies, build and the other nested blocks are skipped; a
  Gradle project is named by `rootProject.name`, and `init` names the build file
  it read (`build.gradle.kts`).
- **`harness init` merges a config `config set` wrote (#71).** It refused the
  two-line `harness.config.yaml` as "already present" and asked for `--force`,
  which would have replaced the chosen `test_cmd`. A file made only of harness
  keys is now kept as written and the missing keys are appended; `--force`
  still replaces it, and a file with other keys is still refused.

## [0.17.6] — 2026-10-10

### Fixed

- **`done` refuses a requirement whose obligation is still the template (#67).**
  `specgate new` writes "The system MUST satisfy: <title>." with a note to
  replace it; the sentence states MUST, so it passed every rule and `done`
  closed the requirement on it. A delivered requirement (or the one `done` is
  closing) whose section still carries either line now fails
  `validate --strict` with `requirement_template_obligation`, naming the file.
  Draft and Needs Clarification still owe nothing.
- **The test command is configured without the harness (#68).**
  `specgate config set test_cmd "npm test"` (and `config get test_cmd`) writes
  `test_cmd:` to `harness.config.yaml`, keeping every other line, or creates it.
  `check`'s warning now names this command instead of `harness init`, whose
  output talks about agents to teams that do not use one.

### Documentation

- **A real tutorial video, from an empty directory** (`scripts/demo/tutorial/`):
  `npm init`, the published package, a requirement written by hand (the
  obligation in `vim`, the scenario, the test, the code), `done` refusing a red
  suite, `check`, `ci init` and the commit — in 16:9 and 9:16, in Spanish. It
  replaces the 55-second social clip, which copied its files in off camera.
- **The README comparison row** now states what a team learns before its first
  pull request — five commands, the other 26 opt-in — instead of a warning.

### Security

- **Two CodeQL findings fixed.** The parser of archived harness prompt names used
  a regular expression that ran polynomially on names repeating `-attempt-`
  (js/polynomial-redos); it now reads the name by hand, with the same result
  (checked against the old expression on 20 000 generated names). A no-op
  replacement in the agent contract's checks is gone (js/identity-replacement).

### Documentation

- **Two new guides.** _From a client brief_ — the brief, a draft per module,
  assumptions and open questions, the D1–D10 checklist, writing in Spanish, and
  what the checklist cannot see. _Already on OpenSpec_ — `verify`, scenario ids,
  V1–V7, adopting with `--since`, the GitHub Action.
- **The harness** documents when it does not retry, the per-attempt time limit,
  and the build in the gate; **the README** covers drafting from a brief,
  `verify` for OpenSpec teams and how releases are tested on real products.

## [0.17.5] — 2026-10-09

### Fixed

- **The harness accepts the `done` it asks for, whatever order `done` writes.**
  0.17.3 allowed a status-only change to a spec trace, comparing the text; but
  `done` also reorders the attributes, so the change still looked like an edit
  and two requirements lost an attempt each. Attributes are now compared as a
  set.
- **An agent that runs out of time is stopped, not orphaned.** On timeout the
  harness killed the shell it had started and moved on, leaving an agent that
  ignores SIGTERM still running in the worktree — in credito-tienda one hung
  for 53 minutes under a 20-minute limit until a person killed it. The agent
  now runs in its own process group, and the whole group is killed at the
  deadline.

## [0.17.4] — 2026-10-09

### Fixed

- **`init --no-capabilities`.** The guide offered it for adoption and `init`
  refused it ("Unknown argument"); on a freshly generated scaffold every
  pilot deleted three folder-named proposals by hand. `init` now passes it to
  the adoption it runs.
- **D3 asks for the actor's own screen.** A requirement the owner drives had
  its only screen scenario written from the client's side ("un cliente abre la
  página"), and D3 counted it; the owner then got no screen to enter the data.
  A scenario now counts for the actor it names, or for any actor when it names
  none.
- **A modified requirement no longer blocks the gate of another.** Archiving a
  change that modified two delivered requirements put both back to `Draft`
  with new scenarios, and each one's harness gate failed on the other's
  untested scenarios. Scenario coverage is now owed by delivered rows and by
  the one being delivered, like `--strict-tdd`. The specification of a modified
  requirement merges on its own; the branch flow is no longer needed.
- **The harness retries an untested scenario.** "Nothing proves" names the
  feature file but is fixed by a test, and the harness had stopped after one
  attempt as if the specification were wrong.

### Changed

- **`harness init` gates on the build when there is one.** A requirement in
  reservas_app passed typecheck and tests and broke `next build`, and nothing
  in the gate built. For an npm project with a `build` script the detected
  gate is now `npm test && npm run build`; an explicit `--test-cmd` is taken as
  written.

## [0.17.3] — 2026-10-09

### Fixed

- **`draft --check` catches an id the project already uses (D10).** A second
  draft numbered its scenarios from SCN-212, which a delivered requirement
  already owned; nothing said so until `validate` reported "Duplicate Scenario
  ID" after archiving. A modified requirement keeps its own ids.
- **The harness no longer rejects the `specgate done` it asks for.** Its prompt
  tells the agent to close the requirement with `done`, which records the
  status in the capability spec; write-scope then refused the attempt as an
  edit to `docs/specs/**`, and the agent had to start again. A change that only
  sets `status=` on a trace is now allowed; any other edit to the
  specification is still refused.
- **A requirement waiting on a question does not turn the gate red.**
  `validate --strict` demanded a test of every `Needs Clarification` row —
  the status a draft gives a requirement its open question blocks, and which
  the harness refuses to build. A draft that asked instead of guessing failed
  the gate. It is now exempt, like `Draft`.

## [0.17.2] — 2026-10-09

### Fixed

From a second and third cycle on the same product (reservas_app), on 0.17.1.

- **A requirement modified by a change gets the scenarios it gained.**
  Archiving left its feature file as it was, so the new scenarios never reached
  the gate — silently. The file is now rewritten from the delta when everything
  in it belongs to the requirement (`archive_feature_regenerated`); otherwise
  archiving names the scenarios it lacks (`archive_feature_stale`).
- **`plan` and `status` agree with `validate` about untested scenarios.** A
  requirement with two scenarios no test named was "Ready to close — its test
  is in place", and `NEEDS_STATUS_UPDATE` to the harness, while `validate --strict` said "Nothing proves" them. It is now `NEEDS_TEST`.
- **`draft --check`:** a requirement can say it lives on one surface
  (`surfaces=web` in its trace), so a menu is not asked for an API scenario
  (D3); a value already in the project's specification — reviewed in an
  earlier change — is not "unlisted" (D6).

### Documentation

- `reviewing-changes.md`: changing a requirement that already shipped — why the
  specification cannot merge before its code, and the branch flow that works.

## [0.17.1] — 2026-10-09

### Changed

- **The documentation reads in the order a team needs it**: Start (a
  10-minute quickstart), Every day, The gate in CI, Existing code, Reference,
  Extensions — and everything else under Advanced. Every page is still
  published.

### Fixed

Found building a second real product from a client brief (reservas_app,
written in Spanish).

- **A draft archives into feature files, in its own language.** `change archive` wrote no `.feature` for a requirement whose trace named none — a
  draft that passed `draft --check` archived with "0 materialised". Each
  requirement with scenarios now gets `features/<capability>/<REQ>.feature`.
  Scenarios written with `DADO / CUANDO / ENTONCES` become Spanish Gherkin
  (`# language: es`); they used to be written as English `Feature:` files whose
  steps Cucumber read as prose, and `validate --strict` called every one empty.
- **`draft --check` runs the rules the harness gate will apply (D9).** A
  scenario title, a missing When or Then, a placeholder step: the gate checks
  them once a requirement leaves Draft, so a draft could pass the checklist and
  fail the harness on a scenario the agent may not edit.
- **Two words name a behaviour.** "Franja cerrada" and "Identificador
  repetido" were refused as generic titles; a title is now generic when it is a
  single word or a placeholder ("Scenario 1", "Escenario 2", "Test").
- **The harness stops when another attempt cannot help.** An agent out of
  quota ("You've hit your session limit") was retried three times in 22
  seconds; a gate failing only on files the agent may not edit was retried
  three times too. Both now end the requirement after one attempt, saying who
  has to act.
- **`check` names the test command adoption found.** `init` printed "Test
  command: npm test" and the next `check` said "No test command configured"
  without saying which, or how. The warning now names the detected command and
  the one line that turns it on (`specgate harness init`). The first gate after
  adoption still checks the specification only, as documented.
- **`draft --check`:** an answered question (an `Answer` column, or `Answer (Q1): …` below the table) no longer keeps its requirement waiting; a value
  repeated in a scenario is one finding, not one per mention; "responsive" is
  not read as a promised response time, and `px` is a unit.
- **`status` shows the title of a requirement archived from a change** instead
  of a blank.

## [0.17.0] — 2026-10-09

### Fixed

- **`specops sync` that changes nothing leaves `.specops.lock` alone.** It
  rewrote each pack's `expanded_at` on every run, so a no-op sync left a diff
  to commit or revert. The timestamp now moves only when the pack's repo,
  version, commit or variables do.

## [0.16.0] — 2026-10-09

### Changed

- **`AGENTS.md` is the agent contract; `AI_RULES.md` folds into it**
  (ADR-0031). `init` and `adopt` write one short `AGENTS.md` — the file
  Codex, Cursor, Copilot and most agents read — with the commands, the loop,
  what never to do and the stack's rules, instead of an `AI_RULES.md`, an
  "Agent Manifest" and `agents init`'s instructions that overlapped. Specgate
  keeps its part in a marked block; a team's own `AGENTS.md` text is never
  rewritten. `specgate update` moves an existing `AI_RULES.md` below the block,
  verbatim. Until then both are read, so no rule drops out of the agent's
  prompt; `validate` and `doctor` accept either.

- **`specgate init` installs the `/specgate:*` commands for the agents your
  project already uses** — Claude Code (`.claude/`, `CLAUDE.md`), Cursor,
  Copilot, Gemini, Windsurf, Cline, Aider, Codex, Antigravity — and only for
  those, never overwriting a file. With none found it says how to add one.
  `--no-agents` skips it. The developer talks to the agent they already have
  from the first minute, without `agents init` to discover.

### Added

- **`specgate draft --check <change-id>`** (ADR-0029, phase 1): the checklist a
  draft change must pass before anyone reviews it — a scenario and a kind for
  every requirement (D1, D2), a scenario on each surface an actor uses (D3), a
  measure for every non-functional requirement (D4), a source for every cited
  law (D5), every stated value either in the brief or listed in
  `assumptions.md` (D6), every open question blocking something (D7), and a
  size a person can review (D8). A rule that cannot run says so instead of
  passing. Works on any change, drafted by an agent or by hand.
- **`specgate status` notes D4 and D5 on the project's own specification**: a
  non-functional requirement that promises a quantity ("fast", "scalable")
  without stating it, and a business rule that cites a law with no source.
  Notes, never failures. D4 flags a promised quantity, not every qualitative
  constraint: on the Golden State packs the first version flagged 4
  requirements about offline use, privacy and devices, none of them omissions.
- **MCP tool `specgate_verify`** (ADR-0030): the agent working from an OpenSpec
  spec gets the same check `specgate verify` runs, inside its own loop.
- **A weekly check that `verify` still reads OpenSpec.** OpenSpec releases
  weekly; `e2e/openspec-compat.mjs` installs the latest, lets it write and
  archive a change, checks `verify` fails then passes on it, and reads
  OpenSpec's own repository with nothing unreadable. Runs every Monday and on
  demand with a version (`openspec-compat.yml`).

### Fixed

- **No command's output is cut short when piped.** On macOS, Node writes to a
  pipe asynchronously and `process.exit()` does not wait: a JSON document over
  64 KB reached the program reading it truncated at exactly 65,536 bytes. 0.14.4
  fixed `plan`; twenty-eight more commands exited the same way. Every command
  now runs with blocking stdio, so the write completes before the exit.
- **MCP tools accept an OpenSpec project.** Every tool refused a directory
  without `spec.md` as "not a spec-driven project", so `specgate_verify` could
  not run on the projects it was built for. A directory with `openspec/` is a
  project too.

## [0.15.0] — 2026-10-08

### Changed

- **The agent slash command `/specgate:verify` is now `/specgate:check`**, the
  name of the command it runs. `specgate verify` is the OpenSpec check below,
  and two things called "verify" doing different things is one too many.
  `specgate update` moves `.claude/commands/specgate/verify.md` (and the older
  `csda/verify.md`) to `check.md`, keeping the team's edits.

### Added

- **`specgate verify` — gate what OpenSpec calls done** (ADR-0030). Reads
  `openspec/` in place, without writing to it. An archived change claims the
  current scenarios of every requirement it added or modified. The check
  fails while one of them has no test naming its id
  (`openspec:<capability>/<requirement>/<scenario>`), while the suite is red
  (`--run`), or after a scenario's text changed since `--record` pinned it.
  `--since <ref>` gates only claims made after the ref, so adopting it never
  fails a project for its past. `--ids` prints the ids to name; `--format github` annotates the spec lines; `actions/verify` runs it on pull requests.
  Read against OpenSpec's own repository: 747 scenarios, 108 claims, including
  its archived history from before the structured format.

## [0.14.6] — 2026-10-08

### Fixed

- **The harness no longer fails an attempt for a regenerated matrix.** The
  write-scope guard counted any change to `docs/specs/traceability.md` as an
  edit to the contract, and on a derived project the matrix changes the
  moment tests name their scenarios and anything runs `specgate`. A matrix
  identical to its own regeneration is not an edit; a hand edit still fails.
- **The harness publishes a requirement it ran before.** `--push` uses
  `--force-with-lease`, which trusts the local remote-tracking ref; once the
  branch had been merged and deleted on the remote, that ref was stale and
  every second-round push was refused ("stale info") although the
  requirement had passed. The ref is now refreshed from the remote first.

## [0.14.5] — 2026-10-08

### Fixed

- **The pack drift gate checks every scenario of a requirement.** It compared
  a requirement's first matrix row with the pack's first scenario, which was
  right only while each requirement had one: once the Golden State packs gave
  requirements API scenarios, `validate --against-lock` reported 30 of them
  as drifted while every scenario was in place.

## [0.14.4] — 2026-10-08

### Fixed

Found when the Golden State packs gained API and screen scenarios for 30
requirements already delivered:

- **A scenario added after delivery is no longer reported as done.** Linked
  by mention, every row of a requirement got the tests that name the
  requirement, so 52 new scenarios inherited the old tests and `status` said
  99/99 done. Once a requirement's tests name one of its scenario ids, each
  scenario is proved only by the tests that name it. A scenario without one
  is a `Draft` row — pending in `status`, `NEEDS_TEST` in `plan`, picked up by
  the harness — while the requirement keeps its status. Delivering it again
  judges those rows as Implemented, so an untested scenario still fails.
- **`plan` counts a row with no test as not done.**
- **`plan --json` is complete through a pipe.** It exited before stdout
  drained, so a plan over 64 KB reached the harness cut at 65,536 bytes
  ("plan produced invalid JSON").

## [0.14.3] — 2026-10-08

### Fixed

Found running the harness and upgrading packs on the Golden State
Reinforcing app with 0.14.2:

- **`specops sync` brings a pack's changes to the trace fields.** A pack that
  added `depends_on` moved the lock to the new tag while every capability
  spec answered "kept (local edits preserved)": the trace line is where the
  pack's model links and the project's `status` meet, and the text merge kept
  the local line. Trace lines are now merged field by field — what the pack
  changed since the baseline takes the pack's value, everything else keeps
  the project's.
- **`specops sync` regenerates a generated matrix** instead of merging it.
  It rendered each pack into an empty directory, so a derived project got a
  hand-kept matrix back and a "CONFLICT (no merge base)" on
  `docs/specs/traceability.md`.
- **Domain catalogs are shared by every pack.** `aggregates.md`, `events.md`,
  `commands.md`, `use-cases.md` and `domain-model.md` held the rows of the
  last pack installed; a pack's rows now replace the rows with the same id
  and join the rest.
- **`plan` lists every scenario of a requirement once,** and counts a
  requirement done only when all of its scenarios are; it listed the last one
  once per scenario and dropped the others. An artifact cell naming several
  files is checked file by file.
- **The adoption baseline leaves the plan once delivered.** `test='npm test'`
  and `artifact='existing codebase'` are a command and a description, not
  files, so the baseline was planned — and handed to the harness — forever.
- **`pack lint` notes a requirement with no scenario.** Sixteen of
  forty-six requirements shipped without one and lint said nothing.

## [0.14.2] — 2026-10-07

### Fixed

Found adopting the Golden State Reinforcing app with six domain packs on the
published 0.14.1:

- **A pack keeps a generated matrix generated.** Installing a pack wrote
  matrix rows and turned the project back into a hand-kept matrix; `matrix --migrate` then wrote 47 placeholder sections into `spec.md` titled after
  use cases. Now each requirement's use case, command, aggregate, event and
  context go into the `csda:trace` of its section — the pack's capability
  spec, or a new `spec.md` section carrying the pack's own description — and
  the matrix is regenerated.
- **Capability requirements get a row per tagged scenario**, like `spec.md`
  ones. They got a single scenario-less row, so packs and archived changes
  never showed their scenarios.
- **The harness prompt reads capability specs and every scenario.** It read
  only `spec.md` — telling the agent "no text, stop" for any pack or archived
  requirement — and showed one scenario of a requirement that has several.
- **The harness runs each requirement once.** It processed one plan row per
  scenario: a requirement with two scenarios ran two paid agent sessions on
  the same branch.
- **`setup_cmd`** prepares each fresh worktree before the agent (`harness init` proposes `npm ci` / `pnpm install` / `yarn install` from the
  lockfile), so the agent can run the tests it writes and `check` no longer
  needs `npm ci` in `test_cmd`. The generated prompt prefix teaches linking by
  mention instead of "the test named in the matrix".
- **Private pack repositories in CI.** The GitHub job uses a `SPECOPS_TOKEN`
  secret when present, and `pack_unavailable` says the repository needs
  credentials instead of "check network access".

## [0.14.1] — 2026-10-07

### Fixed

Found by building a real product — the Golden State Reinforcing app, with its
domain packs in a specops repository:

- **`pack lint` sees scenarios.** It read `scenario.requirement`; the schema
  names the field `requirement_id`, so a requirement covered only by a
  scenario failed `--strict` as unreferenced.
- **The YAML reader takes what YAML libraries write**: indentless sequences
  (`key:` then `- item` at the same indent), long strings folded over several
  lines, and the `''` / `\"` escapes inside quotes. A pack generated with
  PyYAML's defaults failed with "Unexpected YAML token".
- **"tag work" is not a vague step.** The vague-step check matched the bare
  word _work_; it now flags verdicts ("it works", "should work"), not trade
  terms.
- **A requirement can have several scenarios.** On a generated matrix a
  requirement with two scenarios has two rows, and the gate called it a
  duplicate id — so any requirement with more than one scenario, including
  every pack that ships them, failed `check`. Rows with distinct scenario ids
  are accepted there; a hand-kept matrix keeps the strict rule, and
  `specgate matrix --migrate` moves a project to the generated one after
  `specops add`.
- **A pack template that already carries its `@REQ`/`@SCN` tags expands
  cleanly.** `expand` reported "declares … which is not in the template" for
  every pre-tagged scenario.
- **Pushes to `main` were never refused by GitHub**: in zsh, `$R:refs/…` is
  the `:r` modifier. The release process now quotes the refspec.

## [0.14.0] — 2026-10-07

### Changed

- **`done` will not close a requirement no test mentions.** On a generated
  matrix the requirement being closed is judged as delivered, so `done` refuses
  what the next `check` would — it used to judge it as still `Draft`, write
  Implemented, and leave `[TDD-1]` for CI.
- **`status` after adoption points at a first real requirement**
  (`specgate new "…"`), then at `specgate done REQ-NNN` for the newest one —
  not "`specgate check` — write REQ-001's test" for the baseline.
- **The documentation site has a new design ("Editorial").** A warm paper
  ground, a serif display face (Newsreader) over a quiet sans (Instrument
  Sans), one deep green accent, and a warm dark theme from the same tokens —
  so the diagrams follow. The landing page is rebuilt around the five-command
  loop, what each status owes, the four roles on a team and the harness, with
  reveal-on-scroll and a slow parallax that both stop under reduced motion.
  The pack gallery is redesigned to match: centred, monograms instead of emoji,
  a search bar of its own, and install commands that no longer overflow.

### Fixed

Found by following the documentation step by step on the published 0.13.0:

- **The docs' recipes run as written.** Adding a scenario no longer tells you
  to hand-edit the generated matrix (whose next regeneration removed the row);
  getting started no longer copies an example file that only exists inside the
  package; the `plan --format json` sample and the agent recipe use the real
  keys (`next`, `actionable`, …); an unclosed code fence no longer swallows the
  `--strict-coverage` section; the `Deferred` status, which does not exist, is
  gone.
- **An orphan feature on a generated matrix is told to tag its scenario**, not
  to add a row the next `check` removes.
- **`Deprecated` owes nothing.** It failed `[TDD-1]`, while `req rm` past Draft
  recommends Deprecated — the advice was a loop.
- **`done --json` (and MCP) says why the gate refused**: the validate findings
  come before `done_validate_failed`, instead of that code alone.
- **MCP tools declare their argument**: `specgate_change_*` an `id`,
  `specgate_req_*` a `requirement` or `title`.
- **Generated text teaches the current loop**: the adopted `spec.md` header,
  the retro-fill advice, readiness fixes and the harness prompt recommend
  `specgate new`, a test that mentions the id and `done` — `req link` only for
  hand-kept matrices.

### Added

- **The documentation site tells the current story.** The landing page opens
  on `init` and the five-command loop — status, new, a test that mentions the
  requirement, done, check — with a section on what the author, the reviewer,
  CI and the agent each do. Three new pages: [How Specgate thinks](docs/concepts.md)
  (six ideas: what each status owes, where the matrix comes from), [The MCP
  server](docs/mcp.md) (install, tools, the contract-edit guard) and an
  [FAQ](docs/faq.md). The landing still taught `onboard`/`adopt`, a four-command
  loop on `plan` and `validate`, and a harness gating on `--strict-tdd`.

### Fixed

- **The pack gallery names Specgate and installs what it shows.** Every card
  offered `npx create-spec-driven-app expand --pack-root ./packs …` — the old
  package name, against a `./packs` folder the reader does not have. Cards now
  show `specgate specops add` from this repository, pinned to the release tag.
- **A change to the site generator redeploys the site.** The Pages workflow
  only watched `docs/**`, so the diagram fix reached `main` and was never
  published.
- **Diagrams render on every docs page.** A blank line inside an inlined SVG
  ended Markdown's HTML block, so the rest of the diagram showed as a block of
  escaped markup on _Domain packs_ and in _Specs that cannot lie_. Blank lines
  are dropped when a diagram is inlined, and a test fails on any page showing
  diagram markup as text.
- **`mcp install --help` names the clients it supports.** It offered
  `vscode` and `kiro`, which fail with `unsupported_client`; it supports
  `claude` and `cursor`. The docs no longer mention a `windsurf` client either.

## [0.13.0] — 2026-10-07

### Added

- **The README teaches the five-command loop** — the test mention as the link,
  `done` gating, `ci init` detection, the MCP server in the package — and
  points to the first-PR guide. npm shows it from this release, with a link to
  the documentation site.
- **[Your team's first pull request](docs/first-pr.md)** — what the author
  writes, what the reviewer reads (and skips), and every failure a first PR
  meets with its fix.
- **`ci init` detects the provider** from the repository's CI files or its
  `origin` remote. `init` ends by suggesting `specgate ci init`, which answered
  "--provider is required".

- **The E2E suite covers every command** (61/61): ALM against a stand-in Jira
  server, and MCP from `mcp install` to a tool call over stdio.

### Changed

- **`done` runs the gate before it writes.** Closing a requirement as
  `Implemented`, `Verified` or `Released` now runs what `check` runs and writes
  nothing when it fails. Plain `done` used to print ✔ over a scenario of
  unfilled `<placeholders>` and no test, and the next `check` — the one in CI —
  failed on the same requirement. `--no-check` writes the status without it;
  `--check`/`--strict` still work and are now the default for those statuses.

### Fixed

- **Fix lines and agent rules speak the generated matrix.** On a generated
  matrix, `[TDD-1]`–`[TDD-3]` no longer tell you to edit a matrix column, and
  `change instructions apply` no longer names an `In Dev` status that does not
  exist or `req link`: mention the requirement in the test, close it with
  `done`, run `check`.
- **The daily loop over MCP.** `check` and `new` were not MCP tools, so an
  MCP-only client (Claude Desktop, Cursor) could not add a requirement or run
  the gate; they are now `specgate_check` and `specgate_new`. Every tool that
  takes an argument besides the project directory — `new`'s title, `done`'s
  requirement, a change id — declares it in its schema; it used to be passed
  only if an agent guessed to send it.
- **The MCP server starts.** `mcp install`, `agents init` and the Claude plugin
  configured clients to run `npx -y @specgate/mcp-server`, a package that was
  never published: every client set up that way started nothing. The server now
  ships inside the CLI package as `specgate mcp serve`, its tools call the CLI
  that serves them, and it announces that CLI's version. Re-run `mcp install`
  (or `agents init`) to rewrite an existing config.
- **`change archive` writes the feature file the delta describes.** It only
  copied `.feature` files an author had placed inside the change folder — which
  neither the template nor `change instructions` asks for — so the documented
  cycle archived a matrix row naming a feature file that never existed. When
  the change brings none, the delta's scenarios are rendered as Gherkin, tagged
  `@REQ-NNN` (and `@SCN-NNN` when the scenario has one). An author's file still
  wins.
- **A requirement archived into a capability spec can be closed.** On a
  generated matrix, `done` and `req link` wrote only to `spec.md`, so an archived
  requirement got "has no section in spec.md" and a pointer to `req add`. They
  now write its `csda:trace` comment in the capability spec, and archived
  requirements link tests and code by mention like any other.
- **A freshly installed pack no longer fails its own lock gate.** `expand`
  wrote matrix rows per scenario, so a requirement the pack declares without a
  scenario yet — the multi-tenant pack's REQ-004 — never reached the matrix,
  and `validate --against-lock` failed right after `specops add` with
  `pack_requirement_missing`. The `specops sync` it suggested re-expanded the
  same matrix. With a lockfile, `ci init`'s workflow runs that gate, so every
  project installing such a pack had a red CI from the first commit. The
  requirement now gets a `Draft` row with no scenario. Found by the new E2E
  packs journey.
- **Asking any command for help is never an error.** `specgate ci --help`,
  `pack`, `specops`, `harness`, `config`, `agents`, `alm` and `mcp` answered
  "Unknown … sub-command: --help" over the global usage; `expand`,
  `harness prompt` and `mcp install` refused `--help` as an unknown argument or
  a missing value. A group now lists its sub-commands with their summaries, and
  each of the three answers with its own usage. Found by a new E2E journey that
  asks every command on the surface.

### Added

- **E2E coverage is measured and can only grow.** The end-to-end suite is split
  by area (`e2e/journeys/*.mjs`) and runs its files in parallel; each journey
  declares the commands it covers. `npm run e2e:coverage` compares them with
  the command surface and with `e2e/uncovered.json` — commands not covered yet,
  a list that can only shrink — and fails a new command that has neither. A
  unit test and the E2E workflow run it. Journeys for the utilities — `doctor`,
  `fix`, `plan`, `report`, `req list/done/rm`, `config`, `schema`,
  `completion`, `studio`, `onboard` — take it from 14 to 34 of 60 commands, and
  offline journeys for packs — `specops add/diff/sync/remove` against a local
  git remote with tags, `pack bundle` for an air-gapped install, `pack init/lint/infer`, `expand` — to 43, and the change cycle (`new` → `archive`
  → delivered with `done`), `change author` reverting an agent's write outside
  the change, `harness init/prompt/run/report` and `specops contribute` to 55.

## [0.12.1] — 2026-10-07

**Java builds run the current CLI.** The Maven and Gradle plugins were running
a CLI frozen at 0.7.0 under the tool's pre-rename package name, with a weaker
gate. The plugins are installed from source, so the fix reaches a build when
the plugin is rebuilt from this tag: `git checkout v0.12.1`, then
`mvn install` in `packages/maven-plugin` or `gradle publishToMavenLocal` in
`packages/gradle-plugin`. MCP tools are now named `specgate_*`; old names keep
working.

### Fixed

- **The Maven and Gradle plugins ran a CLI frozen at 0.7.0.** Their launcher
  ran `npx create-spec-driven-app@<version>` — the package's pre-rename name,
  last published as 0.7.0 — and the image `ghcr.io/rsaglobaltech/csda`. With
  the default version, `latest`, every Java build ran 0.7.0: none of the gate
  fixes, the five verbs or the generated matrix. They now run
  `@rsaglobaltech/specgate` and `ghcr.io/rsaglobaltech/specgate`. Pin
  `csda.version` to a 0.12+ release; a pin below 0.8.0 no longer resolves.
- **The Maven and Gradle gate is the one gate.** `csda:validate` and
  `csdaValidate` ran `validate --strict-tdd`, weaker than what `ci init`
  generates. They run `validate --strict` now; the `csda.strictTdd` setting
  keeps its name and still turns the gate off (structural checks only).
  A Java build may go red where it passed: that is a link or scenario the
  other gates already refused.

### Changed

- **MCP tools are named `specgate_*`.** The generated tools were `csda_*`, the
  last place the old name faced an agent. Calls by the old names keep
  resolving, so an agent config that allow-lists `csda_status` still works;
  only the new names are listed. `validate_project`, `plan`,
  `mark_requirement_done`, `lint_pack`, `read_spec`, `list_requirements` and
  `update_traceability` are unchanged.

## [0.12.0] — 2026-10-07

**The agent works the same loop as the team.** The slash commands `agents init`
writes are now the daily loop — `/specgate:explore`, `new`, `apply`, `verify`,
`done` — and teach that naming `REQ-NNN` in a test or in the code is the link.
The Claude plugin's gate hook regenerates the matrix before it judges. The
documentation enters through `init` and five commands. Run `specgate update`
once to refresh agent files generated by an earlier version.

### Changed

- **The documentation teaches one way in.** `getting-started` starts with
  `init` and a five-command first requirement; `quickstart`, `writing-specs`,
  `tutorial` and `comparisons` stop teaching `onboard`, `adopt`, `req link` and
  `plan` as the main path (all of them still work and are documented).

- **The agent's commands are the daily loop.** `agents init` writes
  `/specgate:explore` (status), `/specgate:new`, `/specgate:apply`,
  `/specgate:verify` (now `check`) and `/specgate:done`, plus
  `/specgate:propose` and `/specgate:archive` for requirements that already
  shipped and `/specgate:onboard` (now `init`). The existing names are kept, so
  `specgate update` refreshes them in place. The project rules teach that a
  test or source file naming `REQ-NNN` is the link, instead of `req link`.
- **The Claude plugin's `Stop` hook regenerates a generated matrix before
  judging**, so a test the agent just wrote is evidence rather than a
  `matrix_stale` block.

## [0.11.0] — 2026-10-07

**A matrix nobody edits.** The traceability matrix is now generated for every
new project: requirements from `spec.md`, scenarios from their tags, tests and
code from the files that mention the requirement, status from `done`. The daily
loop is five verbs — `init`, `status`, `new`, `check`, `done` — and no step edits
the matrix or runs `req link`. Existing projects are untouched until they run
`specgate matrix --migrate`, which changes nothing unless the result is
identical row for row. This is the first release published only after an
end-to-end run of the installed package on Linux, macOS and Windows.

**Known limit:** a domain pack writes its own matrix, so `specops add` / `expand`
turns a project back to a hand-kept matrix and says so.

### Changed

- **New projects start with a generated matrix.** `init` and `adopt` write the
  matrix and immediately switch it to generated, so nobody maintains it:
  a test that names its requirement is the link. `--keep-matrix` keeps it
  hand-maintained. `req` leaves the short help, which is now the five verbs —
  `init`, `status`, `new`, `check`, `done` — and `new` and `status` stop
  recommending `req link` on a generated project.

- **Code is linked the way tests are.** On a generated matrix, a source file
  that mentions `REQ-NNN` is that requirement's technical artifact, so `req link`
  is not needed for either column. `plan` and `harness run` stop warning that a
  row "declares no test/production artifact" there — the mention is the link.

### Fixed

- **`done --check` and the harness gate refresh a generated matrix first.**
  A test written since the last regeneration made the matrix stale, so the
  gate refused the very test that made the requirement deliverable.

### Added

- **An end-to-end run of the installed package.** `npm run e2e` packs the
  checkout, installs the tarball into an empty directory and drives the binary
  through the journeys a team takes — adopt, `new` → test → `done --strict`, a
  stale matrix, a hand-kept matrix migrated, `ci init`, the harness, an upgrade
  from the last published version. It runs as the `E2E` workflow on every pull
  request on Linux, macOS and Windows, and `publish-npm.yml` publishes a tag
  only if it passes.

- **`specgate matrix` — a traceability matrix nobody edits.** The matrix can be
  generated instead of maintained: requirements and titles from `spec.md`,
  scenarios from `@REQ-NNN @SCN-NNN` tags, tests from files that mention the
  requirement, status from `status=` in the section's `csda:trace` comment —
  which also holds any link derivation cannot see. `--migrate` switches an
  existing project over and refuses, changing nothing, unless the generated
  matrix is identical row for row. Once generated, `check` refreshes it and
  `validate` fails with `matrix_stale` when it no longer matches its sources.
  Opt-in: a project that does not migrate is untouched. First part of phase 3
  of the team-simplification plan.
- **On a generated matrix, the commands write its sources.** `done` sets
  `status=` and `req link` / `req add --feature …` record links in the
  requirement's `csda:trace` comment in `spec.md` — an edit to the row would
  be undone by the next regeneration. `new`, `req rm` and `change archive`
  regenerate the matrix; `status`, `plan` and `check` read it fresh;
  requirements archived into capability specs are derived too. `fix` reports
  there is nothing to repair, and the MCP add-row tool refuses with a pointer
  to `specgate new`. `expand` writes the pack's own matrix, which makes the
  project hand-kept again — it says so, and `matrix --migrate` switches back.

## [0.10.0] — 2026-10-06

**Five verbs.** A team said the tool was hard to absorb; this release is the
answer's first half. The short help is now the whole daily loop — `init`,
`status`, `new`, `check`, `done`, plus `req` until the matrix is generated —
and each verb does what used to take several commands. Nothing was removed:
every older command still works and is in `--help --all`.

Agent files generated by earlier versions are named `csda`; run
`specgate update` once to move them to `specgate`, keeping your edits.

### Added

- **`specgate check` — the gate under one name.** `validate --strict`, then the
  project's tests (`--test-cmd`, or `test_cmd:` in `harness.config.yaml`). It
  replaces `validate` in the daily help. Without a test command it passes and
  says it checked the specification, not the code. First verb of phase 1 of
  the team-simplification plan.

- **`specgate new "<title>"` — a requirement in one step.** A draft
  `## REQ-NNN` in `spec.md`, a scenario tagged `@REQ-NNN @SCN-NNN` under
  `features/` with `<placeholder>` steps, and the matrix row linked to it —
  what used to take `req add`, two hand edits and `req link`.
- **`scenario_placeholder_step`.** An unfilled `<placeholder>` in a plain
  Scenario is an error under `--strict-scenarios`. Measured first: a scenario
  of three template steps passed `validate --strict` and `done --strict` with
  its requirement Implemented.

### Changed

- **The short help is the daily loop.** `specgate --help` lists `init`, then
  `status`, `new`, `req`, `check` and `done` — nothing else. `change`, `plan`,
  `validate`, `adopt` and `onboard` keep working and are in `--help --all`. A
  test fails if a line is added, so growing it is a decision.
- **One name in the agent too: `/specgate:*`.** The generated slash commands
  were `/csda:*`, the tool's old name, so a team typed `specgate` in the
  terminal and `/csda:apply` in their agent. Every generated file moves:
  `.claude/commands/specgate/`, `.cursor/rules/specgate.mdc`,
  `.windsurf/rules/specgate.md`, `.clinerules/specgate.md`,
  `.agents/rules/specgate.md`, and the Claude plugin is named `specgate`.
  **Upgrading:** `specgate update` moves each `csda` file — and its baseline —
  to the new path before merging, so edits survive. Files from `agents init`
  before this release have no baseline; `update` reconstructs one from the
  old name, and where that guess is wrong the merge reports a conflict rather
  than choosing. When both names exist it touches neither (`rename_conflict`).
  The `csda:` annotations in spec files keep their name (ADR-0024).
- **The committed Claude plugin is regenerated.** `packages/claude-plugin` had
  not been rebuilt since 0.6.0: its gate hook still ran
  `npx csda validate --strict-tdd`.
- **`specgate init` is the one way in.** In a repository that already has code
  it adopts it in place — the same as `adopt`, touching no code — instead of
  scaffolding a second project inside the first; running it again says the
  repository is already spec-driven and exits 0. `--new` forces a scaffold, and
  `--yes`, `--config`, `--out` and `--multi-stack` keep scaffolding, so no
  script that calls `init` changes behaviour. `adopt` and `onboard` leave the
  short help and keep working. `adopt`'s next steps now teach `check`, `new`,
  `status` and `ci init`.
- **`status` lists the queue itself.** One line per requirement — its title and
  what it still needs — split into _Ready to close_ and _To do_, capped at 12
  per group. `Next` names a requirement (`specgate done REQ-003 --strict`)
  instead of answering `specgate plan`. `--json` gains a `requirements` array.
  `plan` leaves the daily help and keeps the full detail.
- **`plan` no longer says "code & test exist" over a row with no code.** A
  declared code path is optional; the heading now says _its declared test and
  code exist_.
- **The scenario rules are owed on delivery, like the files.** A Draft row's
  feature file is not held to `--strict-scenarios`, so a fresh `specgate new`
  does not turn CI red. The three rules that make a suite report a pass it
  never ran — no steps, keyword case, Outline without Examples — apply to
  every row.
- **`done --strict` is the whole gate.** It ran a subset without
  `--strict-scenarios`; it now runs `validate --strict`.
- **`req link --status` is refused instead of silently dropped.** It printed a
  tick and left the row `Draft`. The status changes through `specgate done`,
  which can check the requirement first.

- **The harness and the agent `Stop` hook run the same gate as CI.** Both ran
  `validate --strict-tdd` while `ci init` generated `--strict`, so the harness
  could mark a requirement Implemented on a `src/…` file that did not exist and
  leave the next CI run red. They now run `validate --strict`.

### Fixed

- **`update` no longer takes the project's `README.md` for the Claude
  plugin's.** Same path, different file: it adopted the project README as the
  opt-in plugin's and wrote it a baseline, so the next run would have merged
  the plugin's README into it. Opt-in tools now count only where installed.
- **`--strict-links` no longer fails a requirement that has not been delivered.**
  A `Draft` or `In Dev` row names where the work is going to land; with
  `--strict` as the CI gate, every team that declared paths before writing them
  had a red build, and in the harness one pending requirement's paths failed
  its sibling's worktree. Only `Implemented`, `Verified` and `Released` rows owe
  their files now.
- **`done --check` and `harness run` check the requirement they are closing.**
  They validate before the status flips, so the requirement was still `Draft`
  and the rule above would have skipped it. They now hold it to what a
  delivered row owes.

## [0.9.0] — 2026-10-06

### Added

- **`prompt_precedents` shows the agent an accepted requirement from the same
  bounded context.** Everything else in the prompt is normative — facts,
  Gherkin, `AI_RULES.md`, the definition of done — and none of it is an
  example. An agent with no conversation history has never seen what an
  accepted implementation looks like in your repository, so it invents a house
  style and the next attempt is spent correcting it.

  Three rules keep the section from doing harm: the same bounded context only
  (a precedent from elsewhere teaches conventions that do not apply, with the
  authority of having been accepted), `Verified` rather than `Implemented`
  (one means the code exists, the other means somebody checked it), and an
  earlier requirement only. It says in as many words that it is an example of
  shape and not of behaviour. Nothing qualifying means no section rather than
  an empty one, and a moved artifact never stops a run.

  Off by default. Closes #106.

- **`pack infer` stops making five corrections you had to make by hand.** The
  same operation inferred from two scenarios is proposed once rather than twice
  with two ids; a `When` that reads becomes a query with a `QRY-` id, which the
  pack model already distinguished and inference did not; names drop glue words,
  so "10 more vehicles enter the facility" gives `MoreVehiclesEnterFacility`
  rather than spending its four-word budget on "the"; field names are proposed
  from `<placeholders>` and `key: value` pairs, each with a `TODO` for its type;
  and `--from` repeats and accepts a directory, so a command shared by three
  files is proposed once.

  `--llm` is _not_ here: ADR-0014 defers it, and reopening that needs an ADR
  rather than a flag. Everything above stays a skeleton to review with every
  guess carrying its `TODO` — an inference that stops looking like a guess is
  the failure mode the ADR names. Closes #32.

  Also fixes a latent bug in the renderer: an empty list rendered as a bare `[]`
  on its own line, which the project's YAML reader rejects. Nothing had an empty
  list to render until queries arrived.

- **`adversary_profile` lets a second agent try to break a green
  implementation.** The advisory reviewer that already exists returns prose; an
  adversary returns a test, and a test either fails or it does not. After the
  gate passes and the work is committed, it is asked for one case the
  requirement should handle and might not; the project's tests then run again
  with it in place.

  A failing probe is a recorded warning and **never** a verdict. An adversary
  can always assert a behaviour nobody specified, so letting it fail the run
  would block correct work and make it a second judge — the gate stays the only
  one. Runs once per requirement, on a green gate only, and its writes are
  discarded so the branch carries the implementer's work alone. Closes #107.

- **`harness run --verbose`** streams the gate command's output as it runs,
  on stderr. Without it the output only appeared when the gate failed, so a run
  that takes minutes showed nothing and a hung test looked like a working one.
  Stdout stays reserved for `--format json`. Closes #34.

### Fixed

- **Every place that recommends a gate now recommends the gate.** `--strict`
  became the one gate in #174, but `specgate --help --all`, its example,
  `status`, `fix`, `change`, the instructions written for agents, the MCP tool
  description, the README, seven documentation pages and two templates still
  sold `--strict-tdd` — which passes a requirement whose test file is gone.
  The individual `--strict-*` flags keep working.
- **`req add|link|rm|done --help` answer with the subcommand's own help.** They
  printed the parent usage, whose last line tells you to run exactly that.
- **The `spec.md` written by `adopt` describes `req add` as it is.** It still
  said `req add` "does not write a section here" after it started writing one.

- **`git worktree add` raced itself under `--concurrency`.** Each requirement
  runs in its own process and every one creates a worktree in the same
  repository; git writes `.git/worktrees/<name>/` incrementally, so a sibling
  read an entry that was half there and failed with `failed to read … /commondir`. Worse, the failure was _attributed_: the run reported the
  requirement as failed with "the agent produced no files", so a race in the
  harness read as the agent's fault.

  `git worktree add` is now serialised across processes with a lock directory
  in `.git/`. Only the creation is inside it — the agent and the gate stay
  parallel. Closes #158.

- **MCP could edit the specification it was being measured against.** The
  prompt said not to; nothing enforced it. Tools that write a protected path
  are refused unless a change is open, with the list declared once on the
  command surface and the escape hatch written down in `.csda/config.json`
  rather than passed with the call. Closes #138.

### Changed

- **Pull requests target `develop`, not `main`.** `main` is the branch releases
  are cut from and the first thing an evaluator sees, so it does not get to be
  red — not even briefly. A green `develop` is fast-forwarded into `main` and
  the release is cut from there. CI runs on pushes to both.

## [0.8.1] — 2026-09-01

### Changed

- **The npm package is `@rsaglobaltech/specgate`.** 0.8.0 could not be published
  under the unscoped name:

  ```
  npm error 403 Forbidden - PUT https://registry.npmjs.org/specgate
             - You may not perform that action with these credentials.
  ```

  Not a permissions problem. npm compares a new package name against existing
  ones with punctuation removed, and
  [`spec-gate`](https://www.npmjs.com/package/spec-gate) normalises to exactly
  `specgate`, so the registry refuses the name to everyone and reports it as a
  credentials error. ADR-0024 had checked availability with `npm view specgate`
  → 404, which says _not published_ and never _creatable_; the
  [2026-09-01 addendum](docs/specs/adr/0024-the-tool-is-renamed-the-format-is-not.md)
  records both the decision and the bad check that led to it.

  The scope is what makes the name reachable at all, and it is the one the
  package already carries on GitHub Packages — so the tool now answers to a
  single spelling in both registries rather than two.

  **Only the install line changes.** The tool is still Specgate, the binary is
  still `specgate`, and `csda` and `create-spec-driven-app` remain alias
  binaries. The repository and the Docker image `ghcr.io/rsaglobaltech/specgate`
  are untouched — 0.8.0 published the image and the GitHub Packages copy
  successfully, which is why this ships as 0.8.1 rather than re-cutting a tag
  that is already live.

  Every scaffolded CI config, the pre-commit hook, the GitHub Action, the VS
  Code extension's `cliPath` default and the MCP server's fallback command all
  name the scoped package, so a project generated today installs something that
  resolves.

## [0.8.0] — 2026-09-01

The release that makes the new name real. Everything since 0.7.0 shipped under
`create-spec-driven-app`; this is the first version published as `specgate`, and
the one that finishes the rename past the layer where it had stopped.

### Changed

- **The tool is now called Specgate.** npm package `specgate`, binary
  `specgate`. `create-spec-driven-app` described a scaffolder in the
  `create-react-app` mould, and the product stopped being one several minors
  ago — it has a change lifecycle, an enforcing gate, an agent harness,
  versioned domain packs and ALM sync. The new name states the differentiator:
  the gate enforces the specs.

  **Nothing breaks.** `csda` and `create-spec-driven-app` both remain as alias
  binaries, and neither is removed in the 0.x line — an `npx` invocation that
  worked before still works.

  **The on-disk format is deliberately unchanged.** `csda:trace`, `csda:value`,
  `csda:allow-placeholders` and the `.csda/` directory keep their names. Those
  are not branding: they are a parsed format and a config directory that live
  inside _user_ repositories, and renaming them would be a silent breaking
  change to every adopted project — surfacing as "requirement not found" rather
  than as "your marker prefix changed". Reading both prefixes is a real
  migration feature, not a find-and-replace, and it is not built here.
  [ADR-0024](docs/specs/adr/0024-the-tool-is-renamed-the-format-is-not.md)
  records the decision so the mismatch is not mistaken for an oversight.

  **Distribution identity moves with it.** Sibling packages become
  `@specgate/*` (never published under the old scope — verified 404, so nothing
  to deprecate), the VS Code extension becomes `specgate-vscode` (unpublished,
  so no installs to orphan), and new Docker tags land under
  `ghcr.io/<owner>/specgate`. Images already published as `csda` are never
  rebuilt in place and keep working.

  `docs/release-process.md` gains the one-time cutover: the exact `npm deprecate` invocation for `create-spec-driven-app`, why the old package is
  deprecated and never unpublished (npm blocks reusing an unpublished name, and
  a pinned dependency would break for no gain), and the sequencing constraint —
  the rename and the release that publishes `specgate` are one event, because
  the README describes the tool by its new name.

  Two things caught by tests rather than by reading: the Docker workflow's smoke
  test still pulled the old image name after pushing the new one, and the MCP
  server resolved its own version by matching the package name literally, so it
  would have announced `0.0.0` over the wire. Both now match either spelling.

  Historical records keep the old name where it was accurate when written:
  earlier CHANGELOG entries, ADRs 0008–0010, the published article and the case
  study are left alone.

  **The cutover reaches the scaffolding this time.** Every template CI config
  installed `create-spec-driven-app`, pinned or floating at `@latest` — so a
  project generated after the deprecation would have installed a deprecated name
  frozen at 0.7.0 forever. They install `specgate`, and the template placeholder
  is `{{SPECGATE_VERSION}}`, renamed in lockstep with its writer.

  **`csda <sub>` became `specgate <sub>` across every surface a user reads**:
  the landing page (regenerated from its storyboard, not hand-edited), the
  guides, CLI help and error text, agent prompts and the scaffolding templates.
  `tests/unit/docs-truth.test.ts` enforced the opposite rule and is inverted
  rather than deleted — it rejects either alias followed by a real sub-command,
  and never matches the frozen `csda:`, `.csda` or `csda_` spellings.

  **The pack schema `$id` keeps `spec-driven.dev`.** An `$id` is the identity of
  v1, not a URL anything fetches; changing it is a schema-version event, not a
  rename.

The release that starts checking content instead of only paperwork. Every check
until now answered "are these documents internally consistent?"; none answered
"does the code say what the spec says?". These do — for the narrow slice where
that question has an honest answer. The reasoning, including what was
deliberately _not_ built, is [ADR-0023](docs/specs/adr/0023-checking-content-gate-or-report.md).

### Added

- **`csda validate --strict-requirements`** fails when a requirement in
  `docs/specs/capabilities/**/spec.md` states no obligation (`SHALL`, `MUST`,
  `SHOULD`, `MAY`, `DEBE`, `DEBERÁ`), or opens with `IF` and never resolves with
  `THEN`. It does **not** parse EARS grammar — no regex tells "the system" from
  a response clause reliably, and a check claiming a grammar it cannot parse is
  the H13 mistake. These two rules are what a regex can assert honestly.

  The point is upstream of any code checking: `- Max 5 failed attempts per hour per user` is not something a machine can hold code to. RFC 2119 detection also
  stops being duplicated — `DeltaSpec` enforced it for requirements inside a
  change while a capability spec at rest was never checked; both now read one
  definition.

- **`csda validate --strict-links`** fails when a Feature file, Technical
  artifact or Test artifact the matrix declares as a path no longer exists on
  disk. A cell may anchor a line range (`src/auth/login.ts#L15-L89`); the anchor
  is not part of the path.

  Opt-in, and that was measured rather than assumed: the first version ran
  unconditionally on the theory that a missing path has no legitimate reading,
  and the test suite disproved it at once — a `Draft` or `In Dev` row routinely
  names the file a requirement is _going to_ land in. Planning ahead is not
  documentary drift.

- **Declared-value drift in `csda report`.** Annotate a value on both sides —
  `value_<id>=<literal>` in a `csda:trace` comment, `csda:value <id>=<literal>`
  in the source — and the report classifies each identifier as `matched`,
  `diverging`, `spec_only` or `code_only`, with `file:line` for the code side.
  `--record` gains `valuesTotal`, `valuesMatched` and `valuesDiverging`, and the
  sparkline gains a second dotted series once the whole history carries them.
  All additive: an older history line simply lacks the fields.

  This is the case the other gates structurally cannot catch — spec and code
  both present, both internally consistent, and disagreeing. **It is a report,
  not a gate**, and that is a deliberate rejection of `--strict-values`: the
  cost of annotating grows with the number of checkable facts while coverage
  does not, and the fraction of requirements that reduce to a scalar shrinks as
  a system gets more complex. A hard gate over a partial, hand-maintained
  annotation set would mostly measure who remembered to annotate.

  It compares strings and does not interpret units. `15m` and `900000` are
  different values here, on purpose.

- **`csda change new <id> --from-value-drift <REQ-ID>:<value_id>`** turns a
  diverging value into a reviewable change. It writes a `## MODIFIED Requirements` delta carrying the full requirement, with the structured
  `value_<id>` rewritten to the value the code declares.

  **The prose is left alone.** Turning "expires after 15 minutes" into "after
  30" would be guessing how a sentence should read on someone's behalf, so it
  leaves an explicit `TODO:` instead — the same restraint `pack infer` already
  applies to what it cannot infer (ADR-0014). Four named exits rather than a
  half-written change directory, including `value_drift_already_matches`:
  proposing a change when there is nothing to change is worse than refusing.

  The other two routes out of a divergence needed no new command and got none —
  fixing the code (the report already gives `file:line`) and retiring the
  requirement (`--capability` with a `## REMOVED Requirements` section).

### Fixed

- **The gate approved an agent that wrote nothing (H19).** The gate runs _before_
  `csda done`, so at gate time the requirement is still `Draft` — and
  `--strict-tdd`'s "no `Test Artifact = TBD` past Draft" rule does not apply to a
  Draft row. `done` then moved the status to `Implemented` and nothing validated
  again.

  Reproduced against a freshly generated project with
  `--agent "cat {prompt_file} > /dev/null"`: **`✅ REQ-000 pass (1 attempt)`**.
  The branch carried the archived prompt and one changed line — the matrix row
  moved to `Implemented`, its Test artifact still `TBD`. No code, no test. It is
  H1's root cause exactly: the gate approving what it did not check.

  The harness now refuses an attempt whose diff is empty, before the gate rather
  than after — a green gate over an empty diff proves nothing, and stopping
  early also spares the project's test command. The archived prompt does not
  count as work, because the harness writes it itself. This is a hard failure
  rather than another opt-in flag: `--strict-artifacts` cannot catch it (it
  compares against the paths the row declares, and a row declaring none has
  nothing to compare), and an agent that produced no files has no legitimate
  reading — the condition ADR-0023 sets for a gate. The attempt ends at a new
  `no-op` stage, kept separate from `gate` in the run record because the fix is
  never in the code: it is the agent's write permissions or its prompt.

- **A generated project did not pass its own gates (H20).**
  `templates/base/spec.md.tpl` §8 shipped a pre-filled `REQ-001` example, and
  `traceability.md.tpl` carries only `REQ-000` — so every project born from
  `csda init` failed `validate --strict-tdd` with `[TDD-3]` before anyone wrote
  a line. `ensureTraceabilityCoverage` could not save it: it reconciles feature
  files that have no row, not requirements.

  Worse than a red gate on day one: `csda harness run` on a new project **burned
  all three agent attempts** failing on something the agent neither caused nor
  could fix. And it contradicted the README's L2 — _"a PR gate enforcing spec and
  test coverage, ~1 hour"_ — since the gate was red before the hour started.

  The placeholder row is gone, replaced by a comment pointing at
  `csda req add "<what the requirement does>"`, which writes the row in `spec.md`
  **and** in the matrix at once. The example use case no longer references a
  requirement id that does not exist. A generated project now passes all four of
  its gates, pinned by a test that runs them — the defect was invisible from
  inside, because plain `validate` was green throughout.

  Found while building the fixture to reproduce H19.

- **The test suite was asserting the defect.** Sixteen harness tests handed the
  runner `true {prompt_file}` — a command that reads nothing, writes nothing and
  exits 0 — as the stand-in for "an agent whose work passes the gate", and one
  more used a scripted agent with an empty write list. Every assertion built on
  them was pinning H19 as correct behaviour. They now use an agent that writes
  one file, which is the cheapest thing a real agent does. Same shape as H3,
  where a test weakened its own clean-tree check in order to pass.

### Changed

- **The support policy is a commitment now, not an intention (`GATE-G5`).**
  `docs/release-process.md` carried an escape clause saying the post-1.0 policy
  held only until the clause itself was deleted. It is deleted, and its absence
  is the commitment: from 1.0 on, one supported line plus the previous minor for
  **six months** from the day its successor ships — security and correctness
  fixes both, features not backported.

  What that costs is written down beside it, because a promise nobody costed is
  how the paragraph came to need an escape hatch in the first place: two lines
  need a release path for six months after every minor, and a fix landing on
  `main` has to be evaluated against the previous minor rather than only forward.

- **`SECURITY.md` listed `0.2.x` as the supported version — five minors late.**
  Nobody had revisited the table since it was written, so the security policy
  was making a support claim that had been false since 0.3.0. Corrected to
  `0.7.x`, with a note that the table moves with the release or it becomes the
  same kind of unchecked statement it exists to prevent.

### Documentation

- **The four opt-in gates are documented together** in
  [validating.md](docs/validating.md), with what each one deliberately does not
  check. **`--strict-scenarios` shipped in 0.7.0 and appeared in no user-facing
  document** — only in `docs/specs/harness.md`. A gate users cannot find is a
  gate that does not exist for them.

- **`ADR-0023`** records the rule the three additions follow: a content check is
  a gate only when failing it is always a defect; otherwise opt-in, or a report;
  and no check asserts a grammar it does not parse.

### Fixed

- **`specgate adopt` did not run at all.** `templates/adopt/spec.md.tpl` asks
  for `{{PROPOSED_REQUIREMENTS}}` and nothing supplied it, so the brownfield
  entry point died on `Missing variable 'PROPOSED_REQUIREMENTS' required by template` for every repository.

  Two parallel branches caused it. P6 taught `adopt` to seed one requirement per
  capability `onboard` reads off the layout, and added `--monorepo` and
  `--no-capabilities`; the clean-architecture refactor branched before that and
  rewrote `adopt` from the pre-P6 source. Merging both kept P6's template and
  the refactor's code, so the placeholder outlived the function that filled it.

  The same merge reverted `onboard` from 722 lines to 295, losing declared-module
  discovery, the layered-project descent, the Python package roots and the
  H14/H16/H17 fixes — which is why `proposeCapabilities` answered `[]` for every
  repository in the corpus. All of it is back, in its clean-architecture home,
  including `findAdoptedAncestor`: onboard runs on repositories that are not
  spec-driven yet, so resolving upwards to an adopted ancestor reports a
  different codebase than the one asked about (H16). The ancestor is named,
  never substituted.

- **`validate` stopped saying when an adoption was never retro-filled (H15).**
  Lost to the same merge. A project whose only scenario is the adoption baseline
  says so again — still a pass, never an error, because a gate that rejects a
  fresh adoption is a gate nobody installs.

- **Three MCP tools had been deleted and four renamed.** #138 generated the tool
  registry from the command surface and, in doing so, removed `read_spec`,
  `list_requirements` and `update_traceability` and renamed the rest to
  `csda_*`. A tool id lives in someone else's agent config. The three that are
  not a CLI command behind a shell now live outside the generated file, so
  regeneration cannot eat them again, and all seven published names resolve.

- **The MCP tool generator never wrote the file it generates.** `OUT_FILE`
  resolved from `__dirname`, which is `dist/scripts/` once compiled, so every
  run reported success into build output while the committed registry drifted
  from the surface it is derived from.

- **`validate_project` could not work over MCP.** The generated shell always
  passed `--project-dir`, and `validate` takes a positional `<dir>` and rejects
  the flag — so the most used tool of the seven failed with "Unknown flag(s)"
  and an empty payload. The surface already records which form a command takes
  in `json.args`; the generator reads it instead of assuming. Alongside it,
  `ensureProjectDir` had been reduced to a type check (a directory that is not
  spec-driven now gets a reason, not an empty failure) and the CLI command line
  was parsed with `split(" ")` (an interpreter path with a space in it now
  survives).

  `validate_project` returns the CLI's JSON document verbatim rather than the
  bespoke `{ passed, errors, warnings }` summary it used to flatten it into —
  one envelope, branch on the contract, per ADR-0017.

- **The IntelliJ plugin, `mcp install` and `agents init` invoked a package that
  does not exist.** All three named `@spec-driven/lsp-server` or
  `@spec-driven/mcp-server`; that scope was never published. They name
  `@specgate/*` now, which is what the packages actually publish.

- **The documented Docker pipeline could not have worked.** `docs/automation.md`
  told readers to pull `ghcr.io/rsaglobaltech/csda:0.2.1` and then run
  `specgate validate` inside it, and an image tagged before the rename has no
  `specgate` binary. The examples move to `ghcr.io/rsaglobaltech/specgate` and
  the note says why the image and the command name travel together. The
  Dockerfile's entrypoint is `specgate` rather than the alias.

- **The shell completions did not register `specgate`** — the primary binary was
  the one name that did not complete. All three shells now register all three
  names.

- **The landing page claimed 24 commands against a surface of 25.**

- **CI had not run this repository's own gate since the rename.** The rename
  commit changed the _references_ to `bin/specgate.{ts,js}` in `ci.yml`,
  `CONTRIBUTING.md` and `AI_RULES.md` without renaming the file, so the step
  named "Validate this repository against its own spec gate" ran
  `node bin/specgate.js validate .` against a path that did not exist and every
  test job failed. The entry point is `bin/specgate.ts` now, as those three
  documents already said. All three binaries — `specgate`, `csda` and
  `create-spec-driven-app` — point at it, and the shim's entry-point check
  accepts either basename so an installation carrying the old shim keeps
  dispatching.

- **The test suite could not locate the repository root on Windows.** Thirty-nine
  test files resolved it with `__dirname.split("/tests")[0]`, and `__dirname` on
  Windows is `…\dist\tests\unit` — the separator never matched, so the split
  returned the whole path and every spawned CLI was looked for under
  `dist\tests\unit\bin\`. The split is separator-agnostic now. It had been
  masked: the `adopt` regression above failed those files on every platform, so
  nothing distinguished "broken everywhere" from "broken on Windows".

## [0.7.0] — 2026-08-23

The release that closes the gate on itself. Every item below came from running
the loop and finding it approving work it had not checked — H13, H14, H15 and
H16, all four measured before anything was written and reproduced after.

### Added

- **`csda validate --strict-scenarios`** applies the pack's eight scenario
  quality rules to `features/**/*.feature`. The rules moved into the domain, so
  `pack lint`, `validate`, `doctor` and `harness run` reach the same verdict
  instead of three drifting copies. `doctor` reports them as advisories, which
  is the gradual path for a repository brought in with `csda adopt`.

- **`csda harness run --skip-not-ready`** skips a requirement an agent could not
  succeed at — no feature file, unmet dependencies, `Deprecated`, or `Needs Clarification`. `csda plan --format json` now carries `ready` and `blockers[]`
  per requirement, each blocker with a fix. Default is to warn and run it
  anyway; an unrunnable scenario skips regardless, because an empty scenario
  passes and a green run over one proves nothing.

- **`csda harness run --resume`** continues an interrupted run: it re-attaches to
  the branch and, when git still knows of one, to the worktree holding the
  agent's uncommitted work. Where it picks up is read from the prompt archive,
  not the run ledger — the ledger is written when a run _finishes_, so an
  interrupted run leaves none.

- **`csda harness run --budget-seconds` and `--max-requirements`** put a ceiling
  on a run. Asked before starting each requirement, never mid-attempt.
  Exhausting one is not an error: the run ends normally, names what it never
  started, and still writes its ledger.

- **`csda harness run --strict-artifacts`** fails an attempt whose green diff
  never touches the paths the matrix declares for the requirement. A warning by
  default — work can legitimately land in a shared module.

- **A write-scope guard.** Before the gate, the harness checks the agent has not
  edited the contract it is judged against: `spec.md`, `AI_RULES.md`,
  `features/**`, `docs/specs/**`, `.specops.lock`, `harness.config.yaml`.
  Configurable through `protected_paths` and `allow_paths`. Creating a file that
  did not exist is allowed; modifying one that did is not.

- **The gate reads Cucumber's message protocol** when it can. `--format message`
  answers whether a scenario for the requirement exists, ran, had steps and
  passed — where the exit code only said "zero". Opt in with `message_report:`,
  or let the harness add the flag to a direct `cucumber-js` invocation.

- **`csda harness report`** gains where attempts end, which requirements spend
  every attempt, a series over time, and `--mark-false-failure REQ-NNN --reason "…"`. The real-failure rate reads `—` until somebody marks one: nothing
  recorded can tell a gate that was wrong from work that was.

- **`depends_on`** on a pack's requirements. The harness cuts a dependent's
  branch from its predecessor's rather than from the run's base. Cycles and
  broken references are refused when the pack is validated, not at run time.

- **An agent profile per requirement.** A profile that declares `match:` selects
  itself, so one run can give different requirements different agents and
  different tool allowances. `cost_per_run_hint` lets a profile declare roughly
  what a run of it costs; the report multiplies it out, labelled as declared
  rather than measured.

- **`@REQ-NNN @SCN-NNN` tags** on every scenario `csda expand` and `csda init`
  write. `validate` uses them to check the matrix points at a scenario that
  exists — which nothing did before. A file carrying no tags is left alone.

### Changed

- **`scenario_has_no_steps` and `keyword_case_invalid` are errors on their own**,
  without `--strict`. They used to be style opinions that `--strict` promoted,
  CI ran `--strict`, and the packs still went out with 27 scenarios that
  executed nothing. Both messages name the file, the line and the spelling that
  works.

- **`schemas/pack.schema.json` describes the format that exists** (1.3.0 →
  1.4.0). It required full CQRS on every use case and command, so ten of the
  eleven curated packs failed the schema ADR-0020 calls the authority — while
  all eleven passed `pack lint`. Required is now what the installer needs;
  everything else is optional and validated when present. The shipped packs are
  validated against it in the suite, which nothing did before. **No pack changed
  and none had to**: this relaxes and corrects.

### Fixed

- **The eleven curated packs rendered empty domain documents.** The schema said
  `context` and `invariants`, the packs write `bounded_context` and
  `responsibilities`, and the renderer read the schema's names — so installing
  any pack produced `| AGG-001 | Invoice | - | - |` with the values right there
  in the pack under other names. Aggregates now render their context and
  responsibilities, and events their producer.

- **`validatePackModel` never checked an aggregate's bounded context.** It read
  `aggregate.context`; every pack writes `bounded_context`, and an empty
  reference is skipped — so the cross-reference was inert on all eleven.
  `pack lint` had its own check and caught it, which is why nobody noticed the
  installer's did not.

- **`parseYamlLite` split inline sequences on every comma**, including the ones
  inside quotes, so `responsibilities: ["Invoice line items, totals, status, aging"]` parsed as four items carrying stray quote characters.

### Security

- **A pack repository could make git run a command.** `csda expand --pack-repo`
  and `csda specops contribute` passed a caller-named repository straight to
  `git clone`. Two shapes turn that into execution, both of them git behaving as
  documented: a value beginning with `-` is read as an option, so
  `--upload-pack=<cmd>` runs `<cmd>`; and `ext::` is a transport whose job is to
  run a command.

  Both are refused now, with a message that says what to use instead, and the
  positional arguments are separated with `--`. Passing the value as its own
  argv element was never the defence — git parses argv, not the shell.

- **Fifteen regular expressions could backtrack quadratically.** All the same
  shape: `\s` matching a newline in a line-oriented pattern, or a lazy group
  followed by `\s*$`. Line patterns use `[ \t]` now and capture to the end of
  the line, trimming in code.

- **Two YAML writers escaped the quote but not the backslash**, so a value
  ending in `\` escaped its own escape and broke out of its string.

- **Matrix trace lines are parsed onto a prototype-less object**, since the keys
  come out of a file.

Found by putting the branch through CodeQL for the first time. Twenty-one alerts
were fixed rather than dismissed; nothing was waved through to make a release
date.

- **The published CLI did nothing on Windows.** `bin/create-spec-driven-app.js`
  is a two-line shim that `require`s the built entry point, so `require.main` is
  the shim and the guard recognised it by name — with
  `filename.endsWith("bin/create-spec-driven-app.js")`, which never matches on
  Windows, where `filename` carries backslashes. The CLI loaded, dispatched
  nothing, and exited 0 **with no output on either stream**.

  Found by putting this branch through CI for the first time: 437 tests failed
  on Windows and not one message said why, because there was no message. It
  survived because both machines it was developed on use `/`.

- **`csda validate .` on this repository had been failing since the clean
  architecture refactor.** Splitting `scripts/init_pack.ts` dropped its
  `csda:allow-placeholders` marker, so the command's own `{{VAR}}` output read
  as an unrendered project. It went unnoticed for six days because the gate
  being run was `test:all` plus the linters, and the selfcheck lives in
  `npm run verify`. Found by running the release gate, which is what it is for.

- **`csda pack init` still scaffolded `GIVEN / WHEN / THEN`.** The 27 shipped
  files were fixed; the file that writes new ones was not, so every pack created
  since started with an example scenario Cucumber saw as empty.

- **The scenarios shipped in the curated packs were never executed.** 27 of the
  28 scenarios under `packs/**` wrote their keywords in upper case —
  `GIVEN` / `WHEN` / `THEN` — and Gherkin keywords are case-sensitive. Cucumber
  read those lines as the scenario's _description_, so the scenario existed with
  **zero steps**, and an empty scenario passes: `1 scenario (1 passed) · 0 steps · exit 0`.

  Every project seeded with `csda specops add` therefore inherited an acceptance
  criterion that approves anything, and a harness run over those requirements
  was not verifying them. Measured on one file before and after: 0 steps and
  exit 0 became 3 steps and exit 1.

  `csda pack lint --strict` had approved them, because its own matcher is
  case-insensitive and saw three steps where the runner saw none. A new test
  parses every `.feature` and `.feature.tpl` this repository ships with
  `@cucumber/gherkin` — the parser that will actually run them — and fails on
  any scenario with no steps, so this cannot come back. Bringing the linter
  itself to parity with Cucumber is separate work.

  **If you already installed a pack**, `csda specops diff` will report drift in
  the rendered feature files. That is this correction arriving. Reviewing it as
  intent rather than as a file diff is what `csda specops diff --as-change` is
  for.

## [0.6.0] — 2026-08-18

### Fixed

- **A failed run destroyed the agent's work.** The gate failing meant `continue`,
  and the worktree was deleted at the end — so the branch came back identical to
  its base and there was nothing to review. Diagnosing a failure cost a second
  full agent run with `--keep-worktrees`, fifteen minutes to recover what the
  first run already had.

  The attempt is now committed on the branch with a `wip(REQ-NNN): FAILED the gate — do not merge as is` subject. The requirement stays `Draft`, because
  `csda done` never ran, so nothing about the matrix claims the work is good. A
  human reads it and decides; git just stops throwing it away. The report says
  whether the work was preserved, and distinguishes that from an agent that
  produced no files at all — one is a code problem, the other a prompt or
  permissions problem.

- **A gate that ran the whole suite instead of one scenario now says so.** If
  a filter silently fails to apply — a runner config pinning its own paths will
  override the CLI argument — the gate rejects correct work and the failure is
  indistinguishable from broken code. It cost two agent runs to explain the
  first time. The harness cannot know how many tests _should_ run, but it can
  notice a command that asked for one feature against output reporting many, and
  warn. A hint, not a verdict: a genuine failure must not be explained away.

- **A failing gate did not say which command it ran.** A gate that silently does
  the wrong thing — running a whole suite because a filter did not apply — fails
  identically to a real failure. That cost two agent runs to explain on REQ-002,
  where the work was correct and the gate rejected it.

- **The default `--timeout` is 1200s, up from 600.** Both real runs disproved the
  old value: the first REQ-001 attempt hit 900s while the agent installed
  dependencies and worked. A default that times out on ordinary work makes every
  first attempt a wasted one.

- **A failing `harness run` told you nothing you could act on.** The gate's full
  output — the assertion, the file, the line — was captured and then reduced to
  its first line by the report, so a failure read `Gate failed at: test command`
  and stopped there. With the worktree removed by default, there was nothing
  left to inspect either.

  The report now prints the tail of the gate output, where runners put the
  actual failure, and names the two flags that give more: `--format json` for
  everything, `--keep-worktrees` to reproduce it. Found by running REQ-002 and
  being unable to tell why it had failed.

- **`validate` scanned gitignored files.** The skip list is fixed and cannot
  know what a given project ignores, so a gitignored build directory containing
  `{{VAR}}` — documentation of the placeholder syntax, in this case — failed the
  gate with findings the project had already declared were not source.

  The scan now asks git what it ignores, and skips that as well as the fixed
  list. Best-effort: no git, no repository, or a git that errors falls back to
  the fixed list rather than refusing to scan, because a check that needs git
  to run is a worse failure than the one it prevents. A tracked file with the
  same placeholder is still reported — the fix narrows the scan, it does not
  weaken it.

- **`csda doctor` now names the installation it is running from**, and its
  version and path.

  Reported by a user whose `csda -v` kept printing 0.1.2 after installing "the
  latest". The tool was right — it _was_ 0.1.2, from a global install made
  months earlier. `npx create-spec-driven-app@latest` runs a temporary copy and
  never touches a global one, so the two answer different questions and nothing
  said so. Three minor versions behind, with no way to notice.

  Doctor distinguishes a global install, a project dependency, an npx cache copy
  and a local checkout, and prints the path. No network call: which version is
  newest is not doctor's business, and a lookup would break the offline and
  air-gapped modes the tool promises.

- **Doctor's Node check read `>= 20`** for a release after the floor moved to 22. It now reads the floor from `package.json` rather than repeating it — the
  same drift the floor guard exists to prevent, in the one file the guard did
  not cover.

## [0.5.0] — 2026-08-17

### Fixed

- **The gate could not run the scenario it was gating.** `test_cmd` was a fixed
  string with no substitution, and the gate runs _before_ `csda done` — so the
  requirement is still Draft and `validate --strict-tdd` does not demand its
  test either. Between them, `harness run` could mark a requirement Implemented
  with its scenario never executed.

  Verified rather than argued, with a requirement left unimplemented:
  `validate --strict-tdd` passed, the project's `verify` passed, and the
  scenario was undefined. Both gate steps green on work nobody did.

  The gate command now substitutes `{req}`, `{scenario}` and `{feature_file}`,
  so a project can write
  `test_cmd: "npm ci && npm run verify && npm run test:e2e -- {feature_file}"`.
  With that, the same no-op agent fails at the requirement's own scenario.

- **The harness blocked its own second run.** It archived each prompt into the
  _project_ directory, which left untracked files behind — and the harness
  refuses to start on a dirty tree. The archive now goes in the worktree, where
  `git add -A` commits it with the work, so the prompt arrives in the branch
  under review. That is what an audit copy was for.

- **A fresh worktree has no `node_modules`**, because it carries only what git
  tracks. Not a code change but the generated `harness.config.yaml` now says so
  and shows `npm ci &&` in front of the gate: the first real run lost an attempt
  to a 900-second timeout while the agent installed dependencies.

## [0.4.0] — 2026-08-17

### ⚠️ Breaking

- **The Node floor is 22.** `package.json` declares `>=22`, and CI tests 22 and
  24 across Linux, macOS and Windows — the floor and the current LTS, so a break
  at either end shows up.

  Node 20 left LTS maintenance in April 2026, so the matrix was testing against
  an unsupported runtime and proving nothing. An `npx` invocation that used to
  work and now refuses to run is breaking, whatever else this were called.

  Raised everywhere at once rather than only where it was noticed: the root
  `engines`, the three publishable packages (which still said `>=18`), every
  workflow's `setup-node`, the Docker image, the CI templates handed to users,
  and the prose in the README and the guides.

  **The policy is now written down**: the floor is a maintained LTS, and when
  one leaves maintenance the floor moves in the next release. See
  `docs/release-process.md`.

### Changed

- **`@cucumber/cucumber` 13.** It had been parked for a release because its
  `engines` wanted Node 22 while ours said 20 — the concrete cost of a stale
  floor. The BDD suite passes unchanged.

### Added

- **A test holds the floor in one piece.** It checks the root `engines`, every
  publishable package, each workflow, the CI matrix covering the floor itself,
  the Dockerfile, the templates generated for users, the prose in four guides,
  and that cucumber's own requirement is satisfied. Those had drifted before —
  the packages said 18 while the CLI needed 20 — and a floor only some places
  agree on is not a floor.

## [0.3.0] — 2026-08-17

### ⚠️ Breaking

- **`plan --json` and `report --json` now use camelCase inside `requirements`.**
  `0.2.0` announced the camelCase rename as a breaking change and applied it to
  the top-level keys only. The nested `requirements` array — the one array an
  agent actually iterates — kept `scenario_id`, `feature_file`,
  `technical_artifact`, `test_artifact`, `feature_exists`, `technical_exists`
  and `test_exists`. They are now `scenarioId`, `featureFile`,
  `technicalArtifact`, `testArtifact`, `featureExists`, `technicalExists` and
  `testExists`.

  Half-applied was the worst of the three options: the contract document said
  camelCase, the output disagreed, and nothing failed. The row objects keep
  snake_case internally — that is the matrix's own column vocabulary — so the
  rename happens at the emit boundary only.

  `summary` and `byCategory` are still keyed by the category enum
  (`NEEDS_IMPLEMENTATION` and friends). Those are values, not field names.

### Changed

- **One pack format, with `schemas/pack.schema.json` as its authority**
  ([ADR-0020](docs/specs/adr/0020-pack-format-standard.md)). The schema, the
  validator, the installer, `pack init` and every shipped pack had drifted into
  three descriptions that disagreed, and nothing compared them. The result:
  **all eleven curated packs failed to install**, `pack init` generated packs
  the installer refused, and `pack lint` called every one of them clean.

  - `outputs.features` is gone; `outputs.files` is the only output shape.
  - Domain invariants move from `rules` to a new **`business_rules`**. `rules`
    keeps its narrow meaning — how the pack renders. Two different ideas were
    sharing one key, and that collision is what broke installation.
  - A scenario now requires only what the installer needs: `id`,
    `requirement_id`, `target`, `template`, `feature`, `scenario`, `status`.
    `use_case`, `command`, `aggregate`, `events`, `technical_artifacts` and
    `test_artifact` are optional and validated when present, so a front-end
    pack no longer has to invent a command to satisfy a validator.
  - **`contracts` is a supported project type.** It was in the schema and in
    `pack init` while the installer rejected it outright.

  **No pack that ever installed stops installing.** Every change is a
  relaxation or an addition: the scenario rules got looser, `business_rules`
  and `contracts` are new, and `outputs.features` was never implemented by
  anything. Verified against eight packs authored outside this repository, all
  on `schema_version` 1.1.0 — every one still installs untouched. What needs
  migrating is the shape that never worked, and `pack lint` now names exactly
  what is wrong with it.

- **The CLI is called `csda` in every place it is a command.** The package
  ships two binaries — `create-spec-driven-app` and the `csda` alias — and the
  two were used interchangeably, so the same command appeared under different
  names depending on which guide or which `--help` you landed on. 92
  occurrences across 38 files now use the alias: usage strings, docblocks,
  guides, templates and the landing page.

  **Nothing about invocation changed.** Both binaries still work, and the
  bootstrap line is deliberately untouched: `npx create-spec-driven-app@latest`
  runs before anything is installed, at which point `csda` does not yet exist.
  npm links, the package name and file paths keep the long name too, as does
  `completion`, which registers both binaries on purpose.

  A guard scans the docs and sources so it cannot drift back.

### Added

- **`mobile` is a first-class `PROJECT_TYPE`**, and a pack flavour. Building a
  mobile app previously meant declaring `frontend` and setting the stack, so the
  type recorded in the generated project was untrue and the AI rules it
  inherited talked about responsive behaviour and route navigation.

  `templates/mobile/AI_RULES.md.tpl` is not a copy of the front-end one. It
  states as acceptance criteria the things a mobile app actually gets wrong:
  offline is a state rather than an error, the OS can kill the process at any
  moment, iOS/Android divergence is declared rather than assumed, a permission
  is a flow with a denial branch, deep links are cold entry points, and passing
  store review is part of done. The baseline scenario is a cold start that needs
  no network, not a request to `/`.

  A test pins all four places that list project types — `init`, the wizard,
  `pack init` and the JSON Schema enum — because a type accepted by one and
  refused by another is how `contracts` became scaffoldable and impossible to
  install.

- **`agent_profile` in `harness.config.yaml`**, resolved from
  `.harness/profiles.yaml`. A team commits the agent commands it uses — local,
  CI, a different vendor — and each environment picks one by name, instead of
  committing a single default somebody pays for by accident. An explicit
  `agent:` wins over a profile.

  It comes from a real pilot that was already configured this way: the file
  declared `agent_profile: local-claude` with a matching `profiles.yaml`, the
  CLI read neither, and `harness run` reported "No agent configured" while the
  config plainly declared one.

- **An unknown key in `harness.config.yaml` is now an error.** That silent
  shrug is what let the above go unnoticed. A key nobody reads is worse than a
  missing one, because the file looks configured.

- **Supply-chain documentation and a licence gate.** `docs/supply-chain.md`
  covers pack pinning, the content digest that catches a moved tag, GPG
  signing, and both air-gapped paths — `CSDA_OFFLINE=1` against the cache and
  `pack bundle` for a network that has never seen the pack. `CSDA_OFFLINE`
  appeared in no guide before, so a feature built for closed networks was
  invisible to anyone on one.

  A CycloneDX SBOM is generated on every push and retained 90 days, and
  `scripts/license_check.ts` fails the build on a licence outside an allow-list
  of permissive terms. Both come from `npm sbom` rather than a third-party
  generator — adding a dependency to document having none would be a poor trade.
  Available locally as `npm run sbom` and `npm run licenses`.

- **Pack drift is checked by default in generated CI.** `csda ci init` emits
  `validate --against-lock` for GitHub, GitLab, Azure and Jenkins, guarded on
  `.specops.lock` existing so a project without packs is unaffected.

  Signature verification stays opt-in. `require_signed_packs: true` as a default
  would fail every project installing a pack whose tags are unsigned, and a
  default that fails on correct usage teaches people to switch the check off.

- **Compatibility windows are enforced, not just described.** `pack.yaml`'s
  `schema_version` and `.specops.lock`'s `specops_version` were both written by
  the CLI and read by nothing, so a file from a newer version was accepted and
  then misread field by field. Both now fail up front, naming the versions and
  the upgrade command. Older files still load — only _newer than this CLI_ is
  refused.

- **`SECURITY.md`, `MAINTAINERS.md` and `CODEOWNERS`**, with private
  vulnerability reporting enabled so the policy points at a channel that
  exists. `main` is protected with required checks. Approving reviews are
  deliberately off while there is one maintainer — requiring one would make
  `main` unmergeable — and that exception is written down rather than left to
  look like an oversight.

- **Running the gate with no Node on the build agent** is documented in
  `docs/automation.md`: a pinned `ghcr.io/rsaglobaltech/csda` image as a GitLab
  job image or Jenkins docker agent, and the Maven plugin bound to the `verify`
  phase. The generated configs all call `npx`, which a Java shop's agent does
  not have — the reason the image and the plugins exist in the first place.

- **`csda harness init`** — scaffolds `harness.config.yaml` and
  `.harness/prompt-prefix.md`. The config was documented in the tutorial and
  named in `harness run`'s own error message long before anything created it,
  so every project hand-copied it out of a guide.

  It detects the gate from whichever build file is present (`package.json`,
  `pom.xml`, Gradle, Cargo, Go, Python) and **leaves `test_cmd` commented out
  when it cannot tell**. That absence is the point: `test_cmd` is an extra gate
  on top of the `validate --strict-tdd` the harness always runs, so an unset
  key is safe, while a placeholder like `echo "set this"` exits 0 and would let
  the harness mark requirements done without running a single test.

  `agent:` is left unset too. Which agent runs the loop is the operator's
  choice and their credentials, and a default in a committed file is a default
  somebody pays for by accident.

- **`pack lint` runs the installer's own validation.** "Lint passes" now means
  "this pack can be installed". It previously checked cross-references only, so
  a pack that could never be applied reported clean.
- **`pack init` produces an installable pack**, including the template files
  its `pack.yaml` declares. It used to write `pack.yaml` alone, so the pack it
  generated failed at the very next step it told you to run.
- **`--json` on `pack lint` and `specops diff`**, completing the agent
  contract. `specops diff` already had `--format json`; it now accepts `--json`
  and emits camelCase like everything else.
- **`parseYamlLite` understands inline flow sequences** (`[Invoice, Payment]`).
  The curated packs used them 54 times, and each one parsed as a literal string
  and then failed a cross-reference check against an aggregate nobody declared.
- **A test installs every pack in `packs/` into a scaffolded project.** Nothing
  exercised those packs before — not CI, not a test — which is why the drift
  went unnoticed for as long as it did.

- **`csda init --no-sample-req`**, implied by `--from-pack`. `init` seeds
  REQ-000 with a health scenario so a new project has one worked example; a
  domain pack installed afterwards brings its own requirements, often including
  its own health one, and `include_existing_rows` carries the starter forward
  beside them. The result was two requirements describing the same thing —
  found by dogfooding, where the studio app ended up with REQ-000 and the
  pack's REQ-015 both about deployment health.

  `--from-pack` knows a pack is coming and skips the starter. A plain `init`
  cannot know, so **`doctor` now reports the leftover** with the row to delete.
  It stays quiet when no pack is installed, and when the row has been filled in
  — an adapted REQ-000 belongs to the project, not to the scaffold.

- **`--json` on `report`, `fix` and `req list`.** Twelve commands now honour
  the agent contract, which is the figure `docs/agents.md` had been claiming.
  `report --json` is shorthand for `--format json --stdout`; `fix --json`
  requires `--yes` or `--dry-run`, because prompting an agent that never writes
  to stdin is a hang rather than a question.
- **`tests/unit/json-contract.test.ts`** — runs all twelve against a real
  scaffolded project and asserts one parseable document on stdout, a `status`
  array, and no snake_case field names at any depth.

### Fixed

- **Every harness prompt read "(none declared)".** `harness run` feeds the
  prompt builder by shelling out to `plan --format json`, so the camelCase
  rename above landed on one side of that seam only: the scenario, feature
  file and both artefacts came out blank, and no Gherkin was inlined. The
  builder now accepts both spellings, and a test scaffolds a project, asks the
  real CLI for its plan and feeds the first requirement to the real builder.

  It went unnoticed because the builder's unit fixture was written in the old
  vocabulary and pinned a shape `plan` no longer produces.

- **`init` plus a domain pack produced two requirements for the same thing.**
  The scaffold seeds REQ-000 with a health scenario; a pack installed afterwards
  brings its own, and `include_existing_rows` carried the starter forward beside
  it. `--from-pack` now skips the starter, and `doctor` reports the leftover for
  the plain `init` path — staying quiet when no pack is installed, and when the
  row has been filled in.

- **`req list --json` printed the human table and ignored the flag.** Worse
  than rejecting it: the caller believes it received a document. Empty matrix
  cells (`-`, `TBD`) now emit as `null` rather than as strings an agent would
  mistake for paths.

## [0.2.1] — 2026-08-16

### Fixed

- **The Docker image is built for arm64 as well as amd64.** `0.2.0` shipped
  amd64 only, so `docker run ghcr.io/rsaglobaltech/csda` — which the README
  tells people to use — failed on every Apple Silicon laptop and every ARM CI
  runner. The workflow needed QEMU alongside buildx to cross-build.

  The 0.2.0 image tag could not be rebuilt in place: re-running a workflow
  against an old tag checks out the workflow _as it was at that tag_, which did
  not yet have the fix. Hence a patch release rather than moving a published
  tag.

## [0.2.0] — 2026-08-16

Three months of work that never shipped. `0.1.4` went to npm in May and the
change lifecycle, SpecOps contribution loop, agent contract, artefact schemas
and brownfield onboarding have all landed since.

### ⚠️ Breaking

- **Command JSON output is camelCase throughout.** `plan`, `status`, `report`,
  `studio`, `pack infer` and `harness run` emitted `schema_version` and
  `project_dir` alongside nested camelCase keys — `studio` managed both in one
  document. ADR-0017 fixes camelCase, so they are normalised: `schemaVersion`,
  `projectDir`, `nextSteps`, `orphanFeatures`, `nextCommand`, `implementedPct`,
  `byCategory`, `needsTest`, `baselinePresent`.

  **On-disk formats are unaffected.** `pack.yaml` keeps `schema_version` and
  `.specops.lock` keeps `pack_id` and `specops_version` — those are file
  schemas, not command output, and renaming them would break every existing
  pack and lockfile.

  If you parse `plan --format json`, update those key names. The flag itself
  still works; `--json` is now accepted everywhere as the shorter spelling.

- **`csda --help` shows nine commands, not twenty-four.** (This entry said
  "eight, not twenty-one" until the numbers were counted in August 2026.) The
  full surface is
  behind `--help --all`, or set it as the default with
  `csda config set profile full`.

### Added

- **Change lifecycle** — `csda change new | list | show | status | validate | archive`. Modify a spec that already shipped through a reviewable delta.
  Archiving merges it into the spec tree, writes the traceability rows and
  materialises the feature files.
- **`csda change instructions <artifact>`** — the single context engine.
  Returns the template, the rules the validator enforces, the project's stack
  and what writing the artefact unblocks. `harness run` and the generated slash
  commands both consume it.
- **`csda agents init`** — slash commands and instruction files for Claude
  Code, Cursor, Copilot, Windsurf, Aider, Gemini, Cline and Codex, from one
  definition.
- **`csda onboard`** — reads an existing repository and proposes the
  capabilities its layout already implies, with the evidence for each.
- **`csda schema which | init | fork | validate`** — the artefact graph a
  change follows is now configurable. Ships `spec-driven` and `bdd-first`.
- **`csda update`** — three-way merges generated files after a CLI upgrade,
  preserving local edits and reporting conflicts rather than resolving them.
- **`csda init --from-pack <repo>@<tag>`** — scaffold and install a pinned pack
  in one step. An unpinned reference is refused.
- **`csda req`, `csda status`, `csda fix`, `csda studio`, `csda config`,
  `csda completion`** — the daily loop, recovered from an unmerged branch.
- **`specops diff --as-change`** — review a pack version bump as intent rather
  than as a file diff. **`specops contribute`** sends a local change back
  upstream. **`validate --against-lock`** fails CI on drift from the locked
  version.
- **`csda adopt`, `csda doctor`, `csda report`, `csda ci init`,
  `csda alm sync`** — brownfield adoption, diagnostics, an HTML coverage
  dashboard, CI gate generation for four providers, and Jira / Azure Boards
  synchronisation.
- **Maven and Gradle plugins**, an official Docker image, air-gapped pack
  bundles, pack integrity digests, and monorepo validation.
- **Language context** — `csda config set language es|pt`. Generated prose
  follows it; `SHALL`, `GIVEN`/`WHEN`/`THEN` and the section headings never do.
- **Language server** (`packages/lsp-spec-driven`) and an IntelliJ scaffold.
- **`docs/specs/agent-contract.md`** — generated from the source, with CI
  failing when it drifts.

### Fixed

- **`csda change archive` deleted user content.** It rebuilt `traceability.md`
  from its rows alone, discarding every other section of the file — the
  non-functional requirements, test inventories and notes — and reported
  success. It now replaces only the matrix table.
- **`validate` scanned `node_modules/`**, so any project with dependencies
  installed hit false placeholder findings from template libraries. It also
  flagged `.tpl` files, which are unrendered by definition. Both fixed, and the
  scan is now shared with `doctor`, which had drifted into reporting 64 false
  positives.
- **`DOCKER_SUPPORT=false` left an orphaned devcontainer** pointing at the
  `docker-compose.yml` that `init` had just deleted.
- **The coverage gate never enforced anything** — `c8` was missing
  `--check-coverage`, so the declared thresholds were decorative.
- **`doctor` reported every archived requirement as a stale matrix row**,
  because it compared against root `spec.md` alone and did not know about
  `docs/specs/capabilities/`.
- Windows CI ran unit tests only; it now runs the full suite. The Gradle plugin
  failed `validatePlugins` on Gradle 9. The Pages deploy had been broken since
  the TypeScript migration.

### Changed

- `docs/` is reorganised into task guides, none over 300 lines. The README is
  121 lines, down from 397. `docs/tutorial.md` deliberately stays long: it is
  one narrative, and splitting it would make it worse.
- `validate` diagnostics carry stable snake_case codes and a `fix`, and
  `--strict-tdd` emits one diagnostic per violation instead of a prose block.

## [0.1.4] — 2026-05-15

Harness prompt prefix, `harness prompt`, audit log, and the bootstrap document.

## [0.1.0-beta.1] — 2026-05-06

First tagged pre-release.
