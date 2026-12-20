# Delta — quality

## ADDED Requirements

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

<!-- specgate:trace status=Implemented feature=features/quality/REQ-943.feature actor=Developer kind=functional -->

### Requirement: REQ-944 — Every image a preset writes has an exact version

The system SHALL write every image of a preset with an exact version tag — `maven:3.9.16-eclipse-temurin-<jdk>`, `gradle:9.9.4-jdk<jdk>`, `node:22.24.0` — so a laptop and CI run the same tools.

#### Scenario: SCN-944a — No image floats

- GIVEN a Maven, a Gradle and a Node project
- WHEN `specgate quality init --level strict` runs in each
- THEN every `image:` written names an exact version, never only a major one

<!-- specgate:trace status=Implemented feature=features/quality/REQ-944.feature actor=Developer kind=functional -->

### Requirement: REQ-945 — SonarQube's check runs in Docker unless told otherwise

The system SHALL run a check whose `run` is `builtin:sonar` with the docker runner when its `runner` is not set, since it needs Docker and nothing else.

#### Scenario: SCN-945a — builtin:sonar alone runs in Docker

- GIVEN a check with `run: builtin:sonar` and no runner
- WHEN the configuration is read
- THEN its runner is docker

<!-- specgate:trace status=Implemented feature=features/quality/REQ-945.feature actor=Developer kind=functional -->

### Requirement: REQ-946 — `config` sets a check's volumes

The system SHALL list `checks.<name>.volumes` in `specgate config keys` and let `config set` write it as a comma-separated list, refusing a value that is not named volumes as REQ-930 says.

#### Scenario: SCN-946a — Volumes are set, a host folder refused

- GIVEN a check named `coverage`
- WHEN `specgate config set checks.coverage.volumes specgate-m2:/root/.m2` runs, then with `/home/me:/data`
- THEN the first writes the list, the second is refused and changes nothing

<!-- specgate:trace status=Implemented feature=features/quality/REQ-946.feature actor=Developer kind=functional -->

### Requirement: REQ-947 — Kotlin classes are changed classes

The system SHALL expand `{changed_classes}` to the classes of changed files under `src/main/kotlin` as well as under `src/main/java`.

#### Scenario: SCN-947a — A Kotlin file is mutated

- GIVEN changed files src/main/java/com/shop/Order.java and src/main/kotlin/com/shop/Cart.kt
- WHEN `{changed_classes}` is expanded
- THEN it gives com.shop.Order and com.shop.Cart

<!-- specgate:trace status=Implemented feature=features/quality/REQ-947.feature actor=Developer kind=functional -->

## MODIFIED Requirements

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

<!-- specgate:trace actor=Developer feature=features/quality/REQ-225.feature kind=functional status=Implemented test=tests/unit/quality-presets.test.ts -->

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
