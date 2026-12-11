Feature: Stakeholders, apart from the actors

  @REQ-900 @SCN-900a
  Scenario: A sponsor and a regulator are not actors
    Given a Lingo brief whose front matter lists the stakeholders "{ name: Finance, role: sponsor, interest: invoices match the courses sold }" and "{ name: Data protection officer, role: regulator, interest: GDPR }"
    When the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses`
    Then the check exits 0 with no finding naming either stakeholder, and the draft's `DRAFTING.md` asks for scenarios of Teacher and Student only

  @REQ-900 @SCN-900b
  Scenario: A stakeholder with no role
    Given a Lingo brief whose stakeholders list "{ name: Legal }"
    When the developer runs `specgate propose --from-brief --check`
    Then it exits 0 and reports the warning `B16_stakeholder_shape` for Legal
