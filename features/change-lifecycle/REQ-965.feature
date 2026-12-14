Feature: A lite change asks only for its story and its delta

  @REQ-965 @SCN-965a
  Scenario: A lite change
    Given a project with a capability utm
    When a person runs `specgate propose tiny-tweak --capability utm`
    Then the change holds change.yaml, discover.md and specs/utm/spec.md, and no design.md or tasks.md
    And `specgate change validate tiny-tweak` reports no finding about a missing design

  @REQ-965 @SCN-965b
  Scenario: A full change
    Given a project with a capability utm
    When a person runs `specgate propose big-one --capability utm --full`
    Then the change holds design.md and tasks.md besides discover.md and the delta
