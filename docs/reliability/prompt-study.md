# Prompt study record

This record shows how the first R3 decision of card runs differs between five card cohorts cut at four text changes (card T0-PROMPT-STUDY-RECORD, `intent/ambition-study.md`). It describes counts only. It changes no prompt, rule or card template, and it shows no cause.

## Method

- Main commit: `72422987c025384a260bac7952505c662d685d03`. Only the git history reachable from it is used.
- Read interval: 2026-12-08T21:14:58.033Z to 2026-12-08T21:14:58.447Z, the start and end of the read of the state records.
- Run records read: 755, every JSON file under `.aidlc/cards/` of the main checkout, read only.
- Boundaries, each the committer time of the squash commit on main:
  - T1-CARD-WRITER-LESSONS: `98001cab`, 2026-11-23T06:40:32Z.
  - T0-CARD-CAP-150: `6ff11395`, 2026-11-28T23:18:54Z.
  - T0-CARD-WRITING-RULES: `2d77f851`, 2026-12-01T12:43:00Z.
  - T0-PROMPT-QUALITY-BAR: `d4e7f771`, 2026-12-06T04:23:55Z.

Definitions:

- (a) A run is one card-run record, named by its goal id and its card id. Its first R3 decision is the earliest by `requestedAt` of its invocations with `decision` 1 and outcome pass or block that are not `secondPass`, `ruled` or `baseSync`. A blocked run is a run whose first R3 decision is a block.
- (b) The period holds the runs whose first R3 decision is at or after 2026-11-02T00:00:00Z.
- (c) The addition time of a card is the committer time of the earliest commit that added `specs/tasks/<id>.md` (`git log <main commit> --diff-filter=A --format=%cI --name-only -- specs/tasks/`).
- (d) A cohort holds the runs whose card's addition time is at or after its lower boundary and before its upper boundary. Cohort 1 has no lower boundary. Cohort 5 has no upper boundary. A run whose card has no addition time is in no cohort.
- (e) The interval of a share is the Wilson score interval at 95%, from unrounded proportions. The difference at a boundary compares only the two cohorts next to it: `pa - pb`, with `p`, `l` and `u` the share and its Wilson bounds of the cohort after (a) and before (b). Its interval runs from `(pa - pb) - sqrt((pa - la)^2 + (ub - pb)^2)` to `(pa - pb) + sqrt((ua - pa)^2 + (pb - lb)^2)`. Both intervals are nominal.
- (f) The label is `differs` when the interval of the difference does not hold 0, otherwise `not resolved`. Neither label shows the effect of a change.
- (g) A finding of the first R3 decision is a finding the formal stage raised or re-raised with `round` 1 on the `candidateSha` of that decision. It counts once, with the reason of that raise or re-raise. Its file is `findingLocation` and its dimension is `findingDimension` of that reason (`src/core/review-policy.ts`). Its class is its `class` field.
- (h) A prose finding has a file that ends in `.md` and is not under `specs/tasks/`. The prose share of a cohort is its runs with a prose finding, over its runs. The pass share is its runs whose first R3 decision is a pass, over its runs.

Counts of the read:

- Run records that could not be read: 0.
- Runs in the period: 544. Runs whose card has no addition time: 0.
- Cards with more than one run in the period: 1.

## Cohorts

| Cohort | Runs | Passes | Pass share | 95% interval | T0 passes/runs | T1 passes/runs | Runs with a prose finding | Findings per blocked run |
|---|---|---|---|---|---|---|---|---|
| 1, before 2026-11-23T06:40:32Z | 247 | 130 | 52.6% | 46.4% to 58.8% | 91/145 | 39/102 | 19 | 3.37 (394/117) |
| 2, to 2026-11-28T23:18:54Z | 50 | 25 | 50.0% | 36.6% to 63.4% | 23/45 | 2/5 | 10 | 3.36 (84/25) |
| 3, to 2026-12-01T12:43:00Z | 88 | 54 | 61.4% | 50.9% to 70.9% | 49/72 | 5/16 | 1 | 1.94 (66/34) |
| 4, to 2026-12-06T04:23:55Z | 62 | 44 | 71.0% | 58.7% to 80.8% | 38/48 | 6/14 | 0 | 1.83 (33/18) |
| 5, from 2026-12-06T04:23:55Z | 97 | 85 | 87.6% | 79.6% to 92.8% | 82/93 | 3/4 | 2 | 2.00 (24/12) |

Prose share by cohort, with its 95% interval: 7.7% (5.0% to 11.7%), 20.0% (11.2% to 33.0%), 1.1% (0.2% to 6.2%), 0.0% (0.0% to 5.8%) and 2.1% (0.6% to 7.2%).

## Differences at the boundaries

| Boundary | Share | Difference | 95% interval | Label |
|---|---|---|---|---|
| T1-CARD-WRITER-LESSONS | pass | -2.6 points | -17.3 to 12.1 | not resolved |
| T1-CARD-WRITER-LESSONS | prose | 12.3 points | 2.7 to 25.6 | differs |
| T0-CARD-CAP-150 | pass | 11.4 points | -5.6 to 27.7 | not resolved |
| T0-CARD-CAP-150 | prose | -18.9 points | -31.9 to -8.8 | differs |
| T0-CARD-WRITING-RULES | pass | 9.6 points | -5.9 to 23.9 | not resolved |
| T0-CARD-WRITING-RULES | prose | -1.1 points | -6.2 to 4.8 | not resolved |
| T0-PROMPT-QUALITY-BAR | pass | 16.7 points | 4.0 to 30.0 | differs |
| T0-PROMPT-QUALITY-BAR | prose | 2.1 points | -4.0 to 7.2 | not resolved |

## Confounders

- Runs and passes per review policy hash (first 12 hex characters of `policyHash`): `adea844a095b` 13 of 28; `d1fe884d8871` 8 of 15; `e5aa06ae30da` 61 of 107; `aa7f80bac1a3` 53 of 106; `f40f8e50145f` 67 of 115; `e835dbefc515` 136 of 173.
- Commits to `src/review/pre-review.ts` at or after 2026-11-02: 20. They are `b1ec023b`, `78a4ce94`, `b6f256c0`, `333635fb`, `a2d28ec4`, `eca57b46`, `da4aab93`, `821e47e8`, `1418c7b9`, `7c8cc8a3`, `50008e4d`, `872a1c4c`, `84274c97`, `41776047`, `5677da92`, `b3ef39b5`, `d0163ce5`, `38843593`, `4a0f54ea` and `579df956`.
- Cards of the period with no `budget` at the main commit: 0 of 543.
- T0 share by cohort: 58.7%, 90.0%, 81.8%, 77.4% and 95.9%.
- Median `budget` by cohort: 250, 165, 140, 110 and 110.
- Implementer agent (`.claude/agents/implementer.md`): at the period start (`2c953253`) the lines are `model: inherit` and `effort: medium`. Commit `2a282e31`, 2026-11-17T03:10:55Z, changes them to `model: opus` and `effort: medium`. No later commit in the period changes either line. The alias `opus` fixes no model version.

## What remains

- Blocked runs of cohort 5: 12. They are T0-SHIP-CI-RESUME, T0-SHIP-CI-WAIT-GUARDS, T0-EXPORT-IMPORTERS, T0-CLI-PROTOCOLS-TAKEOVER, T0-PLAN-CASING-MACOS, T0-INTAKE-ROUTE-FACTS, T0-EFFORT-BASELINE, T0-EXTEND-DURABLE-INTENT, T0-SUNSET-RULES-RECORD, T0-SHIP-CI-WAIT-ON, T1-TEXT-INVENTORY-FRAME and T0-TEXT-INVENTORY-FRAGMENTS.
- Their 24 findings per dimension: 2: 1; 6: 3; 9: 4; 10: 1; 13: 6; 14: 9.
- Findings with no dimension: 0.
- Class on two or more findings: `incorrect-instruction-reach`, 2.
- Findings with no `class`: 0.

## What the counts support

- Differences labelled `differs`: the prose share at T1-CARD-WRITER-LESSONS (12.3 points), the prose share at T0-CARD-CAP-150 (-18.9 points) and the pass share at T0-PROMPT-QUALITY-BAR (16.7 points).
- The intervals are nominal: unadjusted, for runs taken as independent, with no correction for the choice of the cuts or for a card with more than one run.
- The cuts are exploratory: the planners chose them after a first look at the shares.
- No row shows a cause. The cohorts also differ in tier mix, budget, review policy and pre-review code.
- A pass share cannot tell a better candidate from an easier pass.
- Independent artifact checks measure candidate correctness.
- Fixed labelled cases measure reviewer false blocks and misses.
