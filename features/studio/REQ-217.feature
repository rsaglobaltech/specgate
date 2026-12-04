Feature: The report says what was built and how it was proven

  @REQ-217 @SCN-217a
  Scenario: The report of a project half built
    Given a module with two requirements Implemented and one waiting for an answer
    When the report is read
    Then it counts 2 built of 3, lists both with their scenario, and names the one waiting with its question

  @REQ-217 @SCN-217c
  Scenario: The report gives the last gate run
    Given a project whose last `specgate check` failed at its tests stage
    When the report is read
    Then it says the gate fails, with that run's date and commit, and lists each stage with its result

  @REQ-217 @SCN-217d
  Scenario: No gate run yet
    Given a project where `specgate check` was never run
    When the report is read
    Then it gives the specification's gate and says that only the specification was checked

  @REQ-217 @SCN-217b
  Scenario: The report downloads
    Given studio is running
    When the report's download is opened
    Then it is an HTML page that names the project and needs nothing else to open
