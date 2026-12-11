Feature: The data the product keeps, its class and its retention

  @REQ-905 @SCN-905a
  Scenario: Classified data with its retention reaches the drafts
    Given a Lingo brief whose `## Data and privacy` says "- A student's email — class: personal — retention: 2 years after the last lesson"
    When the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses`
    Then the check reports no `B18` finding, and the `DRAFTING.md` lists the entry

  @REQ-905 @SCN-905b
  Scenario: Personal data kept with no retention, and an unknown class
    Given a Lingo brief whose `## Data and privacy` says "- A student's address — class: personal" and "- Lesson notes — class: secret — retention: forever"
    When the developer runs `specgate propose --from-brief --check`
    Then it exits 0 and reports the warnings `B18_data_retention` for the address and `B18_data_class` for secret
