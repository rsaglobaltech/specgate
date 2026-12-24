# Discover: hostile-text

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The gate reads text that others write: a pull request can bring any. All 1,445
search patterns of the code were tried with hostile text on 2026-12-24: 110 get
slow, none explodes. Then 54 hostile files were given to the gate itself: two
left it hanging, both for one old pattern. Two more ways were found by hand: a
search pattern, or a name with many wildcards, written in the project's own
settings. A pull request can already stop a CI with its own tests, so this is a
fault to repair and not an open door.

## Use case

1. A pull request brings a file with thousands of empty lines, or a rule whose
   pattern never ends.
2. The gate answers as usual, or says which rule did not end.

## Acceptance criteria

- AC-1: No file of a specification or a feature leaves the gate hanging.
- AC-2: A pattern written in the project that does not end is named, and the gate
  fails for it.
- AC-3: Names with wildcards match what they matched before.
- AC-4: The gate takes no longer than today on a normal project.

## Open points

- Assumed: the slow patterns that no file reached in the trial stay as they are; rewriting 109 of them risks more than it repairs.
- Assumed: no limit on the size of a file: a large one is not a fault.
- Assumed: five seconds for each rule's pattern over the whole project; a rule that needs more is written better.
