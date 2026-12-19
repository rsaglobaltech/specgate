# Evidence — one-base-branch

> Written by `specgate evidence one-base-branch` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-920 — One base branch for every command, gitflow included

- No screenshots: `specgate doctor` says how to have the runner keep them

### A feature branch of a gitflow project compares with develop

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A feature branch of a gitflow project compares with develop
  actor A as Developer
  participant S as System
  Note over A,S: a repository whose remote's default branch is `main`, with `main`, `develop` started from it with one more commit, and `feature/cart` started from `develop`
  A->>S: the developer runs `specgate quality run --stage attempt --json` on `feature/cart` with no `--base`
  S-->>A: the base is `develop`, and only the files `feature/cart` changed count as changed
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A hotfix branch compares with main

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A hotfix branch compares with main
  actor A as Developer
  participant S as System
  Note over A,S: the same repository and `hotfix/1.0.1` started from `main`
  A->>S: the developer runs `specgate quality run --stage attempt --json` on it
  S-->>A: the base is `main`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A pull request in CI compares with its target

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A pull request in CI compares with its target
  actor A as Developer
  participant S as System
  Note over A,S: the same repository, on a detached HEAD at `feature/cart`'s commit, with `GITHUB_BASE_REF=develop`
  A->>S: the developer runs `specgate quality run --stage attempt --json`
  S-->>A: the base is `develop`, said to come from the pull request
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A trunk-based project is judged as before

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A trunk-based project is judged as before
  actor A as Developer
  participant S as System
  Note over A,S: a repository with only `main` and a branch `my-change` started from it
  A->>S: the developer runs `specgate quality run --stage attempt --json` on `my-change`
  S-->>A: the base is `main`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class MatrixLinks {
    <<interface>>
    +requirement : string
    +feature : string | null
    +tests : readonly string[]
    +code : readonly string[]
  }
  class AffectedSelection {
    <<interface>>
    +mode : SelectionMode
    +reason : string
    +cause : FullCause
    +requirements : string[]
    +tests : string[]
  }
  class BaseCandidate {
    <<interface>>
    +ref : string
    +source : BaseSource
    +named : boolean
  }
  class BaseInput {
    <<interface>>
    +explicit : string
    +env : Record~string, string | undefined~
    +branch : string
    +prBase : string | null
    +originHead : string | null
  }
  class QualityCheck {
    <<interface>>
    +name : string
    +run : string
    +when : Stage
    +gate : boolean
    +runner : Runner
    +image : string
    +network : boolean
    +shell : boolean
    +volumes : string[]
    +env : string[]
    +timeout : number
    +sarif : string
    +report
    +scope : 'diff' | 'all'
    +profile : string
    +docker : boolean
    +needs : string
  }
  class QualityConfig {
    <<interface>>
    +level : 'basic' | 'strict' | 'custom' | ''
    +diffCoverage : number | null
    +mutationScore : number | null
    +checks : QualityCheck[]
    +commitTypes : string[]
  }
  class CheckContext {
    <<interface>>
    +req : string
    +base : string
    +changedFiles : string[]
    +reportDir : string
    +changedKnown : boolean
    +baseKnown : boolean
    +baseSaid : string
    +baseRef
  }
  class Stage {
    <<interface>>
    +summary : string
    +rules : string[]
    +nextCommand : string
  }
  class QualityCommand {
    +execute()
  }
  class AffectedPlan {
    <<interface>>
    +base : string | null
    +changed : string[]
    +rows : MatrixLinks[]
    +graph : ImportGraph | null
    +files : Set~string~| null
  }
  class BaseResolution {
    <<interface>>
    +ref : string | null
    +commit : string
    +source : BaseSource | null
    +reason : string
  }
  class IdCollision {
    <<interface>>
    +id : string
    +here : string
    +base : string
  }
  class BaseCommand {
    <<abstract>>
    #args : string[]
    +BaseCommand(args : string[])
    +execute()* Promise~void~| void
    #error(msg : string)
    #info(msg : string)
  }
  class ImportGraph {
    -nodes
    -installed
    -closures
    +projectDir : string
    +files : ReadonlySet~string~
    +ImportGraph(projectDir : string, files : ReadonlySet~string~)
    -isInstalled(name : string) boolean
    -node(rel : string) Node | null
    +closure(rel : string) Closure
    +importedBy(tests : readonly string[]) Map~string, string[]~
  }
  class CheckOutcome {
    <<interface>>
    +name : string
    +when : Stage
    +gate : boolean
    +ok : boolean
    +skipped : string
    +runner : 'docker' | 'local' | ''
    +command : string
    +ms : number
    +exit : number | null
    +output : string
    +findings
    +couldNotRun : string
    +measure
  }
  class Thresholds {
    <<interface>>
    +diffCoverage : number | null
    +mutationScore : number | null
    +commitTypes : string[]
    +ci : boolean
  }
  BaseCommand <|-- QualityCommand
  AffectedSelection <|-- AffectedPlan
  QualityCheck --> "1" Stage : when
  QualityConfig --> "0..*" QualityCheck : checks
  AffectedPlan --> "0..*" MatrixLinks : rows
  AffectedPlan --> "1" ImportGraph : graph
  CheckOutcome --> "1" Stage : when
  style BaseCandidate fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style BaseInput fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style BaseResolution fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CheckContext fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style QualityCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `BaseCandidate`, `BaseInput`, `BaseResolution`. Changed: `CheckContext` — added `+baseKnown : boolean`, `+baseSaid : string`, `+baseRef`. Changed: `QualityCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class MatrixLinks {
    <<interface>>
    +requirement : string
    +feature : string | null
    +tests : readonly string[]
    +code : readonly string[]
  }
  class AffectedSelection {
    <<interface>>
    +mode : SelectionMode
    +reason : string
    +cause : FullCause
    +requirements : string[]
    +tests : string[]
  }
  class QualityCheck {
    <<interface>>
    +name : string
    +run : string
    +when : Stage
    +gate : boolean
    +runner : Runner
    +image : string
    +network : boolean
    +shell : boolean
    +volumes : string[]
    +env : string[]
    +timeout : number
    +sarif : string
    +report
    +scope : 'diff' | 'all'
    +profile : string
    +docker : boolean
    +needs : string
  }
  class QualityConfig {
    <<interface>>
    +level : 'basic' | 'strict' | 'custom' | ''
    +diffCoverage : number | null
    +mutationScore : number | null
    +checks : QualityCheck[]
    +commitTypes : string[]
  }
  class CheckContext {
    <<interface>>
    +req : string
    +base : string
    +changedFiles : string[]
    +reportDir : string
    +changedKnown : boolean
  }
  class Stage {
    <<interface>>
    +summary : string
    +rules : string[]
    +nextCommand : string
  }
  class QualityCommand {
    +execute()
  }
  class AffectedPlan {
    <<interface>>
    +base : string | null
    +changed : string[]
    +rows : MatrixLinks[]
    +graph : ImportGraph | null
    +files : Set~string~| null
  }
  class IdCollision {
    <<interface>>
    +id : string
    +here : string
    +base : string
  }
  class BaseCommand {
    <<abstract>>
    #args : string[]
    +BaseCommand(args : string[])
    +execute()* Promise~void~| void
    #error(msg : string)
    #info(msg : string)
  }
  class ImportGraph {
    -nodes
    -installed
    -closures
    +projectDir : string
    +files : ReadonlySet~string~
    +ImportGraph(projectDir : string, files : ReadonlySet~string~)
    -isInstalled(name : string) boolean
    -node(rel : string) Node | null
    +closure(rel : string) Closure
    +importedBy(tests : readonly string[]) Map~string, string[]~
  }
  class CheckOutcome {
    <<interface>>
    +name : string
    +when : Stage
    +gate : boolean
    +ok : boolean
    +skipped : string
    +runner : 'docker' | 'local' | ''
    +command : string
    +ms : number
    +exit : number | null
    +output : string
    +findings
    +couldNotRun : string
    +measure
  }
  class Thresholds {
    <<interface>>
    +diffCoverage : number | null
    +mutationScore : number | null
    +commitTypes : string[]
    +ci : boolean
  }
  BaseCommand <|-- QualityCommand
  AffectedSelection <|-- AffectedPlan
  QualityCheck --> "1" Stage : when
  QualityConfig --> "0..*" QualityCheck : checks
  AffectedPlan --> "0..*" MatrixLinks : rows
  AffectedPlan --> "1" ImportGraph : graph
  CheckOutcome --> "1" Stage : when
```

</details>

## REQ-921 — A base that was named and cannot be used is not replaced

- No screenshots: `specgate doctor` says how to have the runner keep them

### A typo in --base is not silently replaced by main

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A typo in --base is not silently replaced by main
  actor A as Developer
  participant S as System
  Note over A,S: a repository with `main` and a branch started from it
  A->>S: the developer runs `specgate quality run --stage attempt --base mian`
  S-->>A: it warns that the base `mian` was not found, naming it, and does not measure against `main`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class MatrixLinks {
    <<interface>>
    +requirement : string
    +feature : string | null
    +tests : readonly string[]
    +code : readonly string[]
  }
  class AffectedSelection {
    <<interface>>
    +mode : SelectionMode
    +reason : string
    +cause : FullCause
    +requirements : string[]
    +tests : string[]
  }
  class BaseCandidate {
    <<interface>>
    +ref : string
    +source : BaseSource
    +named : boolean
  }
  class BaseInput {
    <<interface>>
    +explicit : string
    +env : Record~string, string | undefined~
    +branch : string
    +prBase : string | null
    +originHead : string | null
  }
  class AffectedPlan {
    <<interface>>
    +base : string | null
    +changed : string[]
    +rows : MatrixLinks[]
    +graph : ImportGraph | null
    +files : Set~string~| null
  }
  class BaseResolution {
    <<interface>>
    +ref : string | null
    +commit : string
    +source : BaseSource | null
    +reason : string
  }
  class Node {
    <<interface>>
    +deps : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class Closure {
    <<interface>>
    +files : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class ImportGraph {
    -nodes
    -installed
    -closures
    +projectDir : string
    +files : ReadonlySet~string~
    +ImportGraph(projectDir : string, files : ReadonlySet~string~)
    -isInstalled(name : string) boolean
    -node(rel : string) Node | null
    +closure(rel : string) Closure
    +importedBy(tests : readonly string[]) Map~string, string[]~
  }
  AffectedSelection <|-- AffectedPlan
  AffectedPlan --> "0..*" MatrixLinks : rows
  AffectedPlan --> "1" ImportGraph : graph
  ImportGraph ..> Node
  ImportGraph ..> Closure
  style BaseCandidate fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style BaseInput fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style BaseResolution fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `BaseCandidate`, `BaseInput`, `BaseResolution`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class MatrixLinks {
    <<interface>>
    +requirement : string
    +feature : string | null
    +tests : readonly string[]
    +code : readonly string[]
  }
  class AffectedSelection {
    <<interface>>
    +mode : SelectionMode
    +reason : string
    +cause : FullCause
    +requirements : string[]
    +tests : string[]
  }
  class AffectedPlan {
    <<interface>>
    +base : string | null
    +changed : string[]
    +rows : MatrixLinks[]
    +graph : ImportGraph | null
    +files : Set~string~| null
  }
  class Node {
    <<interface>>
    +deps : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class Closure {
    <<interface>>
    +files : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class ImportGraph {
    -nodes
    -installed
    -closures
    +projectDir : string
    +files : ReadonlySet~string~
    +ImportGraph(projectDir : string, files : ReadonlySet~string~)
    -isInstalled(name : string) boolean
    -node(rel : string) Node | null
    +closure(rel : string) Closure
    +importedBy(tests : readonly string[]) Map~string, string[]~
  }
  AffectedSelection <|-- AffectedPlan
  AffectedPlan --> "0..*" MatrixLinks : rows
  AffectedPlan --> "1" ImportGraph : graph
  ImportGraph ..> Node
  ImportGraph ..> Closure
```

</details>

## REQ-922 — A stale local branch is not the base

- No screenshots: `specgate doctor` says how to have the runner keep them

### Origin's develop wins over a stale local one

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Origin's develop wins over a stale local one
  actor A as Developer
  participant S as System
  Note over A,S: a clone whose local `develop` is two commits behind `origin/develop`, and `feature/cart` started from `origin/develop`
  A->>S: the developer runs `specgate quality run --stage attempt --json` on `feature/cart`
  S-->>A: the base is `origin/develop`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class BaseResolution {
    <<interface>>
    +ref : string | null
    +commit : string
    +source : BaseSource | null
    +reason : string
  }
  style BaseResolution fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `BaseResolution`.

New since the base.

## REQ-120 — An id taken on the base branch is refused before merge

- No before: `specgate evidence before REQ-120`
- Not delivered yet: `specgate apply REQ-120`

### Two branches, one id

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Two branches, one id
  actor A as Developer
  participant S as System
  Note over A,S: a base branch `develop` whose capability spec declares REQ-003 "Export orders as CSV", and a branch whose open change adds REQ-003 "Refund an order"
  A->>S: the developer runs `specgate check --base develop` on the branch
  S-->>A: the gate fails with `id_taken_on_base`, the message names both titles, and the fix names the next id free on both sides
  S-->>A: the same requirement with the same title on both sides is not a collision
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### No base to compare with

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No base to compare with
  actor A as Developer
  participant S as System
  Note over A,S: a project with no git repository
  A->>S: the developer runs `specgate check`
  S-->>A: the gate does not fail for ids, and says the base comparison was skipped
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A gitflow project compares with develop

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A gitflow project compares with develop
  actor A as Developer
  participant S as System
  Note over A,S: a clone whose remote's default branch is `main`, an `alm.config.yaml` with `pr: base: develop`, and a `develop` branch that declares REQ-003 "Export orders as CSV"
  A->>S: the developer runs `specgate check` with no `--base` on a branch whose open change adds REQ-003 "Refund an order"
  S-->>A: the gate fails with `id_taken_on_base` and says the ids were compared with `develop`
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A requirement the base changed is not an id taken

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A requirement the base changed is not an id taken
  actor A as Developer
  participant S as System
  Note over A,S: a branch started from `develop` when REQ-009 was "An owner's telephone is exactly 10 digits", and `develop` has since renamed REQ-009 "An owner's telephone is 10 digits, or an international number"
  A->>S: the developer runs `specgate check` on the branch, which has not touched REQ-009
  S-->>A: the gate does not fail with `id_taken_on_base` for REQ-009
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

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
  class IdCollision {
    <<interface>>
    +id : string
    +here : string
    +base : string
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
  ICommand <|.. BaseCommand
  AgentDocument --> "0..*" Diagnostic : status
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
  style Diagnostic fill:#fff4d6,stroke:#b7791f,stroke-width:2px
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `Diagnostic` — added `+code : string`, `+target : string`, `+fix : string`, `+file : string`, `+line : number`. Changed: `CheckCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class CreateSpecDrivenAppCommand {
    +execute(args : string[])
  }
  class Diagnostic {
    <<interface>>
    +message : string
    +severity : 'error' | 'warning' | 'info'
  }
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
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
  class IdCollision {
    <<interface>>
    +id : string
    +here : string
    +base : string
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
  ICommand <|.. BaseCommand
  AgentDocument --> "0..*" Diagnostic : status
  CheckCommand ..> AgentIo
  AgentIo ..> AgentDocument
  AgentIo ..> Diagnostic
```

</details>

## REQ-510 — check --affected runs the tests of what the change touches

- No before: `specgate evidence before REQ-510`
- Not delivered yet: `specgate apply REQ-510`

### One requirement's code changed on a branch

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title One requirement's code changed on a branch
  actor A as Developer
  participant S as System
  Note over A,S: a git project on `main` whose REQ-001 and REQ-002 each have a source file and a test file that name them, with `test_cmd` `node run-tests.js {files}`, and a branch where only REQ-001's source file changed
  A->>S: a tool runs `specgate check --affected --json`
  S-->>A: it exits 0, `selection.mode` is `affected`, `requirements` is `["REQ-001"]`, `tests` is REQ-001's test file alone, and the tests stage ran `node run-tests.js` with that one file
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ChangedFile {
    <<interface>>
    +path : string
    +kind : ChangeKind
    +lines : number[] | null
    +text : string
  }
  class MatrixLinks {
    <<interface>>
    +requirement : string
    +feature : string | null
    +tests : readonly string[]
    +code : readonly string[]
  }
  class AffectedInput {
    <<interface>>
    +changed : readonly ChangedFile[]
    +rows : readonly MatrixLinks[]
    +texts : ReadonlyMap~string, string~
    +isTest : (path: string)
    +exists : (path: string)
    +importedBy : ReadonlyMap~string, readonly string[]~
    +fullOn : readonly string[]
  }
  class AffectedSelection {
    <<interface>>
    +mode : SelectionMode
    +reason : string
    +cause : FullCause
    +requirements : string[]
    +tests : string[]
  }
  class FilledCommand {
    <<interface>>
    +command : string
    +fullBecause : string | null
    +cause : FullCause | null
    +finding : 'affected_needs_files' | null
  }
  class ImportScan {
    <<interface>>
    +specifiers : string[]
    +dynamic : boolean
  }
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
  }
  class AffectedPlan {
    <<interface>>
    +base : string | null
    +changed : string[]
    +rows : MatrixLinks[]
    +graph : ImportGraph | null
    +files : Set~string~| null
  }
  class Node {
    <<interface>>
    +deps : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class Closure {
    <<interface>>
    +files : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class ImportGraph {
    -nodes
    -installed
    -closures
    +projectDir : string
    +files : ReadonlySet~string~
    +ImportGraph(projectDir : string, files : ReadonlySet~string~)
    -isInstalled(name : string) boolean
    -node(rel : string) Node | null
    +closure(rel : string) Closure
    +importedBy(tests : readonly string[]) Map~string, string[]~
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
  class Finding {
    <<interface>>
    +severity : 'error' | 'warning' | 'info'
    +code : string
    +message : string
    +target : string
    +fix : string
    +file : string
    +line : number
  }
  class SpecgateApiError {
    <<interface>>
    +code
    +fix : string
  }
  AffectedSelection <|-- AffectedPlan
  AffectedInput --> "0..*" ChangedFile : changed
  AffectedInput --> "0..*" MatrixLinks : rows
  AffectedPlan --> "0..*" MatrixLinks : rows
  AffectedPlan --> "1" ImportGraph : graph
  LastCheck --> "1" TestSelection : selection
  TestPlan --> "1" TestSelection : selection
  ImportGraph ..> Node
  ImportGraph ..> Closure
  style CheckCommand fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `CheckCommand` — `execute()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ChangedFile {
    <<interface>>
    +path : string
    +kind : ChangeKind
    +lines : number[] | null
    +text : string
  }
  class MatrixLinks {
    <<interface>>
    +requirement : string
    +feature : string | null
    +tests : readonly string[]
    +code : readonly string[]
  }
  class AffectedInput {
    <<interface>>
    +changed : readonly ChangedFile[]
    +rows : readonly MatrixLinks[]
    +texts : ReadonlyMap~string, string~
    +isTest : (path: string)
    +exists : (path: string)
    +importedBy : ReadonlyMap~string, readonly string[]~
    +fullOn : readonly string[]
  }
  class AffectedSelection {
    <<interface>>
    +mode : SelectionMode
    +reason : string
    +cause : FullCause
    +requirements : string[]
    +tests : string[]
  }
  class FilledCommand {
    <<interface>>
    +command : string
    +fullBecause : string | null
    +cause : FullCause | null
    +finding : 'affected_needs_files' | null
  }
  class ImportScan {
    <<interface>>
    +specifiers : string[]
    +dynamic : boolean
  }
  class CheckCommand {
    -last(io : AgentIo, projectDir : string)
    -writeBaseline(io : AgentIo, projectDir : string)
    +execute() Promise~void~
  }
  class AffectedPlan {
    <<interface>>
    +base : string | null
    +changed : string[]
    +rows : MatrixLinks[]
    +graph : ImportGraph | null
    +files : Set~string~| null
  }
  class Node {
    <<interface>>
    +deps : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class Closure {
    <<interface>>
    +files : string[]
    +opaque : boolean
    +beyond : boolean
  }
  class ImportGraph {
    -nodes
    -installed
    -closures
    +projectDir : string
    +files : ReadonlySet~string~
    +ImportGraph(projectDir : string, files : ReadonlySet~string~)
    -isInstalled(name : string) boolean
    -node(rel : string) Node | null
    +closure(rel : string) Closure
    +importedBy(tests : readonly string[]) Map~string, string[]~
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
  class Finding {
    <<interface>>
    +severity : 'error' | 'warning' | 'info'
    +code : string
    +message : string
    +target : string
    +fix : string
    +file : string
    +line : number
  }
  class SpecgateApiError {
    <<interface>>
    +code
    +fix : string
  }
  AffectedSelection <|-- AffectedPlan
  AffectedInput --> "0..*" ChangedFile : changed
  AffectedInput --> "0..*" MatrixLinks : rows
  AffectedPlan --> "0..*" MatrixLinks : rows
  AffectedPlan --> "1" ImportGraph : graph
  LastCheck --> "1" TestSelection : selection
  TestPlan --> "1" TestSelection : selection
  ImportGraph ..> Node
  ImportGraph ..> Closure
```

</details>
