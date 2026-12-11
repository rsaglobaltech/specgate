# Evidence — approval-github-review

> Written by `specgate evidence approval-github-review` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-880 — Who may approve, in the gate's policy

- No screenshots: `specgate doctor` says how to have the runner keep them

### Written on one line

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Written on one line
  actor A as Developer
  participant S as System
  Note over A,S: a project whose `.specgate/gate.yaml` says `approval: { via: github_review, approvers: [ana, luis] }`
  A->>S: `specgate validate --strict` runs
  S-->>A: it reports no `gate_policy_invalid`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A policy that cannot be read

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A policy that cannot be read
  actor A as Developer
  participant S as System
  Note over A,S: a `.specgate/gate.yaml` whose `approval:` says `via: signature` and lists no approvers
  A->>S: `specgate validate --strict` runs
  S-->>A: it fails with `gate_policy_invalid` naming `signature` and the empty list of approvers
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### No policy, nothing changes

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No policy, nothing changes
  actor A as Developer
  participant S as System
  Note over A,S: a branch that approves the change export-csv, in a project whose gate.yaml has no `approval:`, inside a pull request's CI
  A->>S: `specgate check` runs
  S-->>A: it reads no review and says nothing of reviews
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class GatePolicy {
    <<interface>>
    +source : 'file' | 'default'
    +preset : Preset
    +rules : Readonly~Record~Rule, Level~~
    +enforceFrom : string
    +bdd : 'required'
    +link : 'strict'
    +evidence : 'required'
    +approval : ApprovalPolicy
    +problems : ReadonlyArray~
  }
  class ApprovalPolicy {
    <<interface>>
    +via : 'github_review'
    +approvers : readonly string[]
  }
  GatePolicy --> "1" ApprovalPolicy : approval
  style ApprovalPolicy fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style GatePolicy fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `ApprovalPolicy`. Changed: `GatePolicy` — added `+approval : ApprovalPolicy`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class GatePolicy {
    <<interface>>
    +source : 'file' | 'default'
    +preset : Preset
    +rules : Readonly~Record~Rule, Level~~
    +enforceFrom : string
    +bdd : 'required'
    +link : 'strict'
    +evidence : 'required'
    +problems : ReadonlyArray~
  }
```

</details>

## REQ-881 — The changes a pull request carries

- No screenshots: `specgate doctor` says how to have the runner keep them

### Approved on the branch

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Approved on the branch
  actor A as Developer
  participant S as System
  Note over A,S: a branch of main that approves the open change export-csv
  A->>S: `specgate check --base main` runs with the approval policy and no pull request
  S-->>A: it names export-csv as a change whose approval was not checked
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Approved on the base, archived on the branch

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Approved on the base, archived on the branch
  actor A as Developer
  participant S as System
  Note over A,S: export-csv approved on main, and a branch that only archives it
  A->>S: `specgate check --base main` runs with the approval policy
  S-->>A: it names no change of the branch
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Approved and archived on the branch

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Approved and archived on the branch
  actor A as Developer
  participant S as System
  Note over A,S: a branch of main that approves export-csv and archives it
  A->>S: `specgate check --base main` runs with the approval policy and no pull request
  S-->>A: it names export-csv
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

## REQ-882 — An approval counts once an approver approves the pull request

- No screenshots: `specgate doctor` says how to have the runner keep them

### No review

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No review
  actor A as Developer
  participant S as System
  Note over A,S: a branch that approves export-csv, under `approvers: [ana, luis]`, in the CI of pull request 7, which has no review
  A->>S: `specgate check` runs
  S-->>A: it fails with `approval_review_missing` naming export-csv, pull request 7, ana and luis
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Approved by a listed approver

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Approved by a listed approver
  actor A as Developer
  participant S as System
  Note over A,S: the same pull request, approved on GitHub by Ana
  A->>S: `specgate check` runs
  S-->>A: it says nothing of `approval_review_missing`, and the gate passes
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Approved by someone else, or taken back

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Approved by someone else, or taken back
  actor A as Developer
  participant S as System
  Note over A,S: the same pull request, approved by mallory, who is not listed, and by luis, whose later review requests changes
  A->>S: `specgate check` runs
  S-->>A: it fails with `approval_review_missing` naming export-csv
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-883 — When the reviews cannot be read

- No screenshots: `specgate doctor` says how to have the runner keep them

### No token

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No token
  actor A as Developer
  participant S as System
  Note over A,S: a branch that approves export-csv, in the CI of pull request 7, with no `GITHUB_TOKEN`
  A->>S: `specgate check` runs
  S-->>A: it fails with `approval_review_unavailable`, saying no token was given
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### GitHub refuses

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title GitHub refuses
  actor A as Developer
  participant S as System
  Note over A,S: the same pull request, with a token that GitHub answers with 403
  A->>S: `specgate check` runs
  S-->>A: it fails with `approval_review_unavailable` naming 403
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### No pull request

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title No pull request
  actor A as Developer
  participant S as System
  Note over A,S: a branch that approves export-csv, on a machine with no pull request to read
  A->>S: `specgate check` runs
  S-->>A: it warns with `approval_review_not_checked` naming export-csv, and the gate passes
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.
