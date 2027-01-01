# Later check CONTINUE: what happened to the first 30 stopped runs

Result: of the first 30 runs stopped for review or CI after PR 412, 21 hold a continuation, 18 hold an amendment, and 1 card was replaced. The source sets no pass mark, so this record gives no verdict, recommends no rule change and leaves the register row as it is.

## 1. Method

- Read on 2027-01-01 at 10:36Z, at main commit `33280065`: 1182 card runs, all valid under the `CardRun` schema, and the goal journals. Later events are not counted.
- A run is one goal and card pair. It is eligible when its journal shows a stop for `review` or `ci` after the merge of PR 412 (2026-11-22T06:41:36Z). All 30 runs also started after that merge.
- Runs are ordered by their first eligible stop, also when the stop was lifted later. A run counts once, whatever the number of its stops.
- The journal shows a stop in four forms: a review decision `stop-review`, a change of the card state to `STOP`, a goal stop that names the card, and a readmission that names the lifted stop.
- 67 runs were eligible at the time of reading, so the cohort of 30 is full. Run 30 stopped on 2026-12-09 at 18:53Z.

## 2. Counts

| Measure | Count | Denominator | Evidence |
|---|---|---|---|
| Runs with a continuation | 21 | 30 runs | `continuations` of the run record; journal `CARD_STATE` with `continuation` |
| Cards replaced | 1 | 30 distinct cards | `superseded_by` in `specs/tasks/`; the title of the successor |
| Runs with an amendment, at any time | 18 | 30 runs | `amendments` of the run record; journal `NOTE` with `amendment` |
| Runs with an amendment after the first eligible stop | 8 | 30 runs | the same, compared with the time of the stop |
| Runs with a passing ruling on a stopped review (context) | 9 | 30 runs | journal `REVIEW_DECIDED` with `ruled` |
| Baseline: cards with `superseded_by` | 93 | 324 cards with a run | `docs/reliability/baseline.md`, Outcome |

The baseline covers every card with a run, stopped or not. The cohort holds only stopped runs. The two shares cover different populations, so this record does not compare them.

Overlaps:

- Continued and amended: 15. Continued only: 6. Amended only: 3. All 8 runs amended after the stop were also continued.
- The replaced card was neither continued nor amended.
- No continuation, replacement or amendment: 5 (C16, C20, C22, C28, C30). Each has a ruling.
- "Continued" here means the recorded act `aidlc card continue`. A ruling (`aidlc review rule`) also lifts a stop: 8 runs have a ruling and no continuation, and C27 has both. By the wider reading, 29 of 30 runs had a stop lifted.

## 3. Cohort

The ids are anonymous and follow the order of the first eligible stop. "Before only" means that every amendment came before that stop.

| Run | First stop (UTC) | Reason | Continued | Card replaced | Amended | Ruled |
|---|---|---|---|---|---|---|
| C01 | 2026-11-23 | review | yes | no | no | no |
| C02 | 2026-11-23 | review | yes | no | yes, before only | no |
| C03 | 2026-11-23 | review | yes | no | yes, after | no |
| C04 | 2026-11-24 | review | yes | no | yes, before only | no |
| C05 | 2026-11-25 | review | yes | no | yes, after | no |
| C06 | 2026-11-26 | review | yes | no | yes, after | no |
| C07 | 2026-11-26 | review | yes | no | no | no |
| C08 | 2026-11-27 | review | yes | no | yes, before only | no |
| C09 | 2026-11-27 | review | yes | no | yes, before only | no |
| C10 | 2026-11-29 | review | yes | no | no | no |
| C11 | 2026-11-30 | CI | yes | no | yes, after | no |
| C12 | 2026-11-30 | review | yes | no | yes, before only | no |
| C13 | 2026-12-01 | CI | yes | no | yes, after | no |
| C14 | 2026-12-01 | CI | yes | no | yes, after | no |
| C15 | 2026-12-02 | review | no | yes | no | no |
| C16 | 2026-12-02 | review | no | no | no | yes |
| C17 | 2026-12-05 | CI | yes | no | no | no |
| C18 | 2026-12-06 | review | yes | no | no | no |
| C19 | 2026-12-06 | review | yes | no | yes, after | no |
| C20 | 2026-12-06 | review | no | no | no | yes |
| C21 | 2026-12-08 | CI | yes | no | yes, after | no |
| C22 | 2026-12-08 | review | no | no | no | yes |
| C23 | 2026-12-09 | CI | yes | no | yes, before only | no |
| C24 | 2026-12-09 | review | no | no | yes, before only | yes |
| C25 | 2026-12-09 | review | no | no | yes, before only | yes |
| C26 | 2026-12-09 | review | no | no | yes, before only | yes |
| C27 | 2026-12-09 | review | yes | no | yes, before only | yes |
| C28 | 2026-12-09 | review | no | no | no | yes |
| C29 | 2026-12-09 | review | yes | no | no | no |
| C30 | 2026-12-09 | review | no | no | no | yes |

- First stop for review: 24 runs. For CI: 6 runs. The 30 runs are 30 cards in 28 goals.
- 28 of the 30 runs merged their pull request. C15 was replaced. C20 stopped again after its ruling, and a later run of the same card in a new goal merged. That later run is not a continuation.

## 4. Exclusions

- From the merge of PR 412 to the stop of run 30, 20 other runs had card stops, but none for review or CI.
- Their reasons: deadline reached 8, expired lease 10, ship outcome not classified 2, worktree at another path 1, same cause twice 1. Two runs are in two groups.
- A quota hold is a wait and not a stop, so a quota hold made no run eligible. Each goal stop for review or CI names its card.

## 5. Second count and limits

- The run records alone (current stop, lifted stops in `continuations`, and `stopReview` of a review) give the same 30 runs and the same 67. Both sources agree on each continued and amended run.
- One difference: C23 and C24 change places, because a run record keeps the request time of a review and not the time of its stop. The table uses the journal. GitHub confirms the 28 merges.
- For C01, C02 and C07 the journal holds no event at the stop itself. Its first evidence comes at most 2 minutes later, and the order does not change.
- Unknown: changes to a card that nobody recorded with `aidlc card amend`, and replacements without a `superseded_by` link. So 18 and 1 count recorded acts and links only. No input of the cohort itself is missing.
- The records are local and not public. A reader of this repository can check the baseline and the card links, but cannot repeat the run counts.
