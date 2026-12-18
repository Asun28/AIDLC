# Implementer model trial (proposed protocol)
Status: pending.

This protocol serves outcome 7 of [the run-attribution draft](../../intent/run-attribution.md), Part B, for the implementer model only: Sonnet 5.5 against Opus 5.5 as the model of the first implementer run of a low-risk card. It starts no run and changes no model, configuration, policy or the ambition experiment. The owner decides whether it runs. It stays pending until each row below reads supplied.

## Execution path
The one path is an `aidlc orch` lane. Main 594381da supplies:

| Evidence before or after assignment | Source on main | State |
| --- | --- | --- |
| Routing size before assignment | the lane runs `aidlc goal new CARD --card CARD` after launch ([orch skill](../../.claude/skills/orch/SKILL.md), line 31) | missing |
| A model per item, applied and recorded | `orchItem` gives every item the role model ([orch.ts](../../src/core/orch.ts), line 39) | missing |
| The actual model of each implementer request | a usage row holds `message.model` and the card its subagent description names ([usage.ts](../../bench/outcome/usage.ts), lines 102 and 116) | supplied |

Before it runs, a card must let the orchestrator create and bind the goal, read `routing.size`, then start the lane at the assigned model and record that model.

## Eligibility
A card is eligible when its item has kind `card`, its goal record gives routing size T0 or T0-bugfix before assignment, each `allow_paths` entry is a file or a `dir/` with no `*`, `?` or `[`, and no entry is in or contains (as `src/` does) `src/core/`, `src/coordination/` or `src/state/`. The id prefix, the card tier and `budget` decide nothing.

| Example | Item | Routing size | allow_paths | Eligible |
| --- | --- | --- | --- | --- |
| E1 | card | T0 | `src/cli/main.ts`, `tests/surface/orch-cli.test.ts` | yes |
| E2 | card | T0-bugfix | `src/state/bounds.ts`, `tests/infra/bounds.test.ts` | no: `src/state/` |
| E3 | group of two cards | T0 each | `src/review/bench.ts` | no: mixed group |
| E4 | card | T0 | `tests/**/x.test.ts` | no: unresolved pattern |
| E5 | card | none: the goal is not yet created | `docs/x.md` | no: missing routing evidence |

## Assignment
Eligible cards enroll in the order of goal creation, ties by card id, up to 30. Card 1 gets Sonnet 5.5, card 2 Opus 5.5, and so on in turn, 15 each. A successor card joins its family in the family's arm and does not enroll. Only the model of the first implementer run differs. Both arms keep the effort ladder and its raise after a failed DoD, the fallback rules, the review policy with the R3 second pass, the cache policy, and Opus 5.5 for every repair. A card that ran on another model stays in its assigned arm and counts as a crossover. The trial stops at 30 cards, at 3 failed Sonnet families, at 2 observed Sonnet regressions, or on the owner's word.

## Measures and decision
Per arm: family cost p50 and p90 in list-price USD over priced families ([20-cost.sql](../../bench/outcome/views/20-cost.sql), line 47), first R3 pass share, failed loop-run DoDs, failed families, families with no or unpriced usage (missing coverage) and regressions observed after merge. Fixed before enrollment: Sonnet becomes the proposed default for eligible cards when its p50 is at most 70% of Opus's, its first R3 pass share is at most 10 points lower, it has no more failed families or observed regressions, and each arm misses coverage on at most 3 families. Otherwise Opus stays. Quota use is reported apart, only where the account shows it. Outcome 6, the review effort, is still measured first on paired defect and clean cases of the review bench ([plan](../../plans/review-recall.md)).

## Dry walkthrough
| Card | Arm | Ran on | Attempts | DoD failures | First R3 | Family USD | Merged | Regression after merge |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | Sonnet | Sonnet | 1 | 0 | pass | 3.00 | yes | no |
| C2 | Opus | Opus | 1 | 0 | pass | 7.00 | yes | no |
| C3 | Sonnet | Sonnet | 2 (retry) | 1 | block | 5.00 | yes | no |
| C4 | Opus | Opus | 3 | 2 | block | 12.00 | no: failed family | none: not merged |
| C5 | Sonnet | Opus (crossover) | 1 | 0 | pass | no usage row | yes | no |
| C6 | Opus | Opus | 1 | 0 | pass | 9.00 | yes | yes |

Sonnet: 3 cards, priced families 2, p50 4.00, p90 4.80, first R3 pass 2 of 3, DoD failures 1, failed families 0, missing coverage 1, observed regressions 0, crossovers 1. Opus: 3 cards, priced families 3, p50 9.00, p90 11.40, first R3 pass 2 of 3, DoD failures 2, failed families 1, missing coverage 0, observed regressions 1. The rows are synthetic, and the rule gives Sonnet on them; six rows check the arithmetic and decide nothing.
