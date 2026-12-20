Feature: SonarQube's credentials never reach a command line

  @REQ-931 @SCN-931a
  Scenario: The helper's arguments hold no credential
    Given a call to the local SonarQube with the login `admin:admin`
    When the helper process is prepared
    Then no argument contains `admin:admin`, and its standard input does
