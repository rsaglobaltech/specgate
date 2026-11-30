Feature: Sandboxes made from a template

  @REQ-830 @SCN-830a
  Scenario: Made from the saved template
    Given `sandbox: { engine: sbx, kit: opencode, template: "specgate-kit:1" }`, and REQ-006 pending
    When the Developer runs `specgate harness run --req REQ-006`
    Then sbx was asked to create `sg-draft-ausleihe-ausleihe` with `-t specgate-kit:1 --pull never` and the kit opencode, and the record names the template
