# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-995 — The tests that reach the change, by what knows it best

The system SHALL select the tests of what changed since the base by the first of these the project has: `test_cmd_affected`, when a person set it; the runner's own answer, where `test_cmd` runs Jest, Vitest or Nx; the imports of REQ-510, where it runs Mocha or `node --test`. It SHALL add the tests the matrix links to the touched requirements and the changed test files; SHALL select none that `test_cmd` would not run; and SHALL run the whole suite, saying why, when `test_cmd` is none of those, when REQ-511 or REQ-512 says so, when what changed is reached by a file the runner loads before every test — `setupFiles`, `setupFilesAfterEnv`, `globalSetup`, `--import` or `--require` —, or when more than 30 % of the suite's test files are selected.

> `jest --findRelatedTests`, `vitest related` and `nx affected` already know the aliases and the configuration of the project. But Jest leaves its setup files out of the answer: in Bitwarden a fault in a file its `test.setup.ts` reaches failed 262 of 262 test files, and Jest named 9.
> Maven and Gradle run the whole suite, as today: by modules, 97 % of the source files of RuoYi and 47 % of Spring Modulith reach more than 30 % of the tests.

#### Scenario: SCN-995a — Jest knows

- GIVEN a project whose `test_cmd` is `npx jest libs/common --ci`, with nothing else set, and a branch that changes one source file that two test files of `libs/common` and one of `libs/other` reach
- WHEN the Developer runs `specgate check`
- THEN those two test files run, and no other

#### Scenario: SCN-995b — What every test loads first

- GIVEN a Jest project whose `setupFilesAfterEnv` file imports `src/clock.ts` through another file, and one test file that imports it
- WHEN the Developer runs `specgate check` on a branch that changed `src/clock.ts`
- THEN the whole suite runs, and it says that every test loads that file

#### Scenario: SCN-995c — Shared code

- GIVEN a project of 10 test files, and a branch that changes a source file 4 of them reach
- WHEN the Developer runs `specgate check`
- THEN the whole suite runs, and it says that the change reaches 4 of 10 test files

#### Scenario: SCN-995d — A command it does not know

- GIVEN a project whose `test_cmd` is `./run-everything.sh`
- WHEN the Developer runs `specgate check` after a change
- THEN the whole suite runs

<!-- specgate:trace status=Draft actor=Developer kind=functional -->

### Requirement: REQ-996 — No change is closed without the whole suite

The system SHALL, on `specgate archive`, run the whole suite, all the scenarios, and the checks of `harness.config.yaml` of the stage `ci`, unless each passed before on the same code on that machine; SHALL refuse with `archive_suite_failed` when one fails, naming it; and SHALL, when the project has the configuration of an end-to-end runner — Playwright or Cypress — that none of its commands runs, say with `e2e_not_run` that those tests were not run and how to add them.

#### Scenario: SCN-996a — A failure the short runs did not see

- GIVEN an approved change whose requirements are Implemented, and a test of another requirement that fails and that no short run selected
- WHEN a person runs `specgate archive`
- THEN it refuses with `archive_suite_failed`, naming the test command, and the change stays open

#### Scenario: SCN-996b — It passed already

- GIVEN the same change with everything passing, and `specgate check --full` run on the same code
- WHEN a person runs `specgate archive`
- THEN the change is archived, and the test command did not run again

#### Scenario: SCN-996c — End-to-end tests nobody runs

- GIVEN a project with `playwright.config.ts` and no command that runs Playwright
- WHEN a person runs `specgate archive`
- THEN it warns with `e2e_not_run`, and the change is archived

<!-- specgate:trace status=Draft actor=Developer kind=functional -->

### Requirement: REQ-997 — A selection that missed a failure is not used again

The system SHALL, when the whole suite fails on the very code on which a selection had passed, say with `selection_missed` that the failure is one the selection did not run, and SHALL run the whole suite on that machine from then on, until a person runs `specgate check --affected`; and SHALL say how to make it so for everyone, with `test_selection: whole`.

#### Scenario: SCN-997a — Seen at the archive

- GIVEN a `specgate check` that passed with a selection, and no file changed since
- WHEN `specgate check --full` fails
- THEN it says `selection_missed`, and the next `specgate check` runs the whole suite

<!-- specgate:trace status=Draft actor=Developer kind=functional -->

### Requirement: REQ-998 — What a short run says is one line

The system SHALL say of a selection, outside `--json`, one line: how many test files ran of how many, why, and that the whole suite runs at the archive and in CI; and SHALL NOT list them, nor give an agent a new step or a new command to learn in the generated `AGENTS.md`, the skills or `specgate status --prompt`.

> The limit agreed is 3 % more of what an agent reads in the same work.

#### Scenario: SCN-998a — Forty of eight hundred

- GIVEN a change that selects 40 of 800 test files
- WHEN the Developer runs `specgate check`
- THEN one line says 40 of 800, and no test file is named

<!-- specgate:trace status=Draft actor=Agent kind=functional -->

## MODIFIED Requirements

### Requirement: REQ-510 — check --affected runs the tests of what the change touches

The system SHALL, with `specgate check --affected`, compare the project with its base — the one REQ-920 finds — counting the working tree's changes and its untracked files, and SHALL take as touched each requirement whose section in a spec file has a changed line or names its id on a changed line, whose feature file changed, or whose code or test file in the matrix changed; it SHALL run the test files the matrix links to the touched requirements, every changed test file, and, in JavaScript and TypeScript, each test file whose imports reach a changed file, by a relative path, a `paths` alias of `tsconfig.json` or the name of a package of the repository; and every `check --json` answer SHALL give `selection` with its `mode` (`affected` or `full`), its `reason`, the `base`, the `changed` files, the touched `requirements`, the `tests` it selected — at most 20, with their number in `tests_total` —, the `cached` ones it did not run again and the `command` it ran.

> Amended by affected-by-default: only relative imports were followed, and Bitwarden imports its libraries by alias.
> Amended by one-base-branch: the base is the one every other command uses (#619).

#### Scenario: SCN-510a — One requirement's code changed on a branch

- GIVEN a git project on `main` whose REQ-001 and REQ-002 each have a source file and a test file that name them, with `test_cmd` `node run-tests.js {files}`, and a branch where only REQ-001's source file changed
- WHEN a tool runs `specgate check --affected --json`
- THEN it exits 0, `selection.mode` is `affected`, `requirements` is `["REQ-001"]`, `tests` is REQ-001's test file alone, and the tests stage ran `node run-tests.js` with that one file

#### Scenario: SCN-510b — A test that imports through an alias

- GIVEN the project of SCN-510a, where a test of REQ-002 imports REQ-001's source file as `@shop/orders`, an alias of `tsconfig.json`
- WHEN a tool runs `specgate check --affected --json` on the branch where only that source file changed
- THEN `tests` has the test files of REQ-001 and of REQ-002

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-510.feature kind=functional status=Draft -->

### Requirement: REQ-514 — A machine runs what the change touches, and CI runs everything

The system SHALL, on `specgate check` with no flag and outside CI, run the tests REQ-995 selects; SHALL run the whole suite with `--full`, or with `test_selection: whole` in `harness.config.yaml`; and on `specgate check --ci`, even with `--affected`, SHALL run the whole suite, never read or write the result cache, and give the finding `affected_ignored_ci` when `--affected` was given.

> Amended by affected-by-default: the whole suite was the default, about 90 seconds after each change in Bitwarden.

#### Scenario: SCN-514a — --ci with --affected

- GIVEN the project of SCN-510a on its branch
- WHEN a tool runs `specgate check --ci --affected --json`
- THEN it ran the whole suite with `selection.mode` `full`, and has the finding `affected_ignored_ci` and no test file `cached`

#### Scenario: SCN-514b — The project asks for everything

- GIVEN the project of SCN-510a on its branch, with `test_selection: whole`
- WHEN the Developer runs `specgate check`
- THEN the whole suite runs

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-514.feature kind=functional status=Draft -->

### Requirement: REQ-515 — apply runs the tests that reach what it delivers

The system SHALL, when `specgate apply` runs the tests of one requirement or several, run the test files the matrix links to them and every other test REQ-995 selects for what changed since the base; SHALL run the whole suite when REQ-995 does; and SHALL fill `{files}` and `{req}` of `test_cmd_affected`, when it is set, as REQ-513 says.

> Amended by affected-by-default: with `test_cmd_affected`, only the requirement's own tests ran, and what the change broke elsewhere was not seen.

#### Scenario: SCN-515a — Nothing else reaches the code

- GIVEN the project of SCN-510a with REQ-001 Approved and `test_cmd_affected` `node run-tests.js {files}`
- WHEN a person runs `specgate apply REQ-001`
- THEN REQ-001 is Implemented and the tests that ran were REQ-001's test file alone

#### Scenario: SCN-515b — The delivery breaks another requirement

- GIVEN the same project, where REQ-002, delivered before, has a test that imports REQ-001's source file and now fails
- WHEN a person runs `specgate apply REQ-001`
- THEN REQ-002's test ran, REQ-001 is not Implemented, and the failure is shown

<!-- specgate:trace actor=Developer feature=features/trusted-gate/REQ-515.feature kind=functional status=Draft -->
