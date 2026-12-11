Feature: A finding is waived by name, with a reason, an owner and an expiry

  @REQ-891 @SCN-891a
  Scenario: A waived finding does not fail the gate
    Given a project where REQ-002 is Implemented with no test naming it, and a waiver of rule `tdd` for REQ-002 with reason `legacy import`, owner `ana` and expiry 2027-01-31
    When the developer runs `specgate validate . --strict` on 2026-12-10
    Then it exits 0 and reports `gate_finding_waived` naming REQ-002, `legacy import`, `ana` and 2027-01-31

  @REQ-891 @SCN-891b
  Scenario: An expired waiver fails the gate
    Given the same waiver
    When the developer runs `specgate validate . --strict` on 2027-02-01
    Then it exits 1 with `gate_waiver_expired` naming the waiver of `tdd` for REQ-002, `ana` and 2027-01-31

  @REQ-891 @SCN-891c
  Scenario: A waiver with no owner
    Given a waiver of rule `tdd` for REQ-002 with a reason and an expiry and no owner
    When the developer runs `specgate validate . --strict`
    Then it exits 1 with `gate_policy_invalid`, naming the first waiver and its missing `owner`
