---
id: T0-BASE-SYNC-CLEAN-MERGE-2
title: "Commits that change only the card file after a clean base merge keep the candidate a base-sync candidate (issue 979)"
status: todo
branch: T0-BASE-SYNC-CLEAN-MERGE-2
worktree: D:\wt\AIDLC\T0-BASE-SYNC-CLEAN-MERGE-2
allow_paths:
  - src/probes/git.ts
  - src/loop/card-attempt.ts
  - src/core/types.ts
  - tests/scenarios/base-sync-clean-merge.test.ts
  - tests/infra/git.test.ts
  - tests/surface/base-sync-jsdoc.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-BASE-SYNC-CLEAN-MERGE-2.md
  - specs/tasks/T0-BASE-SYNC-CLEAN-MERGE-2.md
dod_command: npm run typecheck && node --test tests/scenarios/base-sync-clean-merge.test.ts tests/infra/git.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN every commit after the merge on the probed candidate's first-parent chain changes no name but `<cardsDir>/<card id>.md` against its first parent, `recordAttempt` shall judge that merge by the clean-merge rule of T0-BASE-SYNC-CLEAN-MERGE.
  - R2. `GitProbe.firstAfter(cwd, first, sha, file)` shall return the oldest commit of the first-parent chain from `sha` that `first` does not reach, when each name the later commits change is exactly `file`; otherwise undefined.
  - R3. WHEN a commit after the merge changes another name, a path under the card file name included, or a read of R2 fails or times out, `recordAttempt` shall add no mark of R1.
  - R4. The Clean base merge paragraph of `docs/OPERATIONS.md` shall state (a) the later candidate whose chain back to the merge changes only the card file, (b) the failed read of `firstAfter`, and (c) the commits that get no mark.
  - R5. The JSDoc of `CandidateInfo.baseSync` shall name the mark of R1 and this card.
  - R6. The `src/probes/` paragraph of `docs/ARCHITECTURE.md` shall name `firstAfter`, its `git log --first-parent --diff-merges=first-parent` read and this card.
  - R7. `changelog.d/T0-BASE-SYNC-CLEAN-MERGE-2.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/base-sync-clean-merge.test.ts`, acceptance 1, new row: the lane records E, a commit on M that changes only the card file. E is a base-sync candidate, the base-sync reviewer decides it, and its pass ships E. RED on the T0-BASE-SYNC-CLEAN-MERGE state: the stop of issue 979. [R1] [dod arm 2]
  - 2. Same file, acceptance 2, four new rows. E changes the card file and another file. The chain read exits 128. The chain read times out. The names read times out. E carries no mark in each, and the gate stops with `exceeds the two-decision allowance (2 used)`. [R3] [dod arm 2]
  - 3. `tests/infra/git.test.ts`, new test on a real temporary repository. `firstAfter` returns the merge for two card-file commits on it and for the merge alone. It returns undefined in six rows: another file named, a code commit after the merge, the card file made a folder and then a file again, a second base merge, an empty chain, an unknown sha. [R2] [dod arm 2]
  - 4. The rows of T0-BASE-SYNC-CLEAN-MERGE in the scenario file pass with the new scripted `git rev-list --first-parent` and `git log --first-parent` keys. Their changed lines are the fixture constants, the `Merge` type and the recorded sha. Acceptance 1 also names the sha it expects in its ledger and ship assertions. [R1] [dod arm 2]
  - 5. Changed expectation: the string of `tests/surface/base-sync-jsdoc.test.ts` that pins the whole JSDoc of `CandidateInfo.baseSync` gains the sentence of R5. `tests/scenarios/base-sync-review.test.ts` passes as written. [R5] [dod arm 2]
  - 6. The fault-point check of `verify-card-run-writes` passes (`tests/scenarios/fault-points.test.ts`). `recordAttempt` keeps its one save. The change adds two git reads before it and no card-run or journal write. [R1] [dod arm 2]
  - 7. Mutant sweep in the attempt evidence. Each mutant of the hygiene field, applied alone, fails the named test. The file is restored before the full DoD. [R1] [R2] [R3]
  - 8. The docs paragraph meets R4, the comment meets R5, the probes sentence meets R6 and the fragment meets R7 (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R4] [R5] [R6] [R7] [dod arm 2]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-BASE-SYNC-CLEAN-MERGE]
budget: 80
tdd: true
diagnosis:
  root_cause: "`recordAttempt` of T0-BASE-SYNC-CLEAN-MERGE reads the probed candidate as the merge. A lane's evidence commit on a clean merge has the merge as its first parent, not the run's candidate. So it gets no mark."
  same_class: "The two earlier marking rules read no commit history: a cleared conflict repair and the repair of an undecided base-sync candidate. The ship's base sync merges inside the ship and records no new candidate."
sweep: "Main 75900b88 with the T0-BASE-SYNC-CLEAN-MERGE prototype (`_local/issue-cards-2026-12-13/979/proto.diff`). `recordAttempt` calls `cleanMergeParent(run.worktree, probed.sha, prior.sha)` once, in the branch that also needs the used allowance and the latest pass; this card adds `firstAfter` before it. The card file path follows `${cardsDir}/${id}.md`, as `src/cli/main.ts:1156` (`cardDrift`) and `src/delivery/github-ship.ts:265` (`prBody`) form it. Issue 979 history, checked in a shared clone: `git rev-list --first-parent 3c3781b5..3eb56bc5` gives 3eb56bc5, then 38c90348. The one commit after 38c90348 changes no name but `specs/tasks/T1-AMBITION-ASSESSMENT.md`. `git merge-tree --write-tree` of the parents of 38c90348 gives its tree, so this card marks 3eb56bc5."
forbid:
  - network
  - "a carried R3 decision: every candidate that ships holds its own R3 pass"
  - "a change to `cleanMergeParent`, `baseSyncDue`, `formalAllowance`, `REVIEW.md` or `reviewPolicyVersion`"
non_goals:
  - "a card-file commit between the reviewed candidate and the merge: the merge's first parent is then that commit, so no mark, as now"
  - "a commit after the merge that changes any other name, with or without the card file: no mark, and the stop stays"
  - "a `cardsDir` that is not the folder name git lists, such as `./specs/tasks` or one with backslashes: no name equals the card file, so no mark, as now"
  - "a base-sync prompt line that names the card-file commits. The reviewer reads them in the whole card diff."
  - "a real-git test of a later merge whose first-parent diff names only the card file: follow-up issue 1076 (owner, 2026-12-14)"
hygiene: "Owner ruling, 2026-12-14: option 2 of issue 979, plus this follow-up. Prototype on a scratch worktree detached at 75900b88, with the T0-BASE-SYNC-CLEAN-MERGE prototype staged. It changes 65 lines outside the card file (55 added, 10 deleted) in 9 files; budget 80. Mutants, each alone, with the scenario file and `tests/infra/git.test.ts`: (F1) no check of the later commits: acceptance 3 and the rows of acceptance 2 for another file and the names timeout fail. (F2) the names read without `ok()`: the names-timeout row fails. (F3) the newest commit of the chain: acceptance 3 and acceptance 1's card-file row fail. (F4) the card file without `cardsDir`: acceptance 1's card-file row fails. (F5) the merge check reads the candidate, as before this card: acceptance 1's card-file row fails. (F6) `--diff-merges=off`: the second-base-merge row of acceptance 3 fails. With the flag dropped, git 2.56 still lists merge names, because `--first-parent` implies first-parent diffs for merges in `git log`; the flag keeps that explicit. (F7) `startsWith` for equality: the folder row of acceptance 3 fails."
doc_sync: docs/OPERATIONS.md (Clean base merge paragraph), docs/ARCHITECTURE.md (src/probes/ paragraph), changelog.d/T0-BASE-SYNC-CLEAN-MERGE-2.md
---

# T0-BASE-SYNC-CLEAN-MERGE-2

Issue: 979

## Deliverable
Commits that change only the card file after a clean base merge keep the candidate a base-sync candidate. Past the R3 allowance it gets the base-sync decision, not a stop.

## Context
T0-BASE-SYNC-CLEAN-MERGE marks a clean merge of a base commit into the candidate R3 last passed. It needs the merge to be the recorded candidate. Issue 979's second case, T1-AMBITION-ASSESSMENT, recorded 3eb56bc5: an evidence commit to the card file on the clean merge 38c90348. That candidate still stops for review.

This card judges the merge under such commits. `firstAfter` walks the first-parent chain from the candidate back to the run's candidate. Its oldest commit is the merge. Each later commit must change no name but `<cardsDir>/<card id>.md` against its first parent. A later commit that changes another name leaves the candidate unmarked, as T0-BASE-SYNC-CLEAN-MERGE does now. A second base merge that brings in a base change is such a commit.

No pass is carried. The base-sync decision reviews the candidate with the whole card diff, the card-file commits included.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
- Command: the `dod_command` of the front matter, run from the card worktree root.
- Expected exit code: 0
- Assertion: the typecheck is clean and the eight test files pass, the fault-point check among them.

## Draft evidence
| Check | Result |
|---|---|
| RED: the four test files of the prototype, `src/` at the T0-BASE-SYNC-CLEAN-MERGE state | exit 1; tests 63, pass 60, fail 3. The card-file row stops: "exceeds the two-decision allowance (2 used)". The `firstAfter` test and the JSDoc pin fail. |
| GREEN: the same files with the prototype | exit 0; tests 63, pass 63 |
| The `dod_command` on the prototype, this card in the scratch worktree's specs/tasks | exit 0; typecheck clean; tests 183, pass 182, skipped 1, fault points included |
| `aidlc cards validate --worktree --card T0-BASE-SYNC-CLEAN-MERGE-2` | ok; one `[CARD-TIER]` warn. The whole registry in the worktree: ok, 873 cards, no blocking finding. |
| Mutants F1 to F7, each alone with the scenario file and `tests/infra/git.test.ts` | each fails its named test (`mutants.txt`) |
| git semantics and the issue history (`git-semantics.txt`, `git-semantics-2.txt`) | `git log --first-parent --diff-merges=first-parent` lists `card.md/code.ts` for a folder made at the card path, which the round-1 pathspec hid. It lists `c.txt` for a second base merge. 38c90348 is a clean merge; 3eb56bc5 changes only its card file. |
| The base card's impact test list plus `tests/scenarios/delta-no-merge.test.ts` (`impact-tests.txt`) | exit 0; tests 1439, pass 1429, fail 0, skipped 10 |
| Codex agreement | round 1 NOT YET (exact names, the `cardsDir` non-goal, Context); round 2 AGREE (`answer-2.txt`) |
| Files | `_local/issue-cards-2026-12-13/979/followup/proto.diff` |
