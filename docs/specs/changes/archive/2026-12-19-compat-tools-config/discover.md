# Discover: compat-tools-config

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Before a release, a maintainer proves that Specgate works with the real agent
tools. The list of tools is fixed, so when a maintainer can no longer run one of
them, every release fails for a tool nobody can examine. It happened with
1.10.0: OpenCode's free usage had run out, the maintainer no longer uses it, and
the release shipped with the check failing. A check that always fails is
ignored, and then it stops protecting the tools that do matter (#612).

## Use case

1. A maintainer writes down, in the repository, which tools a release must be examined with and which are optional.
2. They run the exam without naming a tool: only the required ones run.
3. They check the release: it passes when the required tools are green, and says when each optional tool was last examined.
4. Whoever reviews the repository sees the list, and any change to it, like any other file.

## Acceptance criteria

- AC-1: With no list, everything is as today: the three tools are required.
- AC-2: A release is held back only by its required tools.
- AC-3: An optional tool is never silently forgotten: the check says the latest version it was examined with, or that it never was.
- AC-4: An exam with no tool named runs the required ones; an optional one runs when it is named.
- AC-5: A list with a mistake in it is refused with how to fix it; it is never read as "nothing is required".
