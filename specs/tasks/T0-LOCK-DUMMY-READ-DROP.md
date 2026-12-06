---
id: T0-LOCK-DUMMY-READ-DROP
title: "`Journal.append` and the review queue no longer read their never-written lock record, so a file at that path no longer refuses an append or a queue mutation"
status: merged
branch: T0-LOCK-DUMMY-READ-DROP
worktree: D:\wt\AIDLC\T0-LOCK-DUMMY-READ-DROP
allow_paths:
  - src/state/journal.ts
  - src/coordination/review-queue.ts
  - tests/infra/update-json.test.ts
  - tests/infra/journal-lock.test.ts
  - tests/infra/review-queue-lock-wait.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-LOCK-DUMMY-READ-DROP.md
  - specs/tasks/T0-LOCK-DUMMY-READ-DROP.md
dod_command: npm run typecheck && node --test tests/infra/update-json.test.ts tests/infra/journal-lock.test.ts tests/infra/review-queue-lock-wait.test.ts tests/infra/journal.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/infra/review-queue.test.ts tests/infra/review-queue-key.test.ts tests/scenarios/review-limit.test.ts tests/scenarios/fault-points.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `<file>.append` holds text that is not JSON or is a directory, `Journal.append` shall append its event with the next `seq`, leave that path as it was and leave no lock file.
  - R2. WHEN `_queue.json` in the queue directory holds text that is not JSON, a `ReviewQueue` mutation shall write its pool record, leave `_queue.json` as it was and leave no lock file.
  - R3. `Journal.append` and `ReviewQueue.section` shall each take their lock through one `withLock` call, with the lock names and options of the base.
  - R4. WHEN the calls inside `Journal.append` or `ReviewQueue.section` include a `readJson` callee, `tests/infra/update-json.test.ts` shall fail and name the file.
  - R5. The `Journal.append` sentences of `docs/OPERATIONS.md` line 821 shall state that a file at the record path `<goalId>.jsonl.append` is never read and refuses no append.
  - R6. The doc comment of `ReviewQueue.section` (`src/coordination/review-queue.ts:89-91`) shall state that the section reads no lock record and that a file at `_queue.json` refuses no mutation.
  - R7. `changelog.d/T0-LOCK-DUMMY-READ-DROP.md` shall state in one line that a file at the journal or queue lock record path no longer refuses an append or a queue mutation.
acceptance:
  - 1. `tests/infra/journal-lock.test.ts`, the test at `:270` replaced. For each row, `<file>.append` holding `{` and `<file>.append` as a directory, `Journal.append` returns `seq` 1, `verify().ok` is true, the record path keeps its bytes or stays a directory, and `<file>.append.lock` does not exist. Fails on the base with `MALFORMED_JSON` and `READ_FAILED`. [R1] [dod arm 2]
  - 2. `tests/infra/review-queue-lock-wait.test.ts`, the test at `:51` replaced. With `_queue.json` holding `{`, `updatePool` returns `maxConcurrent` 2, `_queue.json` keeps its bytes, and the directory holds `_queue.json` and the pool record only. Fails on the base with `MALFORMED_JSON`. [R2] [dod arm 2]
  - 3. `tests/infra/update-json.test.ts`, new test in the describe `lock-only sections take withLock (T0-STORE-LOCK-CALLERS)`. Through `callsOf`, the calls inside `append` of `src/state/journal.ts` and `section` of `src/coordination/review-queue.ts` hold no `readJson` callee; a failure names the file. Fails on the base. [R4] [dod arm 1] [dod arm 2]
  - 4. The test at `tests/infra/update-json.test.ts:623` (one `withLock`, no `updateJson`) passes with no line changed. [R3] [dod arm 1]
  - 5. RED receipt: on the base, items 1, 2 and 3 fail, and every other test of the three changed test files passes. [R1] [R2] [R4]
  - 6. Reviewer-verified against the diff. The assertions of the two replaced tests are the only test assertions that change. The replaced tests pinned the refusal this card removes on the owner's decision of 2026-12-05. [R1] [R2]
  - 7. Reviewer-verified against the diff. `docs/OPERATIONS.md` line 821 drops the three sentences on the record read and states R5. The comment of `ReviewQueue.section` states R6. The changelog line states R7, and `tests/surface/changelog-fragments.test.ts` passes. [R5] [R6] [R7] [dod arm 2]
  - 8. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. The `z` import of both files and the `readJson` import of `src/state/journal.ts` go with the reads. [R3] [dod arm 1]
depends_on: []
budget: 80
tdd: true
sweep: "Main 3cee0ac8. The two reads: `src/state/journal.ts:152` (`readJson(record, z.unknown())`, comment: read so that a non-JSON file refuses the append) and `src/coordination/review-queue.ts:97`. Each is the only use of `z` in its file (`journal.ts:12`, `review-queue.ts:16`); `readJson` (`journal.ts:14`) has no other use in `journal.ts`, while `review-queue.ts:108`, `:149`, `:155` keep theirs. The locks stay: `withLock` (`src/state/store.ts:215`), `LOCK_RECORD` (`review-queue.ts:68`). Tests that pin the refusal: `tests/infra/journal-lock.test.ts:270-277` and `tests/infra/review-queue-lock-wait.test.ts:51-60`, both added by T0-STORE-LOCK-CALLERS (PR 760). Guard to keep: `tests/infra/update-json.test.ts:622-628`. Text on the read: `docs/OPERATIONS.md:821` (three sentences: reads that record before the head read; not JSON refuses with `MALFORMED_JSON`; cannot be read refuses with `READ_FAILED`) and the comment at `review-queue.ts:89-91`. `docs/ARCHITECTURE.md:14` and `:211` name the record path and the lock file only; no change. `git grep -n -E 'refuses every append|before the head read|refuses every mutation' -- src tests docs README.md templates .claude` finds only those two. No test pins the doc sentences. Bench: on scratch copies of 3cee0ac8, both run from `src/`, `node bench/run.ts --check` printed the same counts with and without the two reads; no journey reaches either section, so issue 548's `fsCalls` claim does not hold. A prototype on that copy failed `tsc` on the three unused imports and failed exactly the two refusal tests of the three test files (45 tests, 43 pass). The eleven `todo` cards that list `journal.ts`, `review-queue.ts` or `update-json.test.ts` each carry `superseded_by` (for example `T0-REVIEW-QUEUE-KEY.md:5`, `T1-STORE-CAS.md:61`), so none is a prerequisite or an overlap. Real overlap, main 54304c2d: `docs/OPERATIONS.md` is in the allow_paths of 14 active cards (status `todo`, no `superseded_by`): T0-GRACE-STORED-GE, T0-RELEASE-DEADLINE-EXTEND, T1-DOD-GATE, T1-INIT-HOOK-LOCAL-DOCS, T1-INIT-PROFILE, T1-ORCH-LANES, T1-ORCH-SKILL, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-R3-PANEL-ON, T1-REVIEW-POLICY-PIN, T1-SHIP-PUBLISH, T1-SHIP-PUBLISH-WIRE and T1-SHIP-SCAN; this card integrates serially with each of them and runs in no parallel lane beside them."
forbid: [network, credentials]
non_goals:
  - "a change to `withLock`, `updateJson`, `readJson`, a lock file name, an owner text, a deadline, a refusal text or the lock order"
  - "the reads that supply state inside the sections: the journal head (`journal.ts:153`) and the pool and request records of the queue"
  - "a bench ceiling change: the counts do not move"
  - "`docs/ARCHITECTURE.md`: its sentences name the record path and the lock file, not the read"
hygiene: "The two replaced tests reverse a refusal the base pins. The owner chose to drop the read on 2026-12-05 (issue 548, Codex recommendation), so the replacement is a behaviour change, not a weakened test; the PR summary says so. Keep `let event` and `let result` of the base. Restore a probe by copy from a backup: the PreToolUse hook refuses `git checkout --`. `verify-card-run-writes` covers `Journal.append`; `tests/scenarios/fault-points.test.ts` is in the DoD for that reason, and the card changes no write."
doc_sync: "docs/OPERATIONS.md line 821"
---

# T0-LOCK-DUMMY-READ-DROP

## Deliverable
`Journal.append` and `ReviewQueue.section` keep their locks and stop reading their lock record. A file at `<file>.append` or `_queue.json` no longer refuses an append or a queue mutation.

## Why
Issue 548, owner decision. T0-STORE-LOCK-SECTION (PR 757) and T0-STORE-LOCK-CALLERS (PR 760) moved both sections to `withLock`. Each section still calls `readJson(record, z.unknown())` and drops the result. Nothing ever writes either record. The read only turns a stray file at that path into a refusal of every append or mutation. Mutual exclusion comes from the exclusive create of the `.lock` file (`src/state/store.ts:215`), which this card does not change. On 2026-12-05 Codex recommended dropping both reads, and the owner chose that.

## Budget
Added plus deleted lines of the lane outside this card file. By the owner's ruling of 2026-12-05, the `## PR summary` and `## Attempt evidence` sections the lane adds to this file do not count.

| Part | Lines |
|---|---|
| `src/state/journal.ts`: the read, the `z` import, `readJson` from the store import | 4 |
| `src/coordination/review-queue.ts`: the read, the `z` import, the comment of `section` | 8 |
| `tests/infra/update-json.test.ts`: one test | 6 |
| `tests/infra/journal-lock.test.ts`: the test at `:270` replaced, two rows | 18 |
| `tests/infra/review-queue-lock-wait.test.ts`: the test at `:51` replaced | 20 |
| `docs/OPERATIONS.md` line 821 | 2 |
| Changelog fragment | 1 |
| Total | 59 |

The budget of 80 leaves 21 lines for a second row in the queue test or a longer comment.

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/update-json.test.ts tests/infra/journal-lock.test.ts tests/infra/review-queue-lock-wait.test.ts tests/infra/journal.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/infra/review-queue.test.ts tests/infra/review-queue-key.test.ts tests/scenarios/review-limit.test.ts tests/scenarios/fault-points.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 fail on the base and pass after; every other test that exists on the base passes with no assertion changed.

## PR summary

### What
`Journal.append` and `ReviewQueue.section` keep their locks and stop reading their lock record. A file at `<file>.append` or `_queue.json` no longer refuses an append or a queue mutation.

### Why / Intent
Issue 548. Nothing writes either record, so the read only turned a stray file into a refusal of every append or mutation. On 2026-12-05 the owner chose to drop both reads; the option not taken was to keep the refusal as a stray-file alarm.

### How / Behaviour
Each section now calls only `withLock` and its body. The exclusive create of the `.lock` file still gives mutual exclusion, so the lock names, options and order do not change. Read `src/state/journal.ts`, then `src/coordination/review-queue.ts`, then the three tests.

### System impact
Callers see one refusal less. Operators no longer need to remove a stray `<file>.append` or `_queue.json`.
CLI/API/state compatibility: Not applicable: no interface or record format changes.
Performance and resource lifetime: Each append and each queue mutation reads one file less. The bench journeys reach neither section, so the bench counts do not move.
Concurrency and locking: The same `.lock` files are taken with the same options and in the same order. Two runs at once still wait or get `LOCKED` as before.

### Security
Permissions and trust boundaries: Not applicable: no new path, command or permission.
Untrusted input: The change removes one read of file content; it adds no input.
Secrets and personal data: Not applicable: no new log, error or record text.
Dependency changes: Not applicable: no package changes.

### Tests and review
The two tests that pinned the refusal are replaced. This is a behaviour change on the owner's decision, not a weakened test. A new syntax-tree test refuses a `readJson` call inside either section.
Failure cases: A record that is not JSON and a record that is a directory, for the journal; a record that is not JSON, for the queue.
Evidence and verification limits: The DoD ran on Windows 11, Node 22, and exited 0 (192 pass, 1 platform skip). CI runs the full suite and the build.

### Risk
Low. The change removes two reads whose result nobody used.
Failure and detection: A wrong lock would show as `LOCKED` refusals or a broken journal chain in `aidlc audit verify`.
Rollback and state recovery: Revert the commit. The change writes no state.

### Ownership
Card T0-LOCK-DUMMY-READ-DROP, goal g-20261206050540-d5c2ff, issue 548.

### Docs
`docs/OPERATIONS.md` (the `Journal.append` paragraph) and `changelog.d/T0-LOCK-DUMMY-READ-DROP.md`.

## Attempt evidence

Attempt 1, base `95dd615c` (main). Line moves since the card was written: the `Journal.append` paragraph is `docs/OPERATIONS.md:823`, not `:821`; the guard of acceptance item 4 is `tests/infra/update-json.test.ts:623`; the two replaced tests stay at `journal-lock.test.ts:270` and `review-queue-lock-wait.test.ts:51`.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/journal-lock.test.ts:270`, subtests `not JSON` and `a directory` | RED on base (`MALFORMED_JSON`, `READ_FAILED`); pass after |
| 2 | `tests/infra/review-queue-lock-wait.test.ts:51` | RED on base (`MALFORMED_JSON`); pass after |
| 3 | `tests/infra/update-json.test.ts:629` | RED on base (names `src/state/journal.ts`); pass after |
| 4 | `tests/infra/update-json.test.ts:623`, no line changed | pass on base and after |
| 5 | RED run below: 48 tests, 43 pass, 5 fail; the 5 are items 1 (two subtests plus parents), 2 and 3 (plus its describe) | as required |
| 6 | Diff: only the two replaced tests change assertions; item 3 is a new test | reviewer check |
| 7 | `docs/OPERATIONS.md:823`, comment of `ReviewQueue.section`, changelog line; `tests/surface/changelog-fragments.test.ts` | pass |
| 8 | `npm run typecheck` (with `check:tree`) | exit 0 |

Guard sweep: the change adds no guard; it removes two reads and their imports. Probe: a `readJson(record, ReviewPool)` put back into `ReviewQueue.section` failed item 2 and item 3, and item 3 named `src/coordination/review-queue.ts`; the file was restored by copy. The RED run shows the same for `Journal.append`.

Diff size outside this file: 56 lines (budget 80).

DoD (Windows 11, Node 22): exit 0. `# tests 193`, `# pass 192`, `# fail 0`, `# skipped 1` (T0-JOURNAL-READ-ENOENT acceptance 3: Windows has no POSIX mode bits).

RED run on base code with the new tests, TEMP and TMP set to `D:\tmp\aidlc-red`, command `node --test tests/infra/update-json.test.ts tests/infra/journal-lock.test.ts tests/infra/review-queue-lock-wait.test.ts`, exit 1, complete TAP:

```text
TAP version 13
# (node:9692) ExperimentalWarning: The MockTimers API is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: T0-JOURNAL-APPEND-LOCK: Journal.append under one per-journal lock
    # Subtest: four processes appending to one journal keep one hash chain [R1] [R2]
    ok 1 - four processes appending to one journal keep one hash chain [R1] [R2]
      ---
      duration_ms: 40644.7267
      type: 'test'
      ...
    # Subtest: an append started while another holds the lock between its head read and its append is refused [R1] [R2]
    ok 2 - an append started while another holds the lock between its head read and its append is refused [R1] [R2]
      ---
      duration_ms: 2851.372
      type: 'test'
      ...
    # Subtest: a held journal lock refuses with LOCKED after the deadline and is left in place [R2] [R5] [R7]
    ok 3 - a held journal lock refuses with LOCKED after the deadline and is left in place [R2] [R5] [R7]
      ---
      duration_ms: 841.311
      type: 'test'
      ...
    # Subtest: an EPERM on the lock path is retried while the path exists, and while it is absent is retried twice and then propagates [R2] [T0-LOCK-EPERM-RETRY R1]
    ok 4 - an EPERM on the lock path is retried while the path exists, and while it is absent is retried twice and then propagates [R2] [T0-LOCK-EPERM-RETRY R1]
      ---
      duration_ms: 282.5441
      type: 'test'
      ...
    # Subtest: a malformed head releases the journal lock [R3]
    ok 5 - a malformed head releases the journal lock [R3]
      ---
      duration_ms: 526.0662
      type: 'test'
      ...
    # Subtest: T0-LOCK-DUMMY-READ-DROP: a file at the lock record path refuses no append, stays as it was and leaves no lock [R1]
        # Subtest: not JSON
        not ok 1 - not JSON
          ---
          duration_ms: 132.3319
          type: 'test'
          location: 'D:\\wt\\AIDLC\\T0-LOCK-DUMMY-READ-DROP\\tests\\infra\\journal-lock.test.ts:276:15'
          failureType: 'testCodeFailure'
          error: "MALFORMED_JSON: Expected property name or '}' in JSON at position 1 (line 1 column 2) (D:\\tmp\\aidlc-red\\aidlc-OAiw1j\\j6.jsonl.append)"
          code: 'MALFORMED_JSON'
          stack: |-
            readJson (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/state/store.ts:146:11)
            withLock.rank (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/state/journal.ts:152:7)
            withLock (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/state/store.ts:246:12)
            Journal.append (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/state/journal.ts:151:5)
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/tests/infra/journal-lock.test.ts:279:24)
            Test.runInAsyncScope (node:async_hooks:214:14)
            Test.run (node:internal/test_runner/test:1047:25)
            Test.start (node:internal/test_runner/test:944:17)
            TestContext.test (node:internal/test_runner/test:373:20)
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/tests/infra/journal-lock.test.ts:276:15)
          ...
        # Subtest: a directory
        not ok 2 - a directory
          ---
          duration_ms: 116.5997
          type: 'test'
          location: 'D:\\wt\\AIDLC\\T0-LOCK-DUMMY-READ-DROP\\tests\\infra\\journal-lock.test.ts:276:15'
          failureType: 'testCodeFailure'
          error: 'READ_FAILED: EISDIR: illegal operation on a directory, read (D:\\tmp\\aidlc-red\\aidlc-OAiw1j\\j7.jsonl.append)'
          code: 'READ_FAILED'
          stack: |-
            readJson (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/state/store.ts:140:11)
            withLock.rank (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/state/journal.ts:152:7)
            withLock (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/state/store.ts:246:12)
            Journal.append (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/state/journal.ts:151:5)
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/tests/infra/journal-lock.test.ts:279:24)
            Test.runInAsyncScope (node:async_hooks:214:14)
            Test.run (node:internal/test_runner/test:1047:25)
            Test.start (node:internal/test_runner/test:944:17)
            TestContext.test (node:internal/test_runner/test:373:20)
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/tests/infra/journal-lock.test.ts:276:15)
          ...
        1..2
    not ok 6 - T0-LOCK-DUMMY-READ-DROP: a file at the lock record path refuses no append, stays as it was and leaves no lock [R1]
      ---
      duration_ms: 250.8134
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LOCK-DUMMY-READ-DROP\\tests\\infra\\journal-lock.test.ts:270:3'
      failureType: 'subtestsFailed'
      error: '2 subtests failed'
      code: 'ERR_TEST_FAILURE'
      ...
    # Subtest: a failed append releases the journal lock (regression control) [R3]
    ok 7 - a failed append releases the journal lock (regression control) [R3]
      ---
      duration_ms: 236.0828
      type: 'test'
      ...
    # Subtest: an append reached from inside another append of the same process is refused [R4]
    ok 8 - an append reached from inside another append of the same process is refused [R4]
      ---
      duration_ms: 2076.1595
      type: 'test'
      ...
    # Subtest: the actor is resolved before the lock and ts is read inside it [R1] [R7]
    ok 9 - the actor is resolved before the lock and ts is read inside it [R1] [R7]
      ---
      duration_ms: 882.0454
      type: 'test'
      ...
    # Subtest: an implicit ts is the clock as read, earlier than the head included, and an explicit ts is recorded as given [R1]
    ok 10 - an implicit ts is the clock as read, earlier than the head included, and an explicit ts is recorded as given [R1]
      ---
      duration_ms: 312.0604
      type: 'test'
      ...
    1..10
not ok 1 - T0-JOURNAL-APPEND-LOCK: Journal.append under one per-journal lock
  ---
  duration_ms: 48911.4471
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-LOCK-DUMMY-READ-DROP\\tests\\infra\\journal-lock.test.ts:116:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: acceptance 1: a queue built with timeoutMs 30 refuses a held lock with LOCKED after fewer than 20 clock reads, writing nothing [R1]
ok 2 - acceptance 1: a queue built with timeoutMs 30 refuses a held lock with LOCKED after fewer than 20 clock reads, writing nothing [R1]
  ---
  duration_ms: 112.5756
  type: 'test'
  ...
# Subtest: T0-LOCK-DUMMY-READ-DROP: a lock record that is not JSON refuses no queue mutation, stays as it was and leaves no lock [R2]
not ok 3 - T0-LOCK-DUMMY-READ-DROP: a lock record that is not JSON refuses no queue mutation, stays as it was and leaves no lock [R2]
  ---
  duration_ms: 194.1271
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LOCK-DUMMY-READ-DROP\\tests\\infra\\review-queue-lock-wait.test.ts:51:1'
  failureType: 'testCodeFailure'
  error: "MALFORMED_JSON: Expected property name or '}' in JSON at position 1 (line 1 column 2) (D:\\tmp\\aidlc-red\\aidlc-CxSW7Y\\_queue.json)"
  code: 'MALFORMED_JSON'
  stack: |-
    readJson (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/state/store.ts:146:11)
    file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/coordination/review-queue.ts:97:7
    withLock (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/state/store.ts:246:12)
    ReviewQueue.section (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/coordination/review-queue.ts:96:5)
    ReviewQueue.updatePool (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/src/coordination/review-queue.ts:117:17)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/tests/infra/review-queue-lock-wait.test.ts:57:24)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
  ...
# (node:31308) ExperimentalWarning: The MockTimers API is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: state/store updateJson (T1-STORE-CAS-2 acceptance 1)
    # Subtest: hands the change the stored record, writes its result and releases the lock
    ok 1 - hands the change the stored record, writes its result and releases the lock
      ---
      duration_ms: 220.4049
      type: 'test'
      ...
    # Subtest: a live lock refuses with StoreError LOCKED before the change runs and leaves the record byte-identical
    ok 2 - a live lock refuses with StoreError LOCKED before the change runs and leaves the record byte-identical
      ---
      duration_ms: 75.0881
      type: 'test'
      ...
    # Subtest: a change that throws writes nothing and releases the lock
    ok 3 - a change that throws writes nothing and releases the lock
      ---
      duration_ms: 85.4883
      type: 'test'
      ...
    # Subtest: a change that returns the record it received, or nothing, writes nothing and returns the stored record
    ok 4 - a change that returns the record it received, or nothing, writes nothing and returns the stored record
      ---
      duration_ms: 301.4139
      type: 'test'
      ...
    # Subtest: a lock whose owner process is gone is refused with LOCKED naming the lock file, the process id and when deleting it is safe, and it stays however old; a live owner keeps its lock however old [R7]
    ok 5 - a lock whose owner process is gone is refused with LOCKED naming the lock file, the process id and when deleting it is safe, and it stays however old; a live owner keeps its lock however old [R7]
      ---
      duration_ms: 154.7545
      type: 'test'
      ...
    # Subtest: a young lock is never taken over, even when its owner process is gone: the waiter refuses at the deadline
    ok 6 - a young lock is never taken over, even when its owner process is gone: the waiter refuses at the deadline
      ---
      duration_ms: 71.3354
      type: 'test'
      ...
    # Subtest: an exclusive create that fails for another reason (EACCES) propagates at once instead of waiting for the deadline
    ok 7 - an exclusive create that fails for another reason (EACCES) propagates at once instead of waiting for the deadline
      ---
      duration_ms: 4.3672
      type: 'test'
      ...
    # Subtest: a lock that changed hands during the change refuses the write with LOCK_LOST and leaves the new owner its lock
    ok 8 - a lock that changed hands during the change refuses the write with LOCK_LOST and leaves the new owner its lock
      ---
      duration_ms: 97.8344
      type: 'test'
      ...
    # Subtest: an exclusive create that fails with EPERM while the lock path exists (Windows, a lock being deleted) is busy: retried until the deadline, then LOCKED
    ok 9 - an exclusive create that fails with EPERM while the lock path exists (Windows, a lock being deleted) is busy: retried until the deadline, then LOCKED
      ---
      duration_ms: 301.6078
      type: 'test'
      ...
    1..9
ok 4 - state/store updateJson (T1-STORE-CAS-2 acceptance 1)
  ---
  duration_ms: 1318.6914
  type: 'suite'
  ...
# Subtest: one lock primitive in src (T1-STORE-CAS-2 acceptance 2)
    # Subtest: exclusive create ('wx'), sleepSync and Atomics.wait appear only in src/state/store.ts, the ship's CI poll sleep excepted by name, and mergeFindings nowhere
    ok 1 - exclusive create ('wx'), sleepSync and Atomics.wait appear only in src/state/store.ts, the ship's CI poll sleep excepted by name, and mergeFindings nowhere
      ---
      duration_ms: 96.053
      type: 'test'
      ...
    1..1
ok 5 - one lock primitive in src (T1-STORE-CAS-2 acceptance 2)
  ---
  duration_ms: 97.0447
  type: 'suite'
  ...
# Subtest: state/store updateJson lock ownership (T1-STORE-CAS-2)
    # Subtest: acceptance 13: no updateJson path unlinks a lock or a marker whose text is not its own, under a live, a stale, a replaced or its own lock [R7]
    ok 1 - acceptance 13: no updateJson path unlinks a lock or a marker whose text is not its own, under a live, a stale, a replaced or its own lock [R7]
      ---
      duration_ms: 450.9471
      type: 'test'
      ...
    # Subtest: acceptance 14: a lock file that cannot be read at the ownership check or the release leaves the change its result [R8]
    ok 2 - acceptance 14: a lock file that cannot be read at the ownership check or the release leaves the change its result [R8]
      ---
      duration_ms: 516.6867
      type: 'test'
      ...
    # Subtest: acceptance 15: an exclusive create that fails with EPERM while the lock path does not exist is retried twice and the third refusal propagates [R9] [T0-LOCK-EPERM-RETRY R1]
    ok 3 - acceptance 15: an exclusive create that fails with EPERM while the lock path does not exist is retried twice and the third refusal propagates [R9] [T0-LOCK-EPERM-RETRY R1]
      ---
      duration_ms: 81.6645
      type: 'test'
      ...
    # Subtest: acceptance 15: a lock whose stat fails with EPERM exists (Windows, being deleted): the waiter treats it as held and refuses with LOCKED [R9]
    ok 4 - acceptance 15: a lock whose stat fails with EPERM exists (Windows, being deleted): the waiter treats it as held and refuses with LOCKED [R9]
      ---
      duration_ms: 91.0681
      type: 'test'
      ...
    1..4
ok 6 - state/store updateJson lock ownership (T1-STORE-CAS-2)
  ---
  duration_ms: 1155.0887
  type: 'suite'
  ...
# Subtest: state/store updateJson: a lock being deleted (T1-STORE-CAS-2 sweep)
    # Subtest: a lock whose stat fails with EPERM is fresh however it names a dead owner: never taken over, the waiter refuses with LOCKED [R9]
    ok 1 - a lock whose stat fails with EPERM is fresh however it names a dead owner: never taken over, the waiter refuses with LOCKED [R9]
      ---
      duration_ms: 81.6578
      type: 'test'
      ...
    1..1
ok 7 - state/store updateJson: a lock being deleted (T1-STORE-CAS-2 sweep)
  ---
  duration_ms: 134.244
  type: 'suite'
  ...
# Subtest: state/store updateJson: the refusal and the EPERM scope (T1-STORE-CAS-2 sweep)
    # Subtest: a lock that names no process is refused as another writer's, never as a dead pid [R7]
    ok 1 - a lock that names no process is refused as another writer's, never as a dead pid [R7]
      ---
      duration_ms: 61.4727
      type: 'test'
      ...
    # Subtest: an exclusive create refused with EPERM while the lock path itself answers EPERM (Windows, being deleted) is busy: LOCKED at the deadline [R9]
    ok 2 - an exclusive create refused with EPERM while the lock path itself answers EPERM (Windows, being deleted) is busy: LOCKED at the deadline [R9]
      ---
      duration_ms: 138.731
      type: 'test'
      ...
    1..2
ok 8 - state/store updateJson: the refusal and the EPERM scope (T1-STORE-CAS-2 sweep)
  ---
  duration_ms: 208.6784
  type: 'suite'
  ...
# Subtest: state/store updateJson: the absent-path EPERM retry (T0-LOCK-EPERM-RETRY)
    # Subtest: T0-LOCK-EPERM-RETRY: one or two absent-path EPERM refusals are retried after the loop's wait, and the record is written [R1]
    ok 1 - T0-LOCK-EPERM-RETRY: one or two absent-path EPERM refusals are retried after the loop's wait, and the record is written [R1]
      ---
      duration_ms: 635.1239
      type: 'test'
      ...
    # Subtest: T0-LOCK-EPERM-RETRY: a create that finds the lock held gives no refusal back [R1]
    ok 2 - T0-LOCK-EPERM-RETRY: a create that finds the lock held gives no refusal back [R1]
      ---
      duration_ms: 59.2235
      type: 'test'
      ...
    # Subtest: T0-LOCK-EPERM-RETRY: the deadline crossed inside a wait ends the acquisition with no further create, by the EPERM after a counted refusal and by LOCKED after a held create [R2]
    ok 3 - T0-LOCK-EPERM-RETRY: the deadline crossed inside a wait ends the acquisition with no further create, by the EPERM after a counted refusal and by LOCKED after a held create [R2]
      ---
      duration_ms: 259.9869
      type: 'test'
      ...
    # Subtest: T0-LOCK-EPERM-RETRY: any other failure of the create propagates at once with no wait [R3]
    ok 4 - T0-LOCK-EPERM-RETRY: any other failure of the create propagates at once with no wait [R3]
      ---
      duration_ms: 131.6709
      type: 'test'
      ...
    1..4
ok 9 - state/store updateJson: the absent-path EPERM retry (T0-LOCK-EPERM-RETRY)
  ---
  duration_ms: 1094.0829
  type: 'suite'
  ...
# Subtest: withLock (T0-STORE-LOCK-SECTION)
    # Subtest: runs body once under <file>.lock holding the owner text body receives, returns its value and releases the lock [R1] [R2] [R4] [R10]
    ok 1 - runs body once under <file>.lock holding the owner text body receives, returns its value and releases the lock [R1] [R2] [R4] [R10]
      ---
      duration_ms: 67.5593
      type: 'test'
      ...
    # Subtest: rethrows the error object body throws and releases the lock [R3] [R4]
    ok 2 - rethrows the error object body throws and releases the lock [R3] [R4]
      ---
      duration_ms: 98.3623
      type: 'test'
      ...
    # Subtest: refuses before body runs: LOCKED under a live lock of another writer, the read error when the lock cannot be read [R5]
    ok 3 - refuses before body runs: LOCKED under a live lock of another writer, the read error when the lock cannot be read [R5]
      ---
      duration_ms: 129.2569
      type: 'test'
      ...
    1..3
ok 10 - withLock (T0-STORE-LOCK-SECTION)
  ---
  duration_ms: 296.6978
  type: 'suite'
  ...
# Subtest: lock-only sections take withLock (T0-STORE-LOCK-CALLERS)
    # Subtest: Journal.append and ReviewQueue.section each call withLock once and updateJson never [R1] [R2]
    ok 1 - Journal.append and ReviewQueue.section each call withLock once and updateJson never [R1] [R2]
      ---
      duration_ms: 140.7977
      type: 'test'
      ...
    # Subtest: T0-LOCK-DUMMY-READ-DROP: Journal.append and ReviewQueue.section read no lock record: no readJson call [R4]
    not ok 2 - T0-LOCK-DUMMY-READ-DROP: Journal.append and ReviewQueue.section read no lock record: no readJson call [R4]
      ---
      duration_ms: 18.8831
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LOCK-DUMMY-READ-DROP\\tests\\infra\\update-json.test.ts:629:3'
      failureType: 'testCodeFailure'
      error: |-
        src/state/journal.ts: mkdirSync, path.dirname, currentActor, withLock, readJson, z.unknown, this.head, nowIso, sha256, canonicalJson, JournalEvent.parse, appendFileSync, JSON.stringify
        
        true !== false
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: false
      actual: true
      operator: 'strictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LOCK-DUMMY-READ-DROP/tests/infra/update-json.test.ts:632:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: no file under src holds an updateJson call whose second argument is z.unknown() [R6]
    ok 3 - no file under src holds an updateJson call whose second argument is z.unknown() [R6]
      ---
      duration_ms: 1310.7076
      type: 'test'
      ...
    # Subtest: the guard finds the lock-only call "updateJson(`${file}.append`, z.unknown(), fn)" [R6]
    ok 4 - the guard finds the lock-only call "updateJson(`${file}.append`, z.unknown(), fn)" [R6]
      ---
      duration_ms: 0.7024
      type: 'test'
      ...
    # Subtest: the guard finds the lock-only call "updateJson(path.join(this.dir, LOCK_RECORD), z.unknown(), fn)" [R6]
    ok 5 - the guard finds the lock-only call "updateJson(path.join(this.dir, LOCK_RECORD), z.unknown(), fn)" [R6]
      ---
      duration_ms: 0.2338
      type: 'test'
      ...
    # Subtest: the guard finds the lock-only call "updateJson(path.join(resolveDir(), name), z.unknown(), fn)" [R6]
    ok 6 - the guard finds the lock-only call "updateJson(path.join(resolveDir(), name), z.unknown(), fn)" [R6]
      ---
      duration_ms: 0.3922
      type: 'test'
      ...
    # Subtest: the guard finds the lock-only call "updateJson( file ,\\n  z . unknown ( ) , fn)" [R6]
    ok 7 - the guard finds the lock-only call "updateJson( file ,\\n  z . unknown ( ) , fn)" [R6]
      ---
      duration_ms: 0.3029
      type: 'test'
      ...
    # Subtest: the guard finds the lock-only call "updateJson<unknown>(file, z.unknown(), fn)" [R6]
    ok 8 - the guard finds the lock-only call "updateJson<unknown>(file, z.unknown(), fn)" [R6]
      ---
      duration_ms: 0.2468
      type: 'test'
      ...
    # Subtest: the guard reads only the calls of the named method [R1] [R2]
    ok 9 - the guard reads only the calls of the named method [R1] [R2]
      ---
      duration_ms: 1.1914
      type: 'test'
      ...
    # Subtest: the guard finds no lock-only call with a record schema [R6]
    ok 10 - the guard finds no lock-only call with a record schema [R6]
      ---
      duration_ms: 0.5087
      type: 'test'
      ...
    1..10
not ok 11 - lock-only sections take withLock (T0-STORE-LOCK-CALLERS)
  ---
  duration_ms: 1476.6679
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-LOCK-DUMMY-READ-DROP\\tests\\infra\\update-json.test.ts:622:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..11
# tests 48
# suites 9
# pass 43
# fail 5
# cancelled 0
# skipped 0
# todo 0
# duration_ms 49925.6535
```
