---
id: T0-RELEASE-STOP-ONE
title: "`ReleaseRunner` saves every STOP through one private method and builds every stop directive through one function"
status: merged
branch: T0-RELEASE-STOP-ONE
worktree: D:\wt\AIDLC\T0-RELEASE-STOP-ONE
allow_paths:
  - src/loop/release-runner.ts
  - tests/scenarios/release-lease.test.ts
  - changelog.d/T0-RELEASE-STOP-ONE.md
  - specs/tasks/T0-RELEASE-STOP-ONE.md
dod_command: npm run typecheck && node --test tests/scenarios/release-lease.test.ts tests/scenarios/release.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-report-step.test.ts tests/core/release-machine.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/health-op.test.ts tests/scenarios/grace-stored.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the stored attempt, ledger, leases, ops configuration and clock of each Stop row, `ReleaseRunner.next` shall store the attempt record that it stores on the base.
  - R2. For the stored attempt, ledger, leases, ops configuration and clock of each Stop row, `ReleaseRunner.next` shall return the directive that it returns on the base.
  - R3. `src/loop/release-runner.ts` shall hold one object literal that sets `state: 'STOP'`, in the private method that each of the thirteen STOP paths calls with its stop record and disposition.
  - R4. `src/loop/release-runner.ts` shall hold one object literal of a directive of kind `stop`, in the function that builds each stop directive the runner returns.
  - R5. `changelog.d/T0-RELEASE-STOP-ONE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/release-lease.test.ts`, new test `T0-RELEASE-STOP-ONE acceptance 1`, one fixture per Stop row. The whole stored attempt deep-equals the seeded attempt with the row's base-run literals for `state`, `disposition`, `stop`, `updatedAt` and, in row 6, `healthResult`. The returned directive deep-equals its base-run literal. Ids come from the fixture and from `record`. Passes on the base. [R1] [R2] [dod arm 2]
  - 2. Same file, test `T0-RELEASE-STOP-ONE acceptance 2`. In `src/loop/release-runner.ts` the matched texts of `/\bstate: 'STOP'/g` deep-equal a list of one, and so do those of `/kind: 'stop', attemptId/g`. [R3] [R4] [dod arm 2]
  - 3. The base tests of the DoD files pass with no line changed, among them the failed-step stops of `release-report-step.test.ts`, the stops of `ops-cwd.test.ts`, the audit stops of `release-reissue.test.ts` and `tests/core/release-machine.test.ts`. `npm run typecheck` exits 0. [R1] [R2] [dod arm 1] [dod arm 2]
  - 4. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R5] [dod arm 2]
  - 5. RED receipt: the complete raw TAP of items 1 and 2 on the base. Item 2 fails with thirteen and seven matches; item 1 passes. [R3] [R4]
  - 6. Reviewer-verified against the diff. Each of the thirteen sites passes its base `makeStop` arguments and the disposition of its Stop row; `recoverOrStop` passes the narration `<cause>: <stop detail>`. [R1] [R2]
depends_on: []
budget: 125
tdd: true
sweep: "Main 429b550a, a grep for `STOP` in `src/loop/release-runner.ts`. STOP writes: `:337` (ownership), `:345`, `:356`, `:369`, `:388`, `:438`, `:443`, `:455` in `step`; `:492` in `unknownOutcome`; `:508` in `settleStep`; `:557`, `:561`, `:565` in `issue`. Stop directive literals: the `stopOut` closure `:304`, inline `:493`, `:509`, `:558`, `:562`, `:566`, and the `recoverOrStop` variant `:479` with narration `<cause>: <detail>`. `stopOut` callers that write nothing: `:305`, `:365`, `:385`. The `ReleaseDirective` type `:50` writes `kind: 'stop';` and is not matched. Dispositions: `:337` and `:561` keep the incoming one; the other eleven write `failed`, also over `recovered` at `:443` and `:455`. Text readers: `grace-once.test.ts:12`, `directive-base.test.ts:23`, `op-clock.test.ts:198`, `bench.test.ts:253`, `review-bench.test.ts:424`. Issue 539 cites the sites at fc3b8684, one to four lines lower."
forbid: [network, credentials]
non_goals:
  - "Owner decision 1 of issue 539: whether the ownership stop and the `release-auth` stop of `issue` store `failed`, as the machine's own `release-auth` stops do (`src/core/release-machine.ts:81`, `:91`). Both keep the incoming disposition"
  - "Owner decision 2 of issue 539: whether runner stops go through the disposition rule of `transitionRelease`. The recovery stops keep writing `failed` over `recovered`"
  - "the stops that `transitionRelease` writes, and any change of a stop record, its text or the order of checks"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Item 1 compares the whole stored attempt and the whole directive, not chosen fields (T0-SHIP-CI-WAIT-RESULTS). Item 2 asserts on the matched texts (T0-TEMP-CHECKOUT-BENCH). Write both regexes through a script file that builds each backslash with String.fromCharCode(92), and read their bytes back before RED (T0-GATE-LINE-SHIP, T0-MERGE-TOKEN-ONE). Bind each override object to a const before passing it, if tsc refuses an excess property (T0-LEASE-RULES-CORE). The guard sweep swaps the disposition argument of rows 1, 7, 8 and 12 and drops the narration prefix of row 14 (T0-JOURNAL-PAYLOAD-AUDIT). The module function `stopOut` stays unexported: `export-importers.test.ts` requires an importer for each exported value. No new src file, so the bench startFsCalls count does not move; run `npm run build && npm run bench -- --check` before the first review (docs/OPERATIONS.md, Loop benchmark). Wait for the DoD exit; edit no test while a run reads it; check `loopDod.timedOut` and cite the loop-run DoD time (T0-TEMP-CHECKOUT-REPRO, T0-LOCK-ORDER-HARNESS, T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. release-runner.ts is not in the verify-card-run-writes coverage record. Busy: T0-LEASE-RULES-LOOP (running) changes `release-runner.ts:185`; after its PR merges, the lane re-checks every line of the sweep. Base DoD tests on main 429b550a, without typecheck and new tests: 193 s, 200 tests, 197 pass, 3 skipped. Issue 539, audit index 532; card 1 of 1."
---

# T0-RELEASE-STOP-ONE

From issue 539 (audit index 532). Card 1 of 1.

## Deliverable
`ReleaseRunner` writes each STOP through one private method. Each stop path stores and returns what it does on the base.

## Design
- A private method of `ReleaseRunner` saves `{ ...attempt, state: 'STOP', stop, disposition }` and returns the stop directive of the saved attempt. Each of the thirteen sites calls it with its base `makeStop` call and the disposition of its Stop row. A site that keeps the incoming disposition passes `attempt.disposition`.
- One module function, not exported, builds `{ attempt, directive: { kind: 'stop', attemptId, stop, narration } }`. The narration is the stop detail unless the caller passes one. The private method, the three `stopOut` callers of `step` and `recoverOrStop` call it. The card deletes the `stopOut` closure of `step` and the six inline directive literals.

## Stop rows
Fixtures of `tests/scenarios/release-lease.test.ts`: `stored(fx, state, overrides)`, `hold`, `record`, `releaseRunner(fx, extra)` with `opsConfigured()` unless the row names other ops. Each row runs `next` once on the stored attempt.

| Row | Stored attempt and other state | Ops | Reason | Disposition | Site |
|---|---|---|---|---|---|
| 1 | `STAGE`; an `env:staging` lease of `actorB` acquired 20 minutes before now | default | `ownership` | `pending` | `:337` |
| 2 | `PREPARE`, target `package`, no environment, step `package-run-proof` `failed` | default | `release-health` | `failed` | `:345` |
| 3 | `PREPARE` | all roles but `deploy` | `release-config` | `failed` | `:356` |
| 4 | `STAGE`, steps `stage-deploy` `succeeded` and `stage-verify` `failed` | default | `release-health` | `failed` | `:369` |
| 5 | `STAGE`, step `stage-deploy` `failed` | default | `release-health` | `failed` | `:388` |
| 6 | `OBSERVE`, a `healthWindow` whose end plus the maximum wait is before now; `signals` returns `[]` | default | `release-health` | `failed` | `:438` |
| 7 | `RECOVER`, target `production`, disposition `recovered`, step `recover-verify` `failed` | default | `release-health` | `failed` | `:443` |
| 8 | `RECOVER`, target `production`, disposition `recovered`, step `recover` `failed` | default | `release-health` | `failed` | `:455` |
| 9 | `STAGE`, deadline earlier than now by more than the goal's `graceMs`; an `intended` record of the attempt | default | `time` | `failed` | `:492` |
| 10 | `STAGE`; a `succeeded` `rollback` record with key `<attempt id>:stage-deploy:c1` | default | `audit` | `failed` | `:508` |
| 11 | `STAGE` | all roles but `deploy` | `release-config` | `failed` | `:557` |
| 12 | `STAGE` | `deploy` with `triggersPublication: true` | `release-auth` | `pending` | `:561` |
| 13 | `STAGE` | `deploy` with `cwd: 'missing'` | `release-config` | `failed` | `:565` |
| 14 | `APPLY`, target `production`, step `apply-deploy` `failed` | all roles but `recover` | `rollback-auth` | `failed` | `:479`, narration `production apply failed: <detail>` |

Row 13's detail holds `path.resolve(fx.tmp, 'missing')`; the row builds it from the fixture directory.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/release-lease.test.ts tests/scenarios/release.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-report-step.test.ts tests/core/release-machine.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/health-op.test.ts tests/scenarios/grace-stored.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 2 fails on the base and passes after; item 1 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/loop/release-runner.ts` (thirteen sites at 3 lines, the closure, `recoverOrStop`, two helpers) | 50 |
| `tests/scenarios/release-lease.test.ts` (fourteen rows, the loop, the scan) | 66 |
| Changelog fragment | 1 |
| Margin | 8 |

## PR summary

### What
`ReleaseRunner` now writes each of its thirteen STOP records through one private method, `saveStop`. One module function, `stopOut`, builds every stop directive. Every stored attempt and every returned directive stays the same.

### Why / Intent
Issue 539 found thirteen copies of the STOP write and seven copies of the stop directive in `src/loop/release-runner.ts`. A change to one copy could miss the others. The owner decisions of issue 539 on dispositions stay open; this card keeps each disposition as it was.

### How / Behaviour
`saveStop(attempt, stop, disposition)` saves the attempt in STOP with the given stop record and disposition, then returns `stopOut` of the saved attempt. Each site passes its old `makeStop` call and its old disposition. The ownership stop and the `release-auth` stop of `issue` pass `attempt.disposition`; the other eleven pass `'failed'`. `stopOut(attempt, narration)` uses the stop detail as the narration unless a narration is given; `recoverOrStop` gives `<cause>: <detail>`.
CLI/API/state compatibility: Not applicable: no command, option, exit code, key or record changes.
Performance and resource lifetime: Not applicable: the same saves and reads run on every path.
Concurrency and locking: Not applicable: no lock and no order of checks changes.

### System impact
None for callers or operators. The stored attempt and the directive of each STOP path are the same as on the base.

### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
`tests/scenarios/release-lease.test.ts` acceptance 1 runs fourteen rows, one per STOP path, and compares the whole stored attempt and the whole directive with literals. It passes on the base and after. Acceptance 2 counts the STOP write and the stop directive literals in the source: thirteen and seven on the base, one and one after.
Failure cases: each row is a failure path; a guard sweep swapped the disposition of rows 1, 7, 8 and 12 and dropped the narration prefix of row 14, and each mutant failed its row.
Evidence and verification limits: the DoD command passed in the card worktree on Windows; the full suite and the build run in CI.

### Risk
Low. The change moves code and keeps every value; the row tests compare whole records.
Failure and detection: a changed stop record or directive fails a row of acceptance 1 or a base release test.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T0-RELEASE-STOP-ONE, goal g-20261206215351-e0fbf3, issue 539.

### Docs
Not applicable: no loop behaviour changes; `changelog.d/T0-RELEASE-STOP-ONE.md` records the change.

## Attempt evidence

Base and sweep: main cc06d961 (after PR 848). All thirteen STOP writes and seven stop directive literals sit at the lines the sweep names (`:337` to `:566`); PR 848 moved none of them.

RED: commit d588ba39 holds the new tests alone. Complete TAP of items 1 and 2 on the base:

```
TAP version 13
# (node:14684) ExperimentalWarning: The MockTimers API is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: T0-RELEASE-STOP-ONE acceptance 1
    # Subtest: row 1
    ok 1 - row 1
      ---
      duration_ms: 185.1614
      type: 'test'
      ...
    # Subtest: row 2
    ok 2 - row 2
      ---
      duration_ms: 89.3786
      type: 'test'
      ...
    # Subtest: row 3
    ok 3 - row 3
      ---
      duration_ms: 95.5256
      type: 'test'
      ...
    # Subtest: row 4
    ok 4 - row 4
      ---
      duration_ms: 112.0481
      type: 'test'
      ...
    # Subtest: row 5
    ok 5 - row 5
      ---
      duration_ms: 114.2145
      type: 'test'
      ...
    # Subtest: row 6
    ok 6 - row 6
      ---
      duration_ms: 102.1759
      type: 'test'
      ...
    # Subtest: row 7
    ok 7 - row 7
      ---
      duration_ms: 88.549
      type: 'test'
      ...
    # Subtest: row 8
    ok 8 - row 8
      ---
      duration_ms: 86.607
      type: 'test'
      ...
    # Subtest: row 9
    ok 9 - row 9
      ---
      duration_ms: 91.9337
      type: 'test'
      ...
    # Subtest: row 10
    ok 10 - row 10
      ---
      duration_ms: 115.9081
      type: 'test'
      ...
    # Subtest: row 11
    ok 11 - row 11
      ---
      duration_ms: 102.1835
      type: 'test'
      ...
    # Subtest: row 12
    ok 12 - row 12
      ---
      duration_ms: 101.734
      type: 'test'
      ...
    # Subtest: row 13
    ok 13 - row 13
      ---
      duration_ms: 97.5486
      type: 'test'
      ...
    # Subtest: row 14
    ok 14 - row 14
      ---
      duration_ms: 95.9939
      type: 'test'
      ...
    1..14
ok 1 - T0-RELEASE-STOP-ONE acceptance 1
  ---
  duration_ms: 1484.7194
  type: 'test'
  ...
# Subtest: T0-RELEASE-STOP-ONE acceptance 2
not ok 2 - T0-RELEASE-STOP-ONE acceptance 2
  ---
  duration_ms: 4.1439
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-RELEASE-STOP-ONE\\tests\\scenarios\\release-lease.test.ts:972:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        state: [
          "state: 'STOP'",
    +     "state: 'STOP'",
    +     "state: 'STOP'",
    +     "state: 'STOP'",
    +     "state: 'STOP'",
    +     "state: 'STOP'",
    +     "state: 'STOP'",
    +     "state: 'STOP'",
    +     "state: 'STOP'",
    +     "state: 'STOP'",
    +     "state: 'STOP'",
    +     "state: 'STOP'",
    +     "state: 'STOP'"
        ],
        stop: [
          "kind: 'stop', attemptId",
    +     "kind: 'stop', attemptId",
    +     "kind: 'stop', attemptId",
    +     "kind: 'stop', attemptId",
    +     "kind: 'stop', attemptId",
    +     "kind: 'stop', attemptId",
    +     "kind: 'stop', attemptId"
        ]
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    state:
      0: "state: 'STOP'"
    stop:
      0: "kind: 'stop', attemptId"
  actual:
    state:
      0: "state: 'STOP'"
      1: "state: 'STOP'"
      2: "state: 'STOP'"
      3: "state: 'STOP'"
      4: "state: 'STOP'"
      5: "state: 'STOP'"
      6: "state: 'STOP'"
      7: "state: 'STOP'"
      8: "state: 'STOP'"
      9: "state: 'STOP'"
      10: "state: 'STOP'"
      11: "state: 'STOP'"
      12: "state: 'STOP'"
    stop:
      0: "kind: 'stop', attemptId"
      1: "kind: 'stop', attemptId"
      2: "kind: 'stop', attemptId"
      3: "kind: 'stop', attemptId"
      4: "kind: 'stop', attemptId"
      5: "kind: 'stop', attemptId"
      6: "kind: 'stop', attemptId"
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-RELEASE-STOP-ONE/tests/scenarios/release-lease.test.ts:975:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
1..2
# tests 16
# suites 0
# pass 15
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2322.4385
```

DoD: the card `dod_command`, exit 0, 257 s by hand on candidate tree (TEMP default). `npm run typecheck`: tsc clean, check:tree 231 tests, 231 pass. Card tests: 216 tests, 213 pass, 0 fail, 3 skipped (the same three skips as the base run in the card hygiene). Also run: `tests/surface/removed-surface.test.ts` 19 pass; `npm run build && npm run bench -- --check` exit 0, every count within its ceiling.

Guard sweep (each mutant run on `tests/scenarios/release-lease.test.ts`, name pattern `T0-RELEASE-STOP-ONE`, source restored after):

| Guard | Loosened form | Failed |
|---|---|---|
| G1 ownership site keeps the incoming disposition | `'failed'` | row 1 |
| G2 recover-verify site writes `failed` | `attempt.disposition` | row 7 |
| G3 recover site writes `failed` | `attempt.disposition` | row 8 |
| G4 `release-auth` site of `issue` keeps the incoming disposition | `'failed'` | row 12 |
| G5 `recoverOrStop` narration `<cause>: <detail>` | narration dropped | row 14 |
| G6 `stopOut` default narration is the stop detail | `stop.nextAction` | rows 1 to 13 |
| G7 `saveStop` writes the disposition | disposition left out | rows 2 to 11 and 13 |

Each row of acceptance 1 fixes the real clock at T0 with `t.mock.timers` (Date only): the store stamps `updatedAt` from `new Date()`, not from the runner clock.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-RELEASE-STOP-ONE acceptance 1`, rows 1 to 14 | pass on base and after |
| 2 | `T0-RELEASE-STOP-ONE acceptance 2` | fail on base (13 and 7), pass after |
| 3 | the DoD files, unchanged, and `npm run typecheck` | pass |
| 4 | `tests/surface/changelog-fragments.test.ts` | pass |
| 5 | RED TAP above | item 2 fails, item 1 passes |
| 6 | reviewer-verified against the diff | for R3 |
