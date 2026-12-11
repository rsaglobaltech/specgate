Feature: Constraints, assumptions and dependencies

  @REQ-903 @SCN-903a
  Scenario: The three sections reach every draft
    Given a Lingo brief with `## Constraints` saying "- The school's servers run Spring Boot." and "- GDPR applies to every student's data.", `## Assumptions` saying "- Every student has an email address." and `## Dependencies` saying "- The school's payment provider is live before June."
    When the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses` and `specgate propose --from-brief lessons`
    Then the check reports no finding about them, and each `DRAFTING.md` lists both constraints, the assumption and the dependency

  @REQ-903 @SCN-903b
  Scenario: The new brief shows them as comments
    Given a project with no brief
    When the developer runs `specgate propose --from-brief --new-brief`
    Then `docs/brief.md` has a commented `stakeholders:` field, commented `## Constraints`, `## Assumptions` and `## Dependencies` sections, a comment showing a rule with its attributes, and `specgate propose --from-brief --check` reports no `B16` finding on it
