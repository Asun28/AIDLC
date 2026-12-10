# Rule retirement record

This record evaluates four rules that each name a later check: the R2 restore rule, the repair-check sentence, the second pass and the lesson-delivery keep rule (card T0-SUNSET-RULES-RECORD, issue 584). Each section gives the rule, its cohort, its exclusions, its counts, its threshold, its result and one recommendation. Section 5 records the ambition assessment keep rule before its cohort exists (card T0-AMBITION-KEEP-RULE); it evaluates nothing yet. The record changes no rule. Each removal, restore or switch is its own card.

## Method

- Main commit: `8a6bd510b5e6bbe00e14d9e1f5e53b9a72ffc648`.
- Read time: 2026-12-08T11:25:21Z.
- Records: the 739 card runs under `.aidlc/cards/` and the `REVIEW_DECIDED` events under `.aidlc/journal/` of the main checkout, read only.
- Merge times, the committer date of each squash commit on main (`git log --format=%cI --grep "feat: \[<card>\]"`): T0-R3-STOP-DISPUTED (PR 209, 94610c79) 2026-11-06T22:23:35Z; T1-R3-SECOND-PASS (PR 229, 88982ef8) 2026-11-07T09:17:21Z; T0-REPAIR-FORMS (PR 245, b2416348) 2026-11-09T22:13:15Z; T1-CARD-WRITER-LESSONS (PR 440, 98001cab) 2026-11-23T06:40:32Z.
- First R3 decision of a run: its invocation with `decision` 1 and outcome `pass` or `block` that is not `secondPass`, `ruled` or `baseSync`. Runs are ordered by its `requestedAt`.
- A run is named by its card id. The attempt evidence of the card lists the goal id of each run and the finding ids of each count.

## 1. R2 restore

- (a) Rule: "Restore R2 if the decision 1 pass rate drops by more than 10 points" (`docs/OPERATIONS.md`, section Pre-review (R2), the paragraph that starts "Review after 15 cards").
- (b) Cohort: the first 15 card runs whose first R3 decision follows the merge of T0-R3-STOP-DISPUTED. They are T0-R2-OFF, T0-OPS-INTENT-KIND, T1-INIT-SURFACE, T0-CLOSE-CLEANUP, T0-PROD-GOAL-STAGES, T0-MERGED-VIEW-CHECK, T0-INIT-NO-HOOKS-WORDING, T0-SIDE-WRITE-FAULTS, T0-BUDGET-DOC-TRUTH, T0-CANDIDATE-WITHDRAW, T0-CLOSE-CLEANUP-2, T0-REPAIR-CHECK, T0-CARD-SHORT, T0-INTAKE-TARGET and T0-CLOSE-EVIDENCE-CHECK.
- (c) Exclusions: runs with no first R3 decision. Second-pass blocks and their findings are counted apart; this cohort holds none.
- (d) Counts: decision 1 passes 8 of 15 (53.3%). Stops 2 of 15, counted as invocations that carry `stopReview` (T0-CLOSE-CLEANUP and T0-INTAKE-TARGET). Formal R3 findings 29 over 15 cards (1.93 per card). Baseline: 23 of 52 (44.2%), 14 stops and 138 findings over 52 cards (2.65 per card).
- (e) Threshold: restore R2 when the pass rate is more than 10 points below 44.2%, that is below 34.2%.
- (f) Result: 53.3% is 9.1 points above the baseline.
- Bound (R4): the source does not define a stop. The count above holds only review stops, so it is a lower bound for stops of every cause. A stop record per run with its cause would settle the measure. The threshold does not read it.

Recommendation: keep R2 off. Do not restore it.

## 2. Repair check

- (a) Rule: "After 15 repaired cards, count again and remove that sentence if the share did not fall", where "that sentence" is the last sentence of the directive text, from card T0-REPAIR-FORMS (`docs/OPERATIONS.md`, the paragraph that starts "Repair check (card T0-REPAIR-CHECK").
- (b) Cohort: the first 15 card runs with an R3 block followed by a later R3 decision, whose first such block follows the merge of T0-REPAIR-FORMS. They are T0-PREPARE-WORKTREE, T0-SCAN-SETUP-STEP, T0-PREPARE-WORKTREE-2, T1-OUTCOME-INGEST, T1-OUTCOME-USAGE, T1-OUTCOME-GITHUB, T1-OUTCOME-USAGE-2, T1-OUTCOME-GITHUB-2, T1-OUTCOME-HISTORY, T0-SCAN-SETUP-STEP-2, T0-AUDIT-FIXES, T0-TEST-TEMP-CLEANUP, T0-CLI-CWD-FILE-ARGS, T0-JOURNAL-APPEND-LOCK and T0-STAGING-LEASE-RELEASE.
- (c) Exclusions: ruled passes are not decisions. Pre-review findings are not counted. A finding is out of the numerator when it is `outsideDelta`, has no `file`, cites a file no earlier decision of the run flagged, or has a class an earlier decision raised in that file.
- (d) Counts: of the 22 formal findings raised at decision 2 or later, 15 are a new class in a file an earlier decision flagged (68.2%). No finding of the cohort lacks a `class`, so the range is 15 to 15 of 22. Baselines: 40 of 61 (65.6%) and 11 of 20 (55.0%).
- (e) Threshold: remove the sentence when the share did not fall. The whole range at or above both baselines gives remove; the whole range below both gives keep; otherwise the result is `pending`.
- (f) Result: 68.2% is at or above both baselines. The share did not fall.
- Note: 4 of the 15 numerator findings come from second-pass blocks (T1-OUTCOME-USAGE F17 and F18, T1-OUTCOME-GITHUB F12 and F13). The rule counts every decision 2 or later, so they stay in.

Recommendation: remove the last sentence of the repair-check directive text, the one card T0-REPAIR-FORMS added: "List in the attempt evidence each input form and failure path the repair hunks handle (...), each with the test that covers it." The paragraph sentences that give its count and the recount rule go with it.

## 3. Second pass

- (a) Rule: "After 15 cards with it on, read those stats and turn it off if fewer than 2 of its blocks were repaired as real defects" (`docs/OPERATIONS.md`, the paragraph that starts "Second pass (card T1-R3-SECOND-PASS)").
- (b) Cohort: the first 15 card runs whose first R3 decision follows the merge of T1-R3-SECOND-PASS, with `formalReview.secondPass` true in `aidlc.config.json` at that time. The file holds `true` at every commit from 88982ef8 to the main commit. They are T0-GOAL-MERGED-CARD, T0-NARRATION-QUOTE, T0-WORKTREE-RECLAIM-2, T1-BENCH-TRIALS, T1-BENCH-TRIALS-2, T1-EVAL-TRANSCRIPT, T1-EVAL-TRANSCRIPT-2, T1-FINDING-REPRO, T1-FINDING-REPRO-2, T0-REMOVED-CARD-RUNS, T1-EVAL-VARIANT, T1-BOUND-STATS, T0-CARD-TERMINAL-GOAL, T0-CARD-SIZE and T0-CARD-TERMINAL-GOAL-2.
- (c) Exclusions: none. A run counts whether or not it reached a second pass.
- (d) Counts: 13 decided second passes, 0 of them blocks. Blocks repaired as real defects: at most 0.
- (e) Threshold: turn it off when fewer than 2 blocks were repaired as real defects.
- (f) Result: the upper bound, 0, is below 2.
- Bound (R4): the records give only an upper bound, the count of all second-pass blocks of the cohort. `resolvedAt` records only that a later decision did not raise a finding again (`src/core/types.ts`, `ReviewFinding.resolvedAt`). Blocks with all findings resolved, not disputed and not ruled rejected: 0. The repair commit of each finding would settle the measure. The bound is already below the threshold.

Recommendation: turn the second pass off.

## 4. Lesson-delivery keep rule

- (a) Rule: "at most 12 of the next 30 registered cards blocked on those dimensions at the first formal decision" (`intent/lesson-delivery.md`, Decisions). Measure: `plans/lesson-delivery.md`, the baseline lines of cards 1 and 2.
- (b) Cohort: the first 30 cards whose file under `specs/tasks/` was added on main after PR 440 (`git log --reverse --diff-filter=A 98001cab..8a6bd510 -- specs/tasks/`).
- (c) Exclusions: second passes, base-sync reviews, rulings, quota holds and no-verdict attempts. A block is on the card's text when a reason names dimension 1, 2, 6 or 14.
- (d) Counts by card: 12 blocks on the card's text, 16 passes, 1 other block (T0-LAYER-ORDER-TEST) and 1 pending (T0-MUTANT-STATE-BENCH, status todo, no decision). Counts by reviewed run: 29 runs, 12 blocks on the card's text. Blocked cards: T0-VERIFY-SKILL-REFS, T0-PREPARE-START-CMD, T0-RETAIN-STALE-CANDIDATE, T0-PR-SUMMARY-REUSED, T0-INIT-CLI-PATH, T0-ADVISORY-WITHDRAW, T0-DOD-VENV, T0-UI-VERIFY-SKILL, T0-SMALL-ISSUES-463-428-ZOD, T1-ARMS-REPORT-2, T1-GOAL-OWED and T1-GOAL-UPDATE.
- (e) Threshold: keep at most 12 of 30.
- (f) Result: 12 of 29 decided cards. The pending card gives 12 or 13 of 30, so the threshold holds or fails by that one card.

Recommendation: `pending`. The missing observation is the first substantive formal decision of T0-MUTANT-STATE-BENCH. A pass or another block keeps the rule at 12 of 30; a block on the card's text makes 13 of 30.

## 5. Ambition assessment keep rule

- (a) Rule: during the window, a new goal gives the ambition assessment at plan acceptance. The assessment is kept only if the owner's measure meets its threshold and every guard is no worse (`plans/ambition-step.md`, section Keep rule). A filled assessment is no evidence of benefit.
- (b) Cohort: the first 30 outcome families enrolled after activation, across every routed size. Revisions, successor goals, replacement cards and follow-up issues join the family of their outcome and are not further observations. Each outcome is observed for 30 days from intake. Window: 45 days from activation. Activation is the configured `from`, after the activation card has merged. Enrollment is by the creation time of the goal, and no goal created before activation is enrolled.
- (c) Exclusions: status questions, approvals, execution-only instructions and asks on a different outcome. No goal is excluded for failing, for supersession, for cost or for a missing record. A missing record is reported as unknown.
- (d) Counts: none yet; the window is not open.
  - Owner's measure: the number of cohort families with one or more later owner asks on the same outcome whose origin is `stated` or `knowable`. Builders list the later asks by the method of the pilot. Codex audits the labels and audits every list for omissions. An unresolved link or origin that could enter the count counts against the target and is reported as a bound.
  - Diagnostics: every later ask by origin, discarded requirements of the request, unauthorized expansion, the cost of the assessment.
  - Guards: the first R3 decision pass share, superseded spend, cost per card family at p50 and p90, and the median card budget from the card files at the respective measurement reads. Each is computed by `summary_cohort_guards` (card T1-AMBITION-LIVE-MEASURES) for two cohorts of goals by creation time. The current cohort runs from 2026-12-06T04:23:55Z, the merge of T0-PROMPT-QUALITY-BAR, to the read time of the baseline run that the activation card records. The experiment guard cohort includes every goal created from activation through the creation time of the first goal that introduces the thirtieth eligible outcome family. Record that goal id and creation time; pass an exclusive `until` one millisecond after that time to `summary_cohort_guards`. Include all goals tied at that timestamp. This temporal guard cohort is distinct from the 30-family cohort used for the owner's measure; later-created successor goals are outside its membership. Unknown usage is not zero cost.
- (e) Threshold: keep when the owner's measure is zero among 30 fully observed outcomes and every guard satisfies its margin against the frozen baseline. A missing guard value, or missing-data bounds that could reverse a guard comparison, leaves the result `pending`; unknown usage is not zero cost. Insufficient observation is `pending` too. Any other complete result is not kept unchanged, and the owner decides to revise or retire. A pass share alone decides nothing.
  - Margins: a guard is worse when the pass share is more than 10 points lower, when superseded spend as a share of the cohort's attributed cost is more than 25% higher, when the cost per card family is more than 25% higher at p50 or at p90, or when the median card budget is more than 10% higher. These margins are decision tolerances fixed before the cohort read, not estimates of sampling error or guarantees against a false retirement. Without a margin, sampling variation can make an unchanged guard appear worse. The probability depends on the distributions, ties and dependence between guards; it has not been measured here. The alternative is to compare every guard without a margin.
- (f) Result: `pending`.
  - Point of the read: after the thirtieth enrolled outcome completes its 30 days. No later goal replaces a failed or unfinished one. If the window ends first, the result is `pending` and the window is not extended without a recorded decision.
  - Cost of the read: about 7 builder sessions and 15 Codex audit sessions, plus reconciliation. The dollar cost is not measured.
  - Sensitivity: 30 outcomes can show a large change. They cannot separate a moderate one: a fall from 34.6% to 17.3% needs about 100 outcomes per group. In the pilot, 19 of the 26 requests have a scored later ask of origin `stated` or `knowable`, so zero of 30 is a strict target.
  - Alternative readings for the owner, changeable before activation: count any later ask on the same outcome; compare each guard without a margin.
- Activation record (card T0-AMBITION-EXPERIMENT-ENABLE):
  - Window: `from` 2026-12-12T00:00:00.000Z, `until` 2027-01-26T00:00:00.000Z, set as `ambitionExperiment` in `aidlc.config.json`.
  - Baseline run: main commit 9dd3de83f48763f1ea8e816f252d82714b68378c, read time 2026-12-10T02:43:09Z, DuckDB v1.5.6.
  - Command: `node bench/outcome/run.ts --no-github --no-history --cohort current=2026-12-06T04:23:55Z..2026-12-10T02:43:09Z`.
  - `summary_cohort_guards`, cohort `current`: from 2026-12-06T04:23:55Z, until 2026-12-10T02:43:09Z, goals 161, cards 152, decided_cards 150, first_decision_pass_share 0.7733333333333333, cost_usd 1479.0379141000008, superseded_cost_usd 0, superseded_share 0, unpriced_requests 2, families 152, priced_families 152, family_p50_usd 5.4949052, family_p90_usd 17.342892250000002, budget_cards 152, median_budget 110.
  - `summary_unattributed`: unattributed 34205 requests and 8966254117 tokens, request share 0.3894987360222278, token share 0.5108028506023096. Unpriced: `<synthetic>` 24 requests and 0 tokens; `codex-auto-review` 1 request and 969651 tokens; `gpt-6-astra` 1383 requests and 81245870 tokens.
  - These values are frozen. The read compares the experiment cohort with them by the margins of part (e).

Recommendation: `pending`. The missing observation is the 30 days of observation of each of the first 30 outcome families enrolled after activation; the window is not open.
