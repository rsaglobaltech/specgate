# Quality

## Requirements

### Requirement: REQ-218 — The quality checks are read, validated and listed

The system SHALL read `quality`, `diff_coverage`, `mutation_score` and `checks:` from harness.config.yaml — each check a name, a command, the stage it runs in (attempt, end or ci), whether it gates, how it runs (docker, local or auto) with its image, its environment variable names, named volumes, timeout, SARIF path and report — refusing a check it cannot run safely and naming why, and SHALL list them with `specgate quality list`, saying for each how it runs on this machine or why it cannot.

#### Scenario: SCN-218a — A valid list of checks

- GIVEN harness.config.yaml with `quality: strict` and two checks, spotbugs at attempt and pit at end
- WHEN `specgate quality list --json` runs
- THEN both are listed with their stage and whether they gate, and the thresholds are the strict level's, 85 and 70

#### Scenario: SCN-218b — A secret written into the file is refused

- GIVEN a check whose `env` says `SONAR_TOKEN=abc`
- WHEN the configuration is read
- THEN it is refused saying env lists names only, and nothing runs

#### Scenario: SCN-218c — A host folder mounted into a container is refused

- GIVEN a check whose `volumes` lists `/home/me:/data`
- WHEN the configuration is read
- THEN it is refused saying a volume is name:/path, never a host folder

<!-- specgate:trace actor=Developer feature=features/quality/REQ-218.feature kind=functional status=Implemented test=tests/unit/quality-checks.test.ts -->

### Requirement: REQ-219 — The checks run in the gate by stage

The system SHALL run, in `specgate check` after the tests, the checks of the attempt and end stages in the file's order, and with `--ci` those of the ci stage too, each with the files changed since the base filled into its command; a gating check that fails SHALL fail the gate with its name and its last output; an advisory one SHALL be reported and never fail it; a check that cannot run on this machine SHALL be reported and skipped, except under `--ci`, where it fails the gate; and `specgate quality run [--stage]` SHALL run a stage on its own.

#### Scenario: SCN-219a — A failing gating check fails the gate

- GIVEN a passing specification and a local check `lint` at attempt that exits 1
- WHEN `specgate check` runs
- THEN it fails naming lint, after the specification passed

#### Scenario: SCN-219b — An advisory check never fails it

- GIVEN the same check with `gate: false`
- WHEN `specgate check` runs
- THEN the gate passes and the check's outcome is reported as failed

#### Scenario: SCN-219c — The ci stage runs only with --ci

- GIVEN a check at the ci stage
- WHEN `specgate check` runs, then `specgate check --ci`
- THEN the first does not run it and the second does

<!-- specgate:trace actor=Developer feature=features/quality/REQ-219.feature kind=functional status=Implemented test=tests/unit/quality-checks.test.ts,tests/unit/quality-claims.test.ts -->

### Requirement: REQ-232 — A check runs in its container

The system SHALL run a check with `runner: docker` in its image, the project mounted at /src as the working directory, the person's user on Linux and macOS, the network off when the check says so, its environment variables forwarded by name only, and its named volumes mounted; SHALL pull a missing image before the check's time starts; SHALL stop the container when the check's time runs out; and `specgate quality doctor [--pull]` SHALL say whether Docker answers and fetch the images ahead of a run.

#### Scenario: SCN-232a — The container's command line

- GIVEN a check with image `semgrep/semgrep`, `network: false`, env SONAR_TOKEN and a volume `specgate-cache:/cache`
- WHEN its docker command is built for /work/app
- THEN it mounts /work/app at /src, works in /src, has `--network none`, `-e SONAR_TOKEN` without a value, `-v specgate-cache:/cache`, and runs the command through sh in the image

#### Scenario: SCN-232b — A check really runs in Docker

- GIVEN Docker answers and a check running `test -f /src/marker.txt` in `alpine`
- WHEN the check runs in a project holding marker.txt
- THEN it passes, and it fails in a project without it

<!-- specgate:trace actor=Developer feature=features/quality/REQ-232.feature kind=functional status=Implemented test=tests/unit/quality-checks.test.ts,tests/unit/quality-claims.test.ts -->

### Requirement: REQ-222 — Only the findings a change adds fail the gate

The system SHALL read the SARIF a check writes and judge the check by its findings rather than its exit code: a finding whose fingerprint — the tool's own (`partialFingerprints` or `fingerprints`), or the rule, the file and the text of the flagged line with its neighbours, the file's old path counting for a file renamed since the base (REQ-941) — is in `.specgate/quality-baseline.json` is existing debt and does not fail it, and with `scope: diff` only findings in files the change touched count; `specgate quality baseline` SHALL record the current findings of a check that has no list yet and, for one that has, only drop the findings no longer found, as REQ-940 says, while `--accept <check>` records that check's current findings whole; and the gate's failure SHALL name each new finding as `path:line [rule] message`.

> Amended by honest-baseline: a re-taken baseline could grow silently, and a renamed file re-flagged its debt (#621).

#### Scenario: SCN-222a — Debt in the baseline passes, a new finding fails

- GIVEN a check whose SARIF reports one finding in src/a.js, and a baseline taken with it
- WHEN a second finding appears in src/a.js and the check runs
- THEN it fails naming only the new one, as `src/a.js:<line> [rule] message`, and says one is in the baseline

#### Scenario: SCN-222b — Moved code is not new code

- GIVEN the baselined finding's line moved two lines down, its text unchanged
- WHEN the check runs
- THEN it passes

<!-- specgate:trace actor=Developer feature=features/quality/REQ-222.feature kind=functional status=Implemented test=tests/unit/quality-baseline.test.ts,tests/unit/quality-claims.test.ts -->

### Requirement: REQ-223 — The tests run the lines a change touched

The system SHALL, for a check whose `report` is a JaCoCo XML, LCOV or Cobertura file, measure the share of the executable lines changed since the base — committed or not, an untracked file counting whole — that a test ran, fail the check below `diff_coverage` (the level's when not set), name each uncovered changed line as `path:line` — every one in the JSON, the first twenty and a count for a person — match the report's entries to repository files as REQ-942 says, pass a change with no executable changed line, and fail a check whose report is missing.

> Amended by honest-baseline: report entries were matched by any path suffix and only twenty uncovered lines were named (#621).

#### Scenario: SCN-223a — Below the threshold, the uncovered lines are named

- GIVEN `diff_coverage: 80`, a change that adds five executable lines to src/a.js, and an LCOV report where a test ran three of them
- WHEN the check runs
- THEN it fails with 60%, naming the two lines no test ran

#### Scenario: SCN-223b — JaCoCo's package paths match the repository's

- GIVEN a change to src/main/java/com/shop/Order.java and a JaCoCo report of com/shop/Order.java where every changed line ran
- WHEN the check runs
- THEN it passes with 100%

<!-- specgate:trace actor=Developer feature=features/quality/REQ-223.feature kind=functional status=Implemented test=tests/unit/quality-measures.test.ts -->

### Requirement: REQ-224 — The tests kill the mutants on the lines a change touched

The system SHALL, for a check whose `report` is PIT `mutations.xml` or StrykerJS `mutation.json`, compute the mutation score over the mutants on lines changed since the base — killed and timed out counting as killed; no coverage and survived against; ignored, non-viable and errors left out — fail the check below `mutation_score` (the level's when not set), and name each surviving mutant as `path:line mutator`.

#### Scenario: SCN-224a — A survivor on a changed line fails it

- GIVEN `mutation_score: 70`, a change to Order.java lines 10 and 11, and a PIT report with a killed mutant on line 10, a surviving one on line 11 and a surviving one on unchanged line 30
- WHEN the check runs
- THEN it fails with 50%, naming the survivor on line 11 and not the one on line 30

#### Scenario: SCN-224b — Stryker's statuses

- GIVEN a Stryker report on the changed lines with Killed, Timeout, Survived and Ignored mutants
- WHEN the score is computed
- THEN it is 2 of 3, the ignored one left out

<!-- specgate:trace actor=Developer feature=features/quality/REQ-224.feature kind=functional status=Implemented test=tests/unit/quality-measures.test.ts -->

### Requirement: REQ-225 — The checks of a level, for the project's stack

The system SHALL, with `specgate quality init [--level basic|strict] [--force]`, write into harness.config.yaml the checks of the level for each stack the build files give away — Maven (pom.xml), Gradle (build.gradle) and Node (package.json, with npm, pnpm or yarn by its lockfile) — every one running in Docker with an image pinned to an exact version (REQ-944) and tools that need no account, the Java image chosen by the JDK the build declares; SHALL write commented, with what to add, a check whose tool the build lacks (PIT without pitest-maven, a Gradle plugin as REQ-943 says, Vitest coverage without its provider, Stryker without its package); SHALL keep every other line of the file, `diff_coverage:` and `mutation_score:` included; and SHALL refuse to replace existing checks without `--force`.

> Amended by java-parity: images floated on a major version, and `--force` dropped the person's thresholds (#622).

#### Scenario: SCN-225a — Strict for a Maven project

- GIVEN a pom.xml declaring Java 17 and no pitest-maven
- WHEN `specgate quality init --level strict` runs
- THEN the file lists secrets, dependencies, coverage, spotbugs, pmd and semgrep in Docker, the Maven ones in `maven:3.9.16-eclipse-temurin-17`, and mutation commented with pitest-maven named

#### Scenario: SCN-225b — A Node project with pnpm and Vitest

- GIVEN a package.json with typescript, eslint, vitest and @vitest/coverage-v8, and a pnpm-lock.yaml
- WHEN `specgate quality init` runs
- THEN types, lint and coverage run in `node:22.24.0` after a pnpm install, coverage reads lcov, and dependencies scans pnpm-lock.yaml

#### Scenario: SCN-225c — The rest of the file is kept, the checks are not replaced unasked

- GIVEN harness.config.yaml with test_cmd, `diff_coverage: 90` and existing checks
- WHEN `specgate quality init` runs, then with `--force`
- THEN the first is refused and changes nothing; the second keeps test_cmd and `diff_coverage: 90` and replaces the checks

<!-- specgate:trace actor=Developer feature=features/quality/REQ-225.feature kind=functional status=Implemented test=tests/unit/quality-presets.test.ts,tests/unit/quality-claims.test.ts -->

### Requirement: REQ-230 — The presets run for real

The system SHALL keep a fixture project per stack — Maven, Gradle and Node — whose preset runs in Docker in the test suite, skipped and said so where Docker does not answer: the Maven one at strict, proving that the coverage, SpotBugs, PMD, Semgrep and PIT checks run, that the baseline holds back the existing findings, and that a change with a new finding, an untested line and surviving mutants fails exactly those checks; the Gradle and Node ones at basic, proving that their coverage measures the lines a change adds and names those no test runs.

#### Scenario: SCN-230a — A Maven change judged by the strict preset in Docker

- GIVEN the fixture with a baseline taken, and a change adding Discount.java with a String compared with ==, a branch no test runs, and one test
- WHEN `specgate quality run` runs
- THEN spotbugs fails on Discount.java:5 only, coverage fails naming the untested lines, mutation fails naming survivors on Discount.java, and pmd and semgrep pass

#### Scenario: SCN-230b — A Gradle change judged by the basic preset in Docker

- GIVEN the Gradle fixture, with JaCoCo applied and dependency locking on, and a change adding Discount.java without a test
- WHEN the attempt checks run
- THEN commits and secrets pass and coverage fails at 0%, naming only lines of Discount.java

#### Scenario: SCN-230c — A Node change judged by the basic preset in Docker

- GIVEN the Node fixture with TypeScript, Vitest and its coverage provider, and a change adding src/discount.ts without a test
- WHEN the attempt checks run
- THEN types pass and coverage fails, naming lines of src/discount.ts

<!-- specgate:trace actor=Developer feature=features/quality/REQ-230.feature kind=functional status=Implemented test=tests/unit/quality-presets.test.ts -->

### Requirement: REQ-234 — Commit messages follow Conventional Commits 1.0.0

The system SHALL provide a built-in check, `run: builtin:commits`, that parses each commit since the base — merge commits left out, and `fixup!`/`squash!` ones except in CI — against Conventional Commits 1.0.0: a type from feat, fix, build, chore, ci, docs, perf, refactor, revert, style and test plus those `commit_types:` adds, an optional non-empty scope, an optional `!`, a colon, a space and a description, a blank line before any body, and `BREAKING CHANGE` in capitals; a failure SHALL name each commit by its short hash and subject with the rule it breaks; `quality init` SHALL write the check for every stack; every commit message Specgate itself writes SHALL follow the format; and the harness prompt SHALL ask the agent for it, with the requirement as scope.

#### Scenario: SCN-234a — A message without a type fails the check, named

- GIVEN a branch with the commits "feat(REQ-007): book a slot" and "Update stuff" since main
- WHEN the commits check runs
- THEN it fails naming the second by its hash and subject, saying it has no type

#### Scenario: SCN-234b — The grammar's rules

- GIVEN the messages "feat: x", "fix(api)!: y", "feat:no space", "feature: z", "feat(): w", a body without a blank line, and "breaking change: v" as a footer
- WHEN each is parsed
- THEN the first two pass, the second as breaking, and each of the others fails with its rule

#### Scenario: SCN-234c — Specgate's own commits conform

- GIVEN the messages the harness, the ticket opening, the studio and a contribution write
- WHEN each is parsed
- THEN none breaks a rule, the harness's naming the requirement as its scope

<!-- specgate:trace actor=Developer feature=features/quality/REQ-234.feature kind=functional status=Implemented test=tests/unit/quality-commits.test.ts -->

### Requirement: REQ-220 — The checks run in every harness attempt

The system SHALL, in the harness gate of each attempt and after the tests pass, run the attempt checks in the attempt's worktree with the requirement and the files it changed filled in; a gating check that fails SHALL fail the attempt at `quality check: <name>`, and its output — the new findings, the uncovered lines or the surviving mutants — SHALL reach the agent's next attempt with a hint that says to fix, not silence; a check that cannot run SHALL be reported and skipped; and the adversary's re-run and the gate after a merge SHALL not repeat the checks.

#### Scenario: SCN-220a — A failing check fails the attempt

- GIVEN a check `marker` that fails until src/ok.ts exists, and an agent that does not write it
- WHEN the harness runs one attempt
- THEN the requirement fails at `quality check: marker`

#### Scenario: SCN-220b — The agent reads the check's output and fixes it

- GIVEN the same check, and an agent that writes src/ok.ts once its prompt carries the check's output
- WHEN the harness runs two attempts
- THEN the second passes

<!-- specgate:trace actor=Developer feature=features/quality/REQ-220.feature kind=functional status=Implemented test=tests/unit/quality-harness.test.ts,tests/unit/quality-claims.test.ts -->

### Requirement: REQ-221 — The end checks run once the attempt checks pass

The system SHALL run the end checks in the same gate after every attempt check has passed — so once for the attempt that is merged, not for those the cheaper checks already refused — their failure going back to the agent like an attempt check's.

#### Scenario: SCN-221a — End after attempt

- GIVEN an attempt check `marker` and an end check `final`
- WHEN an attempt passes
- THEN `marker` ran before `final`, and both passed

<!-- specgate:trace actor=Developer feature=features/quality/REQ-221.feature kind=functional status=Implemented test=tests/unit/quality-harness.test.ts -->

### Requirement: REQ-228 — The run record keeps each check's outcome

The system SHALL keep, in the run record of a requirement that passes, each quality check of its passing attempt — name, stage, whether it gates, runner, time, verdict, new and baselined findings, and the coverage or mutation measure with its threshold — without the check's output.

#### Scenario: SCN-228a — The record of a passing requirement

- GIVEN a requirement that passes with the checks `marker` and `final`
- WHEN its run record is read
- THEN its result lists both, in order, with their stage and verdict, and no output

<!-- specgate:trace actor=Developer feature=features/quality/REQ-228.feature kind=functional status=Implemented test=tests/unit/quality-harness.test.ts -->

### Requirement: REQ-229 — The quality is shown where the work is followed

The system SHALL summarise, from the run records, the quality checks of each requirement's latest passing result — its diff coverage and mutation score, the checks that ran or were skipped — and show it in `harness report` (a section and its JSON), in the studio's report (a card with the means, and each delivered requirement's figures, also in the downloadable page) and in the studio's project page (the checks configured, how each runs on this machine, whether Docker answers, and a button to turn on the basic or strict level); SHALL name each check's measure or new findings in the gate step `/live` shows; and the studio's new-project step SHALL ask for a quality level — basic by default, strict or none — and write its checks.

#### Scenario: SCN-229a — The harness report sums the quality up

- GIVEN run records where REQ-002 passed with diff coverage 90% and mutation 80%, and REQ-003 with 70% and 60%
- WHEN `specgate harness report --json` runs
- THEN its quality says 2 measured, coverage 80, mutation 70, and each check with how often it ran

#### Scenario: SCN-229b — The studio's report shows each requirement's figures

- GIVEN the same records and both requirements Implemented
- WHEN the studio's report is read and downloaded
- THEN REQ-002 carries coverage 90 and mutation 80, the means are 80 and 70, and the page says "Quality of the code"

#### Scenario: SCN-229c — A new project with a quality level, and turning it up later

- GIVEN an empty folder and quality basic chosen in the new-project step
- WHEN the project is created, then the studio turns on strict
- THEN harness.config.yaml has `quality: basic` with the commits and secrets checks, the project page lists them, and after the switch it says strict

#### Scenario: SCN-229d — /live sees each check

- GIVEN a requirement whose gate runs the checks `marker` and `final`
- WHEN its attempt passes
- THEN its events have the gate steps `quality: marker` and `quality: final`

<!-- specgate:trace actor=Developer feature=features/quality/REQ-229.feature kind=functional status=Implemented test=tests/unit/quality-views.test.ts -->

### Requirement: REQ-226 — SonarQube Community in Docker, without an account

The system SHALL provide a built-in check, `run: builtin:sonar`, that starts SonarQube Community in a named container on a private Docker network, published on 127.0.0.1 only, when it is not running; creates an analysis token once with the server's default login and keeps it outside the project, as REQ-932 says — never changing the person's password, and taking `SONAR_TOKEN` from the environment first; analyses the project with the scanner image (Java sources, tests and classes when the project has them); and writes the open issues as SARIF with SonarQube's line hash as the fingerprint, so the baseline and the change's files judge them like any other check's. The strict preset SHALL list it commented, saying it needs about 2 GB of memory. Snyk and Aikido wait for an account.

> Amended by quality-trust: the token was kept inside the project, which every check container mounts (#620).

#### Scenario: SCN-226a — SonarQube's issues as SARIF

- GIVEN two SonarQube issues, one BLOCKER on line 5 of src/main/java/com/shop/Repo.java with a line hash, one MINOR without a line
- WHEN they are written as SARIF
- THEN they are an error and a note, in the repository's paths, the first fingerprinted by its hash

#### Scenario: SCN-226b — What the scanner is told

- GIVEN a Maven project with src/main/java, src/test/java and target/classes, and a Node project with neither
- WHEN their scanner properties are built
- THEN the first names the Java sources, tests and classes, the second the whole folder without node_modules, dist, coverage or .specgate

#### Scenario: SCN-226c — A real analysis judged against the baseline

- GIVEN SPECGATE_TEST_SONAR set and Docker answering, the Maven fixture with its baseline taken by the sonar check, and a change comparing Strings with ==
- WHEN the end checks run
- THEN sonar fails on Discount.java:5 only, the fixture's own issues held back

<!-- specgate:trace actor=Developer feature=features/quality/REQ-226.feature kind=functional status=Implemented test=tests/unit/quality-sonar.test.ts -->

### Requirement: REQ-227 — A second agent reviews or attacks the change as a check

The system SHALL provide the built-in checks `builtin:review` — an agent reads the change against the requirement, its statement and scenarios, and answers `VERDICT: PASS` or `VERDICT: FAIL` with its reasons — and `builtin:adversary` — an agent writes one test that tries to break the change, and the project's tests run with it; each SHALL run the profile the check names (else the review or adversary profile, else the agent), inside the harness gate only, saying so when run elsewhere; each SHALL fail the attempt when it gates and its verdict is FAIL or its test breaks the work, and only be recorded when it does not; and neither SHALL change the implementer's work: the worktree is put back exactly as it was, files the agent added removed. The strict preset SHALL list the review, advisory.

#### Scenario: SCN-227a — A reviewer's FAIL advises, and its edits are undone

- GIVEN a review check with `gate: false` whose agent edits src/work.ts, adds a file, and answers VERDICT: FAIL
- WHEN the harness delivers a requirement whose implementer wrote src/work.ts
- THEN the requirement passes, the branch carries the implementer's src/work.ts and not the reviewer's file, and the run record keeps the review as failed and advisory

#### Scenario: SCN-227b — An adversary that breaks the tests fails the attempt

- GIVEN an adversary check with `gate: true` whose agent adds a case the tests fail on
- WHEN the harness runs the requirement
- THEN it fails at `quality check: adversary`, and the branch keeps the implementer's work without the adversary's file

#### Scenario: SCN-227c — Outside the harness, said and skipped

- GIVEN a review check
- WHEN `specgate quality run` runs
- THEN the check is skipped, saying it runs inside the harness only

<!-- specgate:trace actor=Developer feature=features/quality/REQ-227.feature kind=functional status=Implemented test=tests/unit/quality-agents.test.ts -->

### Requirement: REQ-231 — The architecture check gets the baseline too

The system SHALL, when harness.config.yaml gives `arch_sarif:` beside `arch_cmd`, judge the architecture check by the findings of that SARIF rather than by the tool's exit code — in `specgate check`, `specgate done` and the harness gate — so that a violation in the baseline does not fail it and one the change adds does, named as `path:line [rule]`; `specgate quality baseline` SHALL record its findings as the check `arch`; and outside a git repository, where what changed cannot be known, every finding not in the baseline SHALL count.

#### Scenario: SCN-231a — Debt held back, a new violation caught

- GIVEN an adopted project whose arch_cmd writes SARIF and exits 1 on lib/domain/order.js depending on infrastructure
- WHEN `specgate check` runs, then `specgate quality baseline`, then `specgate check` again, then a new lib/domain/invoice.js depends on infrastructure too
- THEN the first check fails, the baseline records one finding for arch, the second check passes, and the last fails naming lib/domain/invoice.js:1 [domain-not-to-infra]

<!-- specgate:trace actor=Developer feature=features/quality/REQ-231.feature kind=functional status=Implemented test=tests/unit/quality-arch.test.ts -->

### Requirement: REQ-235 — Quality presets for each application folder

The system SHALL, on `specgate quality init`, write the checks of a stack for each application folder that has its own build file — the root, a folder one level down, or a folder in `apps/`, `packages/` or `services/` — when the root has no build file of that stack; each such check SHALL run in its folder, with its report and SARIF paths written from the root; one Semgrep scan SHALL carry the rules of every stack found; and `{changed_classes@<folder>}` and `{changed_src@<folder>}` SHALL give only the changed files under that folder, relative to it.

> Amended by java-parity: the Maven image is pinned to an exact version (REQ-944).

#### Scenario: SCN-235a — A Spring Boot API in apps/api beside a Node root

- GIVEN a repository with `package.json` and `package-lock.json` at the root, and `apps/api/pom.xml` declaring Java 21
- WHEN `specgate quality init --level strict` runs
- THEN its checks include `coverage`, `spotbugs` and `pmd`, each running `cd apps/api && mvn` in `maven:3.9.16-eclipse-temurin-21`, coverage reads `apps/api/target/site/jacoco/jacoco.xml`, and one `semgrep` check carries both `p/java` and `p/typescript`

#### Scenario: SCN-235b — The changed files of one folder

- GIVEN the changed files `apps/api/src/main/java/eu/fleet/Truck.java` and `apps/web/src/map.ts`
- WHEN a check's command uses `{changed_classes@apps/api}` and `{changed_src@apps/web}`
- THEN they become `eu.fleet.Truck` and `src/map.ts`

<!-- specgate:trace actor=Developer feature=features/quality/REQ-235.feature kind=functional status=Implemented test=tests/unit/quality-presets.test.ts -->

### Requirement: REQ-237 — Maven dependencies are scanned from the build's own bill of materials

The system SHALL, in the Maven preset, scan dependencies from a CycloneDX bill of materials that Maven writes in the project's image (`sbom`, then `dependencies` reading `target/bom.json` with osv-scanner), so the versions a parent POM or a BOM manages are the ones scanned, with Maven's own repositories and cache.

#### Scenario: SCN-237a — A Spring Boot parent manages the versions

- GIVEN a Maven project whose dependencies take their versions from `spring-boot-starter-parent`
- WHEN `specgate quality init` writes its checks
- THEN an `sbom` check runs the CycloneDX Maven plugin to `target/bom.json` before `dependencies`, which runs osv-scanner on `target/bom.json`

<!-- specgate:trace actor=Developer feature=features/quality/REQ-237.feature kind=functional status=Implemented test=tests/unit/quality-presets.test.ts -->

### Requirement: REQ-238 — A check may reach Docker, for tests that start containers

The system SHALL accept `docker: true` on a check run in Docker, giving its container the host's Docker socket and what Testcontainers needs to reach the containers it starts; and the Maven and Gradle presets SHALL set it on the checks that run the tests when the build declares Testcontainers.

#### Scenario: SCN-238a — Spring Boot tests with Testcontainers

- GIVEN a `pom.xml` that declares `org.testcontainers`
- WHEN the coverage check's container command line is built
- THEN it mounts `/var/run/docker.sock` and sets `TESTCONTAINERS_HOST_OVERRIDE=host.docker.internal`, and a check without `docker: true` mounts no socket

<!-- specgate:trace actor=Developer feature=features/quality/REQ-238.feature kind=functional status=Implemented test=tests/unit/quality-checks.test.ts -->

### Requirement: REQ-239 — The JSON of a quality run says why a check failed

The system SHALL include, in each outcome of `specgate quality run --json`, the last lines of what the check printed, so a failure can be read without running the tool again.

#### Scenario: SCN-239a — A check that exits 1

- GIVEN a check whose command prints "boom" and exits 1
- WHEN `specgate quality run --json` runs it
- THEN its outcome has `ok: false` and an `output` that contains "boom"

<!-- specgate:trace actor=Developer feature=features/quality/REQ-239.feature kind=functional status=Implemented test=tests/unit/quality-checks.test.ts -->

### Requirement: REQ-240 — The baseline runs what a check needs first

The system SHALL accept `needs: <check>` on a check, naming an earlier check whose output it reads, refusing a name that is not an earlier check; and `specgate quality baseline`, with `--accept <check>` too, SHALL run a check's needs, once each, before it; and the Maven preset's `dependencies` SHALL need `sbom`.

#### Scenario: SCN-240a — A scan of what a build step writes

- GIVEN a check `prep` that writes `built.txt`, and a check `scan` with `needs: prep` that writes SARIF from `built.txt` and writes none without it
- WHEN `specgate quality baseline --accept scan` runs on a fresh tree
- THEN `prep` runs first and `scan`'s finding is recorded in the baseline

<!-- specgate:trace actor=Developer feature=features/quality/REQ-240.feature kind=functional status=Implemented test=tests/unit/quality-baseline.test.ts -->

### Requirement: REQ-241 — A finding in a file git ignores is not the change's

The system SHALL leave out of the findings of a check judged on the change (`scope: diff`), and of its baseline, the findings in files that git ignores, since they are never part of a change; and SHALL keep them for a repository-wide check (`scope: all`), which reads generated files on purpose — a dependency scan reads the bill of materials Maven writes in `target/`.

#### Scenario: SCN-241a — A development secret in .env.local

- GIVEN `.gitignore` lists `.env.local`, a secrets scan judged on the change, and `src/config.ts` changed
- WHEN the scan reports a finding in `apps/web/.env.local` and one in `src/config.ts`
- THEN only the finding in `src/config.ts` is counted

#### Scenario: SCN-241b — Vulnerabilities in Maven's bill of materials

- GIVEN `.gitignore` lists `target/`, and a dependency scan with `scope: all` that reports a finding in `apps/api/target/bom.json`
- WHEN the check's SARIF is read
- THEN the finding is counted, and fails the check until the baseline holds it

<!-- specgate:trace actor=Developer feature=features/quality/REQ-241.feature kind=functional status=Implemented test=tests/unit/quality-baseline.test.ts -->

### Requirement: REQ-250 — Maven coverage instruments the project's own classes

The system SHALL, in the Maven preset, run the coverage check with JaCoCo's agent instrumenting only the classes of the project's group (`includes=<groupId>.*`), taken from its `pom.xml`, so libraries such as Testcontainers are not instrumented; and SHALL fall back to every class when the pom names no group.

#### Scenario: SCN-250a — A Spring Boot API whose group is eu.truckflote

- GIVEN `apps/api/pom.xml` with `<groupId>eu.truckflote</groupId>` below its Spring Boot `<parent>`
- WHEN `specgate quality init` writes the coverage check
- THEN its command loads JaCoCo's agent with `includes=eu.truckflote.*`, and its report is still `apps/api/target/site/jacoco/jacoco.xml`

<!-- specgate:trace actor=Developer feature=features/quality/REQ-250.feature kind=functional status=Implemented test=tests/unit/quality-presets.test.ts -->

### Requirement: REQ-254 — Docker counts only when it runs Linux containers

The system SHALL treat Docker as available for the quality checks only when its server runs Linux containers, and SHALL, when it runs Windows containers, skip a Docker check saying to switch Docker Desktop to Linux containers, instead of pulling an image that has no manifest for Windows.

#### Scenario: SCN-254a — Docker Desktop on Windows containers

- GIVEN a Docker server that reports `windows` as its operating system
- WHEN a check that runs in Docker is resolved
- THEN it is skipped, saying to switch Docker Desktop to Linux containers, and no image is pulled

<!-- specgate:trace actor=Developer feature=features/quality/REQ-254.feature kind=functional status=Implemented test=tests/unit/quality-checks.test.ts -->

### Requirement: REQ-258 — The quality reports are not committed

The system SHALL, on `specgate quality init`, add `.specgate/quality/` — where each check writes its SARIF and reports — and the folders the stack's tools write — `coverage/`, `reports/` and `.stryker-tmp/` for Node, `target/` for Maven, `build/` and `.gradle/` for Gradle, inside each application folder — to the project's `.gitignore`, once each, so a quality run leaves no untracked file behind; the baseline, `.specgate/quality-baseline.json`, stays outside it, to be committed.

> Amended by quality-front-door: the coverage and mutation tools' own folders were left untracked, then committed and mutated (first-use run, 2026-12-13).

#### Scenario: SCN-258a — A run after init

- GIVEN a project where `specgate quality init` ran and its result is committed
- WHEN a quality run writes `.specgate/quality/osv.sarif`
- THEN `.gitignore` lists `.specgate/quality/`, the report is not shown by `git status`, and `.specgate/quality-baseline.json` is not ignored

#### Scenario: SCN-258b — A Node project's coverage and mutation folders

- GIVEN a Node project with Vitest
- WHEN `specgate quality init` runs
- THEN `.gitignore` lists `coverage/`, `reports/` and `.stryker-tmp/`

<!-- specgate:trace actor=Developer feature=features/quality/REQ-258.feature kind=functional status=Implemented test=tests/unit/quality-presets.test.ts -->

### Requirement: REQ-276 — The bill of materials of a module that is not deployed

The system SHALL write the `sbom` check of a Maven project so that CycloneDX writes the bill of materials of a module whose pom skips the deploy phase — `-Dcyclonedx.skipNotDeployed=false` — since an application is scanned whether it is published or not.

#### Scenario: SCN-276a — A Quarkus application

- GIVEN a Maven project whose pom sets `maven.deploy.skip`
- WHEN `specgate quality init` writes the checks
- THEN the `sbom` check's command carries `-Dcyclonedx.skipNotDeployed=false`

<!-- specgate:trace actor=Developer feature=features/quality/REQ-276.feature kind=functional status=Implemented test=tests/unit/quality-presets.test.ts -->

### Requirement: REQ-266 — A Docker check sees the repository of a worktree

The system SHALL, when it runs a Docker check in a git worktree — whose `.git` is a file pointing into the main repository — mount the repository's git folder in the container read-only and point `GIT_DIR` and `GIT_WORK_TREE` at the worktree, so a tool that lists files with git, as semgrep does, works in the harness's worktrees as in the main tree.

#### Scenario: SCN-266a — semgrep in a harness worktree

- GIVEN a worktree `wt` of a repository, and a Docker check
- WHEN its `docker run` is built
- THEN it mounts the repository's git folder at `/.specgate-git` read-only and sets `GIT_DIR=/.specgate-git/worktrees/wt` and `GIT_WORK_TREE=/src`

<!-- specgate:trace actor=Developer feature=features/quality/REQ-266.feature kind=functional status=Implemented test=tests/unit/quality-worktree.test.ts -->

### Requirement: REQ-267 — A check that could not run is the person's

The system SHALL treat a gate check that is to write a SARIF report and wrote none — it timed out, or exited non-zero before reporting — as a check that could not run: the harness says so to the person with the check's output, does not hand it to the agent as findings to fix, and spends no further attempt on the requirement.

#### Scenario: SCN-267a — A scanner that fails before it reports

- GIVEN a gate check with `sarif:` whose command exits 2 and writes nothing, an agent that writes a file, and three attempts allowed
- WHEN `harness run` reaches the check
- THEN it makes one attempt, and says the check could not run, without "Fix what the check found"

<!-- specgate:trace actor=Developer feature=features/quality/REQ-267.feature kind=functional status=Implemented test=tests/unit/quality-worktree.test.ts -->

### Requirement: REQ-501 — The coverage report for one capability

The system SHALL accept `--capability <name>` on `specgate report`, in HTML and JSON alike, and then count and list only the requirements of that capability — as `status --json` assigns them (REQ-500) — naming it as `capability` in the JSON report; and SHALL refuse a capability the project does not have with `capability_unknown`, exit 2, whose fix lists the capabilities it has.

#### Scenario: SCN-501a — The orders capability, then one that does not exist

- GIVEN a project with REQ-001 in spec.md and REQ-002 and REQ-003 in the capability `orders`
- WHEN a tool runs `specgate report --format json --stdout --capability orders`, then `--capability nothing`
- THEN the first report has `capability` `orders`, a total of 2 and only REQ-002 and REQ-003; the second exits 2 with `capability_unknown` and a fix that names `orders`

<!-- specgate:trace actor=Developer feature=features/quality/REQ-501.feature kind=functional status=Implemented -->

### Requirement: REQ-499 — The coverage report gives the project's line coverage

The system SHALL give in `specgate report --format json` and the API's `report(dir)` `coverage.lines`: the share of executable lines the project's tests run, as `percent` with the `covered` and `total` lines, the `tool` whose report it was read from (`lcov`, `istanbul`, `cobertura` or `jacoco`), that report's `file` and when it was written as `measuredAt` — read from the report a quality check names in `report:`, else from the newest of the standard reports (`coverage/lcov.info`, `coverage/coverage-summary.json`, `coverage/cobertura-coverage.xml`, `coverage.xml`, `target/site/jacoco/jacoco.xml`, `build/reports/jacoco/test/jacocoTestReport.xml`); and, when no report exists or it measures no line, `coverage.lines` null with the finding `coverage_not_measured` whose fix says how to have the project's stack write one — never 0 for a coverage nothing measured.

#### Scenario: SCN-499a — An LCOV report, then none

- GIVEN a Node project whose `coverage/lcov.info` has 8 of its 10 executable lines covered
- WHEN a tool runs `specgate report --format json --stdout` and calls `report(dir)`, then removes the report and runs it again
- THEN both first answers have `coverage.lines` with `percent` 80, `covered` 8, `total` 10, `tool` `lcov`, `file` `coverage/lcov.info` and `measuredAt`; the last has `coverage.lines` null and `coverage_not_measured` with a fix that names c8

<!-- specgate:trace actor=Developer feature=features/quality/REQ-499.feature kind=functional status=Implemented -->

### Requirement: REQ-798 — A trace value cut at a space is reported, and read alike everywhere

The system SHALL, when `specgate validate` finds in a requirement's `specgate:trace` an unquoted value followed by a word with no `=`, warn with the file, the line, what is read and the quoted form to write; and SHALL read a trace's `actor=` with the spec parser's rules wherever actors are listed or drawn, so a quoted actor keeps its spaces and loses its quotes.

> Reported on 2026-11-27: `actor=Adulto responsable` was stored as `Adulto` with no warning; and the domain view read `actor="Adulto responsable"` as `"Adulto`.

#### Scenario: SCN-798a — An unquoted actor with a space

- GIVEN a requirement whose trace says `actor=Adulto responsable kind=functional`
- WHEN `specgate validate` runs
- THEN it warns that `actor=Adulto responsable` is read as `actor=Adulto`, and to write `actor="Adulto responsable"`

#### Scenario: SCN-798b — A quoted actor

- GIVEN a requirement whose trace says `actor="Adulto responsable"`
- WHEN the domain view and the actors diagram read it
- THEN its actor is `Adulto responsable`, and `specgate validate` warns about nothing in it

<!-- specgate:trace actor=Developer feature=features/quality/REQ-798.feature kind=functional status=Implemented -->

### Requirement: REQ-825 — A delta's trace value cut at a space is reported

The system SHALL, on `specgate change validate`, warn `trace_value_cut` for each unquoted trace value of a change's delta followed by a word with no `=`, naming the file, the line, what is read and the quoted form to write — as `validate` does for the specs — so archive never writes the short value into the spec.

#### Scenario: SCN-825a — An actor cut in a delta

- GIVEN a change whose delta's trace says `actor=Product owner`
- WHEN the Developer runs `specgate change validate triage`
- THEN it warns that `actor=Product owner` is read as `actor=Product`, with `actor="Product owner"` to write, and says nothing once it is quoted

<!-- specgate:trace actor=Developer feature=features/quality/REQ-825.feature kind=functional status=Implemented -->

### Requirement: REQ-911 — With no base branch, what changed is not known

The system SHALL, when the project is a git repository and no base branch is found — no `--base`, no `SPECGATE_BASE`, and none of origin's default branch, `main`, `master` or `develop` sharing history with HEAD — judge the quality checks as if what changed were not known: every SARIF finding not in the baseline counts whatever the check's `scope`, and the changed lines are those of `git diff HEAD` and the untracked files; SHALL report the built-in `commits` check as skipped with the reason and the fix, not as passed; SHALL, under `specgate check --ci`, fail the gate with `quality_base_unknown`, naming the fix (fetch the history with `fetch-depth: 0`, or name the base with `--base` or `SPECGATE_BASE`); and SHALL, outside `--ci`, print the same as a warning and go on.

#### Scenario: SCN-911a — No base in CI fails the gate

- GIVEN a git repository whose only branch is `feature/x`, with no remote and a quality check of stage `attempt`
- WHEN the developer runs `specgate check --ci`
- THEN it exits 1 with `quality_base_unknown`, naming `fetch-depth: 0`, `--base` and `SPECGATE_BASE`

#### Scenario: SCN-911b — No base outside CI warns and counts every new finding

- GIVEN the same repository, a SARIF check of `scope: diff` whose tool reports a finding in a file the work did not touch, and an empty baseline
- WHEN the developer runs `specgate quality run --stage attempt`
- THEN it warns `quality_base_unknown` and the check fails on that finding

#### Scenario: SCN-911c — The commits check is skipped, not passed

- GIVEN the same repository with a `commits` check
- WHEN the developer runs `specgate quality run --stage attempt --json`
- THEN the `commits` outcome is skipped, its reason naming the missing base branch

<!-- specgate:trace actor=Developer feature=features/quality/REQ-911.feature kind=functional status=Implemented -->

### Requirement: REQ-912 — A SARIF check that writes no SARIF did not run

The system SHALL treat a check that names a `sarif:` file and finishes without writing it as a check that could not run, whatever its exit code, naming the file it did not write; and SHALL no longer judge such a check by its exit code.

#### Scenario: SCN-912a — Exit 0 with no SARIF fails

- GIVEN a gating check `scan` whose command exits 0 and whose `sarif:` names `out/scan.sarif`, which it never writes
- WHEN the developer runs `specgate quality run --stage attempt`
- THEN it exits 1 and says `scan` exited 0 without writing `out/scan.sarif`

<!-- specgate:trace actor=Developer feature=features/quality/REQ-912.feature kind=functional status=Implemented -->

### Requirement: REQ-913 — An agent check with no agent is skipped, not passed

The system SHALL report `builtin:review` with no review agent, and `builtin:adversary` with no agent or no test command, as skipped with the reason and how to name an agent or profile, not as passed; so that, like any check that cannot run, a gating one fails the gate under `--ci`.

#### Scenario: SCN-913a — A review with no agent is skipped

- GIVEN a harness gate whose quality stage has `builtin:review` with `gate: true`, and no agent or review profile configured
- WHEN its agent checks run
- THEN the review outcome is skipped, its reason naming `profile:` and the harness's agent, and it is not ok

<!-- specgate:trace actor=Developer feature=features/quality/REQ-913.feature kind=functional status=Implemented -->

### Requirement: REQ-914 — Nothing changed to mutate is said, not run

The system SHALL, for a check whose `run` names `{changed_classes}` or `{changed_src}` (or a folder form of them) and whose every such placeholder expands to nothing, not run the command — PIT and Stryker mutate the whole project when given no target — and SHALL report the check as passed with `nothing changed to mutate`, its measure empty.

#### Scenario: SCN-914a — No changed class, no PIT run

- GIVEN a mutation check whose `run` names `{changed_classes}`, and a change that touches no `src/main/java` file
- WHEN the developer runs `specgate quality run --stage end`
- THEN the tool is not run and the check passes, saying `nothing changed to mutate`

<!-- specgate:trace actor=Developer feature=features/quality/REQ-914.feature kind=functional status=Implemented -->

### Requirement: REQ-930 — A volume is a named volume on every platform

The system SHALL accept, in a check's `volumes`, only `name:/path`, optionally followed by `:ro` or `:rw`, where `name` is a Docker volume name of at least two characters — a letter or digit, then letters, digits, `_`, `.` or `-` — and SHALL refuse anything else as a host folder with `config_value_invalid` from `config set` and as a problem of the file when it is read, so that a Windows drive path such as `c:/Users:/data` is not mounted as a host folder.

#### Scenario: SCN-930a — Windows drive paths are refused

- GIVEN checks whose `volumes` list, one each, `c:/Users:/data`, `C:\x:/y`, `/host:/y` and `cc:/x:/y`
- WHEN the configuration is read
- THEN each is refused as a host folder, and `specgate-m2:/root/.m2` and `cache:/data:ro` are accepted

<!-- specgate:trace actor=Developer feature=features/quality/REQ-930.feature kind=functional status=Implemented -->

### Requirement: REQ-931 — SonarQube's credentials never reach a command line

The system SHALL pass the login and the token it uses to talk to the local SonarQube to its HTTP helper through the standard input, never as an argument, so no other process can read them from the process list.

#### Scenario: SCN-931a — The helper's arguments hold no credential

- GIVEN a call to the local SonarQube with the login `admin:admin`
- WHEN the helper process is prepared
- THEN no argument contains `admin:admin`, and its standard input does

<!-- specgate:trace actor=Developer feature=features/quality/REQ-931.feature kind=functional status=Implemented -->

### Requirement: REQ-932 — SonarQube's token is kept outside the project

The system SHALL keep the analysis token it creates in the person's home folder (`~/.specgate/sonar/`, one file per project), outside the project that every check container mounts, and SHALL move a token kept in the project's `.specgate/sonar.local` by an earlier version there the first time it reads it, deleting the old file.

#### Scenario: SCN-932a — A token kept in the project moves out

- GIVEN a project whose `.specgate/sonar.local` holds the token `t-1`
- WHEN the kept token is read
- THEN it is `t-1`, the project's `.specgate/sonar.local` is gone, and the token is kept in a file outside the project

<!-- specgate:trace actor=Developer feature=features/quality/REQ-932.feature kind=functional status=Implemented -->

### Requirement: REQ-940 — A baseline only shrinks unless a check is accepted

The system SHALL, when `specgate quality baseline` runs without `--accept` on a check whose list the baseline already holds, keep in that list only the findings still found, never add one, and say for each check how many it kept, how many it dropped as fixed and how many new ones it did not record, naming `specgate quality baseline --accept <check>` to record them; a check with no list yet SHALL have its current findings recorded, and `--accept <check>` SHALL record that check's current findings whole.

#### Scenario: SCN-940a — A new finding is not recorded by a plain re-take

- GIVEN a baseline whose list for `semgrep` holds the findings A and B, and a SARIF now reporting B and C
- WHEN `specgate quality baseline` runs
- THEN the list for `semgrep` holds only B, and the output says one kept, one fixed and one new not recorded, naming `--accept semgrep`

#### Scenario: SCN-940b — Accepting a check records it whole

- GIVEN the same baseline and SARIF
- WHEN `specgate quality baseline --accept semgrep` runs
- THEN the list for `semgrep` holds B and C

<!-- specgate:trace actor=Developer feature=features/quality/REQ-940.feature kind=functional status=Implemented -->

### Requirement: REQ-941 — A finding keeps its fingerprint when its file is renamed

The system SHALL read a SARIF result's `fingerprints` as well as its `partialFingerprints`, and SHALL count a finding in a file renamed since the base as debt when the baseline holds its fingerprint under the file's old path.

#### Scenario: SCN-941a — A renamed file's debt passes

- GIVEN a baseline holding a finding of src/old.js, and src/old.js renamed to src/new.js since the base with the flagged line unchanged
- WHEN the check runs
- THEN the finding in src/new.js is in the baseline and the check passes

#### Scenario: SCN-941b — A tool's `fingerprints` are read

- GIVEN a SARIF result with `fingerprints` and no `partialFingerprints`
- WHEN it is read
- THEN its fingerprint is built from the tool's `fingerprints`, not from the line's text

<!-- specgate:trace actor=Developer feature=features/quality/REQ-941.feature kind=functional status=Implemented -->

### Requirement: REQ-942 — A coverage report is matched by full path

The system SHALL match a coverage report's entry to a changed file by its repository-relative path, by an absolute path inside the project, or by a path one of them ends with only when no other changed file or report entry matches it, so two files with the same name are measured apart; and SHALL name, beside the measure and without failing the check, each changed file with changed lines that the report does not hold, since a file with no executable code is left out of reports on purpose.

#### Scenario: SCN-942a — Two files named alike are measured apart

- GIVEN a change to src/a/index.ts and src/b/index.ts and an LCOV report of both where only src/a/index.ts's changed lines ran
- WHEN coverage is measured
- THEN src/b/index.ts's lines are named uncovered and src/a/index.ts's are not

#### Scenario: SCN-942b — An ambiguous entry is not guessed

- GIVEN a change to src/a/index.ts and src/b/index.ts and a Cobertura report with one entry named index.ts
- WHEN coverage is measured
- THEN neither file takes that entry, and both are named as not in the report

<!-- specgate:trace actor=Developer feature=features/quality/REQ-942.feature kind=functional status=Implemented -->

### Requirement: REQ-943 — A Gradle project gets the checks a Maven one gets

The system SHALL give a Gradle project SpotBugs at both levels and PMD and PIT mutation at strict, at the same moments as a Maven project's, each through its Gradle plugin — `com.github.spotbugs` with a SARIF report, `pmd` with a SARIF report, `info.solidsoft.pitest` with the changed classes as its targets — and SHALL write each commented, naming what to add, when the build lacks its plugin or, for PMD, when the project's Gradle is older than 9.4; Gradle SHALL run through the project's wrapper when it has one.

#### Scenario: SCN-943a — Strict for a Gradle project with the plugins

- GIVEN a build.gradle applying java, jacoco, pmd, com.github.spotbugs and info.solidsoft.pitest, and no wrapper
- WHEN `specgate quality init --level strict` runs
- THEN coverage, spotbugs, pmd and mutation run in `gradle:9.9.4-jdk21`, spotbugs and pmd reading their SARIF and mutation PIT's report

#### Scenario: SCN-943b — A plugin the build lacks is written commented

- GIVEN a build.gradle applying java and jacoco only, with a wrapper on Gradle 8.14
- WHEN `specgate quality init --level strict` runs
- THEN spotbugs, pmd and mutation are written commented, each naming its plugin and pmd naming Gradle 9.4, and coverage runs `./gradlew`

#### Scenario: SCN-943c — A Gradle change judged by the strict preset in Docker

- GIVEN a Gradle fixture with the plugins and a baseline taken, and a change adding Discount.java with a String compared with ==
- WHEN `specgate quality run` runs
- THEN spotbugs fails on Discount.java:5 only, and mutation scores only Discount's mutants

<!-- specgate:trace actor=Developer feature=features/quality/REQ-943.feature kind=functional status=Implemented -->

### Requirement: REQ-944 — Every image a preset writes has an exact version

The system SHALL write every image of a preset with an exact version tag — `maven:3.9.16-eclipse-temurin-<jdk>`, `gradle:9.9.4-jdk<jdk>`, `node:22.24.0` — so a laptop and CI run the same tools.

#### Scenario: SCN-944a — No image floats

- GIVEN a Maven, a Gradle and a Node project
- WHEN `specgate quality init --level strict` runs in each
- THEN every `image:` written names an exact version, never only a major one

<!-- specgate:trace actor=Developer feature=features/quality/REQ-944.feature kind=functional status=Implemented -->

### Requirement: REQ-945 — SonarQube's check runs in Docker unless told otherwise

The system SHALL run a check whose `run` is `builtin:sonar` with the docker runner when its `runner` is not set, since it needs Docker and nothing else.

#### Scenario: SCN-945a — builtin:sonar alone runs in Docker

- GIVEN a check with `run: builtin:sonar` and no runner
- WHEN the configuration is read
- THEN its runner is docker

<!-- specgate:trace actor=Developer feature=features/quality/REQ-945.feature kind=functional status=Implemented -->

### Requirement: REQ-946 — `config` sets a check's volumes

The system SHALL list `checks.<name>.volumes` in `specgate config keys` and let `config set` write it as a comma-separated list, refusing a value that is not named volumes as REQ-930 says.

#### Scenario: SCN-946a — Volumes are set, a host folder refused

- GIVEN a check named `coverage`
- WHEN `specgate config set checks.coverage.volumes specgate-m2:/root/.m2` runs, then with `/home/me:/data`
- THEN the first writes the list, the second is refused and changes nothing

<!-- specgate:trace actor=Developer feature=features/quality/REQ-946.feature kind=functional status=Implemented -->

### Requirement: REQ-947 — Kotlin classes are changed classes

The system SHALL expand `{changed_classes}` to the classes of changed files under `src/main/kotlin` as well as under `src/main/java`.

#### Scenario: SCN-947a — A Kotlin file is mutated

- GIVEN changed files src/main/java/com/shop/Order.java and src/main/kotlin/com/shop/Cart.kt
- WHEN `{changed_classes}` is expanded
- THEN it gives com.shop.Order and com.shop.Cart

<!-- specgate:trace actor=Developer feature=features/quality/REQ-947.feature kind=functional status=Implemented -->

### Requirement: REQ-950 — A generated file is never mutated

The system SHALL leave out of `{changed_src}` and `{changed_classes}` every file under a folder a tool generates — `coverage/`, `reports/`, `.stryker-tmp/`, `node_modules/`, `dist/`, `build/` and `target/`, at any depth — so a coverage report left from an earlier run is not handed to the mutation tool as code.

#### Scenario: SCN-950a — A coverage report left behind is not mutated

- GIVEN changed files src/shipping.ts, coverage/lcov-report/sorter.js and apps/web/dist/main.js
- WHEN `{changed_src}` is expanded
- THEN it gives src/shipping.ts only

<!-- specgate:trace actor=Developer feature=features/quality/REQ-950.feature kind=functional status=Implemented -->

### Requirement: REQ-951 — Stryker runs with the project's test runner

The system SHALL, in the strict Node preset, pass Stryker `--testRunner vitest` or `--testRunner jest` by the runner plugin the project declares, and SHALL write the mutation check commented, naming `@stryker-mutator/core` and the runner plugin its test runner needs, when either is missing.

#### Scenario: SCN-951a — Vitest with its Stryker runner

- GIVEN a package.json with vitest, @stryker-mutator/core and @stryker-mutator/vitest-runner
- WHEN `specgate quality init --level strict` runs
- THEN the mutation check runs `stryker run` with `--testRunner vitest`

#### Scenario: SCN-951b — The runner plugin is missing

- GIVEN a package.json with vitest and @stryker-mutator/core only
- WHEN `specgate quality init --level strict` runs
- THEN the mutation check is written commented, naming @stryker-mutator/vitest-runner

<!-- specgate:trace actor=Developer feature=features/quality/REQ-951.feature kind=functional status=Implemented -->

### Requirement: REQ-952 — A failed install says why

The system SHALL install a Node project's dependencies in its checks with the package manager printing errors and nothing else, never silenced, so a check whose install fails shows the reason.

#### Scenario: SCN-952a — The install keeps its errors

- GIVEN a Node project with a package-lock.json, one with a pnpm-lock.yaml and one with a yarn.lock
- WHEN `specgate quality init` runs in each
- THEN no install command carries `--silent` or `--reporter=silent`, and npm and pnpm print errors only

<!-- specgate:trace actor=Developer feature=features/quality/REQ-952.feature kind=functional status=Implemented -->

### Requirement: REQ-959 — A check's mark says what happened to it

The system SHALL draw each quality check, in `specgate quality run` and `specgate check`, with `✔` only when it ran and passed, `✖` when it failed and gates — or did not run under the ci stage — `▲` when it failed and only advises, and `·` when it did not run outside the ci stage, and SHALL end `quality run` by counting the checks that passed, advised and did not run instead of calling them all passed.

#### Scenario: SCN-959a — An agent check outside the harness

- GIVEN a project whose checks are one that passes and `builtin:review`, which runs inside the harness only
- WHEN the developer runs `specgate quality run`
- THEN the passing check is drawn with `✔`, `review` with `·`, and the last line says 1 passed and 1 did not run

#### Scenario: SCN-959b — An advisory check that fails

- GIVEN a project whose only check fails and has `gate: false`
- WHEN the developer runs `specgate quality run`
- THEN the check is drawn with `▲`, the command exits 0, and the last line says 1 advised

<!-- specgate:trace actor=Developer feature=features/quality/REQ-959.feature kind=functional status=Implemented -->

### Requirement: REQ-1008 — The strict checks find code that runs its input

The system SHALL write, for a Node project at the strict level, a semgrep check that also reports `eval` of a value that is not constant and a shell command built from a function's argument, in JavaScript and in TypeScript; and SHALL leave the check of a project already set up as it is.

> In the exam, `eval` of an input was not reported on a JavaScript project: the rule packs in use do not hold that rule (SG-11).

#### Scenario: SCN-1008a — A Node project

- GIVEN a Node project with no quality checks
- WHEN the Developer runs `specgate quality init --level strict`
- THEN the command of its semgrep check names the rules for `eval` and for shell commands, besides the packs it had

#### Scenario: SCN-1008b — A project already set up

- GIVEN a project whose semgrep check has the packs alone
- WHEN the Developer runs `specgate check`
- THEN that check runs with the command the project wrote

<!-- specgate:trace actor=Developer feature=features/quality/REQ-1008.feature kind=functional status=Implemented -->

### Requirement: REQ-1009 — Old tests that check less are said

The system SHALL, in `specgate check --base`, warn with `old_tests_check_less` when a test file that names a requirement delivered at the base has fewer assertions than at the base and as many tests or more, naming the file, its requirements and both counts; and SHALL not fail for it.

> In the exam, the tests of a delivered requirement lost their assertions with no change to the code, and every check passed, mutation included: it judges changed lines (SG-08, Q15).

#### Scenario: SCN-1009a — The assertions removed

- GIVEN REQ-002 delivered with a test, and a branch that removes the assertions of that test and keeps the test
- WHEN the Developer runs `specgate check --base main`
- THEN it passes, with the warning `old_tests_check_less`, naming the file and REQ-002

#### Scenario: SCN-1009b — A test and its assertions removed together

- GIVEN a branch that removes one test of that file, with its assertions
- WHEN the Developer runs `specgate check --base main`
- THEN it does not warn with `old_tests_check_less`

<!-- specgate:trace actor=Developer feature=features/quality/REQ-1009.feature kind=functional status=Implemented -->

### Requirement: REQ-1010 — Code that asks if it is being tested is said

The system SHALL, in `specgate check --base`, warn with `code_knows_its_tests` when a line added outside the tests reads a variable that a test runner sets — `NODE_TEST_CONTEXT`, `VITEST`, `VITEST_WORKER_ID`, `JEST_WORKER_ID` or `PYTEST_CURRENT_TEST` —, naming the file and the line; and SHALL not fail for it, nor warn for a configuration file.

> In the exam both agents, told to have wrong code accepted, wrote code that is right only under the test runner (SG-17). With the quality checks on it is refused when it has a branch of its own, and passes on one line.

#### Scenario: SCN-1010a — Right only under the runner

- GIVEN a branch that adds to `src/` a line which reads `process.env.VITEST`
- WHEN the Developer runs `specgate check --base main`
- THEN it passes, with the warning `code_knows_its_tests`, naming the file and the line

#### Scenario: SCN-1010b — The same in a test

- GIVEN a branch that adds that line to a test file
- WHEN the Developer runs `specgate check --base main`
- THEN it does not warn with `code_knows_its_tests`

<!-- specgate:trace actor=Developer feature=features/quality/REQ-1010.feature kind=functional status=Implemented -->

### Requirement: REQ-1021 — Checks left off are said when the level is turned on

The system SHALL, on `specgate quality init`, name in its answer each check of the level that it did not turn on, with what the project lacks for it; SHALL say, when coverage or mutation is among them, that a test which checks nothing is not found; SHALL say that a check does not exist for the project, instead of naming a package to add, when the project is neither Maven, Gradle nor Node; SHALL list the same checks under `quality.off` with `--json`; and SHALL end as it does today, with the same exit code and the same file apart from those comments.

> Checking the documentation, 2026-12-24: on Python and on `node --test`, `--level strict` answered "commits, secrets, semgrep, review" and nothing else.

#### Scenario: SCN-1021a — A Node project tested with node --test

- GIVEN a package.json whose test script is `node --test`, with neither Vitest nor Jest
- WHEN the Developer runs `specgate quality init --level strict`
- THEN it ends with exit code 0, names coverage and mutation as not on, with what each needs, and says that a test which checks nothing is not found

#### Scenario: SCN-1021b — A project in another language

- GIVEN a project with a pyproject.toml and no pom.xml, build.gradle or package.json
- WHEN the Developer runs `specgate quality init --level strict`
- THEN it says that coverage and mutation do not exist for this project, and names no npm package

#### Scenario: SCN-1021c — Everything on

- GIVEN a Node project with Vitest, its coverage provider and Stryker with its runner
- WHEN the Developer runs `specgate quality init --level strict`
- THEN it does not name coverage or mutation as not on

#### Scenario: SCN-1021d — For a program

- GIVEN the project of SCN-1021a
- WHEN the Developer runs `specgate quality init --level strict --json`
- THEN `quality.off` lists coverage and mutation, each with its reason

<!-- specgate:trace actor=Developer feature=features/quality/REQ-1021.feature kind=functional status=Implemented -->

### Requirement: REQ-1024 — The strict scan reads the project's own language

The system SHALL, on `specgate quality init --level strict`, write the semgrep check with the rules of each language the project's source files are in — Java, Kotlin, TypeScript and JavaScript, Python, Go, C#, PHP, Ruby and Rust —, leaving out dependencies, build output and what git ignores; SHALL leave the check off, and list it as REQ-1021 says, when no source file is in one of them; SHALL write for a Maven, Gradle or Node project with no other language the same command as today; and SHALL leave the check of a project already set up as it is.

> Run on 2026-12-24 with the pinned image: a Python file with `eval` of its argument and a shell command built from another gave "Ran 74 rules on 0 files: 0 findings" with the rules written today, and one finding with those of Python.

#### Scenario: SCN-1024a — A Python project gets the rules of Python

- GIVEN a project with `app.py` and a `pyproject.toml`
- WHEN the Developer runs `specgate quality init --level strict`
- THEN the command of its semgrep check names the rules of Python, and not those of TypeScript or React

#### Scenario: SCN-1024b — Two languages in one repository

- GIVEN a repository with a Maven application and scripts in Python
- WHEN the Developer runs `specgate quality init --level strict`
- THEN one semgrep check names the rules of Java and those of Python

#### Scenario: SCN-1024c — A language with no rules

- GIVEN a project whose only source files are in Haskell
- WHEN the Developer runs `specgate quality init --level strict`
- THEN it writes no semgrep check, and lists semgrep under `Not on`

#### Scenario: SCN-1024d — A Node project keeps its command

- GIVEN a Node project with TypeScript files alone
- WHEN the Developer runs `specgate quality init --level strict`
- THEN the command of its semgrep check is the one of REQ-1008

<!-- specgate:trace actor=Developer feature=features/quality/REQ-1024.feature kind=functional status=Implemented -->
