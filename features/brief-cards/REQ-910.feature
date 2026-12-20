@change:brief-required-tier
Feature: The required tier: a Why and a Quality section

  @REQ-910 @SCN-910a
  Scenario: A brief with neither section does not draft
    Given a Lingo brief with modules, rules and examples, and no `## Why` and no `## Quality`
    When the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses`
    Then the check exits 1 with the errors `B23_no_why` and `B23_no_quality`, and no draft opens

  @REQ-910 @SCN-910b
  Scenario: Both sections written, and a section left as a comment
    Given one Lingo brief whose `## Why` says "A student finds today's lesson in under 10 seconds." and whose `## Quality` says "- reliability: Available 99.5% of each month.", and another whose `## Quality` holds only a comment
    When the developer runs `specgate propose --from-brief --check` on each
    Then the first reports no `B23` finding, and the second reports `B23_no_quality`
