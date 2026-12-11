# Evidence — lean-mcp-help

> Written by `specgate evidence lean-mcp-help` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-865 — The MCP server lists a few tools, within 4 KB

- No screenshots: `specgate doctor` says how to have the runner keep them

### The list is short

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The list is short
  actor A as Developer
  participant S as System
  Note over A,S: the MCP server with no `SPECGATE_MCP_TOOLS`
  A->>S: a client sends `tools/list`
  S-->>A: it lists `specgate_status`, `specgate_change_instructions`, `specgate_check`, `mark_requirement_done`, `read_spec`, `specgate_describe` and `specgate_call`, and the answer's JSON is at most 4,096 bytes
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A tool left off the list still answers by its name

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A tool left off the list still answers by its name
  actor A as Developer
  participant S as System
  Note over A,S: the MCP server with no `SPECGATE_MCP_TOOLS`
  A->>S: a client calls `specgate_new`, which is not listed, by its name
  S-->>A: the server runs it, and it is refused as before while no change is open and contract edits are not allowed
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A client that wants every tool

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A client that wants every tool
  actor A as Developer
  participant S as System
  Note over A,S: the MCP server with `SPECGATE_MCP_TOOLS=all`
  A->>S: a client sends `tools/list`
  S-->>A: it lists every tool the server has, `specgate_describe` and `specgate_call` included
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class LspServer {
    -buffer : string
    -shuttingDown : boolean
    +start()
    +stop()
    +send(message : LspMessage)
    +isTraceability(uri : string) boolean
    +toLspDiagnostics(diags : SpecDiagnostic[]) LspDiagnostic[]
    +publish(uri : string, text : string)
    +handle(msg : LspMessage)
    +onChunk(chunk : Buffer)
  }
  class CallRoute {
    <<interface>>
    +tool : ITool | undefined
    +name : string
    +via : string
    +known : boolean
  }
  class DescribeTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~) unknown
  }
  class CallTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~) unknown
  }
  class ITool {
    <<interface>>
    +name : string
    +description : string
    +inputSchema : Record~string, unknown~
    +specgate : string
    +handler(args : Record~string, unknown~)* unknown
  }
  class ReadSpecTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~)
  }
  class ListRequirementsTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~)
  }
  class UpdateTraceabilityTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~)
  }
  class IServer {
    <<interface>>
    +start()*
    +stop()*
  }
  class JsonRpcMessage {
    <<interface>>
    +jsonrpc : string
    +id : number | string | null
    +method : string
    +params : unknown
    +result : unknown
    +error
  }
  class ToolsCallParams {
    <<interface>>
    +name : string
    +arguments : Record~string, unknown~
  }
  class PackageManifest {
    <<interface>>
    +name : unknown
    +version : string
  }
  class McpServer {
    -buffer : string
    -framing : 'line' | 'header'
    +start()
    +stop()
    +readMessage(chunk : Buffer | string) JsonRpcMessage[]
    +writeMessage(message : JsonRpcMessage)
    -writeError(id : string | number | null, code : number, message : string, data : unknown)
    -writeResult(id : string | number | null, result : unknown)
    +handleMessage(msg : JsonRpcMessage)
  }
  IServer <|.. LspServer
  ITool <|.. DescribeTool
  ITool <|.. CallTool
  ITool <|.. ReadSpecTool
  ITool <|.. ListRequirementsTool
  ITool <|.. UpdateTraceabilityTool
  IServer <|.. McpServer
  CallRoute --> "1" ITool : tool
  McpServer ..> JsonRpcMessage
  style CallRoute fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style DescribeTool fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CallTool fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style McpServer fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `CallRoute`, `DescribeTool`, `CallTool`. Changed: `McpServer` — `handleMessage()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class LspServer {
    -buffer : string
    -shuttingDown : boolean
    +start()
    +stop()
    +send(message : LspMessage)
    +isTraceability(uri : string) boolean
    +toLspDiagnostics(diags : SpecDiagnostic[]) LspDiagnostic[]
    +publish(uri : string, text : string)
    +handle(msg : LspMessage)
    +onChunk(chunk : Buffer)
  }
  class ITool {
    <<interface>>
    +name : string
    +description : string
    +inputSchema : Record~string, unknown~
    +specgate : string
    +handler(args : Record~string, unknown~)* unknown
  }
  class ReadSpecTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~)
  }
  class ListRequirementsTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~)
  }
  class UpdateTraceabilityTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~)
  }
  class IServer {
    <<interface>>
    +start()*
    +stop()*
  }
  class JsonRpcMessage {
    <<interface>>
    +jsonrpc : string
    +id : number | string | null
    +method : string
    +params : unknown
    +result : unknown
    +error
  }
  class ToolsCallParams {
    <<interface>>
    +name : string
    +arguments : Record~string, unknown~
  }
  class PackageManifest {
    <<interface>>
    +name : unknown
    +version : string
  }
  class McpServer {
    -buffer : string
    -framing : 'line' | 'header'
    +start()
    +stop()
    +readMessage(chunk : Buffer | string) JsonRpcMessage[]
    +writeMessage(message : JsonRpcMessage)
    -writeError(id : string | number | null, code : number, message : string, data : unknown)
    -writeResult(id : string | number | null, result : unknown)
    +handleMessage(msg : JsonRpcMessage)
  }
  IServer <|.. LspServer
  ITool <|.. ReadSpecTool
  ITool <|.. ListRequirementsTool
  ITool <|.. UpdateTraceabilityTool
  IServer <|.. McpServer
  McpServer ..> JsonRpcMessage
```

</details>

## REQ-866 — `specgate_describe` tells the agent what else there is

- No screenshots: `specgate doctor` says how to have the runner keep them

### Every tool, one line each

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Every tool, one line each
  actor A as Developer
  participant S as System
  Note over A,S: the MCP server
  A->>S: a client calls `specgate_describe` with no argument
  S-->>A: the answer has one entry per tool the server has, each with its name, a summary of one line and `listed`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### One tool, in full

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title One tool, in full
  actor A as Developer
  participant S as System
  Note over A,S: the MCP server
  A->>S: a client calls `specgate_describe` with `name: "specgate_new"`
  S-->>A: the answer has its description, an input schema whose `required` names `projectDir` and `title`, and the command `new`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A name no tool has

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A name no tool has
  actor A as Developer
  participant S as System
  Note over A,S: the MCP server
  A->>S: a client calls `specgate_describe` with `name: "specgate_nope"`
  S-->>A: the call is an error that says no tool has that name and names `specgate_describe`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-867 — `specgate_call` runs any tool, under the same guards

- No screenshots: `specgate doctor` says how to have the runner keep them

### The same answer as the direct call

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The same answer as the direct call
  actor A as Developer
  participant S as System
  Note over A,S: a project, and the MCP server
  A->>S: a client calls `specgate_call` with `name: "read_spec"` and the project as `projectDir`
  S-->>A: the answer is the one a direct call of `read_spec` with the same arguments gives
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The guard holds through it

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The guard holds through it
  actor A as Developer
  participant S as System
  Note over A,S: a project with no open change and contract edits not allowed
  A->>S: a client calls `specgate_call` with `name: "specgate_new"`
  S-->>A: the call is refused with the same reason a direct call of `specgate_new` gives, naming `mcpAllowContractEdits`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Not itself, not a name no tool has

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Not itself, not a name no tool has
  actor A as Developer
  participant S as System
  Note over A,S: the MCP server
  A->>S: a client calls `specgate_call` with `name: "specgate_call"`, and then with `name: "specgate_nope"`
  S-->>A: both calls are errors, and nothing runs
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class LspServer {
    -buffer : string
    -shuttingDown : boolean
    +start()
    +stop()
    +send(message : LspMessage)
    +isTraceability(uri : string) boolean
    +toLspDiagnostics(diags : SpecDiagnostic[]) LspDiagnostic[]
    +publish(uri : string, text : string)
    +handle(msg : LspMessage)
    +onChunk(chunk : Buffer)
  }
  class CallRoute {
    <<interface>>
    +tool : ITool | undefined
    +name : string
    +via : string
    +known : boolean
  }
  class DescribeTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~) unknown
  }
  class CallTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~) unknown
  }
  class ITool {
    <<interface>>
    +name : string
    +description : string
    +inputSchema : Record~string, unknown~
    +specgate : string
    +handler(args : Record~string, unknown~)* unknown
  }
  class ReadSpecTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~)
  }
  class ListRequirementsTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~)
  }
  class UpdateTraceabilityTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~)
  }
  class IServer {
    <<interface>>
    +start()*
    +stop()*
  }
  class JsonRpcMessage {
    <<interface>>
    +jsonrpc : string
    +id : number | string | null
    +method : string
    +params : unknown
    +result : unknown
    +error
  }
  class ToolsCallParams {
    <<interface>>
    +name : string
    +arguments : Record~string, unknown~
  }
  class PackageManifest {
    <<interface>>
    +name : unknown
    +version : string
  }
  class McpServer {
    -buffer : string
    -framing : 'line' | 'header'
    +start()
    +stop()
    +readMessage(chunk : Buffer | string) JsonRpcMessage[]
    +writeMessage(message : JsonRpcMessage)
    -writeError(id : string | number | null, code : number, message : string, data : unknown)
    -writeResult(id : string | number | null, result : unknown)
    +handleMessage(msg : JsonRpcMessage)
  }
  IServer <|.. LspServer
  ITool <|.. DescribeTool
  ITool <|.. CallTool
  ITool <|.. ReadSpecTool
  ITool <|.. ListRequirementsTool
  ITool <|.. UpdateTraceabilityTool
  IServer <|.. McpServer
  CallRoute --> "1" ITool : tool
  McpServer ..> JsonRpcMessage
  style CallRoute fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style DescribeTool fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style CallTool fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
  style McpServer fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

New since the base: `CallRoute`, `DescribeTool`, `CallTool`. Changed: `McpServer` — `handleMessage()` rewritten.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class LspServer {
    -buffer : string
    -shuttingDown : boolean
    +start()
    +stop()
    +send(message : LspMessage)
    +isTraceability(uri : string) boolean
    +toLspDiagnostics(diags : SpecDiagnostic[]) LspDiagnostic[]
    +publish(uri : string, text : string)
    +handle(msg : LspMessage)
    +onChunk(chunk : Buffer)
  }
  class ITool {
    <<interface>>
    +name : string
    +description : string
    +inputSchema : Record~string, unknown~
    +specgate : string
    +handler(args : Record~string, unknown~)* unknown
  }
  class ReadSpecTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~)
  }
  class ListRequirementsTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~)
  }
  class UpdateTraceabilityTool {
    +name
    +description
    +inputSchema
    +handler(args : Record~string, unknown~)
  }
  class IServer {
    <<interface>>
    +start()*
    +stop()*
  }
  class JsonRpcMessage {
    <<interface>>
    +jsonrpc : string
    +id : number | string | null
    +method : string
    +params : unknown
    +result : unknown
    +error
  }
  class ToolsCallParams {
    <<interface>>
    +name : string
    +arguments : Record~string, unknown~
  }
  class PackageManifest {
    <<interface>>
    +name : unknown
    +version : string
  }
  class McpServer {
    -buffer : string
    -framing : 'line' | 'header'
    +start()
    +stop()
    +readMessage(chunk : Buffer | string) JsonRpcMessage[]
    +writeMessage(message : JsonRpcMessage)
    -writeError(id : string | number | null, code : number, message : string, data : unknown)
    -writeResult(id : string | number | null, result : unknown)
    +handleMessage(msg : JsonRpcMessage)
  }
  IServer <|.. LspServer
  ITool <|.. ReadSpecTool
  ITool <|.. ListRequirementsTool
  ITool <|.. UpdateTraceabilityTool
  IServer <|.. McpServer
  McpServer ..> JsonRpcMessage
```

</details>

## REQ-868 — `specgate <command> --help --json` describes the command as one JSON document

- No screenshots: `specgate doctor` says how to have the runner keep them

### One command, as JSON

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title One command, as JSON
  actor A as Developer
  participant S as System
  Note over A,S: the CLI
  A->>S: an agent runs `specgate status --help --json`
  S-->>A: stdout is one JSON document with `command` `status`, its summary, `json.key` `status`, `jsonFields` including `next.argv:array`, `mcp` `specgate_status`, `--project-dir` among its flags, and `diagnostics` as a list
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A sub-command, with its argument

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A sub-command, with its argument
  actor A as Developer
  participant S as System
  Note over A,S: the CLI
  A->>S: an agent runs `specgate change new --help --json`
  S-->>A: `command` is `change new`, `mcp` is `specgate_change_new`, and the flag `--capability` has its argument
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Every command's flags are its help's flags

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Every command's flags are its help's flags
  actor A as Developer
  participant S as System
  Note over A,S: every command and sub-command the CLI has
  A->>S: a test runs each with `--help --json` and with `--help`
  S-->>A: each answer is JSON, and its flags are exactly the flags the human help lists
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A name that is no command

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A name that is no command
  actor A as Developer
  participant S as System
  Note over A,S: the CLI
  A->>S: an agent runs `specgate nope --help --json`
  S-->>A: it exits 2 and stdout is a JSON document whose diagnostic names `nope`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-869 — `specgate --help --json` lists the commands

- No screenshots: `specgate doctor` says how to have the runner keep them

### Every command, as JSON

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Every command, as JSON
  actor A as Developer
  participant S as System
  Note over A,S: the CLI
  A->>S: an agent runs `specgate --help --json`
  S-->>A: stdout is one JSON document with the CLI's version and one entry per command of the surface, `change` with its sub-command `new`
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.
