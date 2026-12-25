# Discover: propose-from-model

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

A team that models its domain in a workshop can go from its boards to a draft
with one command since REQ-657. Nobody can find it: neither the help, nor the
guides, nor what an agent is told name it. Used as a person would on 2026-12-24,
it also answered a program with an internal error whenever something was wrong,
said nothing when the boards were read a second time, and refused the folder
where the boards are.

## Use case

1. A person looks how to open a change and finds the workshop's boards beside
   the brief and the ticket.
2. They name the folder of the boards. Each bounded context becomes a module, and
   the first is drafted, by their agent when they name one.
3. Weeks later the boards changed: they run the same command, the models are
   written again, and they are told what to do next.

## Acceptance criteria

- AC-1: Whoever knows only the help or the guides finds the command.
- AC-2: The folder of the boards is enough.
- AC-3: What is wrong is said in words, to a person and to a program.
- AC-4: Running it again says what changed and what is next.

## Open points

- Assumed: "a model" is the domain model of a workshop, exported by DDD Toolbox, as in REQ-657; no other format is read.
- Assumed: in a folder, what is not a board is left out and named; the folders inside it are not read.
- Assumed: a model written again replaces the file under docs/brief/models, as today: the boards are the source.
