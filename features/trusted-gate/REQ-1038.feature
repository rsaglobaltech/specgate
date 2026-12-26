@change:release-next-first
Feature: Nobody gets a version by default before it was tried

  @REQ-1038 @SCN-1038a
  Scenario: The trial fails
    Given a tag of a final version whose installed package does not answer
    When the release runs
    Then npm keeps its `latest`, and the jobs of GitHub Packages and Docker do not start

  @REQ-1038 @SCN-1038b
  Scenario: npm refuses the publish
    Given a tag whose publish to npm fails
    When the release runs
    Then neither the trial, nor `latest`, nor GitHub Packages, nor Docker runs

  @REQ-1038 @SCN-1038c
  Scenario: A release candidate
    Given the tag v1.13.0-rc.1
    When the release runs and the trial passes
    Then it is published under `next` on npm and GitHub Packages and by its version on Docker, and `latest` does not move
