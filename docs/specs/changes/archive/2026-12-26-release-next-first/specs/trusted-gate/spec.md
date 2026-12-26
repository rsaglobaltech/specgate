# Delta — trusted-gate

## MODIFIED Requirements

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

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-556.feature actor=Maintainer kind=functional -->

### Requirement: REQ-572 — A published version is installed and used

The system SHALL, after publishing a version to npm and before `latest` names it, install that exact version from the registry as a user would — once the registry serves it — check that the dist-tag it was published under names it, and run `specgate --version`, `sgate --version`, `specgate init --yes` and `specgate status --json` with it, failing the workflow when any of them fails.

#### Scenario: SCN-572a — The published package, installed

- GIVEN the publish workflow
- WHEN a version is published
- THEN a job after it installs that version from npm, checks its dist-tag, and runs `--version`, `init` and `status`, and the job that moves `latest` waits for it

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-572.feature actor=Maintainer kind=functional -->

## ADDED Requirements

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

<!-- specgate:trace status=Implemented actor=Maintainer kind=functional -->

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

<!-- specgate:trace status=Implemented actor=Maintainer kind=functional -->
