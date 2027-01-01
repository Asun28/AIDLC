# Later check R8: no second pass after a first pass at decision 3

Result: the cohort does not meet the rule for retention. Recommendation: turn R8 off. The owner decides; this record changes no rule and no register row.

The margin is one decision, and R8 acted on no run of the cohort. Section 5 gives both limits.

## 1. Method

- Read on 2027-01-01 at main commit `0ac840e1`: 1180 card runs, all valid under the `CardRun` schema, and the goal journals.
- A decision is a formal review invocation with a `decision` number and outcome pass or block. Second passes and repeats count, as in the baseline. A repeat reuses the number of an earlier decision of the run.
- Excluded: passes by ruling, ship-path re-reads of a verdict, no-verdicts and quota holds. The cohort has 6 ship-path re-reads and none of the others.
- A late-blocked run has a block at decision 4 or later. One run is one goal and card pair.
- Second source: the journal events, matched by invocation id. They carry the outcome; the decision number comes from the run record. Third source: the verdict files kept as evidence.

## 2. Baseline reconciled

Window: 2026-10-22 to 2026-11-11T01:00Z. Any end from 00:30Z to 01:58Z gives the same counts.

| Measure | Stated | Recount | Journal |
|---|---|---|---|
| Runs | 110 | 110 | 110 |
| Decisions | 267 | 267 | 267 |
| Blocks | 124 | 124 | 124 |
| Late-blocked runs | 10 | 10 | 10 |
| Passes at decision 1 (context) | 48 | 48 | 48 |

- The journal holds one more run with one pass in the window. Its record has no decision number, so it is not counted.
- Verdict files exist for 155 of the 267 decisions, and all agree. The other 112 files are missing; their content is unknown. The run record and the journal hold all 112 decisions.
- The source gives no end time. An end at the merge of PR 260 gives 112 runs, 273 decisions, 10 late-blocked runs and 49 passes at decision 1.
- The ledger field `substantiveDecisions` is a different counter: 240 for these 110 runs. It leaves out a second pass that passes. It does not reconcile with 267.

## 3. Cohort

The 15 cards whose first numbered decision follows the merge of PR 260 (2026-11-11T04:54:12Z), in the order of that decision. Merge state was not a filter. The id of a first decision is `<card>.1`. Times are UTC on 2026-11-11. P is a pass, B a block, and 2nd a second pass.

| Card | Goal | First decision | Time | Decisions in order | Count | Run end |
|---|---|---|---|---|---|---|
| C01 | G01 | C01.1 | 05:55:10 | 1P, 2P 2nd | 2 | stopped, CI |
| C02 | G02 | C02.1 | 06:02:25 | 1P, 2P 2nd | 2 | merged |
| C03 | G03 | C03.1 | 06:13:48 | 1P, 2P 2nd, 2P repeat | 3 | merged |
| C04 | G04 | C04.1 | 06:21:42 | 1P, 2P 2nd | 2 | merged |
| C05 | G01 | C05.1 | 06:28:31 | 1P, 2P 2nd | 2 | merged |
| C06 | G05 | C06.1 | 07:10:05 | 1B, 2P, 3P 2nd | 3 | merged |
| C07 | G06 | C07.1 | 07:18:05 | 1P, 2P 2nd | 2 | merged |
| C08 | G07 | C08.1 | 07:35:51 | 1B, 2P, 3B 2nd, 4B | 4 | stopped, review |
| C09 | G08 | C09.1 | 07:45:47 | 1P, 2P 2nd | 2 | merged |
| C10 | G09 | C10.1 | 08:03:35 | 1P, 2P 2nd | 2 | merged |
| C11 | G10 | C11.1 | 08:32:34 | 1B, 2B, 3B, 4P | 4 | merged |
| C12 | G11 | C12.1 | 08:37:21 | 1P, 2P 2nd | 2 | merged |
| C13 | G12 | C13.1 | 08:45:41 | 1P, 2P 2nd | 2 | merged |
| C14 | G13 | C14.1 | 08:59:28 | 1B, 2P, 3P 2nd | 3 | stopped, CI |
| C15 | G14 | C15.1 | 09:13:09 | 1P, 2P 2nd | 2 | merged |

- Each card has one run: 15 cards, 15 runs, 14 goals. The first 15 cards and the first 15 runs are the same set.
- C05 is the successor of C01. If the two count as one card, the next card joins: 16 runs, 40 decisions, 1 late-blocked run. The result is the same (4400 is not below 4272).
- The journal gives the same 15 cards, order, 37 decisions and outcomes. All 37 verdict files exist and agree. GitHub shows 12 merged pull requests.

## 4. Rule

Retain only if 110D < 267N and 110L < 10N.

| Case | N | D | L | 110D < 267N | 110L < 10N | Retain |
|---|---|---|---|---|---|---|
| Cohort | 15 | 37 | 1 | 4070 < 4005: no | 110 < 150: yes | no |
| Check | 15 | 36 | 1 | 3960 < 4005: yes | 110 < 150: yes | yes |
| Check | 15 | 36 | 2 | 3960 < 4005: yes | 220 < 150: no | no |

Passes at decision 1, context only: 11 of 15, against 48 of 110.

## 5. Limits for the owner

- R8 acts when the first pass of a run comes at decision 3. No cohort run had that, so these counts do not show an effect of R8. C11 first passed at decision 4, where no second pass was due before R8 either. The baseline had 16 runs whose first pass came at decision 3: 7 got a second pass and 3 of those blocked late.
- The second pass started on 2026-11-07, late in the baseline window. It ran in 32 of 110 baseline runs and 14 of 15 cohort runs, and each one adds a decision.
- Other like-for-like counts are lower in the cohort: 23 of 15 against 235 of 110 without second passes, and 24 of 15 against 240 of 110 by the ledger field. Section 4 does not use them, because 267 includes second passes.
- Without the repeats (1 in the cohort, 9 in the baseline), 36 of 15 is still not below 258 of 110.
- R8 off means a second pass after a first pass at decision 3. That adds a decision to each such run.
- No input of the cohort is missing. The missing inputs of the baseline are the 112 verdict files and the stated end time; neither changes section 4.
