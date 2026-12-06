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

## PR summary

### What
The GitHub ship base sync now ends at a git read that timed out. This holds whatever the exit code and output. Example: a fetch killed with exit 0 now gives `[SHIP-BASE-SYNC-FAIL] git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main timed out after 60000 ms`, where before the sync went on.

### Why / Intent
Issue 826, part 2: the base sync read only the exit code of each read. A killed read with exit 0 counted as an answer, and a killed `merge-tree` with exit 1 counted as a conflict. We did not change the git effects of the sync (merge, abort, diff3 checkout, add, commit); they stay as before.

### How / Behaviour
`baseSync` checks `timedOut` on the fetch, the `symbolic-ref` of the main checkout, the base `rev-parse`, `merge-tree` and the `MERGE_HEAD` read, before it reads the exit code. `mergeChangelog` does the same for the unmerged listing and the read-back of the merge commit. Each check returns the failure line and makes no later call.

### System impact
CLI/API/state compatibility: No command, option, configuration key or stored record changes. A timed-out fetch with exit 1 now names the command and its bound in place of `fetch of origin/main failed: <stderr>`.
Performance and resource lifetime: No new process, file or wait. A timed-out fetch is still not repeated.
Concurrency and locking: Not applicable: the change adds no lock and no shared state.

### Security
Permissions and trust boundaries: Not applicable: no new path, permission or command.
Untrusted input: The output of a timed-out read is no longer parsed. The failure line holds the command arguments, flattened and encoded as before.
Secrets and personal data: Not applicable: the lines hold the command arguments and the worktree path, as before.
Dependency changes: Not applicable: no package changes.

### Tests and review
Nine new subtests time out one read each, with exit 0 and plausible output or with exit 1. Each compares the whole failure line and checks that no later call is made. One existing row now expects the new fetch line.
Failure cases: a fetch, a base oid, a clean tree, a conflict tree, `refs/heads/main`, a `MERGE_HEAD` oid, a `MERGE_HEAD` exit 1, a listing of `CHANGELOG.md` and a merge sha.
Evidence and verification limits: The card DoD ran on Windows; see Attempt evidence. The full suite runs in CI only.

### Risk
Low: each changed read now ends as an existing failed read of the sync ends, with `merge-failed`.
Failure and detection: A missing guard would show as a sync that goes on after a timed-out read; the new tests fail on it.
Rollback and state recovery: Revert the commit. The change leaves no stored state.

### Ownership
Card T0-TIMEOUT-BASE-SYNC, goal g-20261206224253-979f32, issue 826.

### Docs
`docs/OPERATIONS.md`, Base sync, and `changelog.d/T0-TIMEOUT-BASE-SYNC.md`.

## Attempt evidence

Sites checked on main 228176ba: `baseSync` moved from :682 to :681 (the T0-TIMEOUT-SHIP-READS merge); fetch :689, `symbolic-ref` :693, base `rev-parse` :697, `merge-tree` :700, `MERGE_HEAD` :713, unmerged listing :737, read-back :785. The fetch still goes through `retrying(3)`, which returns a timed-out call at once. The pinned row is at github-ship.test.ts:1918 (was :1917). OPERATIONS.md Base sync is still :849.

RED receipt: commit eebdd34e (tests only, main code), `node --test --test-name-pattern "T0-TIMEOUT-BASE-SYNC|acceptance 4: exit 0 or 127" tests/infra/github-ship.test.ts`: tests 10, pass 0, fail 10, each an assertion failure (the nine new rows and the changed item 4 row). Complete TAP below.

| Item | Proof | Result |
|---|---|---|
| 1 | github-ship.test.ts, T0-TIMEOUT-BASE-SYNC block, five "acceptance 1" subtests | pass (RED on main) |
| 2 | same block, two "acceptance 2" subtests | pass (RED on main) |
| 3 | T0-BASE-SYNC-CHANGELOG block, two "T0-TIMEOUT-BASE-SYNC acceptance 3" subtests | pass (RED on main) |
| 4 | T0-SHIP-CALL-RETRY "acceptance 4" FETCH row expects the R1 fetch line; every other DoD test unchanged | pass |
| 5 | docs/OPERATIONS.md:849, last sentence of Base sync | reviewer |
| 6 | changelog.d/T0-TIMEOUT-BASE-SYNC.md; changelog-fragments.test.ts in DoD | pass |

Guard sweep (each guard replaced by `if (false) return`, github-ship.test.ts run on the card rows, then restored):
- G1 `fetch.timedOut`: acceptance 1 fetch row and the item 4 FETCH row fail.
- G2 `checkout.timedOut`: acceptance 1 symbolic-ref row fails.
- G3 `resolve.timedOut`: acceptance 1 rev-parse row fails.
- G4 `test.timedOut`: both acceptance 1 merge-tree rows fail.
- G5 `mergeHead.timedOut`: both acceptance 2 rows fail.
- G6 `unmerged.timedOut`: acceptance 3 listing row fails.
- G7 `sha.timedOut`: acceptance 3 read-back row fails.

Budget: 79 of 80 (github-ship.ts 25, github-ship.test.ts 51, OPERATIONS.md 2, changelog 1).

DoD (session run on Windows, main 228176ba + this change, TEMP default): typecheck clean; exit 0; tests 528, pass 528, fail 0, skipped 0; 239 s including typecheck.

RED TAP (complete):

```text
TAP version 13
# Subtest: GitHubShipPath base sync of CHANGELOG entries (T0-BASE-SYNC-CHANGELOG)
    # Subtest: T0-TIMEOUT-BASE-SYNC acceptance 3: an unmerged listing that timed out with exit 0 and printed CHANGELOG.md ends with the whole R3 line and no diff3 checkout [R3]
    not ok 1 - T0-TIMEOUT-BASE-SYNC acceptance 3: an unmerged listing that timed out with exit 0 and printed CHANGELOG.md ends with the whole R3 line and no diff3 checkout [R3]
      ---
      duration_ms: 18.2716
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:1665:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   '',
        +   true
        -   '[SHIP-BASE-SYNC-FAIL] listing the unmerged paths timed out after 60000 ms in C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-Th01X7\\wt\\T1-A; the merge is left in C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-Th01X7\\wt\\T1-A for the merge-conflicts skill, HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa unchanged',
        -   false
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: '[SHIP-BASE-SYNC-FAIL] listing the unmerged paths timed out after 60000 ms in C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-Th01X7\\wt\\T1-A; the merge is left in C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-Th01X7\\wt\\T1-A for the merge-conflicts skill, HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa unchanged'
        1: false
      actual:
        0: ''
        1: true
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-BASE-SYNC/tests/infra/github-ship.test.ts:1667:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: T0-TIMEOUT-BASE-SYNC acceptance 3: a read-back that timed out with exit 0 and printed a sha ends with the whole R4 line [R4]
    not ok 2 - T0-TIMEOUT-BASE-SYNC acceptance 3: a read-back that timed out with exit 0 and printed a sha ends with the whole R4 line [R4]
      ---
      duration_ms: 7.701
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:1670:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        + actual - expected
        
        + "[SHIP-BASE-SYNC-MERGED] refs/remotes/origin/main conflicted with HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa only in entries both sides added to the Unreleased section of CHANGELOG.md; merged by keeping both, the card's first, as cccccccccccccccccccccccccccccccccccccccc: a new candidate, not shipped; run the DoD on it and record it as the next attempt"
        - '[SHIP-BASE-SYNC-COMMITTED] the CHANGELOG.md merge is committed in C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-PhMVO4\\wt\\T1-A but its commit could not be read back (timed out after 60000 ms); the merge is the HEAD of that worktree'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: '[SHIP-BASE-SYNC-COMMITTED] the CHANGELOG.md merge is committed in C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-PhMVO4\\wt\\T1-A but its commit could not be read back (timed out after 60000 ms); the merge is the HEAD of that worktree'
      actual: "[SHIP-BASE-SYNC-MERGED] refs/remotes/origin/main conflicted with HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa only in entries both sides added to the Unreleased section of CHANGELOG.md; merged by keeping both, the card's first, as cccccccccccccccccccccccccccccccccccccccc: a new candidate, not shipped; run the DoD on it and record it as the next attempt"
      operator: 'strictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-BASE-SYNC/tests/infra/github-ship.test.ts:1672:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 11)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    1..2
not ok 1 - GitHubShipPath base sync of CHANGELOG entries (T0-BASE-SYNC-CHANGELOG)
  ---
  duration_ms: 30.7189
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:1354:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: GitHubShipPath repeats a failed fetch, PR listing, push or view after the merge (T0-SHIP-CALL-RETRY)
    # Subtest: acceptance 4: exit 0 or 127, a time-out, no exit code and every other call are made once, with no wait, and the ship ends there as on main [R2]
    not ok 1 - acceptance 4: exit 0 or 127, a time-out, no exit code and every other call are made once, with no wait, and the ship ends there as on main [R2]
      ---
      duration_ms: 20.1791
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:1924:3'
      failureType: 'testCodeFailure'
      error: 'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main {"exitCode":1,"timedOut":true,"stderr":"x"}: ["merge-failed","[SHIP-BASE-SYNC-FAIL] fetch of origin/main failed: x"]'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-BASE-SYNC/tests/infra/github-ship.test.ts:1947:19)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    1..1
not ok 2 - GitHubShipPath repeats a failed fetch, PR listing, push or view after the merge (T0-SHIP-CALL-RETRY)
  ---
  duration_ms: 26.9849
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:1847:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: GitHubShipPath ends the base sync at a timed-out read, whatever its exit code (T0-TIMEOUT-BASE-SYNC)
    # Subtest: acceptance 1: the fetch (exit 0) timed out in remote mode ends with merge-failed, the whole R1 line and no later call [R1]
    not ok 1 - acceptance 1: the fetch (exit 0) timed out in remote mode ends with merge-failed, the whole R1 line and no later call [R1]
      ---
      duration_ms: 7.9301
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:2281:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'merged',
        +   undefined,
        +   'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
        -   'merge-failed',
        -   '[SHIP-BASE-SYNC-FAIL] git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main timed out after 60000 ms',
        -   'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'merge-failed'
        1: '[SHIP-BASE-SYNC-FAIL] git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main timed out after 60000 ms'
        2: 'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main'
      actual:
        0: 'merged'
        2: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-BASE-SYNC/tests/infra/github-ship.test.ts:2283:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: acceptance 1: the base rev-parse (exit 0, an oid) timed out in remote mode ends with merge-failed, the whole R1 line and no later call [R1]
    not ok 2 - acceptance 1: the base rev-parse (exit 0, an oid) timed out in remote mode ends with merge-failed, the whole R1 line and no later call [R1]
      ---
      duration_ms: 6.4412
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:2281:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'merged',
        +   undefined,
        +   'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
        -   'merge-failed',
        -   '[SHIP-BASE-SYNC-FAIL] git rev-parse --verify --quiet refs/remotes/origin/main^{commit} timed out after 60000 ms',
        -   'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'merge-failed'
        1: '[SHIP-BASE-SYNC-FAIL] git rev-parse --verify --quiet refs/remotes/origin/main^{commit} timed out after 60000 ms'
        2: 'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}'
      actual:
        0: 'merged'
        2: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-BASE-SYNC/tests/infra/github-ship.test.ts:2283:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 1: merge-tree (exit 0, a tree) timed out in remote mode ends with merge-failed, the whole R1 line and no later call [R1]
    not ok 3 - acceptance 1: merge-tree (exit 0, a tree) timed out in remote mode ends with merge-failed, the whole R1 line and no later call [R1]
      ---
      duration_ms: 6.361
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:2281:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'merged',
        +   undefined,
        +   'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
        -   'merge-failed',
        -   '[SHIP-BASE-SYNC-FAIL] git merge-tree --write-tree HEAD refs/remotes/origin/main timed out after 60000 ms',
        -   'git merge-tree --write-tree HEAD refs/remotes/origin/main'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'merge-failed'
        1: '[SHIP-BASE-SYNC-FAIL] git merge-tree --write-tree HEAD refs/remotes/origin/main timed out after 60000 ms'
        2: 'git merge-tree --write-tree HEAD refs/remotes/origin/main'
      actual:
        0: 'merged'
        2: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-BASE-SYNC/tests/infra/github-ship.test.ts:2283:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 1: merge-tree (exit 1, a conflict tree) timed out in remote mode ends with merge-failed, the whole R1 line and no later call [R1]
    not ok 4 - acceptance 1: merge-tree (exit 1, a conflict tree) timed out in remote mode ends with merge-failed, the whole R1 line and no later call [R1]
      ---
      duration_ms: 4.6373
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:2281:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
            'merge-failed',
        +   '[SHIP-BASE-SYNC-FAIL] merge exit 127: scripted runner: no entry for "git merge --no-ff --no-commit refs/remotes/origin/main"; the index and worktree C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-enGNyD\\wt\\T1-A still carry the merge, HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa unchanged: run git merge --abort by hand before the next ship',
        +   'git rev-parse --verify --quiet MERGE_HEAD'
        -   '[SHIP-BASE-SYNC-FAIL] git merge-tree --write-tree HEAD refs/remotes/origin/main timed out after 60000 ms',
        -   'git merge-tree --write-tree HEAD refs/remotes/origin/main'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'merge-failed'
        1: '[SHIP-BASE-SYNC-FAIL] git merge-tree --write-tree HEAD refs/remotes/origin/main timed out after 60000 ms'
        2: 'git merge-tree --write-tree HEAD refs/remotes/origin/main'
      actual:
        0: 'merge-failed'
        1: '[SHIP-BASE-SYNC-FAIL] merge exit 127: scripted runner: no entry for "git merge --no-ff --no-commit refs/remotes/origin/main"; the index and worktree C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-enGNyD\\wt\\T1-A still carry the merge, HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa unchanged: run git merge --abort by hand before the next ship'
        2: 'git rev-parse --verify --quiet MERGE_HEAD'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-BASE-SYNC/tests/infra/github-ship.test.ts:2283:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 1: symbolic-ref of the main checkout (exit 0, refs/heads/main) timed out in local mode ends with merge-failed, the whole R1 line and no later call [R1]
    not ok 5 - acceptance 1: symbolic-ref of the main checkout (exit 0, refs/heads/main) timed out in local mode ends with merge-failed, the whole R1 line and no later call [R1]
      ---
      duration_ms: 5.719
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:2281:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
            'merge-failed',
        +   '[SHIP-LOCAL-MERGE-FAIL] scripted runner: no entry for "git merge --no-ff --no-edit T1-A"',
        +   'git merge --no-ff --no-edit T1-A'
        -   '[SHIP-BASE-SYNC-FAIL] git symbolic-ref --quiet HEAD timed out after 60000 ms',
        -   'git symbolic-ref --quiet HEAD'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'merge-failed'
        1: '[SHIP-BASE-SYNC-FAIL] git symbolic-ref --quiet HEAD timed out after 60000 ms'
        2: 'git symbolic-ref --quiet HEAD'
      actual:
        0: 'merge-failed'
        1: '[SHIP-LOCAL-MERGE-FAIL] scripted runner: no entry for "git merge --no-ff --no-edit T1-A"'
        2: 'git merge --no-ff --no-edit T1-A'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-BASE-SYNC/tests/infra/github-ship.test.ts:2283:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 2: a MERGE_HEAD read after the conflict merge that timed out with exit 0 and an oid ends with the whole R2 line, no CONFLICT line and no later call [R2]
    not ok 6 - acceptance 2: a MERGE_HEAD read after the conflict merge that timed out with exit 0 and an oid ends with the whole R2 line, no CONFLICT line and no later call [R2]
      ---
      duration_ms: 4.4181
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:2287:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   '[SHIP-BASE-SYNC-CONFLICT] refs/remotes/origin/main conflicts with HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa in CHANGELOG.md; the merge is left in C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-WAJmAP\\wt\\T1-A for the merge-conflicts skill',
        +   true,
        +   'git diff --name-only --diff-filter=U -z'
        -   '[SHIP-BASE-SYNC-FAIL] git rev-parse --verify --quiet MERGE_HEAD timed out after 60000 ms after the conflict merge; the index and worktree C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-WAJmAP\\wt\\T1-A may still carry the merge, HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa unchanged: run git merge --abort by hand before the next ship when a merge is in progress',
        -   false,
        -   'git rev-parse --verify --quiet MERGE_HEAD'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: '[SHIP-BASE-SYNC-FAIL] git rev-parse --verify --quiet MERGE_HEAD timed out after 60000 ms after the conflict merge; the index and worktree C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-WAJmAP\\wt\\T1-A may still carry the merge, HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa unchanged: run git merge --abort by hand before the next ship when a merge is in progress'
        1: false
        2: 'git rev-parse --verify --quiet MERGE_HEAD'
      actual:
        0: '[SHIP-BASE-SYNC-CONFLICT] refs/remotes/origin/main conflicts with HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa in CHANGELOG.md; the merge is left in C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-WAJmAP\\wt\\T1-A for the merge-conflicts skill'
        1: true
        2: 'git diff --name-only --diff-filter=U -z'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-BASE-SYNC/tests/infra/github-ship.test.ts:2290:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 2: a MERGE_HEAD read after the conflict merge that timed out with exit 1 ends with the whole R2 line, no CONFLICT line and no later call [R2]
    not ok 7 - acceptance 2: a MERGE_HEAD read after the conflict merge that timed out with exit 1 ends with the whole R2 line, no CONFLICT line and no later call [R2]
      ---
      duration_ms: 4.0462
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:2287:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   '[SHIP-BASE-SYNC-FAIL] merge exit 1: Auto-merging CHANGELOG.md | CONFLICT (content): Merge conflict in CHANGELOG.md | Automatic merge failed; fix conflicts and then commit the result.',
        -   '[SHIP-BASE-SYNC-FAIL] git rev-parse --verify --quiet MERGE_HEAD timed out after 60000 ms after the conflict merge; the index and worktree C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-89Fe4J\\wt\\T1-A may still carry the merge, HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa unchanged: run git merge --abort by hand before the next ship when a merge is in progress',
            false,
            'git rev-parse --verify --quiet MERGE_HEAD'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: '[SHIP-BASE-SYNC-FAIL] git rev-parse --verify --quiet MERGE_HEAD timed out after 60000 ms after the conflict merge; the index and worktree C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-ghship-89Fe4J\\wt\\T1-A may still carry the merge, HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa unchanged: run git merge --abort by hand before the next ship when a merge is in progress'
        1: false
        2: 'git rev-parse --verify --quiet MERGE_HEAD'
      actual:
        0: '[SHIP-BASE-SYNC-FAIL] merge exit 1: Auto-merging CHANGELOG.md | CONFLICT (content): Merge conflict in CHANGELOG.md | Automatic merge failed; fix conflicts and then commit the result.'
        1: false
        2: 'git rev-parse --verify --quiet MERGE_HEAD'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-BASE-SYNC/tests/infra/github-ship.test.ts:2290:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..7
not ok 3 - GitHubShipPath ends the base sync at a timed-out read, whatever its exit code (T0-TIMEOUT-BASE-SYNC)
  ---
  duration_ms: 51.3617
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-BASE-SYNC\\tests\\infra\\github-ship.test.ts:2256:1'
  failureType: 'subtestsFailed'
  error: '7 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..3
# tests 10
# suites 3
# pass 0
# fail 10
# cancelled 0
# skipped 0
# todo 0
# duration_ms 788.4457
```
