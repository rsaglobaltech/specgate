# Evidence — release-next-first

> Written by `specgate evidence release-next-first` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-556 — npm publishes through trusted publishing

- No before: `specgate evidence before REQ-556`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The publish job is ready for OIDC

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The publish job is ready for OIDC
  actor A as Maintainer
  participant S as System
  Note over A,S: the repository's `publish-npm.yml`
  A->>S: a maintainer reads its publish job
  S-->>A: it grants `id-token: write`, installs npm 11.5.1 or later before publishing, and passes `NPM_TOKEN` only to the version check and the publish steps
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

## REQ-572 — A published version is installed and used

- No before: `specgate evidence before REQ-572`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The published package, installed

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The published package, installed
  actor A as Maintainer
  participant S as System
  Note over A,S: the publish workflow
  A->>S: a version is published
  S-->>A: a job after it installs that version from npm, checks its dist-tag, and runs `--version`, `init` and `status`
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

## REQ-1038 — Nobody gets a version by default before it was tried

- No before: `specgate evidence before REQ-1038`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The trial fails

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The trial fails
  actor A as Maintainer
  participant S as System
  Note over A,S: a tag of a final version whose installed package does not answer
  A->>S: the release runs
  S-->>A: npm keeps its `latest`, and the jobs of GitHub Packages and Docker do not start
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### npm refuses the publish

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title npm refuses the publish
  actor A as Maintainer
  participant S as System
  Note over A,S: a tag whose publish to npm fails
  A->>S: the release runs
  S-->>A: neither the trial, nor `latest`, nor GitHub Packages, nor Docker runs
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A release candidate

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A release candidate
  actor A as Maintainer
  participant S as System
  Note over A,S: the tag v1.13.0-rc.1
  A->>S: the release runs and the trial passes
  S-->>A: it is published under `next` on npm and GitHub Packages and by its version on Docker, and `latest` does not move
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-1039 — A release can be undone without a stored token

- No before: `specgate evidence before REQ-1039`
- No screenshots: `specgate doctor` says how to have the runner keep them

### What the owner runs

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title What the owner runs
  actor A as Maintainer
  participant S as System
  Note over A,S: 1.12.1 published and failing, and 1.12.0 good
  A->>S: a maintainer runs the rollback as a dry run
  S-->>A: its summary has `npm dist-tag add` for 1.12.0 and `npm deprecate` for 1.12.1, with the reason, and nothing changes
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### npm was not moved yet

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title npm was not moved yet
  actor A as Maintainer
  participant S as System
  Note over A,S: npm's `latest` still names 1.12.1
  A->>S: a maintainer runs the rollback for real
  S-->>A: it fails saying so, with the two commands, and the other places do not change
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.
