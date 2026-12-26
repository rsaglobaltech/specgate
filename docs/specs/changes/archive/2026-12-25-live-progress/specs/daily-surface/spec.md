# Delta — daily-surface

## ADDED Requirements

### Requirement: REQ-992 — A command that takes time shows that it works

The system SHALL, in every command, when a step has run for more than one second and the output is a terminal, show under the step's name, redrawn as it goes, the time it has run and what it is on; SHALL erase those lines when the step ends, is stopped or fails, leaving on the screen what the command prints today; and SHALL show none of it when `CI` is set, with `--json`, when the output is not a terminal, or with `NO_COLOR` or `TERM=dumb`. It SHALL NOT change a command's exit code, its result, or the output its steps are judged by.

#### Scenario: SCN-992a — The tests of a delivery

- GIVEN a terminal, and a project whose tests take ten seconds
- WHEN a person runs `specgate apply REQ-031`
- THEN while the tests run the screen shows the time they have run, growing, and once they end only the line `Tests` with its result and time

#### Scenario: SCN-992b — Any other command

- GIVEN a terminal, and an agent that takes a minute to draft a module
- WHEN a person runs `specgate propose --from-brief orders --agent "<command>"`
- THEN the screen shows the step, the time it has run and the last thing the agent said

#### Scenario: SCN-992c — In CI

- GIVEN the same project, with `CI` set
- WHEN `specgate check` runs
- THEN its output is byte for byte the one it gives today

#### Scenario: SCN-992d — A quick command

- GIVEN a terminal
- WHEN a person runs a command that ends in less than a second
- THEN no live line is drawn

#### Scenario: SCN-992e — Stopped by hand

- GIVEN the live lines on the screen
- WHEN the person presses Ctrl-C
- THEN the lines are erased, the cursor is visible, and nothing the command started is left running

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-993 — The time left is an estimate from the last run

The system SHALL keep on the machine, for each project and each command it runs as a step, how long its last passing run took; SHALL show, when it has one, a bar with the time run against it and the time left after `~`; SHALL show neither on the first run; and SHALL, once a step takes longer than its last run, replace the bar by `longer than last time` and the time that one took.

#### Scenario: SCN-993a — The first run

- GIVEN a project whose tests never ran through specgate on this machine
- WHEN a person runs `specgate check`
- THEN the live lines show the time run and no time left

#### Scenario: SCN-993b — The second

- GIVEN tests that took 3 minutes in the last run that passed, and have run for 1
- WHEN the live lines are drawn
- THEN they show a bar a third full and `~2m left`

#### Scenario: SCN-993c — Slower than before

- GIVEN tests that took 3 minutes in the last run, and have run for 4
- WHEN the live lines are drawn
- THEN they show `longer than last time (3m)` and no bar

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-994 — What the step is on

The system SHALL show, under a step that runs a command, the last line that command printed, without its control characters and cut to the terminal's width; under a step that goes over the project's files, the file it is on; and nothing when the command has printed nothing. It SHALL NOT read the format of any test runner.

#### Scenario: SCN-994a — A runner that names its files

- GIVEN tests that print `PASS src/orders/cancel.spec.ts` while they run
- WHEN the live lines are drawn
- THEN they show `PASS src/orders/cancel.spec.ts`

#### Scenario: SCN-994b — A line that would break the screen

- GIVEN tests that print a line of 400 characters with colours and a cursor movement
- WHEN the live lines are drawn on a terminal 80 wide
- THEN one line of at most 80 characters is shown, without either

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->
