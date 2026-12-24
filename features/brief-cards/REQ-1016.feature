@change:propose-from-model
Feature: Every answer of propose --from-model is readable

  @REQ-1016 @SCN-1016a
  Scenario: The import and the draft in one document
    Given the claims workshop's boards
    When the Developer runs `specgate propose --from-model` with them and `--json`
    Then the document has the import with its contexts and the modules to draft next, and the draft of siniestros

  @REQ-1016 @SCN-1016b
  Scenario: What is wrong, said
    Given no file, a file that does not exist, a file that is not JSON, and a JSON file that is no board
    When the Developer runs `specgate propose --from-model` with each, with `--json` and without
    Then each fails with a code and a fix, naming the file, and the project is as it was

  @REQ-1016 @SCN-1016c
  Scenario: The same boards again
    Given the claims workshop imported and siniestros drafted
    When the Developer runs `specgate propose --from-model` with the boards again, with `--json` and without
    Then it says the models were written again and names `specgate propose --from-brief` as the next step, and the draft is untouched
