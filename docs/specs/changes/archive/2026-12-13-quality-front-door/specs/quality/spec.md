# Delta — quality

## ADDED Requirements

### Requirement: REQ-950 — A generated file is never mutated

The system SHALL leave out of `{changed_src}` and `{changed_classes}` every file under a folder a tool generates — `coverage/`, `reports/`, `.stryker-tmp/`, `node_modules/`, `dist/`, `build/` and `target/`, at any depth — so a coverage report left from an earlier run is not handed to the mutation tool as code.

#### Scenario: SCN-950a — A coverage report left behind is not mutated

- GIVEN changed files src/shipping.ts, coverage/lcov-report/sorter.js and apps/web/dist/main.js
- WHEN `{changed_src}` is expanded
- THEN it gives src/shipping.ts only

<!-- specgate:trace status=Implemented feature=features/quality/REQ-950.feature actor=Developer kind=functional -->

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

<!-- specgate:trace status=Implemented feature=features/quality/REQ-951.feature actor=Developer kind=functional -->

### Requirement: REQ-952 — A failed install says why

The system SHALL install a Node project's dependencies in its checks with the package manager printing errors and nothing else, never silenced, so a check whose install fails shows the reason.

#### Scenario: SCN-952a — The install keeps its errors

- GIVEN a Node project with a package-lock.json, one with a pnpm-lock.yaml and one with a yarn.lock
- WHEN `specgate quality init` runs in each
- THEN no install command carries `--silent` or `--reporter=silent`, and npm and pnpm print errors only

<!-- specgate:trace status=Implemented feature=features/quality/REQ-952.feature actor=Developer kind=functional -->

## MODIFIED Requirements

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

<!-- specgate:trace status=Implemented feature=features/quality/REQ-258.feature test=tests/unit/quality-presets.test.ts actor=Developer kind=functional -->
