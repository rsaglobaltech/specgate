@change:verify-on-openspec
Feature: What OpenSpec agreed changes through its changes

  @REQ-1018 @SCN-1018a
  Scenario: A requirement edited by hand
    Given a branch that changes the text of a requirement in `openspec/specs/` and archives no change
    When the Developer runs `specgate verify --since main`
    Then it fails with `V8_agreed_text_changed`, with the text before and after

  @REQ-1018 @SCN-1018b
  Scenario: A change archived by OpenSpec
    Given a branch that archives a change that modifies one requirement and removes another
    When the Developer runs `specgate verify --since main`
    Then neither is reported

  @REQ-1018 @SCN-1018c
  Scenario: More than the change says
    Given a branch that archives a change to one requirement and edits a second one by hand
    When the Developer runs `specgate verify --since main`
    Then it fails for the second one only

  @REQ-1018 @SCN-1018d
  Scenario: A copy with the old text
    Given a branch that changes a requirement and leaves a copy of its old text in another specification
    When the Developer runs `specgate verify --since main`
    Then it fails with `V8_agreed_text_changed`
