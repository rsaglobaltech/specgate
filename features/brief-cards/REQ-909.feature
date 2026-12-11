Feature: An open question has an owner and a date

  @REQ-909 @SCN-909a
  Scenario: A question with its owner and its date
    Given a Lingo brief whose courses question is "Can a student be in two courses at once? — owner: Head of studies — due: 2026-12-20"
    When the developer runs `specgate propose --from-brief --check`
    Then it reports no `B22` finding

  @REQ-909 @SCN-909b
  Scenario: Questions missing their owner or their date
    Given a Lingo brief whose courses questions are "Can a student be in two courses at once?" and "Is there a waiting list? — owner: Ana"
    When the developer runs `specgate propose --from-brief --check`
    Then it exits 0 and reports `B22_question_unowned` naming the owner and the due date for the first, and the due date for the second
