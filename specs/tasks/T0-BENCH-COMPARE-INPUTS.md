---
id: T0-BENCH-COMPARE-INPUTS
title: "`aidlc review bench compare` gives `inconclusive` when a saved report selected no case, and appends to the reason the count and first three ids of the cases whose file hashes differ, keeping the verdict (issue 1134)"
status: todo
branch: T0-BENCH-COMPARE-INPUTS
worktree: D:\wt\AIDLC\T0-BENCH-COMPARE-INPUTS
allow_paths:
  - src/review/bench.ts
  - tests/surface/review-bench.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-BENCH-COMPARE-INPUTS.md
  - specs/tasks/T0-BENCH-COMPARE-INPUTS.md
dod_command: npm run typecheck && node --test tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a saved report has an empty `cases` list, THEN `compareBenchReports` shall return the verdict `inconclusive` with the reason `before selected no case`, `after selected no case`, or both joined by `; `, and no other cause.
  - R2. WHEN both saved reports have at least one case, `compareBenchReports` shall return the verdict that `compareTrials` gives, so recall decides a bug-only pair and the false-block rate decides a clean-only pair.
  - R3. WHEN both reports give usable hashes and a case id that both list has two different hashes, `compareBenchReports` shall append `; the case file hashes differ for <n> case:` to the reason, with `cases:` for n above 1, and keep the verdict.
  - R4. The suffix of R3 shall then list the first three of those ids in code-unit order, each as a JSON string, joined by `, `, and end with ` and <n - 3> more` when n is above 3.
  - R5. A report shall give usable hashes only when its `inputs.cases` is an array of objects, each with a string `id` and a `sha256` of 64 lower-case hexadecimal characters, and no id appears twice. Hashes shall be matched by id, not by position.
  - R6. IF either report gives no usable hashes, or no case id that both list has two different hashes, THEN the reason shall be the one `compareTrials` gives.
  - R7. The refusals of rules (a) to (j), the exit codes, the `{verdict, reason}` output, `compareTrials` and its use by `aidlc evals run --variant` shall stay as on main. `inputs` shall stay no rule of a saved report.
  - R8. The compare paragraph of docs/OPERATIONS.md, Reviewer bench, shall state R1 and R3 to R6. `OPERATIONS_SECTION` of tests/surface/review-bench.test.ts shall hold the same paragraph.
  - R9. `changelog.d/T0-BENCH-COMPARE-INPUTS.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/review-bench.test.ts`, new test `T0-BENCH-COMPARE-INPUTS acceptance 1`. A helper of the test writes saved reports of three equal trials in a temporary directory, and the test calls `compareBenchReports`. Two empty reports give `inconclusive` with `before selected no case; after selected no case`. An empty before and a populated after give `before selected no case`, and the reverse gives `after selected no case`. A bug-only pair with recall 0.50 then 1.00 gives `better` with the recall reason of main. A clean-only pair with false-block rate 1.00 then 0.00 gives `better` with the false-block reason of main. RED on 0a248a92, exit 1: deepStrictEqual gets `no-measurable-difference` with `the recall ranges and the false-block rate ranges each overlap or are not scored on both sides` for the two empty reports. [R1] [R2] [dod arm 2]
  - 2. Same file, new test `T0-BENCH-COMPARE-INPUTS acceptance 2`. Before: a hit and b a miss, hashes `1`x64 and `2`x64. After: both hits, b with `3`x64. The result is `better` with the recall reason and `; the case file hashes differ for 1 case: "b"`. The same hashes in reverse order give the recall reason alone. A report without `inputs`, as before or as after, gives the reason of main (`better` one way, `worse` the other). After hashes that are unusable give the reason of main: `abc`, 64 upper-case `A`, and b listed twice. Five ids e, d, c, `b"q` and a, all hits, every hash changed, give `no-measurable-difference` with the reason of main and `; the case file hashes differ for 5 cases: "a", "b\"q", "c" and 2 more`. RED on 0a248a92, exit 1: the first assertion gets the recall reason without the suffix. [R3] [R4] [R5] [R6] [dod arm 2]
  - 3. `T1-REVIEW-BENCH acceptance 9` passes with the new sentences in docs/OPERATIONS.md and in `OPERATIONS_SECTION`. It compares the whole section with that list, and its removal loop removes each new sentence in turn. [R8] [dod arm 2]
  - 4. Existing tests pass. `T1-BENCH-TRIALS-2 acceptance 4` keeps its exact `better` result. Acceptance 8 keeps `two reports that hold inputs get the verdict they get without them`, the refusals of rules (a) to (j) and the reordered reports. The only existing test line that changes is the compare paragraph of `OPERATIONS_SECTION` (tests/surface/review-bench.test.ts:451); one import line is added. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R2] [R6] [R7] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named item fails. N1 empty only when both sides are empty: item 1. N2 empty read from null recall or false-block rate: items 1 and 2. N3 hashes matched by position: item 2. N4 no hexadecimal rule: item 2. N5 an id listed twice kept: item 2. N6 an id the other side lacks counted as changed: item 2. N7 no sort: item 2. N8 ids not JSON-escaped: item 2. N9 no ` and <n - 3> more`: item 2. N10 the verdict made `inconclusive`: item 2. N11 always `cases`: item 2. N12 every id listed: item 2. [R1] [R3] [R4] [R5] [R6]
  - 6. The changelog fragment meets R9, and `tests/surface/changelog-fragments.test.ts` passes. [R9] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 113
tdd: true
diagnosis:
  root_cause: "`compareBenchReports` (src/review/bench.ts:838) passes only the summary and the case ids of `savedReport` (:802, return at :834) to `compareTrials`. Two reports with no case have equal empty id lists, three trials and null ranges, so `compareTrials` finds no cause (src/core/trial-compare.ts:47-56) and returns `no-measurable-difference` (:66). `SavedReport` (src/review/bench.ts:795) has no `inputs`, so the case file hashes the runner records (:237) never reach the comparison. The empty-selection `note` (:263) is not read either."
  same_class: "`compareTrials` also serves `aidlc evals run --variant` (src/evals/runner.ts:563), whose policy the issue keeps, so the fix stays at the saved-report boundary in bench.ts. `inputs.reviews` (command, effort, lesson and prompt hashes) differ between the two runs by design, since the compared change edits prompts; T0-BENCH-INPUTS (specs/tasks/T0-BENCH-INPUTS.md:41) deferred input comparison, and this card compares case file hashes only. `bench/outcome/panel.ts` and `bench/outcome/arms.ts` read saved reports with their own schemas and do not call `compareTrials`."
sweep: "Base: origin/main 0a248a92. The prototype ran on 0a248a92. Lines read with `git grep -n` on the base. The issue reviewed 34684061; its line numbers for bench.ts still hold. Prototype: the DoD passed, exit 0 (check:tree 470 of 470; DoD tests 47 of 47, skipped 0), and N1 to N12 each failed their named item. `aidlc cards impact` lists 11 other test files for bench.ts: tests/core/review-reasons, and under tests/surface/ outcome-clean, outcome-replay, review-bench-export, review-bench-formal-command, review-bench-order-pre, review-bench-rounds, export-importers, outcome-panel, path-match-core and temp-checkout-once. The prototype ran them: 89 pass, skipped 0; run them again before R3. Overlap: docs/OPERATIONS.md is also in the allow_paths of T0-PACKAGE-CONFIG-STOP, which edits the Standalone release section, and of T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON, which wait on T1-PANEL-ARMS-REPORT. This card needs docs/OPERATIONS.md in its own diff, since T1-REVIEW-BENCH acceptance 9 pins the Reviewer bench section word for word. `aidlc orch --brief` already reports this card as not resourcesDisjoint with T0-PACKAGE-CONFIG-STOP, so the two run one after the other; no depends_on is set. T0-COHORT-GOAL-ERRORS (issue 1131), drafted with this card, holds no path of it. The open cards T0-RELEASE-TERMINAL-REPLAY, T0-SHIP-MERGE-QUEUE, T0-INSTALL-SMOKE-INIT and the drafts T0-ORCH-LANE-CAP and T0-ORCH-AGREE-METRICS hold no path of this card."
forbid:
  - network
  - "a paid model call: the tests write saved reports and run no reviewer"
  - "a change under src/ other than src/review/bench.ts"
  - "a change to an existing line of a test file other than the compare paragraph of `OPERATIONS_SECTION`"
non_goals:
  - "a new review run, a semantic diff of case files, or a comparison of providers, prompts, lessons or `inputs.reviews`"
  - "`compareTrials` and the eval variant policy of `aidlc evals run --variant`"
  - "a refusal of a report whose `inputs` is malformed: it is compared without the hash check (R5, R6)"
  - "a changed verdict for changed hashes: an edit of a case's text or of `confirmed` also changes its hash"
  - "issue 1122"
hygiene: "Issue 1134, fix cap 135 changed lines (48 implementation, 72 tests, 15 docs and changelog). Design choices made here: (1) the empty check reads the saved `cases`, not the `note` key, which `SavedReport` does not read; (2) an empty side opposite a populated side gets only the empty cause, where main gives `the case ids differ: only after ...`, and the verdict stays `inconclusive`; (3) the suffix wording of R3 and R4; (4) an `inputs.cases` that breaks R5 is not a refusal and skips the check. Prototype on 0a248a92: 90 changed lines outside the card file (src/review/bench.ts 23, tests/surface/review-bench.test.ts 64, docs/OPERATIONS.md 2, the fragment 1). Budget 113 is 125% of 90, rounded up. RED, Windows, Node 22.23.1: `node --test --test-name-pattern T0-BENCH-COMPARE-INPUTS tests/surface/review-bench.test.ts` exits 1, tests 2, fail 2, as items 1 and 2 state. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with `git grep -n` on the base); T1-RUNNER-SPLIT-ATTEMPT (run every test file `aidlc cards impact` lists for bench.ts before R3); T0-EVALS-EXIT-LOAD (mutants run alone, in a copy with a node_modules junction). Older: T1-OPUS55-MODELS (a doc item needs a test that reads the exact sentence: item 3); T1-OPUS55-R3-3 (a sweep over every branch: item 5); T1-BENCH-TRIALS-2 (the refusal rules stay listed: R7)."
doc_sync: "docs/OPERATIONS.md, Reviewer bench, the compare paragraph is in this card's diff (R8), since T1-REVIEW-BENCH acceptance 9 pins it. At CLOSE on main: docs/ARCHITECTURE.md, the `src/core/trial-compare.ts` paragraph (line 36), gains one sentence: `src/review/bench.ts` makes a saved report with no case `inconclusive` before `compareTrials` runs and appends changed case file hashes to the reason. evals/review/README.md needs no change. changelog.d/T0-BENCH-COMPARE-INPUTS.md."
---

# T0-BENCH-COMPARE-INPUTS

Issue: 1134

## Deliverable
`aidlc review bench compare` cannot read two empty reports as equivalent. A saved report that selected no case makes the verdict `inconclusive`, and the reason names that side. When both reports carry usable case file hashes, the reason also names the cases whose bytes changed. The verdict stays as the scores give it. Example reason:

```text
recall 1.00 to 1.00 after, 0.50 to 0.50 before: the ranges do not overlap; the case file hashes differ for 1 case: "b"
```

The compare paragraph of docs/OPERATIONS.md, Reviewer bench, gains these sentences, and `OPERATIONS_SECTION` holds the same text:

- Before the sentence that begins "The verdict is `inconclusive` when the two reports score different case ids": "A report that selected no case makes the verdict `inconclusive`, and the reason then names each such report and no other cause."
- After "and else the verdict is `no-measurable-difference`.": four sentences on the hash check (R3 to R6), with the example `; the case file hashes differ for 4 cases: "a", "b", "c" and 1 more`.

## Context
The runner records a SHA-256 per selected case file (`inputs.cases`) and a `note` for an empty selection. The comparison reads neither. Two empty reports of three trials each have no cause for `inconclusive` and null ranges, so they compare as `no-measurable-difference`. A report whose case file b changed still compares as `better` with no sign of the change. The fix stays in `compareBenchReports`: `compareTrials` also serves the eval variant run, whose policy the issue keeps. A changed hash is disclosed, not judged, since an edit of the text or of `confirmed` also changes it.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on 0a248a92 each fails as it states. Item 3 holds the pinned docs. Item 4 holds every existing test of the DoD files.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-BENCH-COMPARE-INPUTS acceptance 1` | RED on df9fc6e9 (test only on 301988ad): exit 1, no-measurable-difference for two empty reports; passes on the candidate |
| 2 | `T0-BENCH-COMPARE-INPUTS acceptance 2` | RED on df9fc6e9: recall reason without the suffix; passes on the candidate. It also asserts an id only one side hashes (R6) and the bound of three ids at 3 and 4 changed ids (R4) |
| 3 | `T1-REVIEW-BENCH acceptance 9` | passes with the two new parts of the compare paragraph in docs/OPERATIONS.md and `OPERATIONS_SECTION` |
| 4 | the other tests of the DoD files | pass; existing test lines changed: the compare paragraph of `OPERATIONS_SECTION` only, plus one import line |
| 5 | mutants N1 to N12, each alone in a copy with a node_modules junction, `--test-name-pattern T0-BENCH-COMPARE-INPUTS` | N1 fails item 1; N2 fails items 1 and 2; N3 to N12 each fail item 2 |
| 6 | `tests/surface/changelog-fragments.test.ts` | passes |
| 7 | `npm run typecheck` (check:tree included) | exit 0 |

Guard sweep, each guard of the change loosened alone: suffix bound `> 3` to `> 2` and to `> 4` fails item 2; `slice(0, 3)` to `slice(0, 4)` fails item 2; plural `> 1` to `> 0` fails item 2; the `!changed.length` early return removed fails items 1 and 2; the empty check removed fails item 1; regex, id-twice, `has`, sort and JSON quoting are N4, N5, N6, N7 and N8.

`aidlc cards impact` files for bench.ts (11 files: tests/core/review-reasons and the ten under tests/surface/ the sweep names): 89 pass, 0 fail, 0 skipped.
