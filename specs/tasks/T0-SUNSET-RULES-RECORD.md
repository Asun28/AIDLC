---
id: T0-SUNSET-RULES-RECORD
title: "docs/reliability/rule-retirement.md records the evaluation of the four due keep, remove or restore rules from the stored card runs and journals, and docs/OPERATIONS.md links it"
status: merged
branch: T0-SUNSET-RULES-RECORD
worktree: D:\wt\AIDLC\T0-SUNSET-RULES-RECORD
allow_paths:
  - docs/reliability/rule-retirement.md
  - docs/OPERATIONS.md
  - specs/tasks/T0-SUNSET-RULES-RECORD.md
dod_command: npm run typecheck && node --test tests/scenarios/repair-check.test.ts tests/surface/config.test.ts tests/surface/verifier.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/reliability/rule-retirement.md` shall hold one section per rule of section Rules, each stating (a) the rule and its source line, (b) the cohort, (c) the exclusions, (d) the numerator and denominator, (e) the threshold and (f) the result.
  - R2. Each section shall compute its counts by the cohort and measure section Rules gives that rule, from the state records at one named main commit and read time.
  - R3. Each section shall end with one recommendation that its rule's threshold gives, or `pending` naming (a) the observations still missing or (b) the reading of the rule an owner must settle.
  - R4. When the stored records give only a bound on a measure, the section shall state (a) the bound, (b) which records give it, and (c) what record would settle the measure.
  - R5. `docs/OPERATIONS.md` shall hold one new paragraph after :490 that states (a) the path `docs/reliability/rule-retirement.md` and (b) that it records the evaluation of the four rules.
  - R6. The card shall change no prompt, configuration value, skill, agent file, review policy or source file.
acceptance:
  - 1. Doc text (reviewer-verified against the diff): the record has the four sections of section Rules, each with R1 (a) to (f), R3 and, where it applies, R4. [R1] [R3] [R4]
  - 2. Attempt evidence: for each rule, the read time, the main commit, the command that computed the counts, and the card ids of numerator and denominator; the counts in the record equal them. [R2]
  - 3. Doc text (reviewer-verified against the diff): the OPERATIONS.md paragraph of R5; `tests/scenarios/repair-check.test.ts`, which pins the repair-check paragraph (:540) whole, passes with no line changed. [R5] [dod arm 2]
  - 4. The diff touches only the files of `allow_paths` (reviewer-verified against the diff). [R6]
  - 5. Every DoD test passes with no line changed. [R5] [dod arm 1] [dod arm 2]
depends_on: []
budget: 140
tdd: false
sweep: "Main 81719dd3. Rules: OPERATIONS.md:490 (R2 restore, baseline 23 of 52), :540 (repair check, 40 of 61 and 11 of 20), :661 (second pass); intent/lesson-delivery.md:100-106 (keep rule) with its measure in plans/lesson-delivery.md:100-101. Trigger cards merged: T0-R2-OFF, T0-REVIEW-IMPACT-BAR, T0-R3-STOP-DISPUTED and T1-R3-SECOND-PASS on 2026-11-07, T0-REPAIR-FORMS on 2026-11-10, T1-CARD-WRITER-LESSONS (PR 440) on 2026-11-23. Stored evidence, read 2026-12-08 in .aidlc/ of the main checkout: 723 card runs, 1707 review invocations (408 marked `secondPass`, 34 of them blocks), 1199 formal findings (each with `file`, 833 with `class`, `resolvedAt` or a disposition on 954), 1707 `REVIEW_DECIDED` journal events. Stored: every count of rules 1, 2 and 4, and the recorded resolutions of rule 3; not stored: whether a resolved second-pass finding was a real defect (`resolvedAt` records only that a later decision did not raise it again, src/core/types.ts:563), and the `class` of findings older than T1-REVIEW-CLASS-SWEEP. One cohort member is pending: T0-MUTANT-STATE-BENCH (status todo, a parked model benchmark) of the keep rule. No test reads docs/reliability/rule-retirement.md; prose.test.ts reads docs/*.md only, not docs/reliability/. repair-check.test.ts:17 and :88 pin the :540 paragraph whole, so the link is a new paragraph. Readers of OPERATIONS.md around :490 and :661: config.test.ts, verifier.test.ts. DoD on main, Windows, TEMP in a scratch directory: 18 s. Estimate: the record 110 lines, OPERATIONS.md 2; total 112."
forbid: [network, credentials]
non_goals:
  - "acting on a recommendation: each removal, restore or switch is its own card"
  - "running a parked model benchmark, or any new review, to complete a cohort: the member stays pending"
  - "rolling windows in place of a rule's own cohort; the issue 584 comment's windows are input only"
  - "a script under the repository: the computing command is in the attempt evidence"
hygiene: "From issue 584, per the triage of 2026-12-08 (_local/triage-2-2026-12-08/answer.txt), agreed under the owner's delegation of 2026-11-24; Codex rounds in _local/T0-SUNSET-RULES-RECORD-consensus/. Read the state records of the main checkout (`AIDLC_STATE_DIR` unset, from the worktree they are under the main checkout's .aidlc/), read-only. Write the computing script outside the worktree and run the file. No changelog fragment: the card changes no behaviour. tdd false: a document. Lessons (twenty newest, 2026-12-08): rerun the sweep greps at PREPARE (T1-SHIP-PUBLISH); own TEMP and TMP (T0-BUDGET-COUNT-RULE)."
doc_sync: "docs/OPERATIONS.md (one paragraph after :490)"
---

# T0-SUNSET-RULES-RECORD

From issue 584.

## Deliverable
One record evaluates the R2 restore rule, the repair-check sentence, the second pass and the lesson-delivery keep rule, each on its own cohort, and gives the recommendation its threshold yields.

## Rules
A run's first R3 decision is its invocation with `decision` 1 and outcome pass or block, not `secondPass`, `ruled` or `baseSync`. Order runs by that decision's `requestedAt`.

1. R2 restore (OPERATIONS.md:490). Cohort: the first 15 card runs whose first R3 decision follows the merge of T0-R3-STOP-DISPUTED. Measures: the decision 1 pass rate, the stops per card and the R3 findings per card, with second-pass blocks and their findings counted apart. Baseline 23 of 52 passes, 14 stops and 138 findings over 52 cards. Restore R2 when the pass rate is more than 10 points below 44.2%.
2. Repair check (:540). Cohort: the first 15 card runs with an R3 block followed by a later R3 decision, whose first such block follows the merge of T0-REPAIR-FORMS. Measure: of the findings R3 raised at decision 2 or later, those of a class no earlier decision of the run raised in that file, in a file an earlier decision flagged, not `outsideDelta`. A finding with no `class` stays in the denominator as unknown, so the share is a range (R4). Baselines 40 of 61 and 11 of 20; the source does not say which one "did not fall" compares with. When the whole range is below both, or at or above both, the recommendation is keep or remove; otherwise it is `pending`, naming that reading (R3 (b)).
3. Second pass (:661). Cohort: the first 15 card runs whose first R3 decision follows the merge of T1-R3-SECOND-PASS, with `formalReview.secondPass` on in `aidlc.config.json` at that decision's time (git history of the file), whether or not the run reached a second pass. Measure: the second-pass blocks of those runs repaired as real defects. The upper bound is the count of all second-pass blocks of the cohort; the blocks whose findings a later R3 decision resolved, with no dispute and no rejected ruling, are reported beside it (R4). When that bound is below 2, turn it off; otherwise `pending` (R3 (a)), unless the attempt evidence shows, finding by finding, the repair commit that fixed the cited defect.
4. Lesson-delivery keep rule (intent/lesson-delivery.md:100-106, measure in plans/lesson-delivery.md:100-101). Cohort: the first 30 cards registered on main after PR 440. Measure: the cards whose first substantive formal decision is a block naming dimension 1, 2, 6 or 14. Keep at most 12 of 30. Registered cards and reviewed runs are counted apart; a card with no decision is pending.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/repair-check.test.ts tests/surface/config.test.ts tests/surface/verifier.test.ts
```
- Expected exit code: 0
- Assertion: every DoD test passes with no line changed.
