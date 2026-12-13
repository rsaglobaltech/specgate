Feature: A generated file is never mutated

  @REQ-950 @SCN-950a
  Scenario: A coverage report left behind is not mutated
    Given changed files src/shipping.ts, coverage/lcov-report/sorter.js and apps/web/dist/main.js
    When `{changed_src}` is expanded
    Then it gives src/shipping.ts only
