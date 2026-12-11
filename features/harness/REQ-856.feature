Feature: An agent that judges is told its own job

  @REQ-856 @SCN-856a
  Scenario: The reviewer
    Given a harness gate with a `builtin:review` check
    When its reviewer is started
    Then its prompt is titled `Review REQ-NNN`, says to change no file and to answer `VERDICT: PASS` or `VERDICT: FAIL` with its reasons, carries the diff and the requirement, and has no `Implement` title and no Definition of done

  @REQ-856 @SCN-856b
  Scenario: The adversary
    Given a harness gate with a `builtin:adversary` check
    When its adversary is started
    Then its prompt is titled `Try to break REQ-NNN`, asks for one test and nothing else, carries the requirement, and has no `Implement` title and no Definition of done

  @REQ-856 @SCN-856c
  Scenario: The advisory reviewer
    Given a run with a `review_profile` whose first attempt failed the gate
    When the advisory reviewer is started before the second attempt
    Then its prompt is titled `Review REQ-NNN`, says to change no file and that what it says goes to the implementer as advice, carries why the gate rejected the previous attempt, and has no `Implement` title and no Definition of done
