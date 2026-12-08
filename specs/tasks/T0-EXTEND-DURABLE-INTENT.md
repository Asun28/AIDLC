---
id: T0-EXTEND-DURABLE-INTENT
title: "An extension stores each card-deadline move on the run with a key and journals its NOTE only after the goal write, so a rerun after a failure before that write journals each move once"
status: merged
branch: T0-EXTEND-DURABLE-INTENT
worktree: D:\wt\AIDLC\T0-EXTEND-DURABLE-INTENT
allow_paths:
  - src/core/types.ts
  - src/loop/controller.ts
  - tests/scenarios/extend-running-card.test.ts
  - tests/scenarios/goal-owed.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-EXTEND-DURABLE-INTENT.md
  - specs/tasks/T0-EXTEND-DURABLE-INTENT.md
dod_command: npm run typecheck && node --test tests/scenarios/extend-running-card.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/deadline.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/audit.test.ts tests/scenarios/directive-base.test.ts tests/core/goal-machine.test.ts tests/core/types.test.ts tests/surface/enum-once.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/lease-ttl-once.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/removed-surface.test.ts tests/surface/grace-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/verifier.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7" tests/surface/review-bench.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When an extension moves the deadline of a card run that is not stopped for time, the controller shall store `deadlineMove` `{ key, from, to, by }` in that card-run write, with `key` `<goal>:<card>:deadline:<to>`.
  - R2. A move shall be unjournaled while the run holds it as `deadlineMove` and the goal journal holds no `NOTE` whose `eventKey` is its `key`.
  - R3. The `from` that R1 stores shall be the `from` of the run's unjournaled move when it holds one, else the run's deadline before the move.
  - R4. When an extension finds an unjournaled move on a run of the current projection that it does not move again, the controller shall journal one `cardDeadline` NOTE for it, whatever the run's state.
  - R5. Each `cardDeadline` NOTE shall carry `from` and `to` of its move, the extension's `by`, and the move's `key` as `eventKey`.
  - R6. The controller shall append the `cardDeadline` NOTEs of an extension only after the goal write of that extension has landed.
  - R7. A card run stored without `deadlineMove` shall parse and be handled as on main.
  - R8. `docs/OPERATIONS.md` shall state (a) that a moved run stores `deadlineMove`, (b) that card NOTEs follow the goal write, and (c) that the extension run again journals each move once.
  - R9. The CardRun row of `docs/ARCHITECTURE.md` shall state (a) the field `deadlineMove` and (b) that an extension writes it.
  - R10. `changelog.d/T0-EXTEND-DURABLE-INTENT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/extend-running-card.test.ts`, new test `T0-EXTEND-DURABLE-INTENT acceptance 1`. Runs `T1-A` and `T1-B` in BUILD; a `GoalStore` subclass throws `EIO` once, in its `updateCardRun` of `T1-B`. The extension throws; the journal holds no `cardDeadline` NOTE and no extension NOTE; `T1-A` holds the new deadline and `deadlineMove` with its old deadline as `from`. The same extension through the fixture's controller: the extension NOTE, then one NOTE each for `T1-A` and `T1-B`, each `from` its first deadline. A later extension: one more NOTE for `T1-A`, `from` the second deadline. RED on main. [R1] [R2] [R3] [R4] [R5] [R6] [dod arm 2]
  - 2. Same file, new test `T0-EXTEND-DURABLE-INTENT acceptance 2`. As item 1 to the failure, extending to D3; `T1-A` is saved DONE; an extension to D1, earlier than D3, succeeds; then one to D2, between D1 and D3. `T1-A` keeps its record and has exactly one NOTE, `{ from: <first>, to: D3 }`, after the D1 extension NOTE. RED on main. [R2] [R4] [R5] [dod arm 2]
  - 3. `tests/scenarios/goal-owed.test.ts`, new test `T0-EXTEND-DURABLE-INTENT acceptance 3`. The `waiting` fixture; `extend` with `record 1` failing; then an extension to `2027-01-31T00:00:00.000Z`. One `cardDeadline` NOTE, `{ from: <first>, to: '2027-01-31T00:00:00.000Z', by: 'the owner' }`, after that extension's NOTE. RED on main. [R3] [R6] [dod arm 2]
  - 4. Same file, new test `T0-EXTEND-DURABLE-INTENT acceptance 4`, a re-admission. A one-card goal whose run is saved in BUILD stops for time; an extension to D3 with `record 1` failing; then extensions to D1 and D2, D1 < D2 < D3. One `cardDeadline` NOTE for the card, after the first `GOAL_STATE` STOP to CARDS; `assertSound` passes. [R2] [R4] [R6] [dod arm 2]
  - 5. In `extend-running-card.test.ts`, the expected records at :46, :105 and :144 gain the `deadlineMove` of R1; these are the only changed lines of existing tests. Every other test of the DoD passes with no line changed. [R1] [R7] [dod arm 2] [dod arm 3]
  - 6. Guard sweep in the attempt evidence, each row alone in a scratch copy, the named file run alone: the rows of section Guard sweep. [R2] [R3] [R4] [R6]
  - 7. Doc text (reviewer-verified against the diff): R8 (a) to (c) and R9 (a) and (b). [R8] [R9]
  - 8. The fragment of R10 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R10] [dod arm 2]
depends_on: []
budget: 135
tdd: true
diagnosis:
  root_cause: "`extendDeadline` (src/loop/controller.ts:1111) keeps the card NOTEs in the in-memory list `ofRuns` (:1120-1129). When a card-run write or the goal write throws, the `finally` of `thenRuns` appends the NOTEs of the runs already moved, before the extension NOTE that the goal write owes (:1173); a rerun finds those runs at the new deadline and journals none (issue 880, item 2). A process that ends before the goal write leaves the runs moved with no record of the old deadline."
  same_class: "Item 1 of issue 880, a NOTE lost after the goal write, is card T0-EXTEND-CARD-NOTE-RECOVERY. The `CARD_STATE` of a re-admitted run (:1169) also waits in `ofRuns`; it is not a deadline NOTE and stays as on main."
sweep: "Main 81719dd3 (no cited file changed since b4232b4a). `git grep -n -e cardDeadline -e ofRuns -e journalRuns -- src tests`: controller.ts :1120-1178; directive.ts and run-driver.ts read the directive field `cardDeadline`, not the NOTE. Tests that read the NOTE: extend-running-card.test.ts and goal-owed.test.ts :358-371. Whole-run comparisons: extend-running-card.test.ts :46, :105, :144. `CardRun` is src/core/types.ts:946-1013. goal-owed.test.ts: fs interception :37-45, `watched` :65-75, `stoppedForTime` :94-99, `waiting` :113-117, `assertSound` :143-149; card-run writes are not watched, so item 1 uses a store subclass, as extend-running-card.test.ts:170. Docs: OPERATIONS.md:352 (`and also when it fails after it moved them` becomes false), the Deadline extensions section :386-390 (extend-running-card.test.ts:237-243 pins its sentences: add one, change none), ARCHITECTURE.md:211. Readers outside check:tree: goal-machine.test.ts :133 and directive-base.test.ts :13 (controller.ts text), enum-once, effort-ladder-once, lease-ttl-once, r2-pass-notes, removed-surface, grace-once, base-sync-jsdoc (src text), verifier.test.ts (OPERATIONS.md), bench.test.ts and T1-REVIEW-BENCH acceptance 7 (every src file); goal-update.test.ts and audit.test.ts run extensions; types.test.ts parses CardRun. DoD on main, Windows, TEMP in a scratch directory: 41 s. Estimate (added plus deleted): types.ts 3; controller.ts 22; extend-running-card.test.ts 6 changed plus 55 new; goal-owed.test.ts 35; OPERATIONS.md 3; ARCHITECTURE.md 2; changelog 1; total 127, of which tests 96; budget 135."
forbid: [network, credentials]
non_goals:
  - "a `cardDeadline` NOTE lost after the goal write landed: card T0-EXTEND-CARD-NOTE-RECOVERY"
  - "release attempts: the release part waits for T0-RELEASE-DEADLINE-EXTEND, held for an owner ruling; the third card is described in the hygiene of T0-EXTEND-CARD-NOTE-RECOVERY"
  - "the `CARD_STATE` of a re-admitted card run: as on main"
  - "an extension that fails and is never run again: its runs keep the new deadline and an unjournaled move until a later extension journals it (R4)"
hygiene: "From issue 880, card 1 of the triage split of 2026-12-08 (_local/triage-2-2026-12-08/answer.txt), agreed under the owner's delegation of 2026-11-24; Codex rounds in _local/T0-EXTEND-DURABLE-INTENT-consensus/. The triage placed the intent in a new module src/loop/deadline-extension.ts. This card keeps it in existing modules: on main every bench journey counts `startFsCalls` 142 of a limit of 142 (issue 889), so a new src/ file fails the CI bench job, and the intent is one field. Neither card of the split adds a src/ file or changes bench/baseline.json. The move and its intent are one atomic card-run write. A process that ends before the goal write leaves the stored state of a throw there, since no `cardDeadline` NOTE is appended before the goal write lands (the deadline moves and their `deadlineMove` are the same; a re-admission's own entries and `CARD_STATE` may differ); the goal lock it holds is refused with `LOCKED` naming the dead pid until the owner deletes it (src/state/store.ts:293-300), and then the same extension run again recovers, as OPERATIONS.md:352 directs. Lessons (twenty newest, 2026-12-08): rerun the sweep greps at PREPARE (T1-SHIP-PUBLISH); one subtest per RED row (T0-GRACE-STORED-GE); own TEMP and TMP and lane-named scratch files (T0-CLI-PROTOCOLS-TAKEOVER); restore a guard-sweep edit by copy. Overlap at main 81719dd3: T0-INTAKE-BUSY-CARD-HELD, T0-INTAKE-BUSY-CARD-MERGED, T0-INTAKE-ROUTE-FACTS and T0-RELEASE-DEADLINE-EXTEND change controller.ts; T0-FOLLOWUP-SECRET-CHECK, T0-REVIEW-INPUT-STEPS, T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-SHIP-PUBLISH-WIRE change types.ts."
doc_sync: "docs/OPERATIONS.md (:352, Deadline extensions :386-390), docs/ARCHITECTURE.md (:211)"
---

# T0-EXTEND-DURABLE-INTENT

From issue 880, card 1 of 2. Card 2: T0-EXTEND-CARD-NOTE-RECOVERY.

## Deliverable
An extension that fails or stops before its goal write leaves each moved run with its move and key stored, and a later extension journals each move once, after its own entries.

## Design
`CardRun` gains `deadlineMove`, optional. The run loop of `extendDeadline` reads it under the card-run lock and checks R2 against the goal journal. The NOTEs get a list of their own, appended after `appendOwed` in the goal-write callback, and in the `finally` of `thenRuns` only once the goal write has landed. `CARD_STATE` keeps the list and `finally` of main.

## Guard sweep
- G1. The `finally` appends the NOTEs also when the goal write has not landed: items 1 and 3 fail.
- G2. R2 ignores the journal: the later extension of item 1 and the D2 extension of item 2 fail.
- G3. The stored `from` is always the run's deadline: item 3 fails.
- G4. R4 skips a DONE run: item 2 fails.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/extend-running-card.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/deadline.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/audit.test.ts tests/scenarios/directive-base.test.ts tests/core/goal-machine.test.ts tests/core/types.test.ts tests/surface/enum-once.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/lease-ttl-once.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/removed-surface.test.ts tests/surface/grace-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/verifier.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7" tests/surface/review-bench.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 fail on main and pass after; item 5 changes three lines; every other DoD test passes with no line changed.

## PR summary

### What
An extension now stores each card-deadline move on the card run as `deadlineMove`, with a key. It appends the `cardDeadline` NOTEs only after its goal write. A later extension journals each stored move that the journal lacks, once.

### Why / Intent
Issue 880, item 2. A card-run write or a goal write that failed let the `finally` journal card NOTEs before the extension NOTE, and a rerun journaled none. A new module `src/loop/deadline-extension.ts` was not taken: the bench `startFsCalls` is at its limit (issue 889).

### How / Behaviour
`extendDeadline` in `src/loop/controller.ts` reads the goal journal once under the goal lock. Under each card-run lock it finds an unjournaled move with `journalHoldsOwed`. A move writes `deadlineMove` `{ key, from, to, by }` in the same write, `from` taken from the unjournaled move when there is one. A run not moved again with an unjournaled move, in any state, gets its NOTE. The NOTEs wait in their own list until the goal write lands. They are appended in that goal-lock section, also when the extension NOTE fails.

### System impact
The card-run record gains one optional field. The `cardDeadline` NOTE gains `eventKey`; its `cardDeadline` object is unchanged.
CLI/API/state compatibility: No command, option or exit code changes. A run stored without `deadlineMove` parses and is handled as before.
Performance and resource lifetime: One more read of the goal journal per extension, under the goal lock. No new file or process.
Concurrency and locking: The locks and their order are unchanged. The move and its record are one atomic card-run write. A concurrent extension reads the card NOTEs of an earlier one before it decides.

### Security
No new input or path. The key is built from the goal id, card id and the validated extension timestamp.
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
Acceptance 1 to 3 fail on the base and pass after. Acceptance 4 covers a re-admission. Two repair tests cover R3 decision 1. Three expected records in `extend-running-card.test.ts` gain `deadlineMove`.
Failure cases: An `EIO` in a card-run write, a failed goal record write, a failed extension NOTE with a concurrent extension, and an empty `--by`.
Evidence and verification limits: The DoD passed on Windows, 261, 211 and 1 tests with 0 failures. CI runs the full suite and the build.

### Risk
Low. The change is inside one controller method and one optional schema field.
Failure and detection: A lost or doubled move shows as a missing or second `cardDeadline` NOTE in `aidlc audit verify` and the journal.
Rollback and state recovery: Revert the commit. A stored `deadlineMove` is then an unknown key that zod strips on the next read.

### Ownership
Card T0-EXTEND-DURABLE-INTENT, issue 880, card 1 of 2.

### Docs
`docs/OPERATIONS.md` Goal writes and Deadline extensions, the CardRun row of `docs/ARCHITECTURE.md`, and `changelog.d/T0-EXTEND-DURABLE-INTENT.md`.

## Attempt evidence

RED commit 44f64db6 on base 6fb68a6a. A run of only acceptance 1 to 3, with the base `src/loop/controller.ts` and `src/core/types.ts` in a scratch copy: 3 tests, 0 pass, 3 fail. Acceptance 4 passes on the base, as the card states.

| Item | Proof | Result |
|---|---|---|
| 1 | `extend-running-card.test.ts` T0-EXTEND-DURABLE-INTENT acceptance 1 | RED on base (a card NOTE before the goal write), pass after |
| 2 | `extend-running-card.test.ts` T0-EXTEND-DURABLE-INTENT acceptance 2 | RED on base (no `deadlineMove`), pass after |
| 3 | `goal-owed.test.ts` T0-EXTEND-DURABLE-INTENT acceptance 3 | RED on base (a card NOTE before the goal write), pass after |
| 4 | `goal-owed.test.ts` T0-EXTEND-DURABLE-INTENT acceptance 4 | pass |
| 5 | `git diff` of the existing tests: lines :46, :105 and :144 only; other DoD tests unchanged | pass, DoD 261, 211 and 1 of each |
| 6 | Guard sweep, scratch copy, each row alone, after the repair | G1: items 1, 2 and 3 fail; G2: items 1 and 2 fail; G3: item 3 fails; G4: item 2 fails |
| 7 | `docs/OPERATIONS.md` Goal writes sentence and Deadline extensions bullet; `docs/ARCHITECTURE.md` CardRun row | written |
| 8 | `changelog.d/T0-EXTEND-DURABLE-INTENT.md`; `changelog-fragments.test.ts` | pass |

Repair of R3 decision 1.
- F1 (deadline-note-outside-goal-lock): the card NOTEs are now appended in a `finally` inside the goal-write callback, so inside the goal lock; the `finally` of `thenRuns` no longer appends them. That callback was the only site that appended them outside the lock. Test `goal-owed.test.ts` "R3 decision 1 F1": extension A to D1 fails on its extension NOTE, and extension B to D2 runs right after A leaves the goal lock; one NOTE for the move to LATER. It fails on candidate 76d932dd (two NOTEs) and passes after.
- F2 (empty-extension-by-regression): `deadlineMove.by` is `z.string()`, as `Deadlines` accepts an empty `by`; `from`, `to` and `key` keep their checks. Test `extend-running-card.test.ts` "R3 decision 1 F2": an extension with `by` '' moves both runs and stores the move. It fails on candidate 76d932dd (zod refuses the card-run write) and passes after.
- Paths the repair hunks handle, each with its test: goal write fails (acceptance 3 and 4: no card NOTE); extension NOTE append fails after the goal write (F1 test, and T1-GOAL-OWED acceptance 1 `append NOTE 1`: card NOTEs inside the lock); card-run write fails (acceptance 1); `by` empty (F2 test) or not empty (acceptance 1 to 3).
- Guard sweep after the repair, scratch copy, each row alone: G1 (`thenRuns` `finally` appends the NOTEs): items 1, 2 and 3 fail; G2: items 1 and 2 fail; G3: item 3 fails; G4: item 2 fails; G5 (flush after the lock, as candidate 76d932dd): the F1 test fails.

Diff, added plus deleted, after the repair: types.ts 2, controller.ts 31, extend-running-card.test.ts 95, goal-owed.test.ts 73, docs 6, changelog 1; total 208 against the estimate of 127, of which tests 168.
