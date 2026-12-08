---
id: T0-EXTEND-CARD-NOTE-RECOVERY
title: "The goal write of an extension owes each card-deadline NOTE, so `aidlc next` or the next goal command appends one that a failure or an ended process after that write left out"
status: merged
branch: T0-EXTEND-CARD-NOTE-RECOVERY
worktree: D:\wt\AIDLC\T0-EXTEND-CARD-NOTE-RECOVERY
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/goal-owed.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-EXTEND-CARD-NOTE-RECOVERY.md
  - specs/tasks/T0-EXTEND-CARD-NOTE-RECOVERY.md
dod_command: npm run typecheck && node --test tests/scenarios/goal-owed.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/deadline.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/audit.test.ts tests/scenarios/directive-base.test.ts tests/core/goal-machine.test.ts tests/surface/enum-once.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/lease-ttl-once.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/removed-surface.test.ts tests/surface/grace-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/verifier.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7" tests/surface/review-bench.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The goal write that records an extension shall store each `cardDeadline` NOTE of that extension in `journalOwed`, with the run's `cardId` and its move `key` as key, after the extension NOTE when the write owes it.
  - R2. The controller shall append the `cardDeadline` NOTEs of an extension only as owed events of its goal write.
  - R3. When the journal lacks a `cardDeadline` NOTE that the goal record owes, `aidlc next` or the next goal command that writes the goal shall append it once, with `completed` true, in `journalOwed` order.
  - R4. `docs/OPERATIONS.md` (:352) shall state (a) that an extension's goal write, a re-admission included, owes each card NOTE after the extension NOTE, and (b) that `aidlc next` or the next goal-writing command appends a missing one once, marked `completed`.
  - R5. `docs/OPERATIONS.md` (:352) shall state that a process ending inside the section leaves the goal lock, which the owner deletes as the `LOCKED` message says before the recovery of R4 (b).
  - R6. `docs/ARCHITECTURE.md` (:14) shall state (a) that an extension that re-admits appends its own events before the record, and (b) that it owes its card NOTEs after the record.
  - R7. `changelog.d/T0-EXTEND-CARD-NOTE-RECOVERY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/goal-owed.test.ts`, new test `T0-EXTEND-CARD-NOTE-RECOVERY acceptance 1`, a goal in WAIT with two cards in BUILD, extended to `LATER`. Fault-free calls: `record 1`, `append NOTE 1`, `append NOTE 2`, `append NOTE 3`. One subtest per row: `record 1` failing, then `extend`; each `append NOTE <n>` failing, then `next`. After the recovery: the extension NOTE, then one `cardDeadline` NOTE per run in `journalOwed` order, each `from` its first deadline; `assertSound` passes; one more `next` appends nothing. The three `append NOTE` rows are RED on the base. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, new test `T0-EXTEND-CARD-NOTE-RECOVERY acceptance 2`, an ended process. As item 1, but from the named call on every append fails and no `finally` append lands, through a helper of the new test; then `next` through a new `GoalController` on the same state, twice. For each of `append NOTE 1`, `2` and `3`, the journal ends as in item 1. RED on the base. [R1] [R3] [dod arm 2]
  - 3. Same file, new test `T0-EXTEND-CARD-NOTE-RECOVERY acceptance 3`, a re-admission. A one-card goal whose run is saved in BUILD stops for time; extended to `LATER`. Fault-free calls: `append NOTE 1`, `append GOAL_STATE 1`, `record 1`, `append NOTE 2`. With `append NOTE 2` failing, then `next`: one `cardDeadline` NOTE after the `GOAL_STATE`, with `completed` true. RED on the base. [R1] [R3] [dod arm 2]
  - 4. Every test of the DoD that exists on the base passes with no line changed, among them the extension rows of `goal-owed.test.ts` (:203-206, :358-371) and T0-EXTEND-DURABLE-INTENT acceptances 1 to 4. [R1] [R2] [dod arm 2] [dod arm 3]
  - 5. Guard sweep in the attempt evidence, each row alone in a scratch copy, `goal-owed.test.ts` run alone: (G1) the card NOTEs appended outside `journalOwed`, as on the base: the RED rows of items 1 to 3 fail; (G2) the card NOTEs owed before the extension NOTE: item 1 fails. [R1] [R2]
  - 6. Doc text (reviewer-verified against the diff): R4 (a) and (b), R5, R6 (a) and (b). [R4] [R5] [R6]
  - 7. The fragment of R7 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R7] [dod arm 2]
depends_on: [T0-EXTEND-DURABLE-INTENT]
budget: 110
tdd: true
diagnosis:
  root_cause: "`extendDeadline` (src/loop/controller.ts:1111) owes only the extension NOTE in the goal write (:1173) and appends the card NOTEs from an in-memory list after it (:1175-1178). An append that fails, or a process that ends after the goal write, loses every card NOTE not yet appended; the rerun is refused, since the deadline is recorded (src/core/deadlines.ts:75) (issue 880, item 1)."
  same_class: "T0-EXTEND-DURABLE-INTENT, the dependency, covers a failure before the goal write. Every other goal write that owes events uses `owing` and `appendOwed` (:972-986) with recovery by `appendMissing` (:995-997)."
sweep: "Main 81719dd3, before T0-EXTEND-DURABLE-INTENT; rerun every grep at PREPARE on the base with that card merged. `owing` keys an event `<goal>:<writes + 1>:<i>` (:972-979); the card NOTEs keep their move key (T0-EXTEND-DURABLE-INTENT R1), unique per card and deadline. `appendOwed` (:982-986), `appendMissing` (:995-997), `GoalOwedEvent` admits `NOTE` and `cardId` (src/core/types.ts:892-895). A re-admission appends its own entries before the record (`appendReadmission`, :1016); `ReadmissionEvent` (:101-102) stays. A process that ends inside the section leaves the goal lock: the next command is refused with `LOCKED` naming the dead pid until the owner deletes the lock (src/state/store.ts:293-300). goal-owed.test.ts: fs interception :37-45, `watched` :65-75, `stoppedForTime` :94-99, `waiting` :113-117, `assertSound` :143-149. Docs: OPERATIONS.md:352, ARCHITECTURE.md:14. Readers as T0-EXTEND-DURABLE-INTENT. DoD on main, Windows, TEMP in a scratch directory: 41 s (with types.test.ts). Estimate (added plus deleted): controller.ts 12; goal-owed.test.ts 85; OPERATIONS.md 3; ARCHITECTURE.md 2; changelog 1; total 103."
forbid: [network, credentials]
non_goals:
  - "release attempts: see hygiene"
  - "the `CARD_STATE` of a re-admitted card run: appended as on main, not owed"
  - "an append that writes part of a line, and two failures in one command (OPERATIONS.md:352)"
hygiene: "From issue 880, card 2 of the triage split of 2026-12-08, agreed under the owner's delegation of 2026-11-24; Codex rounds in _local/T0-EXTEND-CARD-NOTE-RECOVERY-consensus/. No src/ file is added and bench/baseline.json is not changed (issue 889). Third card, not drafted: T0-EXTEND-RELEASE-NOTE-RECOVERY, depends_on [T0-EXTEND-CARD-NOTE-RECOVERY, T0-RELEASE-DEADLINE-EXTEND]. Its scope: a release attempt that an extension moves stores the same `deadlineMove` (ReleaseAttempt, src/core/types.ts:1053) in its write; its `releaseDeadline` NOTE, with no `cardId`, is owed by the goal write after the card NOTEs; goal-owed.test.ts gains the rows of items 1 to 3 for an attempt. T0-RELEASE-DEADLINE-EXTEND as drafted journals through `ofRuns`, so it is re-drafted against these two cards before it runs. Lessons (twenty newest, 2026-12-08): rerun the sweep greps at PREPARE (T1-SHIP-PUBLISH); one subtest per RED row (T0-GRACE-STORED-GE); own TEMP and TMP and lane-named scratch files (T0-CLI-PROTOCOLS-TAKEOVER). Overlap at main 81719dd3: T0-INTAKE-BUSY-CARD-HELD, T0-INTAKE-BUSY-CARD-MERGED, T0-INTAKE-ROUTE-FACTS and T0-RELEASE-DEADLINE-EXTEND change controller.ts."
doc_sync: "docs/OPERATIONS.md (:352), docs/ARCHITECTURE.md (:14)"
---

# T0-EXTEND-CARD-NOTE-RECOVERY

From issue 880, card 2 of 2. Card 1: T0-EXTEND-DURABLE-INTENT.

## Deliverable
The goal write of an extension owes the `cardDeadline` NOTE of each run it moved, so a NOTE that a failure or an ended process after that write left out is appended once, after the extension's entries.

## Design
The NOTE list of T0-EXTEND-DURABLE-INTENT joins the goal write's `journalOwed` after the extension NOTE, or alone when the extension re-admits the goal. `owing` keeps the move key of a card NOTE, and `appendOwed` appends the events of this write by the list `owing` returned, since a move key does not start with the `<goal>:<writes + 1>:` prefix it filters on today (:983-985). `appendMissing` recovers them. No other append of a `cardDeadline` NOTE remains.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/goal-owed.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/deadline.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/audit.test.ts tests/scenarios/directive-base.test.ts tests/core/goal-machine.test.ts tests/surface/enum-once.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/lease-ttl-once.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/removed-surface.test.ts tests/surface/grace-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/verifier.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7" tests/surface/review-bench.test.ts
```
- Expected exit code: 0
- Assertion: the RED rows of items 1 to 3 fail on the base and pass after; every other DoD test passes with no line changed.

## PR summary

### What
The goal write of `aidlc goal extend` now owes the `cardDeadline` NOTE of each card run it moves. A NOTE that a failed append or an ended process left out is appended once by `aidlc next` or the next goal command.

### Why / Intent
Issue 880, item 1. The card NOTEs were appended from an in-memory list after the goal write, so a failure there lost them, and a rerun was refused because the deadline was recorded. A new module was not taken: the bench `startFsCalls` is at its limit (issue 889).

### How / Behaviour
`extendDeadline` in `src/loop/controller.ts` passes the card NOTEs to `owing` after the extension NOTE, or alone on a re-admission. `owing` keeps the move key of a card NOTE as its key. `appendOwed` takes the list this write owes, so a move key without the write prefix is appended too. `appendMissing` recovers a missing one with `completed` true.

### System impact
`Goal.journalOwed` now also holds the card NOTEs of an extension. The journal order on success is unchanged: extension NOTE, re-admitted `CARD_STATE` entries, card NOTEs.
CLI/API/state compatibility: No command, option, exit code or schema changes. A record written by the base reads and recovers as before.
Performance and resource lifetime: No new file, read or process. The goal record holds one more owed entry per moved run.
Concurrency and locking: Locks and their order are unchanged. The card NOTEs are appended in the goal-lock section of the write, and the `finally` append after a failure is removed.

### Security
No new input or path. The key is the move key built from the goal id, card id and validated timestamp.
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
Acceptance 1 to 3 in `goal-owed.test.ts` fail on the base and pass after. They fail each call of a two-card extension, end the process at each NOTE append, and fail the card NOTE of a re-admission.
Failure cases: A failed goal write, a failed extension NOTE, a failed card NOTE, and an ended process at each NOTE.
Evidence and verification limits: The DoD passed on Windows, 261, 181 and 1 tests with 0 failures. CI runs the full suite and the build.

### Risk
Low. The change is inside one controller method and two private helpers.
Failure and detection: A lost or doubled NOTE shows as a missing or second `cardDeadline` NOTE in the journal and in `aidlc audit verify`.
Rollback and state recovery: Revert the commit. An owed card NOTE in a stored record is then recovered by key as any owed event.

### Ownership
Card T0-EXTEND-CARD-NOTE-RECOVERY, issue 880, card 2 of 2.

### Docs
`docs/OPERATIONS.md` Goal writes, the `src/state/` paragraph of `docs/ARCHITECTURE.md`, and `changelog.d/T0-EXTEND-CARD-NOTE-RECOVERY.md`.

## Attempt evidence

RED commit ccfcb64f on base 8613d202. A run of only the new tests (`--test-name-pattern "T0-EXTEND-CARD-NOTE-RECOVERY"`) with the base `src/loop/controller.ts`: 10 tests, 0 pass, 10 fail. Acceptance 1 row `record 1` fails on the base too: its card NOTEs are not in `journalOwed`.

| Item | Proof | Result |
|---|---|---|
| 1 | `goal-owed.test.ts` T0-EXTEND-CARD-NOTE-RECOVERY acceptance 1, one subtest per row; fault-free calls asserted | RED on base (NOTE order, or card NOTEs lost), pass after |
| 2 | `goal-owed.test.ts` T0-EXTEND-CARD-NOTE-RECOVERY acceptance 2, helper `ended`, one subtest per NOTE | RED on base (card NOTEs lost or out of order), pass after |
| 3 | `goal-owed.test.ts` T0-EXTEND-CARD-NOTE-RECOVERY acceptance 3; fault-free calls asserted | RED on base (no card NOTE), pass after |
| 4 | DoD, no existing test line changed (`git diff` of `goal-owed.test.ts` adds lines only) | pass, 261, 181 and 1 tests, 0 fail |
| 5 | Guard sweep, scratch copies, `goal-owed.test.ts` alone: G1 base `controller.ts`; G2 card NOTEs owed before the extension NOTE | G1: items 1, 2 and 3 fail (16 pass, 10 fail); G2: item 1 fails, and item 2 (17 pass, 9 fail) |
| 6 | `docs/OPERATIONS.md` Goal writes paragraph of T1-GOAL-OWED; `docs/ARCHITECTURE.md` `src/state/` paragraph | written |
| 7 | `changelog.d/T0-EXTEND-CARD-NOTE-RECOVERY.md`; `changelog-fragments.test.ts` | pass |

Diff, added plus deleted: controller.ts 42, goal-owed.test.ts 131, docs 4, changelog 1; total 178 against the estimate of 103, of which tests 131 for the three acceptance tests and their helpers.
