---
id: T0-GRACE-STORED-GE
title: "The card runner and the release runner end the reconciliation grace at the goal's stored `graceMs`, and a call at or after that end stops"
status: merged
branch: T0-GRACE-STORED-GE
worktree: D:\wt\AIDLC\T0-GRACE-STORED-GE
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/release-runner.ts
  - tests/scenarios/grace-stored.test.ts
  - tests/scenarios/release-reissue.test.ts
  - tests/surface/grace-once.test.ts
  - changelog.d/T0-GRACE-STORED-GE.md
  - README.md
  - docs/OPERATIONS.md
  - specs/tasks/T0-GRACE-STORED-GE.md
dod_command: npm run typecheck && node --test tests/scenarios/grace-stored.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-lease.test.ts tests/surface/grace-once.test.ts tests/core/card-machine.test.ts tests/core/deadlines.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a card run has an operation of unresolved outcome, the card runner shall end its reconciliation grace at the card deadline plus the goal's `deadlines.graceMs`.
  - R2. WHEN a release attempt has an operation of unknown outcome, the release runner shall end its reconciliation grace at the attempt deadline plus the goal's `deadlines.graceMs`.
  - R3. WHEN a release attempt with an operation of unknown outcome is advanced at or after the end of its reconciliation grace, the release runner shall save the attempt as STOP for time.
  - R4. WHEN a release attempt with an operation of unknown outcome is advanced before the end of its reconciliation grace, the release runner shall return a wait whose `until` is that end.
  - R5. `src/loop/release-runner.ts` shall compute the release grace with `checkAdmission` of `src/core/deadlines.ts` and shall hold no `5 * 60 * 1000`.
  - R6. `changelog.d/T0-GRACE-STORED-GE.md` shall hold one line that states the deliverable.
  - R7. `README.md` and `docs/OPERATIONS.md` shall state (a) the reconciliation grace is the goal's `deadlines.graceMs`, default 5 minutes, (b) a card with an unresolved operation stops for time from the grace end, (c) a release attempt stops so only for an `intended` or `UNKNOWN` operation.
acceptance:
  - 1. `tests/scenarios/grace-stored.test.ts`, new. A goal whose `deadlines.graceMs` is 60000 has a card run with one `UNKNOWN` operation. At the card deadline plus 59999 ms, `card next` waits. At the card deadline plus 60000 ms, it stops for time and lists the operation. The STOP row fails on main, where the default grace applies. [R1] [dod arm 2]
  - 2. `tests/scenarios/release-reissue.test.ts`, new test, on the `interruptedStagingDeploy` fixture with goal `graceMs` 60000. Before the end, the wait has `until` equal to the attempt deadline plus 60000 ms. At that end, `release next` saves STOP for time. Both rows fail on main. [R2] [R3] [R4] [dod arm 2]
  - 3. Same file, new test, default grace. At exactly the attempt deadline plus 300000 ms, `release next` saves STOP for time. With goal `graceMs` 0, at the attempt deadline, it saves STOP for time. Both rows fail on main, where `>` waits. [R3] [dod arm 2]
  - 4. The existing tests of `release-reissue.test.ts` and `release-lease.test.ts` (the default wait at :101, the STOPs at :127 and :203) pass with no line changed. [R3] [R4] [dod arm 2]
  - 5. `tests/surface/grace-once.test.ts` test 1 is changed to pin R5: the file holds `checkAdmission(attempt.deadline` with `goal.deadlines.graceMs` and no `5 * 60 * 1000`. Its other tests are unchanged. The old pin named `RECONCILE_GRACE_MS` at the release site, which R2 replaces. [R5] [dod arm 2]
  - 6. RED receipt: items 1, 2 and 3 on the base, with the new tests and the source unchanged. [R1] [R2] [R3] [R4]
  - 7. Guard sweep in the attempt evidence, each row run alone and restored by copy: drop `graceMs` from the card evidence (item 1 fails); pass `RECONCILE_GRACE_MS` in place of the goal's `graceMs` in the release runner (item 2 fails); compare with `phase === 'expired'` replaced by the old `>` test (item 3 fails). [R1] [R2] [R3] [dod arm 2]
  - 8. `changelog.d/T0-GRACE-STORED-GE.md` passes `tests/surface/changelog-fragments.test.ts`. [R6] [dod arm 2]
  - 9. `README.md` row "Reconciliation grace" and `docs/OPERATIONS.md` section "Deadline extensions" state R7 (a), (b) and (c). They claim no stop for a DONE release attempt or for one with a known `issued` or `running` operation, which waits as on main (reviewer-verified against the diff). [R7]
  - 10. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 80
tdd: true
sweep: "Main 3cee0ac8. `git grep -n -E 'graceMs|RECONCILE_GRACE_MS' -- src tests docs README.md`. Stored grace: `src/core/types.ts:709` (`Deadlines.graceMs`, default `RECONCILE_GRACE_MS`, :1347). Readers: `src/loop/controller.ts:274` and :283 pass `goal.deadlines.graceMs` to `checkAdmission` (goal level, honoured). `src/loop/card-runner.ts:1189-1191` builds `CardEvidence` with no `graceMs`, so `selectCardState` (`src/core/card-machine.ts:17`, :57) falls back to the default; the goal is in scope (`assess(goal, ...)` at :1091). `src/loop/release-runner.ts:486-489` `unknownOutcome(attempt, ops, now)` computes `addMs(attempt.deadline, RECONCILE_GRACE_MS)` and stops on `>`; its callers :329 (`step`) and :509 (`settleStep`) both hold `goal`. `src/core/deadlines.ts:65-70` `checkAdmission` expires at `now >= graceEndsAt`. Other card-runner `checkAdmission` calls (:744, :1341, :1626, :1706, :1794, :3729, :3757) read only `phase === 'open'`, which the grace does not change. `card-runner.ts:2118`, :2123 and :2883 add `RECONCILE_GRACE_MS` to a review round timeout: another meaning, out of scope. No CLI option sets `graceMs`; a non-default value comes from a stored record. Tests: `release-reissue.test.ts:101` asserts the default `until`; :127-131 and `release-lease.test.ts:203-209` stop past the default grace; `grace-once.test.ts:11-14` pins the release text that R5 replaces. Release scope: `step` returns `done` for a DONE attempt (:305) and waits on known `issued` or `running` operations (:325-326) before `unknownOutcome` sees `intended` or `UNKNOWN` ones (:328-329); the card evidence counts `issued`, `running` and `UNKNOWN` (card-runner.ts:1165). The doc comment at release-runner.ts:482-483 says 'plus 5 minutes'. Docs: `README.md:98` (5 min), `docs/OPERATIONS.md:131` (goal level, already 'at or after'), :382-386 (Deadline extensions). Overlaps: section Order lists every active card that shares a path."
forbid: [network, credentials]
non_goals:
  - "`aidlc goal extend` moving a release attempt deadline (issue 540 part c): card T0-RELEASE-DEADLINE-EXTEND"
  - "a CLI option or config key that sets `graceMs`"
  - "the review-round expiry at `src/loop/card-runner.ts:2118` and :2883, which adds `RECONCILE_GRACE_MS` to a reviewer timeout"
  - "the goal-level grace in `src/loop/controller.ts`, already read from the stored record"
  - "a change of `RECONCILE_GRACE_MS` or of the `Deadlines` schema default"
hygiene: "Pass `goal` into `unknownOutcome`; take `until` from `checkAdmission(...).graceEndsAt` and stop on `phase === 'expired'`. Drop the `RECONCILE_GRACE_MS` import from `release-runner.ts` if nothing else reads it (`noUnusedLocals`). Restore a guard-sweep edit by copy from a backup: the PreToolUse hook refuses `git checkout --`."
doc_sync: "README.md Limits row, docs/OPERATIONS.md Deadline extensions"
---

# T0-GRACE-STORED-GE

## Deliverable
Issue 540 parts (a) and (b): the card runner and the release runner end the reconciliation grace at the goal's stored `deadlines.graceMs`, and a release call at or after that end stops for time.

## Why
Issue 540, owner ruling of 2026-12-05 on the Codex recommendation. The controller reads the stored `graceMs` (`src/loop/controller.ts:274`). The card runner and the release runner use the 5-minute default. The release runner also waits at the exact grace end, where `checkAdmission` and the goal already stop. One stored value and one comparator now decide all three.

## Order
This card runs serially, never in a parallel lane beside a card that shares a path. This card merges before T0-RELEASE-DEADLINE-EXTEND, which depends on it. Active cards (status `todo`, no `superseded_by`) at main 54304c2d that change the same files:
- `src/loop/release-runner.ts`: T0-SMALL-ISSUES-542-564.
- `src/loop/card-runner.ts`: T0-REVIEW-EVIDENCE-IDS.
- `src/loop/card-runner.ts` and `docs/OPERATIONS.md`: T1-DOD-GATE, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-REVIEW-POLICY-PIN, T1-SHIP-PUBLISH-WIRE, T1-SHIP-SCAN.
- `README.md` and `docs/OPERATIONS.md`: T1-INIT-HOOK-LOCAL-DOCS.
- `docs/OPERATIONS.md`: T0-LOCK-DUMMY-READ-DROP, T0-RELEASE-DEADLINE-EXTEND, T1-INIT-PROFILE, T1-ORCH-LANES, T1-ORCH-SKILL, T1-R3-PANEL-ON, T1-SHIP-PUBLISH.

## Budget
Added plus deleted lines of the lane outside this card file. By the owner's ruling of 2026-12-05, the `## PR summary` and `## Attempt evidence` sections the lane adds to this file do not count.

| Part | Lines | Basis |
|---|---|---|
| `src/loop/release-runner.ts`: `unknownOutcome` signature, callers :329 and :509, grace computation, comparator, the `RECONCILE_GRACE_MS` import at :15 and a new `checkAdmission` import, as removed plus added lines | 13 | one line each, counted twice where a line is replaced |
| `src/loop/release-runner.ts:482-483`: the "plus 5 minutes" comment | 2 | two replaced lines counted once each, rewritten in place |
| `src/loop/card-runner.ts:1189`: one evidence field | 1 | one added line |
| `tests/scenarios/grace-stored.test.ts` | 20 | the `recordIntent` and `markResult` pattern of `tests/scenarios/card-contract-gate.test.ts:82-84`, one test, two rows |
| `tests/scenarios/release-reissue.test.ts`: one table test, four rows (items 2 and 3) | 16 | the `interruptedStagingDeploy` fixture at :49, one row a line |
| `tests/surface/grace-once.test.ts` test 1 | 4 | two replaced assertion lines |
| Changelog line, `README.md` row, `docs/OPERATIONS.md` sentence | 4 | one line each, the README row replaced |
| Total | 60 | |

## Acceptance
```powershell
npm run typecheck && node --test tests/scenarios/grace-stored.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-lease.test.ts tests/surface/grace-once.test.ts tests/core/card-machine.test.ts tests/core/deadlines.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 fail on main and pass after; the existing release tests pass with no line changed.

## PR summary

### What
The card runner and the release runner now end the reconciliation grace at the goal's stored `deadlines.graceMs`. A release call at or after that end now stops for time; before, it waited at the exact end.

### Why / Intent
Issue 540 parts (a) and (b), owner ruling of 2026-12-05. The controller already read the stored grace. The card and release runners used the 5-minute default, so one goal had two grace ends.

### How / Behaviour
`CardRunner` passes `goal.deadlines.graceMs` into the card evidence, and `selectCardState` gives it to `checkAdmission`. `ReleaseRunner.unknownOutcome` now takes the goal and calls `checkAdmission(attempt.deadline, now, goal.deadlines.graceMs)`. It stops on phase `expired` and waits until `graceEndsAt` otherwise.

### System impact
No command, option, exit code or stored record changes. A goal with the default grace behaves as before, except that a release call at exactly the grace end now stops instead of waiting.
CLI/API/state compatibility: No schema change. An older goal record has `graceMs` from its schema default, 300000 ms.
Performance and resource lifetime: Not applicable: one arithmetic check replaces another; no process, file or lock is added.
Concurrency and locking: Not applicable: no lock or write order changes.

### Security
No new input path.
Permissions and trust boundaries: Not applicable: no new command or file access.
Untrusted input: Not applicable: `graceMs` comes from the goal record, which its zod schema parses.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/grace-stored.test.ts` shows the card waits at the deadline plus 59999 ms and stops at plus 60000 ms with goal grace 60000. Two new tests in `release-reissue.test.ts` cover the release grace end for goal grace 60000, the default and 0.
Failure cases: Each stop row pins the whole saved stop record. The release rows also pin the whole saved attempt except the real-clock `updatedAt`.
Evidence and verification limits: The DoD command passed in the card worktree on Windows. CI runs the full suite and the build.

### Risk
Low. The change touches two grace checks, and the default grace keeps its value.
Failure and detection: A wrong grace end shows as a `wait` or `stop` directive at the wrong time, with `until` in the wait.
Rollback and state recovery: Revert the commit. The change writes no new state.

### Ownership
Card T0-GRACE-STORED-GE, goal g-20261206040044-aeaa9d, issue 540.

### Docs
`README.md` row "Reconciliation grace", `docs/OPERATIONS.md` section "Deadline extensions" and `changelog.d/T0-GRACE-STORED-GE.md`.

## Attempt evidence

Attempt 1, base fef87a92. RED commit 219b5a3f (tests only, source unchanged).

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/grace-stored.test.ts` subtests "59999 ms ... waits" and "60000 ms ... stops for time" | RED on base: wait row ok, stop row fails ('wait' for 'stop'); pass after |
| 2 | `release-reissue.test.ts` "[R2] [R3] [R4] T0-GRACE-STORED-GE", two subtests | RED on base: until 03:05 for 03:01, and 'wait' for 'stop'; pass after |
| 3 | `release-reissue.test.ts` "[R3] T0-GRACE-STORED-GE", two subtests | RED on base: both 'wait' for 'stop'; pass after |
| 4 | Existing tests of `release-reissue.test.ts` and `release-lease.test.ts` in the DoD, lines unchanged (`git diff` adds lines only at the end of `release-reissue.test.ts`) | pass |
| 5 | `tests/surface/grace-once.test.ts` test 1 pins `checkAdmission(attempt.deadline, now, goal.deadlines.graceMs)` and no `5 * 60 * 1000` | pass |
| 6 | RED receipt below | 8 of 9 TAP tests fail on base, the 59999 ms card row passes as main also waits there |
| 7 | Guard sweep below | each mutant fails its item |
| 8 | `tests/surface/changelog-fragments.test.ts` in the DoD | pass |
| 9 | README and OPERATIONS text in the diff; a card stop is stated for an `UNKNOWN` operation, a release stop for `intended` or `UNKNOWN` only | reviewer-verified |
| 10 | `npm run typecheck` in the DoD | exit 0 |

Guard sweep. Each row was run alone and restored by copy from a backup; `cmp` with the backup confirmed each restore.

| Guard | Loosened form | Test run | Result |
|---|---|---|---|
| `graceMs: goal.deadlines.graceMs` in the card evidence | line removed | `grace-stored.test.ts` | fails: 60000 ms row 'wait' for 'stop' |
| `checkAdmission(attempt.deadline, now, goal.deadlines.graceMs)` | `RECONCILE_GRACE_MS` imported and passed in place of `goal.deadlines.graceMs` | item 2 test | fails: until 03:05 for 03:01; 'wait' for 'stop' |
| `grace.phase === 'expired'` | `Date.parse(now) > Date.parse(until)` | item 3 test | fails: both rows 'wait' for 'stop' |

Budget: 96 added plus deleted lines outside this card file, against 80. The tests take 70 lines against the 36 the table estimated: each stop row pins the whole saved record (lesson of T0-DONE-GOAL-TERMINAL) and each row is its own subtest so that every RED shows.

RED receipt, complete TAP of `node --test --test-name-pattern "R1] a card run|GRACE-STORED" tests/scenarios/grace-stored.test.ts tests/scenarios/release-reissue.test.ts` at 219b5a3f with the source of the base, TEMP and TMP under `D:	mp`. Exit 1.

```text
TAP version 13
# Subtest: [R1] a card run with an UNKNOWN operation ends its grace at the card deadline plus the goal graceMs
    # Subtest: at the card deadline plus 59999 ms, card next waits
    ok 1 - at the card deadline plus 59999 ms, card next waits
      ---
      duration_ms: 6974.2643
      type: 'test'
      ...
    # Subtest: at the card deadline plus 60000 ms, card next stops for time and lists the operation
    not ok 2 - at the card deadline plus 60000 ms, card next stops for time and lists the operation
      ---
      duration_ms: 6421.3079
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-GRACE-STORED-GE\\tests\\scenarios\\grace-stored.test.ts:31:11'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
        +   kind: 'wait',
        +   state: 'WAIT',
        +   stop: undefined
        -   kind: 'stop',
        -   state: 'STOP',
        -   stop: {
        -     at: '2026-09-11T03:01:00.000Z',
        -     detail: 'reconciliation grace expired; outcomes remain UNKNOWN',
        -     global: true,
        -     nextAction: 'hand off the exact environment and unresolved operation ids to the named owner',
        -     reason: 'time',
        -     unresolvedOperations: [
        -       'op-20260911000000-32f6fdd3'
        -     ]
        -   }
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        kind: 'stop'
        state: 'STOP'
        stop:
          reason: 'time'
          detail: 'reconciliation grace expired; outcomes remain UNKNOWN'
          nextAction: 'hand off the exact environment and unresolved operation ids to the named owner'
          global: true
          unresolvedOperations:
            0: 'op-20260911000000-32f6fdd3'
          at: '2026-09-11T03:01:00.000Z'
      actual:
        kind: 'wait'
        state: 'WAIT'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/grace-stored.test.ts:34:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/grace-stored.test.ts:31:11)
        async Test.run (node:internal/test_runner/test:1054:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    1..2
not ok 1 - [R1] a card run with an UNKNOWN operation ends its grace at the card deadline plus the goal graceMs
  ---
  duration_ms: 13397.2078
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-GRACE-STORED-GE\\tests\\scenarios\\grace-stored.test.ts:26:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: [R2] [R3] [R4] T0-GRACE-STORED-GE: with goal graceMs 60000 the release grace ends at the attempt deadline plus 60000 ms
    # Subtest: before the end, release next waits until the attempt deadline plus 60000 ms
    not ok 1 - before the end, release next waits until the attempt deadline plus 60000 ms
      ---
      duration_ms: 19010.1885
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-GRACE-STORED-GE\\tests\\scenarios\\release-reissue.test.ts:467:11'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          {
            kind: 'wait',
            on: 'unknown:op-20260911000000-d70d8db6',
            saved: {
              candidateDigest: 'c1',
        ...
            },
        +   until: '2026-09-11T03:05:00.000Z'
        -   until: '2026-09-11T03:01:00.000Z'
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        kind: 'wait'
        on: 'unknown:op-20260911000000-d70d8db6'
        until: '2026-09-11T03:01:00.000Z'
        saved:
          id: 'rel-g-20260911000000-97fa79-1'
          goalId: 'g-20260911000000-97fa79'
          generation: 0
          target: 'staging'
          environment: 'staging'
          state: 'STAGE'
          candidateDigest: 'c1'
          sourceSha: 'sha-t1-hello'
          steps:
          operations:
          disposition: 'pending'
          startedAt: '2026-09-11T00:00:00.000Z'
          deadline: '2026-09-11T03:00:00.000Z'
          evidence:
          updatedAt: '2026-12-06T04:20:03.402Z'
      actual:
        kind: 'wait'
        on: 'unknown:op-20260911000000-d70d8db6'
        until: '2026-09-11T03:05:00.000Z'
        saved:
          id: 'rel-g-20260911000000-97fa79-1'
          goalId: 'g-20260911000000-97fa79'
          generation: 0
          target: 'staging'
          environment: 'staging'
          state: 'STAGE'
          candidateDigest: 'c1'
          sourceSha: 'sha-t1-hello'
          steps:
          operations:
          disposition: 'pending'
          startedAt: '2026-09-11T00:00:00.000Z'
          deadline: '2026-09-11T03:00:00.000Z'
          evidence:
          updatedAt: '2026-12-06T04:20:03.402Z'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/release-reissue.test.ts:469:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/release-reissue.test.ts:467:11)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
      ...
    # Subtest: at the end, release next saves STOP for time
    not ok 2 - at the end, release next saves STOP for time
      ---
      duration_ms: 15508.3026
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-GRACE-STORED-GE\\tests\\scenarios\\release-reissue.test.ts:471:11'
      failureType: 'testCodeFailure'
      error: |-
        The outcome of release operation(s) op-20260911000000-b0b73f45 is not recorded: the command of the step may still be running, and the step is not issued again until its outcome is recorded. Look the outcome up at the provider and record it with `aidlc ops reconcile op-20260911000000-b0b73f45 --status <succeeded|failed|cancelled|UNKNOWN>` (or `--status running --provider-id <id>`), then run `aidlc release next rel-g-20260911000000-c40ef7-1`.
        
        'wait' !== 'stop'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 'stop'
      actual: 'wait'
      operator: 'strictEqual'
      stack: |-
        assertGraceStop (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/release-reissue.test.ts:462:10)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/release-reissue.test.ts:471:70)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/release-reissue.test.ts:471:11)
        async Test.run (node:internal/test_runner/test:1054:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    1..2
not ok 2 - [R2] [R3] [R4] T0-GRACE-STORED-GE: with goal graceMs 60000 the release grace ends at the attempt deadline plus 60000 ms
  ---
  duration_ms: 34519.135
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-GRACE-STORED-GE\\tests\\scenarios\\release-reissue.test.ts:466:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: [R3] T0-GRACE-STORED-GE: release next at exactly the grace end saves STOP for time
    # Subtest: default grace, at the attempt deadline plus 300000 ms
    not ok 1 - default grace, at the attempt deadline plus 300000 ms
      ---
      duration_ms: 20827.271
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-GRACE-STORED-GE\\tests\\scenarios\\release-reissue.test.ts:475:11'
      failureType: 'testCodeFailure'
      error: |-
        The outcome of release operation(s) op-20260911000000-20bde198 is not recorded: the command of the step may still be running, and the step is not issued again until its outcome is recorded. Look the outcome up at the provider and record it with `aidlc ops reconcile op-20260911000000-20bde198 --status <succeeded|failed|cancelled|UNKNOWN>` (or `--status running --provider-id <id>`), then run `aidlc release next rel-g-20260911000000-15e5e1-1`.
        
        'wait' !== 'stop'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 'stop'
      actual: 'wait'
      operator: 'strictEqual'
      stack: |-
        assertGraceStop (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/release-reissue.test.ts:462:10)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/release-reissue.test.ts:475:79)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/release-reissue.test.ts:475:11)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.processPendingSubtests (node:internal/test_runner/test:744:18)
      ...
    # Subtest: goal graceMs 0, at the attempt deadline
    not ok 2 - goal graceMs 0, at the attempt deadline
      ---
      duration_ms: 20684.2409
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-GRACE-STORED-GE\\tests\\scenarios\\release-reissue.test.ts:476:11'
      failureType: 'testCodeFailure'
      error: |-
        The outcome of release operation(s) op-20260911000000-4a9182ae is not recorded: the command of the step may still be running, and the step is not issued again until its outcome is recorded. Look the outcome up at the provider and record it with `aidlc ops reconcile op-20260911000000-4a9182ae --status <succeeded|failed|cancelled|UNKNOWN>` (or `--status running --provider-id <id>`), then run `aidlc release next rel-g-20260911000000-46ab60-1`.
        
        'wait' !== 'stop'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 'stop'
      actual: 'wait'
      operator: 'strictEqual'
      stack: |-
        assertGraceStop (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/release-reissue.test.ts:462:10)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/release-reissue.test.ts:476:65)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GRACE-STORED-GE/tests/scenarios/release-reissue.test.ts:476:11)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..2
not ok 3 - [R3] T0-GRACE-STORED-GE: release next at exactly the grace end saves STOP for time
  ---
  duration_ms: 41512.0152
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-GRACE-STORED-GE\\tests\\scenarios\\release-reissue.test.ts:474:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..3
# tests 9
# suites 0
# pass 1
# fail 8
# cancelled 0
# skipped 0
# todo 0
# duration_ms 76840.4419
```
