---
id: T0-TIMEOUT-PROBES-GIT
title: "A timed-out read of `noHookOptions` or of ten `GitProbe` methods outside `must` is a failed read of that method, whatever its exit code"
status: merged
branch: T0-TIMEOUT-PROBES-GIT
worktree: D:\wt\AIDLC\T0-TIMEOUT-PROBES-GIT
allow_paths:
  - src/probes/git.ts
  - src/probes/base-sync.ts
  - tests/infra/git.test.ts
  - tests/infra/base-sync.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-TIMEOUT-PROBES-GIT.md
  - specs/tasks/T0-TIMEOUT-PROBES-GIT.md
dod_command: npm run typecheck && node --test tests/infra/git.test.ts tests/infra/base-sync.test.ts tests/infra/git-drift.test.ts tests/surface/card-impact.test.ts tests/surface/lesson-match.test.ts tests/surface/review-bench.test.ts tests/surface/verifier.test.ts tests/scenarios/t0-flow.test.ts tests/infra/exec.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/stray-processes.test.ts tests/surface/module-map.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the `git config` read of `noHookOptions` times out, `noHookOptions` shall throw an Error whose message starts `git config failed (timed out)`, whatever its exit code and output.
  - R2. When the git read of `commitOf`, `divergence` or `changedPaths` times out, the method shall throw `GitProbeError` with that receipt, whatever its exit code and output.
  - R3. When the git read of `contains`, `objectType`, `treeOf`, `lastCommitOf` or `changedBetween` times out, the method shall return undefined, whatever its exit code and output.
  - R4. When the git read of `commitFiles` times out, `commitFiles` shall return no commits, whatever its exit code and output.
  - R5. When a git read of `userIdentity` times out, `userIdentity` shall return undefined and make no later git call, whatever its exit code and output.
  - R6. When `baseSyncReport` catches a `GitProbeError` whose receipt timed out, it shall return `UNREADABLE: git <command> failed (UNREADABLE)`, whatever the exit code.
  - R7. When none of these reads times out, `noHookOptions`, the `GitProbe` methods of R2 to R5 and `baseSyncReport` shall behave as on main.
  - R8. `docs/ARCHITECTURE.md`, the `src/probes/` paragraph, shall state that (a) a timed-out read of `noHookOptions` or a `GitProbe` method of R2 to R5 fails as a failed read, and (b) `resolveBase`, `removeWorktree`, `removeTemporaryCheckout` and `fetchBase` callers still read exit codes alone.
  - R9. `changelog.d/T0-TIMEOUT-PROBES-GIT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/git.test.ts`, new describe block `T0-TIMEOUT-PROBES-GIT`, one subtest per row, each read timed out with stderr `killed`. Rows: `commitOf` with exit 0 and an oid, and with exit 1; `divergence` with exit 0 and `2\t3`; `changedPaths` with exit 0 and `a.ts\0`. Each throws `GitProbeError` holding that receipt, its message ending `failed (timed out): killed`. RED on main. [R2] [dod arm 2]
  - 2. Same block. The `git config` read of `noHookOptions` times out with exit 1, and with exit 0 and `hook.x.event\0`. Each throws an Error whose message starts `git config failed (timed out)`. RED on main. [R1] [dod arm 2]
  - 3. Same block, exit 0 unless named. `contains` (exit 0 and exit 1), `objectType` with `commit`, `treeOf` and `lastCommitOf` with an oid, and `changedBetween` with `a.ts\0` each return undefined. `commitFiles` with one commit record returns `[]`. RED on main. [R3] [R4] [dod arm 2]
  - 4. Same block. `user.email` times out with exit 0 and an address, and with exit 1 while `user.name` answers. In each row `userIdentity` returns undefined after one git call. RED on main. [R5] [dod arm 2]
  - 5. `tests/infra/base-sync.test.ts`, two rows in the `cases` table of T0-DOCTOR-BASE-SYNC acceptance 2. `rev-parse` times out with exit 0 and an oid: `UNREADABLE: git rev-parse failed (UNREADABLE)`. `rev-list` times out with exit 0 and `0\t0`: `UNREADABLE: git rev-list failed (UNREADABLE)`. RED on main. [R6] [dod arm 2]
  - 6. Every other test of the DoD files passes with no line changed, among them `git.test.ts:65-144`, `base-sync.test.ts:149-155` and the T0-PROBE-STOP-TEXT tests of `t0-flow.test.ts`. [R7] [dod arm 2]
  - 7. Doc text (reviewer-verified against the diff): `docs/ARCHITECTURE.md` makes statements (a) and (b) of R8. `exec.test.ts`, `exec-sync-tree.test.ts` and `stray-processes.test.ts` pin other sentences of that paragraph and pass. [R8] [dod arm 2]
  - 8. The fragment of R9 states the deliverable (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R9] [dod arm 2]
depends_on: []
budget: 105
tdd: true
diagnosis:
  root_cause: "The `GitProbe` methods that call `this.git` directly read the exit code and never `timedOut` (src/probes/git.ts:161-264, :277, :290). `noHookOptions` (:46-47) reads a timed-out exit 1 as no hook keys. A killed read with exit 0 and plausible output is parsed as an answer."
  same_class: "T0-TIMEOUT-SHIP-READS made `must` throw on a timed-out receipt. `resolveBase`, `fetchBase`, `removeWorktree` and `removeTemporaryCheckout` stay as on main (non_goals). `GhProbe.json`: card T0-TIMEOUT-PROBES-GH."
sweep: "git grep at main 5882b793. src/probes/git.ts: `noHookOptions` :45-52 (read :46, check :47); `removeTemporaryCheckout` :70-80; `removeWorktree` :135-139; `userIdentity` :159-166; `resolveBase` :197-209; `fetchBase` :211-214; `commitOf` :217-223; `divergence` :226-232; `contains` :235-238; `objectType` :241, `treeOf` :246 and `lastCommitOf` :251 through `answer` :262-265; `changedBetween` :256-260; `changedPaths` :275-280; `commitFiles` :286-299. Callers: `noHookOptions` git.ts:112, review/bench.ts:735; `userIdentity` cli/main.ts:255; `resolveBase` cli/main.ts:1173, :1898; `commitOf`, `divergence` probes/base-sync.ts:43-52, whose `unreadable` :65-67 reads the exit code; `contains`, `objectType`, `treeOf` audit/verifier.ts:244-246, loop/card-runner.ts:3587, :3929-3930; `lastCommitOf`, `changedBetween` cli/main.ts:1174; `commitFiles` card-runner.ts:2593, review/bench.ts:402; `changedPaths` no src caller; `fetchBase` card-runner.ts:3586, :3928. Docs: ARCHITECTURE.md:22."
non_goals:
  - "`resolveBase`: the audit caller (cli/main.ts:1898) replaces no answer with the configured base name, which git may resolve to the local branch, so a timed-out read needs a caller decision; a follow-up issue"
  - "`fetchBase`: it returns its receipt, and its callers in card-runner.ts (a busy file) read the exit code alone; a follow-up issue"
  - "`removeWorktree` (an effect with a 300 s bound) and the worktree listing of `removeTemporaryCheckout`: still judged by the exit code; a follow-up issue"
  - "the `GhProbe.json` reads: card T0-TIMEOUT-PROBES-GH"
  - "the `GitProbeError` message, a repeat of a timed-out read, or another bound: as on main"
hygiene: "Issue 853, card 1 of 2; T0-TIMEOUT-PROBES-GH follows. Fifteen newest lessons of docs/LESSONS.md checked on 2026-12-07. Bind receipt literals to a const before a typed parameter (T0-LEASE-RULES-CORE). Guard-sweep each new check on a row its mutant reaches (T0-JOURNAL-PAYLOAD-AUDIT). t0-flow.test.ts pins the `GitProbeError` text (T0-TIMEOUT-SHIP-READS). Pass String.replace a function in any script (T0-CONFIG-DEFAULTS-ONE). Wait for the DoD exit, check `loopDod.timedOut` and cite the loop-run time (T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). The rest do not apply. DoD tests on main 5882b793, without typecheck: 168 s, 416 tests, 0 fail. No new module or export; no whole-directory scan. removed-surface.test.ts pins no sentence of the two src files. No verify-card-run-writes file. No busy file is edited; card-runner.ts and review/bench.ts call changed methods. Estimate: git.ts 27 (nine checks, four doc comments), base-sync.ts 4, git.test.ts 50, base-sync.test.ts 2, ARCHITECTURE.md 2, changelog 1; 86."
doc_sync: docs/ARCHITECTURE.md
---

# T0-TIMEOUT-PROBES-GIT

From issue 853, group 1. Card 1 of 2.

## Deliverable
Timed-out reads of `noHookOptions` and of the `GitProbe` methods of R2 to R5 fail as each method fails, whatever the exit code.

## Design
Each in-scope read checks `timedOut` before its exit code. A method that throws on a failed read throws `GitProbeError`. A method that answers undefined or `[]` on a failed read does so, with no later call. `baseSyncReport` reads `timedOut` before the exit code, as the claims `gitErrorCode` does.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/git.test.ts tests/infra/base-sync.test.ts tests/infra/git-drift.test.ts tests/surface/card-impact.test.ts tests/surface/lesson-match.test.ts tests/surface/review-bench.test.ts tests/surface/verifier.test.ts tests/scenarios/t0-flow.test.ts tests/infra/exec.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/stray-processes.test.ts tests/surface/module-map.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the rows of items 1 to 5 fail on main and pass after; every other DoD test passes with no line changed.

## PR summary

### What
A timed-out git read of `noHookOptions` or of ten `GitProbe` methods now fails as a failed read of that method. This holds whatever the exit code and output. Doctor `baseSync` reads such a read as `UNREADABLE`.

### Why / Intent
Issue 853, card 1 of 2: a killed read with exit 0 and plausible output was trusted as an answer. A killed `git config` read with exit 1 meant "no hook keys". `GhProbe.json` follows in card T0-TIMEOUT-PROBES-GH.

### How / Behaviour
Each in-scope read checks `timedOut` before its exit code, mostly through the existing `ok` helper of `exec.ts`. `commitOf`, `divergence` and `changedPaths` throw `GitProbeError`. `contains`, `objectType`, `treeOf`, `lastCommitOf` and `changedBetween` return undefined, `commitFiles` returns no commits, and `userIdentity` returns undefined with no second call. `noHookOptions` throws `git config failed (timed out)`.

### System impact
CLI/API/state compatibility: No command, option, configuration key or stored record changes. A read that did not time out behaves as before.
Performance and resource lifetime: No new process, file or wait. A timed-out read is not repeated.
Concurrency and locking: Not applicable: the change adds no lock and no shared state.

### Security
Permissions and trust boundaries: Not applicable: no new path, permission or command.
Untrusted input: The output of a timed-out git read is no longer parsed.
Secrets and personal data: Not applicable: `baseSync` still prints no git text.
Dependency changes: Not applicable: no package changes.

### Tests and review
Seventeen new subtests time out a read with stderr `killed`, most with exit 0 and plausible output. Fifteen are in `git.test.ts` and two in `base-sync.test.ts`. A guard sweep loosened each new check; each loosened form failed a named test.
Evidence and verification limits: The DoD ran on Windows with scripted runners only; see Attempt evidence. The full suite runs in CI only.

### Risk
Low: each changed read now ends as an existing failed read of that method ends.
Failure and detection: A missing guard would show as an answer from a killed read; the new tests fail on it.
Rollback and state recovery: Revert the commit. The change leaves no stored state.

### Ownership
Card T0-TIMEOUT-PROBES-GIT, goal g-20261207011436-c47772, issue 853.

### Docs
`docs/ARCHITECTURE.md`, the `src/probes/` paragraph, and `changelog.d/T0-TIMEOUT-PROBES-GIT.md`.

## Attempt evidence

Sites checked on main 39e4693c: every line of `sweep` holds (git.ts :45-52, :159-166, :197-214, :217-299; base-sync.ts :43-52, :65-67; ARCHITECTURE.md :22). No site moved.

RED receipt: commit e0a57373 (tests only, main code), `node --test --test-name-pattern "T0-TIMEOUT-PROBES-GIT" tests/infra/git.test.ts tests/infra/base-sync.test.ts`: tests 17, pass 0, fail 17, each an assertion failure (`Missing expected exception.` or a wrong value). Complete TAP below.

| Item | Proof | Result |
|---|---|---|
| 1 | git.test.ts, T0-TIMEOUT-PROBES-GIT block, four "acceptance 1" rows | pass (RED on main) |
| 2 | same block, two "acceptance 2" rows | pass (RED on main) |
| 3 | same block, seven "acceptance 3" rows | pass (RED on main) |
| 4 | same block, two "acceptance 4" rows | pass (RED on main) |
| 5 | base-sync.test.ts, two T0-TIMEOUT-PROBES-GIT rows of the T0-DOCTOR-BASE-SYNC acceptance 2 `cases` table | pass (RED on main) |
| 6 | DoD: every other test of the DoD files, no line changed | pass |
| 7 | docs/ARCHITECTURE.md:22, two sentences after the T0-CARD-DRIFT-CORE sentence; exec, exec-sync-tree and stray-processes tests in DoD | reviewer; tests pass |
| 8 | changelog.d/T0-TIMEOUT-PROBES-GIT.md; changelog-fragments.test.ts in DoD | reviewer; test passes |

Guard sweep (each loosened form applied, git.test.ts and base-sync.test.ts run, then restored):
- G1 `noHookOptions` without `named.timedOut ||`: both acceptance 2 rows fail.
- G1b `noHookOptions` message without ` (timed out)`: both acceptance 2 rows fail.
- G2 `userIdentity` without `if (r.timedOut) return undefined`: both acceptance 4 rows fail.
- G3 `commitOf` without the `timedOut` throw: both commitOf acceptance 1 rows and the rev-parse acceptance 5 row fail.
- G4 `divergence` with `r.exitCode === 0` for `ok(r)`: the divergence acceptance 1 row and the rev-list acceptance 5 row fail.
- G5 `contains` without `r.timedOut ? undefined :`: both contains acceptance 3 rows fail.
- G6 `changedBetween` with `r.exitCode === 0` for `ok(r)`: its acceptance 3 row fails.
- G7 `answer` with `r.exitCode === 0` for `ok(r)`: the objectType, treeOf and lastCommitOf acceptance 3 rows fail.
- G8 `changedPaths` with `r.exitCode !== 0` for `!ok(r)`: its acceptance 1 row fails.
- G9 `commitFiles` with `r.exitCode !== 0` for `!ok(r)`: its acceptance 3 row fails.
- G10 base-sync `unreadable` without `!err.receipt.timedOut &&`: both acceptance 5 rows fail.

Budget: 83 of 105 (git.ts 23, base-sync.ts 4, git.test.ts 51, base-sync.test.ts 2, ARCHITECTURE.md 2, changelog 1).

DoD (session run on Windows, main 39e4693c + this change, TEMP default): exit 0; typecheck and check:tree green; tests 433, pass 430, fail 0, skipped 3; 192 s including typecheck. The loop-run DoD time is in the `card attempt` record.

Other tests that `aidlc cards impact` lists or that read docs/ARCHITECTURE.md, outside the DoD (removed-surface, claims, git-min-version, git-optional-locks, github-ship, temp-checkout, worktree, prepare-worktree, worktree-reclaim, stop-journal, op-intent-dup, loop-evidence-docs, roles, ship, candidate-pins, init): exit 0; tests 470, pass 465, fail 0, skipped 5.

RED TAP (complete):

```text
TAP version 13
# Subtest: baseSyncReport when git cannot answer (T0-DOCTOR-BASE-SYNC acceptance 2)
    # Subtest: rev-parse times out with exit 0 and an oid (T0-TIMEOUT-PROBES-GIT acceptance 5): the value names the command and its exit, never git's text, and nothing throws [R1]
    not ok 1 - rev-parse times out with exit 0 and an oid (T0-TIMEOUT-PROBES-GIT acceptance 5): the value names the command and its exit, never git's text, and nothing throws [R1]
      ---
      duration_ms: 5.6722
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\base-sync.test.ts:166:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        + actual - expected
        
        + 'UNREADABLE: git rev-list failed (exit 127)'
        - 'UNREADABLE: git rev-parse failed (UNREADABLE)'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 'UNREADABLE: git rev-parse failed (UNREADABLE)'
      actual: 'UNREADABLE: git rev-list failed (exit 127)'
      operator: 'strictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/base-sync.test.ts:169:14)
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
    # Subtest: rev-list times out with exit 0 and 0\\t0 (T0-TIMEOUT-PROBES-GIT acceptance 5): the value names the command and its exit, never git's text, and nothing throws [R1]
    not ok 2 - rev-list times out with exit 0 and 0\\t0 (T0-TIMEOUT-PROBES-GIT acceptance 5): the value names the command and its exit, never git's text, and nothing throws [R1]
      ---
      duration_ms: 1.4219
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\base-sync.test.ts:166:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        + actual - expected
        
        + 'in sync with origin/main'
        - 'UNREADABLE: git rev-list failed (UNREADABLE)'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 'UNREADABLE: git rev-list failed (UNREADABLE)'
      actual: 'in sync with origin/main'
      operator: 'strictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/base-sync.test.ts:169:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 6)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    1..2
not ok 1 - baseSyncReport when git cannot answer (T0-DOCTOR-BASE-SYNC acceptance 2)
  ---
  duration_ms: 9.7506
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\base-sync.test.ts:146:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-TIMEOUT-PROBES-GIT: a timed-out read fails as a failed read of its method, whatever its exit code [R1] [R2] [R3] [R4] [R5]
    # Subtest: commitOf with exit 0 and an oid: throws GitProbeError holding that receipt, failed (timed out) (acceptance 1) [R2]
    not ok 1 - commitOf with exit 0 and an oid: throws GitProbeError holding that receipt, failed (timed out) (acceptance 1) [R2]
      ---
      duration_ms: 3.0025
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:227:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:229:14)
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
    # Subtest: commitOf with exit 1: throws GitProbeError holding that receipt, failed (timed out) (acceptance 1) [R2]
    not ok 2 - commitOf with exit 1: throws GitProbeError holding that receipt, failed (timed out) (acceptance 1) [R2]
      ---
      duration_ms: 0.5286
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:227:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:229:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: divergence with exit 0 and 2\\t3: throws GitProbeError holding that receipt, failed (timed out) (acceptance 1) [R2]
    not ok 3 - divergence with exit 0 and 2\\t3: throws GitProbeError holding that receipt, failed (timed out) (acceptance 1) [R2]
      ---
      duration_ms: 0.5878
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:227:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:229:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: changedPaths with exit 0 and a.ts: throws GitProbeError holding that receipt, failed (timed out) (acceptance 1) [R2]
    not ok 4 - changedPaths with exit 0 and a.ts: throws GitProbeError holding that receipt, failed (timed out) (acceptance 1) [R2]
      ---
      duration_ms: 0.4809
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:227:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:229:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: noHookOptions with a git config read timed out with exit 1: throws git config failed (timed out) (acceptance 2) [R1]
    not ok 5 - noHookOptions with a git config read timed out with exit 1: throws git config failed (timed out) (acceptance 2) [R1]
      ---
      duration_ms: 0.2405
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:237:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:238:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: noHookOptions with a git config read timed out with exit 0 and hook.x.event: throws git config failed (timed out) (acceptance 2) [R1]
    not ok 6 - noHookOptions with a git config read timed out with exit 0 and hook.x.event: throws git config failed (timed out) (acceptance 2) [R1]
      ---
      duration_ms: 0.2265
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:237:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:238:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: contains with exit 0: a timed-out read is no answer (acceptance 3) [R3] [R4]
    not ok 7 - contains with exit 0: a timed-out read is no answer (acceptance 3) [R3] [R4]
      ---
      duration_ms: 0.9304
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:251:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + true
        - undefined
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      actual: true
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:251:88)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: contains with exit 1: a timed-out read is no answer (acceptance 3) [R3] [R4]
    not ok 8 - contains with exit 1: a timed-out read is no answer (acceptance 3) [R3] [R4]
      ---
      duration_ms: 0.652
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:251:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + false
        - undefined
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      actual: false
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:251:88)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: objectType with commit: a timed-out read is no answer (acceptance 3) [R3] [R4]
    not ok 9 - objectType with commit: a timed-out read is no answer (acceptance 3) [R3] [R4]
      ---
      duration_ms: 0.771
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:251:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + 'commit'
        - undefined
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      actual: 'commit'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:251:88)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: treeOf with an oid: a timed-out read is no answer (acceptance 3) [R3] [R4]
    not ok 10 - treeOf with an oid: a timed-out read is no answer (acceptance 3) [R3] [R4]
      ---
      duration_ms: 0.6697
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:251:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + '1111111111111111111111111111111111111111'
        - undefined
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      actual: '1111111111111111111111111111111111111111'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:251:88)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: lastCommitOf with an oid: a timed-out read is no answer (acceptance 3) [R3] [R4]
    not ok 11 - lastCommitOf with an oid: a timed-out read is no answer (acceptance 3) [R3] [R4]
      ---
      duration_ms: 0.5372
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:251:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + '1111111111111111111111111111111111111111'
        - undefined
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      actual: '1111111111111111111111111111111111111111'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:251:88)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: changedBetween with a.ts: a timed-out read is no answer (acceptance 3) [R3] [R4]
    not ok 12 - changedBetween with a.ts: a timed-out read is no answer (acceptance 3) [R3] [R4]
      ---
      duration_ms: 0.7791
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:251:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'a.ts'
        + ]
        - undefined
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      actual:
        0: 'a.ts'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:251:88)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: commitFiles with one commit record: a timed-out read is no answer (acceptance 3) [R3] [R4]
    not ok 13 - commitFiles with one commit record: a timed-out read is no answer (acceptance 3) [R3] [R4]
      ---
      duration_ms: 1.4542
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:251:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   {
        +     files: [
        +       'src/a.ts'
        +     ],
        +     subject: 'feat: x'
        +   }
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0:
          subject: 'feat: x'
          files:
            0: 'src/a.ts'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:251:88)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: userIdentity with user.email timed out with exit 0 and an address: undefined after one git call (acceptance 4) [R5]
    not ok 14 - userIdentity with user.email timed out with exit 0 and an address: undefined after one git call (acceptance 4) [R5]
      ---
      duration_ms: 0.8432
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:254:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'approver@example.com',
        -   undefined,
            1
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        1: 1
      actual:
        0: 'approver@example.com'
        1: 1
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:256:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: userIdentity with user.email timed out with exit 1: undefined after one git call (acceptance 4) [R5]
    not ok 15 - userIdentity with user.email timed out with exit 1: undefined after one git call (acceptance 4) [R5]
      ---
      duration_ms: 1.0252
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:254:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'Approver Name',
        +   2
        -   undefined,
        -   1
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        1: 1
      actual:
        0: 'Approver Name'
        1: 2
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GIT/tests/infra/git.test.ts:256:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..15
not ok 2 - T0-TIMEOUT-PROBES-GIT: a timed-out read fails as a failed read of its method, whatever its exit code [R1] [R2] [R3] [R4] [R5]
  ---
  duration_ms: 13.9254
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GIT\\tests\\infra\\git.test.ts:212:1'
  failureType: 'subtestsFailed'
  error: '15 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..2
# tests 17
# suites 2
# pass 0
# fail 17
# cancelled 0
# skipped 0
# todo 0
# duration_ms 403.3252
```
