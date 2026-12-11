Feature: The systems the product talks to

  @REQ-904 @SCN-904a
  Scenario: A complete integration reaches every draft
    Given a Lingo brief whose `## Integrations` says "- Stripe — direction: out — protocol: REST — owner: Finance"
    When the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses` and `specgate propose --from-brief lessons`
    Then the check reports no `B17` finding, and each `DRAFTING.md` lists the Stripe entry

  @REQ-904 @SCN-904b
  Scenario: An incomplete integration and an unknown direction
    Given a Lingo brief whose `## Integrations` says "- School register — direction: sideways"
    When the developer runs `specgate propose --from-brief --check`
    Then it exits 0 and reports the warnings `B17_integration_direction` for sideways and `B17_integration_incomplete` naming the protocol and the owner
