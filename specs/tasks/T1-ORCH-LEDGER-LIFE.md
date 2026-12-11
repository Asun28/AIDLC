---
id: T1-ORCH-LEDGER-LIFE
title: "The orch ledger binds a goal to a member of the claim a session holds at a generation, releases a claim by its session or by force with a reason, and refuses a change its schema does not accept"
status: merged
branch: T1-ORCH-LEDGER-LIFE
worktree: D:\wt\AIDLC\T1-ORCH-LEDGER-LIFE
allow_paths:
  - src/state/orch-ledger.ts
  - tests/infra/orch-ledger-life.test.ts
  - changelog.d/T1-ORCH-LEDGER-LIFE.md
  - specs/tasks/T1-ORCH-LEDGER-LIFE.md
dod_command: npm run typecheck && node --test tests/infra/orch-ledger-life.test.ts tests/infra/orch-ledger.test.ts tests/infra/lock-order.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
plan_ref: plans/orchestrator.md
requirements:
  - R1. Every change of `src/state/orch-ledger.ts` shall parse the new record with `OrchLedger` before the write, and a record the schema refuses shall throw and write nothing (spec R16).
  - R2. The function `bindClaim(file, { item, card, goal, generation, session }, check)` shall record `goal` for `card` in the latest claim of `item` when that claim is at `generation`, has no `ended`, is held by `session` and lists `card` (spec R23).
  - R3. IF a condition of R2 fails, `card` is bound to another goal, or `check` returns a name, THEN `bindClaim` shall write nothing and return as `failed` the first of `generation`, `ended`, `session`, `member`, `bound` and the name of `check`, in that order (spec R41).
  - R4. WHEN `card` is already bound to `goal`, the function `bindClaim` shall return the claim and write nothing.
  - R5. The function `releaseClaim(file, { item, generation, session, at, force }, check)` shall set `ended` to `{ at, by: session, cause: 'release' }`, with `reason` `force` when given, on the latest claim of `item` (spec R25).
  - R6. IF that claim is not at `generation`, has `ended`, `force` is given and holds no character that is not white space, the claim is held by another session with no `force`, or `check` returns a name, THEN `releaseClaim` shall write nothing and return as `failed` the first of `generation`, `ended`, `reason`, `session` and the name of `check`, in that order (spec R25).
  - R7. WHEN a ledger section runs inside an `updateJson` section of a goal record in the same process, the store shall run it and report the open goal record section to the observer of `setLockObserverForTests` (spec R17).
  - R8. `changelog.d/T1-ORCH-LEDGER-LIFE.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
  - R9. The functions `bindClaim` and `releaseClaim` shall call `check` with the ledger read in the section only after their own conditions pass, and return its name unchanged.
acceptance:
  - 1. `tests/infra/orch-ledger-life.test.ts`, new, test 1, on a ledger with one claim of `group:T0-A+T0-B` by `s1` at generation 1. Generation 2, session `s2`, card `T0-C` and a check returning `live` each return their `failed` and leave the file byte-equal. The binding of `T0-A` to `g-1` is recorded; the same binding again leaves the file byte-equal; `g-2` fails `bound`. [R2] [R3] [R4] [R9] [dod arm 2]
  - 2. Same file, test 2. Release by `s2` fails `session`, and with force `' '` fails `reason`, each byte-equal. Force `lane crashed` by `s2` stores `ended` `{ at, by: 's2', cause: 'release', reason: 'lane crashed' }`; a second release fails `ended`. A second claim of the item takes generation 2. A release at generation 1 fails `generation` (replaced generation). A release at generation 2 by its session with a check returning `live` fails `live` (expired claim). Each failure leaves the file byte-equal. [R5] [R6] [R9] [dod arm 2]
  - 3. Same file, test 3. A bind to the goal `''` throws, and the file stays byte-equal. [R1] [dod arm 2]
  - 4. Same file, test 4. A release run inside `updateJson` of `goals/g-1.json` with rank `goal record` ends the claim, and the observer reports `g-1.json` with no open section, then `ledger.json` with the open section `goal record`. [R7] [dod arm 2]
  - 5. RED receipt: the new test file run on the base fails tests 1 to 3, because `bindClaim` and `releaseClaim` are not exported. Test 4 fails at the same import. [R2] [R5] [R1]
  - 6. Each mutant of section Guard sweep, applied alone by a pattern edit that matches once, fails the test it names; the evidence lists each run. [R1] [R3] [R6] [R9]
  - 7. `tests/infra/orch-ledger.test.ts` of T1-ORCH-LEDGER and `tests/infra/lock-order.test.ts` pass with no line changed. [R1] [dod arm 2]
  - 8. `npm run typecheck` passes with `check:tree`, with `update-json` finding no `wx` or `z.unknown()` in the file. [R1] [dod arm 1]
  - 9. The fragment holds its line, and `tests/surface/changelog-fragments.test.ts` passes (reviewer-verified against the diff). [R8] [dod arm 2]
depends_on: [T1-ORCH-LEDGER]
budget: 110
tdd: true
sweep: "Main 8ccda1b9 (plan and spec). From earlier cards: T1-ORCH-LEDGER creates `src/state/orch-ledger.ts` with `recordClaim`, `readOrchLedger`, `LedgerCheck`, `LedgerResult` and one internal section function, and its row in `docs/ARCHITECTURE.md` states (c) that callers start the section holding no lock. T1-ORCH-CONTRACT gives `OrchClaim.ended` an optional `reason` (spec at 8ccda1b9) and refuses an empty goal id in `goals`. Measured now in `src/state/store.ts`: `heldLocks` (`:67`) is module-private and read only to call the observer (`:227`); `LOCK_ORDER` (`:64`) only labels sections; no code refuses a nested section at run time. So the store cannot refuse spec R17's start condition: it stays the caller's duty, R7 pins what the store does, and T1-ORCH-CLAIM-CLI proves the duty with the observer. `updateJson` (`:263-283`) writes the change's result unparsed; the parse of R1 keeps a refused record off disk. `GoalStore.updateGoal` takes the goal record lock with rank `goal record` (`src/state/goal-store.ts:73-77`). No file adds to `src/`, so `bench/baseline.json` is not touched. `aidlc cards impact T1-ORCH-LEDGER-LIFE` lists no test file: the module and the test file are missing on main; T1-ORCH-LEDGER is the other card on the module."
forbid: [network, credentials]
non_goals:
  - "the goal checks of spec R41 (exists, not terminal, lists the card) and the liveness of `liveClaims` (TTL, goal status): T1-ORCH-CLAIM-CLI runs them in `check`, inside the section, on reads that take no lock"
  - "hold, unhold and verdicts (T1-ORCH-LEDGER-VERDICT)"
  - "a run-time refusal of a ledger section nested in another section: `src/state/store.ts` has none, and this card does not change it"
  - "the `aidlc orch bind` and `aidlc orch release` commands and their exit codes"
hygiene: "Use fixed ISO times and literal expected values (lesson T0-REVIEW-R3-AREAS). Turn the lock observer off in a `finally`. Restore each mutant by copy from a backup."
doc_sync: none
---

# T1-ORCH-LEDGER-LIFE

## Deliverable
A lane binds each goal it opens to its claim, and a lane or the owner releases a claim, each in one ledger section.

## Design
The internal section function of T1-ORCH-LEDGER gains a step that can fail with a name. One internal helper reads the latest claim of an item and checks its generation, `ended` and session. `bindClaim` returns `LedgerResult<OrchClaim>`; so does `releaseClaim`. Both take `check: LedgerCheck` last, as `recordClaim` does.

Failure names. The sections of this card return `generation`, `ended`, `session`, `member`, `bound` and `reason`. The caller's `check` returns its own names, such as `live`, and reuses none of these. Callers print each name as returned. Liveness past the section's own conditions is the caller's `check`: the TTL of an unbound claim and the status of a bound goal.

## Guard sweep
- G1: the `OrchLedger.parse` of the new record removed: test 3 fails.
- G2: the `bound` refusal removed: test 1 fails on `g-2`.
- G3: the blank-reason refusal removed: test 2 fails.
- G4: the `check` call of `releaseClaim` removed: test 2 fails on `live`.

## Budget
Estimated added plus deleted lines of the src, test and doc diff (owner ruling 2026-12-05). This file and the sections the lane adds to it do not count.

| Part | Lines |
|---|---|
| `src/state/orch-ledger.ts`: section step that fails, parse, latest-claim helper, `bindClaim`, `releaseClaim` with `check` (prototype diff of 2026-12-05: 36, plus 3 for the release check) | 39 |
| `tests/infra/orch-ledger-life.test.ts`: four tests (prototype: 59, plus 6 for the rows of test 2) | 65 |
| Changelog fragment | 1 |
| Total | 105 |

The prototype ran on main 67832230 against `src/state/store.ts`, with stub schemas as at 8ccda1b9. Its four tests passed, and the four T1-ORCH-LEDGER tests passed unchanged.

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/orch-ledger-life.test.ts tests/infra/orch-ledger.test.ts tests/infra/lock-order.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the four new tests pass, and the T1-ORCH-LEDGER and lock-order tests pass unchanged.
