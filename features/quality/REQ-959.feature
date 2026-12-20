Feature: A check's mark says what happened to it

  @REQ-959 @SCN-959a
  Scenario: An agent check outside the harness
    Given a project whose checks are one that passes and `builtin:review`, which runs inside the harness only
    When the developer runs `specgate quality run`
    Then the passing check is drawn with `✔`, `review` with `·`, and the last line says 1 passed and 1 did not run

  @REQ-959 @SCN-959b
  Scenario: An advisory check that fails
    Given a project whose only check fails and has `gate: false`
    When the developer runs `specgate quality run`
    Then the check is drawn with `▲`, the command exits 0, and the last line says 1 advised
