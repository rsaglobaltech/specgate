@change:release-with-token
Feature: npm publishes through trusted publishing, or with the stored token

  @REQ-556 @SCN-556a
  Scenario: The jobs that talk to npm are ready for OIDC
    Given the repository's `publish-npm.yml`
    When a maintainer reads the job that publishes and the job that moves `latest`
    Then each grants `id-token: write` and installs npm 11.21.0 or later before it talks to npm

  @REQ-556 @SCN-556b
  Scenario: Only two steps receive the stored token
    Given every workflow of the repository
    When a maintainer looks for `NPM_TOKEN`
    Then only `publish-npm.yml` reads it, in the step that publishes and in the step that moves `latest`
