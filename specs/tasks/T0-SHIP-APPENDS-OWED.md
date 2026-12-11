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
