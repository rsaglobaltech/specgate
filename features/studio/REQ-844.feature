Feature: A change's acceptance tests are sealed in the studio

  @REQ-844 @SCN-844a
  Scenario: Sealed from the page
    Given export-csv approved, whose `acceptance-tests.md` lists `tests/acceptance/export.spec.ts — SCN-120a`, not sealed
    When a person opens it in Changes and seals its acceptance from the page
    Then Changes showed the file with SCN-120a as not sealed, and now the change's approvals hold the layer `acceptance` with the file's sha256, and the file shows as sealed

  @REQ-844 @SCN-844b
  Scenario: Changed since its seal
    Given export-csv with `tests/acceptance/export.spec.ts` sealed
    When one byte of the file changes and Changes is read
    Then the file shows as changed since its seal, and sealing again is offered

  @REQ-844 @SCN-844c
  Scenario: The first run, in the background
    Given `acceptance_cmd` set, and a sealed test that loads `../../../src/fees.js` from two folders deep
    When its acceptance is sealed in the studio
    Then the studio answers while the tests run, and then shows they ran once and failed, with `Cannot find module '../../../src/fees.js'`

  @REQ-844 @SCN-844d
  Scenario: Not before the change is approved
    Given export-csv not approved yet, with its acceptance tests listed
    When Changes is read
    Then the files are listed, sealing is not offered, and the page says the change is approved first
