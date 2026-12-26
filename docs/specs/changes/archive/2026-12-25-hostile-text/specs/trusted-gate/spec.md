# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-1011 — Hostile text does not leave the gate hanging

The system SHALL judge with `specgate check` a project whose `spec.md` or feature file holds 200,000 repeated characters — spaces, line ends, digits, or openings of a comment, a heading or a quotation — without taking over 10 seconds more than without them.

> Tried on 2026-12-24: 200,000 line ends in either file left `specgate check` hanging for more than 25 seconds; a normal project takes 0.7.

#### Scenario: SCN-1011a — Thousands of empty lines

- GIVEN a project whose `spec.md` ends with 200,000 empty lines and one word
- WHEN the Developer runs `specgate check`
- THEN it answers within 10 seconds more than without them

#### Scenario: SCN-1011b — The first name of the tool is still found

- GIVEN a project whose `spec.md` has a marker with the tool's first name
- WHEN the Developer runs `specgate check`
- THEN it fails and says how to migrate, as before

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-1012 — A pattern of the project that does not end is said

The system SHALL stop the `forbid` pattern of a principle that takes over 5 seconds on the files of the project, and fail with `principle_too_slow`, or warn when the principle is `level=warn`, naming the principle and the file it was reading; and SHALL match the names with wildcards of the gate policy, the waivers, the principles, the profiles and the write scope in a time that does not grow with the number of ways they could match.

> Tried on 2026-12-24: the pattern `(a+)+$` on a line of forty letters left the gate hanging, and a branch name with six wildcards took 10 seconds.

#### Scenario: SCN-1012a — A pattern that never ends

- GIVEN a principle with `forbid="(a+)+$"` and a file with a line of forty `a` and an exclamation mark
- WHEN the Developer runs `specgate check`
- THEN it fails with `principle_too_slow`, naming the principle and the file

#### Scenario: SCN-1012b — A name with many wildcards

- GIVEN a gate policy with a branch name of eight wildcards that does not match the branch
- WHEN the Developer runs `specgate check`
- THEN it answers as with any name that does not match

#### Scenario: SCN-1012c — What matched before

- GIVEN the names with wildcards of the guides, such as `src/**`, `*.ts` and `release/*`
- WHEN each is matched with paths and branches
- THEN each gives the answer it gave before

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->
