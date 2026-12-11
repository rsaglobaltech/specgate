Feature: A register of risks

  @REQ-906 @SCN-906a
  Scenario: A complete risk
    Given a Lingo brief whose `## Risks` says "- The payment provider is late — likelihood: medium — impact: high — mitigation: courses open without payment for 1 month"
    When the developer runs `specgate propose --from-brief --check`
    Then it reports no `B19` finding

  @REQ-906 @SCN-906b
  Scenario: A risk with no impact and no mitigation
    Given a Lingo brief whose `## Risks` says "- Teachers do not adopt it — likelihood: high"
    When the developer runs `specgate propose --from-brief --check`
    Then it exits 0 and reports the warning `B19_risk_incomplete` naming the impact and the mitigation
