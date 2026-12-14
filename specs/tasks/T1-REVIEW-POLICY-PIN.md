---
id: T1-REVIEW-POLICY-PIN
title: In a git repository an R2 round, an R3 decision and a ship-path binding apply and hash the REVIEW.md of the merge base of the base and the candidate, read with git (issue 383)
status: merged
branch: T1-REVIEW-POLICY-PIN
worktree: D:\wt\AIDLC\T1-REVIEW-POLICY-PIN
plan_ref: plans/review-panel.md#order-of-work
allow_paths:
  - src/probes/git.ts
  - src/loop/card-review-common.ts
  - src/loop/card-pre-review.ts
  - src/loop/card-formal-review.ts
  - src/loop/card-ship.ts
  - src/loop/card-host.ts
  - src/loop/card-runner.ts
  - tests/infra/git.test.ts
  - tests/scenarios/_harness.ts
  - tests/scenarios/r3-fallback.test.ts
  - tests/scenarios/card-runner-host.test.ts
  - tests/scenarios/t0-flow.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T1-REVIEW-POLICY-PIN.md
  - specs/tasks/T1-REVIEW-POLICY-PIN.md
dod_command: npm run typecheck && node --test tests/infra/git.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/second-pass.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-INPUTS|T1-REVIEW-FINDINGS-2 R3 decision 1: the review checkout|T1-REVIEW-FINDINGS-3 acceptance 12" tests/scenarios/t0-flow.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `GitProbe.fileAtMergeBase(cwd, base, head, file)` (new) shall return the text of `file` at the root of `git merge-base <base> <head>`, undefined when that commit holds no blob there, and a `GitProbeError` when git cannot answer.
  - R2. In a git repository, the REVIEW.md text that an R2 round, an R3 decision and a ship-path binding apply shall be the R1 text for the run's base ref and the candidate sha, else the built-in policy text.
  - R3. The `policyHash` that an R2 round, an R3 decision and a ship-path binding record shall be the sha256 of the text R2 selects.
  - R4. When the R1 read fails in a git repository, an R2, R3 or ship dispatch shall refuse before its reviewer runs and before it records an R2 round or hand-off, an R3 invocation, a ship request or an operation record, and shall not read the main checkout's REVIEW.md instead. A journal event that an earlier command owes, which T0-JOURNAL-FAULT-EVENTS appends first, is not a record of this dispatch. The run's evidence upkeep before that step, such as a restored DoD receipt, a cleared blocked receipt or a lease renewal, is not such a record.
  - R5. Outside a git repository, the review policy shall stay the main checkout's REVIEW.md, else the built-in policy text.
  - R6. The paragraph `Review inputs (card T1-REVIEW-INPUTS)` of docs/OPERATIONS.md shall state (a) the R2 source, the file of `git merge-base <base> <candidate>` read with git; (b) that an edit in the main checkout, the candidate's own REVIEW.md and a base commit after that merge base change no run; (c) that a base sync merging such a commit changes the next review; (d) R4; (e) R5.
  - R7. The `src/loop/card-review-common.ts` entry of the docs/ARCHITECTURE.md module map shall name the R2 and R5 sources in one sentence, and changelog.d/T1-REVIEW-POLICY-PIN.md shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/git.test.ts`, new "T1-REVIEW-POLICY-PIN acceptance 1: fileAtMergeBase". Temporary repository; main commits REVIEW.md `base`, branch `card` commits `candidate`, main then commits `later`. Branch `synced` is `card` after a merge of main (`-X ours`, so its own REVIEW.md stays `candidate`), and the working tree holds `uncommitted`. The read returns `base\n` for `card` and `later\n` for `synced`: a base sync refreshes the policy. A missing file gives undefined; an unknown ref throws `GitProbeError`. Fails on main: no method. [R1] [R2] [dod arm 2]
  - 2. `tests/scenarios/r3-fallback.test.ts`, new "T1-REVIEW-POLICY-PIN acceptance 2". A git-mode R2 round, then R3; scripted git answers `git merge-base main sha-1`, `git ls-tree` and `git cat-file blob`; the main checkout holds an uncommitted REVIEW.md. Both prompts hold the merge base text, not the checkout text. The round's and the invocation's `policyHash` and `shipBindings(run).policyHash` equal `policyHash` of the merge base text. Fails on main by assertion. [R2] [R3] [dod arm 2]
  - 3. Same file, "acceptance 3-4", first part. `git ls-tree` prints nothing: the R2 prompt holds the built-in text, not the checkout text. Fails on main by assertion. [R2] [dod arm 2]
  - 4. Same test, second part. While `git merge-base` exits 128, each dispatch rejects naming that command: R2 with no reviewer call and no round; R3 with no reviewer call and no invocation; `card next` at SHIP with no ship request and no operation record. Each later dispatch runs after the read succeeds once more. Fails on main by assertion. [R4] [dod arm 2]
  - 5. `tests/scenarios/card-runner-host.test.ts` "acceptance 4: the receiver of each injected call" (real git) expects `other git merge-base main <sha>` and `other git ls-tree --full-tree <sha> -- REVIEW.md` before the candidate diff of its R2, both R3 and ship flows. No other expected line changes. Fails on main by assertion. [R2] [dod arm 2]
  - 6. Existing tests. `POLICY_READ` (new, `tests/scenarios/_harness.ts`) answers the two reads with a merge base that holds no REVIEW.md. The three scripted git-mode tests that reach the read spread it: r3-fallback.test.ts:564, t0-flow.test.ts:1672 and :2293. No other existing line and no assertion changes. The T1-REVIEW-INPUTS tests of t0-flow.test.ts (no git, REVIEW.md in the main checkout) and second-pass.test.ts (real git) pass unchanged. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R2] [R5] [dod arm 2] [dod arm 3]
  - 7. Mutant sweep in the attempt evidence. Each hygiene mutant is applied alone, the DoD test files run, the named test fails, and the file is restored before the full DoD. [R1] [R2] [R4]
  - 8. docs/OPERATIONS.md, docs/ARCHITECTURE.md and the changelog fragment meet R6 and R7 (reviewer-verified against the diff). [R6] [R7]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 185
size_exception: "approved under the owner's standing rule given in session 462b5ede on 2026-12-14 (growth past the budget but under 200 lines from an R3 repair is pre-approved, recorded as a size_exception and a card amend); raised from 149 to 170 after R3 decision 1 on T1-REVIEW-POLICY-PIN: ship() in src/loop/card-ship.ts reads the policy before its gates, so a failed merge-base read records no hand-off and no PRE_REVIEW_DECIDED event (R4); about 15 to 20 lines in card-ship.ts, the ship-flow read lines of card-runner-host.test.ts and a regression test in r3-fallback.test.ts; then raised from 170 to 185 after R3 decision 2: `shipBindings` takes the policy text that ship() read first instead of reading it again (finding 1 at card-ship.ts:253), which changes `CardHost.shipBindings` in card-host.ts and card-runner.ts, about 6 to 10 lines"
tdd: true
sweep: "Main 70cbf7c2. `reviewPolicy` (`src/loop/card-review-common.ts:228-233`) reads `<mainRoot>/REVIEW.md`; its callers are `card-pre-review.ts:199`, `card-formal-review.ts:189` and `shipBindings` (`card-ship.ts:251`). Nothing writes `run.base.oid`: `controller.ts:943` writes `base: { ref }` only, so `reviewInputs` (`card-review-common.ts:277`) takes `config.base`, and a read of `<base>:REVIEW.md` would follow the moving base. With the sketch the full suite failed in 4 git-mode tests, all fixed by acceptance 5 and 6. The real-git files (second-pass, candidate-pins, advisory-withdraw, delta-no-merge, finding-identity, review-rule-ship) make `main` with `git init -b main` and pass. `src/review/bench.ts:211` reads its own root (non-goal)."
forbid:
  - "weakening, skipping or deleting a test; a change to an existing assertion other than the expected call lists of acceptance 5"
  - "a new field on `CardRun` or a write of `run.base.oid`"
non_goals:
  - "the reviewer bench (`src/review/bench.ts`), which keeps reading the REVIEW.md of the checkout it runs in"
  - "a pin that outlives a base sync: a base sync that merges a REVIEW.md change applies it to the next review"
  - "a REVIEW.md that is no blob at the root of the merge base (a directory or a submodule entry): read as absent, so the built-in text applies; a symbolic link gives its target path as text"
  - "CLAUDE.md, AGENTS.md and docs/LESSONS.md, which keep their current sources"
hygiene: "Issue 383 harness answer: the read stays behind `deps.repo.isGit`, so the non-git review tests (27 files per issue 383) keep reading the main checkout and need nothing; git-mode tests on real git need nothing; the 3 scripted git-mode tests spread `POLICY_READ`; one call-list test gains the 2 reads. 5 existing tests change, in 4 files. Sketch: main 70cbf7c2 plus 102 added and 17 deleted lines in 13 files outside the card file; budget 149 = 125% of 119, rounded up. RED on main with the sketch tests: acceptance 2, 3-4 and 5 fail by assertion, acceptance 1 by `probe.fileAtMergeBase is not a function`. Mutants, each alone, all 12 killed on the sketch (the tests that fail; 3-4 is one test): M1 ls-tree of `head` (1, 2, 3-4, 5); M2 ls-tree of `base` (1, 2, 3-4, 5); M3 a missing file read as '' (1, 3-4); M4 `reviewPolicy` falls back to the checkout file on a failed read (3-4); M5 `isGit` ignored, main's read (2, 3-4, 5); M6 `shipBindings` reads the checkout (2, 3-4, 5); M7 R2 reads the checkout (2, 3-4, 5); M8 R3 reads the checkout (2, 3-4, 5); M9 the first merge base kept, no refresh after a base sync (1, and later tests of the same process); M10, M11 and M12 R2, R3 and `shipBindings` each fall back to the checkout file on a failed read (3-4, at that step). Lesson T0-CLEANUP-LONG-PATHS: R6 lists each statement. Overlaps: `src/probes/git.ts` with T0-CLEANUP-LEFTOVER-FINDINGS; docs/OPERATIONS.md with T0-FINDING-EVENTS-OWED (running), T0-CLEANUP-LEFTOVER-CHECK and -REMOVE; docs/ARCHITECTURE.md with T1-RUNNER-SPLIT-FINDINGS (running), T0-CLEANUP-LEFTOVER-CHECK and -REMOVE; the base sync is a merge. Amendment of 2026-12-14 (revision 2), decided by a Codex round under the owner's delegation in session 462b5ede ("any decission disscuss with codex and go"): after R3 decision 2, R4 states that an owed journal event of an earlier command (T0-JOURNAL-FAULT-EVENTS) is not a record of this dispatch, and allow_paths adds src/loop/card-host.ts and src/loop/card-runner.ts so that the binding reuses the first policy read. Amendment of 2026-12-14 (revision 3), the owner's choice in session 462b5ede ("Amend R4 to acceptance 4 (Recommended)"): after R3 decision 3, R4 names the records that acceptance 4 tests, and the run's evidence upkeep before the dispatch step is not such a record."
doc_sync: docs/OPERATIONS.md (paragraph Review inputs), docs/ARCHITECTURE.md (module map, card-review-common.ts), changelog.d/T1-REVIEW-POLICY-PIN.md
---

# T1-REVIEW-POLICY-PIN

Issue: 383

## Deliverable
The rubric a card is reviewed against is the REVIEW.md committed on the base commit its candidate is built on. An edit in the main checkout, the candidate's own edit and a later REVIEW.md merge on the base do not change it.

## Context
`reviewPolicy` reads the main checkout's working-tree REVIEW.md at every R2 round, R3 decision and ship dispatch. A REVIEW.md merge, or an uncommitted edit, in the main checkout therefore changes the policy and the recorded hash of runs already in review. The first draft read `<run.base.oid>:REVIEW.md`, but no code records that oid. The merge base of the base ref and the candidate is the commit the reviewed diff starts from; it moves only when the card branch merges the base.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/git.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/second-pass.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-INPUTS|T1-REVIEW-FINDINGS-2 R3 decision 1: the review checkout|T1-REVIEW-FINDINGS-3 acceptance 12" tests/scenarios/t0-flow.test.ts
```
- Expected exit code: 0
- Assertion: acceptance 1 to 6 pass, and every other test the command runs passes with no line changed.

## Size estimate
Sketch: 119 changed lines (102 added, 17 deleted). src: `src/probes/git.ts` 10, `card-review-common.ts` 9, three call sites 6. Tests: `git.test.ts` 26, `r3-fallback.test.ts` 47, `card-runner-host.test.ts` 9, `t0-flow.test.ts` 4, `_harness.ts` 3. Docs and changelog: 5. Budget 149.

## Merge timing with MyInspection
Before this card merges, a REVIEW.md merge into the main checkout of a repository changes the policy of every run in review there at its next R2 round, R3 decision or ship dispatch. After it merges and the repository runs this aidlc, such a merge applies only to runs whose candidate is built on it: new runs, and runs that merge the base. Land this card, and update the aidlc that MyInspection runs, before T0-AIDLC-SYNC-REVIEW-POLICY merges REVIEW.md there.
