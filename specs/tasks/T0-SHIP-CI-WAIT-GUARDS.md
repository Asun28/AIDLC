---
id: T0-SHIP-CI-WAIT-GUARDS
title: "A CI WAIT stops, keeping its checkpoint, when the owner generation or the base changed or the ship path has no `resumeCi`"
status: merged
branch: T0-SHIP-CI-WAIT-GUARDS
worktree: D:\wt\AIDLC\T0-SHIP-CI-WAIT-GUARDS
allow_paths:
  - src/core/card-machine.ts
  - src/loop/card-runner.ts
  - tests/core/card-machine.test.ts
  - tests/scenarios/ci-wait-guards.test.ts
  - tests/scenarios/ci-wait-select.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-CI-WAIT-GUARDS.md
  - specs/tasks/T0-SHIP-CI-WAIT-GUARDS.md
dod_command: npm run typecheck && node --test tests/core/card-machine.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/infra/github-ship.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `selectCardState` (`src/core/card-machine.ts`) shall set `ciWait`, the PR number, on the CI WAIT decision of card T0-SHIP-CI-WAIT and on no other decision.
  - R2. When `card next` selects the CI WAIT and the stored `ciWait.ownerGeneration` differs from the run's `ownerGeneration`, an absent one included, the card runner shall store STOP with reason `ci` naming both values.
  - R3. When `card next` selects the CI WAIT, R2 does not apply, and `ciWait.base` and the configured `base` differ after one leading `origin/` is removed from each, the card runner shall store STOP with reason `ci` naming both.
  - R4. When `card next` selects the CI WAIT, neither R2 nor R3 applies, and the ship path has no `resumeCi`, the card runner shall store STOP with reason `capability` naming the ship path.
  - R5. Each stop of R2 to R4 shall keep `ciWait`, call no ship path method, and journal one `CARD_STATE` whose `to` is STOP.
  - R6. When `card next` selects the CI WAIT and no stop of R2 to R4 applies, the card runner shall store WAIT and return the `wait` directive of card T0-SHIP-CI-WAIT.
  - R7. `docs/ARCHITECTURE.md` shall state (a) a generation or base mismatch stops a CI WAIT with reason `ci`; (b) an absent `resumeCi` stops it with reason `capability`; (c) both keep `ciWait`; (d) the base comparison removes one leading `origin/` from each.
  - R8. `changelog.d/T0-SHIP-CI-WAIT-GUARDS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/card-machine.test.ts`: the CI WAIT decision of `ev({ candidateReady: true, ciWait: 42 })` has `ciWait` 42; the SHIP, BUILD, WAIT (running operation) and STOP (deadline) decisions have none. RED before this card. [R1] [dod arm 2]
  - 2. `tests/scenarios/ci-wait-guards.test.ts`: a card built to a ready candidate, a `ciWait` for PR 42 bound to it, and a ship path that records `ship` and `resumeCi` calls. One subtest per row: `ownerGeneration` one higher; the run without `ownerGeneration`; base `dev`; base `origin/origin/main` against `main`; generation and base both differing (R2 wins). Each: STOP `ci` naming both values, the stored `ciWait` deep-equal to the seeded one, no call, exactly one new journal event, a `CARD_STATE` to STOP. RED before this card. [R2] [R3] [R5] [dod arm 2]
  - 3. `tests/scenarios/ci-wait-select.test.ts`: the row of T0-SHIP-CI-WAIT acceptance 4 over `DryRunShipPath` now expects, on both calls, STOP `capability` naming `dry-run`, with the stored `ciWait` kept and one `CARD_STATE` to STOP in all; its no-request, no-operation and no-queue assertions stay. Only that row's expected directive, state and journal change. RED before this card. [R4] [R5] [dod arm 2]
  - 4. `tests/scenarios/ci-wait-guards.test.ts`, one subtest per row: checkpoint base `origin/main` against configured `main`; `main` against `origin/main`; an equal checkpoint. Each returns the `wait` directive naming PR 42, stores WAIT and records no call. T0-SHIP-CI-WAIT-RESUME replaces these expectations. [R3] [R6] [dod arm 2]
  - 5. Every other test of the DoD files that exists before this card passes with no line changed; a seed of `ci-wait-select.test.ts` may change only to match the run's generation and base. [R6] [dod arm 2]
  - 6. Doc text (reviewer-verified against the diff). `docs/ARCHITECTURE.md` makes statements (a) to (d) of R7. [R7]
  - 7. The fragment of R8 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R8] [dod arm 2]
depends_on: [T0-SHIP-CI-WAIT]
budget: 140
tdd: true
diagnosis:
  root_cause: "`card next` has no check that a stored CI wait still belongs to the live owner generation and the configured base, or that the ship path can resume it (owner decision A of 2026-12-06 on issue 614)."
  same_class: "None: the CI WAIT is the one selection that reads a stored checkpoint."
sweep: "git grep at main f43aac8f. `CardDecision`: card-machine.ts:48; the CI WAIT rung comes from T0-SHIP-CI-WAIT. Dispatch: card-runner.ts:1313 sets `storedState` only for SHIP and PREPARE, so a CI WAIT that stores STOP needs it too, or its owed `CARD_STATE` would name WAIT; `act` WAIT case at :1383. The adapter's normalisation (github-ship.ts:409) removes one leading `origin/` and is not exported. ARCHITECTURE pins: journal-owed.test.ts:511-521, loop-evidence-docs.test.ts, templates.test.ts:704 and :771, github-ship.test.ts:1278."
non_goals:
  - "the call of `resumeCi` for a CI WAIT that passes these stops: card T0-SHIP-CI-WAIT-RESUME"
  - "a recovery step for a stop of R2 or R3, and moving the wait to a new owner on a takeover: the checkpoint is kept for it; no card yet"
  - "a CI WAIT after the card deadline: the deadline rung before it already stops it for time"
  - "the PR view after the merge, the check-run read and the merge-state read, which accept a timed-out receipt: a follow-up issue"
hygiene: "Owner decisions A and B of 2026-12-06 on issue 614: a takeover or base change stops the CI WAIT and keeps the checkpoint; the authority binding is `ownerGeneration`, with session and host enforced by the live lease. Reason `ci` for R2 and R3 is this card's choice: an `ownership` stop is lifted by the owner's own `card next`, which would stop again on each call. verify-card-run-writes: card-runner.ts is in its coverage record. The stop write is on a path no run reaches until T0-SHIP-CI-WAIT-ON creates a `ciWait`; T0-SHIP-CI-WAIT-FAULTS adds its fault stage (G) before that, so fault-points.test.ts runs unchanged here. Ten newest lessons of docs/LESSONS.md checked on 2026-12-06: complete RED TAP (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL); TEMP and TMP outside the profile in a lane scratch directory (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE); one subtest per row (T0-GRACE-STORED-GE); the rest do not apply. Estimate (added plus deleted): card-machine.ts 6, card-runner.ts 22, card-machine.test.ts 10, ci-wait-guards.test.ts 80 (fixture 22, stop rows 38, wait rows 20), ci-wait-select.test.ts 8, ARCHITECTURE.md 5, changelog 1; 132."
doc_sync: docs/ARCHITECTURE.md
---

# T0-SHIP-CI-WAIT-GUARDS

From issue 614. Order: T0-SHIP-CI-WAIT and T0-SHIP-CI-MERGE-BY, this card, then T0-SHIP-CI-WAIT-RESUME, -RESULTS, -FAULTS, -ON, -DOCS.

## Deliverable
A CI WAIT stops, keeping its checkpoint, when the owner generation or the base changed or the ship path cannot resume. A CI WAIT that passes still only waits, and no code stores a CI wait yet.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/card-machine.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/infra/github-ship.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new decision, stop and wait rows pass; the changed `ci-wait-select` row passes; every other DoD test passes unchanged.

## Attempt 2: repair of R3 decision 1, F1

R3 decision 1 blocked on F1 (class `ci-guard-after-revalidation`): an owner who revalidates an ownership stop got two `CARD_STATE` events, STOP to WAIT from the revalidation save in `assess` and WAIT to STOP from the guard in `act`. The finding holds: R5 asks for one `CARD_STATE` to STOP.

Repair, commit 3d38610b: the guard moved from the `act` WAIT case into `CardRunner.assess`, right after `selectCardState`. A stop replaces the decision before any save, so every write of the selection stores STOP: the revalidation save, the normal STOP save of `act`, and the save of `card takeover`. The `storedState` clause and the WAIT-case code of attempt 1 are removed. The owed `CARD_STATE` is also made when the run is already in STOP and the guard stops it (`next.state !== run.state || ciStop`), so the revalidation case journals one `CARD_STATE`, STOP to STOP. Sites of the class inside allow_paths: the guard has one call site, `assess`, which every path of the selection shares (`next` dispatch, both dry assessments, `takeover`). `card takeover` now stores the CI stop at the takeover itself; `docs/ARCHITECTURE.md` item 11 says so.

Input forms and paths the repair hunks handle, each with its test:
- a CI WAIT on a run in BUILD that stops: the seven stop rows of acceptance 2 and the acceptance 4 row of `ci-wait-select.test.ts` (one `CARD_STATE` BUILD to STOP, second call no event);
- a CI WAIT on a run in STOP whose ownership stop the owner revalidates: "R3 decision 1 F1: the owner revalidating an ownership stop stores the ci stop with one CARD_STATE, to STOP" (`[['STOP', 'STOP']]`);
- a CI WAIT that may go on: the three wait rows of acceptance 4;
- a `ciWait` not bound to the candidate, which selects SHIP: acceptance 5 of `ci-wait-select.test.ts`;
- a dry assessment (contract gate, PREPARE claim): no save and no event, as `dry` already does; a STOP is neither gated nor PREPARE, so neither dry caller changes its path.

RED of the F1 row on the blocked candidate 9207c590 (its `card-runner.ts` checked out over the repaired tests; `node --test --test-name-pattern "R3 decision 1 F1" tests/scenarios/ci-wait-guards.test.ts`, exit 1, tests 1, fail 1):

```
TAP version 13
# Subtest: R3 decision 1 F1: the owner revalidating an ownership stop stores the ci stop with one CARD_STATE, to STOP [R3] [R5]
not ok 1 - R3 decision 1 F1: the owner revalidating an ownership stop stores the ci stop with one CARD_STATE, to STOP [R3] [R5]
  ---
  duration_ms: 3038.5165
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-GUARDS\\tests\\scenarios\\ci-wait-guards.test.ts:89:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        [
          'STOP',
    +     'WAIT'
    +   ],
    +   [
    +     'WAIT',
          'STOP'
        ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0: 'STOP'
      1: 'STOP'
  actual:
    0:
      0: 'STOP'
      1: 'WAIT'
    1:
      0: 'WAIT'
      1: 'STOP'
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:94:10
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:39:5)
```

The attempt 1 row "a running operation and a checkpoint one owner generation higher" is removed: with the guard in `assess`, its mutant (G2, the guard on every selection) is caught by acceptance 4 and 5 of `ci-wait-select.test.ts`.

Budget (`git diff --numstat ebb0dc2f`, card file excluded): `card-machine.ts` 4, `card-runner.ts` 19, `ARCHITECTURE.md` 2, changelog 1, `card-machine.test.ts` 14, `ci-wait-guards.test.ts` 95, `ci-wait-select.test.ts` 11: 146 of 140. The 6 lines over are the F1 regression row and its seed option.

verify-card-run-writes: `CardRunner.next` is covered. The repair adds no write and no append: the stop rides the existing selection save (the `act` STOP save, or the revalidation save in `assess`), with the `CARD_STATE` owed in that write. No drive of `tests/scenarios/fault-points.test.ts` reaches it, since no code stores a `ciWait` yet. The file passes unchanged in the DoD run.

### Guard sweep, attempt 2

Same method, run on a scratch copy of the candidate 3d38610b (`D:\tmp\aidlc-guards\copy`), so the DoD could run in the worktree at the same time. All 13 mutants were caught. G1 is now the owed `CARD_STATE` for a stop of a STOP run, G2 the guard on every selection, and G12 a stop that drops `ciWait` from the selection's record. The `if (!wait) return undefined` line stays `equivalent:` in effect, as in attempt 1.

```
G1 no CARD_STATE for a ci stop of a STOP run: exit 1 KILLED by not ok 14 - R3 decision 1 F1: the owner revalidating an ownership stop stores the ci stop with one CARD_STATE, to STOP [R3] [R5]
G2 ciWaitStop on every selection: exit 1 KILLED by not ok 15 acc 4: on a ciWait bound to the candidate stops for capability naming dry-run and ships nothing [R4] [R5] [R7] (T0-SHIP-CI-WAIT-GUARDS [R4] [R5]) | not ok 16 acc 5: a ciWait bound to another candidateSha ships as on main [R4] | not ok 17 acc 5: a ciWait bound to another candidateDigest ships as on main [R4]
G3 generation compare never stops: exit 1 KILLED by not ok 4 acc 2: stops for ci when the checkpoint owner generation is one higher than the run | not ok 5 acc 2: stops for ci when the run has no ownerGeneration | not ok 8 acc 2: stops for ci when the owner generation and the base both differ (the generation wins)
G4 absent run generation passes: exit 1 KILLED by not ok 5 acc 2: stops for ci when the run has no ownerGeneration
G5 base compare never stops: exit 1 KILLED by not ok 6 acc 2: stops for ci when the checkpoint base is dev against main | not ok 7 acc 2: stops for ci when the checkpoint base is origin/origin/main against main | not ok 9 acc 2: stops for ci when the checkpoint base is dev/origin/main against dev/main | not ok 10 acc 2: stops for ci when the base differs and the ship path has no resumeCi (the base wins) | not ok 14 - R3 decision 1 F1: the owner revalidating an ownership stop stores the ci stop with one CARD_STATE, to STOP [R3] [R5]
G6 no origin/ removal: exit 1 KILLED by not ok 11 acc 4: waits on PR 42 for checkpoint base origin/main against configured main [R3] [R6] | not ok 12 acc 4: waits on PR 42 for checkpoint base main against configured origin/main [R3] [R6]
G7 every leading origin/ removed: exit 1 KILLED by not ok 7 acc 2: stops for ci when the checkpoint base is origin/origin/main against main
G8 origin/ removed anywhere (anchor dropped): exit 1 KILLED by not ok 9 acc 2: stops for ci when the checkpoint base is dev/origin/main against dev/main
G9 no resumeCi check: exit 1 KILLED by not ok 15 acc 4: on a ciWait bound to the candidate stops for capability naming dry-run and ships nothing [R4] [R5] [R7] (T0-SHIP-CI-WAIT-GUARDS [R4] [R5])
G10 resumeCi check first: exit 1 KILLED by not ok 10 acc 2: stops for ci when the base differs and the ship path has no resumeCi (the base wins)
G11 base check before generation check: exit 1 KILLED by not ok 8 acc 2: stops for ci when the owner generation and the base both differ (the generation wins)
G12 stop drops ciWait: exit 1 KILLED by not ok 4 acc 2: stops for ci when the checkpoint owner generation is one higher than the run | not ok 5 acc 2: stops for ci when the run has no ownerGeneration | not ok 6 acc 2: stops for ci when the checkpoint base is dev against main | not ok 7 acc 2: stops for ci when the checkpoint base is origin/origin/main against main | not ok 8 acc 2: stops for ci when the owner generation and the base both differ (the generation wins) | not ok 9 acc 2: stops for ci when the checkpoint base is dev/origin/main against dev/main | not ok 10 acc 2: stops for ci when 
G13 decision ciWait absent: exit 1 KILLED by not ok 1 acc 1: the CI WAIT decision carries ciWait 42 [R1] | not ok 3 - the PR of the CI WAIT decision (T0-SHIP-CI-WAIT-GUARDS) | not ok 4 acc 2: stops for ci when the checkpoint owner generation is one higher than the run | not ok 5 acc 2: stops for ci when the run has no ownerGeneration | not ok 6 acc 2: stops for ci when the checkpoint base is dev against main | not ok 7 acc 2: stops for ci when the checkpoint base is origin/origin/main against main | not ok 8 acc 2: stops for ci when the owner generation and the base both differ (the generation
```

### DoD run, attempt 2

Commit 3d38610b (the card file alone changed after it), Windows 11, Node 22.23.1, run in the background with no shell timeout. The typecheck passed, then:

```
# tests 472
# suites 31
# pass 472
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1264662.0152
DOD-EXIT 0 seconds 1299 end 2026-12-06T14:36:33Z
```

## Attempt 3: repair of R3 decision 2, F2

R3 decision 2 blocked on F2 (class `running-wait-coverage-deleted`): attempt 2 removed the row that keeps the WAIT of a running operation when a checkpoint of another owner generation is stored. Repair, commit dfbcca51: the row is back as "R3 decision 2: the WAIT of a running operation, with a checkpoint one owner generation higher, stays WAIT". It asserts the `on` `/^attached to running operation op-/`, the stored WAIT, the kept `ciWait` and no ship path call. The `running` seed option records a merge intent and marks it running at the fixed time T0. No source line changed.

The row passes on the candidate, as the code was right. It fails on the guard-sweep mutant G2 (the CI guard on every selection), run on the scratch copy of dfbcca51:

```
G2 ciWaitStop on every selection: exit 1 KILLED by not ok 15 - R3 decision 2: the WAIT of a running operation, with a checkpoint one owner generation higher, stays WAIT [R6] | not ok 16 - acceptance 4: card next on a ciWait bound to the candidate stops for capability naming dry-run and ships nothing [R4] [R5] [R7] (T0-SHIP-CI-WAIT-GUARDS [R4] [R5]) | not ok 17 - acceptance 5: a ciWait bound to another candidateSha ships as on main [R4] | not ok 18 - acceptance 5: a ciWait bound to another candidateDigest ships as on main [R4]
```

Budget (`git diff --numstat ebb0dc2f`, card file excluded): `card-machine.ts` 4, `card-runner.ts` 19, `ARCHITECTURE.md` 2, changelog 1, `card-machine.test.ts` 14, `ci-wait-guards.test.ts` 103, `ci-wait-select.test.ts` 11: 154 of 140. The 14 lines over are the two rows the R3 decisions asked for (F1 and F2) and their seed options.

### DoD run, attempt 3

Commit dfbcca51 (the card file alone changed after it), Windows 11, Node 22.23.1, run in the background with no shell timeout. The typecheck passed, then:

```
# tests 473
# suites 31
# pass 473
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1390339.0755
DOD-EXIT 0 seconds 1421 end 2026-12-06T15:11:42Z
```
