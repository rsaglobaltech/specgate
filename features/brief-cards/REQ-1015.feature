@change:propose-from-model
Feature: The boards by their folder, and by an agent

  @REQ-1015 @SCN-1015a
  Scenario: A folder with something else in it
    Given a folder with the claims workshop's five boards and a `package.json`
    When the Developer runs `specgate propose --from-model` with the folder
    Then the three contexts are imported, siniestros is drafted, and `package.json` is named as left out

  @REQ-1015 @SCN-1015b
  Scenario: Drafted by an agent
    Given the claims workshop's boards and an agent command
    When the Developer runs `specgate propose --from-model` with the boards and `--agent`
    Then that agent is called with the drafting guide of siniestros
