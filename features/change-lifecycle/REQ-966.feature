Feature: Every instruction of a change in one answer

  @REQ-966 @SCN-966a
  Scenario: All at once
    Given a project whose only open change is tiny-tweak, at lite rigor
    When an agent runs `specgate change instructions --json`
    Then `all` lists the artefacts discover, specs and apply, each for tiny-tweak

  @REQ-966 @SCN-966b
  Scenario: Several changes open
    Given a project with an open change old-one whose requirements are all applied, and an open change new-one whose are not
    When an agent runs `specgate change instructions specs`
    Then the instructions are those of new-one

  @REQ-966 @SCN-966c
  Scenario: The proposal of a layered change
    Given a project whose only open change is layered
    When an agent runs `specgate change instructions proposal`
    Then it answers with the instructions for discover
