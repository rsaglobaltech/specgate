# Delta — brief-cards

## ADDED Requirements

### Requirement: REQ-1014 — A workshop's boards are named wherever a change can start

The system SHALL name `specgate propose --from-model` in the help of `propose`, with what it takes and when to use it, and in the instructions an agent gets to draft from a plan; and `specgate propose --from-model --help` SHALL explain that command and not `brief import`.

> REQ-657 delivered the command and nothing named it: not the help, not a guide.

#### Scenario: SCN-1014a — Found in the help

- GIVEN a Developer with the boards of a workshop
- WHEN they run `specgate propose --help`
- THEN it names `specgate propose --from-model` with the boards or their folder, and lists a DDD workshop among the ways a change starts

#### Scenario: SCN-1014b — Its own help

- GIVEN a project
- WHEN the Developer runs `specgate propose --from-model --help`
- THEN it explains `specgate propose --from-model`, its `--agent` and the pages it leads to, and writes nothing

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-1015 — The boards by their folder, and by an agent

The system SHALL take, on `specgate propose --from-model` and `specgate brief import`, a folder in place of files, read the boards directly in it with the core context first, and name each file it left out because it is no board; and SHALL hand `--agent`, `--profile`, `--reserve` and `--brief` of `propose --from-model` to the draft it opens.

#### Scenario: SCN-1015a — A folder with something else in it

- GIVEN a folder with the claims workshop's five boards and a `package.json`
- WHEN the Developer runs `specgate propose --from-model` with the folder
- THEN the three contexts are imported, siniestros is drafted, and `package.json` is named as left out

#### Scenario: SCN-1015b — Drafted by an agent

- GIVEN the claims workshop's boards and an agent command
- WHEN the Developer runs `specgate propose --from-model` with the boards and `--agent`
- THEN that agent is called with the drafting guide of siniestros

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-1016 — Every answer of propose --from-model is readable

The system SHALL answer `specgate propose --from-model --json` with one document that holds the import and the draft; SHALL fail, in words and with `--json` as a document, when no board is given, a file does not exist, is not JSON or no file is a board, naming the file and writing nothing; and SHALL, when every context was already a module of the brief, say that the models were written again and name `specgate propose --from-brief` as the next step.

> Tried on 2026-12-24: with `--json` each of these errors was an internal stack trace, and a second import answered nothing at all.

#### Scenario: SCN-1016a — The import and the draft in one document

- GIVEN the claims workshop's boards
- WHEN the Developer runs `specgate propose --from-model` with them and `--json`
- THEN the document has the import with its contexts and the modules to draft next, and the draft of siniestros

#### Scenario: SCN-1016b — What is wrong, said

- GIVEN no file, a file that does not exist, a file that is not JSON, and a JSON file that is no board
- WHEN the Developer runs `specgate propose --from-model` with each, with `--json` and without
- THEN each fails with a code and a fix, naming the file, and the project is as it was

#### Scenario: SCN-1016c — The same boards again

- GIVEN the claims workshop imported and siniestros drafted
- WHEN the Developer runs `specgate propose --from-model` with the boards again, with `--json` and without
- THEN it says the models were written again and names `specgate propose --from-brief` as the next step, and the draft is untouched

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->
