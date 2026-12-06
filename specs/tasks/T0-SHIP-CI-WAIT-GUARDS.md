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

## PR summary

### What
A CI WAIT now stops, and keeps its `ciWait` checkpoint, when the run cannot resume it. The stop has reason `ci` for another owner generation or base, and reason `capability` for a ship path with no `resumeCi`. No code stores a CI wait yet, so no run reaches these stops in use.

### Why / Intent
Issue 614, owner decisions A and B of 2026-12-06: a takeover or a base change stops the wait and keeps the checkpoint. The authority binding is `ownerGeneration`; the live lease enforces session and host. Reason `ci` is used for the generation case, because the owner's own `card next` lifts an `ownership` stop and would stop again on each call.

### How / Behaviour
Read in this order: `src/core/card-machine.ts`, `src/loop/card-runner.ts`. `selectCardState` sets `ciWait`, the PR number, on the CI WAIT decision only. `CardRunner.assess` calls `ciWaitStop` for that decision, before any save. It checks the generation first, then the base with one leading `origin/` removed from each, then `resumeCi`. A stop replaces the decision, so the one write of the selection stores STOP and owes one `CARD_STATE` to STOP. A run in STOP, such as an ownership stop the owner revalidates, also gets that one `CARD_STATE`.

### System impact
A stored CI wait that the run cannot resume now gives a `stop` directive in place of a `wait`. `card takeover` assesses the same way, so it stores that stop too.
CLI/API/state compatibility: No command, option, exit code or record field changes. `CardDecision` gains an optional `ciWait`.
Performance and resource lifetime: No new process, file or wait.
Concurrency and locking: The stop is one save through the dispatch writer, under the existing card-run and card lease locks.

### Security
Permissions and trust boundaries: Not applicable: no new path reaches a command, a file or the network.
Untrusted input: The checkpoint is read from the card-run record, which its zod schema parses.
Secrets and personal data: Not applicable: the stop text holds a PR number, two generation numbers, two branch names and a ship path name.
Dependency changes: Not applicable: no package changes.

### Tests and review
`card-machine.test.ts` proves only the CI WAIT decision carries `ciWait`. `ci-wait-guards.test.ts` proves seven stop rows and three wait rows, with the stored checkpoint, the journal and the ship path calls. One row revalidates an ownership stop and expects one `CARD_STATE`, to STOP (R3 decision 1, F1). One row keeps the WAIT of a running operation (R3 decision 2, F2). `ci-wait-select.test.ts` now expects the `capability` stop for `DryRunShipPath`.
Failure cases: Another generation, no run generation, another base, a doubled `origin/`, `origin/` inside a name, no `resumeCi`, the order of the three checks, a run already in STOP, and a running operation with a checkpoint of another generation.
Evidence and verification limits: The card DoD ran on Windows 11 with Node 22.23.1; the receipt is in the card. CI runs the full suite and the build; they were not run locally.

### Risk
Low. No code creates `ciWait` yet, so the new stops cannot occur in use.
Failure and detection: A wrong stop shows as a `stop` directive with reason `ci` or `capability` whose detail names the CI wait PR.
Rollback and state recovery: Revert the commit. A run stopped by it keeps `ciWait`; no command lifts it yet.

### Ownership
Card T0-SHIP-CI-WAIT-GUARDS, goal g-20261206130818-14ad24, issue 614.

### Docs
`docs/ARCHITECTURE.md`: precedence item 11 states the two stop reasons, the kept checkpoint and the `origin/` rule. `changelog.d/T0-SHIP-CI-WAIT-GUARDS.md` holds the changelog line.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22.23.1. Effort: medium, as the directive gave (lane effort high). Card base: origin/main ebb0dc2f (after PRs 824, 828 and 829).

Sites named by the card, checked on ebb0dc2f: `CardDecision` moved from `card-machine.ts:48` to `:50`. The `storedState` line moved from `card-runner.ts:1313` to `:1315`, and the `act` WAIT case from `:1383` to `:1385`. The adapter's `origin/` normalisation moved from `github-ship.ts:409` to `:421` (T0-SHIP-READ-TIMEOUTS) and is still not exported; `card-runner.ts:3919` holds the same expression inline for the base sync. The ARCHITECTURE pins are unchanged: `journal-owed.test.ts:509-521`, `templates.test.ts:704` and `:771`, `github-ship.test.ts:1274`; none reads precedence item 11. No requirement changed meaning.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/core/card-machine.test.ts`, "acceptance 1: the CI WAIT decision carries ciWait 42" (RED on base, TAP below), and four rows "acceptance 1: the SHIP / BUILD / WAIT (running operation) / STOP (deadline) decision carries no ciWait": state and `'ciWait' in d` false; BUILD, WAIT and STOP have `ciWait: 42` in their evidence | pass |
| 2 | `tests/scenarios/ci-wait-guards.test.ts`, five named rows "acceptance 2: card next stops for ci when ...": one higher generation, no run generation, base `dev`, base `origin/origin/main`, both differing (generation named). Each: stop reason `ci`, detail names both values, stored `[state, ciWait, calls]` deep-equals `['STOP', seeded ciWait, []]`, journal slice `[['CARD_STATE', 'STOP']]`. RED on base (all five) | pass |
| 3 | `tests/scenarios/ci-wait-select.test.ts`, acceptance 4 row: `stop`, reason `capability`, detail `/\bdry-run\b/`, journal `[['CARD_STATE', 'BUILD', 'STOP']]`, stored STOP with the seeded `ciWait`; second call same directive, no event; the no-request, no-operation and no-queue `quiet()` checks kept. RED on base. The seed did not need to change: the built run's `ownerGeneration` and base already match | pass |
| 4 | `ci-wait-guards.test.ts`, three rows "acceptance 4: card next waits for ...": `origin/main` against `main`, `main` against `origin/main`, equal. Each: `on` matches `/\bPR 42\b/`, stored WAIT, no call | pass (also on base) |
| 5 | DoD runs below (attempts 1 to 3): every DoD file passes; `git diff ebb0dc2f -- tests/` changes no existing line except the acceptance 4 row of `ci-wait-select.test.ts` (title, directive, journal and state lines) | pass |
| 6 | `docs/ARCHITECTURE.md`, precedence item 11: (a) generation or base mismatch, reason `ci`; (b) no `resumeCi`, reason `capability`; (c) `ciWait` kept; (d) one leading `origin/` removed from each | reviewer |
| 7 | `changelog.d/T0-SHIP-CI-WAIT-GUARDS.md`; `tests/surface/changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |

Guard sweep rows beyond the named acceptance rows (each added because a mutant survived or had no row): stop rows "base dev/origin/main against dev/main" (G8) and "the base differs and the ship path has no resumeCi (the base wins)" (G10); wait row "a running operation and a checkpoint one owner generation higher" (G2).

Budget (added plus deleted outside the card file, `git diff --numstat ebb0dc2f`): `card-machine.ts` 4, `card-runner.ts` 21, `ARCHITECTURE.md` 2, changelog 1, `card-machine.test.ts` 14, `ci-wait-guards.test.ts` 87, `ci-wait-select.test.ts` 11: 140 of 140.

verify-card-run-writes: `CardRunner.next` is covered. The change adds one write path, the STOP save in the `act` WAIT case through the dispatch writer, under `storedState` so its `CARD_STATE` is owed in that write and appended after it. No drive of `tests/scenarios/fault-points.test.ts` reaches it, since no code stores a `ciWait` yet (card hygiene: T0-SHIP-CI-WAIT-FAULTS adds that stage). The file passes unchanged in the DoD run.

### Guard sweep

Each mutant is one pattern edit whose anchor occurs exactly once (checked before the edit). The three files `card-machine.test.ts`, `ci-wait-guards.test.ts` and `ci-wait-select.test.ts` ran against the mutant, and the source was restored from the bytes read before the edit. Script: `D:\tmp\aidlc-guards\sweep.mjs`, outside the worktree. All 13 mutants were caught on the candidate. No guard is recorded as equivalent.

Guards: the `storedState` clause for a CI WAIT (G1), the `decision.ciWait` test in the WAIT case (G2), the generation comparison and its absent case (G3, G4), the base comparison (G5), the `^origin\/` removal, its single match and its anchor (G6 to G8), the `resumeCi` check (G9), the check order (G10, G11), the kept `ciWait` (G12) and the decision's `ciWait` (G13). The `if (!wait) return undefined` line is `equivalent:` in effect: `ciWaitStop` is called only for a decision with `ciWait`, which `assess` sets only from a stored `run.ciWait`, so no input reaches it with no checkpoint; G2 calls it on every WAIT and is caught by the running-operation row, not by a crash.

```
G1 storedState without the CI WAIT clause: exit 1 KILLED by not ok 4 acc 2: stops for ci when the checkpoint owner generation is one higher than the run | not ok 5 acc 2: stops for ci when the run has no ownerGeneration | not ok 6 acc 2: stops for ci when the checkpoint base is dev against main | not ok 7 acc 2: stops for ci when the checkpoint base is origin/origin/main against main | not ok 8 acc 2: stops for ci when the owner generation and the base both differ (the generation wins) | not ok 9 acc 2: stops for ci when the checkpoint base is dev/origin/main against dev/main | not ok 10 acc 2
G2 ciWaitStop on every WAIT: exit 1 KILLED by not ok 14 acc 4: waits for a running operation and a checkpoint one owner generation higher [R3] [R6]
G3 generation compare never stops: exit 1 KILLED by not ok 4 acc 2: stops for ci when the checkpoint owner generation is one higher than the run | not ok 5 acc 2: stops for ci when the run has no ownerGeneration | not ok 8 acc 2: stops for ci when the owner generation and the base both differ (the generation wins)
G4 absent run generation passes: exit 1 KILLED by not ok 5 acc 2: stops for ci when the run has no ownerGeneration
G5 base compare never stops: exit 1 KILLED by not ok 6 acc 2: stops for ci when the checkpoint base is dev against main | not ok 7 acc 2: stops for ci when the checkpoint base is origin/origin/main against main | not ok 9 acc 2: stops for ci when the checkpoint base is dev/origin/main against dev/main | not ok 10 acc 2: stops for ci when the base differs and the ship path has no resumeCi (the base wins)
G6 no origin/ removal: exit 1 KILLED by not ok 11 acc 4: waits for checkpoint base origin/main against configured main [R3] [R6] | not ok 12 acc 4: waits for checkpoint base main against configured origin/main [R3] [R6]
G7 every leading origin/ removed: exit 1 KILLED by not ok 7 acc 2: stops for ci when the checkpoint base is origin/origin/main against main
G8 origin/ removed anywhere (anchor dropped): exit 1 KILLED by not ok 9 acc 2: stops for ci when the checkpoint base is dev/origin/main against dev/main
G9 no resumeCi check: exit 1 KILLED by not ok 15 acc 4: on a ciWait bound to the candidate stops for capability naming dry-run and ships nothing [R4] [R5] [R7] (T0-SHIP-CI-WAIT-GUARDS [R4] [R5])
G10 resumeCi check first: exit 1 KILLED by not ok 10 acc 2: stops for ci when the base differs and the ship path has no resumeCi (the base wins)
G11 base check before generation check: exit 1 KILLED by not ok 8 acc 2: stops for ci when the owner generation and the base both differ (the generation wins)
G12 stop drops ciWait: exit 1 KILLED by not ok 4 acc 2: stops for ci when the checkpoint owner generation is one higher than the run | not ok 5 acc 2: stops for ci when the run has no ownerGeneration | not ok 6 acc 2: stops for ci when the checkpoint base is dev against main | not ok 7 acc 2: stops for ci when the checkpoint base is origin/origin/main against main | not ok 8 acc 2: stops for ci when the owner generation and the base both differ (the generation wins) | not ok 9 acc 2: stops for ci when the checkpoint base is dev/origin/main against dev/main | not ok 10 acc 2: stops for ci when 
G13 decision ciWait absent: exit 1 KILLED by not ok 1 acc 1: the CI WAIT decision carries ciWait 42 [R1] | not ok 3 - the PR of the CI WAIT decision (T0-SHIP-CI-WAIT-GUARDS) | not ok 4 acc 2: stops for ci when the checkpoint owner generation is one higher than the run | not ok 5 acc 2: stops for ci when the run has no ownerGeneration | not ok 6 acc 2: stops for ci when the checkpoint base is dev against main | not ok 7 acc 2: stops for ci when the checkpoint base is origin/origin/main against main | not ok 8 acc 2: stops for ci when the owner generation and the base both differ (the generation
```

### RED

Commit 0369ffcc (tests only on base sources ebb0dc2f; the implementation was checked out from ebb0dc2f for the run). Command: `node --test tests/core/card-machine.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-select.test.ts`, exit 1, tests 49, pass 40, fail 9. Complete TAP:

```
TAP version 13
# Subtest: card state precedence (Q8 / Q18)
    # Subtest: Q18: an issued operation with unknown outcome is reconciled first; no new mutation is admitted
    ok 1 - Q18: an issued operation with unknown outcome is reconciled first; no new mutation is admitted
      ---
      duration_ms: 0.9526
      type: 'test'
      ...
    # Subtest: Q18: within the five-minute grace reconciliation may continue; after it the branch stops with UNKNOWN retained
    ok 2 - Q18: within the five-minute grace reconciliation may continue; after it the branch stops with UNKNOWN retained
      ---
      duration_ms: 0.6865
      type: 'test'
      ...
    # Subtest: a recorded terminal reason is returned as STOP before any other evidence
    ok 3 - a recorded terminal reason is returned as STOP before any other evidence
      ---
      duration_ms: 0.1348
      type: 'test'
      ...
    # Subtest: Q23: a stale ownership generation stops with STOP/ownership
    ok 4 - Q23: a stale ownership generation stops with STOP/ownership
      ---
      duration_ms: 0.1841
      type: 'test'
      ...
    # Subtest: a capability blocker stops the branch (not globally)
    ok 5 - a capability blocker stops the branch (not globally)
      ---
      duration_ms: 0.1239
      type: 'test'
      ...
    # Subtest: Q8: merge verified plus complete closure is DONE with no new work
    ok 6 - Q8: merge verified plus complete closure is DONE with no new work
      ---
      duration_ms: 0.1001
      type: 'test'
      ...
    # Subtest: a known running operation is WAIT (attach), not a duplicate dispatch
    ok 7 - a known running operation is WAIT (attach), not a duplicate dispatch
      ---
      duration_ms: 0.1667
      type: 'test'
      ...
    # Subtest: Q8: merged but closure incomplete selects CLOSE regardless of card status text
    ok 8 - Q8: merged but closure incomplete selects CLOSE regardless of card status text
      ---
      duration_ms: 0.1749
      type: 'test'
      ...
    # Subtest: Q8: the admission deadline stops new planned work (grace does not admit)
    ok 9 - Q8: the admission deadline stops new planned work (grace does not admit)
      ---
      duration_ms: 0.302
      type: 'test'
      ...
    # Subtest: Q6: exhausted review allowance is STOP/review; exhausted repair is STOP/card
    ok 10 - Q6: exhausted review allowance is STOP/review; exhausted repair is STOP/card
      ---
      duration_ms: 0.3658
      type: 'test'
      ...
    # Subtest: ordering: PREPARE before REVIEW-FIX before BUILD before SHIP
    ok 11 - ordering: PREPARE before REVIEW-FIX before BUILD before SHIP
      ---
      duration_ms: 0.2242
      type: 'test'
      ...
    1..11
ok 1 - card state precedence (Q8 / Q18)
  ---
  duration_ms: 4.4773
  type: 'suite'
  ...
# Subtest: the CI wait checkpoint (T0-SHIP-CI-WAIT)
    # Subtest: acceptance 2: a ready candidate with a CI wait selects WAIT, naming the CI wait and the PR [R2]
    ok 1 - acceptance 2: a ready candidate with a CI wait selects WAIT, naming the CI wait and the PR [R2]
      ---
      duration_ms: 0.2195
      type: 'test'
      ...
    # Subtest: acceptance 3: the unknown operation decision is the same with a CI wait [R3]
    ok 2 - acceptance 3: the unknown operation decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0971
      type: 'test'
      ...
    # Subtest: acceptance 3: the expired grace decision is the same with a CI wait [R3]
    ok 3 - acceptance 3: the expired grace decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0813
      type: 'test'
      ...
    # Subtest: acceptance 3: the terminal decision is the same with a CI wait [R3]
    ok 4 - acceptance 3: the terminal decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.1069
      type: 'test'
      ...
    # Subtest: acceptance 3: the stale ownership decision is the same with a CI wait [R3]
    ok 5 - acceptance 3: the stale ownership decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0721
      type: 'test'
      ...
    # Subtest: acceptance 3: the capability blocker decision is the same with a CI wait [R3]
    ok 6 - acceptance 3: the capability blocker decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0784
      type: 'test'
      ...
    # Subtest: acceptance 3: the DONE decision is the same with a CI wait [R3]
    ok 7 - acceptance 3: the DONE decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0534
      type: 'test'
      ...
    # Subtest: acceptance 3: the running operation decision is the same with a CI wait [R3]
    ok 8 - acceptance 3: the running operation decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0767
      type: 'test'
      ...
    # Subtest: acceptance 3: the CLOSE decision is the same with a CI wait [R3]
    ok 9 - acceptance 3: the CLOSE decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.1029
      type: 'test'
      ...
    # Subtest: acceptance 3: the deadline reached decision is the same with a CI wait [R3]
    ok 10 - acceptance 3: the deadline reached decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0754
      type: 'test'
      ...
    # Subtest: acceptance 3: the review exhausted decision is the same with a CI wait [R3]
    ok 11 - acceptance 3: the review exhausted decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0695
      type: 'test'
      ...
    # Subtest: acceptance 3: the repair exhausted decision is the same with a CI wait [R3]
    ok 12 - acceptance 3: the repair exhausted decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0706
      type: 'test'
      ...
    # Subtest: acceptance 3: the PREPARE decision is the same with a CI wait [R3]
    ok 13 - acceptance 3: the PREPARE decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0684
      type: 'test'
      ...
    # Subtest: acceptance 3: the REVIEW_FIX decision is the same with a CI wait [R3]
    ok 14 - acceptance 3: the REVIEW_FIX decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0535
      type: 'test'
      ...
    # Subtest: acceptance 3: the BUILD decision is the same with a CI wait [R3]
    ok 15 - acceptance 3: the BUILD decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0579
      type: 'test'
      ...
    # Subtest: acceptance 3: the final BUILD decision is the same with a CI wait [R3]
    ok 16 - acceptance 3: the final BUILD decision is the same with a CI wait [R3]
      ---
      duration_ms: 0.0673
      type: 'test'
      ...
    1..16
ok 2 - the CI wait checkpoint (T0-SHIP-CI-WAIT)
  ---
  duration_ms: 1.6799
  type: 'suite'
  ...
# Subtest: the PR of the CI WAIT decision (T0-SHIP-CI-WAIT-GUARDS)
    # Subtest: acceptance 1: the CI WAIT decision carries ciWait 42 [R1]
    not ok 1 - acceptance 1: the CI WAIT decision carries ciWait 42 [R1]
      ---
      duration_ms: 0.8543
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-GUARDS\\tests\\core\\card-machine.test.ts:136:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        
        undefined !== 42
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 42
      operator: 'strictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/core/card-machine.test.ts:136:82)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: acceptance 1: the SHIP decision carries no ciWait [R1]
    ok 2 - acceptance 1: the SHIP decision carries no ciWait [R1]
      ---
      duration_ms: 0.1264
      type: 'test'
      ...
    # Subtest: acceptance 1: the BUILD decision carries no ciWait [R1]
    ok 3 - acceptance 1: the BUILD decision carries no ciWait [R1]
      ---
      duration_ms: 0.0625
      type: 'test'
      ...
    # Subtest: acceptance 1: the WAIT (running operation) decision carries no ciWait [R1]
    ok 4 - acceptance 1: the WAIT (running operation) decision carries no ciWait [R1]
      ---
      duration_ms: 0.0693
      type: 'test'
      ...
    # Subtest: acceptance 1: the STOP (deadline) decision carries no ciWait [R1]
    ok 5 - acceptance 1: the STOP (deadline) decision carries no ciWait [R1]
      ---
      duration_ms: 0.0701
      type: 'test'
      ...
    1..5
not ok 3 - the PR of the CI WAIT decision (T0-SHIP-CI-WAIT-GUARDS)
  ---
  duration_ms: 1.3616
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-GUARDS\\tests\\core\\card-machine.test.ts:135:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: acceptance 2: card next stops for ci when the checkpoint owner generation is one higher than the run, keeping the checkpoint [R2] [R3] [R5]
not ok 4 - acceptance 2: card next stops for ci when the checkpoint owner generation is one higher than the run, keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 3651.4571
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-GUARDS\\tests\\scenarios\\ci-wait-guards.test.ts:58:3'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    
    undefined !== 'ci'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 'ci'
  operator: 'strictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:63:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:59:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 2: card next stops for ci when the run has no ownerGeneration, keeping the checkpoint [R2] [R3] [R5]
not ok 5 - acceptance 2: card next stops for ci when the run has no ownerGeneration, keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 3745.919
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-GUARDS\\tests\\scenarios\\ci-wait-guards.test.ts:58:3'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    
    undefined !== 'ci'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 'ci'
  operator: 'strictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:63:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:59:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: acceptance 2: card next stops for ci when the checkpoint base is dev against main, keeping the checkpoint [R2] [R3] [R5]
not ok 6 - acceptance 2: card next stops for ci when the checkpoint base is dev against main, keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 3698.1975
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-GUARDS\\tests\\scenarios\\ci-wait-guards.test.ts:58:3'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    
    undefined !== 'ci'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 'ci'
  operator: 'strictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:63:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:59:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 2: card next stops for ci when the checkpoint base is origin/origin/main against main, keeping the checkpoint [R2] [R3] [R5]
not ok 7 - acceptance 2: card next stops for ci when the checkpoint base is origin/origin/main against main, keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 3641.0846
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-GUARDS\\tests\\scenarios\\ci-wait-guards.test.ts:58:3'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    
    undefined !== 'ci'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 'ci'
  operator: 'strictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:63:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:59:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 2: card next stops for ci when the owner generation and the base both differ (the generation wins), keeping the checkpoint [R2] [R3] [R5]
not ok 8 - acceptance 2: card next stops for ci when the owner generation and the base both differ (the generation wins), keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 3675.6039
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-GUARDS\\tests\\scenarios\\ci-wait-guards.test.ts:58:3'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    
    undefined !== 'ci'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 'ci'
  operator: 'strictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:63:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:59:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 2: card next stops for ci when the checkpoint base is dev/origin/main against dev/main, keeping the checkpoint [R2] [R3] [R5]
not ok 9 - acceptance 2: card next stops for ci when the checkpoint base is dev/origin/main against dev/main, keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 3689.6938
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-GUARDS\\tests\\scenarios\\ci-wait-guards.test.ts:58:3'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    
    undefined !== 'ci'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 'ci'
  operator: 'strictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:63:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:59:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 2: card next stops for ci when the base differs and the ship path has no resumeCi (the base wins), keeping the checkpoint [R2] [R3] [R5]
not ok 10 - acceptance 2: card next stops for ci when the base differs and the ship path has no resumeCi (the base wins), keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 3351.646
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-GUARDS\\tests\\scenarios\\ci-wait-guards.test.ts:58:3'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    
    undefined !== 'ci'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 'ci'
  operator: 'strictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:63:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-guards.test.ts:59:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 4: card next waits for checkpoint base origin/main against configured main [R3] [R6]
ok 11 - acceptance 4: card next waits for checkpoint base origin/main against configured main [R3] [R6]
  ---
  duration_ms: 1977.1212
  type: 'test'
  ...
# Subtest: acceptance 4: card next waits for checkpoint base main against configured origin/main [R3] [R6]
ok 12 - acceptance 4: card next waits for checkpoint base main against configured origin/main [R3] [R6]
  ---
  duration_ms: 1899.1175
  type: 'test'
  ...
# Subtest: acceptance 4: card next waits for an equal checkpoint [R3] [R6]
ok 13 - acceptance 4: card next waits for an equal checkpoint [R3] [R6]
  ---
  duration_ms: 1970.2402
  type: 'test'
  ...
# Subtest: acceptance 4: card next waits for a running operation and a checkpoint one owner generation higher [R3] [R6]
ok 14 - acceptance 4: card next waits for a running operation and a checkpoint one owner generation higher [R3] [R6]
  ---
  duration_ms: 2133.8725
  type: 'test'
  ...
# Subtest: acceptance 4: card next on a ciWait bound to the candidate stops for capability naming dry-run and ships nothing [R4] [R5] [R7] (T0-SHIP-CI-WAIT-GUARDS [R4] [R5])
not ok 15 - acceptance 4: card next on a ciWait bound to the candidate stops for capability naming dry-run and ships nothing [R4] [R5] [R7] (T0-SHIP-CI-WAIT-GUARDS [R4] [R5])
  ---
  duration_ms: 3677.7227
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-GUARDS\\tests\\scenarios\\ci-wait-select.test.ts:41:1'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    
    'wait' !== 'stop'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 'stop'
  actual: 'wait'
  operator: 'strictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-select.test.ts:48:12
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-select.test.ts:32:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-GUARDS/tests/scenarios/ci-wait-select.test.ts:42:3)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 5: a ciWait bound to another candidateSha ships as on main [R4]
ok 16 - acceptance 5: a ciWait bound to another candidateSha ships as on main [R4]
  ---
  duration_ms: 6224.9605
  type: 'test'
  ...
# Subtest: acceptance 5: a ciWait bound to another candidateDigest ships as on main [R4]
ok 17 - acceptance 5: a ciWait bound to another candidateDigest ships as on main [R4]
  ---
  duration_ms: 6133.9006
  type: 'test'
  ...
# Subtest: acceptance 6: a card-result report of { ciWait } is refused as a raw patch before any write [R6]
ok 18 - acceptance 6: a card-result report of { ciWait } is refused as a raw patch before any write [R6]
  ---
  duration_ms: 3068.866
  type: 'test'
  ...
# Subtest: acceptance 6: a card-result report of { run: { ciWait } } is refused as a raw patch before any write [R6]
ok 19 - acceptance 6: a card-result report of { run: { ciWait } } is refused as a raw patch before any write [R6]
  ---
  duration_ms: 3198.3121
  type: 'test'
  ...
# Subtest: acceptance 6: a card-result report of { ciWait: { pr: 0 } } is refused as a raw patch before any write [R6]
ok 20 - acceptance 6: a card-result report of { ciWait: { pr: 0 } } is refused as a raw patch before any write [R6]
  ---
  duration_ms: 2932.5057
  type: 'test'
  ...
1..20
# tests 49
# suites 3
# pass 40
# fail 9
# cancelled 0
# skipped 0
# todo 0
# duration_ms 33875.4881
```

### DoD run

Commit 817c5f3b (this section added after it; the card file alone changed), Windows 11, Node 22.23.1, run in the background with no shell timeout. The typecheck passed, then:

```
# tests 472
# suites 31
# pass 472
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1125209.3613
DOD-EXIT 0 seconds 1143 end 2026-12-06T13:59:36Z
```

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
