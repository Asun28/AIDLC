---
id: T0-CLI-PROTOCOLS-TAKEOVER
title: "`GoalController.takeoverGoal` runs the goal takeover of `aidlc goal takeover` through `LeaseStore.takeoverRecord`, and the handler parses, calls and prints"
status: merged
branch: T0-CLI-PROTOCOLS-TAKEOVER
worktree: D:\wt\AIDLC\T0-CLI-PROTOCOLS-TAKEOVER
allow_paths:
  - src/loop/controller.ts
  - src/cli/main.ts
  - tests/scenarios/goal-takeover.test.ts
  - changelog.d/T0-CLI-PROTOCOLS-TAKEOVER.md
  - specs/tasks/T0-CLI-PROTOCOLS-TAKEOVER.md
dod_command: npm run typecheck && node --test tests/scenarios/goal-takeover.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/takeover-done-race.test.ts tests/core/goal-machine.test.ts tests/scenarios/directive-base.test.ts tests/surface/providers.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/doc-claims.test.ts tests/surface/release-version.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the goal record is absent, `GoalController.takeoverGoal(id)` shall throw `unknown goal <id>` and write no lease and no journal event.
  - R2. WHEN the goal record's state is `DONE`, `takeoverGoal(id)` shall return `{ done: { state: 'DONE', detail } }`, `detail` from `doneGoalTakeover`, and write no lease and no journal event.
  - R3. WHEN the goal is not `DONE`, `takeoverGoal(id)` shall call `takeoverRecord` with operation `coordinate` and the controller clock, after its one goal read, inside one goal lease section.
  - R4. The reconciliation that `takeoverGoal` passes shall report the goal's unresolved operation ids, `reconciled` true exactly when there are none, and the base `note` text when there are some.
  - R5. WHEN `takeoverRecord` throws, `takeoverGoal(id)` shall rethrow its error and write no lease and no journal event.
  - R6. WHEN `takeoverRecord` returns, `takeoverGoal(id)` shall write its lease, append one `GOAL_TAKEOVER` event with data `{ leaseGeneration, report }`, and return `{ lease, report }`.
  - R7. For the same state and session, `aidlc goal takeover <id>` shall print, write and exit as on the base.
  - R8. `src/cli/main.ts` shall hold neither the text `takeover refused` nor the text `.successor(`.
  - R9. `changelog.d/T0-CLI-PROTOCOLS-TAKEOVER.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/goal-takeover.test.ts`, new, test `T0-CLI-PROTOCOLS-TAKEOVER acceptance 1`. A RUN goal by `goalForCards` as `actorA`, with an unresolved merge operation; then as `actorB`. Before the lease expires, `takeoverGoal` throws the `still held by win-A` text. With the clock past `DEFAULT_LEASE_TTL_MS`, it throws `takeover refused: old owner effects not reconciled (<op id>)`. After each throw, the lease files and the goal journal keep their bytes. [R3] [R4] [R5] [dod arm 2]
  - 2. Same test. After `markResult` `succeeded`, it returns `lease.generation` 1, `lease.owner.session` `win-B`, `lease.expiresAt` the fixture clock plus `DEFAULT_LEASE_TTL_MS`, and `report` deep-equal to `{ reconciled: true, unresolvedOperations: [], note: undefined }`. The goal journal gains one event, `GOAL_TAKEOVER`, whose data deep-equals `{ leaseGeneration: 1, report: { reconciled: true, unresolvedOperations: [] } }`. [R3] [R6] [dod arm 2]
  - 3. Same file, test `acceptance 3`. The goal saved with state `DONE`: `takeoverGoal` returns `{ done: { state: 'DONE', detail: doneGoalTakeover(goal) } }`, and the lease files and the journal keep their bytes. `takeoverGoal('g-absent')` throws `unknown goal g-absent` and writes nothing. [R1] [R2] [dod arm 2]
  - 4. Same file, test `acceptance 4`. Counted by `split` on the text of `src/cli/main.ts`, `takeover refused` and `.successor(` each occur 0 times. [R8] [dod arm 2]
  - 5. The base tests of the DoD files pass with no line changed: the CLI goal takeover of `takeover-done-goal.test.ts` acceptance 2, 4 and 5 and `takeover-done-race.test.ts` 1a, 1b, 4 and R3 decision 1 F2. [R2] [R3] [R7] [dod arm 2]
  - 6. RED receipt: the complete raw TAP of the three new tests on the base. The tests of items 1 and 3 fail with `is not a function`; item 4 fails with counts 1 and 1. [R1] [R2] [R5] [R8]
  - 7. Guard sweep in the attempt evidence. Each row is one edit, run alone against the named file, then restored by copy. G1: the goal read before the lease section; fails `takeover-done-race.test.ts` 1a. G2: no `DONE` check; fails item 3. G3: the journal append dropped; fails item 2. G4: `takeoverRecord` without `now`; fails item 1, the live-lease refusal of the shared test. G5: `note` set when reconciled; fails item 2. [R2] [R3] [R4] [R6] [dod arm 2]
  - 8. Reviewer-verified against the diff. The handler calls `c.controller.takeoverGoal(id)` and prints the base JSON and text: `{ goalId, state, takenOver: false, detail }` and the detail for `DONE`, else `{ lease, report }` and `took over <id> at lease generation <n>`. [R7]
  - 9. `npm run typecheck` exits 0, with `layers.test.ts`, `export-importers.test.ts` and `public-surface.test.ts`, whose list does not change. [R3] [dod arm 1]
  - 10. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R9] [dod arm 2]
depends_on: [T0-CLI-PROTOCOLS-TAKEOVER-STEP]
budget: 130
tdd: true
sweep: "Main 5882b793. `git grep -n -E 'takeover refused|\\.successor\\(|doneGoalTakeover' -- src`. The handler: `src/cli/main.ts:611-646`: one `leases.update` section with the goal read, `doneGoalTakeover`, `leases.successor`, `ops.unresolved`, the refusal `:636`, then `GOAL_TAKEOVER` `:644`. Out of scope: the card takeover `main.ts:1013-1060` (its own `doneGoalTakeover` at `:1024`), `CardRunner.takeover` and the close takeover of `controller.ts:579`. After the move `main.ts` still uses `LeaseStore`, `OperationLedger` and `doneGoalTakeover`; it drops `type ReconcileReport`. The CLI controller has no `now` dependency (`main.ts:92`), so its clock is `nowIso`, the clock `successor` used on the base. Issue 568 cited `main.ts:485-498` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "the lease step: card T0-CLI-PROTOCOLS-TAKEOVER-STEP; review release and resolve: card T0-CLI-PROTOCOLS-REVIEW"
  - "audit seal and evidence retain, and monitor filing, of issue 568: later cards; only three cards were drafted for the issue"
  - "the card takeover, `CardRunner.takeover` and the goal close takeover"
  - "a change to any message, JSON output, journal event or lease record, and a doc change: no doc names the handler code"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-TEMP-CHECKOUT-EVALS to T0-CONFIG-DEFAULTS-ONE. Item 2 compares whole event data (T0-SHIP-CI-WAIT-RESULTS). Item 4 counts with `split` (T0-TEMP-CHECKOUT-BENCH). Item 7 sweeps the checks the controller keeps (T0-JOURNAL-PAYLOAD-AUDIT). Bind actor literals to consts (T0-LEASE-RULES-CORE). Wait for the DoD exit; edit no test while a run reads it; cite the loop-run DoD time and check `loopDod.timedOut`. Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. No new module and no new runtime export, so neither bench `startFsCalls` nor `public-surface.txt` moves. The new test reads one named file, so `check:tree` is unchanged. This card removes about 25 lines from `src/cli/main.ts` (issue 778). No verify-card-run-writes file changes; `card-runner.ts` (busy) is not touched. Text readers in the DoD: `goal-machine.test.ts:133`, `directive-base.test.ts:13` and `enum-once.test.ts` read `controller.ts`; `providers.test.ts:402`, `cli-cwd-paths.test.ts:772`, `doc-claims.test.ts:24` and `release-version.test.ts:44` read `main.ts`; `bench.test.ts` and `review-bench.test.ts` read every src file. Overlap: `controller.ts` with T0-INTAKE-ROUTE-FACTS and T0-INTAKE-BUSY-CARD-HELD and -MERGED (todo, `createGoal`); `main.ts` with T0-CLI-PROTOCOLS-REVIEW (todo, other handlers). Issue 568, audit index 532; card 2 of 3."
---

# T0-CLI-PROTOCOLS-TAKEOVER

From issue 568 (audit index 532). Card 2 of 3, after T0-CLI-PROTOCOLS-TAKEOVER-STEP.

## Deliverable
The goal takeover runs in `GoalController.takeoverGoal` through the lease's takeover step, and `aidlc goal takeover` prints its result as before.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/goal-takeover.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/takeover-done-race.test.ts tests/core/goal-machine.test.ts tests/scenarios/directive-base.test.ts tests/surface/providers.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/doc-claims.test.ts tests/surface/release-version.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the three new tests fail on the base and pass after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/loop/controller.ts` (`takeoverGoal`, imports) | 34 |
| `src/cli/main.ts` (handler body, import) | 34 |
| `tests/scenarios/goal-takeover.test.ts` | 50 |
| Changelog fragment | 1 |
| Margin | 11 |

## PR summary

### What
`GoalController.takeoverGoal` now runs the goal takeover. `aidlc goal takeover <id>` calls it and prints the same JSON, text and exit code as before.

### Why / Intent
Issue 568 moves protocol logic out of the CLI handlers into the loop layer. This is card 2 of 3, after T0-CLI-PROTOCOLS-TAKEOVER-STEP. The handler kept its own successor and refusal code; it now uses `LeaseStore.takeoverRecord`.

### How / Behaviour
Read `src/loop/controller.ts` first, then `src/cli/main.ts`. `takeoverGoal` reads the goal inside one goal lease section. A DONE goal returns `{ done }` and writes nothing. Otherwise `takeoverRecord` runs with operation `coordinate` and the controller clock, then one `GOAL_TAKEOVER` event is journaled.
CLI/API/state compatibility: no command, option, message, exit code, lease record or journal event changes.

### System impact
Callers of the CLI see no change. The controller gains one public method.
Performance and resource lifetime: the same lease lock, the same goal read and the same writes as before.
Concurrency and locking: the goal read stays inside the goal lease lock, so a DONE saved by goal close cannot land between the read and the lease write.

### Security
Permissions and trust boundaries: Not applicable: no new path or input.
Untrusted input: Not applicable: the goal id is used as before.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
`tests/scenarios/goal-takeover.test.ts` covers the live-lease refusal, the unreconciled refusal, the takeover, the DONE goal and the absent goal. A fourth test checks that `main.ts` no longer holds the refusal or a successor call. The existing CLI takeover tests pass unchanged.
Failure cases: each refusal leaves the lease files and the goal journal byte-identical.
Evidence and verification limits: the DoD command passed on the candidate in the card worktree on Windows. The full suite runs in CI.

### Risk
Low. The code moved with its order of steps kept, and the shared CLI tests pin the output.
Failure and detection: a regression shows as a failed `aidlc goal takeover` with a nonzero exit and its error text.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T0-CLI-PROTOCOLS-TAKEOVER, goal g-20261207193133-70931d, issue 568.

### Docs
Not applicable: no doc names the handler code.

## Attempt evidence

Attempt 1 RED: commit 517c7ca1 holds `tests/scenarios/goal-takeover.test.ts` alone. On the base a230896a, items 1 and 3 failed with `fx.controller.takeoverGoal is not a function`, and item 4 failed with counts `[1, 1]` against `[0, 0]`. The test was then compacted to fit the budget (`t.after` cleanup, one-line snapshot), with no assertion changed; that form, run on a detached base checkout, failed the same three ways.

Attempt 2 (R3 decision 1, finding F1): the complete raw RED TAP below replaces the prose reference. No code or test changed.

### RED TAP

Complete raw TAP of `node --test tests/scenarios/goal-takeover.test.ts`, the final test form, on a detached checkout of the base a230896a (`D:	mplane-takeoverase`):

```text
TAP version 13
# Subtest: T0-CLI-PROTOCOLS-TAKEOVER acceptance 1: takeoverGoal refuses a live lease and unreconciled operations and writes nothing [R3] [R4] [R5]; 2: then takes the lease and journals GOAL_TAKEOVER [R6]
not ok 1 - T0-CLI-PROTOCOLS-TAKEOVER acceptance 1: takeoverGoal refuses a live lease and unreconciled operations and writes nothing [R3] [R4] [R5]; 2: then takes the lease and journals GOAL_TAKEOVER [R6]
  ---
  duration_ms: 1026.7366
  type: 'test'
  location: 'D:\\tmp\\lane-takeover\\base\\tests\\scenarios\\goal-takeover.test.ts:22:1'
  failureType: 'testCodeFailure'
  error: |-
    The input did not match the regular expression /still held by win-A/. Input:
    
    'TypeError: fx.controller.takeoverGoal is not a function'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
  error: 'fx.controller.takeoverGoal is not a function'
  name: 'TypeError'
  stack: |-
    file:///D:/tmp/lane-takeover/base/tests/scenarios/goal-takeover.test.ts:27:37
    getActual (node:assert:609:5)
    Function.throws (node:assert:757:24)
    TestContext.<anonymous> (file:///D:/tmp/lane-takeover/base/tests/scenarios/goal-takeover.test.ts:27:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  operator: 'throws'
  stack: |-
    TestContext.<anonymous> (file:///D:/tmp/lane-takeover/base/tests/scenarios/goal-takeover.test.ts:27:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-CLI-PROTOCOLS-TAKEOVER acceptance 3: takeoverGoal on a DONE goal reports DONE, and on an absent goal throws, writing nothing [R1] [R2]
not ok 2 - T0-CLI-PROTOCOLS-TAKEOVER acceptance 3: takeoverGoal on a DONE goal reports DONE, and on an absent goal throws, writing nothing [R1] [R2]
  ---
  duration_ms: 690.5394
  type: 'test'
  location: 'D:\\tmp\\lane-takeover\\base\\tests\\scenarios\\goal-takeover.test.ts:45:1'
  failureType: 'testCodeFailure'
  error: 'fx.controller.takeoverGoal is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    TestContext.<anonymous> (file:///D:/tmp/lane-takeover/base/tests/scenarios/goal-takeover.test.ts:50:34)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: T0-CLI-PROTOCOLS-TAKEOVER acceptance 4: src/cli/main.ts holds neither the refusal text nor a successor call [R8]
not ok 3 - T0-CLI-PROTOCOLS-TAKEOVER acceptance 4: src/cli/main.ts holds neither the refusal text nor a successor call [R8]
  ---
  duration_ms: 3.6497
  type: 'test'
  location: 'D:\\tmp\\lane-takeover\\base\\tests\\scenarios\\goal-takeover.test.ts:56:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   1,
    +   1
    -   0,
    -   0
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 0
    1: 0
  actual:
    0: 1
    1: 1
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/tmp/lane-takeover/base/tests/scenarios/goal-takeover.test.ts:58:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..3
# tests 3
# suites 0
# pass 0
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2267.9247
```

Complete raw TAP of the same command on the RED commit 517c7ca1 (test as first written, source of the base) in the card worktree:

```text
TAP version 13
# Subtest: T0-CLI-PROTOCOLS-TAKEOVER acceptance 1: takeoverGoal refuses a live lease and unreconciled operations and writes nothing [R3] [R4] [R5]; 2: then takes the lease and journals GOAL_TAKEOVER [R6]
not ok 1 - T0-CLI-PROTOCOLS-TAKEOVER acceptance 1: takeoverGoal refuses a live lease and unreconciled operations and writes nothing [R3] [R4] [R5]; 2: then takes the lease and journals GOAL_TAKEOVER [R6]
  ---
  duration_ms: 700.5265
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-CLI-PROTOCOLS-TAKEOVER\\tests\\scenarios\\goal-takeover.test.ts:24:1'
  failureType: 'testCodeFailure'
  error: |-
    The input did not match the regular expression /still held by win-A/. Input:
    
    'TypeError: fx.controller.takeoverGoal is not a function'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
  error: 'fx.controller.takeoverGoal is not a function'
  name: 'TypeError'
  stack: |-
    file:///D:/wt/AIDLC/T0-CLI-PROTOCOLS-TAKEOVER/tests/scenarios/goal-takeover.test.ts:29:39
    getActual (node:assert:609:5)
    Function.throws (node:assert:757:24)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-CLI-PROTOCOLS-TAKEOVER/tests/scenarios/goal-takeover.test.ts:29:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  operator: 'throws'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-CLI-PROTOCOLS-TAKEOVER/tests/scenarios/goal-takeover.test.ts:29:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-CLI-PROTOCOLS-TAKEOVER acceptance 3: takeoverGoal on a DONE goal reports DONE, and on an absent goal throws, writing nothing [R1] [R2]
not ok 2 - T0-CLI-PROTOCOLS-TAKEOVER acceptance 3: takeoverGoal on a DONE goal reports DONE, and on an absent goal throws, writing nothing [R1] [R2]
  ---
  duration_ms: 875.6307
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-CLI-PROTOCOLS-TAKEOVER\\tests\\scenarios\\goal-takeover.test.ts:50:1'
  failureType: 'testCodeFailure'
  error: 'fx.controller.takeoverGoal is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-CLI-PROTOCOLS-TAKEOVER/tests/scenarios/goal-takeover.test.ts:55:36)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: T0-CLI-PROTOCOLS-TAKEOVER acceptance 4: src/cli/main.ts holds neither the refusal text nor a successor call [R8]
not ok 3 - T0-CLI-PROTOCOLS-TAKEOVER acceptance 4: src/cli/main.ts holds neither the refusal text nor a successor call [R8]
  ---
  duration_ms: 3.2257
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-CLI-PROTOCOLS-TAKEOVER\\tests\\scenarios\\goal-takeover.test.ts:64:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   1,
    +   1
    -   0,
    -   0
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 0
    1: 0
  actual:
    0: 1
    1: 1
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-CLI-PROTOCOLS-TAKEOVER/tests/scenarios/goal-takeover.test.ts:66:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..3
# tests 3
# suites 0
# pass 0
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2201.4977
```

| Item | Proof | Result |
|---|---|---|
| 1 | `goal-takeover.test.ts` `T0-CLI-PROTOCOLS-TAKEOVER acceptance 1 ...`: `still held by win-A`, then `takeover refused: old owner effects not reconciled (<op id>)`, snapshot equal after each | pass |
| 2 | same test: generation 1, owner `win-B`, `expiresAt` clock plus TTL, whole `report`, one `GOAL_TAKEOVER` with whole data | pass |
| 3 | `goal-takeover.test.ts` `T0-CLI-PROTOCOLS-TAKEOVER acceptance 3 ...` | pass |
| 4 | `goal-takeover.test.ts` `T0-CLI-PROTOCOLS-TAKEOVER acceptance 4 ...` | pass |
| 5 | `takeover-done-goal.test.ts` and `takeover-done-race.test.ts` in the DoD, no line changed | pass |
| 6 | `### RED TAP` above: items 1 and 3 fail with `is not a function`, item 4 with counts `[1, 1]` | fail on base, as required |
| 7 | guard sweep table below | each mutant caught |
| 8 | handler in `src/cli/main.ts` calls `c.controller.takeoverGoal(id)` and prints the base JSON and text | reviewer |
| 9 | `npm run typecheck` in the DoD; no new module or export file | pass |
| 10 | `changelog-fragments.test.ts` in the DoD | pass |

### Guard sweep

Each row is one edit of `src/loop/controller.ts`, run alone against the named file, then restored by copy.

| Guard | Loosened form | File run | Failed test |
|---|---|---|---|
| G1 | goal read moved before `leases.update` | `takeover-done-race.test.ts` | 1a (goal read while the lock is held) |
| G2 | `if (false && detail)` | `goal-takeover.test.ts` | acceptance 3 (`still held by win-A` thrown on the DONE goal) |
| G3 | `GOAL_TAKEOVER` append skipped | `goal-takeover.test.ts` | acceptance 1/2 (journal events) |
| G4 | `takeoverRecord` without `now` | `goal-takeover.test.ts` | acceptance 1 (live-lease refusal: got `takeover refused`) |
| G5 | `note` always set | `goal-takeover.test.ts` | acceptance 1/2 (`report` deep-equal) |
