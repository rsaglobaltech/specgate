Feature: SonarQube's token is kept outside the project

  @REQ-932 @SCN-932a
  Scenario: A token kept in the project moves out
    Given a project whose `.specgate/sonar.local` holds the token `t-1`
    When the kept token is read
    Then it is `t-1`, the project's `.specgate/sonar.local` is gone, and the token is kept in a file outside the project
