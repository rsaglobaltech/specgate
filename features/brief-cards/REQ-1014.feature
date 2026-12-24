@change:propose-from-model
Feature: A workshop's boards are named wherever a change can start

  @REQ-1014 @SCN-1014a
  Scenario: Found in the help
    Given a Developer with the boards of a workshop
    When they run `specgate propose --help`
    Then it names `specgate propose --from-model` with the boards or their folder, and lists a DDD workshop among the ways a change starts

  @REQ-1014 @SCN-1014b
  Scenario: Its own help
    Given a project
    When the Developer runs `specgate propose --from-model --help`
    Then it explains `specgate propose --from-model`, its `--agent` and the pages it leads to, and writes nothing
