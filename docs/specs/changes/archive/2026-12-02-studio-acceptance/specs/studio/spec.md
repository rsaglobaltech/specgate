# Delta — studio

## ADDED Requirements

### Requirement: REQ-844 — A change's acceptance tests are sealed in the studio

The system SHALL show in the studio's Changes, for an open change that lists acceptance tests in its `acceptance-tests.md`, each listed file with the scenarios it proves and whether it is sealed, changed since its seal, or not sealed; SHALL let a person approve and seal them there, under the rules of `specgate change approve <id> --layer acceptance` (REQ-757) and only from a page that names its origin (REQ-206); and SHALL then run them once in the background, the studio answering meanwhile, and show whether they pass and, when they fail, the lines that say why (REQ-794).

#### Scenario: SCN-844a — Sealed from the page

- GIVEN export-csv approved, whose `acceptance-tests.md` lists `tests/acceptance/export.spec.ts — SCN-120a`, not sealed
- WHEN a person opens it in Changes and seals its acceptance from the page
- THEN Changes showed the file with SCN-120a as not sealed, and now the change's approvals hold the layer `acceptance` with the file's sha256, and the file shows as sealed

#### Scenario: SCN-844b — Changed since its seal

- GIVEN export-csv with `tests/acceptance/export.spec.ts` sealed
- WHEN one byte of the file changes and Changes is read
- THEN the file shows as changed since its seal, and sealing again is offered

#### Scenario: SCN-844c — The first run, in the background

- GIVEN `acceptance_cmd` set, and a sealed test that loads `../../../src/fees.js` from two folders deep
- WHEN its acceptance is sealed in the studio
- THEN the studio answers while the tests run, and then shows they ran once and failed, with `Cannot find module '../../../src/fees.js'`

#### Scenario: SCN-844d — Not before the change is approved

- GIVEN export-csv not approved yet, with its acceptance tests listed
- WHEN Changes is read
- THEN the files are listed, sealing is not offered, and the page says the change is approved first

<!-- specgate:trace status=Implemented feature=features/studio/REQ-844.feature actor=Developer kind=functional -->
