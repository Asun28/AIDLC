# Review arms

## Method

Every number below stands in a table row whose Source cell is a JSON pointer into `bench/outcome/arms.json`; `tests/surface/outcome-arms.test.ts` resolves each pointer and compares the value, and recomputes the measures and keep verdicts from the cases, reports and spend in that file. `arms.json` is the output of `node bench/outcome/arms.ts assemble --commit ef3e0ac370e6df4ab0441d65a62033aa60f2d0ef --dir _local/arms` (card T1-ARMS-REPORT-2), run on 2026-11-25 over the reports the arms run of 2026-11-16 left under `_local/arms/`. The commit is the merge commit of T1-BENCH-ORDER-PRE, at which the field-order and R2 arms ran. No number was taken from a new run.

`arms.json` keeps the cases of the run with their candidate, base and card (`/cases`) and the ids the baseline run scored as a miss (`/baseline/misses`), so every measure is recomputed from that file alone. It holds the spend of each batch and of the probe, each the difference of two readings of the DeepSeek account balance, and no account balance.

The arms run (coordinator, 2026-11-16) used these commands, each the stage reviewer of `aidlc.config.json`:

- Rounds arm: `aidlc review bench run --stage formal --rounds <n>`, with the rounds asked shown in the table below, once with `--dir` holding the miss subset (the case files `missTriples` selects) and once with `--dir` holding the clean cases of that day, giving `rounds-miss.json` and `rounds-clean.json`. These two ran from a worktree pinned at 35de54fe, before T1-BENCH-ORDER-PRE added the `order` and `preCommand` keys to the report options, so their options hold `rounds` alone; `assemble` reads an absent `order` as `verdict-first` and an absent `preCommand` as null. All reports carry one `policyHash`.
- Field-order arm: `aidlc review bench run --stage formal --order analysis-first` on the same two directories, giving `order-miss.json` and `order-clean.json`.
- R2 arm: `aidlc review bench run --stage pre --pre-command bench/outcome/deepseek-r2.json`, one candidate/base/card triple per report: `r2-batch-0.json`, reviewed before the run order was fixed, then `r2-c01.json` onward in the order of `r2RunOrder` (the triple of `r2-batch-0.json`, the clean triples, then the other bug triples, each list by the sha256 of `review-recall-r2:<candidate> <base> <card path>`). `bench/outcome/deepseek-r2.json` is the `--pre-command` file, unchanged.

The miss subset is every bug case of the baseline run whose triple holds at least one case scored `miss` in `bench/outcome/replay-main.json`. A hit, miss or false block is the bench's own score; with rounds, the score after a round is the score on every round up to it. A decision counts as blocked in its first round when a case of its triple has a first-round outcome of hit or false block, or a first-round cited reason; the wall-time medians run over those decisions of both rounds reports. Codex reviews count every round of the rounds arm and one review per triple of the field-order arm.

| Measure | Value | Source |
| --- | --- | --- |
| Policy hash of the reports | aa7f80bac1a3df11a5b915c7f85a2ef0b1e268a065229b7790c5020c0dad537e | `/policyHash` |
| Rounds asked per decision (`--rounds`), rounds arm | 3 | `/reports/rounds-miss.json/options/rounds` |
| Bug cases of the miss subset | 64 | `/measures/rounds/missCases` |
| Clean cases | 15 | `/measures/rounds/cleanCases` |
| Codex reviews, rounds arm | 69 | `/measures/codexReviews/rounds` |
| Codex reviews, field-order arm | 40 | `/measures/codexReviews/order` |
| Codex reviews, all formal reports | 109 | `/measures/codexReviews/total` |

## Rounds inside one decision

| Measure | Value | Source |
| --- | --- | --- |
| Hits on the miss subset after round 1 | 33 | `/measures/rounds/hitsAfterRound/0` |
| Hits after round 2 | 34 | `/measures/rounds/hitsAfterRound/1` |
| Hits after round 3 | 34 | `/measures/rounds/hitsAfterRound/2` |
| Hits added by rounds 2 and 3 | 1 | `/measures/rounds/addedByRounds2And3` |
| Hits added by round 3 alone | 0 | `/measures/rounds/addedByRound3` |
| Decisions blocked in round 1 | 22 | `/measures/rounds/blockedGroups` |
| Median wall time of those decisions, all rounds, ms | 255262 | `/measures/rounds/medianSummedMs` |
| Median wall time of their round 1, ms | 155598.5 | `/measures/rounds/medianRound1Ms` |
| Ratio of the two medians | 1.64 | `/measures/rounds/wallTimeRatio` |
| False blocks on the clean cases after round 1 | 1 | `/measures/rounds/falseBlocksAfterRound1` |
| False blocks on the clean cases after the last round | 1 | `/measures/rounds/falseBlocksAfterLast` |

## Verdict field order

| Measure | Value | Source |
| --- | --- | --- |
| Hits on the miss subset, analysis first | 35 | `/measures/order/hits` |
| Gain over the rounds arm's round-1 hits | 2 | `/measures/order/gainOverRound1` |
| False blocks on the clean cases, analysis first | 1 | `/measures/order/falseBlocks` |
| Change from the rounds arm's round-1 false blocks | 0 | `/measures/order/falseBlockChange` |

## DeepSeek R2 prefilter

The probe stopped at its spending floor before every candidate was reviewed (`/spend/probe/stop`). The billed spend is the probe and the batches that ran to their end; the spend of the aborted runs stands apart from it. The cost per review the keep rule uses spans the whole probe: the probe spend, between two settled readings, over every review of the probe. The mean over the per-review readings that settled is shown beside it.

| Measure | Value | Source |
| --- | --- | --- |
| Replay candidates reviewed | 14 | `/measures/r2/reviewedReplay` |
| Clean candidates reviewed | 15 | `/measures/r2/reviewedClean` |
| Bug cases of the reviewed replay candidates | 25 | `/measures/r2/bugCases` |
| Hits on those cases | 1 | `/measures/r2/hits` |
| Recall over those cases | 4.0% | `/measures/r2/recall` |
| Interval level | 95% | `/measures/r2/recallInterval/level` |
| Recall interval, lower bound | 0.0% | `/measures/r2/recallInterval/low` |
| Recall interval, upper bound | 13.6% | `/measures/r2/recallInterval/high` |
| Bootstrap seed | 20261116 | `/measures/r2/recallInterval/seed` |
| Bootstrap draws over candidates | 2000 | `/measures/r2/recallInterval/draws` |
| Clean cases of the reviewed clean candidates | 15 | `/measures/r2/cleanCases` |
| False blocks over the reviewed clean candidates | 1 | `/measures/r2/falseBlocks` |
| Cases with no verdict | 4 | `/measures/r2/noVerdict` |
| Bug cases of the run | 124 | `/measures/r2/totalBugCases` |
| Clean cases of the run | 15 | `/measures/r2/totalClean` |
| Spend of batch 0, CNY | 0.6 | `/spend/batches/0/spentCny` |
| Spend of the first aborted run, CNY | 8.5 | `/spend/batches/1/spentCny` |
| Spend of the second aborted run, CNY | 2.57 | `/spend/batches/2/spentCny` |
| Spend of the probe, CNY | 39.78 | `/spend/probe/spentCny` |
| Spend up to the last settled per-review reading, CNY | 4.33 | `/spend/probe/settledReadings/spentCny` |
| Billed CNY, batch 0 and the probe | 40.38 | `/measures/r2/billedCny` |
| Billed USD, batch 0 and the probe | 6.05 | `/measures/r2/billedUsd` |
| CNY per USD (X-Rates, 2026-11-10 08:03 UTC) | 6.669 | `/measures/r2/rate` |
| CNY per review, whole probe | 1.42 | `/measures/r2/cnyPerReview` |
| USD per review, whole probe | 0.213 | `/measures/r2/usdPerReview` |
| Reviews that figure spans | 28 | `/measures/r2/settledReviews` |
| CNY per review, settled per-review readings | 1.44 | `/measures/r2/cnyPerReviewPerReviewReadings` |
| Reviews that figure spans | 3 | `/measures/r2/perReviewSettledReviews` |
| Spend of the aborted runs, CNY, not counted as billed | 11.07 | `/measures/r2/abortedCny` |
| Total spend, CNY | 51.45 | `/measures/r2/spentCny` |

## Severity of the hits

| Measure | Value | Source |
| --- | --- | --- |
| Hits of the rounds arm after the last round | 34 | `/measures/p2/hits` |
| Of them, matched finding tagged P2 | 6 | `/measures/p2/p2Hits` |
| P2 share | 17.6% | `/measures/p2/share` |

## Keep rules

The verdicts are `keepVerdicts` of `bench/outcome/arms.ts` applied to the measures above, by the owner's rules of intent/review-recall.md (Decisions, 2026-11-16). Rounds are kept when the rounds after the first add at least the minimum hits and the ratio of the wall-time medians is at most the maximum; the last round only when rounds are kept and it adds at least its own minimum. The field order is kept when it gains at least the minimum hits and adds no false block. R2 is `keep` only when every bug case and every clean case of the run was reviewed, recall reaches the minimum, false blocks stay at most the maximum and the USD per review at most the maximum; `drop` when a leg has failed for certain (USD per review above the maximum after at least the minimum settled reviews, false blocks at the drop count, or recall below the minimum even with every unreviewed bug case counted a hit); otherwise `not determined`, which the second goal treats as off. P2 findings may stop blocking when the P2 share is at most its maximum.

| Measure | Value | Source |
| --- | --- | --- |
| Rule: minimum hits added by rounds 2 and 3 | 6 | `/rules/roundsMinAdded` |
| Rule: maximum wall-time ratio | 2 | `/rules/roundsMaxWallTimeRatio` |
| Rule: minimum hits added by round 3 | 2 | `/rules/round3MinAdded` |
| Rule: minimum field-order gain | 3 | `/rules/orderMinGain` |
| Rule: maximum added false blocks, field order | 0 | `/rules/orderMaxAddedFalseBlocks` |
| Rule: minimum R2 recall | 20% | `/rules/r2MinRecall` |
| Rule: maximum R2 false blocks | 2 | `/rules/r2MaxFalseBlocks` |
| Rule: R2 false blocks that drop it | 3 | `/rules/r2DropFalseBlocks` |
| Rule: maximum USD per R2 review | 0.30 | `/rules/r2MaxUsdPerReview` |
| Rule: settled reviews before a drop on cost | 3 | `/rules/r2MinSettledReviews` |
| Rule: maximum P2 share | 15% | `/rules/p2MaxShare` |
| Rounds | drop | `/keep/rounds` |
| Round 3 | drop | `/keep/round3` |
| Verdict field order | drop | `/keep/order` |
| DeepSeek R2 prefilter | not determined | `/keep/r2` |
| P2 findings non-blocking | drop | `/keep/p2NonBlocking` |

## What these numbers do not show

- The miss subset was chosen for its baseline misses, so the hits of the rounds and field-order arms are no recall over the replay set and do not estimate the gain on other triples.
- The R2 cost per review is the probe spend over its reviews at the rate and date stated above, a mean and not a median of the cost of single reviews; the reviews ran in parallel and the balance settles minutes after a review, so no single review's cost was read.
- A drop on cost says nothing about recall. Here R2 was not dropped on cost; it is `not determined` because the probe stopped before covering the replay set.
- The R2 recall is over the bug cases of the sampled candidates only, with the seed, draws, counts and interval shown above, and is no rate over the bug cases of the replay set.
- Each arm ran once; no arm was repeated, so the run-to-run variation of the reviewer, which bench/outcome/replay-main.json shows for the baseline, is not removed from these differences.
- The arms ran under REVIEW.md@7 (with the severity tag) and the recall baseline below under REVIEW.md@6; the two are not one policy, and the policy in force since 2026-11-25 is REVIEW.md@8.
- The clean case that both formal arms blocked, `T0-INTAKE-TARGET-2.g-20261107061914-d4ca11.clean`, was marked unconfirmed by T1-BENCH-CLEAN-40-2 after a hand check reproduced two defects in its candidate. The false block of each formal arm is counted as the run scored it; by that later check it was a true finding.
- evals/review/clean/ has held more cases since the run; this report covers the clean cases of the run only.

| Measure | Value | Source |
| --- | --- | --- |
| Recall baseline, REVIEW.md@6, all replay bug cases | 71.8% | `/baseline/recall` |
