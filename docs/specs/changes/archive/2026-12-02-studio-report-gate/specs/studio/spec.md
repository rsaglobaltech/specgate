# Delta — studio

## MODIFIED Requirements

### Requirement: REQ-217 — The report says what was built and how it was proven

The system SHALL give a report of the project: requirements built of the total, the examples proven, whether the gate passes — the last full `specgate check` with its date, commit and each stage, when one was run, or else the specification alone, said as such —, the agent's cost and time from the harness runs, per module what is built, each built requirement with the scenario that proves it, what is missing and why (not built, waiting for an answer), and the questions answered and assumptions reviewed; and SHALL serve it as a standalone HTML page to download.

> Amended by studio-report-gate: on 2026-12-02 the report said "Gate passes" from `validate --strict` alone while the last `specgate check` had failed at its tests.

#### Scenario: SCN-217a — The report of a project half built

- GIVEN a module with two requirements Implemented and one waiting for an answer
- WHEN the report is read
- THEN it counts 2 built of 3, lists both with their scenario, and names the one waiting with its question

#### Scenario: SCN-217c — The report gives the last gate run

- GIVEN a project whose last `specgate check` failed at its tests stage
- WHEN the report is read
- THEN it says the gate fails, with that run's date and commit, and lists each stage with its result

#### Scenario: SCN-217d — No gate run yet

- GIVEN a project where `specgate check` was never run
- WHEN the report is read
- THEN it gives the specification's gate and says that only the specification was checked

#### Scenario: SCN-217b — The report downloads

- GIVEN studio is running
- WHEN the report's download is opened
- THEN it is an HTML page that names the project and needs nothing else to open

<!-- specgate:trace status=Implemented feature=features/studio/REQ-217.feature test=tests/unit/studio-route.test.ts actor=Developer kind=functional -->

### Requirement: REQ-304 — The report shows the two gaps

The system SHALL show in the studio's report the share of built requirements with each gap — spec → implementation and intent → spec — as `harness report` computes them, on the page and in its download, and nothing when the ledger records no requirement.

> Amended by studio-report-gate: on 2026-12-02 the gaps were computed for the report but neither the page nor the download showed them.

#### Scenario: SCN-304a — A report after two runs

- GIVEN a project whose ledger records REQ-002, rejected at `quality check: pmd` and then passed, and REQ-003, passed at once
- WHEN the studio's report is read
- THEN it gives spec → implementation 50 % and intent → spec 0 %

#### Scenario: SCN-304b — The gaps on the page and in the download

- GIVEN the project of SCN-304a
- WHEN the studio's Report is opened and the report is downloaded
- THEN both show spec → implementation 50 % and intent → spec 0 %

<!-- specgate:trace status=Implemented feature=features/studio/REQ-304.feature test=tests/unit/harness-gaps.test.ts actor=Developer kind=functional -->
