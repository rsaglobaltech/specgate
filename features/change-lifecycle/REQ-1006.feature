@change:open-points-said
Feature: Whoever approves sees what was assumed

  @REQ-1006 @SCN-1006a
  Scenario: A question with no answer
    Given a change whose discover.md says `- Q: Does asking again extend how long the code is valid?` and no answer
    When the Developer runs `specgate change approve`
    Then it is refused with `approve_question_open`, naming the question

  @REQ-1006 @SCN-1006b
  Scenario: An assumption
    Given a change whose discover.md says `- Assumed: a repeated code keeps its wrong attempts`
    When the Developer runs `specgate change approve`
    Then the assumption is shown, and the change is approved
