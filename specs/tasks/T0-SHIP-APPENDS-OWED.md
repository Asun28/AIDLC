---
id: T0-SHIP-APPENDS-OWED
title: "The card runner owes the history and merge-unconfirmed ship results and `CI_RERUN` in their writes; `card next` makes a lost append once"
status: merged
branch: T0-SHIP-APPENDS-OWED
worktree: D:\wt\AIDLC\T0-SHIP-APPENDS-OWED
allow_paths:
  - src/loop/card-runner.ts
  - src/core/types.ts
  - tests/scenarios/journal-owed.test.ts
  - tests/scenarios/merge-unconfirmed.test.ts
  - tests/scenarios/ci-rerun.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-APPENDS-OWED.md
  - specs/tasks/T0-SHIP-APPENDS-OWED.md
dod_command: npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a ship result finds its run superseded or stopped during the ship, the card runner shall record the history `OPERATION_RESULT` as owed in the history write, mark the operation after that write, then append the result.
  - R2. WHEN gh's answer stops a `merge-unconfirmed` ship, the card runner shall record its `OPERATION_RESULT` as owed in the STOP write, mark the operation `failed` after that write, then append the result.
  - R3. WHEN a transient CI failure is granted its rerun, the card runner shall record `CI_RERUN` as owed in the write that stores the rerun intent, and append it after the failed `OPERATION_RESULT` of that ship.
  - R4. WHEN an append of R1, R2 or R3 is lost, the command shall throw that error with the event left owed, and the next `card next` on the card shall append each owed event once, marked `completed: true`.
  - R5. With no fault, the card runner shall journal each event of R1 to R3 once, with the data of main, `CI_RERUN` adding its `eventKey`, in the journal order of main.
  - R6. The `type` enum of `OwedEvent` in `src/core/types.ts` shall hold `CI_RERUN`.
  - R7. In `docs/OPERATIONS.md`, after the sentence starting ``A failed ship's `OPERATION_RESULT` is owed in its result write too``, a new sentence shall state that (a) the history result, the merge-unconfirmed stop result and `CI_RERUN` are owed in their card-run write; (b) each is appended after that write.
  - R8. In `docs/ARCHITECTURE.md`, at the end of the bullet starting `The card runner maps outcomes to states`, a new sentence shall state (a) and (b) of R7.
  - R9. `changelog.d/T0-SHIP-APPENDS-OWED.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/journal-owed.test.ts`, new block `T0-SHIP-APPENDS-OWED`, table, one test per row, on `shipFailing` with `lostResult`. (a) `dod-failed`, a newer candidate saved during the ship, as row (a) of acceptance 6 of T0-SHIP-LOST-APPEND-FAILED; (b) `dod-failed`, a stop saved during the ship, as its row (b); (c) `merged`, a newer candidate saved during the ship. Each: the command throws the injected error; the operation `failed`, (c) `UNKNOWN`; the run's owed `OPERATION_RESULT` data exactly `{ operationId, status, outcome, superseded, stoppedMeanwhile }`; no result journaled. The next `card next` journals that data once with `completed: true`. RED on main: no owed entry, and no result after the next `card next`. [R1] [R4] [dod arm 2]
  - 2. `tests/scenarios/merge-unconfirmed.test.ts`, new test, with a wrapper of `fs.appendFileSync` as `faulted` (`journal-owed.test.ts:147`). `shipped` with `ExitZero(SCAFFOLD_SUCCESS)`, repository `o/r` and `ghView('OPEN', HEAD)`, the first `OPERATION_RESULT` append lost. The command throws the injected error; the run `STOP` with reason `tool`; the operation `failed`; the run's owed `OPERATION_RESULT` data exactly `{ operationId, status: 'failed', outcome: 'merge-unconfirmed' }`; no result journaled. The next `card next` on `fx.runner()` returns `stop` and journals that data once with `completed: true`. RED on main: no owed entry, and no result after the next `card next`. [R2] [R4] [dod arm 2]
  - 3. `tests/scenarios/ci-rerun.test.ts`, new table, one test per row, with a wrapper of `fs.appendFileSync` as in item 2. The fixture is `start` with `InjectedShipPath(['ci-red', 'merged'], TRANSIENT)`. Row (a) loses the `CI_RERUN` append; row (b) loses the `OPERATION_RESULT` append. Each command throws the injected error and leaves the run `SHIP` with one rerun `requested`. The next `card next` returns `wait` on `ci-rerun`, with one ship request in all. After it, the journal holds one failed `OPERATION_RESULT` and then one `CI_RERUN`. Each event the command did not journal is marked `completed: true`. RED on main: no `CI_RERUN` journaled. [R3] [R4] [dod arm 2]
  - 4. Same file, no fault, the same fixture. The command journals one failed `OPERATION_RESULT`, then one `CI_RERUN` with data exactly `{ runId: '12345', candidateDigest, persistedBeforeRequest: true, eventKey }`, where `eventKey` is the key of the run's owed `CI_RERUN` entry, and returns `ship`. RED on main: no `eventKey` and no owed entry. [R3] [R5] [R6] [dod arm 2]
  - 5. Every test of the DoD files that exists on main passes with no line changed. Among them are acceptance 6 of T0-SHIP-LOST-APPEND-FAILED (the exact history data), the tests of `merge-unconfirmed.test.ts` and Q7 of `ci-rerun.test.ts`. `fault-points.test.ts` passes with `KNOWN_VIOLATIONS` unchanged. `node --test tests/scenarios/review-block.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/audit.test.ts tests/core/owed-event.test.ts tests/core/journal-payload.test.ts` passes, and the attempt evidence holds its output. [R5] [R6]
  - 6. The attempt evidence holds, for Keeping in sync of verify-card-run-writes, the output of its `git diff --name-only` command from the sync commit `SKILL.md` names, and the outcome `in sync`. Stages D, H and I take none of the changed branches, and their writes are unchanged (reviewer-verified). [R5]
  - 7. RED receipt: the complete raw TAP of the tests of items 1 to 4, from a run with `--test-name-pattern` with the base `src/` files written over the candidate files, then restored. [R1] [R2] [R3]
  - 8. Reviewer-verified against the diff: `docs/OPERATIONS.md` makes R7 (a) and (b) in the named place, and the `OPERATIONS_SENTENCES` pins of `journal-owed.test.ts` pass unchanged; `docs/ARCHITECTURE.md` makes R8. [R7] [R8] [dod arm 2]
  - 9. `node --test tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R9]
depends_on: [T0-SHIP-CI-WAIT-ON]
budget: 130
tdd: true
sweep: "Main 6661af15. `git grep -n -E 'journal[(]goal[.]id[)][.]append|this[.]owe[(]|deliverOwed[(]' -- src/loop/card-runner.ts`, read within `applyShipResult`. Appends made after a card-run write and owed nowhere: the history result `:3478`, the merge-unconfirmed result `:3530`, `CI_RERUN` `:3676`, and the refutation `ATTEMPT_FINISHED` `:3581` and promoted `ATTEMPT_STARTED` `:3583` (card T0-SHIP-REFUTE-OWED). `CI_CLASSIFIED` and `REVIEW_HOLD` come before the result write. The owed pattern: the merged and effect-unknown results `:3535-3555`, the failed result `:3450`, `:3466-3473`, `:3558`, and `continueStop` `:750`. `finish` replaces a patch's `journalOwed` when `failed` is set (`:3466`); the rerun patch is `:3662`. `OwedEvent` is `src/core/types.ts:879`; `cardOwedEvent` (`:1215`) adds `eventKey`; `journalHoldsOwed` (`:1220`) matches by it. `card next` delivers owed events first (`:1316`); a run with an unreconciled rerun waits on `ci-rerun` (`:1887`). Tests of these paths: `journal-owed.test.ts:535-737`, `merge-unconfirmed.test.ts`, `ci-rerun.test.ts:35`, `review-block.test.ts:794`, `ship-effect-unknown.test.ts`, and stages D, H and I of `fault-points.test.ts`. `tests/core/owed-event.test.ts` lists the ten accepted types and passes with an eleventh. Docs: `docs/OPERATIONS.md:836`, pinned by `OPERATIONS_SENTENCES` (`journal-owed.test.ts:476`), and `docs/ARCHITECTURE.md:258`. Open cards on `card-runner.ts` (T0-VERDICT-STALE-SHA-FIRST, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-REVIEW-POLICY-PIN, T1-SHIP-PUBLISH-WIRE) name none of these sites."
forbid: [network, a new file under src/, deleting or weakening an existing test, a change to KNOWN_VIOLATIONS]
non_goals:
  - "the refutation `ATTEMPT_FINISHED`, the promoted `ATTEMPT_STARTED` and a fault-point stage for a failed ship: card T0-SHIP-REFUTE-OWED"
  - "`CI_CLASSIFIED` and `REVIEW_HOLD`, appended before the result write: a lost one leaves the operation `issued` (pin H10)"
  - "the recovery of a lost history, STOP or rerun write: `aidlc ops reconcile`, as pins H9 and H10 of the fault-point check"
  - "`OPERATION_RECONCILED` of `ciReconcile` and every append of another command"
hygiene: "Issue 916, item 1, split by the card-size limit; T0-SHIP-REFUTE-OWED takes the rest. Lessons checked on 2026-12-09: an owed type must be in the `OwedEvent` enum, with `src/core/types.ts` in allow_paths (T1-OWED-EVENT-TYPES); a queued owed entry keeps its place in the list (T1-DOD-GATE); read each operation before the next ship, as the ledger lists them in no fixed order (T0-SHIP-LOST-APPEND-FAILED); the RED receipt is the complete raw TAP of a run of only the named tests (T0-INTAKE-ROUTE-FACTS). verify-card-run-writes covers `card-runner.ts`: its sync commit on main 6661af15 is 313a3262, older than the T0-SHIP-CI-WAIT-ON merge 966c15f4, which updated the skill; run its check before SHIP (card-loop.md, SHIP), report the outcome of Keeping in sync, and move the sync commit only at CLOSE. An invariant violation stops the card for the skill's Findings, never a new pin."
---

# T0-SHIP-APPENDS-OWED

From issue 916, item 1, card 1 of 2. Card T0-SHIP-REFUTE-OWED takes the refutation events and item 2.

## Deliverable
A lost append of the history result, the merge-unconfirmed stop result or `CI_RERUN` no longer loses the event. The next `card next` appends it once, marked `completed: true`.

## Terms
- History result: the `OPERATION_RESULT` that `finish` journals when the run was superseded or stopped during the ship (`src/loop/card-runner.ts:3475-3478`).
- Merge-unconfirmed stop result: the `OPERATION_RESULT` of the STOP branch at `:3525-3532`.
- Rerun `CI_RERUN`: the event at `:3676`, appended after `finish` returns a `ship` directive.

## Design
The write that commits each decision stores its event in `journalOwed`, as the merged-result write does (`:3535-3543`). The history write and the STOP write store their result there. The ledger mark stays after the write. One `deliverOwed` for the command's keys follows the caller's step.

`finish` composes the failed result with the entries a patch owes. On main the failed entry replaces the patch's `journalOwed` (`:3466`). The rerun patch places `CI_RERUN` after the failed result, so one delivery keeps the order of main.

`CI_RERUN` joins the `OwedEvent` enum (lesson T1-OWED-EVENT-TYPES). As every owed type but `OPERATION_RESULT`, it carries its key as `eventKey` (`cardOwedEvent`, `src/core/types.ts:1215`).

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the tests of items 1 to 4 fail on main and pass after; every other test of the DoD files passes with no line changed.

## Budget
| Part | Lines |
|---|---|
| `src/loop/card-runner.ts` | 26 |
| `src/core/types.ts` | 3 |
| `tests/scenarios/journal-owed.test.ts` | 26 |
| `tests/scenarios/merge-unconfirmed.test.ts` | 24 |
| `tests/scenarios/ci-rerun.test.ts` | 34 |
| `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` | 4 |
| Changelog fragment | 1 |
| Margin | 12 |

## PR summary

### What
Three ship events no longer go missing when their journal append fails. The history result, the merge-unconfirmed stop result and `CI_RERUN` are now owed in their card-run write. The next `card next` appends a lost one once, marked `completed: true`.

### Why / Intent
Issue 916, item 1: these three events were appended after the card-run write and owed nowhere, so a failed append lost them for good. The other ship results already use the owed pattern; this card gives these three the same pattern. The refutation events stay for card T0-SHIP-REFUTE-OWED.

### How / Behaviour
Read `src/loop/card-runner.ts`, `applyShipResult`, first. The history write and the merge-unconfirmed STOP write store their `OPERATION_RESULT` in `journalOwed`; the ledger mark follows the write, then `deliverOwed` appends the result. `finish` puts the entries a patch owes after the failed result, so the rerun patch owes `CI_RERUN` after it, and one delivery keeps the journal order of main. `owedDue` holds a `CI_RERUN` back while a result the run owes is not journaled, so a `card next` between the rerun write and the ledger mark cannot append it first (R3 decision 1). `src/core/types.ts` adds `CI_RERUN` to the `OwedEvent` type enum.

### System impact
The journal holds the same events in the same order with no fault. After a lost append, the next `card next` completes it.
CLI/API/state compatibility: no command or option changes. `CI_RERUN` now carries `eventKey`. An older version refuses a run that owes `CI_RERUN`, since its enum lacks the type.
Performance and resource lifetime: no new process or file; a run holds one more owed entry.
Concurrency and locking: the appends use the existing `deliverOwed` lock section on the card run; no new lock. A second runner between the write and the ledger mark appends nothing early.

### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: the events carry ids, digests and outcomes only.
Dependency changes: Not applicable: no package change.

### Tests and review
`journal-owed.test.ts` loses the history result append for a superseded and a stopped `dod-failed` ship and a superseded `merged` ship. `merge-unconfirmed.test.ts` loses the STOP result append. `ci-rerun.test.ts` loses the `CI_RERUN` append and the result append, and checks the fault-free order and `eventKey`. A fourth `ci-rerun.test.ts` test runs a second runner's `card next` before the ledger mark.
Failure cases: each test throws the injected error, then checks the owed entry and its single completed append on the next `card next`.
Evidence and verification limits: the DoD command passed; see the Attempt evidence section of the card. The full suite and the build run in CI only.

### Risk
Medium: the change is in the card-run write protocol of the ship result.
Failure and detection: a wrong order or a duplicate shows in the journal; `aidlc audit verify` and the fault-point check report it.
Rollback and state recovery: revert the commit. A stored run that owes `CI_RERUN` then fails to parse. Not verified: no test reads such a run after a revert.

### Ownership
Card T0-SHIP-APPENDS-OWED, issue 916, item 1.

### Docs
`docs/OPERATIONS.md` (Audit) and `docs/ARCHITECTURE.md` (the outcome bullet) state the new owed events. `changelog.d/T0-SHIP-APPENDS-OWED.md` holds the entry.

## Attempt evidence

Attempt 1, 2026-12-09 UTC, Windows 11, Node 22, base origin/main f4368ee7. Effort: medium.

| Item | Proof | Result |
|---|---|---|
| 1 | `journal-owed.test.ts`, block `T0-SHIP-APPENDS-OWED`, rows (a), (b), (c); RED on the base (no owed entry) | pass |
| 2 | `merge-unconfirmed.test.ts`, `T0-SHIP-APPENDS-OWED acceptance 2`; RED on the base (no owed entry) | pass |
| 3 | `ci-rerun.test.ts`, `T0-SHIP-APPENDS-OWED acceptance 3`, rows `CI_RERUN` and `OPERATION_RESULT`; RED on the base (no `CI_RERUN` journaled) | pass |
| 4 | `ci-rerun.test.ts`, `T0-SHIP-APPENDS-OWED acceptance 4`; RED on the base (no `eventKey`, no owed entry) | pass |
| 5 | DoD run below: 141 of 141 pass, no existing test line changed, `KNOWN_VIOLATIONS` unchanged; the six named files: 80 of 80 pass (output below) | pass |
| 6 | Keeping in sync, below: outcome `in sync` | reviewer |
| 7 | RED receipt below: the complete raw TAP | pass |
| 8 | `docs/OPERATIONS.md` (Audit, after the T0-SHIP-LOST-APPEND-FAILED sentence) and `docs/ARCHITECTURE.md` (end of the outcome bullet); the `OPERATIONS_SENTENCES` pins pass in the DoD run | reviewer |
| 9 | `changelog.d/T0-SHIP-APPENDS-OWED.md`, one line; `changelog-fragments.test.ts` passes | reviewer |

DoD: `npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts`: exit 0, typecheck clean, tests 141, pass 141, fail 0, 109 s by hand.

Budget (added plus deleted outside the card file, `git diff --numstat origin/main`): attempt 1: 130 of 130. Attempt 2 adds the R3 decision 1 repair: card-runner.ts 9 and ci-rerun.test.ts 13, so 152 of 130. The repair is mandated by the review block; it stays near the 150-line stop-and-ask line.

### Attempt 2: R3 decision 1 repair

Finding F1 (`[P1] 10 determinism`, `card-runner.ts:3668`): a `card next` between the rerun write and `markResult` appended `CI_RERUN` before the failed result. Repair: `owedDue` holds a `CI_RERUN` while an `OPERATION_RESULT` the run owes is not journaled; both `deliverOwed` checks pass the run's owed list. Test: `ci-rerun.test.ts`, `T0-SHIP-APPENDS-OWED R3 decision 1`, which wraps `fx.ops.markResult` once to run `fx.runner().next` first.

RED on candidate 04d61e91 (before the repair), `node --test --test-name-pattern "R3 decision 1" tests/scenarios/ci-rerun.test.ts`, exit 1, complete raw TAP:

```
TAP version 13
# Subtest: T0-SHIP-APPENDS-OWED R3 decision 1: a card next of another runner between the rerun write and the ledger mark appends no CI_RERUN before the failed result [R3] [R5]
not ok 1 - T0-SHIP-APPENDS-OWED R3 decision 1: a card next of another runner between the rerun write and the ledger mark appends no CI_RERUN before the failed result [R3] [R5]
  ---
  duration_ms: 662.3756
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-APPENDS-OWED\\tests\\scenarios\\ci-rerun.test.ts:303:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   'CI_RERUN',
        'OPERATION_RESULT',
    -   'CI_RERUN'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'OPERATION_RESULT'
    1: 'CI_RERUN'
  actual:
    0: 'CI_RERUN'
    1: 'OPERATION_RESULT'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-APPENDS-OWED/tests/scenarios/ci-rerun.test.ts:311:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..1
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1569.3649
```

Guard sweep of the new gate (three card test files each):
- H1 gate removed: the R3 decision 1 test fails.
- H2 `!journalHoldsOwed(o, events)` dropped: acceptance 3 (both rows), 4, R3 decision 1 and Q7 fail.
- H3 type filter `o.type === 'OPERATION_RESULT'` dropped: the same five fail.
- H4 `owed.type === 'CI_RERUN'` dropped (every type gated): 20 tests fail.
- A first form, `list.slice(0, list.indexOf(owed))`, let the loosened forms G2 (whole list) and G4 (no type filter) pass every test, so the gate was rewritten in the form above.

Attempt 2 DoD (the card command, by hand on the repaired tree): exit 0, typecheck clean, tests 142, pass 142, fail 0, 80 s. The six acceptance 5 files plus `goal-owed.test.ts` and `card-state-owed.test.ts`: exit 0, tests 113, pass 113, fail 0.

### Keeping in sync (verify-card-run-writes)

`git diff --name-only 1432a78155c14aabf776c1ca13a6182e19a430bc -- tests/scenarios/fault-points.test.ts src/loop/card-runner.ts src/state/goal-store.ts src/state/store.ts src/state/journal.ts` printed:

```
src/loop/card-runner.ts
```

Outcome: in sync. The change is in `applyShipResult` only: the history branch of `finish`, the merge-unconfirmed STOP branch and the granted-rerun patch. Stage D (merged ship to CLOSE) and stage H (`resumeCi` merged) take the merged branch, which is unchanged. Stage I (`ci-timeout` with checks pending) takes the failed branch with a patch that owes nothing, so its write holds `[failed]` as on main and the delivery keys are the same. The fault-point check passes in the DoD run with `KNOWN_VIOLATIONS` unchanged. The sync commit moves only at CLOSE.

### Guard sweep

Each mutant was applied to a copy, the three card test files run, and the GREEN file restored from a copy outside the worktree.
- M1 `owing = [failed]` (patch entries dropped): acceptance 3 (both rows), acceptance 4 and Q7 fail.
- M2 patch entries before the failed result: acceptance 3 (both rows) and 4 fail.
- M3 delivery keys `[failed.key]` only (CI_RERUN appended as completed): acceptance 4 fails.
- M4 superseded history write owes nothing: acceptance 1 (a), (c) and T0-SHIP-LOST-APPEND-FAILED acceptance 6 (a) fail.
- M5 stopped history write owes nothing: acceptance 1 (b) and T0-SHIP-LOST-APPEND-FAILED acceptance 6 (b) fail.
- M6 merge-unconfirmed delivery before the ledger mark: acceptance 2 fails.
- M7 history delivery before the ledger mark: acceptance 1 (a), (b), (c) and acceptance 6 (a), (b) fail.
- M8 merge-unconfirmed STOP write owes nothing: acceptance 2 fails.

### Acceptance 5: the six named files

`node --test tests/scenarios/review-block.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/audit.test.ts tests/core/owed-event.test.ts tests/core/journal-payload.test.ts`: exit 0. Top-level results and summary:

```
ok 1 - T0-JOURNAL-PAYLOAD-AUDIT acceptance 1: operationIdOf returns the stored operationId of any type, or undefined [R1]
ok 2 - T0-JOURNAL-PAYLOAD-AUDIT acceptance 2: mergeIntentOperation returns the string operationId of a merge intent, else undefined [R2]
ok 3 - T0-JOURNAL-PAYLOAD-AUDIT acceptance 3: succeededResult is true only for a result or reconciliation with status succeeded [R3]
ok 4 - T0-JOURNAL-PAYLOAD-GOAL acceptance 1: cardOwedEvent adds the key as eventKey, except for OPERATION_RESULT, and changes no input [R1]
ok 5 - T0-JOURNAL-PAYLOAD-GOAL acceptance 2: journalHoldsOwed matches by eventKey, or by operationId for OPERATION_RESULT [R2] [R3]
ok 6 - T0-JOURNAL-PAYLOAD-GOAL acceptance 3: leaseEventFor matches type, resource and leaseGeneration [R4]
ok 7 - T0-JOURNAL-PAYLOAD-GOAL acceptance 4: takeoverIntentFor matches a NOTE of the kind, lease, acquiredAt and acquirer [R5]
ok 8 - T0-JOURNAL-PAYLOAD-GOAL acceptance 5: ensureCardRun owes one CARD_DISPATCHED and journals it with the same data [R6]
ok 9 - OwedEvent type
ok 10 - CardRun journalOwed
ok 11 - Q12: a completed goal with sealed evidence verifies as independently-verified
ok 12 - Q12: a mutation after the seal makes the manifest stale
ok 13 - Q12: a tampered journal line breaks the chain and drops the level to recorded
ok 14 - Q12/LC12: a "fully audited" claim without a host capture boundary is BLOCKED/capability with the prerequisite named
ok 15 - T0-AUDIT-READMIT acceptance 4: a goal stopped, resumed with a replacement card and driven to DONE verifies at traceable with no WORK_AFTER_TERMINAL
ok 16 - T0-AUDIT-READMIT acceptance 2 end to end: a goal stopped for time, re-admitted by a deadline extension and driven to DONE verifies at traceable with no WORK_AFTER_TERMINAL
ok 17 - T1-AUDIT-FACTS acceptance 4: aidlc audit verify --claim-full is BLOCKED naming each shipped card with no re-derived fact, every card of a journal written before the facts included, and verified once every shipped card has one [R4]
ok 18 - acceptance 2: merged: one resumeCi call on PR 42, directive close, no ciWait, one new ci and merge operation, one CARD_STATE BUILD to CLOSE [R2] [R3] [R4] [R6] [R7] [R9]
ok 19 - acceptance 3: review-blocked with the verdict file a block: STOP review naming it, the operation failed, ciWait kept [R4] [R5]
ok 20 - acceptance 3: review-no-verdict with the verdict file removed: STOP review naming it, the operation failed, ciWait kept [R4] [R5]
ok 21 - acceptance 4: ci-timeout gives the state, stop reason and operation status of a ship, with ciWait kept [R4] [R6] [R7]
ok 22 - acceptance 5: a fence that throws FencedError once stores STOP ownership, with no new operation and no call [R1] [R2] [R4]
ok 23 - acceptance 6: an unissued merge intent of the same card, target, digest and generation is reused, with no second intent [R2] [R4]
ok 24 - acceptance 7: a resumeCi that throws is rethrown, its operation UNKNOWN with the result journaled, ciWait kept [R4] [R8]
ok 25 - acceptance 1: effect-unknown: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]
ok 26 - acceptance 1: merge-unconfirmed under shipPath github, no merge token and a PR view that fails: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]
ok 27 - acceptance 1: ci-red of class code-defect: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]
ok 28 - acceptance 1: ci-red of class transient: no ciWait; the operation status, the record and the new journal events of a ship of the same result [R1] [R2]
ok 29 - acceptance 2: merge-unconfirmed on the github path: directive wait on merge-verify, mergeVerified false, the operation UNKNOWN [R2]
ok 30 - acceptance 4 (guard sweep G1): only a resume removes ciWait; a ship result keeps one bound to another candidate [R1]
ok 31 - acceptance 3: pr-failed (the retained PR refused): STOP, the operation failed, no ciWait [R1]
ok 32 - T0-SHIP-CI-WAIT-ON acceptance 1: the CI gate's pending timeout line: WAIT with ciWait on PR 42, the operation failed, run.ci unchanged, one failed OPERATION_RESULT, a wait directive [R1] [R2] [R4]
ok 33 - T0-SHIP-CI-WAIT-ON acceptance 1: the CI gate's unreadable timeout line: WAIT with ciWait on PR 42, the operation failed, run.ci unchanged, one failed OPERATION_RESULT, a wait directive [R1] [R2] [R4]
ok 34 - T0-SHIP-CI-WAIT-ON acceptance 1: ownerGeneration 0: WAIT with ciWait on PR 42, the operation failed, run.ci unchanged, one failed OPERATION_RESULT, a wait directive [R1] [R2] [R4]
ok 35 - T0-SHIP-CI-WAIT-ON acceptance 2: no ownerGeneration: the state, stop reason and operation status of main, no ciWait [R5]
ok 36 - T0-SHIP-CI-WAIT-ON acceptance 2: no resumeCi: the state, stop reason and operation status of main, no ciWait [R5]
ok 37 - T0-SHIP-CI-WAIT-ON acceptance 2: no PR number: the state, stop reason and operation status of main, no ciWait [R5]
ok 38 - T0-SHIP-CI-WAIT-ON acceptance 2: no candidate: the state, stop reason and operation status of main, no ciWait [R5]
ok 39 - T0-SHIP-CI-WAIT-ON acceptance 2: a ci-timeout of class transient: the state, stop reason and operation status of main, no ciWait [R5]
ok 40 - T0-SHIP-CI-WAIT-ON acceptance 2: a ci-red: the state, stop reason and operation status of main, no ciWait [R5]
ok 41 - T0-SHIP-CI-WAIT-ON acceptance 3: ship ci-timeout, resume ci-timeout, resume merged: one ship, two resumeCi calls on PR 42, ciWait kept until CLOSE, review ledger and run.ci unchanged [R1] [R4]
ok 42 - Q6: a Tier-S spec block is merge-blocking and routes to REVIEW_FIX with one decision consumed
ok 43 - Q6: after REVIEW_FIX a repaired candidate ships once more; a second substantive block is STOP/review and no third ship happens
ok 44 - R11: a ship-path review block on the escalated success reopens the episode and repairs at the escalated effort
ok 45 - Q6: a missing verdict never passes; one retry is offered, then a second no-verdict is STOP/review
ok 46 - Q6: a standards-only block on a Tier-1 card is advisory and the merge proceeds
ok 47 - T1-REVIEW-FINDINGS: a ship-path review block records findings; without a command reviewer the disputes reach no reviewer, so the block stays pending until the candidate changes; the ship-path reviewer delivers no findings, so a re-raise answers no dispute and a pass resolves nothing
ok 48 - T1-REVIEW-FINDINGS-2: a ship-path pass resolves no finding the reviewer never received, and a re-read of the same verdict artifact records no second decision and no finding
ok 49 - T1-REVIEW-FINDINGS-2: the same advisory verdict artifact re-read on a CI retry is not a second decision and creates no duplicate finding
ok 50 - T1-REVIEW-FINDINGS-2: a ship-path decision records its findings against the record locked at completion, so a dispute saved during the ship survives and the ids stay unique
ok 51 - T1-REVIEW-FINDINGS-3 acceptance 10: a candidate or a stop recorded while the ship result is being applied is never overwritten by the shipped candidate's outcome; the outcome is history
ok 52 - T1-REVIEW-FINDINGS-2 R2 cycle 1 round 1: a ship result for a candidate replaced during the ship is recorded as history; the newer candidate keeps its receipt, state and identity
ok 53 - T1-REVIEW-FINDINGS-2 R3 decision 1: a ship-path decision persists its invocation, counters and findings in one locked update, so a failure right after it leaves a consistent ledger and a replay records nothing twice
ok 54 - T1-REVIEW-FINDINGS-3 R3 decision 1: a decision or a check failure recorded while the ship result is applied is kept: the ledger is not overwritten, the action follows it, and no receipt is recreated
ok 55 - T1-REVIEW-FINDINGS-3 R2 cycle 1 round 3: the run is re-read under the lock right before the ship is dispatched: a candidate or a reservation recorded after the gate cancels the dispatch
ok 56 - T1-REVIEW-FINDINGS-4 acceptance 15: a pre-dispatch re-read whose lock acquisition fails cancels the intent and the pool admission and keeps the original error
ok 57 - T1-REVIEW-FINDINGS-4 acceptance 16: the same ship result applied twice through applyShipResult reads the artifact twice and records one decision and one finding
ok 58 - T1-REVIEW-FINDINGS-4 R3 decision 1: the transient-CI branch decides the rerun from the ledger locked at completion, and a pre-dispatch cleanup always cancels the pool admission and keeps the original error
ok 59 - T1-REVIEW-FINDINGS-4 R2 cycle 1 round 1: the pre-dispatch drift cleanup attempts every step: a failing operation store never skips the pool cancellation nor hides the drift
ok 60 - T1-REVIEW-FINDINGS-4 R3 decision 2 (finding 16): the transient-CI denial is decided on the ledger locked at completion too; a rerun the snapshot counts as consumed but another window cancelled meanwhile leaves the allowance open
ok 61 - T1-REVIEW-CLASS-SWEEP acceptance 5: on the ship path a block with two tagged sites names the class, both finding ids and both sites in the review-fix narration and the next REVIEW_FIX build directive, and asks for every site inside allow_paths [R11]
ok 62 - T1-REVIEW-CLASS-SWEEP acceptance 6: on the command path an R3 block with tagged reasons leads card next to the REVIEW_FIX build directive with the class list, and the decision-2 prompt names the class on the finding's prior-findings line [R11] [R12]
ok 63 - T1-REVIEW-CLASS-SWEEP acceptance 7: untagged blocks leave both narrations without a class sentence (the ship-path narration as on main) and end with the same state, counters, remaining decisions and directive kinds as the tagged runs [R10] [R11]
ok 64 - T1-REVIEW-CLASS-SWEEP acceptance 5: the pending-block review-fix of the formal gate appends the same class list with its sites; an untagged block appends nothing [R11]
ok 65 - a ship whose effect is unknown waits on its operation for aidlc ops reconcile [R5] [R6]
ok 66 - each persistence step of the owed result can fail and the next step recovers with no further effect [R5]
ok 67 - after a reconcile the card ships again without a second effect [R6]
ok 68 - readers of the waiting card [R5] [R6]
# tests 80
# suites 2
# pass 80
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

### RED

The base `src/loop/card-runner.ts` and `src/core/types.ts` (f4368ee7) were written over the candidate files, then restored. Command: `node --test --test-name-pattern "T0-SHIP-APPENDS-OWED" tests/scenarios/journal-owed.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/ci-rerun.test.ts`, exit 1. Complete raw TAP:

```
TAP version 13
# Subtest: T0-SHIP-APPENDS-OWED acceptance 3: a lost CI_RERUN append of a granted rerun leaves it owed; the next card next waits on ci-rerun and appends it once [R3] [R4]
not ok 1 - T0-SHIP-APPENDS-OWED acceptance 3: a lost CI_RERUN append of a granted rerun leaves it owed; the next card next waits on ci-rerun and appends it once [R3] [R4]
  ---
  duration_ms: 508.4721
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-APPENDS-OWED\\tests\\scenarios\\ci-rerun.test.ts:277:3'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        [
          'OPERATION_RESULT',
          'failed',
          'by the command'
        ],
    -   [
    -     'CI_RERUN',
    -     null,
    -     true
    -   ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0: 'OPERATION_RESULT'
      1: 'failed'
      2: 'by the command'
    1:
      0: 'CI_RERUN'
      1: ~
      2: true
  actual:
    0:
      0: 'OPERATION_RESULT'
      1: 'failed'
      2: 'by the command'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-APPENDS-OWED/tests/scenarios/ci-rerun.test.ts:288:14)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-SHIP-APPENDS-OWED acceptance 3: a lost OPERATION_RESULT append of a granted rerun leaves it owed; the next card next waits on ci-rerun and appends it once [R3] [R4]
not ok 2 - T0-SHIP-APPENDS-OWED acceptance 3: a lost OPERATION_RESULT append of a granted rerun leaves it owed; the next card next waits on ci-rerun and appends it once [R3] [R4]
  ---
  duration_ms: 421.1505
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-APPENDS-OWED\\tests\\scenarios\\ci-rerun.test.ts:277:3'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        [
          'OPERATION_RESULT',
          'failed',
          true
        ],
    -   [
    -     'CI_RERUN',
    -     null,
    -     true
    -   ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0: 'OPERATION_RESULT'
      1: 'failed'
      2: true
    1:
      0: 'CI_RERUN'
      1: ~
      2: true
  actual:
    0:
      0: 'OPERATION_RESULT'
      1: 'failed'
      2: true
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-APPENDS-OWED/tests/scenarios/ci-rerun.test.ts:288:14)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: T0-SHIP-APPENDS-OWED acceptance 4: a granted rerun journals the failed result, then CI_RERUN with the key of its owed entry [R3] [R5] [R6]
not ok 3 - T0-SHIP-APPENDS-OWED acceptance 4: a granted rerun journals the failed result, then CI_RERUN with the key of its owed entry [R3] [R5] [R6]
  ---
  duration_ms: 390.0872
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-APPENDS-OWED\\tests\\scenarios\\ci-rerun.test.ts:295:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        candidateDigest: 'sha-t1-hello',
    -   eventKey: 'no owed CI_RERUN',
        persistedBeforeRequest: true,
        runId: '12345'
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    runId: '12345'
    candidateDigest: 'sha-t1-hello'
    persistedBeforeRequest: true
    eventKey: 'no owed CI_RERUN'
  actual:
    runId: '12345'
    candidateDigest: 'sha-t1-hello'
    persistedBeforeRequest: true
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-APPENDS-OWED/tests/scenarios/ci-rerun.test.ts:303:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-SHIP-APPENDS-OWED: a lost history result append leaves the result owed; the next card next appends it once
    # Subtest: acceptance 1 (a) dod-failed, a newer candidate saved during the ship: the command throws, the result is owed, not journaled, then appended once, completed [R1] [R4]
    not ok 1 - acceptance 1 (a) dod-failed, a newer candidate saved during the ship: the command throws, the result is owed, not journaled, then appended once, completed [R1] [R4]
      ---
      duration_ms: 431.7686
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-APPENDS-OWED\\tests\\scenarios\\journal-owed.test.ts:749:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + []
        - [
        -   {
        -     operationId: 'op-20260911000000-a7b9b7d0',
        -     outcome: 'dod-failed',
        -     status: 'failed',
        -     stoppedMeanwhile: false,
        -     superseded: true
        -   }
        - ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          operationId: 'op-20260911000000-a7b9b7d0'
          status: 'failed'
          outcome: 'dod-failed'
          superseded: true
          stoppedMeanwhile: false
      actual:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-APPENDS-OWED/tests/scenarios/journal-owed.test.ts:758:16)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: acceptance 1 (b) dod-failed, a stop saved during the ship: the command throws, the result is owed, not journaled, then appended once, completed [R1] [R4]
    not ok 2 - acceptance 1 (b) dod-failed, a stop saved during the ship: the command throws, the result is owed, not journaled, then appended once, completed [R1] [R4]
      ---
      duration_ms: 345.0204
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-APPENDS-OWED\\tests\\scenarios\\journal-owed.test.ts:749:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + []
        - [
        -   {
        -     operationId: 'op-20260911000000-a5b542ba',
        -     outcome: 'dod-failed',
        -     status: 'failed',
        -     stoppedMeanwhile: true,
        -     superseded: false
        -   }
        - ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          operationId: 'op-20260911000000-a5b542ba'
          status: 'failed'
          outcome: 'dod-failed'
          superseded: false
          stoppedMeanwhile: true
      actual:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-APPENDS-OWED/tests/scenarios/journal-owed.test.ts:758:16)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 1 (c) merged, a newer candidate saved during the ship: the command throws, the result is owed, not journaled, then appended once, completed [R1] [R4]
    not ok 3 - acceptance 1 (c) merged, a newer candidate saved during the ship: the command throws, the result is owed, not journaled, then appended once, completed [R1] [R4]
      ---
      duration_ms: 346.0346
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-APPENDS-OWED\\tests\\scenarios\\journal-owed.test.ts:749:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + []
        - [
        -   {
        -     operationId: 'op-20260911000000-ddf9765b',
        -     outcome: 'merged',
        -     status: 'UNKNOWN',
        -     stoppedMeanwhile: false,
        -     superseded: true
        -   }
        - ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          operationId: 'op-20260911000000-ddf9765b'
          status: 'UNKNOWN'
          outcome: 'merged'
          superseded: true
          stoppedMeanwhile: false
      actual:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-APPENDS-OWED/tests/scenarios/journal-owed.test.ts:758:16)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..3
not ok 4 - T0-SHIP-APPENDS-OWED: a lost history result append leaves the result owed; the next card next appends it once
  ---
  duration_ms: 1124.2733
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-APPENDS-OWED\\tests\\scenarios\\journal-owed.test.ts:743:1'
  failureType: 'subtestsFailed'
  error: '3 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-SHIP-APPENDS-OWED acceptance 2: a lost OPERATION_RESULT append of a merge-unconfirmed stop leaves the result owed; the next card next appends it once [R2] [R4]
not ok 5 - T0-SHIP-APPENDS-OWED acceptance 2: a lost OPERATION_RESULT append of a merge-unconfirmed stop leaves the result owed; the next card next appends it once [R2] [R4]
  ---
  duration_ms: 447.5547
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-APPENDS-OWED\\tests\\scenarios\\merge-unconfirmed.test.ts:430:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + []
    - [
    -   {
    -     operationId: 'op-20260911000000-3c1f9945',
    -     outcome: 'merge-unconfirmed',
    -     status: 'failed'
    -   }
    - ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      operationId: 'op-20260911000000-3c1f9945'
      status: 'failed'
      outcome: 'merge-unconfirmed'
  actual:
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-APPENDS-OWED/tests/scenarios/merge-unconfirmed.test.ts:443:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..5
# tests 7
# suites 1
# pass 0
# fail 7
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1998.3247
```
