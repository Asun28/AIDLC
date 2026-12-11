---
id: T0-INTAKE-BUSY-CARD-HELD
title: "`aidlc goal new` refuses a card that another open goal lists, naming that goal, its state and its goal lease"
status: merged
branch: T0-INTAKE-BUSY-CARD-HELD
worktree: D:\wt\AIDLC\T0-INTAKE-BUSY-CARD-HELD
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/goal-card-busy.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-INTAKE-BUSY-CARD-HELD.md
  - specs/tasks/T0-INTAKE-BUSY-CARD-HELD.md
dod_command: npm run typecheck && node --test tests/scenarios/goal-card-busy.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/goal-card-reason.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/registry-per-call.test.ts tests/core/goal-machine.test.ts tests/scenarios/directive-base.test.ts tests/surface/enum-once.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a request not routed as `card-amendment` gives a card that a goal record with `terminal` false lists in `cards`, in any state, `createGoal` shall throw before it writes a goal, a lease or a journal record.
  - R2. WHEN such a card also has `status: merged` in the registry, `createGoal` shall throw the merged-card text of the base and no R3 text.
  - R3. The refusal shall give, per such goal G, `card <C> is held by goal <G> (<state>, <lease>): continue it there with aidlc next --goal <G>`.
  - R4. `<lease>` shall describe G's goal lease at the intake clock: `lease of session <S> until <expiresAt>` when `leaseLive`, `lease of session <S> expired at <expiresAt>` when unreleased and past, `lease of session <S> released`, or `no lease`.
  - R5. The refusal shall be one error that joins every R3 text with `; `, cards in the order of the goal's cards, then goals in `listGoals` order.
  - R6. WHEN a request is routed as `card-amendment`, `createGoal` shall create its goal as on the base, whatever goal holds its card.
  - R7. A new paragraph after the T0-GOAL-MERGED-CARD paragraph of `docs/OPERATIONS.md` shall state that (a) intake refuses a card an open goal lists, before any write, (b) naming that goal, its state and lease, and (c) exempting `card-amendment`.
  - R8. `changelog.d/T0-INTAKE-BUSY-CARD-HELD.md` shall hold one line that states the deliverable.
  - R9. A new paragraph after the intake paragraph of `docs/ARCHITECTURE.md`, Goal state machine, shall state that (a) `createGoal` refuses a card an open goal lists, before any write, and (b) exempts `card-amendment`.
acceptance:
  - 1. `tests/scenarios/goal-card-busy.test.ts`, new, test `T0-INTAKE-BUSY-CARD-HELD acceptance 1`. Goal A by `goalForCards(fx, ['T0-A'])` as `actorA`. As `actorB`, `createGoal` with `cards: ['T0-A']` and the text `Fix the thing`, and with the text `implement T0-A` alone, each throws exactly the R3 text with `(RUN, lease of session win-A until <A's expiresAt>)`. `listGoals()` stays `[A]`, and the journal and lease directories keep their file names and bytes. [R1] [R3] [R4] [dod arm 2]
  - 2. Same file, test `acceptance 2`, each refused with its whole R3 text and nothing written: the clock at `expiresAt` (`until`); the request as `actorA`; the clock 1 ms past `expiresAt` (`expired at`); A's lease released by `fx.leases.release` (`released`); its lease file removed (`no lease`); A rewritten with `state: 'STOP'` and `terminal: false` (`(STOP, `). With `T0-A` also `status: merged` in the registry, the base merged-card text exactly. [R1] [R2] [R4] [dod arm 2]
  - 3. Same file, test `acceptance 3`. `cards: ['T0-B', 'T0-A']`; `T0-B` held by goal B; `T0-A` held by goal A1 and, one minute later, by goal A2, which gets it by `cards-projected` after an intake with no card. The error message equals B's R3 text, A2's and A1's, joined by `; `. [R5] [dod arm 2]
  - 4. Same file, test `acceptance 4`, each created as on the base: A terminal (`report` `cancel`) holding `T0-A`; A open on `T0-B` only; the text `build the hello feature` with no `cards` while A holds `T0-A`; the text `reword the card text of T0-A` while A holds `T0-A` (routing `card-amendment`, `cards` `['T0-A']`). [R1] [R6] [dod arm 2]
  - 5. RED receipt: the complete raw TAP of the tests of items 1 to 3 on the base; each fails because `createGoal` returns a goal. [R1] [R3] [R4] [R5]
  - 6. The base tests of the DoD files pass with no line changed; card T0-INTAKE-BUSY-CARD-SETUPS gave their setups a card that no open goal lists. [R1] [R6] [dod arm 2]
  - 7. Guard sweep in the attempt evidence. Each row is one edit, run alone against `goal-card-busy.test.ts`, then restored by copy. G1: the predicate on `state` in place of `terminal`; fails item 2 (`STOP`). G2: terminal goals not skipped; fails item 4. G3: an expired or released lease admits the request; fails item 2. G4: the check after the lease claim; fails item 1. G5: the check before the merged-card refusal; fails item 2. G6: `card-amendment` not exempted; fails item 4. [R1] [R2] [R4] [R6] [dod arm 2]
  - 8. Reviewer-verified against the diff: the OPERATIONS paragraph states R7 (a) to (c), the ARCHITECTURE paragraph states R9 (a) and (b), and no other paragraph of either file changes. `tests/surface/prose.test.ts` passes in the typecheck, and `goal-card-count.test.ts` acceptance 3 still finds its ARCHITECTURE sentences. [R7] [R9] [dod arm 1] [dod arm 2]
  - 9. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R8] [dod arm 2]
depends_on: [T0-INTAKE-BUSY-CARD-SETUPS]
budget: 125
tdd: true
sweep: "Main 5882b793. `createGoalInScope` `src/loop/controller.ts:174`: `explicitCards` `:187`, the merged-card refusal `:189-190`, the goal lease claim `:244`. `GoalStore.listGoals` `src/state/goal-store.ts:84` sorts newest `createdAt` first. `leaseLive` `src/core/types.ts:1253`; the goal lease is read as `controller.ts:295` does. A trial of both guards over the full suite on 2026-12-07 refused the setups of ten tests and no other; card T0-INTAKE-BUSY-CARD-SETUPS changes them. `docs/OPERATIONS.md:135` is the T0-GOAL-MERGED-CARD paragraph; no test pins it."
forbid: [network, a GitHub call, a flag or environment variable that skips the refusal, deleting or weakening an existing test]
non_goals:
  - "a card with a verified merge in a card run: card T0-INTAKE-BUSY-CARD-MERGED"
  - "a card added by `cards-projected`, `aidlc goal amend`, `goal repair` or `goal resume`: intake only"
  - "taking over, continuing or cancelling the holding goal"
  - "the registry merged-card guard and its text (card T0-GOAL-MERGED-CARD)"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-TEMP-CHECKOUT-EVALS to T0-CONFIG-DEFAULTS-ONE. Items 1 to 3 compare whole messages. Item 7 sweeps each clause of the guard (T0-JOURNAL-PAYLOAD-AUDIT). Bind actor literals to consts (T0-LEASE-RULES-CORE). Fixed clock `T0`, no real sleep. Wait for the DoD exit; edit no test while a run reads it; cite the loop-run DoD time and check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. No new module or export; no whole-tree scan. The guard reads every goal record once per intake (`listGoals`) and one goal lease per holding goal. No verify-card-run-writes file changes. Each doc paragraph is a new line, so it does not touch `docs/ARCHITECTURE.md:52`, which T0-INTAKE-ROUTE-FACTS changes. Overlap: `controller.ts` with T0-INTAKE-ROUTE-FACTS (todo, the lines above the guard: merge-sync before R3) and T0-CLI-PROTOCOLS-TAKEOVER (todo, another method). Issue 663: this card and T0-INTAKE-BUSY-CARD-MERGED replace the parked draft T0-GOAL-CARD-BUSY (`_local/drafts/`), held for its 230-line budget."
---

# T0-INTAKE-BUSY-CARD-HELD

From issue 663, case 1. Card 2 of 3: after T0-INTAKE-BUSY-CARD-SETUPS, before T0-INTAKE-BUSY-CARD-MERGED.

## Deliverable
`aidlc goal new` refuses a card that another open goal lists, before any write, and names that goal, its state and its goal lease.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/goal-card-busy.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/goal-card-reason.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/registry-per-call.test.ts tests/core/goal-machine.test.ts tests/scenarios/directive-base.test.ts tests/surface/enum-once.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the tests of items 1 to 3 fail on the base and pass after; item 4 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/loop/controller.ts` (guard, lease phrase) | 26 |
| `tests/scenarios/goal-card-busy.test.ts` | 85 |
| `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` | 4 |
| Changelog fragment | 1 |
| Margin | 9 |
