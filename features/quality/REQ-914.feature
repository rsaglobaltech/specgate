Feature: Nothing changed to mutate is said, not run

  @REQ-914 @SCN-914a
  Scenario: No changed class, no PIT run
    Given a mutation check whose `run` names `{changed_classes}`, and a change that touches no `src/main/java` file
    When the developer runs `specgate quality run --stage end`
    Then the tool is not run and the check passes, saying `nothing changed to mutate`
