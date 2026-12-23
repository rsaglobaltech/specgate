@change:honest-delivery
Feature: Approving what is approved says so

  @REQ-981 @SCN-981a
  Scenario: An agent asks for what a person already gave
    Given a change a person approved, its text unchanged
    When an agent runs `specgate change approve draft-orders` with no terminal
    Then it answers that the change is already approved and exits 0, and approvals.json is unchanged

  @REQ-981 @SCN-981b
  Scenario: The text changed since
    Given a change whose delta was edited after its approval
    When an agent runs `specgate change approve draft-orders` with no terminal
    Then it is refused with `approve_needs_person`
