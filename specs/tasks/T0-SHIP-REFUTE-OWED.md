---
id: T0-SHIP-REFUTE-OWED
title: "The refutation `ATTEMPT_FINISHED` and promoted `ATTEMPT_STARTED` of a failed ship are owed in its result write, and the fault-point check drives a `dod-failed` ship"
status: merged
branch: T0-SHIP-REFUTE-OWED
worktree: D:\wt\AIDLC\T0-SHIP-REFUTE-OWED
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/journal-owed.test.ts
  - tests/scenarios/fault-points.test.ts
  - tests/scenarios/t0-flow.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - .claude/skills/verify-card-run-writes/SKILL.md
  - .claude/skills/verify-card-run-writes/references/not-covered.md
  - changelog.d/T0-SHIP-REFUTE-OWED.md
  - specs/tasks/T0-SHIP-REFUTE-OWED.md
dod_command: npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/t0-flow.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a failed ship refutes a recorded success, the card runner shall record its `ATTEMPT_FINISHED`, with `refutedBy` `ship <outcome>`, as owed in the result write.
  - R2. WHEN the ladder step of that refutation promotes a running repair, the card runner shall also record the promoted `ATTEMPT_STARTED` as owed in that write, with `startedAt`, the time of that write.
  - R3. The command shall append the events of R1 and R2 after the result write and before the failed `OPERATION_RESULT`, as on main.
  - R4. WHEN an append of R1 or R2 is lost, the command shall throw that error with the event left owed, and the next `card next` on the card shall append each owed event once, marked `completed: true`.
  - R5. With no fault, the events of R1 and R2 shall carry the data of main and their `eventKey`, and the promoted `ATTEMPT_STARTED` also `startedAt`, as every other owed `ATTEMPT_STARTED` does.
  - R6. `tests/scenarios/fault-points.test.ts` shall cover stage J, `card next` at SHIP after the R3 pass whose ship ends `dod-failed` once and then merges, with the fault-free end `FAULT_FREE_REFUTED` of section Stage J.
  - R7. `KNOWN_VIOLATIONS` shall pin `J/append OPERATION_ISSUED` (H9) and `J/record 1` (H10), each with the exact difference the check prints, and no other fault point of stage J.
  - R8. The Fault-point check paragraph of `docs/OPERATIONS.md` and its `DOC_SENTENCES` pins shall count ten covered commands and name stage J with its end.
  - R9. `SKILL.md` of verify-card-run-writes shall describe stage J under Coverage and count its tests under Run, and `references/not-covered.md` shall state that the check drives two failed ship results, the `ci-timeout` of stage I and the `dod-failed` of stage J.
  - R10. A new sentence in `docs/OPERATIONS.md` shall state that a failed ship's result write owes its refutation `ATTEMPT_FINISHED` and promoted `ATTEMPT_STARTED`, and that the command appends them after that write.
  - R11. The sentence of R10 shall follow the sentence that card T0-SHIP-APPENDS-OWED adds to the Audit paragraph on owed events.
  - R12. A new sentence at the end of the `docs/ARCHITECTURE.md` bullet starting `The card runner maps outcomes to states` shall make the statement of R10.
  - R13. `changelog.d/T0-SHIP-REFUTE-OWED.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/fault-points.test.ts`, stage J (section Stage J): a `COVERED` entry with the writes of section Stage J and an `ends` that checks directive `build`, state `BUILD` and one ship request; `endOf` gives `close with FAULT_FREE_REFUTED`; the check passes with the two pins of R7. RED on the base: the fault run of `J/append ATTEMPT_FINISHED` rests with an unpinned difference that holds `'journal.ATTEMPT_FINISHED fail': [1, 0]`. [R1] [R3] [R4] [R6] [R7] [dod arm 2]
  - 2. `tests/scenarios/journal-owed.test.ts`, new block `T0-SHIP-REFUTE-OWED`, the promotion fixture of acceptance 3 of T0-SHIP-LOST-APPEND-FAILED (:645-653), outcome `dod-failed`, the `ATTEMPT_STARTED` append lost. The command throws the injected error; `ATTEMPT_FINISHED` n 3 journaled; `ATTEMPT_STARTED` n 5 and the failed `OPERATION_RESULT` owed and not journaled. The next `card next` journals `ATTEMPT_STARTED` n 5 once, then the result once, each `completed: true`. The test keeps the command's time and calls `fx.advance(1000)` before that `card next`; the start's `startedAt` equals the kept time. RED on main: `ATTEMPT_STARTED` n 5 never journaled. [R2] [R4] [dod arm 2]
  - 3. Same block, the same fixture, no fault. The journal holds, in this order, `ATTEMPT_FINISHED` with data exactly `{ n: 3, outcome: 'fail', cause: 'ship dod-failed: dry-run outcome dod-failed', refutedBy: 'ship dod-failed', eventKey }`, `ATTEMPT_STARTED` with data exactly `{ n: 5, effort: 'high', escalated: true, promoted: true, from: 'medium', reason: 'ship-failure', startedAt, eventKey }` and the failed `OPERATION_RESULT`. Each `eventKey` is the key of the run's owed entry of that event. RED on main: no `eventKey` and no `startedAt`. [R2] [R3] [R5] [dod arm 2]
  - 4. `tests/scenarios/t0-flow.test.ts:4612`, the expected data of the promoted start, gains `startedAt` and `eventKey`. The other existing test lines the card changes are in `fault-points.test.ts`: `type Stage`, `startAt`, `endOf`, the pin pattern (`:878`) and the `DOC_SENTENCES` pin of R8. `node --test tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/audit.test.ts` passes; every other test of these and the DoD files that exists on the base passes with no line changed, among them acceptances 1 and 3 of T0-SHIP-LOST-APPEND-FAILED. [R3] [R5]
  - 5. The attempt evidence holds, for Extending the check of verify-card-run-writes, the run of one scratch break. The break removes the owed `ATTEMPT_FINISHED` entry and restores its direct append in `refuteDirective`. Stage J then fails on `J/append ATTEMPT_FINISHED` with `'journal.ATTEMPT_FINISHED fail': [1, 0]`, and the break is restored. The sync commit is not moved before CLOSE. [R6] [R9]
  - 6. RED receipt, each from a run with the base `src/` files written over the candidate files, then restored: the complete raw TAP of items 2 and 3, from a run with `--test-name-pattern`; the complete raw TAP of `node --test tests/scenarios/fault-points.test.ts` for item 1, where the judge test (`:868`) fails on the stage J difference. [R1] [R2] [R6]
  - 7. Reviewer-verified against the diff: `docs/OPERATIONS.md` makes R8, R10 and R11; `docs/ARCHITECTURE.md` makes R12; `SKILL.md` and `not-covered.md` make R9; `node --test tests/surface/templates.test.ts tests/surface/agent-text-audit.test.ts` passes. [R8] [R9] [R10] [R11] [R12]
  - 8. `node --test tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R13]
depends_on: [T0-SHIP-APPENDS-OWED]
budget: 115
tdd: true
sweep: "Main 6661af15. `git grep -n -E 'refutePatch|refuteDirective|promoted' -- src/loop/card-runner.ts src/core/effort.ts`. `refutePatch` (`:3571`) has two callers, the CI code defect `:3663` and the failed checks `:3683`, each paired with `refuteDirective` (`:3670`, `:3683`); its appends are `:3581` and `:3583`. The ladder step is `afterShipFailure` (`src/core/effort.ts:134-136`, `refuted` and `promoted`). Owed starts carry `startedAt: now` (`:1393`, `:1677`, `:1750`); the audit reads it on a recovered start (`src/audit/verifier.ts:116`). The promoted start's data is pinned at `tests/scenarios/t0-flow.test.ts:4612`; `card-continue-ci.test.ts` strips keys first. `journal-owed.test.ts:581` and `:645` pin the refutation events with a lost result. Fault-point check: `type Stage` `fault-points.test.ts:46`, stage I start `:120-127`, its pins `:707`, the pin pattern `:878`, `DOC_SENTENCES` `:815-818`; `docs/OPERATIONS.md:799`. Skill text: `SKILL.md:42-45`, `references/not-covered.md:17-19`. A scratch probe of stage J on main gave the writes, drive and end of section Stage J."
forbid: [network, a new file under src/, deleting or weakening an existing test, a pin for a fault point after the result write]
non_goals:
  - "the history result, the merge-unconfirmed stop result and `CI_RERUN`: card T0-SHIP-APPENDS-OWED"
  - "a fault-point stage for the transient CI rerun: its `ship` directive asks for `aidlc card ci-reconcile`, a move the check does not model"
  - "the promoted `ATTEMPT_STARTED` of `card continue` (card T1-CONTINUE-CI), which keeps its data"
  - "the recovery after pins H9 and H10: `aidlc ops reconcile`"
hygiene: "Issue 916, card 2 of 2; it builds on the `finish` composition of T0-SHIP-APPENDS-OWED. Lessons checked on 2026-12-09: a queued owed entry keeps its place (T1-DOD-GATE); read each operation before the next ship (T0-SHIP-LOST-APPEND-FAILED); the RED receipt is the complete raw TAP of a run of only the named tests (T0-INTAKE-ROUTE-FACTS). verify-card-run-writes: follow Extending the check; a fault point of stage J after the result write that differs is a bug for the skill's Findings, never a pin; move the sync commit only at CLOSE. The full fault-point run takes about 10 minutes."
---

# T0-SHIP-REFUTE-OWED

From issue 916, item 1 (the refutation events) and item 2. Card 2 of 2, after T0-SHIP-APPENDS-OWED.

## Deliverable
A lost refutation `ATTEMPT_FINISHED` or promoted `ATTEMPT_STARTED` of a failed ship no longer loses the event. The fault-point check drives a `dod-failed` ship and proves it.

## Design
`refutePatch` (`src/loop/card-runner.ts:3571-3578`) owes the events inside the result write, as `continueStop` does for a continuation (`:750`). The promoted start carries `startedAt: now`, as the owed starts at `:1393`, `:1677` and `:1750` do. The audit counts a recovered `ATTEMPT_STARTED` at its `startedAt` (`src/audit/verifier.ts:114-116`), so a late delivery is not work after a terminal disposition. `refuteDirective` (`:3579-3590`) appends nothing. `finish` places the refutation entries before the failed result and delivers all of them, as the command's own, after the caller's step.

## Stage J
- Start: the end of stage D's start (the R3 pass). The ship path returns `dod-failed`, exit 1, on its first call and merges after.
- Writes of the fault-free command, in order: `appendFileSync OPERATION_INTENT`, `appendFileSync REVIEW_REQUESTED`, `appendFileSync REVIEW_ADMITTED`, `appendFileSync OPERATION_ISSUED`, `renameSync`, `appendFileSync CARD_STATE`, `appendFileSync ATTEMPT_FINISHED`, `appendFileSync OPERATION_RESULT`.
- Drive: `build`, then `card attempt` success on `sha-fp`, then `card next` ships again and closes. The R2 and R3 passes of the candidate stand.
- `FAULT_FREE_REFUTED`: `FAULT_FREE_CLOSE` with attempts `[[1, 'fail'], [2, 'success']]`, operations `[['merge', 'failed', true], ['merge', 'succeeded', true]]`, and journal counts `ATTEMPT_STARTED` 2, `ATTEMPT_FINISHED success` 2, `ATTEMPT_FINISHED fail` 1 and `OPERATION_RESULT failed` 1 added. Two ship requests.

A probe of this fixture on main e54c5f25 (no write path changed since) (scratch file, outside the worktree) gave these writes, this drive and this end.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/t0-flow.test.ts
```
- Expected exit code: 0
- Assertion: the tests of items 1 to 3 fail on the base and pass after. Every other test of the DoD files passes with no line changed, except the lines acceptance 4 names.

## Budget
| Part | Lines |
|---|---|
| `src/loop/card-runner.ts` | 14 |
| `tests/scenarios/journal-owed.test.ts` | 30 |
| `tests/scenarios/fault-points.test.ts` | 40 |
| `tests/scenarios/t0-flow.test.ts` | 2 |
| `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` | 6 |
| `SKILL.md`, `not-covered.md` | 6 |
| Changelog fragment | 1 |
| Margin | 16 |

## PR summary

### What
A failed ship no longer loses its refutation events when their journal append fails. The `ATTEMPT_FINISHED` of the refuted success and the `ATTEMPT_STARTED` of a promoted running repair are now owed in the result write. The next `card next` appends a lost one once, marked `completed: true`.

### Why / Intent
Issue 916, item 1 and item 2: `refuteDirective` appended these two events directly, after the write, and owed them nowhere. A failed append lost them for good. Card T0-SHIP-APPENDS-OWED gave the other ship appends the owed pattern; this card does the same for the refutation and adds a fault-point stage that proves it.

### How / Behaviour
Read `src/loop/card-runner.ts`, `applyShipResult`, first. `refutePatch` now creates the owed entries; the promoted start carries `startedAt`, the time of the write. `finish` places them before the failed `OPERATION_RESULT` in the one write and delivers all of them after the caller's step, so the journal order of main stays. `refuteDirective` appends nothing. Then read `tests/scenarios/fault-points.test.ts`, stage J.

### System impact
With no fault the journal holds the same events in the same order; each event now also carries `eventKey`, and the promoted start `startedAt`.
CLI/API/state compatibility: no command, option or record schema changes. The audit already reads `startedAt` on a recovered start.
Performance and resource lifetime: no new process or file; a run holds up to two more owed entries.
Concurrency and locking: the appends use the existing `deliverOwed` lock section; no new lock. A second runner can append the refutation before the ledger mark, which keeps the order, since the refutation comes before the result.

### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: the events carry attempt numbers, efforts and causes only.
Dependency changes: Not applicable: no package change.

### Tests and review
`journal-owed.test.ts`, block `T0-SHIP-REFUTE-OWED`, loses the promoted start append and checks the owed entries and the completed appends; a second test checks the fault-free data and order. `fault-points.test.ts` adds stage J, a `dod-failed` ship, with two pins for the known H9 and H10 points. `t0-flow.test.ts` expects `startedAt` and `eventKey` on the promoted start.
Failure cases: a lost append throws the injected error and leaves the event owed; the next `card next` appends it once.
Evidence and verification limits: the DoD command passed; see the Attempt evidence section of the card. The full suite and the build run in CI only.

### Risk
Medium: the change is in the card-run write protocol of the ship result.
Failure and detection: a wrong order or a duplicate shows in the journal; `aidlc audit verify` and the fault-point check report it.
Rollback and state recovery: revert the commit. A stored owed entry of these types still parses on the reverted code. Not verified: no test reads such a run after a revert.

### Ownership
Card T0-SHIP-REFUTE-OWED, issue 916, card 2 of 2.

### Docs
`docs/OPERATIONS.md` (Audit, Fault-point check) and `docs/ARCHITECTURE.md` (the outcome bullet) state the change. The verify-card-run-writes skill describes stage J. `changelog.d/T0-SHIP-REFUTE-OWED.md` holds the entry.

## Attempt evidence

Attempt 1, 2026-12-09 UTC, Windows 11, Node 22.23.1, base origin/main c8da8d32. Effort: medium.

| Item | Proof | Result |
|---|---|---|
| 1 | `fault-points.test.ts`, stage J: `COVERED` entry with the writes of section Stage J, `ends` on `build`, `BUILD` and one ship request; `endOf` gives `close with FAULT_FREE_REFUTED`; pins `J/append OPERATION_ISSUED` (H9) and `J/record 1` (H10) only. RED on the base: `J/append ATTEMPT_FINISHED` unpinned with `journal.ATTEMPT_FINISHED fail fault-free 1, observed 0` | pass |
| 2 | `journal-owed.test.ts`, `T0-SHIP-REFUTE-OWED` acceptance 2. RED on the base: no owed `ATTEMPT_STARTED` n 5 | pass |
| 3 | `journal-owed.test.ts`, `T0-SHIP-REFUTE-OWED` acceptance 3. RED on the base: no `eventKey`, no `startedAt` | pass |
| 4 | `t0-flow.test.ts:4612-4613` gains `startedAt` and `eventKey`; the four named files: 53 of 53 pass; no other existing test line changed | pass |
| 5 | Scratch break below: stage J fails on `J/append ATTEMPT_FINISHED` with `journal.ATTEMPT_FINISHED fail fault-free 1, observed 0`; restored | pass |
| 6 | RED receipts below: complete raw TAP | pass |
| 7 | Docs and skill text in the diff; `templates.test.ts` and `agent-text-audit.test.ts` pass (with `changelog-fragments`, `prose`, `loop-evidence-docs`: 134 of 134) | reviewer |
| 8 | `changelog.d/T0-SHIP-REFUTE-OWED.md`, one line; `changelog-fragments.test.ts` passes | reviewer |

DoD: `npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/t0-flow.test.ts`: exit 0, typecheck clean, tests 214, pass 214, fail 0, 73 s by hand. Other scenario and infra files that name `refutedBy`, `ship-failure` or `dod-failed`: 260 of 260 pass.

Budget (added plus deleted outside the card file, against c8da8d32): 114 of 115.

Guard sweep (each mutant run against `journal-owed.test.ts` and `t0-flow.test.ts`, restored from a copy outside the worktree):
- G1 owe `ATTEMPT_FINISHED` only for a refuted success; loosened to any step: 1 test fails (`T0-SHIP-NOTHING-REFUTED`, t0-flow).
- G2 owe the promoted start only when the action is `attempt`; loosened to `step?.promoted`: equivalent: `afterShipFailure` sets `promoted` only on an `attempt` action (`src/core/effort.ts:167-173`); the clause narrows the type for `escalated`.
- G3 refutation entries before the failed result; swapped order: 4 tests fail (T0-SHIP-LOST-APPEND-FAILED acceptances 1 and 3, this card's acceptances 2 and 3).
- G4 `startedAt: now` on the promoted start; removed: acceptances 2 and 3 fail.

Keeping in sync (verify-card-run-writes): `git diff --name-only 303430fd` lists `src/loop/card-runner.ts` and `tests/scenarios/fault-points.test.ts`. Outcome: updated. The check gained stage J (Extending the check steps 1 to 4) and passes, 47 of 47. The sync commit moves to the merge commit at CLOSE.

### Scratch break (acceptance 5)

The owed `ATTEMPT_FINISHED` entry was removed from `refutePatch` (`refuteOwed = [];`) and its direct append restored at the top of `refuteDirective`. `node --test tests/scenarios/fault-points.test.ts`: exit 1, tests 47, pass 46, fail 1 (the judge test). Unpinned: `J/append ATTEMPT_FINISHED: journal.ATTEMPT_FINISHED fail fault-free 1, observed 0; drive: next -> build, next -> build, recordAttempt -> done, next -> close`. The candidate file was restored and compared byte for byte.

### RED receipt, items 2 and 3

The base `src/loop/card-runner.ts` (c8da8d32) was written over the candidate file, then restored. Command: `node --test --test-name-pattern "T0-SHIP-REFUTE-OWED" tests/scenarios/journal-owed.test.ts`, exit 1. Complete raw TAP:

```
TAP version 13
# Subtest: T0-SHIP-REFUTE-OWED: the refutation events of a failed ship are owed in its result write
    # Subtest: acceptance 2: a lost promoted ATTEMPT_STARTED leaves it and the result owed; the next card next appends each once, completed [R2] [R4]
    not ok 1 - acceptance 2: a lost promoted ATTEMPT_STARTED leaves it and the result owed; the next card next appends each once, completed [R2] [R4]
      ---
      duration_ms: 583.567
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-REFUTE-OWED\\tests\\scenarios\\journal-owed.test.ts:781:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
            [
        -     'ATTEMPT_STARTED',
        -     5
        -   ],
        -   [
              'OPERATION_RESULT',
              'failed'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          0: 'ATTEMPT_STARTED'
          1: 5
        1:
          0: 'OPERATION_RESULT'
          1: 'failed'
      actual:
        0:
          0: 'OPERATION_RESULT'
          1: 'failed'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-REFUTE-OWED/tests/scenarios/journal-owed.test.ts:787:14)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: acceptance 3: with no fault the journal holds the refutation, the promoted start and the result, in order, with their keys [R2] [R3] [R5]
    not ok 2 - acceptance 3: with no fault the journal holds the refutation, the promoted start and the result, in order, with their keys [R2] [R3] [R5]
      ---
      duration_ms: 286.7725
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-REFUTE-OWED\\tests\\scenarios\\journal-owed.test.ts:797:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
            {
              cause: 'ship dod-failed: dry-run outcome dod-failed',
        -     eventKey: undefined,
              n: 3,
              outcome: 'fail',
              refutedBy: 'ship dod-failed'
            },
            {
              effort: 'high',
              escalated: true,
        -     eventKey: undefined,
              from: 'medium',
              n: 5,
              promoted: true,
              reason: 'ship-failure',
        -     startedAt: '2026-09-11T00:00:00.000Z'
            },
            'OPERATION_RESULT'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          n: 3
          outcome: 'fail'
          cause: 'ship dod-failed: dry-run outcome dod-failed'
          refutedBy: 'ship dod-failed'
        1:
          n: 5
          effort: 'high'
          escalated: true
          promoted: true
          from: 'medium'
          reason: 'ship-failure'
          startedAt: '2026-09-11T00:00:00.000Z'
        2: 'OPERATION_RESULT'
      actual:
        0:
          n: 3
          outcome: 'fail'
          cause: 'ship dod-failed: dry-run outcome dod-failed'
          refutedBy: 'ship dod-failed'
        1:
          n: 5
          effort: 'high'
          escalated: true
          promoted: true
          from: 'medium'
          reason: 'ship-failure'
        2: 'OPERATION_RESULT'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-REFUTE-OWED/tests/scenarios/journal-owed.test.ts:802:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    1..2
not ok 1 - T0-SHIP-REFUTE-OWED: the refutation events of a failed ship are owed in its result write
  ---
  duration_ms: 871.4488
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-REFUTE-OWED\\tests\\scenarios\\journal-owed.test.ts:780:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 2
# suites 1
# pass 0
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1427.4177
```

### RED receipt, item 1

The same base file over the candidate, then restored. Command: `node --test tests/scenarios/fault-points.test.ts`, exit 1. Complete raw TAP:

```
TAP version 13
# Subtest: fault-point check: each card-run write and journal append of eight commands fails in turn (T1-VERIFY-FAULT-POINTS)
    # Subtest: A recordAttempt success (card attempt): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
    ok 1 - A recordAttempt success (card attempt): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
      ---
      duration_ms: 2000.2702
      type: 'test'
      ...
    # A recordAttempt success (card attempt): 2 fault points: 1 renameSync cards\\g-20260911000000-5548ba\\T1-FP.json; 2 appendFileSync journal\\g-20260911000000-5548ba.jsonl (ATTEMPT_FINISHED)
    # Subtest: A recordAttempt success (card attempt): the fault-free run rests at close with FAULT_FREE_CLOSE inside 12 next calls [R1] [R3] [R4]
    ok 2 - A recordAttempt success (card attempt): the fault-free run rests at close with FAULT_FREE_CLOSE inside 12 next calls [R1] [R3] [R4]
      ---
      duration_ms: 1.1024
      type: 'test'
      ...
    # Subtest: B preReview R2 pass (review pre): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
    ok 3 - B preReview R2 pass (review pre): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
      ---
      duration_ms: 2778.0302
      type: 'test'
      ...
    # B preReview R2 pass (review pre): 3 fault points: 1 renameSync cards\\g-20260911000000-78603d\\T1-FP.json; 2 renameSync cards\\g-20260911000000-78603d\\T1-FP.json; 3 appendFileSync journal\\g-20260911000000-78603d.jsonl (PRE_REVIEW_DECIDED)
    # Subtest: B preReview R2 pass (review pre): the fault-free run rests at close with FAULT_FREE_CLOSE inside 12 next calls [R1] [R3] [R4]
    ok 4 - B preReview R2 pass (review pre): the fault-free run rests at close with FAULT_FREE_CLOSE inside 12 next calls [R1] [R3] [R4]
      ---
      duration_ms: 0.3845
      type: 'test'
      ...
    # Subtest: C formalReview R3 pass (review r3): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
    ok 5 - C formalReview R3 pass (review r3): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
      ---
      duration_ms: 3211.7018
      type: 'test'
      ...
    # C formalReview R3 pass (review r3): 4 fault points: 1 appendFileSync journal\\g-20260911000000-82cf19.jsonl (REVIEW_ADMITTED); 2 renameSync cards\\g-20260911000000-82cf19\\T1-FP.json; 3 renameSync cards\\g-20260911000000-82cf19\\T1-FP.json; 4 appendFileSync journal\\g-20260911000000-82cf19.jsonl (REVIEW_DECIDED)
    # Subtest: C formalReview R3 pass (review r3): the fault-free run rests at close with FAULT_FREE_CLOSE inside 12 next calls [R1] [R3] [R4]
    ok 6 - C formalReview R3 pass (review r3): the fault-free run rests at close with FAULT_FREE_CLOSE inside 12 next calls [R1] [R3] [R4]
      ---
      duration_ms: 0.372
      type: 'test'
      ...
    # Subtest: D next at SHIP after the pass (card next, ship to CLOSE): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
    ok 7 - D next at SHIP after the pass (card next, ship to CLOSE): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
      ---
      duration_ms: 8148.736
      type: 'test'
      ...
    # D next at SHIP after the pass (card next, ship to CLOSE): 9 fault points: 1 appendFileSync journal\\g-20260911000000-071add.jsonl (OPERATION_INTENT); 2 appendFileSync journal\\g-20260911000000-071add.jsonl (REVIEW_REQUESTED); 3 appendFileSync journal\\g-20260911000000-071add.jsonl (REVIEW_ADMITTED); 4 appendFileSync journal\\g-20260911000000-071add.jsonl (OPERATION_ISSUED); 5 renameSync cards\\g-20260911000000-071add\\T1-FP.json; 6 appendFileSync journal\\g-20260911000000-071add.jsonl (CARD_STATE); 7 appendFileSync journal\\g-20260911000000-071add.jsonl (OPERATION_RESULT); 8 appendFileSync journal\\g-20260911000000-071add.jsonl (LEASE_RENEWED); 9 renameSync cards\\g-20260911000000-071add\\T1-FP.json
    # Subtest: D next at SHIP after the pass (card next, ship to CLOSE): the fault-free run rests at close with FAULT_FREE_CLOSE inside 12 next calls [R1] [R3] [R4]
    ok 8 - D next at SHIP after the pass (card next, ship to CLOSE): the fault-free run rests at close with FAULT_FREE_CLOSE inside 12 next calls [R1] [R3] [R4]
      ---
      duration_ms: 0.4957
      type: 'test'
      ...
    # Subtest: E next at SHIP past the deadline (card next, STOP/time): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
    ok 9 - E next at SHIP past the deadline (card next, STOP/time): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
      ---
      duration_ms: 2196.3901
      type: 'test'
      ...
    # E next at SHIP past the deadline (card next, STOP/time): 3 fault points: 1 appendFileSync journal\\g-20260911000000-6f7874.jsonl (LEASE_RENEWED); 2 renameSync cards\\g-20260911000000-6f7874\\T1-FP.json; 3 appendFileSync journal\\g-20260911000000-6f7874.jsonl (CARD_STATE)
    # Subtest: E next at SHIP past the deadline (card next, STOP/time): the fault-free run rests at stop with FAULT_FREE_TIME inside 12 next calls [R1] [R3] [R4]
    ok 10 - E next at SHIP past the deadline (card next, STOP/time): the fault-free run rests at stop with FAULT_FREE_TIME inside 12 next calls [R1] [R3] [R4]
      ---
      duration_ms: 0.637
      type: 'test'
      ...
    # Subtest: F markClosure followups (card close --followups): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
    ok 11 - F markClosure followups (card close --followups): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
      ---
      duration_ms: 3989.7959
      type: 'test'
      ...
    # F markClosure followups (card close --followups): 3 fault points: 1 renameSync cards\\g-20260911000000-5bcb1a\\T1-FP.json; 2 appendFileSync journal\\g-20260911000000-5bcb1a.jsonl (NOTE); 3 renameSync cards\\g-20260911000000-5bcb1a\\T1-FP.json
    # Subtest: F markClosure followups (card close --followups): the fault-free run rests at close with FAULT_FREE_FOLLOWUPS inside 12 next calls [R1] [R3] [R4]
    ok 12 - F markClosure followups (card close --followups): the fault-free run rests at close with FAULT_FREE_FOLLOWUPS inside 12 next calls [R1] [R3] [R4]
      ---
      duration_ms: 0.2801
      type: 'test'
      ...
    # Subtest: G next at a CI WAIT of another owner generation (card next, STOP/ci): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
    ok 13 - G next at a CI WAIT of another owner generation (card next, STOP/ci): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
      ---
      duration_ms: 2551.114
      type: 'test'
      ...
    # G next at a CI WAIT of another owner generation (card next, STOP/ci): 2 fault points: 1 renameSync cards\\g-20260911000000-f0454d\\T1-FP.json; 2 appendFileSync journal\\g-20260911000000-f0454d.jsonl (CARD_STATE)
    # Subtest: G next at a CI WAIT of another owner generation (card next, STOP/ci): the fault-free run rests at stop with FAULT_FREE_CI_STOP inside 12 next calls [R1] [R3] [R4]
    ok 14 - G next at a CI WAIT of another owner generation (card next, STOP/ci): the fault-free run rests at stop with FAULT_FREE_CI_STOP inside 12 next calls [R1] [R3] [R4]
      ---
      duration_ms: 0.3062
      type: 'test'
      ...
    # Subtest: H next at a CI WAIT that passes its stops (card next, resumeCi to CLOSE): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
    ok 15 - H next at a CI WAIT that passes its stops (card next, resumeCi to CLOSE): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
      ---
      duration_ms: 10936.473
      type: 'test'
      ...
    # H next at a CI WAIT that passes its stops (card next, resumeCi to CLOSE): 7 fault points: 1 appendFileSync journal\\g-20260911000000-e3d1be.jsonl (OPERATION_INTENT); 2 appendFileSync journal\\g-20260911000000-e3d1be.jsonl (OPERATION_ISSUED); 3 renameSync cards\\g-20260911000000-e3d1be\\T1-FP.json; 4 appendFileSync journal\\g-20260911000000-e3d1be.jsonl (CARD_STATE); 5 appendFileSync journal\\g-20260911000000-e3d1be.jsonl (OPERATION_RESULT); 6 appendFileSync journal\\g-20260911000000-e3d1be.jsonl (LEASE_RENEWED); 7 renameSync cards\\g-20260911000000-e3d1be\\T1-FP.json
    # Subtest: H next at a CI WAIT that passes its stops (card next, resumeCi to CLOSE): the fault-free run rests at close with FAULT_FREE_RESUME inside 12 next calls [R1] [R3] [R4]
    ok 16 - H next at a CI WAIT that passes its stops (card next, resumeCi to CLOSE): the fault-free run rests at close with FAULT_FREE_RESUME inside 12 next calls [R1] [R3] [R4]
      ---
      duration_ms: 0.1868
      type: 'test'
      ...
    # Subtest: I next at SHIP whose ship ends ci-timeout with checks pending (card next, CI WAIT, then resumeCi to CLOSE): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
    ok 17 - I next at SHIP whose ship ends ci-timeout with checks pending (card next, CI WAIT, then resumeCi to CLOSE): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
      ---
      duration_ms: 10978.8016
      type: 'test'
      ...
    # I next at SHIP whose ship ends ci-timeout with checks pending (card next, CI WAIT, then resumeCi to CLOSE): 8 fault points: 1 appendFileSync journal\\g-20260911000000-9aa1e2.jsonl (OPERATION_INTENT); 2 appendFileSync journal\\g-20260911000000-9aa1e2.jsonl (REVIEW_REQUESTED); 3 appendFileSync journal\\g-20260911000000-9aa1e2.jsonl (REVIEW_ADMITTED); 4 appendFileSync journal\\g-20260911000000-9aa1e2.jsonl (OPERATION_ISSUED); 5 appendFileSync journal\\g-20260911000000-9aa1e2.jsonl (CI_CLASSIFIED); 6 renameSync cards\\g-20260911000000-9aa1e2\\T1-FP.json; 7 appendFileSync journal\\g-20260911000000-9aa1e2.jsonl (CARD_STATE); 8 appendFileSync journal\\g-20260911000000-9aa1e2.jsonl (OPERATION_RESULT)
    # Subtest: I next at SHIP whose ship ends ci-timeout with checks pending (card next, CI WAIT, then resumeCi to CLOSE): the fault-free run rests at close with FAULT_FREE_CI_WAIT inside 12 next calls [R1] [R3] [R4]
    ok 18 - I next at SHIP whose ship ends ci-timeout with checks pending (card next, CI WAIT, then resumeCi to CLOSE): the fault-free run rests at close with FAULT_FREE_CI_WAIT inside 12 next calls [R1] [R3] [R4]
      ---
      duration_ms: 0.4667
      type: 'test'
      ...
    # Subtest: J next at SHIP whose ship ends dod-failed (card next, BUILD, then a new success ships to CLOSE): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
    ok 19 - J next at SHIP whose ship ends dod-failed (card next, BUILD, then a new success ships to CLOSE): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]
      ---
      duration_ms: 7924.7869
      type: 'test'
      ...
    # J next at SHIP whose ship ends dod-failed (card next, BUILD, then a new success ships to CLOSE): 8 fault points: 1 appendFileSync journal\\g-20260911000000-8a35de.jsonl (OPERATION_INTENT); 2 appendFileSync journal\\g-20260911000000-8a35de.jsonl (REVIEW_REQUESTED); 3 appendFileSync journal\\g-20260911000000-8a35de.jsonl (REVIEW_ADMITTED); 4 appendFileSync journal\\g-20260911000000-8a35de.jsonl (OPERATION_ISSUED); 5 renameSync cards\\g-20260911000000-8a35de\\T1-FP.json; 6 appendFileSync journal\\g-20260911000000-8a35de.jsonl (CARD_STATE); 7 appendFileSync journal\\g-20260911000000-8a35de.jsonl (ATTEMPT_FINISHED); 8 appendFileSync journal\\g-20260911000000-8a35de.jsonl (OPERATION_RESULT)
    # Subtest: J next at SHIP whose ship ends dod-failed (card next, BUILD, then a new success ships to CLOSE): the fault-free run rests at close with FAULT_FREE_REFUTED inside 12 next calls [R1] [R3] [R4]
    ok 20 - J next at SHIP whose ship ends dod-failed (card next, BUILD, then a new success ships to CLOSE): the fault-free run rests at close with FAULT_FREE_REFUTED inside 12 next calls [R1] [R3] [R4]
      ---
      duration_ms: 0.2688
      type: 'test'
      ...
    # Subtest: every fault point of A to H reaches its command's fault-free end state or matches its pin exactly, and no pin is stale [R5] [R6]
    not ok 21 - every fault point of A to H reaches its command's fault-free end state or matches its pin exactly, and no pin is stale [R5] [R6]
      ---
      duration_ms: 9.1763
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-REFUTE-OWED\\tests\\scenarios\\fault-points.test.ts:895:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          {
            stale: [],
        +   unpinned: [
        +     'J/append ATTEMPT_FINISHED: journal.ATTEMPT_FINISHED fail fault-free 1, observed 0; drive: next -> build, next -> build, recordAttempt -> done, next -> close'
        +   ]
        -   unpinned: []
          }
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        unpinned:
        stale:
      actual:
        unpinned:
          0: 'J/append ATTEMPT_FINISHED: journal.ATTEMPT_FINISHED fail fault-free 1, observed 0; drive: next -> build, next -> build, recordAttempt -> done, next -> close'
        stale:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-REFUTE-OWED/tests/scenarios/fault-points.test.ts:899:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: every pin names a fault point, a difference, its hypothesis and a counterexample, and a documented recovery where it names one [R5]
    ok 22 - every pin names a fault point, a difference, its hypothesis and a counterexample, and a documented recovery where it names one [R5]
      ---
      duration_ms: 7.1138
      type: 'test'
      ...
    # Subtest: the judge reports an unpinned difference, a pin now at the fault-free end state, a pin whose difference changed and a pin on an uncounted fault point, and nothing for a matching pin [R8]
    ok 23 - the judge reports an unpinned difference, a pin now at the fault-free end state, a pin whose difference changed and a pin on an uncounted fault point, and nothing for a matching pin [R8]
      ---
      duration_ms: 1.4223
      type: 'test'
      ...
    # Subtest: fault points are named by command and call, uniquely per command, and the drive takes the build and wait moves on the base [R2] [R7]
    ok 24 - fault points are named by command and call, uniquely per command, and the drive takes the build and wait moves on the base [R2] [R7]
      ---
      duration_ms: 1.7837
      type: 'test'
      ...
    # Subtest: the enumerator and I3 report a component that journals a decision before its record at exactly k = 2, and its in-order twin at none [R4]
    ok 25 - the enumerator and I3 report a component that journals a decision before its record at exactly k = 2, and its in-order twin at none [R4]
      ---
      duration_ms: 1507.6026
      type: 'test'
      ...
    # Subtest: a fault-free run that does not reach the end state its command names is reported before its fault points are accepted [R1]
    ok 26 - a fault-free run that does not reach the end state its command names is reported before its fault points are accepted [R1]
      ---
      duration_ms: 523.3082
      type: 'test'
      ...
    # Subtest: I1, I2, I4, I5 and I6 each report one violation for an observation that breaks it alone, and none unbroken [R5]
    ok 27 - I1, I2, I4, I5 and I6 each report one violation for an observation that breaks it alone, and none unbroken [R5]
      ---
      duration_ms: 158.0773
      type: 'test'
      ...
    # Subtest: stage H counts one resumeCi call and no ship request, and a second resumeCi call is exactly one I5 violation [R3]
    ok 28 - stage H counts one resumeCi call and no ship request, and a second resumeCi call is exactly one I5 violation [R3]
      ---
      duration_ms: 546.7977
      type: 'test'
      ...
    # Subtest: stage I stores the CI WAIT on PR 42 and reaches CLOSE after one ship request and one resumeCi call (T0-SHIP-CI-WAIT-ON R6)
    ok 29 - stage I stores the CI WAIT on PR 42 and reaches CLOSE after one ship request and one resumeCi call (T0-SHIP-CI-WAIT-ON R6)
      ---
      duration_ms: 708.6528
      type: 'test'
      ...
    # Subtest: stage I: a lost CARD_STATE or OPERATION_RESULT append is delivered by the next card next, once, with the fault-free data, before the resume (T0-SHIP-CI-WAIT-ON R3)
    ok 30 - stage I: a lost CARD_STATE or OPERATION_RESULT append is delivered by the next card next, once, with the fault-free data, before the resume (T0-SHIP-CI-WAIT-ON R3)
      ---
      duration_ms: 1565.1443
      type: 'test'
      ...
    # Subtest: docs/OPERATIONS.md Fault-point check states sentence 1 of the card's doc text [R8]
    ok 31 - docs/OPERATIONS.md Fault-point check states sentence 1 of the card's doc text [R8]
      ---
      duration_ms: 0.7724
      type: 'test'
      ...
    # Subtest: docs/OPERATIONS.md Fault-point check states sentence 2 of the card's doc text [R8]
    ok 32 - docs/OPERATIONS.md Fault-point check states sentence 2 of the card's doc text [R8]
      ---
      duration_ms: 0.5613
      type: 'test'
      ...
    # Subtest: docs/OPERATIONS.md Fault-point check states sentence 3 of the card's doc text [R8]
    ok 33 - docs/OPERATIONS.md Fault-point check states sentence 3 of the card's doc text [R8]
      ---
      duration_ms: 0.5406
      type: 'test'
      ...
    # Subtest: docs/OPERATIONS.md Fault-point check states sentence 4 of the card's doc text [R8]
    ok 34 - docs/OPERATIONS.md Fault-point check states sentence 4 of the card's doc text [R8]
      ---
      duration_ms: 0.5404
      type: 'test'
      ...
    # Subtest: docs/OPERATIONS.md Fault-point check states sentence 5 of the card's doc text [R8]
    ok 35 - docs/OPERATIONS.md Fault-point check states sentence 5 of the card's doc text [R8]
      ---
      duration_ms: 0.5905
      type: 'test'
      ...
    # Subtest: docs/OPERATIONS.md Fault-point check states sentence 6 of the card's doc text [R8]
    ok 36 - docs/OPERATIONS.md Fault-point check states sentence 6 of the card's doc text [R8]
      ---
      duration_ms: 0.5316
      type: 'test'
      ...
    # Subtest: docs/OPERATIONS.md Fault-point check states sentence 7 of the card's doc text [R8]
    ok 37 - docs/OPERATIONS.md Fault-point check states sentence 7 of the card's doc text [R8]
      ---
      duration_ms: 0.5083
      type: 'test'
      ...
    # Subtest: docs/OPERATIONS.md Fault-point check states sentence 8 of the card's doc text [R8]
    ok 38 - docs/OPERATIONS.md Fault-point check states sentence 8 of the card's doc text [R8]
      ---
      duration_ms: 0.5194
      type: 'test'
      ...
    # Subtest: the CHANGELOG Unreleased section carries the T1-VERIFY-FAULT-POINTS entry [R9]
    ok 39 - the CHANGELOG Unreleased section carries the T1-VERIFY-FAULT-POINTS entry [R9]
      ---
      duration_ms: 2.5891
      type: 'test'
      ...
    # Subtest: docs/OPERATIONS.md Fault-point check states sentence 1 of the liveness doc text (T1-VERIFY-LIVENESS) [R9]
    ok 40 - docs/OPERATIONS.md Fault-point check states sentence 1 of the liveness doc text (T1-VERIFY-LIVENESS) [R9]
      ---
      duration_ms: 0.5731
      type: 'test'
      ...
    # Subtest: docs/OPERATIONS.md Fault-point check states sentence 2 of the liveness doc text (T1-VERIFY-LIVENESS) [R9]
    ok 41 - docs/OPERATIONS.md Fault-point check states sentence 2 of the liveness doc text (T1-VERIFY-LIVENESS) [R9]
      ---
      duration_ms: 0.5535
      type: 'test'
      ...
    # Subtest: docs/OPERATIONS.md Fault-point check states sentence 3 of the liveness doc text (T1-VERIFY-LIVENESS) [R9]
    ok 42 - docs/OPERATIONS.md Fault-point check states sentence 3 of the liveness doc text (T1-VERIFY-LIVENESS) [R9]
      ---
      duration_ms: 0.5364
      type: 'test'
      ...
    # Subtest: docs/OPERATIONS.md Fault-point check states the pending cases of card close --followups (T1-REVIEW-FOLLOWUP-ISSUE-2)
    ok 43 - docs/OPERATIONS.md Fault-point check states the pending cases of card close --followups (T1-REVIEW-FOLLOWUP-ISSUE-2)
      ---
      duration_ms: 0.6295
      type: 'test'
      ...
    # Subtest: the CHANGELOG Unreleased section carries the T1-VERIFY-LIVENESS entry [R10]
    ok 44 - the CHANGELOG Unreleased section carries the T1-VERIFY-LIVENESS entry [R10]
      ---
      duration_ms: 0.9948
      type: 'test'
      ...
    1..44
not ok 1 - fault-point check: each card-run write and journal append of eight commands fails in turn (T1-VERIFY-FAULT-POINTS)
  ---
  duration_ms: 59764.3364
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-REFUTE-OWED\\tests\\scenarios\\fault-points.test.ts:872:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: fault-point check: the pending record of card close --followups (T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 11)
    # Subtest: a fault at each write, with the issue not listed: at most one submission, and a committed pending record stays until the lookup ends it
    ok 1 - a fault at each write, with the issue not listed: at most one submission, and a committed pending record stays until the lookup ends it
      ---
      duration_ms: 1985.0523
      type: 'test'
      ...
    # Subtest: a fault at each write, with the issue not listed: at most one submission, and a committed pending record stays until the skip ends it
    ok 2 - a fault at each write, with the issue not listed: at most one submission, and a committed pending record stays until the skip ends it
      ---
      duration_ms: 2193.712
      type: 'test'
      ...
    # Subtest: a reservation that lands and then throws before the submit call leaves zero submissions, and a fresh runner over the stored state only looks up until --skip-followups
    ok 3 - a reservation that lands and then throws before the submit call leaves zero submissions, and a fresh runner over the stored state only looks up until --skip-followups
      ---
      duration_ms: 573.9094
      type: 'test'
      ...
    1..3
ok 2 - fault-point check: the pending record of card close --followups (T1-REVIEW-FOLLOWUP-ISSUE-2 acceptance 11)
  ---
  duration_ms: 4753.0791
  type: 'suite'
  ...
1..2
# tests 47
# suites 2
# pass 46
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 65028.2497
```
