# Evidence — tests-run-once

> Written by `specgate evidence tests-run-once` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-989 — The delivery and the check share the tests that passed

- No before: `specgate evidence before REQ-989`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Delivered after a check that passed

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Delivered after a check that passed
  actor A as Developer
  participant S as System
  Note over A,S: a project whose suite passed in the last `specgate check`, and no file changed since
  A->>S: the Developer runs `specgate apply REQ-031`
  S-->>A: REQ-031 is Implemented, the tests did not run, and apply says that they passed before on the same code
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Checked after a delivery

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Checked after a delivery
  actor A as Developer
  participant S as System
  Note over A,S: REQ-031 of an open change, delivered by `specgate apply REQ-031`, which ran the whole suite
  A->>S: the Developer runs `specgate check`
  S-->>A: the tests do not run, and the tests stage passes with `suite_cached`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The code changed in between

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The code changed in between
  actor A as Developer
  participant S as System
  Note over A,S: a project whose suite passed in the last `specgate check`, and a source file edited since
  A->>S: the Developer runs `specgate apply REQ-031`
  S-->>A: the suite runs, and REQ-031 is not Implemented when it fails
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Only its tests ran

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Only its tests ran
  actor A as Developer
  participant S as System
  Note over A,S: `test_cmd_affected` with `{files}`, and REQ-031 delivered by `specgate apply REQ-031`, which ran its test file alone
  A->>S: the Developer runs `specgate check`
  S-->>A: the whole suite runs
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### In CI

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title In CI
  actor A as Developer
  participant S as System
  Note over A,S: a project whose suite passed in the last `specgate apply` on the same machine
  A->>S: `specgate check --ci` runs
  S-->>A: the whole suite runs
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Diagnostic {
    <<interface>>
    +severity : 'error' | 'warning' | 'info'
    +code : string
    +message : string
    +target : string
    +fix : string
    +file : string
    +line : number
  }
  class GateStage {
    <<interface>>
    +stage : StageName
    +name : string
    +gate : boolean
    +command : string | null
    +result : StageResult
    +ms : number | null
    +findings : Diagnostic[]
  }
  class LastCheck {
    <<interface>>
    +schemaVersion : 1
    +ranAt : string
    +commit : string | null
    +branch : string | null
    +dirty : boolean | null
    +passed : boolean
    +ci : boolean
    +stages : GateStage[]
    +selection : TestSelection
    +status : Diagnostic[]
  }
  class TestSelection {
    <<interface>>
    +mode : 'affected' | 'full'
    +reason : string
    +base : string | null
    +changed : string[]
    +requirements : string[]
    +tests : string[]
    +cached : string[]
    +command : string | null
  }
  class TestPlan {
    <<interface>>
    +selection : TestSelection
    +command : string | null
    +findings : Diagnostic[]
    +done : (passed: boolean)
  }
  class SuiteMemory {
    <<interface>>
    +passed : boolean
    +keep(passed : boolean)*
  }
  GateStage --> "0..*" Diagnostic : findings
  LastCheck --> "0..*" GateStage : stages
  LastCheck --> "1" TestSelection : selection
  LastCheck --> "0..*" Diagnostic : status
  TestPlan --> "1" TestSelection : selection
  TestPlan --> "0..*" Diagnostic : findings
  style SuiteMemory fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style GateStage fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `SuiteMemory`. Changed: `GateStage` — added `+stage : StageName`, `+result : StageResult`, `+findings : Diagnostic[]` — removed `+stage : 'ids' | 'changes' | 'validate' | 'architecture' | 'tests' | 'quality'`, `+result : 'passed' | 'failed' | 'skipped' | 'not run'`, `+findings : Finding[]`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Diagnostic {
    <<interface>>
    +severity : 'error' | 'warning' | 'info'
    +code : string
    +message : string
    +target : string
    +fix : string
    +file : string
    +line : number
  }
  class GateStage {
    <<interface>>
    +stage : 'ids' | 'changes' | 'validate' | 'architecture' | 'tests' | 'quality'
    +name : string
    +gate : boolean
    +command : string | null
    +result : 'passed' | 'failed' | 'skipped' | 'not run'
    +ms : number | null
    +findings : Finding[]
  }
  class LastCheck {
    <<interface>>
    +schemaVersion : 1
    +ranAt : string
    +commit : string | null
    +branch : string | null
    +dirty : boolean | null
    +passed : boolean
    +ci : boolean
    +stages : GateStage[]
    +selection : TestSelection
    +status : Diagnostic[]
  }
  class TestSelection {
    <<interface>>
    +mode : 'affected' | 'full'
    +reason : string
    +base : string | null
    +changed : string[]
    +requirements : string[]
    +tests : string[]
    +cached : string[]
    +command : string | null
  }
  class TestPlan {
    <<interface>>
    +selection : TestSelection
    +command : string | null
    +findings : Diagnostic[]
    +done : (passed: boolean)
  }
  LastCheck --> "0..*" GateStage : stages
  LastCheck --> "1" TestSelection : selection
  LastCheck --> "0..*" Diagnostic : status
  TestPlan --> "1" TestSelection : selection
  TestPlan --> "0..*" Diagnostic : findings
```

</details>

## REQ-990 — What needs no run is said before any run

- No before: `specgate evidence before REQ-990`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A change nobody approved

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A change nobody approved
  actor A as Developer
  participant S as System
  Note over A,S: REQ-031 of a change no person approved, with its test and its code
  A->>S: the Developer runs `specgate apply REQ-031`
  S-->>A: apply refuses for the approval, and the test command did not run
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A runner the project does not have

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A runner the project does not have
  actor A as Developer
  participant S as System
  Note over A,S: a Maven project without Cucumber whose policy says `bdd: required` and whose `bdd_cmd` filters by Cucumber tags
  A->>S: the Developer runs `specgate apply REQ-031`
  S-->>A: apply refuses with `apply_no_scenario_ran`, saying that the project has no Cucumber and who can change it, and neither the tests nor `bdd_cmd` ran
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-991 — The agent is told to deliver what it finished together

- No before: `specgate evidence before REQ-991`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A change of three requirements

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A change of three requirements
  actor A as Agent
  participant S as System
  Note over A,S: an approved change with REQ-031, REQ-032 and REQ-033
  A->>S: an agent reads `specgate change instructions apply --json`
  S-->>A: it is told to run `specgate apply REQ-031 REQ-032 REQ-033` once they are written, and not a `check` after each
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.
