@change:new-site
Feature: The landing page shows both exams, the one with an advantage and the one without

  @REQ-762 @SCN-762a
  Scenario: Both results in one section
    Given the landing page as published, in English or in Spanish
    When a reader opens the section of results
    Then it shows 16 of 36, 33 of 36 and p < 0.001, and 17 of 30, 15 of 30 and 1.8 times as long, and says that the second exam showed no advantage

  @REQ-762 @SCN-762b
  Scenario: To the detail
    Given that section
    When the reader follows its link
    Then the guide "What was measured" opens in the language of the page
