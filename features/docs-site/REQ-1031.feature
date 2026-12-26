@change:new-site
Feature: One site, the same in both languages

  @REQ-1031 @SCN-1031a
  Scenario: The same sections and figures
    Given the two landing pages as published
    When their sections and the numbers in them are compared
    Then both have the same ones, in the same order

  @REQ-1031 @SCN-1031b
  Scenario: From the landing page to a guide and to the other language
    Given a reader on the Spanish landing page
    When they open the documentation, search for a guide, open it and change the language
    Then each page has the same header, and the last one is the same guide in English
