---
id: T0-BASE-SYNC-CLEAN-MERGE
title: "A clean merge of a base commit into the candidate R3 last passed gets the base-sync decision past the R3 allowance, not a stop (issue 979)"
status: merged
branch: T0-BASE-SYNC-CLEAN-MERGE
worktree: D:\wt\AIDLC\T0-BASE-SYNC-CLEAN-MERGE
allow_paths:
  - src/probes/git.ts
  - src/loop/card-attempt.ts
  - src/core/types.ts
  - src/config.ts
  - tests/scenarios/base-sync-clean-merge.test.ts
  - tests/infra/git.test.ts
  - tests/surface/base-sync-jsdoc.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-BASE-SYNC-CLEAN-MERGE.md
  - specs/tasks/T0-BASE-SYNC-CLEAN-MERGE.md
dod_command: npm run typecheck && node --test tests/scenarios/base-sync-clean-merge.test.ts tests/infra/git.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a success's worktree probe reads a clean merge (R2) of a base commit (R3) into the run's candidate, its latest R3 decision is a pass, and the run with the new candidate has used its R3 allowance, `recordAttempt` shall mark the new candidate `baseSync`.
  - R2. `GitProbe.cleanMergeParent(cwd, sha, first)` shall return the second parent of `sha` only when `first` is its first parent and its tree is the tree a successful `git merge-tree --write-tree` builds for the two; otherwise undefined.
  - R3. `recordAttempt` shall take the second parent as a base commit only when `GitProbe.contains` answers true for the ref that `GitProbe.resolveBase(<worktree>, base)` returns.
  - R4. WHEN the run's candidate has no R3 decision, its latest R3 decision is a block, or the run with the new candidate has R3 decisions left (`formalAllowance`), `recordAttempt` shall add no mark of R1.
  - R5. A paragraph of `docs/OPERATIONS.md` after the Base-sync decision paragraph shall state (a) the mark of R1, (b) its four facts, (c) the base ref order, (d) that a failed or timed-out read of `cleanMergeParent` or `contains` gives no mark, while `resolveBase` reads the exit code alone and falls back, (e) the base-sync decision it gets, with no delta and the base-sync prompt, (f) the histories it leaves out, (g) that the two earlier rules still mark, and (h) that it adds no card-run or journal write.
  - R6. The JSDoc of `CandidateInfo.baseSync` shall name the mark of R1 and this card, and the JSDoc of `FormalReviewBaseSync` shall name a clean base merge beside a resolved conflict.
  - R7. The `src/probes/` paragraph of `docs/ARCHITECTURE.md` shall name `cleanMergeParent`, its `git merge-tree --write-tree` test, its failed or timed-out read and its reader.
  - R8. `changelog.d/T0-BASE-SYNC-CLEAN-MERGE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New file `tests/scenarios/base-sync-clean-merge.test.ts`, acceptance 1, on the github ship path. Decision 1 blocks A, decision 2 passes B, the ship of B fails, and the success records M, the clean merge of base commit C into B. M is a base-sync candidate, `card next` names the base-sync reviewer, and its pass ships M. A second row has `secondPass` on and B's second pass pending, with the same outcome. RED on main 9f663fc3: the stop of issue 979. [R1] [R3] [dod arm 2]
  - 2. Same file, acceptance 2, seven rows and one test; M carries no mark in each. The gate stops with `exceeds the two-decision allowance (2 used)` when the merged tree differs from M's, `git merge-tree` exits 1, the base does not hold C, or `merge-base` exits 128. It also stops when an advisory block on B follows its pass, or B has no R3 decision. It gives primary decision 3 when decision 2 blocks B. In a continuation that admits four decisions, primary decision 3 blocks M, and the repair directive leaves 1 decision. [R1] [R2] [R3] [R4] [dod arm 2]
  - 3. `tests/infra/git.test.ts`, new test on a real temporary repository. `cleanMergeParent` returns the base tip for a clean merge into the card branch. It returns undefined for another first parent, a one-parent commit, an unknown sha, a commit on top of the merge, a merge amended with a file and a merge that resolved a conflict. A further test on a blob-filtered partial clone, whose base blob the merge reads is missing: `cleanMergeParent` gives no parent and the blob is still missing after the call, so git fetched nothing. Amendment 2026-12-14 for the second R3 pass, finding that no test covers the no-network rule. [R2] [dod arm 2]
  - 4. Changed expectation of a closed card: the string of `tests/surface/base-sync-jsdoc.test.ts` that pins the whole JSDoc of `CandidateInfo.baseSync` gains the sentence of R6. No other existing test line changes but the import line of `tests/infra/git.test.ts`, which adds the shared `git` helper. `tests/scenarios/base-sync-review.test.ts` passes as written, its `docs/OPERATIONS.md` pins included. [R6] [dod arm 2]
  - 5. The fault-point check of `verify-card-run-writes` passes (`tests/scenarios/fault-points.test.ts`): `recordAttempt` keeps its one save, and the change adds git reads before it and no card-run or journal write. [R1] [dod arm 2]
  - 6. Mutant sweep in the attempt evidence: each mutant of the hygiene field but M5, applied alone, fails the named test, and the file is restored before the full DoD. [R1] [R2] [R3] [R4]
  - 7. The docs paragraph meets R5, the two comments meet R6, the probes sentence meets R7 and the fragment meets R8 (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R5] [R6] [R7] [R8] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 162
size_exception: "Owner standing rule (session 462b5ede: growth below 200 lines for an R3 fix needs no further ask): the second R3 pass blocked with a P0 finding that no committed test covers the no-network rule of `cleanMergeParent`; the repair is one 13-line test in `tests/infra/git.test.ts` on top of 149 used lines; budget 162."
tdd: true
diagnosis:
  root_cause: "A merge of the base makes a new candidate digest, and past the R3 allowance only a base-sync candidate gets a decision; `recordAttempt` (`src/loop/card-attempt.ts:103-107`) marks one only after a conflict repair."
  same_class: "The other marking rule, the repair of an undecided base-sync candidate (`:103`), is unchanged; the ship's base sync (`github-ship.ts:813`) merges inside the ship and makes no new candidate."
sweep: "Main 9f663fc3. Issue 979 cites the stop before the card-runner split; it is `src/loop/card-formal-gate.ts:92-96` now. `grep -n baseSync src/`: `card-attempt.ts:103-107` marks a base-sync candidate in the one save of `recordAttempt`. `card-formal-gate.ts:126-131` (`baseSyncDue`) needs the mark, two decisions (the constant, not a continuation's count) and no decision on the candidate. `:164` picks the base-sync reviewer, and `:90-105` issue that decision or the stop. `card-formal-review.ts:187` and `pre-review.ts:489-491` run that decision with the Base sync prompt. `types.ts:852-857` and `config.ts:99-102` describe the mark and the reviewer. `GitProbe` has `resolveBase` (:278), `contains` (:317) and `treeOf` (:328). `docs/ARCHITECTURE.md:253` states that `baseSyncDue` keeps its constants. R1 reads `formalAllowance` for the run with the new candidate, as the gate reads it after the save, so a continuation's admitted decisions stay with the primary. A ruled pass is a pass record. An amendment that invalidates review changes the digest, so no older pass qualifies."
forbid:
  - network
  - "a carried R3 decision: every candidate that ships holds its own R3 pass"
  - "a change to `baseSyncDue`, `formalAllowance`, the allowance constants, `REVIEW.md` or `reviewPolicyVersion`"
non_goals:
  - "a commit after the merge, such as the evidence commit 3eb56bc5 of T1-AMBITION-ASSESSMENT on merge 38c90348: no mark, the stop stays; a later card can admit card-file commits"
  - "a merge that resolved a conflict by hand, a merge of another branch, two merges in one attempt and a merge whose first parent is the base: no mark from this rule"
  - "a candidate from `--candidate-sha`, on the dry-run path or without a worktree: no probe, no mark"
  - "the base's changed paths in the base-sync prompt; the prompt names the last reviewed candidate, and the reviewer reads the merged checkout"
  - "a skill text that tells lanes to merge the base before R3 (option 3 of issue 979)"
hygiene: "Issue 979, option 2 (a re-review outside the allowance), through the base-sync decision of T0-BASE-SYNC-REVIEW; the owner chooses the option. Prototype on a scratch worktree detached at 9f663fc3: 147 changed lines outside the card file (140 added, 7 deleted) in 10 files; budget 150. Mutants, each alone, with the scenario file and `tests/infra/git.test.ts`: (M1) any latest decision qualifies: the advisory-block row fails; the decision-2-block row still passes, since that block leaves decisions in the allowance. (M1b) any pass on B qualifies: the advisory-block row fails. (M1c) no decision counts as a pass: the no-decision row fails. (M2) no base check: the not-on-base and exit-128 rows fail. (M2b) an unknown containment counts: the exit-128 row fails. (M3) no tree check: the own-change row and acceptance 3 fail. (M4) no first-parent check: acceptance 3 fails. (M6) merge-tree read whatever its exit: the conflict row fails. (M7) no allowance check: the continuation test fails. (M8) the allowance read for the prior candidate: the second-pass row of acceptance 1 fails. M5, no second-parent test, survives: `git merge-tree` then fails on the missing parent, so the test only narrows the argv type. Amendment 2026-12-14 (second R3 pass): acceptance 3 adds the partial-clone test; guard G4, the no-fetch environment removed, fails it."
doc_sync: docs/OPERATIONS.md (formal review section, after the Base-sync decision paragraph), docs/ARCHITECTURE.md (src/probes/ paragraph), changelog.d/T0-BASE-SYNC-CLEAN-MERGE.md
---

# T0-BASE-SYNC-CLEAN-MERGE

Issue: 979

## Deliverable
A clean merge of a base commit into the candidate R3 last passed gets the base-sync decision past the R3 allowance, not a stop.

## Context
A lane repairs a CI failure that main caused with a merge of main (`docs/LESSONS.md`, T0-DEAD-PID-TESTS-2). The merge makes a new candidate digest, so R3 must decide again. With the allowance used, the gate stops for review (`src/loop/card-formal-gate.ts:92-96`).

T0-BASE-SYNC-REVIEW gives a merge of a moved base one more decision by `formalReview.baseSync`, for a resolved conflict only. This card adds the clean merge, proved with git. The merge commit holds no change of its own, and its second parent is on the base.

Issue 979 saw two cases on 2026-12-09. T1-RUNNER-SPLIT-PINS recorded the merge 082acb26 itself, so this card covers it. T1-AMBITION-ASSESSMENT recorded 3eb56bc5, an evidence commit on the merge 38c90348, so its stop stays (non_goals).

No pass is carried. A base change outside the card's paths can still change the card's behaviour, such as a function the card calls. The base-sync decision reviews the merged checkout with the whole card diff, and its prompt asks how the base's changes meet the card's. CI also runs on the merge. Here the base-sync reviewer runs the model and effort of the primary.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
- Command: the `dod_command` of the front matter, run from the card worktree root.
- Expected exit code: 0
- Assertion: the typecheck is clean and the eight test files pass, the fault-point check among them.

## PR summary

### What
A lane that merges the base cleanly into its R3-passed candidate now gets the base-sync decision past the R3 allowance. Before: `card next` stopped with `exceeds the two-decision allowance (2 used)`. After: it names the base-sync reviewer, and that reviewer's pass ships the merge.

### Why / Intent
Issue 979: a lane that repairs a CI failure caused by main merges main, and the new digest needs R3 again. Option 2 of the issue gives that merge the base-sync decision of T0-BASE-SYNC-REVIEW. No pass is carried, and a skill text for lanes (option 3) was not taken.

### How / Behaviour
`GitProbe.cleanMergeParent` in `src/probes/git.ts` returns the second parent only for a merge with no change of its own. It reads the parents, then compares the tree of `git merge-tree --write-tree` with the commit's tree. `recordAttempt` in `src/loop/card-attempt.ts` reads it only when the latest R3 decision on the run's candidate is a pass and the allowance is used. It marks the new candidate `baseSync` only when the resolved base ref contains that parent.

### System impact
The SHIP gate is unchanged; it reads the existing mark.
CLI/API/state compatibility: no command, option, exit code or configuration key changes. The optional `baseSync` field of the candidate record already exists.
Performance and resource lifetime: a qualifying success runs up to six git reads more. `git merge-tree --write-tree` writes git objects only.
Concurrency and locking: Not applicable: no new lock, and `recordAttempt` keeps its one save.

### Security
Permissions and trust boundaries: the reads run with `GIT_OPTIONAL_LOCKS=0`, as every `GitProbe` read does. The reads of `cleanMergeParent` also set `GIT_NO_LAZY_FETCH=1` and an empty `GIT_ALLOW_PROTOCOL`. So a partial clone never fetches a missing blob from a remote.
Untrusted input: the commit ids come from git output and go to git as argv entries, never through a shell.
Secrets and personal data: Not applicable: no new output names file content.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/base-sync-clean-merge.test.ts` proves the mark and the ship of the merge, and seven rows with no mark. A continuation test proves that admitted decisions stay with the primary reviewer.
Failure cases: a merge with its own change, a conflict, a parent off the base, git exit 128, a later block, no decision and a decision-2 block.
`tests/infra/git.test.ts` runs `cleanMergeParent` on a real repository, with six inputs that give no parent.
A second test runs it on a `blob:none` partial clone: it gives no parent, and the missing base blob stays missing, so git fetched nothing.
Evidence and verification limits: the DoD and the mutant sweep ran on Windows; the Attempt evidence holds the counts. CI runs Linux.

### Risk
Low. The change adds one more way to set an existing mark, and every other path is as before.
Failure and detection: a missed mark shows the old stop text; a wrong mark gets one base-sync decision, never a carried pass.
Rollback and state recovery: revert the commit. A stored `baseSync` mark stays valid for the gate.

### Ownership
Card T0-BASE-SYNC-CLEAN-MERGE, issue 979.

### Docs
`docs/OPERATIONS.md` adds the Clean base merge paragraph, and `docs/ARCHITECTURE.md` names `cleanMergeParent`. `changelog.d/T0-BASE-SYNC-CLEAN-MERGE.md` holds the line.

## Draft evidence
| Check | Result |
|---|---|
| RED: the four test files of the prototype, `src/` at main 9f663fc3 | exit 1; tests 57, pass 53, fail 4: both rows of acceptance 1 (the first stops with `exceeds the two-decision allowance (2 used)`), acceptance 3, the JSDoc pin. Acceptance 2 passes on main, as it pins main's outcome (`red.txt`) |
| GREEN: the same files with the prototype | exit 0; tests 57, pass 57 (`green.txt`) |
| The `dod_command` on the prototype, this card in the scratch worktree's specs/tasks | exit 0; typecheck 466 pass; tests 177, pass 176, 1 skipped, fault-points included (`dod.txt`) |
| `aidlc cards validate --worktree --card T0-BASE-SYNC-CLEAN-MERGE` | ok, no blocking finding, one [CARD-TIER] warn (`validate.txt`) |
| Mutants, each alone with the scenario file and `tests/infra/git.test.ts` | M1, M1b, M1c, M2, M2b, M3, M4, M6, M7 and M8 each fail the test the hygiene field names; M5 survives as it says (`mutants.txt`) |
| Surface and core tests that `aidlc cards impact` lists for the changed files, and three success-recording scenarios | exit 0; tests 1463, pass 1453, 10 skipped, `review-bench.test.ts` included (`impact-tests.txt`) |
| Codex agreement (gpt-6-astra, high, read-only) | round 1 NOT YET, round 2 NOT YET, round 3 AGREE; every required change applied (`answer-1.txt` to `answer-3.txt`) |
| Files | `_local/issue-cards-2026-12-13/979/proto.diff` |

## Attempt evidence
Branch commits on main 69c1d38a: RED 44aa73f4 (tests only), GREEN 9ea8b5b1, guard-sweep rows 1636b9b2, R3 decision 1 repair 33b4475d, the merge of main d863c3b3 (the amended card) bcd10130, R3 decision 3 test 404894e4. The prototype `proto.diff` applied with no conflict, split by `git apply --include='tests/*'` and `--exclude='tests/*'`. Changed lines outside the card file: 149 (142 added, 7 deleted) in 10 files; budget 150. On 404894e4: 161 (154 added, 7 deleted) against origin/main d863c3b3; budget 162. The sweep line numbers hold on 69c1d38a, with the new code at `card-attempt.ts:107-114` and `git.ts:344-355`.

| Item | Proof | Result |
|---|---|---|
| 1 | Both rows pass. RED on 44aa73f4: each stops with `exceeds the two-decision allowance (2 used)` (`red.log`: tests 46, fail 4, with acceptance 3 and the JSDoc pin) | pass |
| 2 | Seven rows and the continuation test pass; on 44aa73f4 they pass too, as they pin main's outcome | pass |
| 3 | The `cleanMergeParent` test passes on a real repository; RED on 44aa73f4: `probe.cleanMergeParent is not a function`. The partial-clone test passes on 404894e4; with G4 it fails, as `cleanMergeParent` gives the base tip and the blob is fetched (`red-g4.log`) | pass |
| 4 | `git diff 69c1d38a HEAD -- tests/infra tests/surface` changes the import line and the JSDoc string only, and adds the acceptance 3 test; `base-sync-review.test.ts` passes as written | pass |
| 5 | `fault-points.test.ts` passes in the DoD; `recordAttempt` adds three git reads before its one save and no write | pass |
| 6 | Mutant sweep below, each in its own `git archive` copy, so the worktree file is never mutated | pass |
| 7 | OPERATIONS paragraph after the Base-sync decision paragraph, the two JSDoc comments, the probes sentence and the fragment; `changelog-fragments.test.ts` passes | pass; reviewer reads the diff |
| 8 | `npm run typecheck`, `check:tree` included, in the DoD | pass |

The `dod_command` on 1636b9b2: exit 0 in 311 s; typecheck 466 pass; tests 177, pass 176, 1 skipped, fault-points included (`dod.log`). On add27ca3, after the R3 decision 1 repair: exit 0 in 174 s, the same counts (`dod2.log`). On the R3 decision 3 evidence commit after 404894e4: exit 0 in 110 s; typecheck 466 pass; tests 178, pass 177, 1 skipped (`dod3.log`).
The 232 test files that `aidlc cards impact --worktree` lists for the changed files, on 9ea8b5b1: exit 0; tests 4889, pass 4856, 33 skipped (`impact.log`).
After the R3 decision 1 repair, the scenario file and the 100 test files listed for `src/probes/git.ts` and the two docs, on 33b4475d: exit 0; tests 2705, pass 2682, 23 skipped (`impact2.log`).
CI on 33fe5619 (PR 1077, after the R3 decision 4 pass) failed 1 of 8511 tests: `tests/infra/git.test.ts:202`. Its bare `git merge` ran without a git identity, so git exited 128, not 1 (`ci-fail.log`). The owner (2026-12-14, session 462b5ede) approved the repair and one more R3 decision. The repair adds `-c user.name=t -c user.email=t@example.com` to that call; changed lines outside the card file stay 161. With `GIT_CONFIG_GLOBAL` set to an empty file and `GIT_CONFIG_NOSYSTEM=1`, the `cleanMergeParent` tests fail 1 of 2 before the repair and pass 2 of 2 after it (`ci-fix-before.log`, `ci-fix-after.log`).

Mutants of the hygiene field, each alone with the scenario file and `tests/infra/git.test.ts` (`mutants.log`, on 33b4475d; the same results on 1636b9b2):
- M1 any latest decision: the advisory-block row fails.
- M1b any pass on B: the advisory-block row fails.
- M1c no decision counts as a pass: the no-decision row fails.
- M2 no base check: the not-on-base and exit-128 rows fail.
- M2b an unknown containment counts: the exit-128 row fails.
- M3 no tree check: the own-change row and acceptance 3 fail.
- M4 no first-parent check: acceptance 3 fails.
- M5 no second-parent test: survives, as the hygiene field says.
- M6 merge-tree read whatever its exit: the conflict row fails.
- M7 no allowance check: the continuation test fails.
- M8 the allowance read for the prior candidate: the second-pass row of acceptance 1 fails.

Guards the change adds beyond the hygiene list (`guards.log`, on 33b4475d):
- G1 the latest invocation on B, any outcome: on 9ea8b5b1 no test failed. The second-pass row now appends a no-verdict to B's invocations, so B's second pass is pending; with G1 that row fails.
- G2 the latest decision on any candidate: on 9ea8b5b1 no test failed. The no-decision row now keeps A's decision as a pass, not a block; with G2 that row fails.
- G3 `resolveBase` read without a second parent: equivalent. The mark still needs `second`, so G3 adds a read and changes no outcome.
- `prior && probed && run.worktree`: equivalent for `run.worktree`, since `probed` is set only inside the `run.worktree` branch. Removing `prior` or `probed` does not typecheck.
- `base &&`: removing it does not typecheck, since `resolveBase` may give undefined.
- G4, R3 decision 1: the probe of `cleanMergeParent` without `GIT_NO_LAZY_FETCH` and `GIT_ALLOW_PROTOCOL`. On 404894e4 the partial-clone test of acceptance 3 fails with G4 and passes with the file restored (`red-g4.log`). Equivalent: removing one of the two settings alone, since the other still blocks the fetch; the test passes for each. Before that test, `_local/lanes/T0-BASE-SYNC-CLEAN-MERGE/offline.mts` makes a `blob:none` partial clone of a `file://` source on git 2.56.1. Both sides of the merge change `a.txt`, so `git merge-tree` needs the base tip's blob. The fixed probe gives undefined, and the blob is still missing after the call. The G4 probe gives the base tip, and the blob is present after the call, so git fetched it (`offline.log`).
- The other reads of the rule (`rev-list --parents`, `rev-parse <sha>^{tree}`, `resolveBase` and `merge-base --is-ancestor`) read refs and commits only. A partial clone filters blobs or trees, not commits, so these reads need no fetch.
