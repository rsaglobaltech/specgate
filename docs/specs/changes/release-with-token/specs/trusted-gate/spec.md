# Delta — trusted-gate

## MODIFIED Requirements

### Requirement: REQ-556 — npm publishes through trusted publishing, or with the stored token

The system SHALL publish to npm and move its dist-tags only from `publish-npm.yml`, with `id-token: write` and npm 11.21.0 or later, so that npm can authenticate both through trusted publishing (OIDC) when the package's trusted publisher names this repository and that workflow and allows `npm publish` and `npm dist-tag`; SHALL give the stored `NPM_TOKEN` to the step that publishes and to the step that moves `latest`, for a package whose trusted publisher is not set, and to no other step or workflow; and `docs/release-process.md` SHALL describe both ways, configuring the trusted publisher with both permissions, and deleting the token after the first release without it.

#### Scenario: SCN-556a — The jobs that talk to npm are ready for OIDC

- GIVEN the repository's `publish-npm.yml`
- WHEN a maintainer reads the job that publishes and the job that moves `latest`
- THEN each grants `id-token: write` and installs npm 11.21.0 or later before it talks to npm

#### Scenario: SCN-556b — Only two steps receive the stored token

- GIVEN every workflow of the repository
- WHEN a maintainer looks for `NPM_TOKEN`
- THEN only `publish-npm.yml` reads it, in the step that publishes and in the step that moves `latest`

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-556.feature actor=Maintainer kind=functional -->
