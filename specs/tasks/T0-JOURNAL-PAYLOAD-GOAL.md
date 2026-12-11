---
id: T0-JOURNAL-PAYLOAD-GOAL
title: "`src/core/types.ts` holds the card owed-event constructor and matcher and the lease-event and takeover-intent matchers, and `src/loop/controller.ts` uses them"
status: merged
branch: T0-JOURNAL-PAYLOAD-GOAL
worktree: D:\wt\AIDLC\T0-JOURNAL-PAYLOAD-GOAL
allow_paths:
  - src/core/types.ts
  - src/loop/controller.ts
  - tests/core/journal-payload.test.ts
  - tests/surface/task-ps1-argv.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-JOURNAL-PAYLOAD-GOAL.md
  - specs/tasks/T0-JOURNAL-PAYLOAD-GOAL.md
dod_command: npm run typecheck && node --test tests/core/journal-payload.test.ts tests/core/types.test.ts tests/surface/task-ps1-argv.test.ts tests/core/owed-event.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/types.ts` shall export `cardOwedEvent(key, type, generation, data)`, which returns `{ key, type, generation, data }` for type `OPERATION_RESULT` and `{ key, type, generation, data: { ...data, eventKey: key } }` for any other type.
  - R2. For an owed entry of type `OPERATION_RESULT`, `journalHoldsOwed(owed, events)` of `src/core/types.ts` shall return whether an `OPERATION_RESULT` or `OPERATION_RECONCILED` event has the entry's `operationId` value, compared with `===`.
  - R3. For an owed entry of any other type, `journalHoldsOwed(owed, events)` shall return whether an event of the entry's type has the entry's key as its `eventKey`.
  - R4. `src/core/types.ts` shall export `leaseEventFor(event, type, resource, generation)`, which returns true exactly when the event has that type, its `resource` equals `resource` and its `leaseGeneration` equals `generation`.
  - R5. `src/core/types.ts` shall export `takeoverIntentFor(event, kind, at)`, which returns true exactly when `leaseEventFor(event, 'NOTE', at.resource, at.generation)` holds and the event's `kind`, `acquiredAt` and `acquirer` `session` and `host` equal `kind` and the values in `at`.
  - R6. For the same state, clock and session, `GoalController` shall write the records, journal lines and lease files, and return the results, that it gives on the base.
  - R7. `src/loop/controller.ts` shall hold no string literal whose value is `eventKey`, `operationId` or `leaseGeneration`.
  - R8. The library shall export `cardOwedEvent`, `journalHoldsOwed`, `leaseEventFor` and `takeoverIntentFor`.
  - R9. `changelog.d/T0-JOURNAL-PAYLOAD-GOAL.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/journal-payload.test.ts`, new test `T0-JOURNAL-PAYLOAD-GOAL acceptance 1`, through the file's namespace import. `JSON.stringify(cardOwedEvent('k', 'CARD_STATE', 2, { a: 1 }))` equals `{"key":"k","type":"CARD_STATE","generation":2,"data":{"a":1,"eventKey":"k"}}`. Data `{ eventKey: 'old', a: 1 }` gives data text `{"eventKey":"k","a":1}`. For `OPERATION_RESULT` the returned data is the input object itself. No input is changed. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`, on the rows of the Matcher rows section. [R2] [R3] [dod arm 2]
  - 3. Same file, test `acceptance 3`. `leaseEventFor` is true for a `GOAL_TAKEOVER` with `{ resource: 'r', leaseGeneration: 2 }` and arguments `GOAL_TAKEOVER`, `'r'`, `2`. It is false for type `NOTE`, for resource `'s'` and for `leaseGeneration` `'2'`. [R4] [dod arm 2]
  - 4. Same file, test `acceptance 4`. `takeoverIntentFor` is true for a `NOTE` whose data matches `kind` and `at`. It is false when one of type, `kind`, `resource`, `leaseGeneration`, `acquiredAt`, acquirer `session` or acquirer `host` differs, and when `acquirer` is `null`. [R5] [dod arm 2]
  - 5. Same file, test `acceptance 5`, through `makeFixture` of `tests/scenarios/_harness.ts` at its fixed clock. After `ensureCardRun`, the run's `journalOwed` deep-equals one whole entry written as literals from a base run, with only `key` and `data.eventKey` taken from the run. The journal holds one `CARD_DISPATCHED` with the same data and keys `['startedAt', 'deadline', 'childRef', 'eventKey']` in that order. Passes on the base. [R6] [dod arm 2]
  - 6. `tests/surface/task-ps1-argv.test.ts`, new test `T0-JOURNAL-PAYLOAD-GOAL acceptance 6`, with `parse` and `holdsLiteral`. Of the three literals of R7, the ones `src/loop/controller.ts` holds are `[]`. [R7] [dod arm 2]
  - 7. The base tests of the DoD files pass with no line changed, among them the owed-goal rows of `goal-owed.test.ts`, the adoption re-admission of `adopt-merge-stopped-goal.test.ts`, and the close takeover of `goal-update.test.ts`, `two-windows.test.ts` and `takeover-done-race.test.ts`. [R6] [dod arm 2]
  - 8. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains the four names) and `tests/surface/layers.test.ts`. [R8] [dod arm 1]
  - 9. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R9] [dod arm 2]
  - 10. RED receipt: the complete raw TAP of items 1 to 6 on the base, which is main with T0-JOURNAL-PAYLOAD-AUDIT merged; the receipt names the base commit. Items 1 to 4 and 6 fail; item 5 passes. [R1] [R2] [R3] [R4] [R5] [R7]
  - 11. Reviewer-verified against the diff. `ensureCardRun` builds its entry with `cardOwedEvent` from the same three fields in the same order. `missingOwed` and `adoptedSinceStop` call `journalHoldsOwed`. The close takeover calls `takeoverIntentFor` with `goal-close-takeover-intent`, the key and the lease's generation, `acquiredAt` and owner, and `leaseEventFor` for `GOAL_TAKEOVER`. `owing` is unchanged. [R6]
depends_on: [T0-JOURNAL-PAYLOAD-AUDIT]
budget: 130
tdd: true
sweep: "Main fc44690b; the quoted-key grep of T0-JOURNAL-PAYLOAD-AUDIT finds `src/loop/controller.ts:561`, `:563`, `:962`, `:1250`. Card owed constructor: `:855-856` (`ensureCardRun`, `CARD_DISPATCHED`); the other one is `src/loop/card-runner.ts:1036-1039` (`owe`). Matchers by `eventKey`: `:962` (`missingOwed`, goal owed events) and `:1250` (`adoptedSinceStop`, card `MERGE_ADOPTED`); the card one is `card-runner.ts:212-215` (`journalHolds`). Close takeover: intent filter `:558-562`, `GOAL_TAKEOVER` check `:563`; the card takeover reads the same fields at `card-runner.ts:1446` and `:1461-1464`. Writers that stay: `owing` `:943-949` (goal key scheme `<goal>:<write>:<index>`), intent note `:579`, `GOAL_TAKEOVER` `:565`. `OwedEvent` is imported only for `:856`. Issue 549 cited `controller.ts:849-850`, `:953-957`, `:555-560` and `:575` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "the readers and constructor of `src/loop/card-runner.ts`: card T0-JOURNAL-PAYLOAD-CARD"
  - "the goal owed-event writer `owing` and its key scheme, and a constructor for the takeover-intent `NOTE`; both writers keep their object literals"
  - "readers of `previousOwner` and `previousGeneration`: the two takeovers accept different forms (`controller.ts:564-565`, `card-runner.ts:1465-1466`), and the guard of issue 549 does not name them"
  - "the journal hash check of issue 549: acceptance 6 of T0-JOURNAL-PAYLOAD-AUDIT; no card changes `src/state/journal.ts`"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-REVIEW-EVIDENCE-IDS to T0-LOCK-ORDER-HARNESS. Items 1 to 4 use the namespace import of T0-JOURNAL-PAYLOAD-AUDIT (T1-ORCH-SELECT). Item 5 pins the whole entry with literals from main (T0-DONE-GOAL-TERMINAL, T0-REVIEW-R3-AREAS). Item 6 asserts on the matched list (T0-TEMP-CHECKOUT-BENCH). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Wait for the DoD exit (T0-TEMP-CHECKOUT-REPRO); edit no test while a background run reads it (T0-LOCK-ORDER-HARNESS). Text readers in the DoD: directive-base.test.ts:13 and enum-once.test.ts:19 (controller.ts), op-clock.test.ts:198 (src/loop), base-sync-jsdoc.test.ts:28, enum-once.test.ts:29 and grace-once.test.ts:18 (types.ts), bench.test.ts:253 and review-bench.test.ts:424 (all of src) (T0-GATE-LINE-CORE). controller.ts is not in the verify-card-run-writes coverage record. Overlap: controller.ts with T0-EFFORT-LADDER-ONE (queued) and T0-LEASE-RULES-LOOP (`:554`, next to `:558-563`); types.ts and public-surface.txt with T0-LEASE-RULES-CORE; public-surface.txt with T0-WORKTREE-PATH-ONE (running) and T0-EFFORT-LADDER-ONE. Base DoD tests on main fc44690b, without typecheck, new tests and the four added readers: 27 s, 151 pass. Issue 549, audit index 532; card 2 of 3."
---

# T0-JOURNAL-PAYLOAD-GOAL

From issue 549 (audit index 532). Card 2 of 3, after T0-JOURNAL-PAYLOAD-AUDIT and before T0-JOURNAL-PAYLOAD-CARD.

## Deliverable
The goal controller builds the card owed event and matches owed events, lease events and the close takeover intent through `src/core/types.ts`, with the same records and journal lines as before.

## Matcher rows
`journalHoldsOwed` on one-event lists:

| Owed entry | Event | Held |
|---|---|---|
| `CARD_STATE`, key `k` | `CARD_STATE`, `{ eventKey: 'k' }` | yes |
| `CARD_STATE`, key `k` | `CARD_STATE`, `{ eventKey: 'x' }` | no |
| `CARD_STATE`, key `k` | `NOTE`, `{ eventKey: 'k' }` | no |
| `OPERATION_RESULT`, `{ operationId: 'op' }` | `OPERATION_RESULT`, `{ operationId: 'op' }` | yes |
| `OPERATION_RESULT`, `{ operationId: 'op' }` | `OPERATION_RECONCILED`, `{ operationId: 'op' }` | yes |
| `OPERATION_RESULT`, `{ operationId: 'op' }` | `OPERATION_INTENT`, `{ operationId: 'op' }` | no |
| `OPERATION_RESULT`, `{ operationId: 'op' }` | `OPERATION_RESULT`, `{ eventKey: <the entry's key> }` | no |
| `OPERATION_RESULT`, `{}` | `OPERATION_RESULT`, `{}` | yes, as on the base |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/journal-payload.test.ts tests/core/types.test.ts tests/surface/task-ps1-argv.test.ts tests/core/owed-event.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 and 6 fail on the base and pass after; item 5 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/types.ts` | 28 |
| `src/loop/controller.ts` | 16 |
| `tests/core/journal-payload.test.ts` | 66 |
| `tests/surface/task-ps1-argv.test.ts` | 5 |
| `tests/surface/public-surface.txt` | 4 |
| Changelog fragment | 1 |
| Margin | 10 |
