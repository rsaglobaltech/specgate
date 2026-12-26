# Evidence — no-hidden-change

> Written by `specgate evidence no-hidden-change` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-1027 — A copy of the old text hides no change

- No before: `specgate evidence before REQ-1027`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The requirement changed, its old text in another file

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The requirement changed, its old text in another file
  actor A as Developer
  participant S as System
  Note over A,S: REQ-031 Implemented on main under the preset strict, and a branch that changes its sentence in `spec.md` and copies the old one into a specification that is read before
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: the gate fails with `contract_changed_on_branch` naming REQ-031 and `spec.md`, with the sentence before and after
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The requirement emptied, its old text in another file

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The requirement emptied, its old text in another file
  actor A as Developer
  participant S as System
  Note over A,S: REQ-031 Implemented on main under the preset standard, and a branch that empties it in `spec.md` and keeps a copy of the old one elsewhere
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: the gate fails with `contract_changed_on_branch` naming REQ-031
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A scenario changed, the old one above it

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A scenario changed, the old one above it
  actor A as Developer
  participant S as System
  Note over A,S: SCN-031a delivered on main under the preset strict, and a branch whose feature file has the old scenario and, below it, another with the same identifier and another result
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: the gate fails with `contract_changed_on_branch` naming SCN-031a and both results
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Moved, or said twice in the same words

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Moved, or said twice in the same words
  actor A as Developer
  participant S as System
  Note over A,S: a branch that moves REQ-031 from `spec.md` to a capability, and another that copies it there word for word
  A->>S: the Developer runs `specgate check --base main` on each
  S-->>A: the gate says nothing of REQ-031
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### One identifier for several scenarios

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title One identifier for several scenarios
  actor A as Developer
  participant S as System
  Note over A,S: SCN-031a on two scenarios of main, one per kind of customer, and a branch that changes only the code
  A->>S: the Developer runs `specgate check --base main`
  S-->>A: the gate says nothing of SCN-031a
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ContractScenario {
    <<interface>>
    +label : string
    +name : string
    +text : string
    +file : string
  }
  class ContractRequirement {
    <<interface>>
    +id : string
    +title : string
    +text : string
    +scenarios : ContractScenario[]
    +features : ContractScenario[]
    +trace : Record~string, string~
    +delivered : boolean
    +file : string
    +others : ContractRequirement[]
  }
  class ContractDifference {
    <<interface>>
    +id : string
    +what : string[]
    +weakens : boolean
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
  ContractRequirement --> "0..*" ContractScenario : scenarios
  ContractRequirement --> "0..*" ContractScenario : features
  style ContractScenario fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ContractRequirement fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ContractDifference fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style BranchChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style ApprovedChange fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `ContractScenario`, `ContractRequirement`, `ContractDifference`, `BranchChange`, `ApprovedChange`.

New since the base.
