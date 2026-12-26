@change:new-site
Feature: The links to today's site still arrive

  @REQ-1033 @SCN-1033a
  Scenario: A page
    Given the list of page addresses of the site of 1.12.0
    When the new site is built
    Then every one of them exists

  @REQ-1033 @SCN-1033b
  Scenario: A section that moved
    Given a link to `index.html#controls` in an article
    When a reader opens it
    Then they arrive at the nine controls in the guide "What was measured"
