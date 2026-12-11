Feature: The brief's version, status and approvers

  @REQ-907 @SCN-907a
  Scenario: An approved brief with its approvers
    Given a Lingo brief whose front matter says "version: 1.2", "status: approved" and "approved_by: [Finance, Head of studies]"
    When the developer runs `specgate propose --from-brief --check`
    Then it reports no `B20` finding

  @REQ-907 @SCN-907b
  Scenario: An unknown status, and an approval with no approver
    Given one Lingo brief whose front matter says "status: final" and another whose front matter says "status: approved" and no `approved_by:`
    When the developer runs `specgate propose --from-brief --check` on each
    Then the first reports the warning `B20_status` and the second the warning `B20_approved_by`, and both exit 0

  @REQ-907 @SCN-907c
  Scenario: The new brief shows them as comments
    Given a project with no brief
    When the developer runs `specgate propose --from-brief --new-brief`
    Then `docs/brief.md` has commented `version:`, `status:` and `approved_by:` fields and commented `## Integrations`, `## Data and privacy` and `## Risks` sections, and `specgate propose --from-brief --check` reports no `B17`, `B18`, `B19` or `B20` finding on it
