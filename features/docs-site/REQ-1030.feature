@change:new-site
Feature: The first screen says what Specgate does and offers two ways to start

  @REQ-1030 @SCN-1030a
  Scenario: From nothing
    Given the landing page as published
    When a reader without OpenSpec chooses to start from nothing
    Then they reach `specgate init`, `specgate propose` and `specgate apply`, and a link to the Start guide

  @REQ-1030 @SCN-1030b
  Scenario: On OpenSpec
    Given the landing page as published
    When a reader who uses OpenSpec chooses that way
    Then they reach `specgate verify` and `specgate verify --since`, and a link to the OpenSpec guide
