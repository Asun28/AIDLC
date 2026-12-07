---
id: T0-TIMEOUT-BASE-SYNC-EFFECTS
title: "A git effect of the ship's base sync or CHANGELOG merge that timed out ends the sync with a line that names the call, its 60000 ms bound and that it may have taken effect, whatever its exit code (issue 859)"
status: merged
branch: T0-TIMEOUT-BASE-SYNC-EFFECTS
worktree: D:\wt\AIDLC\T0-TIMEOUT-BASE-SYNC-EFFECTS
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/github-ship.test.ts
  - changelog.d/T0-TIMEOUT-BASE-SYNC-EFFECTS.md
  - specs/tasks/T0-TIMEOUT-BASE-SYNC-EFFECTS.md
dod_command: npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-sentinels.test.ts tests/scenarios/base-sync-committed.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failure-text.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the conflict merge `git merge --no-ff --no-commit <ref>` of the base sync times out, the sync shall end with the merge line, whatever its exit code and output, printing no line of that merge's output and making no later git call.
  - R2. When the `git merge --abort` after a merge that completed although merge-tree reported a conflict times out, the sync shall end with the abort line, whatever its exit code, with no later git call.
  - R3. When `git checkout --conflict=diff3 -- CHANGELOG.md` of the CHANGELOG merge times out, the sync shall end with the diff3 line, whatever its exit code, with no write of CHANGELOG.md and no later git call.
  - R4. When `git add -- CHANGELOG.md` of the CHANGELOG merge times out, the sync shall end with the add line, whatever its exit code, with no later git call.
  - R5. When the `git commit` of the CHANGELOG merge times out, the sync shall end with the commit line, whatever its exit code, with no later git call.
  - R6. When none of the five effects of R1 to R5 times out, the base sync shall handle it as on main.
  - R7. `changelog.d/T0-TIMEOUT-BASE-SYNC-EFFECTS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/github-ship.test.ts`, new describe block `T0-TIMEOUT-BASE-SYNC-EFFECTS`, one subtest per row, remote mode, merge-tree exit 1 with `CONFLICT_TREE`. The conflict merge times out with exit 1 and `CONFLICT_MERGE` output, or with exit 0. Each: `merge-failed`, the whole R1 line, no output line that starts with `CONFLICT`, the merge is the last call. RED on main. [R1] [dod arm 2]
  - 2. Same block. The conflict merge exits 0; `git merge --abort` times out with exit 0, or with exit 128. Each: `merge-failed`, the whole R2 line, the abort is the last call. RED on main. [R2] [dod arm 2]
  - 3. The T0-BASE-SYNC-CHANGELOG block, on `INSERTIONS`. The diff3 checkout writes the diff3 text and times out with exit 0: the whole R3 line, no `git add` call, and CHANGELOG.md holds the diff3 text. RED on main. [R3] [dod arm 2]
  - 4. Same block. `git add -- CHANGELOG.md` times out with exit 0: the whole R4 line, no merge commit call. The merge commit (the `git commit` whose message starts `Merge `) times out with exit 0, or with exit 1: the whole R5 line, no `git rev-parse --verify HEAD` after it. RED on main. [R4] [R5] [dod arm 2]
  - 5. Every other test of the DoD files passes with no line changed. [R6] [dod arm 2]
  - 6. The fragment of R7 states the deliverable (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
depends_on: [T0-TIMEOUT-BASE-SYNC]
budget: 90
tdd: true
diagnosis:
  root_cause: "`baseSync` and `mergeChangelog` (src/delivery/github-ship.ts:717-842) read the receipt of each git effect by its exit code alone. A timed-out conflict merge with exit 1 is taken as a conflict (:753, :763), a timed-out abort with exit 0 as a restored worktree (:755-757), and a timed-out diff3 checkout, add or commit with exit 0 as done (:798, :830, :833)."
  same_class: "The reads of the sync already end on a timeout (card T0-TIMEOUT-BASE-SYNC). The commit, push, PR create and merge of the ship end with `[SHIP-COMMIT-FAIL]` or `[SHIP-EFFECT-UNKNOWN]` (:417-424, :495-590). The five sync effects are the last calls of the path that read no `timedOut`."
sweep: "git grep at main 14d0be5a. github-ship.ts: sync calls :492 and :610; `baseSync` :717, `git` helper :719 (60000 ms), `late` :722; conflict merge :753; abort :755-757; MERGE_HEAD read :759-761; git lines logged :766; `mergeChangelog` :781, `failedStep` :784, diff3 :798-799, `partly` :812, `failed` :829, add :830-831, commit :833-834, read-back :835-836; JSDoc :772-780; `effectUnknown` :391-394. ship.ts:90-91 maps `[SHIP-BASE-SYNC-FAIL]` and `-COMMITTED` to `merge-failed`; ship.ts:283-284 maps `[SHIP-EFFECT-UNKNOWN]` to `effect-unknown`. card-runner.ts:3784 sends `merge-failed` with a CONFLICT line to BUILD. Tests: github-ship.test.ts T0-BASE-SYNC-CHANGELOG block :1352 (`recording` :1370, `shipWith`), abort rows :1053 and :1138, T0-TIMEOUT-BASE-SYNC block :2254. Docs: OPERATIONS.md:849 names the timed-out reads and no effect; no statement there becomes false."
forbid: []
non_goals:
  - "`[SHIP-EFFECT-UNKNOWN]` for a sync effect: not used; it marks the ship operation UNKNOWN and waits on `aidlc ops reconcile`, which looks up a remote effect, and a sync effect changes only the card worktree"
  - "a sync effect that ended without an exit code and did not time out: as on main, a failure line that names its exit"
  - "a tree kill or another bound for the `git` helper of the sync: as on main"
  - "a repeat of a timed-out effect, or a cleanup of the worktree after it: none"
  - "a change to how the card runner routes `merge-failed`, or a `docs/OPERATIONS.md` sentence on the five effects: a follow-up issue if R3 asks for one"
hygiene: "Issue 859, follow-up of issue 826 and card T0-TIMEOUT-BASE-SYNC (PR 857). Newest lessons of docs/LESSONS.md checked on 2026-12-07: keep each clause of an item as its own assertion when the test is compacted (T1-SHIP-SCAN); run the guard sweep on each of the five new checks (T0-JOURNAL-PAYLOAD-AUDIT); remove a probe line by edit, not git checkout (T1-DOD-GATE-FIXTURES-SCAFFOLD); check `loopDod.timedOut` in the attempt output and cite the loop-run DoD duration (T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS); the rest do not apply. No new module or export. No verify-card-run-writes file; card-runner.ts and docs/OPERATIONS.md are not touched. Estimate: github-ship.ts 14, test 62 (helpers 10, rows 52), changelog 1; 77."
doc_sync: none
---

# T0-TIMEOUT-BASE-SYNC-EFFECTS

From issue 859, the follow-up named in the non_goals of T0-TIMEOUT-BASE-SYNC.

## Deliverable
A git effect of the base sync or of the CHANGELOG merge that timed out ends the ship with `[SHIP-BASE-SYNC-FAIL]`, naming the call, its 60000 ms bound and that it may have taken effect.

## Sentinel decision
Each of the five effects keeps `[SHIP-BASE-SYNC-FAIL]`, the sentinel of every other failed step of the sync. The sync runs before the push (:492) and again after a merge GitHub refused (:610). In both places the five effects change only the index, files and HEAD of the card worktree, and push nothing. So the timed-out effect leaves no remote state unknown. `[SHIP-EFFECT-UNKNOWN]` is not used: the runner would mark the ship operation `UNKNOWN` and wait on `aidlc ops reconcile` (card-runner.ts:3624-3633), which looks up a remote effect. `[SHIP-BASE-SYNC-COMMITTED]` is not used for the commit: its repair says the commit took place.

The route through the card runner does not change. R1 and R2 print no git line, so they stop as STOP/tool with the line as failure text. R3 to R5 come after the git lines of the conflict merge (:766), so the runner returns the card to BUILD naming `merge-conflicts`, as for every other failed step of the CHANGELOG merge.

## The lines
- R1: `[SHIP-BASE-SYNC-FAIL] git merge --no-ff --no-commit <ref> timed out after 60000 ms; it may have taken effect: the index and worktree <wt> may carry the merge, HEAD <head> unchanged: run git merge --abort by hand before the next ship when a merge is in progress`.
- R2: `[SHIP-BASE-SYNC-FAIL] merge-tree reported a conflict in <paths> but the merge completed, and git merge --abort timed out after 60000 ms; it may have taken effect: the index and worktree <wt> may still carry the merge, HEAD <head> unchanged: run git merge --abort by hand before the next ship when a merge is in progress`.
- R3: `[SHIP-BASE-SYNC-FAIL] git checkout --conflict=diff3 -- CHANGELOG.md timed out after 60000 ms in <wt>; it may have taken effect: the file may be partly written; git checkout --conflict=diff3 -- CHANGELOG.md writes the conflict markers again from the index; the merge is left in <wt> for the merge-conflicts skill, HEAD <head> unchanged`.
- R4: `[SHIP-BASE-SYNC-FAIL] git add -- CHANGELOG.md of the CHANGELOG.md merge timed out after 60000 ms in <wt>; it may have taken effect: the resolution is written and the merge is still in progress, HEAD <head> unchanged`.
- R5: `[SHIP-BASE-SYNC-FAIL] git commit of the CHANGELOG.md merge timed out after 60000 ms in <wt>; it may have taken effect: the HEAD of that worktree is the merge, or HEAD <head> with the merge still in progress`.

`<ref>` is the tested ref, `<wt>` the card worktree, `<head>` the candidate and `<paths>` the paths merge-tree named; the whole line is flattened and encoded once by `fail`, as every sync line is.

## Fixture
- Items 1 and 2: the `run` helper of the T0-TIMEOUT-BASE-SYNC block (github-ship.test.ts:2261), with `SYNC_MERGE` or `'git merge --abort'` scripted.
- Items 3 and 4: the T0-BASE-SYNC-CHANGELOG helpers need three receipt options, test code only. `shipWith`'s diff3 handler (:1410-1417) returns `opts.diff3Receipt` after it writes the diff3 text when that receipt has exit 0; today it returns `{}`. `recording` (:1370) takes an add receipt, which it returns after it sets `added` (:1378-1381). It also takes a merge-commit receipt for the `git commit` whose second argument is `-m` and whose message starts `Merge `; every other `git commit`, the ship's own commit included, keeps the `runnerWith` default (:51). `ShipOpts` (:1394) carries the three options. Rows that set none behave as on main.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-sentinels.test.ts tests/scenarios/base-sync-committed.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failure-text.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the eight timed-out rows of items 1 to 4 fail on main and pass after; every other DoD test passes with no line changed.

## Attempt evidence

Sites checked on main 5dd43b42 (after PRs 871 and 877): `baseSync` :784, `late` :789, conflict merge :820, abort :822-823, MERGE_HEAD read :826-828, git lines logged :833; `mergeChangelog` :848, `failedStep` :851, diff3 :865-866, `partly` :879, `failed` :896, add :897-898, commit :900-901, read-back :902-903. Tests: T0-BASE-SYNC-CHANGELOG block :1352 (`recording` :1370, `ShipOpts` :1394, `shipWith` :1405), T0-TIMEOUT-BASE-SYNC block :2254 (`run` :2261). The code read is as the diagnosis states.

RED receipt: commit 520e0196 (tests only, main code), `node --test --test-name-pattern "T0-TIMEOUT-BASE-SYNC-EFFECTS" tests/infra/github-ship.test.ts`: pass 0, fail 8, each an assertion failure on the line.

| Item | Proof | Result |
|---|---|---|
| 1 | github-ship.test.ts, describe `T0-TIMEOUT-BASE-SYNC-EFFECTS` in the T0-TIMEOUT-BASE-SYNC block, two "acceptance 1" subtests | pass (RED on main) |
| 2 | same block, two "acceptance 2" subtests | pass (RED on main) |
| 3 | T0-BASE-SYNC-CHANGELOG block, "T0-TIMEOUT-BASE-SYNC-EFFECTS acceptance 3" | pass (RED on main) |
| 4 | same block, three "T0-TIMEOUT-BASE-SYNC-EFFECTS acceptance 4" subtests | pass (RED on main) |
| 5 | every other DoD test, no line changed | pass |
| 6 | changelog.d/T0-TIMEOUT-BASE-SYNC-EFFECTS.md; changelog-fragments.test.ts in DoD | pass |

Guard sweep (each guard made `if (<x>.timedOut && false)`, github-ship.test.ts run whole, then the file written back):
- G1 `merge.timedOut`: both acceptance 1 rows fail.
- G2 `abort.timedOut`: both acceptance 2 rows fail.
- G3 `diff3.timedOut`: the acceptance 3 row fails.
- G4 `add.timedOut`: the acceptance 4 add row fails.
- G5 `commit.timedOut`: both acceptance 4 merge-commit rows fail.

Budget: 73 of 90 (github-ship.ts 19, github-ship.test.ts 53, changelog 1).

DoD (session run on Windows, main 5dd43b42 + this change): typecheck clean; exit 0; tests 195, pass 195, fail 0, skipped 0.
