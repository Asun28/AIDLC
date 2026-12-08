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

## PR summary

### What
A new record, `docs/reliability/rule-retirement.md`, evaluates four rules that each named a later check. One new paragraph of `docs/OPERATIONS.md` links it.

### Why / Intent
Issue 584. Each rule said to count again after 15 or 30 cards, and nobody had counted. The record counts each rule on its own cohort. It acts on no recommendation; each action is its own card.

### How / Behaviour
The counts come from the card runs and journal of the main checkout at main `8a6bd510`, read 2026-12-08T11:25:21Z. Results: keep R2 off (8 of 15 first-decision passes); remove the repair-check sentence (15 of 22, above both baselines); turn the second pass off (0 blocks in 13 second passes); the keep rule is pending on one card (12 of 29 decided).

### System impact
None. The change adds documentation only.
CLI/API/state compatibility: Not applicable: no command, configuration or stored record changes.
Performance and resource lifetime: Not applicable: no code changes.
Concurrency and locking: Not applicable: no code changes.

### Security
The record names card ids, goal ids and counts only.
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: the record holds no secret or personal data.
Dependency changes: Not applicable: none.

### Tests and review
The DoD runs the typecheck and the tests that read `docs/OPERATIONS.md` near the new paragraph. No test reads the new record; R3 checks it against the attempt evidence.
Failure cases: Not applicable: no code changes.
Evidence and verification limits: The counting script ran outside the repository, read only. The attempt evidence names it and its output.

### Risk
Low. A wrong count could lead to a wrong follow-up card; each follow-up card reviews its own evidence.
Failure and detection: A recount with the same script and records gives the same numbers.
Rollback and state recovery: Revert the commit. No state changes.

### Ownership
Card T0-SUNSET-RULES-RECORD, issue 584.

### Docs
`docs/reliability/rule-retirement.md` is new. `docs/OPERATIONS.md` links it in section Pre-review (R2). No changelog fragment: no behaviour changes.

## Attempt evidence
Build attempt 1 on base `8a6bd510`, Windows, Node 22.23.1, TEMP and TMP in a scratch directory.

Counts: `node count.mjs D:/Projects/AIDLC`, a read-only script outside the worktree (`C:\Users\Admin\AppData\Local\Temp\claude\s\700238825162\scratchpad\T0-SUNSET-RULES-RECORD\count.mjs`). Output `readAt` 2026-12-08T11:25:21.190Z, `main` 8a6bd510b5e6bbe00e14d9e1f5e53b9a72ffc648, `runs` 739. Merge times from local git: `git log origin/main --format="%h %cI %s" --grep "feat: \[<card>\]"` for the four trigger cards (94610c79, 88982ef8, b2416348, 98001cab); no network read. The script holds these times; for T1-R3-SECOND-PASS it holds 09:17:22Z, one second after the commit, and no R3 decision falls between the two.

| Rule | Output | Cohort runs (goal id) and ids |
|---|---|---|
| 1 | passes 8, stops 2, findings 29, secondPassBlocks 0 | passes: T0-R2-OFF (g-20261106222641-3df166), T0-OPS-INTENT-KIND (g-20261107012016-84da8b), T1-INIT-SURFACE (g-20261107011330-fc0a84), T0-PROD-GOAL-STAGES (g-20261107013208-706806), T0-MERGED-VIEW-CHECK (g-20261107014429-8ad0cf), T0-INIT-NO-HOOKS-WORDING (g-20261107020346-c6b0c3), T0-BUDGET-DOC-TRUTH (g-20261107041617-b0450b), T0-REPAIR-CHECK (g-20261107052207-a53b68); blocks: T0-CLOSE-CLEANUP (8 findings, 1 stop) and T0-CLOSE-CLEANUP-2 (5) (g-20261107011826-781c35), T0-SIDE-WRITE-FAULTS (2, g-20261107020406-150740), T0-CANDIDATE-WITHDRAW (5, g-20261107043610-54c1d9), T0-CARD-SHORT (2, g-20261107060116-b5fb7a), T0-INTAKE-TARGET (5, 1 stop, g-20261107061914-d4ca11), T0-CLOSE-EVIDENCE-CHECK (2, g-20261107061823-2586c6) |
| 2 | denominator 22, low 15, high 15, unknown 0 | numerator: T0-PREPARE-WORKTREE F2 (g-20261110040130-9f38f7), T0-PREPARE-WORKTREE-2 F3, T1-OUTCOME-USAGE F17 F18, T1-OUTCOME-GITHUB F9 to F13, T1-OUTCOME-HISTORY F5 F7 F8 F9 (g-20261110081857-67a4dc), T0-AUDIT-FIXES F6 (g-20261111015137-446b96), T0-CLI-CWD-FILE-ARGS F7 (g-20261111062828-cb47de); denominator only: T1-OUTCOME-USAGE F15 F16, T1-OUTCOME-GITHUB-2 F3, T1-OUTCOME-HISTORY F6, T0-AUDIT-FIXES F7, T0-CLI-CWD-FILE-ARGS F8, T0-JOURNAL-APPEND-LOCK F8 (g-20261111073839-0b0f9d); no finding at decision 2 or later: T0-SCAN-SETUP-STEP (g-20261110042335-f69024), T1-OUTCOME-INGEST, T1-OUTCOME-USAGE-2, T0-SCAN-SETUP-STEP-2 (g-20261110225505-5d218d), T0-TEST-TEMP-CLEANUP (g-20261111064242-843f21), T0-STAGING-LEASE-RELEASE (g-20261111073728-3443ce) |
| 3 | secondPasses 13, blocks 0, resolvedBlocks 0 | T0-GOAL-MERGED-CARD (g-20261107091552-e9666a), T0-NARRATION-QUOTE (g-20261107093616-f62edf), T0-WORKTREE-RECLAIM-2 (g-20261107074017-63a6a9), T1-BENCH-TRIALS (no second pass), T1-BENCH-TRIALS-2, T1-EVAL-TRANSCRIPT (no second pass), T1-EVAL-TRANSCRIPT-2, T1-FINDING-REPRO, T1-FINDING-REPRO-2, T1-EVAL-VARIANT (g-20261107095106-c08940), T0-REMOVED-CARD-RUNS (g-20261108051107-962922), T1-BOUND-STATS (g-20261109100741-7f55f2), T0-CARD-TERMINAL-GOAL, T0-CARD-TERMINAL-GOAL-2 (g-20261109102435-0217aa), T0-CARD-SIZE (g-20261109193021-164f53); `formalReview.secondPass` true at 88982ef8, f1344090, da4aab93, 32261cbd, a76e0437, 863a3934, 3e827c0c |
| 4 | registered after PR 440: 295; cohort 30: blockText 12, pass 16, blockOther 1, pending 1; runs 29, blockText 12 | block on text: the 12 cards of the record; other block: T0-LAYER-ORDER-TEST; pending: T0-MUTANT-STATE-BENCH; pass: T0-PR-SUMMARY-ASK, T0-PR-SUMMARY-CARDS-DIR, T0-LIMIT-RESET-IANA-NAMES, T0-DOCTOR-PROBE-TIMEOUT, T0-PREFETCH-TIMEOUT, T0-CLAUDE-MD-REUSE, T0-MUTANT-EVIDENCE-STATE, T0-BENCH-INPUTS, T0-BOUNDS-OWNER-ACTS, T0-REVIEW-REPORT-SCRIPTS, T1-REVIEW-FOLLOWUP-CORE, T1-REVIEW-FOLLOWUP-ISSUE-2, T0-BENCH-FOLLOWUPS, T0-SMALL-ISSUES-410-411-465, T0-CHECK-TREE, T0-TMPDIR-CANONICAL |

| Item | Proof | Result |
|---|---|---|
| 1 | `docs/reliability/rule-retirement.md`, sections 1 to 4, each with (a) to (f), a recommendation and, for rules 1 and 3, a bound | reviewer-verified |
| 2 | the counts table above; the record's counts equal the script output | reviewer-verified |
| 3 | `docs/OPERATIONS.md` paragraph after the R2 restore paragraph; `repair-check.test.ts` no line changed | pass |
| 4 | `git diff --stat origin/main`: the three allow_paths files only | reviewer-verified |
| 5 | DoD | pass: exit 0, typecheck tree tests 265 of 265, DoD tests 80 of 80; `prose.test.ts` 21 of 21 |
