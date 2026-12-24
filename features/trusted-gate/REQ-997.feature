@change:affected-by-default
Feature: A selection that missed a failure is not used again

  @REQ-997 @SCN-997a
  Scenario: Seen at the archive
    Given a `specgate check` that passed with a selection, and no file changed since
    When `specgate check --full` fails
    Then it says `selection_missed`, and the next `specgate check` runs the whole suite
