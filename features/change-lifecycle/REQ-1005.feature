@change:open-points-said
Feature: A proposal says what the request leaves open

  @REQ-1005 @SCN-1005a
  Scenario: The section as the template left it
    Given a new change whose discover.md is written except for its open points
    When the Developer runs `specgate change approve`
    Then it is refused with `open_points_unwritten`, naming discover.md

  @REQ-1005 @SCN-1005b
  Scenario: A change opened before this
    Given an open change whose discover.md has no such section
    When the Developer runs `specgate change approve`
    Then it is approved, with the warning `open_points_unwritten`

  @REQ-1005 @SCN-1005c
  Scenario: A discover.md nobody wrote
    Given a new change with its delta written and its discover.md as `propose` left it
    When the Developer runs `specgate change approve`
    Then it is approved, with the warning `open_points_unwritten`
