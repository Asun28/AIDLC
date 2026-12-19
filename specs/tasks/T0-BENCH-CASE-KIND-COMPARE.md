---
id: T0-BENCH-CASE-KIND-COMPARE
title: "`aidlc review bench compare` gives `inconclusive` and names the ids when a case id changes between bug and clean (issue 1190)"
status: todo
branch: T0-BENCH-CASE-KIND-COMPARE
worktree: D:\wt\AIDLC\T0-BENCH-CASE-KIND-COMPARE
allow_paths:
  - src/review/bench.ts
  - tests/surface/review-bench.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-BENCH-CASE-KIND-COMPARE.md
  - specs/tasks/T0-BENCH-CASE-KIND-COMPARE.md
dod_command: npm run typecheck && node --test tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
acceptance:
  - 1. `tests/surface/review-bench.test.ts`, test `T0-BENCH-CASE-KIND-COMPARE acceptance 1`, without hashes. A case id that is bug in one report and clean in the other makes the verdict `inconclusive`. Before: a hit, b miss, c pass. After: a hit, b false block, c pass. Both directions give `the case kinds differ for 1 case: "b"`. RED on 85278e07: `better` and `worse`. [dod arm 2]
  - 2. Same test, with hashes. The case file hash suffix follows the kind cause. A swap of b and c that keeps the counts gives `the case kinds differ for 2 cases: "b", "c"; the case file hashes differ for 2 cases: "b", "c"`. [dod arm 2]
  - 3. Same test. Case order alone changes no result. Before with reversed case lists gives `no-measurable-difference` and the reason of main against before, and the item 1 result against after. [dod arm 2]
  - 4. Same test. Only an `inconclusive` reason of `compareTrials` precedes the kind cause. An extra bug x before gives `the case ids differ: only before "x"; the case kinds differ for 1 case: "b"`. Five ids e, d, c, `b"q`, a, bug against clean, give `inconclusive` and `the case kinds differ for 5 cases: "a", "b\"q", "c" and 2 more`. [dod arm 2]
  - 5. Without a kind change, results, refusals, the CLI and `compareTrials` stay as on 85278e07. Every existing test of the DoD files passes, and only the compare paragraph of `OPERATIONS_SECTION` changes among existing test lines. [dod arm 2]
  - 6. Mutant sweep in the attempt evidence, each mutant alone. Item 4 fails for no `has` check, no sort, other causes dropped, a bound of 5, and the verdict kept at `no-measurable-difference`. Item 1 fails for a decisive reason kept, one changed kind ignored, and the verdict kept. Item 2 fails for no hash suffix and kinds compared by position.
  - 7. Reviewer-verified against the diff. The compare paragraph of docs/OPERATIONS.md and `OPERATIONS_SECTION` state (a) a case id that is bug in one report and clean in the other gives `inconclusive`; (b) that cause comes last among causes; (c) its sorted, quoted, three-id form; (d) this card. T1-REVIEW-BENCH acceptance 9 pins the section whole. The changelog fragment is one line that states the deliverable. [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 50
tdd: true
diagnosis:
  root_cause: "`savedReport` validates kinds inside one report (src/review/bench.ts:827 on 85278e07) and returns none (:837). `compareTrials` (:849) compares ids only."
  same_class: "`git grep -n compareTrials(`: the eval variant run (src/evals/runner.ts:563) has no kinds and stays as it is."
forbid:
  - network
  - "a paid model call"
non_goals:
  - "`compareTrials` and the eval variant comparison"
  - "a kind check of an id one report lacks: the case-id cause covers it"
hygiene: "Prototype on 85278e07: 40 lines (bench.ts 13, test 24, OPERATIONS.md 2, fragment 1). DoD: check:tree 470 of 470, DoD tests 48 of 48. Item 6: 10 of 10 mutants failed. The 11 other test files `aidlc cards impact` lists for bench.ts and six doc tests: 157 of 157; run them again before R3. Lessons: T0-CARD-SIZE-PATHS, T1-OPUS55-R3-3, T1-OPUS55-MODELS."
doc_sync: "docs/OPERATIONS.md :833 gains two sentences. docs/ARCHITECTURE.md:36 stays true and stays as it is."
---

# T0-BENCH-CASE-KIND-COMPARE

Issue: 1190

## Deliverable
`aidlc review bench compare` gives `inconclusive` when a case id changes between bug and clean, and names those ids.

## Shared hunks
The card of issue 1191 runs after this one. It shares two single lines: OPERATIONS.md :833 and `OPERATIONS_SECTION` at review-bench.test.ts :452. This card also adds one test after :1376 and leaves `writeSaved` as it is. In bench.ts it changes `savedReport` (:802, :837) and `compareBenchReports` (:841-853).

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`; this card counts its whole PR. The prototype has 40 lines outside the card file. The card is registered on main first, so the PR changes the card file by run records only. Run records and any R3 repair share the other 59 lines; recent card PRs wrote 43 to 73. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 and 8 pass, and so does the pin of item 7.

## PR summary
### What
`aidlc review bench compare` gives `inconclusive` when a case id is a bug case in one report and a clean case in the other.
### Why / Intent
Issue 1190: `compareTrials` compares ids only. A kind change gave a decisive `better` or `worse` from scores of other work.
### How / Behaviour
`savedReport` returns the kind of each case. `compareBenchReports` names the changed ids last among the causes. The hash suffix follows it.
### System impact
Only the verdict and reason of the compare command change, and only when a kind changes. `compareTrials` stays as it is.
### Security
Not applicable: no input, secret or permission changes.
### Tests and review
`tests/surface/review-bench.test.ts` adds `T0-BENCH-CASE-KIND-COMPARE acceptance 1`. Ten mutants each fail it. R3 reviews the candidate.
### Risk
Low. The bench stays outside the loop and gates no card.
### Ownership
The reviewer bench code in `src/review/bench.ts`.
### Docs
`docs/OPERATIONS.md`, the compare paragraph, states the kind cause. A changelog fragment states the change.

## Attempt evidence
RED on fea2a870: acceptance 1 gives `better` and `worse` in place of `inconclusive` (`_local/lanes/T0-BENCH-CASE-KIND-COMPARE/red.txt`).

| Item | Proof | Result |
|---|---|---|
| 1 | review-bench.test.ts, `T0-BENCH-CASE-KIND-COMPARE acceptance 1`, `bug to clean and back` | pass |
| 2 | same test, `a swap that keeps the counts, with hashes` | pass |
| 3 | same test, `case order alone` | pass |
| 4 | same test, `other causes stay` and `the bound of three ids` | pass |
| 5 | DoD: review-bench.test.ts and changelog-fragments.test.ts 48 of 48; only the compare line of `OPERATIONS_SECTION` changed | pass |
| 6 | M1-M10 each fail the assertion item 6 names (`mutants.txt`) | pass |
| 7 | OPERATIONS.md compare paragraph, `OPERATIONS_SECTION` pin, changelog fragment | for R3 |
| 8 | `npm run typecheck` exit 0, `check:tree` 470 of 470 | pass |

Guard sweep: no `has` check (M1), no sort (M2), other causes dropped (M3), decisive reason kept (M4), hash suffix dropped (M5), bound 5 (M6), kinds by position (M7), `> 1` (M8), verdict kept (M9, M10); each fails the test. Doc and bench impact tests: 154 of 154.
