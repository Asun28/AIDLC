---
id: T0-REPAIR-FORMS-RETIRE
title: "The `build` directive of a formal repair drops the input-form sentence that card T0-REPAIR-FORMS added to the repair check and keeps its deletion check and its reread of the repair hunks; docs/OPERATIONS.md drops the spent recount rule (issue 1140)"
status: todo
branch: T0-REPAIR-FORMS-RETIRE
worktree: D:\wt\AIDLC\T0-REPAIR-FORMS-RETIRE
allow_paths:
  - src/loop/card-act.ts
  - tests/scenarios/repair-check.test.ts
  - tests/scenarios/dispute-running-attempt.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-REPAIR-FORMS-RETIRE.md
  - specs/tasks/T0-REPAIR-FORMS-RETIRE.md
dod_command: npm run typecheck && node --test tests/scenarios/repair-check.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The narration of the `build` directive of a formal repair shall hold the repair check as two sentences, once each and in this order: `Before adding code, check whether removing the code the finding names fixes the defect at every site, and remove it if so.` and `After the repair, read the repair hunks again for what they newly break: most later findings sit on or next to those lines.`
  - R2. The narration of R1 shall not hold the sentence that starts `List in the attempt evidence each input form and failure path the repair hunks handle`.
  - R3. The repair check of R1 shall follow the repair text and the dispute hint, and the defect class list and the repro request shall follow it. Every other part of that narration shall stay as on main.
  - R4. The narration of an ordinary `build` directive, of a pre-review (R2) repair and of a `review-fix` hand-off shall stay as on main.
  - R5. The Repair check paragraph of docs/OPERATIONS.md shall quote the two sentences of R1. It shall drop the count of 2026-11-10 and the recount rule, and shall name section 2 of `docs/reliability/rule-retirement.md` as the record of the decision.
  - R6. CHANGELOG.md, docs/reliability/rule-retirement.md, docs/reliability/test-audit.json, docs/LESSONS.md and specs/tasks/T0-REPAIR-FORMS.md shall stay as on main.
  - R7. `changelog.d/T0-REPAIR-FORMS-RETIRE.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. tests/scenarios/repair-check.test.ts, the two tests named `T0-REPAIR-CHECK acceptance 1`, titles unchanged. `REPAIR_CHECK` holds the two sentences of R1, and a new constant `RETIRED` holds `List in the attempt evidence`. The first test splits the narration on `REPAIR_CHECK` into 2 parts. The second test checks that the text before it ends with the dispute hint and that the text after it equals the class list and the repro request. A new assertion checks that the narration does not include `RETIRED`. RED on 80018d27, Windows, Node 22.23.1: the second test fails `strictEqual`, the tail starting ` List in the attempt evidence each input form`. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, the test `T0-REPAIR-FORMS acceptance 3`, title unchanged. `OPS_PARAGRAPH` holds the paragraph of R5, and a new assertion checks that docs/OPERATIONS.md does not include `RETIRED`. `CHANGELOG_ENTRY` is unchanged and is still found in the Unreleased section of CHANGELOG.md. RED on 80018d27: fails `docs/OPERATIONS.md holds: Repair check (card T0-REPAIR-CHECK). ...` (`ok`, actual false). [R5] [R6] [dod arm 2]
  - 3. tests/scenarios/dispute-running-attempt.test.ts, `REVIEW_FIX` (line 432) without the retired sentence. Three tests compare a whole formal repair narration with it: `T0-ATTEMPT-NUMBER: a review-fix repair names its attempt by the ladder number when it opens it and while it runs`, `T0-ATTEMPT-NUMBER: with no not-counted record the numbers and the narrations are main's` and `T0-ATTEMPT-NUMBER: acceptance 15: the review-fix field names a stored running attempt by the ladder number at its array index`. Each pins every other part of the narration byte for byte: the reasons, the attempt note, the PR summary and acceptance table asks, the DoD instruction, the decisions left, the dispute hint, the class list and the repro request. RED on 80018d27: each fails `deepStrictEqual` on the narration. [R2] [R3] [dod arm 2]
  - 4. Existing tests, no other line changed. `T0-REPAIR-CHECK acceptance 2` (effort, attempt, no persisted text) and every other test of the DoD files pass. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`: only the lines of items 1 to 3 change. [R3] [R4] [dod arm 2]
  - 5. Reviewer-verified against the diff: the only change under src/ is the `REPAIR_CHECK` constant at src/loop/card-act.ts:41, which only :109 reads. The attempt evidence holds one run of the 88 test files that `aidlc cards impact T0-REPAIR-FORMS-RETIRE` lists for card-act.ts and docs/OPERATIONS.md, `fail 0`. [R4]
  - 6. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named items fail. M1 the retired sentence back in `REPAIR_CHECK`: items 1 and 3. M2 the old paragraph back in docs/OPERATIONS.md: item 2. M3 the repair check after the class list: item 1 (the narrations of item 3 have no class list). M4 the repair check given twice: items 1 and 3. M5 the deletion-check sentence removed too: items 1 and 3. M6 the reread sentence removed too: items 1 and 3. [R1] [R2] [R3] [R5]
  - 7. The fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. It runs tests/surface/test-audit.test.ts, which fails when a test that docs/reliability/test-audit.json names is renamed. [R6] [dod arm 1]
depends_on: [T0-BENCH-COMPARE-INPUTS]
budget: 23
tdd: true
sweep: "Base: origin/main 80018d27; the prototype ran there, after T0-COHORT-GOAL-ERRORS and T0-SHIP-MERGE-QUEUE merged. Lines read with `git grep -n` on the base. The issue reviewed 34684061. Its paragraph at docs/OPERATIONS.md:602 is at :607 on the base; src/loop/card-act.ts:41 and :109, tests/scenarios/repair-check.test.ts:14-18 and dispute-running-attempt.test.ts:432 hold. `git grep -n \"repair hunks\"` finds the directive text only in card-act.ts, the two test files, docs/OPERATIONS.md:607 and docs/reliability/rule-retirement.md:36. No skill, template, REVIEW.md or docs/ARCHITECTURE.md text names it. So no `.claude/**` or `templates/claude/**` file changes, and no skill byte cap moves. The retired text stays in historical records: CHANGELOG.md:117 (pinned by `CHANGELOG_ENTRY`), rule-retirement.md:28-36, docs/LESSONS.md:126 and specs/tasks/T0-REPAIR-FORMS.md. docs/reliability/test-audit.json:510 names the test `T0-REPAIR-FORMS acceptance 3`. The prototype first renamed it, and test-audit.test.ts in check:tree failed, so no title changes. docs/OPERATIONS.md:555, the Rule retirement record paragraph, stays. Overlap: T0-BENCH-COMPARE-INPUTS (todo) holds docs/OPERATIONS.md for the compare paragraph of Reviewer bench, far from :607. This card depends on it, so the two merges stay apart. `aidlc cards impact` also lists T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON (todo) on docs/OPERATIONS.md; `aidlc orch` serialises any card that holds it. T0-ORCH-AGREE-METRICS and T0-SECOND-PASS-FOLLOWUP hold no path of this card."
forbid:
  - network
  - "a change under src/ other than the `REPAIR_CHECK` constant of src/loop/card-act.ts"
  - "a change to CHANGELOG.md, docs/LESSONS.md, docs/reliability/ or specs/tasks/T0-REPAIR-FORMS.md"
  - "a change to a test title, or to an existing test line other than those of acceptance items 1 to 3"
non_goals:
  - "the deletion check and the reread of the repair hunks: both stay"
  - "the edge-scope ask of the card templates and of the Card contract section (card T0-EDGE-SCOPE, docs/OPERATIONS.md:118): a separate rule, not under recount"
  - "the other three rules of docs/reliability/rule-retirement.md (R2 restore, second pass, lesson-delivery keep rule)"
  - "a claim that the sentence caused the share or that its removal saves work: the count sets the retirement condition only"
hygiene: "Issue 1140, fix cap 40 changed lines. The change acts on the recommendation of docs/reliability/rule-retirement.md, section 2: 15 of 22 later findings (68.2%) were a new class in a flagged file, at or above both baselines (40 of 61, 11 of 20). The issue gives the proposed change and the test files. No code defect, so no diagnosis. The retired text, as card-act.ts:41 holds it: `List in the attempt evidence each input form and failure path the repair hunks handle (for a parser, each kind of value it can be given; for I/O, each error it can raise), each with the test that covers it.` The R3 reviewer prompt and REVIEW.md do not read `REPAIR_CHECK`. What the loop asks of a formal repair stays pinned by item 3. Prototype on 80018d27: 18 changed lines outside the card file (card-act.ts 2, repair-check.test.ts 11, dispute-running-attempt.test.ts 2, docs/OPERATIONS.md 2, the fragment 1). Budget 23 is 125% of 18, rounded up. RED, Windows, Node 22.23.1: `node --test tests/scenarios/repair-check.test.ts tests/scenarios/dispute-running-attempt.test.ts` exits 1, tests 28, fail 5, as items 1 to 3 state. The same patch on 2e87e6d2 ran the 88 test files `aidlc cards impact` lists: 2792 tests, 0 fail, 24 skipped. On 80018d27 the DoD passed (check:tree 470 of 470, DoD tests 32 of 32, skipped 0), and each mutant of item 6 failed its named items. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T1-RUNNER-SPLIT-ATTEMPT (run every test `aidlc cards impact` lists, and check:tree, before R3); the other eight do not apply. Older: T0-EVALS-EXIT-LOAD (mutants in copies with a node_modules junction); T1-OPUS55-MODELS (the doc change has a test that reads the exact paragraph, item 2); T0-SHIP-FAILURE-UNSETTLED (item 3 compares the whole narration)."
doc_sync: "docs/OPERATIONS.md, the Repair check paragraph (line 607), is in this card's diff (R5); `OPS_PARAGRAPH` of tests/scenarios/repair-check.test.ts pins it. changelog.d/T0-REPAIR-FORMS-RETIRE.md. docs/ARCHITECTURE.md does not describe the repair check and stays."
---

# T0-REPAIR-FORMS-RETIRE

Issue: 1140

## Deliverable
A formal repair no longer asks the repairer to list each input form and failure path with its test. The repair check keeps its two other sentences, in the same place. docs/OPERATIONS.md no longer carries the spent recount rule and names the record of the decision.

## Context
Card T0-REPAIR-FORMS added a third sentence to the repair check, with a rule: count again after 15 repaired cards, and remove the sentence if the share of new defect classes in flagged files did not fall. Section 2 of docs/reliability/rule-retirement.md made that count. The share was 15 of 22 (68.2%), at or above both baselines, so the rule asks for removal. The count gives the condition only, not a cause or a saving. The fix changes one string constant and the doc paragraph. The tests that pin the whole narration show that every other part stays.

## Paragraph (R5)
docs/OPERATIONS.md line 607 becomes this text, and `OPS_PARAGRAPH` holds the same:

> Repair check (card T0-REPAIR-CHECK). The `build` directive of a formal repair carries one more instruction, after the repair text and before the defect class list: `Before adding code, check whether removing the code the finding names fixes the defect at every site, and remove it if so. After the repair, read the repair hunks again for what they newly break: most later findings sit on or next to those lines.` It is directive text, so it reaches whoever makes the repair, the main thread or an implementer. It changes no effort level, attempt count or persisted record, no gate reads it, and the pre-review (R2) repair directive does not carry it. Card T0-REPAIR-FORMS-RETIRE removed a third sentence, from card T0-REPAIR-FORMS, that asked for each input form and failure path of the repair hunks with its test; the recount and the decision are section 2 of `docs/reliability/rule-retirement.md`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/repair-check.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on 80018d27 they fail as each states. Item 4 holds every other test of the DoD files.

## PR summary

### What
A formal repair `build` directive no longer asks for each input form and failure path of the repair hunks with its test. The deletion check and the reread of the repair hunks stay in the same place.

### Why / Intent
Issue 1140. Card T0-REPAIR-FORMS set a recount rule for this sentence. Section 2 of `docs/reliability/rule-retirement.md` made the count: 15 of 22 (68.2%), at or above both baselines, so the rule asks for removal.

### How / Behaviour
The `REPAIR_CHECK` constant of `src/loop/card-act.ts` loses its third sentence. The Repair check paragraph of `docs/OPERATIONS.md` quotes the two sentences, drops the recount rule and names the record of the decision.
Read in this order: `src/loop/card-act.ts`, `tests/scenarios/repair-check.test.ts`, `tests/scenarios/dispute-running-attempt.test.ts`, `docs/OPERATIONS.md`.

### System impact
Only the directive text of a formal repair changes.
CLI/API/state compatibility: Not applicable: no command, option, exit code, key or stored record changes; no gate reads the text.
Performance and resource lifetime: Not applicable: one string constant is shorter.
Concurrency and locking: Not applicable: no lock or process changes.

### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: the text holds no secret or personal data.
Dependency changes: Not applicable: no package changes.

### Tests and review
Two tests of `repair-check.test.ts` pin the two sentences, their place, and the absence of the retired sentence. Three tests of `dispute-running-attempt.test.ts` pin the whole narration byte for byte.
Failure cases: Not applicable: the change adds no failure path; six mutants each fail their named tests.
Evidence and verification limits: The DoD passed in the card worktree on Windows, Node 22.23.1. CI runs the full suite and the build.

### Risk
Low: one directive sentence and one doc paragraph change.
Failure and detection: A wrong narration fails the pinned tests in CI.
Rollback and state recovery: Revert the commit. The change leaves no stored state.

### Ownership
Card T0-REPAIR-FORMS-RETIRE, goal g-20261218214700-2d1e87, issue 1140.

### Docs
`docs/OPERATIONS.md`, Repair check paragraph, and `changelog.d/T0-REPAIR-FORMS-RETIRE.md`.

## Attempt evidence

Base: origin/main 06d260d4 (after T0-BENCH-COMPARE-INPUTS, PR 1179). Premises checked with `git grep -n` on it: the Repair check paragraph is at docs/OPERATIONS.md:607, `REPAIR_CHECK` at src/loop/card-act.ts:41, its only reader at :109, `REVIEW_FIX` at dispute-running-attempt.test.ts:432.

RED: commit 3b9462dd, `node --test tests/scenarios/repair-check.test.ts tests/scenarios/dispute-running-attempt.test.ts` exits 1, tests 28, fail 6. The five failures of the card, plus the first `T0-REPAIR-CHECK acceptance 1` test, which fails the new `RETIRED` assertion.

| Item | Proof | Result |
|---|---|---|
| 1 | repair-check.test.ts, both `T0-REPAIR-CHECK acceptance 1` tests | pass; RED on 3b9462dd |
| 2 | repair-check.test.ts, `T0-REPAIR-FORMS acceptance 3` | pass; RED on 3b9462dd |
| 3 | dispute-running-attempt.test.ts, the three `T0-ATTEMPT-NUMBER` narration tests | pass; RED on 3b9462dd |
| 4 | DoD test files, 32 of 32; `git diff origin/main...HEAD -U0 -- tests/` holds only the lines of items 1 to 3 | pass |
| 5 | The 87 test files `aidlc cards impact` lists for card-act.ts and docs/OPERATIONS.md (87 on 06d260d4, 88 on 80018d27): tests 2791, pass 2767, fail 0, skipped 24 | pass |
| 6 | Mutant sweep below | each mutant fails its named items |
| 7 | changelog-fragments.test.ts | pass |
| 8 | `npm run typecheck`, check:tree 470 of 470 | pass |

Mutant sweep (each mutant alone, both test files, then restored):

| Mutant | Failing tests | Items |
|---|---|---|
| M1 retired sentence back in `REPAIR_CHECK` | 2 acceptance 1 tests, 3 T0-ATTEMPT-NUMBER tests | 1, 3 |
| M2 old paragraph back in docs/OPERATIONS.md | T0-REPAIR-FORMS acceptance 3 | 2 |
| M3 repair check after the class list | second acceptance 1 test | 1 |
| M4 repair check twice | 2 acceptance 1 tests, 3 T0-ATTEMPT-NUMBER tests | 1, 3 |
| M5 deletion-check sentence removed | 2 acceptance 1 tests, 3 T0-ATTEMPT-NUMBER tests | 1, 3 |
| M6 reread sentence removed | 2 acceptance 1 tests, 3 T0-ATTEMPT-NUMBER tests | 1, 3 |

Guard sweep: the change adds no guard (no bound, comparison, regex, early return, filter, sort or dedupe); it shortens one string constant.
