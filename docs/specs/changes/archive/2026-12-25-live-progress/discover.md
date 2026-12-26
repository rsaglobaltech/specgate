# Discover: live-progress

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

A command that runs a project's tests can take minutes, and until it ends it
shows one still line. A person cannot tell whether it works, what it is on or
how long is left, and stops it or stops using it. The studio can already show
the stage and its output, because `check` and `apply` write them as they go;
the terminal cannot.

## Use case

1. A person runs any command that takes a while.
2. Under the step it is on, they see how long it has run, about how long is
   left, and what it is working on, changing as it works.
3. When the step ends, the live lines go and its result stays, as today.
4. In CI, and when a program reads the output, nothing changes.

## Acceptance criteria

- AC-1: Every command that takes more than a second shows it, the same way.
- AC-2: The time left is said only when there is a past run to compute it from,
  and never pretends to be exact.
- AC-3: What the command prints when it ends, and what CI and programs read, are
  the same as today.

## Limits

- The bar is the time against the last run's, not a count of tests.
- What it is working on is the last line its tool printed: a tool that prints
  nothing until it ends shows none.
