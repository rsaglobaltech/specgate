@change:step-diagnostics
Feature: A step that is not read says why

  @REQ-971 @SCN-971a
  Scenario: Keywords in bold
    Given a change whose scenario has the steps `- **GIVEN** …`, `- **WHEN** …` and `- **THEN** …`
    When an agent runs `specgate change validate`
    Then one `change_not_approvable` names the bold and says to write `- GIVEN …` without it

  @REQ-971 @SCN-971b
  Scenario: A scenario with no steps
    Given a change whose scenario has only a sentence of prose
    When an agent runs `specgate change validate`
    Then `scenario_without_steps` is the only finding about that scenario

  @REQ-971 @SCN-971c
  Scenario: A missing When
    Given a change whose scenario has a GIVEN and a THEN
    When an agent runs `specgate change validate`
    Then `change_not_approvable` says to add a `When` step naming the action
