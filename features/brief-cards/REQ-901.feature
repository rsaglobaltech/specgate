Feature: A rule's id, priority, rationale and source

  @REQ-901 @SCN-901a
  Scenario: The attributes are read and the statement is checked alone
    Given a Lingo brief with the stakeholder Finance and the courses rule "R1 [must] A course holds at most 12 students. — why: teachers find big groups hard and slow to follow — from: Finance"
    When the developer runs `specgate propose --from-brief --check`
    Then it exits 0 and reports no `B16` and no `B5_vague` finding for the rule

  @REQ-901 @SCN-901b
  Scenario: An unknown source, an unknown priority and an id used twice
    Given a Lingo brief whose courses rules are "R1 [must] A course holds at most 12 students. — from: Marketing" and "R1 [urgent] A course has one teacher."
    When the developer runs `specgate propose --from-brief --check`
    Then it exits 0 and reports the warnings `B16_rule_source` for Marketing, `B16_rule_priority` for urgent and `B16_rule_id` for R1
