---
id: T0-LEASE-RELEASED-DIR
title: "A released lease is written to `leases/released/<hash>.json` and its top-level file is removed in the same lease section, and every lease read and section falls back to it"
status: merged
branch: T0-LEASE-RELEASED-DIR
worktree: D:\wt\AIDLC\T0-LEASE-RELEASED-DIR
allow_paths:
  - src/coordination/lease.ts
  - src/state/store.ts
  - tests/infra/lease.test.ts
  - tests/surface/lease-heartbeat.test.ts
  - tests/scenarios/release-lease.test.ts
  - tests/scenarios/takeover-done-race.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-LEASE-RELEASED-DIR.md
  - specs/tasks/T0-LEASE-RELEASED-DIR.md
dod_command: npm run typecheck && node --test tests/infra/lease.test.ts tests/infra/store.test.ts tests/infra/lock-order.test.ts tests/surface/lease-heartbeat.test.ts tests/scenarios/health-op.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/foreign-dispatch.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a lease section writes a record whose `released` is true, `LeaseStore` shall write it to `<leases>/released/<hash>.json` first and then remove `<leases>/<hash>.json`.
  - R2. When a lease section writes a record whose `released` is false, `LeaseStore` shall write it to `<leases>/<hash>.json` only and leave `<leases>/released/<hash>.json` as it is.
  - R3. Every lease section shall take the lock `<leases>/<hash>.json.lock` with the rank of the base, wherever the record of its key is stored.
  - R4. `LeaseStore.read` and every lease section shall use `<leases>/<hash>.json` when it exists, else `<leases>/released/<hash>.json`.
  - R5. When `claim` or `takeover` acts on a released record, the record it writes shall carry that record's generation plus one, wherever the released record is stored.
  - R6. A released record already stored at `<leases>/<hash>.json` shall stay there until a lease section of its key writes a record.
  - R7. When the heartbeat (`renewSessionCardLeases`) scans for due leases, it shall list and read only the files of `<leases>`, none under `<leases>/released/`.
  - R8. `updateJson` called without the options `read` and `write` shall read and write the file it is given, as on the base.
  - R9. `docs/ARCHITECTURE.md`, persisted-state table, shall state (a) that the last released record of a key is stored at `leases/released/<hash>.json`, (b) under the lock of `leases/<hash>.json`, (c) that the top-level file wins when both exist, and (d) that a lease released before this card stays at the top level until its key is written.
  - R10. `docs/OPERATIONS.md`, heartbeat paragraph, shall state (a) the scan skips `leases/released/`, (b) a renewal reads a lease released after the scan there, under its lock, and refuses it, and (c) older released leases stay scanned until written.
  - R11. `changelog.d/T0-LEASE-RELEASED-DIR.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/lease.test.ts`, new test. `setLockObserverForTests` sees one lock for the `release`: the top-level file, rank `card lease`. After it, the top-level file is absent, and the released file and `read` hold the whole released record. `fence` refuses `no live lease`. RED on the base. [R1] [R3] [R4] [dod arm 2]
  - 2. Same test. A `claim` by another actor returns `acquired` with the whole record at generation 1, and `read` returns it. The top-level file holds it and the released file is unchanged. After a second release, `takeover` returns generation 2. [R2] [R4] [R5] [dod arm 2]
  - 3. `tests/infra/lease.test.ts`, new test. With `<top-level file>.lock` held and the record only under `released/`, `claim` and `takeover` refuse `locked`. The top-level file stays absent and the released file byte-identical. RED on the base. [R3] [dod arm 2]
  - 4. `tests/infra/lease.test.ts`, new test. With the rename onto the released file failing (EIO), `release` throws, the top-level file is byte-identical and no released file exists. With the removal of the top-level file failing, `release` throws, both files exist, `read` returns the unreleased top-level record and a `claim` of another actor returns `held`. RED on the base. [R1] [R4] [dod arm 2]
  - 5. `tests/infra/lease.test.ts`, new test. A released record written at the top level with generation 4 stays there, with no released file, after a refused `heartbeat`. A `claim` then returns generation 5, and its release leaves no top-level file. RED on the base. [R5] [R6] [dod arm 2]
  - 6. `tests/surface/lease-heartbeat.test.ts`, new test. With a released lease of session S under `released/` and a due lease of S, a scan reads no path under `released/` and renews the due lease. RED on the base. The base acceptance 9 (a lease released between the scan and its renewal stays released) passes with no line changed. [R7] [R10] [dod arm 2]
  - 7. Base lines that read a released record by path read the released file: lease.test.ts:119, :172, :175, :183, :185; lease-heartbeat.test.ts:46 (`bytes`); release-lease.test.ts:261; takeover-done-race.test.ts:144. lease-heartbeat.test.ts acceptance 1 adds one assertion that `T1-RELEASED` has no top-level file. [R1] [dod arm 2]
  - 8. `tests/infra/store.test.ts`, `tests/infra/lock-order.test.ts`, `tests/scenarios/fault-points.test.ts` and `tests/infra/update-json.test.ts` (run by `npm run typecheck`) pass with no line changed. Every other test of the DoD files passes with no line changed. [R3] [R4] [R8] [dod arm 1] [dod arm 2]
  - 9. Doc text (reviewer-verified against the diff). `docs/ARCHITECTURE.md` makes statements (a) to (d) of R9. `docs/OPERATIONS.md` makes statements (a) to (c) of R10. [R9] [R10]
  - 10. `tests/surface/changelog-fragments.test.ts` passes with the fragment of R11. [R11] [dod arm 2]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "`LeaseStore.release` (src/coordination/lease.ts:118-123) keeps a released record at `<leases>/<hash>.json`. So do the release writes of src/loop/controller.ts:593 and src/loop/release-runner.ts:279. `purgeReleased` (:150-155) has no caller under src/, bench/ or bin/. The heartbeat (src/hooks/index.ts:659-672) reads every `.json` file of `<leases>` once per minute window per session. This checkout's `.aidlc/leases` held 1105 files on 2026-12-06, 375 of them released."
  same_class: "Every release write goes through `LeaseStore.update`: lease.ts:121, controller.ts:593, release-runner.ts:279. The generation checks read the record through `read` or `update`: src/loop/card-runner.ts:892, :1137, :1427-1437, :1485. A deleted record would restart the next claim at generation 0, so a claim and a release keep the record. Only `purgeReleased` deletes it, until card T0-LEASE-PURGE-DROP removes that method."
sweep: "git grep at main 1b6a2e3f. The heartbeat scan lists `<leases>` only (hooks/index.ts:659). It reads names ending `.json`, so the entry `released` is skipped. Doctor `interruptedWritesReport` (src/state/store.ts:395-452) lists `<leases>` without recursion. Doctor `hookActivity` (src/cli/main.ts:206) stats the directory. `GoalStore.recover` (src/state/goal-store.ts:152) has no caller. `LeaseStore.list` (lease.ts:135) has no caller under src/ and reads the top level only. `LeaseStore.file` stays the top-level path: release-runner.ts:123 and :259 compare it as the lease identity. Every lock path in tests is `${file}.lock`. Tests that list `<leases>` (takeover-done-goal.test.ts:33, takeover-done-race.test.ts:41, goal-merged-card.test.ts:17) snapshot before any release. A prototype outside the repository ran the 24 test files that touch leases. The two failures it found are the release-lease and takeover-done-race lines of acceptance 7. Prototype size: src 30 lines, tests 115. Docs: ARCHITECTURE.md:212, OPERATIONS.md:472."
non_goals:
  - "moving unreleased expired leases out of the top level: the owner did not decide them; they stay at `<leases>/<hash>.json`"
  - "a bulk move of the released records already at the top level (375 in this checkout): each moves when a section of its key writes (R6)"
  - "removing `LeaseStore.purgeReleased`: card T0-LEASE-PURGE-DROP; here it removes both files of a released record"
  - "doctor `interruptedWrites` and `GoalStore.recover` for `leases/released/`: a temp file left there by a crash is not reported or removed"
  - "`LeaseStore.list` over `released/`: it has no caller and keeps reading the top level"
hygiene: "Owner decision of 2026-12-06 on issue 583: released leases move to `leases/released/`, which `claim` also reads. Generations are kept and the heartbeat scan shrinks. Checked on 2026-12-06 against the ten newest lessons of docs/LESSONS.md. The RED receipt is the complete TAP output (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL). TEMP, TMP and saved output go to a scratch directory of this lane outside the user profile (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). The test lines are budgeted per RED row with whole-record pins (T0-GRACE-STORED-GE, T0-DONE-GOAL-TERMINAL). No new file under src/, so `startFsCalls` does not change. `src/state/store.ts` is in the coverage record of `.claude/skills/verify-card-run-writes/SKILL.md` (`atomicWriteJson`, `atomicWriteText`). This card changes `updateJson` only, and the DoD runs `tests/scenarios/fault-points.test.ts`. Fixed ISO timestamps."
doc_sync: docs/ARCHITECTURE.md, docs/OPERATIONS.md
---

# T0-LEASE-RELEASED-DIR

From issue 583. Card 1 of 2; T0-LEASE-PURGE-DROP removes `purgeReleased`.

## Deliverable
A released lease is kept under `leases/released/`, so the heartbeat scan of `leases/` no longer reads it, and its generation continues at the next claim.

## Design
`updateJson` (`src/state/store.ts`) takes two optional functions, `read` and `write`. They replace its own read and write of `file`. The lock, the ownership check and `within` stay as on the base.

`LeaseStore.update` passes both, with the top-level file as the lock file. `read` is `LeaseStore.read`: the top-level record, else the released one. `write` puts a released record under `released/` and then removes the top-level file with `rmSync(..., { force: true })`. It puts any other record at the top level and leaves the released file. `LeaseStore.releasedFile(key)` returns the released path. `purgeReleased` removes the top-level and the released file of a released record.

A record moves only inside its lock section, and the top-level file is removed only after the released copy is written. So a lock-free `read` that misses the top-level file finds the released copy, unless the key has never been released or `purgeReleased` deleted both files. A failure between the two steps of a release leaves both files; the top-level file wins, which is the record before the release. A claim writes one file, so it has no such state.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/lease.test.ts tests/infra/store.test.ts tests/infra/lock-order.test.ts tests/surface/lease-heartbeat.test.ts tests/scenarios/health-op.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/foreign-dispatch.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the move, lock, fault, fallback and heartbeat tests pass; every other test passes with only the lines of acceptance 7 changed.

## PR summary

### What
A released lease is now stored at `leases/released/<hash>.json`, and its top-level file `leases/<hash>.json` is removed in the same lease section. `LeaseStore.read` and every lease section read the top-level file when it exists, else the released one. The heartbeat scan lists `leases/` only, so it no longer reads released leases.

### Why / Intent
Issue 583, owner decision of 2026-12-06. The hook heartbeat read every file of `leases/` once per minute window per session; 375 of the 1105 files in this checkout were released leases. Deleting a released record was not taken: the next claim would restart at generation 0.

### How / Behaviour
`updateJson` (`src/state/store.ts`) takes two optional functions, `read` and `write`, that replace its own read and write of `file`; the lock, the ownership check and `within` are unchanged. `LeaseStore.update` passes both, with the top-level file as the lock file. `write` puts a released record under `released/` first and then removes the top-level file; any other record goes to the top-level file only. `LeaseStore.releasedFile` returns the released path. `purgeReleased` removes both files of a released record.

### System impact
CLI/API/state compatibility: a lease released before this change stays at the top level until a section of its key writes a record. Generations continue across a release. `LeaseStore.file` stays the top-level path.
Performance and resource lifetime: the heartbeat scan reads fewer files once released leases move. Each release writes one file and removes one.
Concurrency and locking: every section keeps the lock `leases/<hash>.json.lock` and its rank. A failure between the two release steps leaves both files; the top-level record, the one before the release, wins.

### Security
Permissions and trust boundaries: Not applicable: the new directory is inside the existing state directory.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/infra/lease.test.ts` gains four tests: the move under one lock, the claim and generation after a release, the held lock over a record under `released/`, the two failure points of a release, and a released record left at the top level. `tests/surface/lease-heartbeat.test.ts` gains a scan test that reads no released lease. Eight existing lines read the released file instead of the top-level one (acceptance 7).
Failure cases: EIO on the rename onto the released file, EIO on the removal of the top-level file, a held lock.
Evidence and verification limits: the DoD ran on Windows in the card worktree. CI runs the full suite and the build. Doctor `interruptedWrites` does not list `leases/released/` (non-goal).

### Risk
Medium. The lease store is used by every goal and card run.
Failure and detection: a wrong read or generation would fail the lease, heartbeat, release-lease, takeover and fault-point tests in the DoD.

## Attempt evidence

| Item | Proof | Result |
| --- | --- | --- |
| 1 | `lease.test.ts` `T0-LEASE-RELEASED-DIR acceptance 1 and 2`: the lock observer sees `[{ file: <top-level file>, rank: 'card lease' }]`; the top-level file is absent; the released file and `read` equal the whole released record; `fence` refuses `no live lease`. RED on base ad93bb82: `ENOENT` on `leases/released/<hash>.json` | pass |
| 2 | Same test: `claim` of B returns `{ status: 'acquired', lease }` with the whole record at generation 1; `read` and the top-level file hold it; the released file still holds the released record. After `release(key, 1, B)`, `takeover` returns generation 2 | pass |
| 3 | `acceptance 3`: with `<top-level file>.lock` held, `claim` and `takeover` refuse `/locked/`; the top-level file stays absent and the released file byte-identical. RED on base: `ENOENT` on the released file | pass |
| 4 | `acceptance 4`: EIO on the rename onto the released file: `release` throws, top-level file byte-identical, no released file. EIO on the removal of the top-level file: `release` throws, both files exist, `read` returns the unreleased record, `claim` of B returns `held`. RED on base: `Missing expected exception.` | pass |
| 5 | `acceptance 5`: a released record at the top level with generation 4 stays byte-identical, with no released file, after a refused `heartbeat`; `claim` returns generation 5; its release leaves no top-level file. RED on base: `true !== false` | pass |
| 6 | `lease-heartbeat.test.ts` `T0-LEASE-RELEASED-DIR acceptance 6`: the `.json` paths read under `leases/` are the due lease only, so no path under `released/`; the due lease is renewed. RED on base: the scan also read the released lease's top-level file. `T0-CARD-LEASE-HEARTBEAT acceptance 9` passes unchanged | pass |
| 7 | Changed lines: `lease.test.ts` :119, :172, :175, :183, :185 read `releasedOf(key)`; `lease-heartbeat.test.ts` `bytes` reads the top-level file when it exists, else `releasedFile`; `release-lease.test.ts` :261 uses `releasedFile` for the released case; `takeover-done-race.test.ts` :144 reads `released/<hash>.json`. Heartbeat acceptance 1 adds the assertion that `T1-RELEASED` has no top-level file | pass |
| 8 | `store.test.ts`, `lock-order.test.ts`, `fault-points.test.ts` and `update-json.test.ts` (in `npm run typecheck`) pass with no line changed; every other test of the DoD files passes unchanged. `fault-points.test.ts` alone: base 262 s, candidate 256 s | pass |
| 9 | `docs/ARCHITECTURE.md` persisted-state row `leases/<hash>.json`: (a) released path, (b) lock of `leases/<hash>.json`, (c) top-level file wins, (d) older released leases stay until written. `docs/OPERATIONS.md` heartbeat paragraph: (a) scan skips `leases/released/`, (b) a renewal reads a lease released after the scan there, under its lock, and refuses it, (c) older released leases stay scanned until written | for review |
| 10 | `changelog.d/T0-LEASE-RELEASED-DIR.md`, one line; `changelog-fragments.test.ts` in the DoD | pass |

Budget: 150 lines added plus deleted outside the card file (src 32, tests 113, docs 4, changelog 1).

Guard sweep (each loosened form applied to the candidate source, `lease.test.ts` and `lease-heartbeat.test.ts` run, the file restored):
- `if (!next.released)` branch removed, every record written to the top-level file: killed by acceptance 1 and 2, 3, 4, 5 and 6.
- removal of the top-level file after the released write dropped: killed by acceptance 1 and 2, 3, 4, 5 and 6.
- order swapped, top-level file removed before the released write: killed by acceptance 4.
- `{ force: true }` dropped from the top-level removal of a release: first sweep, no test failed; acceptance 1 now releases the record under `released/` a second time and asserts no throw; killed there (`ENOENT ... lstat`).
- `?? readJson(releasedFile)` fallback of `read` dropped: killed by acceptance 1 and 2 and by `T0-CARD-LEASE-HEARTBEAT acceptance 9` (lease and heartbeat files).
- `read` order swapped, released file first: killed by acceptance 1 and 2, 4 and 6.
- `read` option of `LeaseStore.update` dropped (top-level read only): killed by acceptance 1 and 2 and the purge tests.
- `purgeReleased` leaves the released file: killed by `Q23: a released lease can be re-acquired` (:119) and the purge test (:175).
- `{ force: true }` dropped from `purgeReleased`: killed by the same two tests.
- `updateJson` ignores `read`: killed by acceptance 1 and 2. `updateJson` ignores `write`: killed by acceptance 1 and 2, 3, 4, 5 and 6.

RED, `node --test --test-reporter=tap --test-name-pattern "T0-LEASE-RELEASED-DIR" tests/infra/lease.test.ts tests/surface/lease-heartbeat.test.ts` with the candidate tests and the base sources of ad93bb82 (`src/coordination/lease.ts`, `src/state/store.ts`), TEMP and TMP set to `D:\tmp\aidlc-lease\tmp` (exit 1):

```text
TAP version 13
# Subtest: coordination/lease (Q23 shared ownership, generations, fencing)
    # Subtest: T0-LEASE-RELEASED-DIR acceptance 1 and 2: a release moves the record to released/ under the top-level lock, and a claim writes the top level only and continues the generation [R1] [R2] [R3] [R4] [R5]
    not ok 1 - T0-LEASE-RELEASED-DIR acceptance 1 and 2: a release moves the record to released/ under the top-level lock, and a claim writes the top level only and continues the generation [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 430.3081
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEASE-RELEASED-DIR\\tests\\infra\\lease.test.ts:199:3'
      failureType: 'testCodeFailure'
      error: "ENOENT: no such file or directory, open 'D:\\tmp\\aidlc-lease\\tmp\\aidlc-Svxd9k\\leases\\released\\abcfff2f1e1a807e.json'"
      code: 'ENOENT'
      stack: |-
        readFileSync (node:fs:440:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEASE-RELEASED-DIR/tests/infra/lease.test.ts:208:51)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
      ...
    # Subtest: T0-LEASE-RELEASED-DIR acceptance 3: with the top-level lock held, claim and takeover of a record stored under released/ refuse locked and write nothing [R3]
    not ok 2 - T0-LEASE-RELEASED-DIR acceptance 3: with the top-level lock held, claim and takeover of a record stored under released/ refuse locked and write nothing [R3]
      ---
      duration_ms: 440.1183
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEASE-RELEASED-DIR\\tests\\infra\\lease.test.ts:221:3'
      failureType: 'testCodeFailure'
      error: "ENOENT: no such file or directory, open 'D:\\tmp\\aidlc-lease\\tmp\\aidlc-Svxd9k\\leases\\released\\f3468dfc03de6942.json'"
      code: 'ENOENT'
      stack: |-
        readFileSync (node:fs:440:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEASE-RELEASED-DIR/tests/infra/lease.test.ts:227:20)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 10)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: T0-LEASE-RELEASED-DIR acceptance 4: a release whose move to released/ fails throws, and the live top-level record stays in force [R1] [R4]
    not ok 3 - T0-LEASE-RELEASED-DIR acceptance 4: a release whose move to released/ fails throws, and the live top-level record stays in force [R1] [R4]
      ---
      duration_ms: 282.8975
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEASE-RELEASED-DIR\\tests\\infra\\lease.test.ts:235:3'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEASE-RELEASED-DIR/tests/infra/lease.test.ts:240:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T0-LEASE-RELEASED-DIR acceptance 5: a released record left at the top level stays there until a section writes its key, and the next claim continues its generation [R5] [R6]
    not ok 4 - T0-LEASE-RELEASED-DIR acceptance 5: a released record left at the top level stays there until a section writes its key, and the next claim continues its generation [R5] [R6]
      ---
      duration_ms: 268.5546
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEASE-RELEASED-DIR\\tests\\infra\\lease.test.ts:248:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        
        true !== false
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: false
      actual: true
      operator: 'strictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEASE-RELEASED-DIR/tests/infra/lease.test.ts:258:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..4
not ok 1 - coordination/lease (Q23 shared ownership, generations, fencing)
  ---
  duration_ms: 1425.0907
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-LEASE-RELEASED-DIR\\tests\\infra\\lease.test.ts:10:1'
  failureType: 'subtestsFailed'
  error: '4 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-LEASE-RELEASED-DIR acceptance 6: a scan reads no path under leases/released/ and renews the due lease of its session [R7]
not ok 2 - T0-LEASE-RELEASED-DIR acceptance 6: a scan reads no path under leases/released/ and renews the due lease of its session [R7]
  ---
  duration_ms: 968.7745
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LEASE-RELEASED-DIR\\tests\\surface\\lease-heartbeat.test.ts:79:1'
  failureType: 'testCodeFailure'
  error: |-
    the due lease only; no path under released/
    + actual - expected
    
      [
        'D:\\tmp\\aidlc-lease\\tmp\\aidlc-heartbeat-SV3GYl\\state\\leases\\7819f064fb3771b9.json',
    +   'D:\\tmp\\aidlc-lease\\tmp\\aidlc-heartbeat-SV3GYl\\state\\leases\\ab57e04a95d03dc8.json'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'D:\\tmp\\aidlc-lease\\tmp\\aidlc-heartbeat-SV3GYl\\state\\leases\\7819f064fb3771b9.json'
  actual:
    0: 'D:\\tmp\\aidlc-lease\\tmp\\aidlc-heartbeat-SV3GYl\\state\\leases\\7819f064fb3771b9.json'
    1: 'D:\\tmp\\aidlc-lease\\tmp\\aidlc-heartbeat-SV3GYl\\state\\leases\\ab57e04a95d03dc8.json'
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-LEASE-RELEASED-DIR/tests/surface/lease-heartbeat.test.ts:93:12
    withState (file:///D:/wt/AIDLC/T0-LEASE-RELEASED-DIR/tests/surface/lease-heartbeat.test.ts:35:12)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEASE-RELEASED-DIR/tests/surface/lease-heartbeat.test.ts:80:3)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..2
# tests 5
# suites 1
# pass 0
# fail 5
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1725.0179
```

DoD, the card `dod_command` in the worktree on the final tree, TEMP and TMP set to `D:\tmp\aidlc-lease\tmp` (exit 0, 1016 s on a loaded host; fault-points took 810 s of it). The output kept here is the npm script lines and the two summaries, typecheck then the DoD files:

```text
> aidlc@0.2.0 typecheck
> aidlc@0.2.0 check:tree
# tests 209
# suites 34
# pass 209
# fail 0
# cancelled 0
# skipped 0
# todo 0
# tests 203
# suites 6
# pass 198
# fail 0
# cancelled 0
# skipped 5
# todo 0
EXIT 0 secs 1016
```
