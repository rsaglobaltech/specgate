Feature: The gate's output and the findings, whole, in a file

  @REQ-863 @SCN-863a
  Scenario: A long gate output, whole in a file
    Given a gate output of 500 lines whose first error, `src/sum.ts:12`, is on line 3
    When the next attempt's prompt for REQ-001 is built
    Then the prompt names `.specops/harness-feedback/REQ-001-gate.txt`, says it has 500 lines, names `src/sum.ts:12` and shows the output's first lines, and the file holds the 500 lines

  @REQ-863 @SCN-863b
  Scenario: A short gate output, in the prompt as before
    Given a gate output of 5 lines
    When the next attempt's prompt for REQ-001 is built
    Then the prompt shows the 5 lines and names no file

  @REQ-863 @SCN-863c
  Scenario: The files are not the agent's work
    Given a worktree where the harness wrote the gate's output to `.specops/harness-feedback/`
    When `git status` runs and the work is committed
    Then neither shows the directory
