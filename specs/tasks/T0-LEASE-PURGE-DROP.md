---
id: T0-LEASE-PURGE-DROP
title: "`LeaseStore.purgeReleased`, which no code under src/, bench/ or bin/ calls and which would restart a lease at generation 0, is removed"
status: merged
branch: T0-LEASE-PURGE-DROP
worktree: D:\wt\AIDLC\T0-LEASE-PURGE-DROP
allow_paths:
  - src/coordination/lease.ts
  - tests/infra/lease.test.ts
  - tests/scenarios/health-op.test.ts
  - tests/scenarios/two-windows.test.ts
  - changelog.d/T0-LEASE-PURGE-DROP.md
  - specs/tasks/T0-LEASE-PURGE-DROP.md
dod_command: npm run typecheck && node --test tests/infra/lease.test.ts tests/scenarios/health-op.test.ts tests/scenarios/two-windows.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `LeaseStore` shall have no `purgeReleased` method.
  - R2. The test of two-windows.test.ts that relied on `purgeReleased` to restart a lease at generation 0 shall delete the released file of the key with `unlinkSync` and keep its assertions.
  - R3. `changelog.d/T0-LEASE-PURGE-DROP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/lease.test.ts` asserts that `'purgeReleased' in LeaseStore.prototype` is false. RED on the base. [R1] [dod arm 2]
  - 2. `git grep -n purgeReleased -- src bench bin` finds nothing, and under tests/ it finds only the assertion of acceptance 1 (reviewer-verified against the diff). The base lease.test.ts lines that call it (the end of the re-acquire test and the test "purging a released lease takes its lock") are removed, and so is the `purgeReleased` override of `CountingLeases` in health-op.test.ts. [R1]
  - 3. `tests/scenarios/two-windows.test.ts` replaces the one `purgeReleased` call with `unlinkSync(fx.leases.releasedFile(key(id)))`; its generation assertions and refusal texts are unchanged and pass. [R2] [dod arm 2]
  - 4. Every other test of the DoD files passes with no line changed. [R1] [dod arm 2]
  - 5. `tests/surface/changelog-fragments.test.ts` passes with the fragment of R3. [R3] [dod arm 2]
depends_on: [T0-LEASE-RELEASED-DIR]
budget: 50
tdd: true
sweep: "git grep -n purgeReleased at main 1b6a2e3f: src/coordination/lease.ts:150 (the method); tests/infra/lease.test.ts:115-119 and :164-177; tests/scenarios/health-op.test.ts:370-373 (`CountingLeases` override); tests/scenarios/two-windows.test.ts:1299. No caller under src/, bench/ or bin/. No match in docs/, README.md or templates/. Merged cards that name it (T0-HEALTH-OP-SIGNALS) are records and stay unchanged. `tests/surface/public-surface.txt` lists `LeaseStore`, not its methods."
non_goals:
  - "any other `LeaseStore` method, including `list`, which also has no caller under src/"
  - "the text of merged cards that name `purgeReleased`"
hygiene: "Owner decision of 2026-12-06 on issue 583: released leases move to `leases/released/`, so generations are kept. A method that deletes a released record contradicts that, and nothing calls it. Checked on 2026-12-06 against the ten newest lessons of docs/LESSONS.md. The RED receipt is the complete TAP output (T0-SWEEP3-METHODS). TEMP, TMP and saved output go to a scratch directory of this lane outside the user profile (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE)."
---

# T0-LEASE-PURGE-DROP

From issue 583. Card 2 of 2, after T0-LEASE-RELEASED-DIR.

## Deliverable
`LeaseStore` has no method that deletes a released lease record.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/lease.test.ts tests/scenarios/health-op.test.ts tests/scenarios/two-windows.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the prototype check passes; the two-windows generation test passes with the released file deleted by hand.

## PR summary

### What
`LeaseStore` loses `purgeReleased`, the one method that deleted a released lease record. No code under `src/`, `bench/` or `bin/` called it.

### Why / Intent
Issue 583, part 2, after T0-LEASE-RELEASED-DIR. The owner decided on 2026-12-06 that released leases stay under `leases/released/` so generations continue. `purgeReleased` deleted that record, so the next claim restarted at generation 0. Keeping it as housekeeping was not taken: no caller exists, and it contradicts the decision.

### How / Behaviour
`src/coordination/lease.ts` drops the method. The tests that called it change: `lease.test.ts` drops the purge test and the purge lines of the re-acquire test, `health-op.test.ts` drops the `CountingLeases` override, and `two-windows.test.ts` deletes the released file with `unlinkSync`.

### System impact
CLI/API/state compatibility: `LeaseStore.purgeReleased` is gone from the library class. No CLI command, option, exit code or stored record changes.
Performance and resource lifetime: Not applicable: no runtime path called the method.
Concurrency and locking: Not applicable: no lock is added or removed on a runtime path.

### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
`lease.test.ts` gains a test that `'purgeReleased' in LeaseStore.prototype` is false. `two-windows.test.ts` keeps its generation assertions and refusal texts with the released file deleted by hand.
Failure cases: Not applicable: the change removes a method and adds no failure path.
Evidence and verification limits: the DoD ran on Windows in the card worktree with exit 0. CI runs the full suite and the build.

### Risk
Low. The method had no caller outside tests.
Failure and detection: a remaining caller fails `npm run typecheck`, which CI runs.
Rollback and state recovery: revert the commit. The change writes no state.

### Ownership
Card T0-LEASE-PURGE-DROP, goal g-20261206110317-a3c400, issue 583.

### Docs
Not applicable: no document names `purgeReleased`. `changelog.d/T0-LEASE-PURGE-DROP.md` records the change.

## Attempt evidence

| Item | Proof | Result |
| --- | --- | --- |
| 1 | `lease.test.ts` `T0-LEASE-PURGE-DROP acceptance 1`: `'purgeReleased' in LeaseStore.prototype` is false. RED on base 1001fc32 (commit 2fd47a18): `true !== false` | pass |
| 2 | `git grep -n purgeReleased -- src bench bin` prints nothing; under `tests/` it prints only `tests/infra/lease.test.ts:132` (the acceptance 1 assertion). The re-acquire test loses its purge call and released-file assertion; the test "purging a released lease takes its lock" and the `CountingLeases` override are removed | pass |
| 3 | `two-windows.test.ts` `reclaim` calls `unlinkSync(fx.leases.releasedFile(key(id)))`; its generation assertions and refusal texts are unchanged; the test passes in the DoD | pass |
| 4 | Every other test of the DoD files passes with no line changed (DoD below: 90 tests, 0 fail) | pass |
| 5 | `changelog.d/T0-LEASE-PURGE-DROP.md`, one line; `changelog-fragments.test.ts` passes in the DoD | pass |

Sites moved since the card's sweep at 1b6a2e3f (checked at base 1001fc32, after PR 818): the method is at `lease.ts:162`; the re-acquire lines are `lease.test.ts:125-130` and the purge test `:177-190`; `health-op.test.ts:370-373` and `two-windows.test.ts:1299` did not move. Two comment lines change beside the edited lines: the re-acquire test comment drops "purging removes only released files", and the `two-windows.test.ts` comment at :1295-1296 says the released file was deleted.

Budget: 42 lines added plus deleted outside the card file (src 8, tests 33, changelog 1) of 50.

Guard sweep: the change adds no guard. It removes one method. Loosened form: the method restored on the candidate makes acceptance 1 fail (the RED run below). equivalent: none.

DoD, `npm run typecheck && node --test tests/infra/lease.test.ts tests/scenarios/health-op.test.ts tests/scenarios/two-windows.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts`, TEMP and TMP set to `D:\tmp\aidlc-purge`, exit 0 in 620 s on a loaded Windows host (`check:tree` 209 pass, 0 fail). Test summary:

```text
1..75
# tests 90
# suites 1
# pass 90
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 552544.507
```

RED, `node --test tests/infra/lease.test.ts` at commit 2fd47a18 (the acceptance 1 test on base 1001fc32 sources), TEMP and TMP set to `D:\tmp\aidlc-purge`, exit 1:

```text
TAP version 13
# Subtest: coordination/lease (Q23 shared ownership, generations, fencing)
    # Subtest: Q23: two windows claiming one card produce exactly one writer
    ok 1 - Q23: two windows claiming one card produce exactly one writer
      ---
      duration_ms: 1084.2439
      type: 'test'
      ...
    # Subtest: Q23: an expired lease is reported as expired, never silently taken
    ok 2 - Q23: an expired lease is reported as expired, never silently taken
      ---
      duration_ms: 565.9889
      type: 'test'
      ...
    # Subtest: Q23: takeover is refused until the old owner effects are reconciled
    ok 3 - Q23: takeover is refused until the old owner effects are reconciled
      ---
      duration_ms: 715.821
      type: 'test'
      ...
    # Subtest: Q23: takeover advances the generation and fences the stale writer
    ok 4 - Q23: takeover advances the generation and fences the stale writer
      ---
      duration_ms: 1630.3223
      type: 'test'
      ...
    # Subtest: Q23: a released lease can be re-acquired with generation+1
    ok 5 - Q23: a released lease can be re-acquired with generation+1
      ---
      duration_ms: 1963.708
      type: 'test'
      ...
    # Subtest: T0-LEASE-PURGE-DROP acceptance 1: a lease store has no method that deletes a released lease record
    not ok 6 - T0-LEASE-PURGE-DROP acceptance 1: a lease store has no method that deletes a released lease record
      ---
      duration_ms: 1.4006
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEASE-PURGE-DROP\\tests\\infra\\lease.test.ts:133:3'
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
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEASE-PURGE-DROP/tests/infra/lease.test.ts:134:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T1-STORE-CAS-2 acceptance 3: with a live lease lock, claim, takeover, heartbeat and release each refuse with a locked message and leave the record byte-identical
    ok 7 - T1-STORE-CAS-2 acceptance 3: with a live lease lock, claim, takeover, heartbeat and release each refuse with a locked message and leave the record byte-identical
      ---
      duration_ms: 710.7815
      type: 'test'
      ...
    # Subtest: T1-STORE-CAS-2: releasing a lease that does not exist writes no record and leaves no lock
    ok 8 - T1-STORE-CAS-2: releasing a lease that does not exist writes no record and leaves no lock
      ---
      duration_ms: 125.375
      type: 'test'
      ...
    # Subtest: T1-STORE-CAS-2: a lease store's lock options reach its lock: a crashed writer's lock is refused at this store's deadline, naming its pid, and stays
    ok 9 - T1-STORE-CAS-2: a lease store's lock options reach its lock: a crashed writer's lock is refused at this store's deadline, naming its pid, and stays
      ---
      duration_ms: 179.3017
      type: 'test'
      ...
    # Subtest: T1-STORE-CAS-2: purging a released lease takes its lock: with the lock held it refuses and the record stays
    ok 10 - T1-STORE-CAS-2: purging a released lease takes its lock: with the lock held it refuses and the record stays
      ---
      duration_ms: 1252.3188
      type: 'test'
      ...
    # Subtest: T0-CARD-LEASE-HEARTBEAT acceptance 9: heartbeat refuses a released lease under its lock and leaves the record byte-identical
    ok 11 - T0-CARD-LEASE-HEARTBEAT acceptance 9: heartbeat refuses a released lease under its lock and leaves the record byte-identical
      ---
      duration_ms: 982.3765
      type: 'test'
      ...
    # Subtest: T0-LEASE-RELEASED-DIR acceptance 1 and 2: a release moves the record to released/ under the top-level lock, and a claim writes the top level only and continues the generation [R1] [R2] [R3] [R4] [R5]
    ok 12 - T0-LEASE-RELEASED-DIR acceptance 1 and 2: a release moves the record to released/ under the top-level lock, and a claim writes the top level only and continues the generation [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 2205.3029
      type: 'test'
      ...
    # Subtest: T0-LEASE-RELEASED-DIR acceptance 3: with the top-level lock held, claim and takeover of a record stored under released/ refuse locked and write nothing [R3]
    ok 13 - T0-LEASE-RELEASED-DIR acceptance 3: with the top-level lock held, claim and takeover of a record stored under released/ refuse locked and write nothing [R3]
      ---
      duration_ms: 1135.4386
      type: 'test'
      ...
    # Subtest: T0-LEASE-RELEASED-DIR acceptance 4: a release whose move to released/ fails throws, and the live top-level record stays in force [R1] [R4]
    ok 14 - T0-LEASE-RELEASED-DIR acceptance 4: a release whose move to released/ fails throws, and the live top-level record stays in force [R1] [R4]
      ---
      duration_ms: 1485.8638
      type: 'test'
      ...
    # Subtest: T0-LEASE-RELEASED-DIR acceptance 5: a released record left at the top level stays there until a section writes its key, and the next claim continues its generation [R5] [R6]
    ok 15 - T0-LEASE-RELEASED-DIR acceptance 5: a released record left at the top level stays there until a section writes its key, and the next claim continues its generation [R5] [R6]
      ---
      duration_ms: 689.9665
      type: 'test'
      ...
    # Subtest: list() returns every parseable lease; resource keys are scoped and case-insensitive
    ok 16 - list() returns every parseable lease; resource keys are scoped and case-insensitive
      ---
      duration_ms: 5.0251
      type: 'test'
      ...
    # Subtest: T0-JOURNAL-READ-ENOENT acceptance 5 - LeaseStore.list refuses a leases directory it cannot list and lists a missing one as empty
    ok 17 - T0-JOURNAL-READ-ENOENT acceptance 5 - LeaseStore.list refuses a leases directory it cannot list and lists a missing one as empty
      ---
      duration_ms: 316.3178
      type: 'test'
      ...
    1..17
not ok 1 - coordination/lease (Q23 shared ownership, generations, fencing)
  ---
  duration_ms: 15057.1369
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-LEASE-PURGE-DROP\\tests\\infra\\lease.test.ts:10:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 17
# suites 1
# pass 16
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 15348.3737
```
