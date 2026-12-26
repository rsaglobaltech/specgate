@change:new-site
Feature: The landing page says nothing the repository does not

  @REQ-1032 @SCN-1032a
  Scenario: A command that does not exist
    Given a landing page that names `specgate prove`
    When the tests of the site run
    Then they fail, naming the page and the command

  @REQ-1032 @SCN-1032b
  Scenario: A project's figures
    Given the projects page, where FinCore has 59 of 60 requirements delivered
    When the landing page says another number
    Then the tests of the site fail, naming the project

  @REQ-1032 @SCN-1032c
  Scenario: A result says its version
    Given the landing page as published
    When a reader finds a result of an exam or of the attempts to deceive Specgate
    Then the page says which version or build it was measured on
