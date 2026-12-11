---
id: T0-RELEASE-EXTEND-GUARDS
title: "A goal-owed test pins what `aidlc goal extend` leaves unchanged among release attempts, the authorizations and the operation ledger"
status: todo
branch: T0-RELEASE-EXTEND-GUARDS
worktree: D:\wt\AIDLC\T0-RELEASE-EXTEND-GUARDS
allow_paths:
  - tests/scenarios/goal-owed.test.ts
  - specs/tasks/T0-RELEASE-EXTEND-GUARDS.md
dod_command: npm run typecheck && node --test tests/scenarios/goal-owed.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The new test shall extend the `waiting` goal to `LATER` while it holds six release attempts: one in DONE, one in STOP for time, one of another generation, one of another goal, one with a deadline equal to `LATER`, and one with a later deadline.
  - R2. The new test shall assert that each of those six attempts equals its earlier record after the extension.
  - R3. The new test shall assert that the goal's `authorizations` and the bytes of each operation-ledger file are unchanged after the extension.
  - R4. The new test shall assert that the deadline NOTEs of the goal journal are the extension NOTE and the card NOTE, with no `releaseDeadline` NOTE.
  - R5. `tests/scenarios/goal-owed.test.ts` shall hold the helpers `release`, `deadlineNotes`, `shown`, `guarded` and `assertKept`, and the new test shall use them.
  - R6. The card shall change no existing line of `tests/scenarios/goal-owed.test.ts`, no file under `src/` and no file under `docs/`.
acceptance:
  - 1. `tests/scenarios/goal-owed.test.ts`, new test `T0-RELEASE-EXTEND-GUARDS acceptance 1`, built on the helpers of R5, passes on main and after. [R1] [R2] [R3] [R4] [R5] [dod arm 2]
  - 2. Every other test of `goal-owed.test.ts` passes with no line changed, and `git diff --stat origin/main` lists only the allowed paths. [R6] [dod arm 2]
  - 3. Verification gate, no requirement of its own: `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 80
tdd: false
sweep: "Main 43ccd4f1; rerun every grep at PREPARE. goal-owed.test.ts: `waiting` :113 (one card in BUILD, the goal in WAIT), `LATER` :22, `extend` :80, imports of `ReleaseAttempt` :12 and `makeStop` :11. `OperationLedger.recordIntent` writes one file under `paths.operations`. `GoalStore.saveRelease` (`src/state/goal-store.ts:133`) parses the attempt. On main, `extendDeadline` (`src/loop/controller.ts:1157`) reads no release attempt, so the test passes on main. Measured on a prototype: 40 added lines; 40 x 1.05 + 30 = 72, rounded up to 80."
forbid: [network, credentials, a change to src/, a change to docs/, a change to an existing test line]
non_goals:
  - "moving a release attempt and its NOTE: card T0-RELEASE-DEADLINE-EXTEND, which depends on this card and reuses its helpers"
hygiene: "Split from T0-RELEASE-DEADLINE-EXTEND under the owner ruling of 2026-12-11, orchestrator session, on finding F1 [P1]: the owner chose \"Revise card to fix F1 (Recommended)\", whose option read \"Re-draft with Codex so this card also records the release NOTEs durably, copying PR 911's pattern. One card ends the circular wait and closes #880. Higher budget; a new goal and new R3 reviews.\" The revised card measured 131 lines of src and tests on a prototype, a budget of 170, over the 150 limit of `[CARD-SIZE]`. This card takes the guard test and its helpers, 40 lines, and leaves the move and the complete recovery in one card. It cannot raise F1: it changes no code. tdd false: the test pins what main already does, so no RED exists. No behaviour changes, so no changelog fragment and no doc change. Codex rounds: _local/release-deadline-f1/. The owner approved the two-card split in the orchestrator session on 2026-12-11 (UTC): the answer "Two cards (Recommended)" to the question on the F1 redraft."
doc_sync: none
---

# T0-RELEASE-EXTEND-GUARDS

Card 1 of 2 for issue 540 part (c) and issue 880. Card 2: T0-RELEASE-DEADLINE-EXTEND.

## Deliverable
`tests/scenarios/goal-owed.test.ts` pins what an extension leaves as it is among release attempts. It also holds the release helpers that card 2 reuses.

## What the test pins
Release is the production path. An extension must leave these unchanged, before and after card 2:
- A DONE attempt and a STOP attempt.
- An attempt of another generation and an attempt of another goal.
- An attempt whose deadline equals the new deadline or is later.
- The goal's authorizations and the bytes of the operation ledger.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/goal-owed.test.ts
```
- Expected exit code: 0
- Assertion: the new test passes on main and after; every other test passes with no line changed.
