---
id: T0-BENCH-METRIC-TRADEOFF
title: "`aidlc review bench compare` adds both false-block ranges to the recall reason when they point to the other verdict (issue 1191)"
status: todo
branch: T0-BENCH-METRIC-TRADEOFF
worktree: D:\wt\AIDLC\T0-BENCH-METRIC-TRADEOFF
allow_paths:
  - src/core/trial-compare.ts
  - tests/core/trial-compare.test.ts
  - tests/surface/review-bench.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-BENCH-METRIC-TRADEOFF.md
  - specs/tasks/T0-BENCH-METRIC-TRADEOFF.md
dod_command: npm run typecheck && node --test tests/core/trial-compare.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
acceptance:
  - 1. `tests/core/trial-compare.test.ts`, test `T0-BENCH-METRIC-TRADEOFF acceptance 1`. Recall 0.50 to 1.00 with false blocks 0.00 to 1.00 gives `better` and the recall reason, then `; the false-block rate is worse: 1.00 to 1.00 after, 0.00 to 0.00 before`. The reverse gives `worse` and `is better`. RED on 934907fb: no suffix. [dod arm 2]
  - 2. Same test. Distinct minimum, median and maximum give `is worse: 0.50 to 0.90 after, 0.10 to 0.30 before`. [dod arm 2]
  - 3. Same test. No suffix for the control (the same recall, false blocks unchanged), aligned movements, touching or missing ranges, an `inconclusive` pair and the one-metric eval names. [dod arm 2]
  - 4. `tests/surface/review-bench.test.ts`, test `T0-BENCH-METRIC-TRADEOFF acceptance 2`. Saved reports of a hit, b miss and c pass, against a and b hits and c blocked, give the item 1 reasons both ways. RED on 934907fb: no suffix. [dod arm 2]
  - 5. Same test. The control, with c passing, gives no suffix. A hash warning follows the suffix. [dod arm 2]
  - 6. Existing tests of the DoD files pass. Of their lines only the compare paragraph of `OPERATIONS_SECTION` changes. [dod arm 2]
  - 7. Mutant sweep in the attempt evidence, each mutant alone; item 1, 2 or 3 fails for each: no opposite-verdict check, no suffix, the false-block verdict, swapped ranges, medians for ranges, no one-metric return, the false-block rate first, overlaps read by medians, a missing range as 0.
  - 8. Reviewer-verified against the diff. The compare paragraph of docs/OPERATIONS.md and `OPERATIONS_SECTION` state (a) recall keeps the verdict when the false-block ranges do not overlap and point to the other verdict; (b) the reason then adds both ranges, with an example; (c) this card. [dod arm 2]
  - 9. The changelog fragment is one line that states the deliverable. [dod arm 2]
  - 10. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-BENCH-CASE-KIND-COMPARE]
budget: 50
tdd: true
diagnosis:
  root_cause: "`compareTrials` returns the recall decision and never decides the false-block rate (src/core/trial-compare.ts:66 on 934907fb)."
  same_class: "`compareTrials(` callers: src/review/bench.ts:849 gains the suffix; src/evals/runner.ts:563 has no second metric and returns at :65 as before."
sweep: "Base 934907fb, `git grep -n`. `Otherwise recall decides` is only at docs/OPERATIONS.md:833 and its pin, tests/surface/review-bench.test.ts:452. docs/ARCHITECTURE.md:36 and evals/review/README.md:5 stay true."
forbid:
  - network
  - "a paid model call"
non_goals:
  - "a changed verdict: recall keeps its priority"
  - "a change of the saved-report shape, the CLI output shape, the hash warning or the eval variant run"
hygiene: "Prototype on 934907fb: 40 lines (trial-compare.ts 5, its test 16, review-bench test 16, OPERATIONS.md 2, fragment 1). Budget 50 is 125% of 40. DoD: check:tree 470 of 470, DoD tests 53 of 53; with the T0-BENCH-CASE-KIND-COMPARE prototype, 54 of 54. Item 7: 9 of 9 mutants failed. Lessons: T0-CARD-SIZE-PATHS, T0-MUTANT-EVIDENCE-STATE."
doc_sync: "docs/OPERATIONS.md :833 gains two sentences. docs/ARCHITECTURE.md:36 stays as it is."
---

# T0-BENCH-METRIC-TRADEOFF

Issue: 1191

## Deliverable
`aidlc review bench compare` keeps the recall verdict and adds both false-block ranges to the reason when they do not overlap and point to the other verdict.

## Shared hunks
T0-BENCH-CASE-KIND-COMPARE runs first. It shares two single lines: OPERATIONS.md :833 and `OPERATIONS_SECTION` at review-bench.test.ts :452. Its sentences go before the `no-measurable-difference` sentence, and this card's go after it. This card's new test follows the test that ends at :1348, and that card's follows :1376. This card leaves bench.ts and `writeSaved` as they are.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`, and this card counts its whole PR. The prototype has 40 lines outside the card file. The card is registered on main first, so the PR changes the card file by run records only. Run records and any R3 repair share the other 59 lines; recent card PRs wrote 38 to 73. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/trial-compare.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 6, 9 and 10 pass, and so does the pin of item 8.

## PR summary
### What
`aidlc review bench compare` adds both false-block ranges to the recall reason when they point to the other verdict.
### Why / Intent
Issue 1191: recall decided alone, so a worse false-block rate stayed hidden behind a `better` verdict.
### How / Behaviour
`compareTrials` also decides the second metric. When both decide and differ, the first reason gains the second metric's ranges. The verdict stays.
### System impact
Only the compare reason changes. The eval variant run has no second metric and keeps its output.
### Security
Not applicable: no input, secret or permission changes.
### Tests and review
Two new tests cover the core function and saved reports. Nine mutants each fail them. R3 reviews the candidate.
### Risk
Low. The bench stays outside the loop and gates no card.
### Ownership
The trial comparison in `src/core/trial-compare.ts`.
### Docs
The compare paragraph of `docs/OPERATIONS.md` states the rule with an example. A changelog fragment states the change.

## Attempt evidence
RED on 0c7a2f60: acceptance 1 and 2 give the recall reason with no suffix (`_local/lanes/T0-BENCH-METRIC-TRADEOFF/red.txt`).

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3 | trial-compare.test.ts, `T0-BENCH-METRIC-TRADEOFF acceptance 1` | pass |
| 4, 5 | review-bench.test.ts, `T0-BENCH-METRIC-TRADEOFF acceptance 2` | pass |
| 6 | DoD tests 54 of 54; only the compare line of `OPERATIONS_SECTION` changed | pass |
| 7 | M1-M9 each fail item 1, 2 or 3 (`mutants.txt`) | pass |
| 8, 9 | OPERATIONS.md compare paragraph, its pin, changelog fragment | for R3 |
| 10 | `npm run typecheck` exit 0, `check:tree` 470 of 470 | pass |

Guard sweep: opposite-verdict check dropped (M1), suffix dropped (M2), second verdict (M3), ranges swapped (M4), one-metric return dropped (M5), second metric first (M6), overlap by medians (M7), missing range as 0 (M8), medians for ranges (M9); each fails.
