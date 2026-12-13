Feature: A Gradle project gets the checks a Maven one gets

  @REQ-943 @SCN-943a
  Scenario: Strict for a Gradle project with the plugins
    Given a build.gradle applying java, jacoco, pmd, com.github.spotbugs and info.solidsoft.pitest, and no wrapper
    When `specgate quality init --level strict` runs
    Then coverage, spotbugs, pmd and mutation run in `gradle:9.9.4-jdk21`, spotbugs and pmd reading their SARIF and mutation PIT's report

  @REQ-943 @SCN-943b
  Scenario: A plugin the build lacks is written commented
    Given a build.gradle applying java and jacoco only, with a wrapper on Gradle 8.14
    When `specgate quality init --level strict` runs
    Then spotbugs, pmd and mutation are written commented, each naming its plugin and pmd naming Gradle 9.4, and coverage runs `./gradlew`

  @REQ-943 @SCN-943c
  Scenario: A Gradle change judged by the strict preset in Docker
    Given a Gradle fixture with the plugins and a baseline taken, and a change adding Discount.java with a String compared with ==
    When `specgate quality run` runs
    Then spotbugs fails on Discount.java:5 only, and mutation scores only Discount's mutants
