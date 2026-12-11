# Discover: prompt-profiles

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #591, the remaining part. A study of agent harnesses (FreeHand, December
2026) found that a lean prompt helps the strongest models and hurts weaker
ones. Specgate's harness hands every model the same long prompt: the whole of
the project rules it quotes, a Definition of done written as worked prose, and
an accepted precedent when the team turned it on. Whether a shorter prompt
serves a frontier model better has to be measured on the exam, model by model,
before release 1.10 decides the default.

The exam can already run a requirement through the harness (level H) and
records attempts, tokens and time. It cannot vary the prompt, and its report
cannot put two prompts side by side. Its money column also reads as a price
paid, when a person on a subscription pays none of it, and for a tool that
states no cost (Codex) it shows nothing even when the tokens are known.

## Use case

1. A team chooses, in the harness configuration, whether the harness speaks to
   its agent with the full prompt or a lean one; nothing changes for a team
   that chooses nothing.
2. The Developer previews a requirement's prompt and sees which profile made it.
3. The Developer runs the exam through the harness once with each profile, for
   the same models, levels and task.
4. The report puts the profiles side by side for each model and level: how many
   runs passed, the attempts, the tokens, the cost and the time.
5. The cost is what the tokens would cost at the provider's list prices, said
   so; the Developer can give a price table for models whose tool states no
   cost, and without one the cost is unknown, never guessed.

## Acceptance criteria

- AC-1: The harness configuration chooses one of two prompt profiles; the default is today's prompt, unchanged.
- AC-2: The lean profile quotes only the project's prohibitions and rules, states the Definition of done as its hard rules alone, and shows no precedent.
- AC-3: A profile that is not one of the two is refused, saying which are.
- AC-4: The prompt preview names the profile that made it.
- AC-5: The exam can run through the harness with a chosen profile, records the profile on each run, and refuses a profile it cannot apply.
- AC-6: The report gives, per task, tool, model, level and profile, the pass rate, the attempts, the tokens, the cost and the time.
- AC-7: Money computed from tokens is named as the provider's list-price equivalent wherever the exam or the harness report shows it.
- AC-8: An optional price table per model gives the cost of a run whose tool states none; with no price for the model the cost is unknown.
