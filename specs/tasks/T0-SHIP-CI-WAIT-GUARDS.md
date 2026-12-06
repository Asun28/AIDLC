---
id: T0-SHIP-CI-WAIT-GUARDS
title: "A CI WAIT stops, keeping its checkpoint, when the owner generation or the base changed or the ship path has no `resumeCi`"
status: todo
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
