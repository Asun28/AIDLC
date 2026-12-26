---
id: T0-RED-TESTS-KEPT
title: "R3 is told which tests of the RED commit lost lines, and a success without one of these tests is refused (issue 1554, the owner's option)"
status: todo
branch: T0-RED-TESTS-KEPT
worktree: D:\wt\AIDLC\T0-RED-TESTS-KEPT
allow_paths:
  - src/probes/git.ts
  - src/loop/card-review-common.ts
  - src/loop/card-formal-review.ts
  - src/loop/card-attempt.ts
  - src/review/pre-review.ts
  - tests/scenarios/red-tests.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-RED-TESTS-KEPT.md
  - specs/tasks/T0-RED-TESTS-KEPT.md
dod_command: npm run typecheck && node --test tests/scenarios/red-tests.test.ts tests/scenarios/candidate-pins.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/mutants-review.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/dod-record.test.ts tests/surface/pre-review.test.ts tests/surface/card-runner-family.test.ts tests/infra/git.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For a card with `tdd: true`, the loop shall compare the candidate with the commit that the RED receipt starts with. It shall take the files that the branch changed up to that commit since its merge base with the base branch, and of these the ones that `hooks.testPathPatterns` matches, or the default patterns without that key.
  - R2. WHEN one of these files lost lines or is binary and changed, the R3 prompt shall name it with the removed and added lines and the `git diff` command, as evidence that never blocks by itself. WHEN the receipt starts with no commit that the candidate contains, or git fails, the prompt shall say that nothing was compared. In every other case, and for R2 (the pre-review), the prompt shall stay as on 31b89bf8.
  - R3. IF the candidate lacks one of these files, a renamed one included, THEN `aidlc card attempt --outcome success` shall refuse before it records anything, name the file, and name the two ways on.
  - R4. `docs/OPERATIONS.md` and `changelog.d/T0-RED-TESTS-KEPT.md` shall state R1 to R3.
acceptance:
  - "1. tests/scenarios/red-tests.test.ts :: `T0-RED-TESTS-KEPT acceptance 1`, on a real repository whose `main` moves on after the branch: a cut, an extended and a renamed test are found, from a full and from a short commit; a file without a test name, a test that only `main` holds, a receipt that names the base, one that names a later commit, an unknown one or a text give none; another pattern list is used; a card without `tdd` and a run without a receipt give nothing. [R1] [R3] [dod arm 2]"
  - "2. Same file :: `acceptance 2`: the entries of the R3 prompt for a cut and for a binary test, with a quoted name; no section for a test that only gained lines; the line when nothing was compared; R2 unchanged. [R2] [dod arm 2]"
  - "3. Same file :: `acceptance 3`, through `CardRunner` on a real worktree: the success without the renamed test throws and the stored run is the same; with the test back it is recorded, and the prompt that the reviewer receives names the cut test. [R2] [R3] [dod arm 2]"
  - "4. The other tests of the DoD files pass unchanged. [R2] [dod arm 2]"
  - "5. Attempt evidence: each of the 19 mutants in `mut.mjs` of the draft folder alone fails acceptance 1, 2 or 3. [R1] [R2] [R3]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R4. [R4] [dod arm 2]"
depends_on: [T0-HOOK-GUARD-FILES]
budget: 150
tdd: true
sweep: "The RED receipt is stored by `recordAttempt` and read by `card-act.ts`, `card-assess.ts`, `card-ship.ts` and `card-pre-review.ts`, each only for whether it is there. No code reads its commit. `buildReviewPrompt` has two callers in the loop and one in the bench; the bench passes no `redTests` and its prompt stays."
forbid:
  - "a refusal or a block for a test that lost lines: the owner chose that the reviewer is told"
  - "a change of REVIEW.md or of an existing test"
non_goals:
  - "issue 1553: a shell command can change a test file during a fix task"
  - "a judgement whether a lost line made a test weaker: that is the reviewer's"
  - "the form of the RED receipt: a receipt without a commit is still stored as given"
  - "the scaffold adapter's own RED receipt file"
doc_sync: "docs/OPERATIONS.md, one paragraph before Attempt proof."
---

# T0-RED-TESTS-KEPT

## Deliverable
Issue 1554. A session can no longer prove RED, cut the test in the fix commit and ship without the reviewer being told.

## The owner's decision
2026-12-25T22:05Z, to the question whether the reviewer shall be told (recommended) or the card refused unless it gives a written reason: "2 yes", recorded as the recommended option. This changes the "Expected" of the issue.

The reason was a count over the stored runs of this repository, with the rule of R1:

| Last 400 runs | Runs |
|---|---|
| tests of the RED commit unchanged | 255 |
| lines only added | 28 |
| at least one test lost lines | 112 |
| a test is gone | 0 |
| no commit to compare | 5 |

A refusal for lost lines would have stopped 28 % of the cards. The refusal of R3 would have stopped none.

## Decisions
- The range starts at the merge base and not at the RED commit alone, since RED can take several commits. A receipt that names the base commit then gives no test.
- The comparison is evidence. When git fails, the review goes on and says that nothing was compared.
- Lines that come from a merge of the base can be among the lost lines. The section says so.

## RED
On the base `red-tests.test.ts` does not load, since `redTests` is not exported. Commit the tests with a stub of `redTests` that returns undefined, or state the load error as RED, so that the receipt names a commit of the branch.

## Contract change
None for a card whose tests stay or grow.

## Order
After T0-HOOK-GUARD-FILES. T0-CLI-JSON-ERRORS changes another paragraph of `docs/OPERATIONS.md`: one after the other.

## PR text
Closes #1554

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `red-tests.test.ts` :: acceptance 1 | passes; fails on the stub commit 0d712a71 |
| 2 | Same file :: acceptance 2 | passes; fails on 0d712a71, and on 03629fd8 for the options of the diff command (R3 decision 3) |
| 3 | Same file :: acceptance 3 | passes; fails on 0d712a71 |
| 4 | The other nine test files of `dod_command` | pass, no existing test changed |
| 5 | `mut.mjs` of the draft folder, 19 mutants and a control | the control passes, 19 of 19 are killed by acceptance 1, 2 or 3 |
| 6 | `changelog-fragments.test.ts`; the texts of R4 in the diff | passes; the texts name the compared files as R1 does since R3 decision 1 |

Guard sweep beyond the 19 mutants, each guard loosened alone:

| Guard | Loosened form | Result |
|---|---|---|
| commit form in `redTests` | `{4,40}`; no `\b`; no `i`; no `\s*` | each fails acceptance 1 |
| no receipt | `!receipt` removed | fails acceptance 1 |
| `changedSince`, `!own` | removed | fails acceptance 1 (a base that git lacks) |
| `changedSince`, `!gone` and `!stat` | removed | equivalent: both calls read two commits that `merge-base` has just resolved, so only a git failure between the calls tells them apart |
| `recordAttempt`, `base &&` | removed | fails `dirty-success.test.ts` and `dod-record.test.ts` (a worktree without a base ref) |
