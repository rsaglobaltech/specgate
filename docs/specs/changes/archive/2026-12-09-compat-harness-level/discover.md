# Discover: compat-harness-level

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #591, part one. Release 1.10 changes what a model reads when Specgate's
harness hands it a requirement (#584–#588): fewer contradictory rules, the gate
as something it can run, full failure output as files, a prompt per role, its
limits stated. Whether those changes help, and for which models, has to be
measured, not argued. A study of agent harnesses (Freehand, December 2026)
found that a lean prompt helps the strongest models and hurts weaker ones.

The compatibility exam measures an agent tool working in a project with
Specgate's rules, skills, server and plugin. It never runs the harness, so the
prompt those changes touch is not measured at all. Its records also hold no
count of attempts and no size of what the model was given.

## Use case

1. The Developer runs the exam at a new level for a tool and a model, on the
   tasks that name a requirement.
2. At that level the harness hands the requirement to the agent, as it does for
   a team, retries on failure, and the run is judged like any other.
3. Each run records how many attempts it took, how large the first prompt was,
   and what the agent used over all attempts.
4. The report shows those beside the verdict, so two Specgate versions, or two
   models, can be compared on the same task.

## Acceptance criteria

- AC-1: A level exists at which the agent receives the requirement only through the harness, with the harness's own retries.
- AC-2: A run at that level is judged by the same verdicts as the other levels of its task.
- AC-3: A run at that level records its attempts, the size of the first prompt, and the tokens and cost of every attempt together.
- AC-4: A task with no requirement is not run at that level, and the report says the level does not apply.
- AC-5: The report shows, for that level, the attempts and the prompt size beside the verdict.
- AC-6: A run in which the tool never worked is invalid at that level too, as at every other.
