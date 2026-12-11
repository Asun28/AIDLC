---
id: T0-TIMEOUT-BASE-SYNC
title: "A git read of the ship's base sync or CHANGELOG merge that timed out ends the sync as a failed read, whatever its exit code"
status: merged
branch: T0-TIMEOUT-BASE-SYNC
worktree: D:\wt\AIDLC\T0-TIMEOUT-BASE-SYNC
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/github-ship.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-TIMEOUT-BASE-SYNC.md
  - specs/tasks/T0-TIMEOUT-BASE-SYNC.md
dod_command: npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-account.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/t0-flow.test.ts tests/surface/budget-doc.test.ts tests/surface/doc-claims.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/pr-template.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the fetch of the base, the `git symbolic-ref --quiet HEAD` of the main checkout, the `rev-parse` of the base or `merge-tree` times out, the base sync shall end with `[SHIP-BASE-SYNC-FAIL] git <its arguments> timed out after 60000 ms`, with no later git call, whatever its exit code and output.
  - R2. When the `MERGE_HEAD` read after the conflict merge times out, the base sync shall end with `[SHIP-BASE-SYNC-FAIL]` naming that read, its timeout, that the worktree may still carry the merge and `git merge --abort`, whatever its exit code.
  - R3. When the unmerged-path listing of the CHANGELOG merge times out, the base sync shall end with `[SHIP-BASE-SYNC-FAIL]` naming that listing and its timeout, with no diff3 checkout or file write, whatever its exit code and output.
  - R4. When the read-back of the committed CHANGELOG merge times out, the base sync shall end with `[SHIP-BASE-SYNC-COMMITTED]` naming that read and its timeout, whatever its exit code and output.
  - R5. When no read of R1 to R4 times out, the base sync shall handle it as on main.
  - R6. `docs/OPERATIONS.md`, Base sync, shall state that a timed-out base-sync read, whatever its exit code, gives (a) `[SHIP-BASE-SYNC-FAIL]` naming the read and its 60000 ms bound, or (b) `[SHIP-BASE-SYNC-COMMITTED]` for the merge read-back.
  - R7. `changelog.d/T0-TIMEOUT-BASE-SYNC.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/github-ship.test.ts`, new describe block `T0-TIMEOUT-BASE-SYNC`, one subtest per row. Timed out in remote mode: the fetch (exit 0), the base `rev-parse` (exit 0, an oid), `merge-tree` (exit 0, a tree), `merge-tree` (exit 1, `CONFLICT_TREE`); in local mode: `symbolic-ref` (exit 0, `refs/heads/main`). Each: `merge-failed`, the whole R1 line, no later git call. RED on main. [R1] [dod arm 2]
  - 2. Same block. After the conflict merge, the `MERGE_HEAD` read times out with exit 0 and an oid, or with exit 1. Each: the whole R2 line, no `CONFLICT` line, no later call. RED on main. [R2] [dod arm 2]
  - 3. The T0-BASE-SYNC-CHANGELOG block. The unmerged listing times out with exit 0 and prints `CHANGELOG.md`: the whole R3 line, no diff3 call. The read-back times out with exit 0 and prints a sha: the whole R4 line. RED on main. [R3] [R4] [dod arm 2]
  - 4. The `FETCH` row `{ exitCode: 1, timedOut: true, stderr: 'x' }` at `github-ship.test.ts:1917` expects the R1 line of the fetch; no other line of it changes. Every other test of the DoD files passes with no line changed. [R1] [R5] [dod arm 2]
  - 5. Doc text (reviewer-verified against the diff). `docs/OPERATIONS.md` makes statements (a) and (b) of R6. [R6]
  - 6. The fragment of R7 states the deliverable (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
depends_on: [T0-TIMEOUT-SHIP-READS]
budget: 80
tdd: true
diagnosis:
  root_cause: "`baseSync` and `mergeChangelog` (src/delivery/github-ship.ts:682-790) read each git receipt's exit code and never `timedOut`. A timed-out read with exit 0 is taken as an answer, and a timed-out `merge-tree` with exit 1 as a conflict."
  same_class: "The git effects of the sync (conflict merge, abort, diff3 checkout, add, commit) stay as on main. The other reads of issue 826 are card T0-TIMEOUT-SHIP-READS."
sweep: "git grep at main 429b550a. github-ship.ts: `baseSync` :682; fetch :690 through `retrying(3)`, which returns a timed-out call at once (:369); `symbolic-ref` :694; base `rev-parse` :698; `merge-tree` :701; `MERGE_HEAD` :714; unmerged listing :738; read-back :786. Pins in github-ship.test.ts: :1064-1078, :1148-1190, :1902-1906, :1917, :1287-1296, block :1351. Docs: OPERATIONS.md:849."
non_goals:
  - "a timed-out git effect of the sync: as on main; a follow-up issue"
  - "a repeat of a timed-out read, or another bound: none"
hygiene: "Issue 826, card 2 of 2; after T0-TIMEOUT-SHIP-READS, which changes the same three files. Fifteen newest lessons of docs/LESSONS.md checked on 2026-12-07: whole lines and one subtest per RED row (model T0-SHIP-READ-TIMEOUTS); read new regexes back byte by byte (T0-GATE-LINE-SHIP, T0-MERGE-TOKEN-ONE); wait for the DoD exit (T0-TEMP-CHECKOUT-REPRO); check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL); the rest do not apply. No new module or export. No verify-card-run-writes file; no busy file. Estimate: github-ship.ts 24, test 44, docs 2, changelog 1; 71."
doc_sync: docs/OPERATIONS.md
---

# T0-TIMEOUT-BASE-SYNC

From issue 826, card 2 of 2.

## Deliverable
A git read of the base sync or of the CHANGELOG merge that timed out ends the ship as a failed read, whatever its exit code.

## The lines
- R1, for example: `[SHIP-BASE-SYNC-FAIL] git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main timed out after 60000 ms`.
- R2: `[SHIP-BASE-SYNC-FAIL] git rev-parse --verify --quiet MERGE_HEAD timed out after 60000 ms after the conflict merge; the index and worktree <wt> may still carry the merge, HEAD <head> unchanged: run git merge --abort by hand before the next ship when a merge is in progress`.
- R3: `[SHIP-BASE-SYNC-FAIL] listing the unmerged paths timed out after 60000 ms in <wt>; the merge is left in <wt> for the merge-conflicts skill, HEAD <head> unchanged`.
- R4: `[SHIP-BASE-SYNC-COMMITTED] the CHANGELOG.md merge is committed in <wt> but its commit could not be read back (timed out after 60000 ms); the merge is the HEAD of that worktree`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-account.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/t0-flow.test.ts tests/surface/budget-doc.test.ts tests/surface/doc-claims.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/pr-template.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the nine timed-out rows of items 1 to 3 fail on main and pass after; every other DoD test passes, the row of item 4 with its new line.
