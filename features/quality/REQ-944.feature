Feature: Every image a preset writes has an exact version

  @REQ-944 @SCN-944a
  Scenario: No image floats
    Given a Maven, a Gradle and a Node project
    When `specgate quality init --level strict` runs in each
    Then every `image:` written names an exact version, never only a major one
