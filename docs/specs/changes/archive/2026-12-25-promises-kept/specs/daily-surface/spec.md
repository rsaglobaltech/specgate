# Delta — daily-surface

## ADDED Requirements

### Requirement: REQ-1025 — A folder with source files has code, whatever its build file

The system SHALL take a folder as one that already has code, for REQ-249, when it holds a build file it knows, a `requirements.txt`, a `setup.py`, a `composer.json` or a `Gemfile`, or a source file outside the folders of dependencies and build output; SHALL then adopt it in place on `specgate init`, with `--yes` too; SHALL state in the header of `AGENTS.md` the language it recognises, and `TBD` when it recognises none; and SHALL create a new project there only with a flag that asks for one.

> Reproduced on 2026-12-24: with `app.py`, tests and a `requirements.txt`, `init --yes` wrote `my-spec-driven-app/`, on Java 21 and Spring Boot, inside the project.

#### Scenario: SCN-1025a — A Python project with requirements.txt

- GIVEN a repository with `app.py` and a `requirements.txt`, and no `pyproject.toml`
- WHEN `specgate init --yes` runs
- THEN the folder is adopted in place, no other folder is created, and `AGENTS.md` states Python

#### Scenario: SCN-1025b — Source files with no build file

- GIVEN a repository with source files and no build file of any kind
- WHEN `specgate init --yes` runs
- THEN the folder is adopted in place, and `AGENTS.md` states the stack as `TBD` or the language recognised

#### Scenario: SCN-1025c — A new project asked for

- GIVEN the repository of SCN-1025a
- WHEN `specgate init --yes --new --dry-run` runs
- THEN it says it would create a new project

#### Scenario: SCN-1025d — A folder with no code

- GIVEN a folder with only a `README.md`
- WHEN `specgate init --yes` runs
- THEN it creates the project it creates today

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->
