---
id: T0-STATUS-ROWS
title: "statusRows turns the stored records of one goal into one row per card: recorded state, stop reason, lease status and holder, who acts next where the records show it, and the age of the last saved update"
status: merged
branch: T0-STATUS-ROWS
worktree: D:\wt\AIDLC\T0-STATUS-ROWS
allow_paths:
  - src/state/status.ts
  - tests/infra/status.test.ts
  - docs/ARCHITECTURE.md
  - specs/tasks/T0-STATUS-ROWS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/status.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `statusRows(snapshot, now)`, in the new file `src/state/status.ts`, shall take what `readWatch` (`src/state/board.ts`) returns for one goal and return one row per card of the goal, in the order of `goal.cards`, one row with `card` null for a goal that lists no card, and one row with `card` null and `error` set to the store error code for a goal record that cannot be read, where each of these two rows has `recordedState`, `stop`, `holder`, `expiresAt` and `ageSeconds` null, `leaseStatus` `absent` and `nextActor` `unknown`, and `error` is null on every row that reports no read failure.
  - R2. Each card row shall hold `goal`, `card`, `recordedState` (the `state` the card run stores, `todo` for a card with no run, null for a run that cannot be read, whose store error code is then in `error`) and `stop` (the reason of the run's stop record, else null).
  - R3. Each card row shall hold `leaseStatus`, which is `absent` when the card has no lease record, `unreadable` when the record cannot be read, `released` when it is released, `live` when it is not released and its `expiresAt` is not earlier than `now`, and `expired` otherwise, with `holder` (the owner session) and `expiresAt` of a readable record and null for both otherwise.
  - R4. Each card row shall hold `nextActor`, which is `session` when `recordedState` is `PREPARE`, `BUILD`, `SHIP`, `REVIEW_FIX` or `CLOSE` and `leaseStatus` is `live`, `none` when `recordedState` is `DONE`, and `unknown` in every other case, so that neither a `STOP`, nor a `WAIT`, nor a lease that is expired, released or absent names an actor.
  - R5. Each card row shall hold `ageSeconds`, the whole seconds from the run's `updatedAt` to `now`, and null when there is no readable run, when `updatedAt` does not read as a time or when it is later than `now`.
  - R6. The function shall read nothing but its two arguments and write nothing.
  - R7. `docs/ARCHITECTURE.md`, Module map, the paragraph that starts with `src/state/` in backticks shall name `status.ts` in one sentence added at its end, which states (a) that `statusRows` gives one row per card of a goal from the records `readWatch` read, (b) that `recordedState` is the state the last command stored and no new selection, (c) that a `STOP`, a `WAIT` and an expired, released or absent lease name no actor, and (d) that `ageSeconds` counts from the last saved update of the run, which is not the last progress.
acceptance:
  - 1. `tests/infra/status.test.ts`, new file, on snapshots built in the test, one test per case. A goal with two cards gives two rows in the order of `goal.cards`; a goal with no card gives one row with `card` null; an unreadable goal record gives one row with its code in `error`; a card with no run has `recordedState` `todo`; an unreadable run has `recordedState` null and its code in `error`; a run with a stop has its reason in `stop`. The row of the goal with no card and the row of the unreadable goal are each compared whole with the row R1 gives. RED on main, where the module does not exist. [R1] [R2] [dod arm 3]
  - 2. Same file, one test per lease case: no record, an unreadable record, a released record, a record that expires at `now`, one that expires one millisecond before `now`, each with the `leaseStatus`, `holder` and `expiresAt` of R3. [R3] [dod arm 3]
  - 3. Same file, one test per row of the table of R4: `STOP` gives `unknown` whatever the lease, a live one included; each of the five working states gives `session` with a live lease and `unknown` with an expired, a released and an absent one; `DONE` gives `none`; `WAIT` with a live lease and `todo` give `unknown`. [R4] [dod arm 3]
  - 4. Same file, one test per case: an `updatedAt` 90,500 ms before `now` gives 90; one equal to `now` gives 0; one later than `now` gives null; a text that is no time gives null; a card with no run gives null. [R5] [dod arm 3]
  - 5. Same file. The snapshot handed in is deep-equal after the call to a copy made before it. [R6] [dod arm 3]
  - 6. Guard sweep in the attempt evidence: with each condition of R3 and each line of the table of R4 changed in turn (live at `expiresAt` equal to `now`, released before expired, `STOP` under a live lease as `session`, `WAIT` as `session`, an expired lease as `session`), and with the future and the unparseable `updatedAt` each returned as a number, at least one test of items 2 to 4 fails, named in a table of rule, test and result. [R3] [R4] [R5]
  - 7. `docs/ARCHITECTURE.md` holds the sentence of R7 with its four statements and no other sentence of the file changed (reviewer-verified against the diff); `tests/surface/module-map.test.ts` and `tests/surface/layers.test.ts` pass inside `npm run check:tree`. [R7] [dod arm 2]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Main at 94c90d9e. `readWatch` (`src/state/board.ts:118`) returns the goal or its store error code, the card runs by id, and the goal and card leases by label, each read failure as `{ unreadable: <code> }` (`:105-112`); `renderWatch` (`:138`) prints a state and a stop reason per card and the live leases, for one goal, and names no actor and no age. `CardState` has eight values (`src/core/types.ts:92`). A takeover of an expired lease is admitted only after the old owner's operations are reconciled (`src/coordination/lease.ts:83-104`), and a session whose lease expired can still be at work, so an expired lease is not a free card. `updatedAt` is written by every save of the run. `src/state/` may import `src/core/` under the layer rule."
forbid: [network]
non_goals:
  - "the command that prints the rows (card T0-STATUS-CMD)"
  - "a fresh selection of the card state, the next directive, the reason of a `WAIT`, the review pool and the operation ledger"
  - "any judgement that a card is stuck, and any advice to take a lease over"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex. ai-sdlc gives each open item one row with reason, owner and last action time (`pipeline-cli/src/hierarchy/pr-rows.ts:22-66` at 01dae642); its health lines needed repeated fixes where a line said more than its records showed (its tasks aisdlc-1345 and aisdlc-1358), so R4 names an actor only where a live lease shows one: a stored ownership stop is cleared by the next call of the session that owns the card (`docs/OPERATIONS.md`, Sessions), so a `STOP` alone does not show that the repository owner must act (Codex, review of this card). On 2026-11-30 four goals were open in parallel sessions and no command listed them with their cards: `aidlc goal status` prints one goal record and `aidlc goal list` every goal, 378 that day. Before the first R3, run every test file that reads `docs/ARCHITECTURE.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE)."
doc_sync: none
---

# T0-STATUS-ROWS

## Deliverable
A pure function that reads what the board watch already reads for one goal and says, per card, what the records show: the stored state, the stop reason, whether a session holds a live lease, who acts next where that is certain, and how old the last saved update is. Card T0-STATUS-CMD prints it for every open goal.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/status.test.ts
```
- Expected exit code: 0
