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

## PR summary

### What
The orch ledger gets two changes: `bindClaim` binds a goal to a card of a claim, and `releaseClaim` ends a claim. Every ledger change now parses the new record with `OrchLedger` before the write.

### Why / Intent
A lane binds each goal it opens to its claim, and a lane or the owner releases a claim (plans/orchestrator.md, spec R23, R25, R41). The goal checks and the claim TTL stay with the caller's `check`, for card T1-ORCH-CLAIM-CLI.

### How / Behaviour
The internal section now runs a step that can fail with a name, then the caller's `check`, then the parse and the write. A helper finds the latest claim of the item and checks its generation, `ended` and session. Each failure returns its name and writes nothing: `generation`, `ended`, `session`, `member`, `bound`, `reason`, or the name the check returns.

### System impact
No caller uses the module yet; T1-ORCH-CLAIM-CLI adds the commands.
CLI/API/state compatibility: `orch/ledger.json` keeps its schema. A bind or release sets `goals` or `ended` on one claim. A record the schema refuses throws a `ZodError` and is not written.
Performance and resource lifetime: one read and at most one atomic write per change. No file is added under `src/`, so `startFsCalls` does not change.
Concurrency and locking: each change is one section under the leaf lock `ledger.json.lock`. The store runs a section nested in a goal record section and reports that section to the lock observer. The store does not refuse a nested section, so callers keep the duty to start holding no lock.

### Security
Permissions and trust boundaries: Not applicable: the module writes only the ledger under the state directory its caller names.
Untrusted input: the stored record and the new record each pass `OrchLedger`. A force reason must hold a character that is not white space.
Secrets and personal data: Not applicable: the record holds item ids, card ids, goal ids, session ids and times.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/infra/orch-ledger-life.test.ts` holds four tests: bind refusals and the binding, release refusals and releases, a refused goal id, and a release in a goal record section.
Failure cases: each failure name, in order, with the file bytes and time unchanged after it, and no `check` call on a refusal of the section's own conditions; a replaced generation; an ended claim; a blank force reason; a check that returns `live`.
Evidence and verification limits: the DoD passed on Windows 11, Node 22 (Attempt evidence). CI runs the full suite on Ubuntu and Windows.

### Risk
Low: no caller uses the new functions yet.
Failure and detection: a wrong failure name, order or write shows as a failing test in the new file.
Rollback and state recovery: revert the merge commit; no ledger exists until a caller writes one.

### Ownership
Card T1-ORCH-LEDGER-LIFE, goal g-20261205053424-58ed4d, plan `plans/orchestrator.md`.

### Docs
`changelog.d/T1-ORCH-LEDGER-LIFE.md`. The `docs/ARCHITECTURE.md` row of T1-ORCH-LEDGER still holds; the card has `doc_sync: none`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | test 1: generation 2 + `s2` + `T0-C` + `live` fails `generation`; `s2` fails `session`; `T0-C` fails `member`; check `live` fails `live`; each byte-equal. `T0-A` to `g-1` recorded; the same bind byte-equal; `g-2` fails `bound` | pass |
| 2 | test 2: `s2` fails `session`; force `' '` fails `reason`; force `lane crashed` stores `ended` with `reason`; again fails `ended`; second claim at generation 2; release at 1 fails `generation`; at 2 with `live` fails `live`; each byte-equal; own release stores `ended` with no `reason` | pass |
| 3 | test 3: bind to goal `''` throws `ZodError`; file byte-equal | pass |
| 4 | test 4: release inside `updateJson` of `goals/g-1.json`, rank `goal record`, ends the claim; observer sees `g-1.json` with no section open, then `ledger.json` with `goal record` open | pass |
| 1, 2 (R3 decision 1) | tests 1 and 2: each no-write row keeps the bytes and a fixed old file time; each row refused by the section's own conditions passes a check that fails the test if called | pass |
| 5 | RED on f462d5a9 (base src, new test file): `SyntaxError` no export `bindClaim`, 1 test, 0 passed; receipt `.review/red-T1-ORCH-LEDGER-LIFE.txt` | fail as expected |
| 6 | Guard sweep below, each mutant by a single-match edit, restored by copy from a backup | each fails its test |
| 7 | `orch-ledger.test.ts` (6 tests) and `lock-order.test.ts` pass, no line changed | pass |
| 8 | `npm run typecheck`: `tsc` clean; `check:tree` 193 tests, 193 passed (`update-json` included) | pass |
| 9 | `changelog.d/T1-ORCH-LEDGER-LIFE.md`, one line; `changelog-fragments` passes | pass |

Guard sweep (each guard loosened alone, `orch-ledger-life` and `orch-ledger` test files run, then restored):
- G1: `OrchLedger.parse(next.ledger)` to `next.ledger`: test 3 failed.
- G2: `bound === bind.goal ? { ledger, value: claim } : 'bound'` to `{ ledger, value: claim }`: test 1 failed.
- G3: the blank-reason line removed: test 2 failed. `\S` to `.` in its class: test 2 failed.
- G4: the `check` call is in the shared section, so the card's release-only mutant has no single edit. `check(ledger)` to `undefined`: tests 1 and 2 failed, and orch-ledger tests 2 and 3.
- Generation compare to `claim === undefined`: tests 1 and 2 failed. `ended` refusal removed: test 2 failed.
- Session compare to `false`: tests 1 and 2 failed. Force no longer skips the session check: test 2 failed.
- `member` refusal removed: test 1 failed. `findLastIndex` to `findIndex`: test 2 failed.
- Check before the step's own conditions: tests 1 and 2 failed (R9). A discarded check call before the step: tests 1 and 2 failed (R3 decision 1, F2).
- The same-binding no-write (`next.ledger === ledger ? current :`) removed: test 1 failed on the file time (R3 decision 1, F1).

R3 decision 1 (block, 2 findings): F1 the repeated bind was checked by bytes only, so a rewrite passed; F2 no refusal row proved that `check` did not run. The repair gives the file a fixed old time before each no-write row and asserts it after, and passes a check that fails the test when called to each row refused by the section's own conditions. No source line changed.

Budget: src 52, test 96, changelog 1, total 149 against the estimate 105 (src, test and doc, owner ruling 2026-12-05). The test grew with the order row of test 1, the `member` row and the own release row of test 2, and at R3 decision 1 by the file-time and check-call assertions.

DoD on the R3 decision 1 repair (Windows 11, Node 22): exit 0; `check:tree` 193 tests, 193 passed, 0 failed; the DoD test files 16 tests, 16 passed, 0 failed.
