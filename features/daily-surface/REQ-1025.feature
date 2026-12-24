@change:promises-kept
Feature: A folder with source files has code, whatever its build file

  @REQ-1025 @SCN-1025a
  Scenario: A Python project with requirements.txt
    Given a repository with `app.py` and a `requirements.txt`, and no `pyproject.toml`
    When `specgate init --yes` runs
    Then the folder is adopted in place, no other folder is created, and `AGENTS.md` states Python

  @REQ-1025 @SCN-1025b
  Scenario: Source files with no build file
    Given a repository with source files and no build file of any kind
    When `specgate init --yes` runs
    Then the folder is adopted in place, and `AGENTS.md` states the stack as `TBD` or the language recognised

  @REQ-1025 @SCN-1025c
  Scenario: A new project asked for
    Given the repository of SCN-1025a
    When `specgate init --yes --new --dry-run` runs
    Then it says it would create a new project

  @REQ-1025 @SCN-1025d
  Scenario: A folder with no code
    Given a folder with only a `README.md`
    When `specgate init --yes` runs
    Then it creates the project it creates today
