# Delta — quality

## ADDED Requirements

### Requirement: REQ-1024 — The strict scan reads the project's own language

The system SHALL, on `specgate quality init --level strict`, write the semgrep check with the rules of each language the project's source files are in — Java, Kotlin, TypeScript and JavaScript, Python, Go, C#, PHP, Ruby and Rust —, leaving out dependencies, build output and what git ignores; SHALL leave the check off, and list it as REQ-1021 says, when no source file is in one of them; SHALL write for a Maven, Gradle or Node project with no other language the same command as today; and SHALL leave the check of a project already set up as it is.

> Run on 2026-12-24 with the pinned image: a Python file with `eval` of its argument and a shell command built from another gave "Ran 74 rules on 0 files: 0 findings" with the rules written today, and one finding with those of Python.

#### Scenario: SCN-1024a — A Python project gets the rules of Python

- GIVEN a project with `app.py` and a `pyproject.toml`
- WHEN the Developer runs `specgate quality init --level strict`
- THEN the command of its semgrep check names the rules of Python, and not those of TypeScript or React

#### Scenario: SCN-1024b — Two languages in one repository

- GIVEN a repository with a Maven application and scripts in Python
- WHEN the Developer runs `specgate quality init --level strict`
- THEN one semgrep check names the rules of Java and those of Python

#### Scenario: SCN-1024c — A language with no rules

- GIVEN a project whose only source files are in Haskell
- WHEN the Developer runs `specgate quality init --level strict`
- THEN it writes no semgrep check, and lists semgrep under `Not on`

#### Scenario: SCN-1024d — A Node project keeps its command

- GIVEN a Node project with TypeScript files alone
- WHEN the Developer runs `specgate quality init --level strict`
- THEN the command of its semgrep check is the one of REQ-1008

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->
