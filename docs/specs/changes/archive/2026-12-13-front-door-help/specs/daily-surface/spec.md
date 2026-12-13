# Delta — daily-surface

## MODIFIED Requirements

### Requirement: REQ-107 — The default help shows four verbs

The system SHALL show, in `specgate --help`, only `init` and then `new` under "Start here",
`propose`, `apply`, `status` and `archive` under "Every day" in that order, and
`check` under "CI", and SHALL name `specgate --help --all` as the place for
every other command.

> Amended by front-door-help: the Start page and the README write the first requirement of an adopted project with `new`, which the default help did not show (first-use run, 2026-12-13).

#### Scenario: SCN-107a — A new developer reads the help

- GIVEN a project initialised with `specgate init --yes`
- WHEN the developer runs `specgate --help`
- THEN the developer sees exactly 7 commands: `init`, `new`; `propose`, `apply`, `status`, `archive`; `check`
- AND a last line naming `specgate --help --all`
- AND `specgate --help --all` still lists `draft`, `done`, `change` and every other command

<!-- specgate:trace status=Implemented feature=features/daily-surface/REQ-107.feature actor=Developer kind=functional -->
