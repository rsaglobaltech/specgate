@change:promises-kept
Feature: The strict scan reads the project's own language

  @REQ-1024 @SCN-1024a
  Scenario: A Python project gets the rules of Python
    Given a project with `app.py` and a `pyproject.toml`
    When the Developer runs `specgate quality init --level strict`
    Then the command of its semgrep check names the rules of Python, and not those of TypeScript or React

  @REQ-1024 @SCN-1024b
  Scenario: Two languages in one repository
    Given a repository with a Maven application and scripts in Python
    When the Developer runs `specgate quality init --level strict`
    Then one semgrep check names the rules of Java and those of Python

  @REQ-1024 @SCN-1024c
  Scenario: A language with no rules
    Given a project whose only source files are in Haskell
    When the Developer runs `specgate quality init --level strict`
    Then it writes no semgrep check, and lists semgrep under `Not on`

  @REQ-1024 @SCN-1024d
  Scenario: A Node project keeps its command
    Given a Node project with TypeScript files alone
    When the Developer runs `specgate quality init --level strict`
    Then the command of its semgrep check is the one of REQ-1008
