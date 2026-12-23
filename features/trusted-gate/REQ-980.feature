@change:honest-delivery
Feature: Approving a change gives its scenarios their ids

  @REQ-980 @SCN-980a
  Scenario: Scenarios with no id
    Given a change whose REQ-031 has a scenario SCN-031a and another with only a title
    When a person runs `specgate change approve draft-orders`
    Then the second is SCN-031b in the delta and in REQ-031's feature file, and the change is approved
