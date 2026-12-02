Feature: A draft is approved by a person

  @REQ-206 @SCN-206a
  Scenario: Approving a ready draft
    Given draft-garaje passes its checklist and has no open question
    When `specgate change approve draft-garaje` runs
    Then change.yaml says approved with today's date, and the draft leaves Review

  @REQ-206 @SCN-206b
  Scenario: A draft with an open question is not approved
    Given draft-garaje has an open question
    When it is approved
    Then it is refused naming the question, and change.yaml is unchanged

  @REQ-206 @SCN-206c
  Scenario: Every blocker with its action
    Given draft-garaje with Q1 open and Q10 answered by hand but still blocking REQ-214
    When Review is read
    Then Approve is disabled, Q1 is listed with "answer" and Q10 with "it is in the spec", each once

  @REQ-206 @SCN-206d
  Scenario: An approval with no origin is refused
    Given studio is running and draft-garaje passes its checklist
    When an approval of draft-garaje is posted with this studio's token, as JSON, and no origin
    Then it is refused with 403, change.yaml is unchanged, and the same approval from the page's loopback origin is recorded

  @REQ-206 @SCN-206e
  Scenario: A change not drafted from the brief is approved in the studio
    Given a change `fix-totals` opened with `specgate change new`, not one of the brief's modules, that passes its checklist
    When it is opened in Changes
    Then Review shows its requirements with Approve enabled, and Approve records it approved with today's date
