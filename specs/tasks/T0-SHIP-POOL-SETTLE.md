---
id: T0-SHIP-POOL-SETTLE
title: "aidlc card close and aidlc card next at CLOSE or DONE release the review-pool request that a merged ship left running (issue 1033)"
status: todo
branch: T0-SHIP-POOL-SETTLE
worktree: D:\wt\AIDLC\T0-SHIP-POOL-SETTLE
allow_paths:
  - src/loop/card-closure.ts
  - src/loop/card-act.ts
  - tests/scenarios/ship-pool-after-merge.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-POOL-SETTLE.md
  - specs/tasks/T0-SHIP-POOL-SETTLE.md
dod_command: npm run typecheck && node --test tests/scenarios/ship-pool-after-merge.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/review-release.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `aidlc card next` selects CLOSE or DONE, or `aidlc card close` has fenced its card lease, `settleShipRequest` (`src/loop/card-closure.ts`) shall call `ReviewQueue.release` on each ship request that a merge operation of the card admitted.
  - R2. A request counts as admitted by the operation only while it is `running`, its `startedAt` is the operation's present `issuedAt`, and its present `slotOwner` is the process (pid, `processStart`, host) of the operation's present `OPERATION_ISSUED` event; `settleShipRequest` shall check this before and inside the release section.
  - R3. `settleShipRequest` shall catch every error of its reads and of the release, `LOCKED` and a live owner among them, so that the command continues and a later call retries.
  - R4. `docs/OPERATIONS.md`, after the T0-SHIP-POOL-AFTER-MERGE item of the Review pools list, shall gain one item that states: (a) `aidlc card close` and `aidlc card next` at CLOSE or DONE release that request once the process that shipped has exited; (b) only a `running` request admitted when a merge operation of the card was issued, by the process of its `OPERATION_ISSUED`; (c) a refusal or failure, `LOCKED` among them, fails no command, and a later call retries; (d) this card and issue 1033.
  - R5. The Review admission paragraph of `docs/ARCHITECTURE.md` shall state in one sentence: (a) `aidlc card close` and a `card next` at CLOSE or DONE release that request once the process that shipped is gone; (b) this card.
  - R6. `changelog.d/T0-SHIP-POOL-SETTLE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/ship-pool-after-merge.test.ts`, T0-SHIP-POOL-SETTLE acceptance 1. After a merged ship under the held queue lock, `card next` at CLOSE cancels the request with the release reason and frees the pool. RED on main 20c0e4df: `running`. [R1] [dod arm 2]
  - 2. Acceptance 2. `card close` under the held lock records its flag and leaves the request `running`; the next `card close`, the lock gone, cancels it. RED on main: `running`. [R1] [R3] [dod arm 2]
  - 3. Acceptance 3. `card close` of every flag under the held lock leaves the request `running`; `card next` at DONE, the lock gone, cancels it. RED on main: `running`. [R1] [R3] [dod arm 2]
  - 4. Acceptance 4. A readmission by another process at the same `startedAt`, and one by the ship process 60 s later, stay `running`. [R2] [dod arm 2]
  - 5. Acceptance 5. A readmission by another process between the read and the release section stays `running`. RED on main: no release runs. [R2] [dod arm 2]
  - 6. Acceptance 6. A queue `get` that throws fails no `card next`, and a ledger `list` that throws fails no `card close`. [R3] [dod arm 2]
  - 7. Acceptance 7. A request with no `slotOwner`, read with no `OPERATION_ISSUED` event and then by `card next`, gets no `release` call and stays `running`. [R2] [dod arm 2]
  - 8. T0-SHIP-POOL-AFTER-MERGE acceptance 1 swaps two lines: its manual release now runs before its `card next`, which releases the request itself. No assertion is removed. Every other DoD test passes with no line changed, the fault-point check of `verify-card-run-writes` among them. [R1] [dod arm 2]
  - 9. Reviewer-verified against the diff. `applyShipResult` does not call `settleShipRequest`. The change adds no card-run write and no journal append. No new module is imported. The docs and fragment make the statements of R4 to R6. [R1] [R4] [R5] [R6]
  - 10. The typecheck and `npm run check:tree` pass, rule A9 of `tests/surface/card-runner-family.test.ts` among them. [dod arm 1]
depends_on: []
budget: 150
tdd: true
doc_sync: "move the Sync commit line of `.claude/skills/verify-card-run-writes/SKILL.md` to the merge commit: outcome in sync, since the change adds no card-run write or journal append"
diagnosis:
  root_cause: "A merged ship whose `complete` is refused leaves its request `running` (`src/loop/card-ship-result.ts:160-177`). `close`, the DONE branch of `act` and `markClosure` never read the queue, and `admit` counts the request as a slot (`src/coordination/review-queue.ts:245-248`)."
  same_class: "`git grep -n -E \"queue\\.(complete|cancel|release|hold|markLost)\\(\" -- src/`: R3 recovers its own requests from its envelope. A refused `hold`, `markLost` or non-merge `complete` leaves no merge, so the card never reaches CLOSE through it (non-goal)."
sweep: "Main 20c0e4df. The prior card's Codex round 1 gave two reasons against this release. First, a release at CLOSE alone misses a closure that `card close` completes (`src/core/card-machine.ts:99`, `src/core/arc.ts:102`); R1 adds `card close` and DONE. Second, requesters are too weak after `requeue` (`src/coordination/review-queue.ts:220`); R2 uses one `now` of `ship` (`src/loop/card-ship.ts:47`, `:140`, `:214`) and the process of `OPERATION_ISSUED` instead. `release` refuses a live owner and another host (`src/coordination/review-queue.ts:360-367`)."
forbid: [network, credentials]
non_goals:
  - "a requester NOTE: it adds a journal append to `card next` and `card close`"
  - "a request of a card in WAIT or STOP; a key changed by a later configuration; a lock retry in the ship"
  - "the issue's exit-code point: main exits 1 on a throw (`bin/aidlc.js:29-33`), and a merged ship no longer throws"
hygiene: "Prototype at 20c0e4df, `git diff --numstat` with `git add -N`: 142 lines (src 32, test 106, docs 3, fragment 1); budget 150 adds 6%, the most a code card may declare without a size exception."
---

# T0-SHIP-POOL-SETTLE

Issue: 1033

## Deliverable
`aidlc card close` and `aidlc card next` at CLOSE or DONE release the review-pool request that a merged ship left `running`, once the process that shipped has exited.

## Context
Card T0-SHIP-POOL-AFTER-MERGE records a merge whose pool completion is refused. Its request stays `running` until a person runs `aidlc review release`. This card releases it at the next closure command.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ship-pool-after-merge.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/review-release.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 8 pass.

## Draft evidence
| Check | Result |
|---|---|
| Test file, main source | exit 1: card-closure.ts exports no `settleShipRequest` (`red.txt`) |
| Same, main source plus a no-op `settleShipRequest` export | exit 1; tests 10, fail 4: acceptance 1, 2, 3 and 5 (`red-stub.txt`) |
| Test file, prototype | exit 0; tests 10, pass 10 (`green.txt`) |
| Mutants | M0 to M7 and M4b each fail a named test (`mutants.txt`) |
| dod_command, this card in the scratch worktree | exit 0; check:tree 470 pass; DoD 333 tests, 327 pass, 6 filesystem skips, the fault-point suites among them (`dod.txt`) |
| `aidlc cards validate` | exit 0; one [CARD-TIER] warn (`validate.txt`) |
