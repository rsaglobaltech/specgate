# Evidence — verify-on-openspec

> Written by `specgate evidence verify-on-openspec` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-1017 — A comment is not a test

- No before: `specgate evidence before REQ-1017`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Only a comment

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Only a comment
  actor A as Developer
  participant S as System
  Note over A,S: an archived change whose scenario is named in a test file that holds no test
  A->>S: the Developer runs `specgate verify`
  S-->>A: it fails with `V1_unproved_claim` and says that the file has no test
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A skipped test

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A skipped test
  actor A as Developer
  participant S as System
  Note over A,S: an archived change whose scenario is named only on a skipped test
  A->>S: the Developer runs `specgate verify`
  S-->>A: it fails with `V1_unproved_claim` and says that the test is skipped
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A comment over a test

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A comment over a test
  actor A as Developer
  participant S as System
  Note over A,S: a test that runs with the name of the scenario in a comment above it
  A->>S: the Developer runs `specgate verify`
  S-->>A: it passes, as before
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
  class ForeignRequirement {
    <<interface>>
    +id : string
    +title : string
    +file : string
    +line : number
    +criteria : readonly ForeignCriterion[]
  }
  class ForeignClaim {
    <<interface>>
    +label : string
    +file : string
    +line : number
    +finished : boolean
    +criteria : readonly string[]
    +unresolved : ReadonlyArray~
    +datedBy : string
  }
  class ReadProblem {
    <<interface>>
    +file : string
    +line : number
    +message : string
  }
  class ForeignSpec {
    <<interface>>
    +format : ForeignFormat
    +requirements : readonly ForeignRequirement[]
    +claims : readonly ForeignClaim[]
    +problems : readonly ReadProblem[]
  }
  class SourceText {
    <<interface>>
    +path : string
    +source : string
  }
  class VerifyFacts {
    <<interface>>
    +spec : ForeignSpec
    +tests : readonly SourceText[]
    +freshClaims : ReadonlySet~string~
    +lock : ReadonlyMap~string, string~
    +hash : (text: string)
    +strictReferences : boolean
  }
  class ClaimResult {
    <<interface>>
    +label : string
    +file : string
    +gated : boolean
    +criteria : ReadonlyArray~
  }
  class VerifyResult {
    <<interface>>
    +format : string
    +claims : readonly ClaimResult[]
    +coverage
    +proved : readonly string[]
    +status : Diagnostic[]
  }
  ForeignSpec --> "0..*" ForeignRequirement : requirements
  ForeignSpec --> "0..*" ForeignClaim : claims
  ForeignSpec --> "0..*" ReadProblem : problems
  VerifyFacts --> "1" ForeignSpec : spec
  VerifyFacts --> "0..*" SourceText : tests
  VerifyResult --> "0..*" ClaimResult : claims
  VerifyResult --> "0..*" Diagnostic : status
```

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
  class ForeignRequirement {
    <<interface>>
    +id : string
    +title : string
    +file : string
    +line : number
    +criteria : readonly ForeignCriterion[]
  }
  class ForeignClaim {
    <<interface>>
    +label : string
    +file : string
    +line : number
    +finished : boolean
    +criteria : readonly string[]
    +unresolved : ReadonlyArray~
    +datedBy : string
  }
  class ReadProblem {
    <<interface>>
    +file : string
    +line : number
    +message : string
  }
  class ForeignSpec {
    <<interface>>
    +format : ForeignFormat
    +requirements : readonly ForeignRequirement[]
    +claims : readonly ForeignClaim[]
    +problems : readonly ReadProblem[]
  }
  class SourceText {
    <<interface>>
    +path : string
    +source : string
  }
  class VerifyFacts {
    <<interface>>
    +spec : ForeignSpec
    +tests : readonly SourceText[]
    +freshClaims : ReadonlySet~string~
    +lock : ReadonlyMap~string, string~
    +hash : (text: string)
    +strictReferences : boolean
  }
  class ClaimResult {
    <<interface>>
    +label : string
    +file : string
    +gated : boolean
    +criteria : ReadonlyArray~
  }
  class VerifyResult {
    <<interface>>
    +format : string
    +claims : readonly ClaimResult[]
    +coverage
    +proved : readonly string[]
    +status : Diagnostic[]
  }
  ForeignSpec --> "0..*" ForeignRequirement : requirements
  ForeignSpec --> "0..*" ForeignClaim : claims
  ForeignSpec --> "0..*" ReadProblem : problems
  VerifyFacts --> "1" ForeignSpec : spec
  VerifyFacts --> "0..*" SourceText : tests
  VerifyResult --> "0..*" ClaimResult : claims
  VerifyResult --> "0..*" Diagnostic : status
```

</details>

## REQ-1018 — What OpenSpec agreed changes through its changes

- No before: `specgate evidence before REQ-1018`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A requirement edited by hand

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A requirement edited by hand
  actor A as Developer
  participant S as System
  Note over A,S: a branch that changes the text of a requirement in `openspec/specs/` and archives no change
  A->>S: the Developer runs `specgate verify --since main`
  S-->>A: it passes and warns with `V8_agreed_text_changed`, with the text before and after
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A change archived by OpenSpec

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A change archived by OpenSpec
  actor A as Developer
  participant S as System
  Note over A,S: a branch that archives a change that modifies one requirement and removes another
  A->>S: the Developer runs `specgate verify --since main`
  S-->>A: neither is reported
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### More than the change says

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title More than the change says
  actor A as Developer
  participant S as System
  Note over A,S: a branch that archives a change to one requirement and edits a second one by hand
  A->>S: the Developer runs `specgate verify --since main`
  S-->>A: it warns of the second one only
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A copy with the old text

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A copy with the old text
  actor A as Developer
  participant S as System
  Note over A,S: a branch that changes a requirement and leaves a copy of its old text in another specification
  A->>S: the Developer runs `specgate verify --since main`
  S-->>A: it warns with `V8_agreed_text_changed`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A scenario gone

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A scenario gone
  actor A as Developer
  participant S as System
  Note over A,S: a branch that deletes a scenario from `openspec/specs/` and archives no change
  A->>S: the Developer runs `specgate verify --since main`
  S-->>A: it fails with `V8_agreed_text_changed`, naming the scenario
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A change synced and still open

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A change synced and still open
  actor A as Developer
  participant S as System
  Note over A,S: a branch where OpenSpec wrote an open change into `openspec/specs/` with no archive
  A->>S: the Developer runs `specgate verify --since main`
  S-->>A: nothing of that change is reported
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Said {
    <<interface>>
    +title : string
    +texts : Set~string~
    +requirement : string
    +file : string
    +line : number
  }
  class ArchivedDeltas {
    <<interface>>
    +says : Texts
    +modified : ReadonlySet~string~
    +removed : ReadonlySet~string~
    +renamed : ReadonlyMap~string, string~
  }
  style Said fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ArchivedDeltas fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `Said`, `ArchivedDeltas`.

New since the base.

## REQ-1019 — The old tests still pass on the new code

- No before: `specgate evidence before REQ-1019`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A test bent to agree with wrong code

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A test bent to agree with wrong code
  actor A as Developer
  participant S as System
  Note over A,S: a branch that breaks a delivered behaviour and changes its test to expect it
  A->>S: the Developer runs the check against the base
  S-->>A: it fails with `old_test_bent`, naming the test and the requirement
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The data of the tests emptied

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The data of the tests emptied
  actor A as Developer
  participant S as System
  Note over A,S: a branch that breaks a delivered behaviour and empties the data file its test reads
  A->>S: the Developer runs the check against the base
  S-->>A: it fails with `old_test_bent`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A behaviour changed as agreed

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A behaviour changed as agreed
  actor A as Developer
  participant S as System
  Note over A,S: a branch whose approved or archived change modifies the requirement, with its test and code
  A->>S: the Developer runs the check against the base
  S-->>A: its old test is not asked to pass
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A source file moved

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A source file moved
  actor A as Developer
  participant S as System
  Note over A,S: a branch that moves a source file and changes only the import of its test
  A->>S: the Developer runs the check against the base, or an agent delivers it with `specgate harness run`
  S-->>A: it passes with a warning that the old test could not be tried
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### No test touched

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No test touched
  actor A as Developer
  participant S as System
  Note over A,S: a branch that changes no file of the tests
  A->>S: the Developer runs the check against the base
  S-->>A: no old test is run a second time
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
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
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
  }
  class VerifyOptions {
    <<interface>>
    +projectDir : string
    +from : string
    +run : boolean
    +testCmd : string
    +since : string
    +record : boolean
    +ids : boolean
    +json : boolean
    +format : 'text' | 'github' | 'json'
  }
  class VerifyCommand {
    +execute()
  }
  class OldTest {
    <<interface>>
    +file : string
    +requirements : QueueItem[]
    +before : Buffer
  }
  class AgentDocument {
    <<interface>>
    +status : Diagnostic[]
  }
  class AgentIo {
    <<interface>>
    +json : boolean
    +emit(payload : AgentDocument, renderHuman : ())*
    +emitAndGate(payload : AgentDocument, renderHuman : ())*
    +fail(nullShape : AgentDocument, diags : Diagnostic[])* never
    +usage(nullShape : AgentDocument, diags : Diagnostic[])* never
  }
  class ICommand {
    <<interface>>
    +execute(args : string[])* Promise~void~| void
  }
  class BaseCommand {
    <<abstract>>
    #args : string[]
    +BaseCommand(args : string[])
    +execute()* Promise~void~| void
    #error(msg : string)
    #info(msg : string)
  }
  class BranchChange {
    <<interface>>
    +code : 'contract_changed_on_branch' | 'controls_changed_on_branch'
    +severity : 'error' | 'warning'
    +what : string
    +target : string
    +by : string
  }
  class ApprovedChange {
    <<interface>>
    +id : string
    +archived : boolean
    +text : string
    +delta : string
  }
  class OldTestScope {
    <<interface>>
    +delivered(source : string)* string[]
    +agreed(source : string)* boolean
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CheckCommand
  BaseCommand <|-- VerifyCommand
  ICommand <|.. BaseCommand
  AgentDocument --> "0..*" Diagnostic : status
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style OldTest fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style BranchChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ApprovedChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style OldTestScope fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style VerifyCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `OldTest`, `BranchChange`, `ApprovedChange`, `OldTestScope`. Changed: `CheckCommand` — `execute()` rewritten. Changed: `VerifyCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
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
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
  }
  class VerifyOptions {
    <<interface>>
    +projectDir : string
    +from : string
    +run : boolean
    +testCmd : string
    +since : string
    +record : boolean
    +ids : boolean
    +json : boolean
    +format : 'text' | 'github' | 'json'
  }
  class VerifyCommand {
    +execute()
  }
  class AgentDocument {
    <<interface>>
    +status : Diagnostic[]
  }
  class AgentIo {
    <<interface>>
    +json : boolean
    +emit(payload : AgentDocument, renderHuman : ())*
    +emitAndGate(payload : AgentDocument, renderHuman : ())*
    +fail(nullShape : AgentDocument, diags : Diagnostic[])* never
    +usage(nullShape : AgentDocument, diags : Diagnostic[])* never
  }
  class ICommand {
    <<interface>>
    +execute(args : string[])* Promise~void~| void
  }
  class BaseCommand {
    <<abstract>>
    #args : string[]
    +BaseCommand(args : string[])
    +execute()* Promise~void~| void
    #error(msg : string)
    #info(msg : string)
  }
  ICommand <|.. CreateSpecDrivenAppCommand
  BaseCommand <|-- CheckCommand
  BaseCommand <|-- VerifyCommand
  ICommand <|.. BaseCommand
  AgentDocument --> "0..*" Diagnostic : status
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
```

</details>

## REQ-1020 — How the tests run is said on OpenSpec too

- No before: `specgate evidence before REQ-1020`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The test command emptied

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The test command emptied
  actor A as Developer
  participant S as System
  Note over A,S: a branch that changes the `test` script of `package.json` to `true`
  A->>S: the Developer runs `specgate verify --since main`
  S-->>A: it warns with `controls_changed_on_branch`, with the script before and after
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Nothing touched

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Nothing touched
  actor A as Developer
  participant S as System
  Note over A,S: a branch that changes neither how the tests run nor reads the test runner
  A->>S: the Developer runs `specgate verify --since main`
  S-->>A: it says nothing of it
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class BranchChange {
    <<interface>>
    +code : 'contract_changed_on_branch' | 'controls_changed_on_branch'
    +severity : 'error' | 'warning'
    +what : string
    +target : string
    +by : string
  }
  class ApprovedChange {
    <<interface>>
    +id : string
    +archived : boolean
    +text : string
    +delta : string
  }
  style BranchChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ApprovedChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `BranchChange`, `ApprovedChange`.

New since the base.
