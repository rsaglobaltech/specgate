Feature: A rule that holds several conditions

  @REQ-908 @SCN-908a
  Scenario: Two conditions, and two obligations
    Given a Lingo brief whose courses rules are "When a course is full and the term has started, joining is refused." and "A student must pay before the lesson and must cancel 24 hours ahead."
    When the developer runs `specgate propose --from-brief --check`
    Then it exits 0 and reports the warning `B21_rule_not_singular` for each rule

  @REQ-908 @SCN-908b
  Scenario: Two names joined by and
    Given a Lingo brief whose courses rules are "When a teacher and a student share a lesson, both see its notes." and "A course holds at most 12 students."
    When the developer runs `specgate propose --from-brief --check`
    Then it reports no `B21` finding
