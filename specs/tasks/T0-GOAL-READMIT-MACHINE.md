---
id: T0-GOAL-READMIT-MACHINE
title: "`src/core/goal-machine.ts` builds the resumed goal as `resumedGoal` and the re-admitted goal as `readmittedGoal`, and the controller's resume, deadline extension and card-lift re-admission call them"
status: merged
branch: T0-GOAL-READMIT-MACHINE
worktree: D:\wt\AIDLC\T0-GOAL-READMIT-MACHINE
allow_paths:
  - src/core/goal-machine.ts
  - src/loop/controller.ts
  - tests/core/goal-machine.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-GOAL-READMIT-MACHINE.md
  - specs/tasks/T0-GOAL-READMIT-MACHINE.md
dod_command: npm run typecheck && node --test tests/core/goal-machine.test.ts tests/scenarios/amendment.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/deadline.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/audit.test.ts tests/scenarios/goal-close-stages.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/surface/stop-journal.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `resumedGoal(goal)` of `src/core/goal-machine.ts` shall return a goal in state `WAIT` when the input's stop reason is `time` or its state is `STOP`, and in the input's state otherwise.
  - R2. `resumedGoal(goal)` shall return a goal with `generation` one higher, `terminal` false, `stop` undefined, `linkedFrom` `<id>@<input generation>`, the state of R1, and every other field equal to the input's.
  - R3. `readmittedGoal(goal)` of `src/core/goal-machine.ts` shall return a goal with state `CARDS`, `terminal` false, `stop` undefined, and every other field equal to the input's.
  - R4. For the same state, clock and session, the resume, the deadline extension and the card-lift re-admission of `GoalController` shall write the records and journal lines, and return the results, that they give on the base.
  - R5. `src/loop/controller.ts` shall hold one match of `/terminal: false/g`, the one in `createGoal`.
  - R6. The library shall export `resumedGoal` and `readmittedGoal`.
  - R7. `changelog.d/T0-GOAL-READMIT-MACHINE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/goal-machine.test.ts`, new test `T0-GOAL-READMIT-MACHINE acceptance 1`, through a namespace import of `src/core/goal-machine.ts`, on the Resume rows with the file's `goal()` fixture. Each output deep-equals the input with the row's state and the R2 fields; the input is unchanged. [R1] [R2] [dod arm 2]
  - 2. Same file, test `acceptance 2`. For a terminal goal in STOP for `time`, and one in STOP for `review` with stop `cards` `['T1-A']`, `readmittedGoal` returns the input with the R3 fields; the input is unchanged. [R3] [dod arm 2]
  - 3. Same file, test `acceptance 3`. The matched texts of `/terminal: false/g` in `src/loop/controller.ts` deep-equal `['terminal: false']`. [R5] [dod arm 2]
  - 4. The base tests of the DoD files pass with no line changed. They hold the resumes of `amendment.test.ts` and `resume-done-goal.test.ts`, the time re-admissions of `deadline.test.ts` and `extend-running-card.test.ts`, the lifts of `review-rule-goal.test.ts`, `card-continue-goal.test.ts` and `adopt-merge-stopped-goal.test.ts`, the concurrent re-admissions of `tests/scenarios/goal-update.test.ts`, and the re-admission rows of `audit.test.ts`. [R4] [dod arm 2]
  - 5. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains the two names), `tests/surface/export-importers.test.ts` and `tests/surface/layers.test.ts`. [R6] [dod arm 1]
  - 6. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R7] [dod arm 2]
  - 7. RED receipt: the complete raw TAP of items 1 to 3 on the base. Items 1 and 2 fail with `is not a function`; item 3 fails with four matches. [R1] [R2] [R3] [R5]
  - 8. Reviewer-verified against the diff. The resume builds its takeover with `resumedGoal(goal)`; the extension calls `readmittedGoal(extended)`; `actAndReadmit` returns `readmittedGoal(current)`. Each admission check, journal append and goal write keeps its order. [R4]
depends_on: []
budget: 80
tdd: true
sweep: "Main 429b550a, greps for `terminal: false` and `stop: undefined` in `src/loop/controller.ts`. Goal re-admissions: `:821` (`report` result `resume`: `generation`, `terminal`, the WAIT rule, `stop`, `linkedFrom`), `:1115` (`extendDeadline`, a time stop, from `extended`), `:1279` (`actAndReadmit`, for `ruleFinding`, `continueCard` and `adoptMerge`). Kept: `:238` (`createGoal`) and `:1134`, a card run. `GOAL_TRANSITIONS` `:19-20` gives STOP and DONE no exits, and `assertGoalTransition` `:50` refuses every transition of a terminal goal. `src/index.ts:19` re-exports `goal-machine.ts`; `controller.ts:24` already imports it. Text readers of controller.ts: `directive-base.test.ts:13`, `enum-once.test.ts:19`, `op-clock.test.ts:198`, `task-ps1-argv.test.ts:86`, `bench.test.ts:253`, `review-bench.test.ts:424`. Of goal-machine.ts, only those two whole-source readers read the text. Issue 541 cited `:814`, `:1108` and `:1235` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "the one `goalFinished` predicate of issue 541: card T0-GOAL-READMIT-FINISHED"
  - "a third function for the extension: the extension and the card-lift re-admission build the same record, so both call `readmittedGoal`"
  - "`GOAL_TRANSITIONS` and the terminal refusal of `assertGoalTransition`: STOP and DONE keep no exits; the re-admission stays outside the transition table"
  - "the admission checks, journal order and lease writes of the three controller sites, and `docs/ARCHITECTURE.md`, whose re-admission rules do not change"
  - "the STOP-and-terminal check of `actAndReadmit` (`controller.ts:1273`) and the `terminal`-only reads"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Items 1 and 2 compare whole records, not chosen fields (T0-SHIP-CI-WAIT-RESULTS). Item 3 asserts on the matched texts (T0-TEMP-CHECKOUT-BENCH). Bind fixture overrides to a const if tsc refuses an excess property (T0-LEASE-RULES-CORE). The guard sweep drops each clause of the R1 state rule, and the resume rows hold a row for each (T0-JOURNAL-PAYLOAD-AUDIT). No new src file, so the bench startFsCalls count does not move; run `npm run build && npm run bench -- --check` before the first review (docs/OPERATIONS.md, Loop benchmark). Wait for the DoD exit; edit no test while a run reads it; check `loopDod.timedOut` and cite the loop-run DoD time (T0-TEMP-CHECKOUT-REPRO, T0-LOCK-ORDER-HARNESS, T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. controller.ts and goal-machine.ts are not in the verify-card-run-writes coverage record. Busy: T0-LEASE-RULES-LOOP (running) changes lease checks in controller.ts; after its PR merges, the lane re-checks every line of the sweep. Overlap: public-surface.txt with queued cards. Base DoD tests on main 429b550a, without typecheck and new tests: 230 s, 262 tests, 258 pass, 4 skipped, and 27 s for `tests/scenarios/goal-update.test.ts` (14 pass). Issue 541, audit index 532; card 1 of 2."
---

# T0-GOAL-READMIT-MACHINE

From issue 541 (audit index 532). Card 1 of 2, before T0-GOAL-READMIT-FINISHED.

## Deliverable
The goal machine builds the resumed goal and the re-admitted goal; the controller's three re-admission sites call it and write the same records as before.

## Resume rows
`resumedGoal` on `goal()` of `tests/core/_fixtures.ts` (id `g1`, generation 0) with these overrides; each output has `generation` 1, `terminal` false, `stop` undefined and `linkedFrom` `g1@0`.

| Input state | `terminal` | Stop reason | Output state |
|---|---|---|---|
| `STOP` | true | `time` | `WAIT` |
| `STOP` | true | `review` | `WAIT` |
| `DONE` | true | none | `DONE` |
| `RUN` | true | `time` | `WAIT` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/goal-machine.test.ts tests/scenarios/amendment.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/deadline.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/audit.test.ts tests/scenarios/goal-close-stages.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/surface/stop-journal.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 fail on the base and pass after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/goal-machine.ts` | 14 |
| `src/loop/controller.ts` | 8 |
| `tests/core/goal-machine.test.ts` | 40 |
| `tests/surface/public-surface.txt` | 2 |
| Changelog fragment | 1 |
| Margin | 15 |

## PR summary

### What
`src/core/goal-machine.ts` exports `resumedGoal(goal)` and `readmittedGoal(goal)`. The goal controller calls them at its three re-admission sites. Every stored record and journal line stays as before.

### Why / Intent
Issue 541, part 1. The resume, the deadline extension and the card-lift re-admission each wrote the goal record inline. Part 2, card T0-GOAL-READMIT-FINISHED, adds one finished predicate. The transition table keeps no exits from STOP and DONE.

### How / Behaviour
`resumedGoal` returns the next generation, linked to the input, with no stop. A goal stopped for time, or in STOP, resumes in WAIT; other goals keep their state. `readmittedGoal` returns the goal in CARDS with no stop. Read `goal-machine.ts`, then `controller.ts`.

### System impact
The goal records, journal lines and results stay the same.
CLI/API/state compatibility: the library gains the exports `resumedGoal` and `readmittedGoal`; no command, option, key or record changes.
Performance and resource lifetime: Not applicable: the same object spread runs inside a function.
Concurrency and locking: Not applicable: each admission check, journal append and goal write keeps its order and lock.

### Security
The change moves record construction only.
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: nothing new reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/core/goal-machine.test.ts` gains three tests. They compare whole records from both functions and count `terminal: false` in `controller.ts`.
Failure cases: a STOP goal for time and for review, a DONE goal and a RUN goal stopped for time have a test each.
Evidence and verification limits: the DoD result and the RED receipt are in the Attempt evidence section. CI runs the full suite and the build.

### Risk
Low. Each function holds the expression it replaces, and the base scenario tests pass unchanged.
Failure and detection: a wrong record shows in `amendment.test.ts`, `deadline.test.ts`, `review-rule-goal.test.ts` or `goal-update.test.ts`.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T0-GOAL-READMIT-MACHINE, goal g-20261206225911-33f38b, issue 541.

### Docs
Not applicable: `docs/ARCHITECTURE.md` re-admission rules do not change; `changelog.d/T0-GOAL-READMIT-MACHINE.md` records the change.

## Attempt evidence

Attempt 1, 2026-12-07 UTC, Windows 11, Node 22, base origin/main 5621214f. Effort: medium. TEMP and TMP: default. Commits: RED test 8d7c3c5b, implementation and card text after it.

The sweep names main 429b550a. On 5621214f the sites are `controller.ts:823` (resume), `:1117` (extension) and `:1281` (`actAndReadmit`); `createGoal` is `:240`. PRs 848 and 854 moved each by two lines; no site changed form.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/core/goal-machine.test.ts` `T0-GOAL-READMIT-MACHINE acceptance 1`, one subtest per Resume row | pass |
| 2 | same file, `acceptance 2`, one subtest per stop | pass |
| 3 | same file, `acceptance 3` | pass |
| 4 | DoD run below; `git diff 5621214f -- tests/` changes only `goal-machine.test.ts` (41 added, 0 deleted) and `public-surface.txt` | pass |
| 5 | `npm run typecheck` exits 0 in the DoD run; `public-surface.test.ts`, `export-importers.test.ts`, `layers.test.ts` and `removed-surface.test.ts` pass by hand | pass |
| 6 | `changelog.d/T0-GOAL-READMIT-MACHINE.md`; `changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |
| 7 | RED receipt below: items 1 and 2 fail with `is not a function`, item 3 with four matches | pass |
| 8 | Diff: `const takeover = resumedGoal(goal)`, `readmitted = readmittedGoal(extended)`, `return readmittedGoal(current)`; no other line of the three sites moves | reviewer |

Budget (added plus deleted outside the card file, `git diff --numstat 5621214f`): `goal-machine.ts` 14, `controller.ts` 8, `goal-machine.test.ts` 41, `public-surface.txt` 2, changelog 1: 66 of 80.

### DoD

Session run of `dod_command` on the implementation, default TEMP: exit 0, 191 s; `# tests 286`, `# pass 282`, `# fail 0`, `# skipped 4` (the four base skips). `npm run build` exits 0; `npm run bench -- --check` exits 0, every count within its ceiling (6 journeys). The loop-run DoD time is recorded by `aidlc card attempt`.

### Guard sweep

A script file outside the worktree applied each mutant to `src/core/goal-machine.ts`, ran `tests/core/goal-machine.test.ts` and restored the file.

| Guard | Loosened form | Failing test |
|---|---|---|
| G1 R1 clause `goal.stop?.reason === 'time'` | dropped (`goal.state === 'STOP'` only) | acceptance 1, row RUN stopped for time |
| G2 R1 clause `goal.state === 'STOP'` | dropped (`goal.stop?.reason === 'time'` only) | acceptance 1, row STOP stopped for review |

`readmittedGoal` adds no guard.

### RED receipt

Commit 8d7c3c5b (tests only, source as on 5621214f). `node --test --test-name-pattern "T0-GOAL-READMIT-MACHINE" tests/core/goal-machine.test.ts`, exit 1:

```
TAP version 13
# Subtest: T0-GOAL-READMIT-MACHINE: the resumed and the re-admitted goal
    # Subtest: T0-GOAL-READMIT-MACHINE acceptance 1: resumedGoal links the next generation and resumes in WAIT after a stop [R1] [R2]
        # Subtest: STOP stopped for time resumes in WAIT
        not ok 1 - STOP stopped for time resumes in WAIT
          ---
          duration_ms: 7.0903
          type: 'test'
          location: 'D:\\wt\\AIDLC\\T0-GOAL-READMIT-MACHINE\\tests\\core\\goal-machine.test.ts:111:15'
          failureType: 'testCodeFailure'
          error: 'machine.resumedGoal is not a function'
          code: 'ERR_TEST_FAILURE'
          name: 'TypeError'
          stack: |-
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:114:29)
            Test.runInAsyncScope (node:async_hooks:214:14)
            Test.run (node:internal/test_runner/test:1047:25)
            Test.start (node:internal/test_runner/test:944:17)
            TestContext.test (node:internal/test_runner/test:373:20)
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:111:15)
            Test.runInAsyncScope (node:async_hooks:214:14)
            Test.run (node:internal/test_runner/test:1047:25)
            Test.start (node:internal/test_runner/test:944:17)
            node:internal/test_runner/test:1440:71
          ...
        # Subtest: STOP stopped for review resumes in WAIT
        not ok 2 - STOP stopped for review resumes in WAIT
          ---
          duration_ms: 0.4336
          type: 'test'
          location: 'D:\\wt\\AIDLC\\T0-GOAL-READMIT-MACHINE\\tests\\core\\goal-machine.test.ts:111:15'
          failureType: 'testCodeFailure'
          error: 'machine.resumedGoal is not a function'
          code: 'ERR_TEST_FAILURE'
          name: 'TypeError'
          stack: |-
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:114:29)
            Test.runInAsyncScope (node:async_hooks:214:14)
            Test.run (node:internal/test_runner/test:1047:25)
            Test.start (node:internal/test_runner/test:944:17)
            TestContext.test (node:internal/test_runner/test:373:20)
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:111:15)
            async Test.run (node:internal/test_runner/test:1054:7)
            async Promise.all (index 0)
            async Suite.run (node:internal/test_runner/test:1442:7)
            async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
          ...
        # Subtest: DONE stopped for none resumes in DONE
        not ok 3 - DONE stopped for none resumes in DONE
          ---
          duration_ms: 1.5374
          type: 'test'
          location: 'D:\\wt\\AIDLC\\T0-GOAL-READMIT-MACHINE\\tests\\core\\goal-machine.test.ts:111:15'
          failureType: 'testCodeFailure'
          error: 'machine.resumedGoal is not a function'
          code: 'ERR_TEST_FAILURE'
          name: 'TypeError'
          stack: |-
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:114:29)
            Test.runInAsyncScope (node:async_hooks:214:14)
            Test.run (node:internal/test_runner/test:1047:25)
            Test.start (node:internal/test_runner/test:944:17)
            TestContext.test (node:internal/test_runner/test:373:20)
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:111:15)
            async Test.run (node:internal/test_runner/test:1054:7)
            async Promise.all (index 0)
            async Suite.run (node:internal/test_runner/test:1442:7)
            async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
          ...
        # Subtest: RUN stopped for time resumes in WAIT
        not ok 4 - RUN stopped for time resumes in WAIT
          ---
          duration_ms: 0.3685
          type: 'test'
          location: 'D:\\wt\\AIDLC\\T0-GOAL-READMIT-MACHINE\\tests\\core\\goal-machine.test.ts:111:15'
          failureType: 'testCodeFailure'
          error: 'machine.resumedGoal is not a function'
          code: 'ERR_TEST_FAILURE'
          name: 'TypeError'
          stack: |-
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:114:29)
            Test.runInAsyncScope (node:async_hooks:214:14)
            Test.run (node:internal/test_runner/test:1047:25)
            Test.start (node:internal/test_runner/test:944:17)
            TestContext.test (node:internal/test_runner/test:373:20)
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:111:15)
            async Test.run (node:internal/test_runner/test:1054:7)
            async Promise.all (index 0)
            async Suite.run (node:internal/test_runner/test:1442:7)
            async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
          ...
        1..4
    not ok 1 - T0-GOAL-READMIT-MACHINE acceptance 1: resumedGoal links the next generation and resumes in WAIT after a stop [R1] [R2]
      ---
      duration_ms: 10.1331
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-GOAL-READMIT-MACHINE\\tests\\core\\goal-machine.test.ts:109:3'
      failureType: 'subtestsFailed'
      error: '4 subtests failed'
      code: 'ERR_TEST_FAILURE'
      stack: |-
        async Promise.all (index 0)
      ...
    # Subtest: T0-GOAL-READMIT-MACHINE acceptance 2: readmittedGoal re-admits a stopped goal through CARDS [R3]
        # Subtest: STOP for time
        not ok 1 - STOP for time
          ---
          duration_ms: 0.3757
          type: 'test'
          location: 'D:\\wt\\AIDLC\\T0-GOAL-READMIT-MACHINE\\tests\\core\\goal-machine.test.ts:123:15'
          failureType: 'testCodeFailure'
          error: 'machine.readmittedGoal is not a function'
          code: 'ERR_TEST_FAILURE'
          name: 'TypeError'
          stack: |-
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:126:34)
            Test.runInAsyncScope (node:async_hooks:214:14)
            Test.run (node:internal/test_runner/test:1047:25)
            Test.start (node:internal/test_runner/test:944:17)
            TestContext.test (node:internal/test_runner/test:373:20)
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:123:15)
            Test.runInAsyncScope (node:async_hooks:214:14)
            Test.run (node:internal/test_runner/test:1047:25)
            Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
            Test.postRun (node:internal/test_runner/test:1173:19)
          ...
        # Subtest: STOP for review
        not ok 2 - STOP for review
          ---
          duration_ms: 0.3886
          type: 'test'
          location: 'D:\\wt\\AIDLC\\T0-GOAL-READMIT-MACHINE\\tests\\core\\goal-machine.test.ts:123:15'
          failureType: 'testCodeFailure'
          error: 'machine.readmittedGoal is not a function'
          code: 'ERR_TEST_FAILURE'
          name: 'TypeError'
          stack: |-
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:126:34)
            Test.runInAsyncScope (node:async_hooks:214:14)
            Test.run (node:internal/test_runner/test:1047:25)
            Test.start (node:internal/test_runner/test:944:17)
            TestContext.test (node:internal/test_runner/test:373:20)
            TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:123:15)
            async Test.run (node:internal/test_runner/test:1054:7)
            async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
          ...
        1..2
    not ok 2 - T0-GOAL-READMIT-MACHINE acceptance 2: readmittedGoal re-admits a stopped goal through CARDS [R3]
      ---
      duration_ms: 1.1486
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-GOAL-READMIT-MACHINE\\tests\\core\\goal-machine.test.ts:121:3'
      failureType: 'subtestsFailed'
      error: '2 subtests failed'
      code: 'ERR_TEST_FAILURE'
      ...
    # Subtest: T0-GOAL-READMIT-MACHINE acceptance 3: the controller writes terminal: false only in createGoal [R5]
    not ok 3 - T0-GOAL-READMIT-MACHINE acceptance 3: the controller writes terminal: false only in createGoal [R5]
      ---
      duration_ms: 2.3974
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-GOAL-READMIT-MACHINE\\tests\\core\\goal-machine.test.ts:132:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
            'terminal: false',
        +   'terminal: false',
        +   'terminal: false',
        +   'terminal: false'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'terminal: false'
      actual:
        0: 'terminal: false'
        1: 'terminal: false'
        2: 'terminal: false'
        3: 'terminal: false'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GOAL-READMIT-MACHINE/tests/core/goal-machine.test.ts:134:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..3
not ok 1 - T0-GOAL-READMIT-MACHINE: the resumed and the re-admitted goal
  ---
  duration_ms: 14.4304
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-GOAL-READMIT-MACHINE\\tests\\core\\goal-machine.test.ts:100:1'
  failureType: 'subtestsFailed'
  error: '3 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 9
# suites 1
# pass 0
# fail 9
# cancelled 0
# skipped 0
# todo 0
# duration_ms 263.0604
```
