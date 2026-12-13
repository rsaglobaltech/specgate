Feature: `config` sets a check's volumes

  @REQ-946 @SCN-946a
  Scenario: Volumes are set, a host folder refused
    Given a check named `coverage`
    When `specgate config set checks.coverage.volumes specgate-m2:/root/.m2` runs, then with `/home/me:/data`
    Then the first writes the list, the second is refused and changes nothing
