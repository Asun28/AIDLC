---
id: T0-LEDGER-READS-STRICT
title: "`OperationLedger.listStrict` reads the operation ledger strictly, and `ReleaseRunner` reads it through that method in place of its own `strictLedger`"
status: merged
branch: T0-LEDGER-READS-STRICT
worktree: D:\wt\AIDLC\T0-LEDGER-READS-STRICT
allow_paths:
  - src/coordination/reconcile.ts
  - src/loop/release-runner.ts
  - tests/infra/reconcile.test.ts
  - tests/surface/ledger-open-sets.test.ts
  - changelog.d/T0-LEDGER-READS-STRICT.md
  - specs/tasks/T0-LEDGER-READS-STRICT.md
dod_command: npm run typecheck && node --test tests/infra/reconcile.test.ts tests/infra/ledger-update.test.ts tests/surface/ledger-open-sets.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/release-report-step.test.ts tests/scenarios/health-op.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `OperationLedger.listStrict()` shall return the record of each name in the ledger directory that ends in `.json`, sorted by `intentRecordedAt` and then by `id`.
  - R2. When the ledger directory does not exist, `OperationLedger.listStrict()` shall return an empty list.
  - R3. When the read of a listed `.json` entry fails, ENOENT included, `OperationLedger.listStrict()` shall throw a `StoreError` with code `READ_FAILED`, the entry's path and the message of the read error.
  - R4. When a listed entry is not JSON or fails the `OperationRecord` schema, `OperationLedger.listStrict()` shall throw `MALFORMED_JSON` or `SCHEMA_VIOLATION` with the detail that `strictLedger` gives on the base.
  - R5. For each filter, `OperationLedger.list` shall return the records it returns on the base.
  - R6. `ReleaseRunner.releaseLeases` shall make each of its two ledger reads through `OperationLedger.listStrict()`, at the place and in the lock section where the base reads through `strictLedger`.
  - R7. `src/loop/release-runner.ts` shall hold no match of `/\b(?:readdirSync|readFileSync|strictLedger)\b/g`.
  - R8. `changelog.d/T0-LEDGER-READS-STRICT.md` shall hold one line that states the deliverable.
  - R9. When the directory cannot be listed for a cause other than ENOENT, `OperationLedger.listStrict()` shall throw `READ_FAILED` with the directory path and the message of the listing error.
  - R10. `OperationLedger.listStrict()` shall read the listed entries in the order of the directory listing, so the first entry that fails in that order gives the error.
acceptance:
  - 1. `tests/infra/reconcile.test.ts`, new test `T0-LEDGER-READS-STRICT acceptance 1`. A ledger directory holds records `op-z` at `iso(0)` and `op-a`, `op-a-b` at `iso(1)`, written as JSON files. It also holds `op-c.json.tmp-1-0123abcd` and `op-d.JSON`, each with the text `{`. The ids of `listStrict()` deep-equal `['op-z', 'op-a', 'op-a-b']`. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`. A ledger whose directory does not exist returns `[]` from `listStrict()`. [R2] [dod arm 2]
  - 3. Same file, test `acceptance 3`, one row each. A link `op-gone.json` to a missing target (`symlinkSync` type `junction`) throws `READ_FAILED` with that path. An entry `{` throws `MALFORMED_JSON`. An entry `{}` throws `SCHEMA_VIOLATION`. A regular file at the ledger path throws `READ_FAILED` with that path. Each assertion checks the error is a `StoreError` and compares `code`, `file` and the whole `message`. The link row builds its expected message from the error that `readFileSync` of the link throws in the test. The other rows build it from `JSON.parse`, the schema issues and `readdirSync` the same way. [R3] [R4] [R9] [dod arm 2]
  - 4. `tests/surface/ledger-open-sets.test.ts`, new test `T0-LEDGER-READS-STRICT acceptance 4`. The matched texts of the R7 regex in `src/loop/release-runner.ts` deep-equal `[]`. [R7] [dod arm 1] [dod arm 2]
  - 5. The base tests of the DoD files pass with one line changed: test 3 of `ledger-open-sets.test.ts` pins the two declarations of `reconcile.ts` at their new lines, one below `:29` and `:31`. They hold the `list` and `unresolved` rows of `reconcile.test.ts` and the lease cleanup rows of `release-lease.test.ts`, among them `a ledger entry that is listed and cannot be read keeps every lease`. [R2] [R3] [R4] [R5] [R6] [dod arm 2]
  - 6. `npm run typecheck` exits 0, with `tests/surface/layers.test.ts` and `tests/surface/export-importers.test.ts`. [R7] [dod arm 1]
  - 7. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R8] [dod arm 2]
  - 8. RED receipt: the complete raw TAP of items 1 to 4 on the base. Items 1 to 3 fail with `listStrict is not a function`; item 4 fails with its matches. [R1] [R2] [R3] [R4] [R7] [R9]
  - 9. Guard sweep in the attempt evidence. Each row is an edit of `listStrict`, run alone against `tests/infra/reconcile.test.ts`, then restored by copy. Dropping the `id` tie-break fails item 1. Reading each entry through `readJson` and throwing a new `READ_FAILED` on `undefined` fails the link row of item 3. Returning `[]` for every listing error fails the regular-file row. [R1] [R3] [R9] [dod arm 2]
  - 10. Reviewer-verified against the diff. The first read of `releaseLeases` stays before the attempt section. The second stays inside the lease section of its key. `list` and its sort are unchanged. `listStrict` maps the names of `readDirNames(this.dir)` in their listed order, with no sort before the reads. [R5] [R6] [R10]
depends_on: []
budget: 140
tdd: true
sweep: "Main 5882b793. `grep -n 'strictLedger\\|readdirSync\\|readFileSync\\|StoreError\\|path\\.' src/loop/release-runner.ts`: the definition with its doc comment `:206-235`; the calls `:262` (before the attempt section) and `:284` (inside `this.leases.update(key, ...)`); the imports `:9` (`readFileSync`, `readdirSync`, `statSync`), `:10` (`path`) and `:22` (`StoreError`), each used only by `strictLedger` but `statSync` (`:55`). In `src/coordination/reconcile.ts`, `list` `:53-59` reads through `listJsonFiles` and `readJson`; it drops an entry that `readJson` reads as absent, and `readJson` drops the message of that ENOENT error, so `listStrict` keeps its own entry read. `readDirNames` (`src/state/store.ts:166`) lists a directory with the rule of the `strictLedger` listing: ENOENT gives none, any other error throws `READ_FAILED` with its message. `listJsonFiles` sorts the names, so `listStrict` does not use it. `ledger-open-sets.test.ts:82` pins the two open-set declarations at `reconcile.ts:29` and `:31`; the new `node:fs` import moves both down one line. Text readers: `release-lease.test.ts:952`, `directive-base.test.ts:23`, `grace-once.test.ts:12` (release-runner.ts); `ledger-open-sets.test.ts:94` (reconcile.ts); `ledger-update.test.ts:63` imports reconcile.ts at run time; `bench.test.ts:253`, `review-bench.test.ts:424` (all of `src/`). No test names `strictLedger`. `docs/OPERATIONS.md:277` describes the strict read and stays true. Issue 536 cited `release-runner.ts:200-223` and `reconcile.ts:45-51` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "Card 1 of issue 536, the named open-status sets: done by T0-LEDGER-OPEN-SETS (PR 761), T0-LEDGER-OPEN-SETS-GUARD (PR 764) and T0-LEDGER-OPEN-SETS-LINES (PR 833)"
  - "The owner decision of issue 536: whether the takeover inside `close` (`card-runner.ts:3840`) and `takeover` (`:1444`) use one rule. Both keep their sets"
  - "Side question: `src/audit/verifier.ts:92` tests `intended`, `issued`, `running` inline and leaves `UNKNOWN` out; it stays as it is"
  - "A strict mode of `list` or a filter on `listStrict`: the callers filter its result"
  - "Any change of the cleanup narration, the leases kept or the order of checks in `releaseLeases`"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-TEMP-CHECKOUT-BENCH to T0-CONFIG-DEFAULTS-ONE. Item 4 asserts on the matched texts (T0-TEMP-CHECKOUT-BENCH). Write the R7 regex through a script file that builds each backslash with String.fromCharCode(92). Read its bytes back before RED (T0-MERGE-TOKEN-ONE). Pass a function as any String.replace replacement in a script that moves code (T0-CONFIG-DEFAULTS-ONE). The guard sweep runs on `listStrict` and not only on the callers (T0-JOURNAL-PAYLOAD-AUDIT). No new test reads a whole directory, so `check:tree` needs no new entry; `ledger-open-sets.test.ts` is already listed. `listStrict` is a method, not an exported value: `public-surface.txt` and `export-importers.test.ts` do not change. No new src file: the bench startFsCalls count does not move. `reconcile.ts` gains a `node:fs` import, a built-in. `removed-surface.test.ts` pins no sentence of either source file. Wait for the DoD exit; edit no test while a run reads it; check `loopDod.timedOut` and cite the loop-run DoD time (T0-TEMP-CHECKOUT-REPRO, T0-LOCK-ORDER-HARNESS, T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. Neither source file is in the verify-card-run-writes coverage record. Busy files: none of the six; `card-runner.ts` is not touched. Open cards that list `release-runner.ts` or `reconcile.ts` (T0-STORE-READ-ENOENT, T0-STAGING-LEASE-RELEASE, T0-OP-TIMESTAMP-NOW, T1-STORE-CAS) are each superseded by a merged or later card. Issue 536, audit index 532; card 2 of the issue, the only one left."
---

# T0-LEDGER-READS-STRICT

From issue 536 (audit index 532). Card 2 of the issue; card 1 merged as three cards.

## Deliverable
`OperationLedger` reads its directory strictly through a new method, `listStrict`. `ReleaseRunner` calls it and no longer reads the ledger files itself.

## Design
- `listStrict()` is the body of `strictLedger`, moved. It lists with `readDirNames(this.dir)` in place of its own `readdirSync` and catch. It keeps the `.json` filter, the entry read with `readFileSync` and `JSON.parse`, the error mapping and the sort.
- It does not read entries through `readJson`: `readJson` returns `undefined` on ENOENT and drops the error message, which the cleanup narration prints.
- `src/coordination/reconcile.ts` imports `readFileSync` from `node:fs`, and `StoreError` and `readDirNames` from `src/state/store.ts`.
- `ReleaseRunner` replaces `this.strictLedger()` with `this.ops.listStrict()` at both calls. It deletes `strictLedger`, its doc comment, the `path` import, the `StoreError` import, and `readFileSync` and `readdirSync` from the `node:fs` import.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/reconcile.test.ts tests/infra/ledger-update.test.ts tests/surface/ledger-open-sets.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/release-report-step.test.ts tests/scenarios/health-op.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 fail on the base and pass after; every base test passes on both.

## Budget
Net changed lines, added plus deleted.

| Part | Lines |
|---|---|
| `src/coordination/reconcile.ts` (method 18, doc comment 4, imports 3) | 25 |
| `src/loop/release-runner.ts` (`strictLedger` and its comment 31, two calls 4, three imports 4) | 39 |
| `tests/infra/reconcile.test.ts` (three tests, a record writer, expected messages, imports) | 55 |
| `tests/surface/ledger-open-sets.test.ts` (one test, header line, the pinned line of test 3) | 9 |
| Changelog fragment | 1 |
| Margin | 11 |

## Attempt evidence

Base b7902cba. RED commit 7b5b9f3d (tests only). Diff outside this card file: 138 lines (budget 140).

Site check on base b7902cba against the card sweep (main 5882b793): every cited line holds its cited text. `strictLedger` and its doc comment are at `release-runner.ts:206-235`, the calls at `:262` and `:284`, the imports at `:9`, `:10` and `:22`, `statSync` at `:55`. `list` is at `reconcile.ts:53-59`, `readDirNames` at `store.ts:166`, the pinned scan at `ledger-open-sets.test.ts:82`. No site moved.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/reconcile.test.ts` `T0-LEDGER-READS-STRICT acceptance 1` | fails on base (`listStrict is not a function`), passes |
| 2 | same file, `acceptance 2` | fails on base (`listStrict is not a function`), passes |
| 3 | same file, `acceptance 3`, four tests: link (R3), `{` (R4), `{}` (R4), regular file (R9) | each fails on base (`listStrict is not a function`), passes |
| 4 | `tests/surface/ledger-open-sets.test.ts` `acceptance 4` | fails on base with seven matches, passes |
| 5 | DoD files; the one base line changed is test 3 of `ledger-open-sets.test.ts` (`:29`, `:31` to `:30`, `:32`) | passes, DoD exit 0 |
| 6 | `npm run typecheck` (tsc, `check:tree`) in the DoD | passes, DoD exit 0 |
| 7 | `tests/surface/changelog-fragments.test.ts` in the DoD | passes, DoD exit 0 |
| 8 | RED TAP below, the final test text run against the base sources of `reconcile.ts` and `release-runner.ts` | items 1 to 4 fail, 7 of 7 |
| 9 | guard sweep table below | G1, G2, G3 fail their named test |
| 10 | reviewer, against the diff | for R3 |

`tests/surface/removed-surface.test.ts` run alone on the candidate: 19 of 19 pass.

### Guard sweep
Each edit of `listStrict` was run alone against `tests/infra/reconcile.test.ts`, then restored by copy (`D:\tmp\aidlc-ledger\mutate.mjs`, outside the worktree).

| Guard | Loosened form | Result |
|---|---|---|
| G1 `id` tie-break of the sort | sort by `intentRecordedAt` only | fails `acceptance 1` |
| G2 entry read keeps the read error | `readJson`, then a new `READ_FAILED` on `undefined` | fails `acceptance 3, R3` (link row) |
| G3 listing errors other than ENOENT throw | `[]` for every listing error | fails `acceptance 3, R9` (regular-file row) |
| G4 `.json` name filter | names that hold `.json` in any letter case | fails `acceptance 1` |

### RED TAP
Command: `node --test --test-name-pattern "T0-LEDGER-READS-STRICT" tests/infra/reconcile.test.ts tests/surface/ledger-open-sets.test.ts`, exit 1.

```
TAP version 13
# Subtest: T0-LEDGER-READS-STRICT
    # Subtest: T0-LEDGER-READS-STRICT acceptance 1, R1: listStrict returns each .json record, sorted by intentRecordedAt then id
    not ok 1 - T0-LEDGER-READS-STRICT acceptance 1, R1: listStrict returns each .json record, sorted by intentRecordedAt then id
      ---
      duration_ms: 16.3584
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEDGER-READS-STRICT\\tests\\infra\\reconcile.test.ts:161:3'
      failureType: 'testCodeFailure'
      error: '(intermediate value).listStrict is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEDGER-READS-STRICT/tests/infra/reconcile.test.ts:166:47)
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
    # Subtest: T0-LEDGER-READS-STRICT acceptance 2, R2: listStrict of a ledger whose directory does not exist is empty
    not ok 2 - T0-LEDGER-READS-STRICT acceptance 2, R2: listStrict of a ledger whose directory does not exist is empty
      ---
      duration_ms: 0.2147
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEDGER-READS-STRICT\\tests\\infra\\reconcile.test.ts:169:3'
      failureType: 'testCodeFailure'
      error: '(intermediate value).listStrict is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEDGER-READS-STRICT/tests/infra/reconcile.test.ts:170:69)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: T0-LEDGER-READS-STRICT acceptance 3, R3: a listed link to a missing target throws READ_FAILED with its path
    not ok 3 - T0-LEDGER-READS-STRICT acceptance 3, R3: a listed link to a missing target throws READ_FAILED with its path
      ---
      duration_ms: 1.8087
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEDGER-READS-STRICT\\tests\\infra\\reconcile.test.ts:197:5'
      failureType: 'testCodeFailure'
      error: 'TypeError: (intermediate value).listStrict is not a function'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEDGER-READS-STRICT/tests/infra/reconcile.test.ts:201:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T0-LEDGER-READS-STRICT acceptance 3, R4: an entry that is not JSON throws MALFORMED_JSON
    not ok 4 - T0-LEDGER-READS-STRICT acceptance 3, R4: an entry that is not JSON throws MALFORMED_JSON
      ---
      duration_ms: 1.1087
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEDGER-READS-STRICT\\tests\\infra\\reconcile.test.ts:197:5'
      failureType: 'testCodeFailure'
      error: 'TypeError: (intermediate value).listStrict is not a function'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEDGER-READS-STRICT/tests/infra/reconcile.test.ts:201:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T0-LEDGER-READS-STRICT acceptance 3, R4: an entry that fails the OperationRecord schema throws SCHEMA_VIOLATION
    not ok 5 - T0-LEDGER-READS-STRICT acceptance 3, R4: an entry that fails the OperationRecord schema throws SCHEMA_VIOLATION
      ---
      duration_ms: 7.0359
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEDGER-READS-STRICT\\tests\\infra\\reconcile.test.ts:197:5'
      failureType: 'testCodeFailure'
      error: 'TypeError: (intermediate value).listStrict is not a function'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEDGER-READS-STRICT/tests/infra/reconcile.test.ts:201:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T0-LEDGER-READS-STRICT acceptance 3, R9: a regular file at the ledger path throws READ_FAILED with that path
    not ok 6 - T0-LEDGER-READS-STRICT acceptance 3, R9: a regular file at the ledger path throws READ_FAILED with that path
      ---
      duration_ms: 1.3314
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEDGER-READS-STRICT\\tests\\infra\\reconcile.test.ts:197:5'
      failureType: 'testCodeFailure'
      error: 'TypeError: (intermediate value).listStrict is not a function'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEDGER-READS-STRICT/tests/infra/reconcile.test.ts:201:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..6
not ok 1 - T0-LEDGER-READS-STRICT
  ---
  duration_ms: 34.4562
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-LEDGER-READS-STRICT\\tests\\infra\\reconcile.test.ts:157:1'
  failureType: 'subtestsFailed'
  error: '6 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-LEDGER-READS-STRICT acceptance 4, R7: release-runner.ts holds no readdirSync, readFileSync or strictLedger
not ok 2 - T0-LEDGER-READS-STRICT acceptance 4, R7: release-runner.ts holds no readdirSync, readFileSync or strictLedger
  ---
  duration_ms: 2.8783
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LEDGER-READS-STRICT\\tests\\surface\\ledger-open-sets.test.ts:101:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   'readFileSync',
    +   'readdirSync',
    +   'strictLedger',
    +   'readdirSync',
    +   'readFileSync',
    +   'strictLedger',
    +   'strictLedger'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'readFileSync'
    1: 'readdirSync'
    2: 'strictLedger'
    3: 'readdirSync'
    4: 'readFileSync'
    5: 'strictLedger'
    6: 'strictLedger'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEDGER-READS-STRICT/tests/surface/ledger-open-sets.test.ts:103:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..2
# tests 7
# suites 1
# pass 0
# fail 7
# cancelled 0
# skipped 0
# todo 0
# duration_ms 614.475
```

## PR summary

### What
`OperationLedger` gains `listStrict()`, which reads the operation ledger strictly. `ReleaseRunner` now calls it and no longer reads ledger files itself.

### Why / Intent
Issue 536, card 2: the strict reader lived in `ReleaseRunner` as `strictLedger`, beside the ledger class it read. The option not taken was to read entries through `readJson`. That would drop the ENOENT message that the lease cleanup narration prints.

### How / Behaviour
The body of `strictLedger` moved to `src/coordination/reconcile.ts` as it was. It lists the directory with `readDirNames`, which has the same rule: ENOENT gives none, other errors throw `READ_FAILED`. The `.json` filter, entry reads, error codes, read order and sort do not change.
Read `src/coordination/reconcile.ts`, then `src/loop/release-runner.ts`, then the two test files.

### System impact
Callers, operators and stored state see no change.
CLI/API/state compatibility: Not applicable: no command, option, exit code, key or record changes. `listStrict` is a method, not a new export.
Performance and resource lifetime: The same directory listing and file reads as before, in the same order.
Concurrency and locking: Both reads stay at their old places, the first before the attempt section and the second inside the lease section of its key.

### Security
Permissions and trust boundaries: Not applicable: the code reads the same ledger directory as before.
Untrusted input: Ledger files are parsed with the `OperationRecord` schema, as before.
Secrets and personal data: Not applicable: error text is the same as before.
Dependency changes: Not applicable: `node:fs` is a built-in.

### Tests and review
`tests/infra/reconcile.test.ts` adds acceptance 1 to 3: the filter and sort, the missing directory, and four error rows. `tests/surface/ledger-open-sets.test.ts` adds acceptance 4: no direct ledger read in `release-runner.ts`.
Failure cases: a link to nothing, bad JSON, a schema failure and a file at the ledger path each have a test.
Evidence and verification limits: The card DoD passed on Windows with Node 22. CI runs the full suite and the build.

### Risk
Low: the method body moved unchanged, and the release lease tests pass unchanged.
Failure and detection: A wrong read shows in the cleanup narration as "The operation ledger could not be read", with the store error.
Rollback and state recovery: Revert the commit. The change writes no state.

### Ownership
Card T0-LEDGER-READS-STRICT, goal g-20261207010452-187e1a, issue 536.

### Docs
Not applicable: `docs/OPERATIONS.md` describes the strict read and stays true. The changelog fragment records the change.
