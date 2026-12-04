Feature: draft explains the front matter it needs

  @REQ-246 @SCN-246a
  Scenario: forja's template, modules empty
    Given `docs/brief.md` with forja's front matter: actor `Customer` and `modules: []`, and the client's text below
    When `specgate draft` runs
    Then it explains the four fields, says `Customer` is the actor forja's template writes and to keep it only if the brief has customers, and names `specgate draft --agent`

  @REQ-246 @SCN-246b
  Scenario: Customer among the people the brief names
    Given `docs/brief.md` with actors `Customer` and `Courier` and no modules
    When `specgate draft` runs
    Then it explains the four fields and says nothing about `Customer` coming from a template
