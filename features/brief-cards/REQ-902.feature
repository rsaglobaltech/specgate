Feature: A rule's attributes reach its requirement

  @REQ-902 @SCN-902a
  Scenario: The attributes are handed to the draft
    Given a Lingo brief with the stakeholder "{ name: Finance, role: sponsor, interest: invoices match the courses sold }" and the courses rule "R1 [must] A course holds at most 12 students. — why: the rooms seat 12 — from: Finance"
    When the developer runs `specgate propose --from-brief courses`
    Then its `DRAFTING.md` lists R1 with `priority=must`, `source="Finance"` and "the rooms seat 12", and names Finance as the sponsor

  @REQ-902 @SCN-902b
  Scenario: A brief without attributes drafts as before
    Given a Lingo brief whose rules carry no attributes and which lists no stakeholders
    When the developer runs `specgate propose --from-brief courses`
    Then its `DRAFTING.md` has no list of rule attributes and no stakeholders
