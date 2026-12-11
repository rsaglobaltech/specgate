# Discover: lean-mcp-help

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #589, from the review of microsoft/FreeHand ("give the model a shell,
its own memory and a meter"). An agent's context is spent before the person's
first message on what the tools say about themselves.

- Specgate's MCP server lists every tool it has — 67 of them, about 17 KB —
  to every client at start-up, and the compatibility runs show agents calling
  none of them (mcpCalls = 0). The cost is paid in every session; the benefit
  is not taken.
- `specgate --help` is written for a person. An agent that wants to know a
  command's flags, the fields of its machine-readable answer or the codes it can report
  has nowhere to ask, so the rules files and commands preload the workflow
  instead.

What must hold does not change: the gate, the write scope and who decides
stay as they are. What changes is how the agent is told.

## Use case

1. An MCP client starts the server and is shown a handful of tools: the ones
   an agent needs first, and two that open the rest.
2. The agent asks the server what else there is, and for the arguments of one
   tool, when it needs it.
3. It runs that tool through the server — or by its own name, as before —
   and is refused exactly where a direct call is refused.
4. A team whose client wants every tool listed says so once.
5. An agent with a shell asks a command for its machine-readable help and gets the
   command's flags, the fields of its answer, the tool that fronts it and the
   codes it can report, as one document.
6. It asks the CLI's machine-readable help for the commands there are.

## Acceptance criteria

- AC-1: The server lists a few tools, within a size budget the requirement
  states, and a test measures it.
- AC-2: Every tool that existed is still callable by its name: removing one
  would break a client within the same major version.
- AC-3: A tool lists every tool with one line each, and gives any one tool's
  description and arguments.
- AC-4: A tool runs any other tool by name, refused exactly where the direct
  call is refused (the contract-edit guard included).
- AC-5: An environment setting lists every tool as before, for a client that
  wants it.
- AC-6: A command's (or sub-command's) machine-readable help is one
  document: the command, what it does, its usage, its sub-commands, its flags
  with their argument and description, its answer contract and the fields the
  published contract records for its answer, the MCP tool that fronts it and
  the diagnostic codes its code can report.
- AC-7: For every command there is, the flags its machine-readable help lists are the
  flags its human help lists, and a test holds them to it.
- AC-8: The CLI's machine-readable help lists every command with what it does and its
  sub-commands.
- AC-9: The change is noted in the changelog as a change in what MCP clients
  are shown, with every tool still callable.
