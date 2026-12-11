---
id: T0-JOURNAL-PAYLOAD-CARD
title: "`src/loop/card-runner.ts` reads journal payload keys through `src/core/types.ts`"
status: merged
branch: T0-JOURNAL-PAYLOAD-CARD
worktree: D:\wt\AIDLC\T0-JOURNAL-PAYLOAD-CARD
allow_paths:
  - src/loop/card-runner.ts
  - tests/surface/task-ps1-argv.test.ts
  - changelog.d/T0-JOURNAL-PAYLOAD-CARD.md
  - specs/tasks/T0-JOURNAL-PAYLOAD-CARD.md
dod_command: npm run typecheck && node --test tests/surface/task-ps1-argv.test.ts tests/core/journal-payload.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/side-write-faults.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same state, clock and session, `CardRunner` shall write the records, journal lines and lease files, and return the results, that it gives on the base.
  - R2. Of the `.ts` files under `src/`, only `src/core/types.ts` shall hold a string literal whose value is `eventKey`, `operationId` or `leaseGeneration`.
  - R3. `changelog.d/T0-JOURNAL-PAYLOAD-CARD.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/task-ps1-argv.test.ts`, new test `T0-JOURNAL-PAYLOAD-CARD acceptance 1`, with `sourceFiles`, `parse` and `holdsLiteral`. The files under `src/` that hold one of the three literals are `['src/core/types.ts']`. [R2] [dod arm 2]
  - 2. The base tests of the DoD files pass with no line changed, `fault-points.test.ts` and the takeover rows of `two-windows.test.ts:296-307` among them. [R1] [dod arm 2]
  - 3. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R3] [dod arm 2]
  - 4. RED receipt: the complete raw TAP of item 1 on the base, main with T0-JOURNAL-PAYLOAD-GOAL merged; it fails. [R2]
  - 5. Reviewer-verified against the diff. `journalHolds` leaves; `owedWith` and `owedDue` call `journalHoldsOwed`. `owe` returns `cardOwedEvent(randomUUID(), type, goal.generation, data)`. `owedDue` and the ship intent check call `operationIdOf`. The takeover calls `leaseEventFor`, and `takeoverIntentFor` with `card-takeover-intent`, the key, `existing.generation`, `existing.acquiredAt` and `me`. Writers do not change. [R1]
depends_on: [T0-JOURNAL-PAYLOAD-GOAL]
budget: 45
tdd: true
sweep: "Main fc44690b, `src/loop/card-runner.ts`, from the quoted-key grep of T0-JOURNAL-PAYLOAD-AUDIT: `journalHolds` `:208-215` (callers `:1045`, `:1050`), `owe` `:1035-1039`, `owedDue` `:1050`, takeover `events` `:1446`, intent lookup `:1461-1464`, ship intent check `:1922`. `randomUUID` stays imported (`:2682`, `:3299`)."
forbid: [network, credentials]
non_goals:
  - "a writer change; readers of other keys, such as `previousOwner` (`:1465`)"
  - "the journal hash check of issue 549: T0-JOURNAL-PAYLOAD-AUDIT acceptance 6"
hygiene: "Checked 2026-12-07 against the fifteen newest lessons, T0-REVIEW-EVIDENCE-IDS to T0-LOCK-ORDER-HARNESS. card-runner.ts is in the verify-card-run-writes coverage record: fault-points.test.ts is in the DoD, which exceeds the 540 s loop-run limit; run it in the background first (T0-SHIP-READ-TIMEOUTS). The DoD holds every text reader of card-runner.ts (T0-GATE-LINE-CORE). Complete RED TAP, TEMP outside the user profile (T0-SWEEP3-METHODS). Overlap: card-runner.ts with T0-WORKTREE-PATH-ONE, T0-SHIP-CI-WAIT-RESULTS, -ON, T0-EFFORT-LADDER-ONE, T0-LEASE-RULES-LOOP. Base DoD without fault-points: 25 s. Issue 549, card 3 of 3."
---

# T0-JOURNAL-PAYLOAD-CARD

## Deliverable
The card runner reads payload keys through `src/core/types.ts`, so that file alone names `eventKey`, `operationId` or `leaseGeneration` as a string under `src/`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/task-ps1-argv.test.ts tests/core/journal-payload.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/side-write-faults.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/loop/card-runner.ts` | 26 |
| `tests/surface/task-ps1-argv.test.ts` | 6 |
| Changelog fragment | 1 |
| Margin | 12 |
