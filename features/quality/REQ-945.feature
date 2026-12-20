Feature: SonarQube's check runs in Docker unless told otherwise

  @REQ-945 @SCN-945a
  Scenario: builtin:sonar alone runs in Docker
    Given a check with `run: builtin:sonar` and no runner
    When the configuration is read
    Then its runner is docker
