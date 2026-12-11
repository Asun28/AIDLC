---
id: T0-SHIP-REFUTE-OWED
title: "The refutation `ATTEMPT_FINISHED` and promoted `ATTEMPT_STARTED` of a failed ship are owed in its result write, and the fault-point check drives a `dod-failed` ship"
status: merged
branch: T0-SHIP-REFUTE-OWED
worktree: D:\wt\AIDLC\T0-SHIP-REFUTE-OWED
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/journal-owed.test.ts
  - tests/scenarios/fault-points.test.ts
  - tests/scenarios/t0-flow.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - .claude/skills/verify-card-run-writes/SKILL.md
  - .claude/skills/verify-card-run-writes/references/not-covered.md
  - changelog.d/T0-SHIP-REFUTE-OWED.md
  - specs/tasks/T0-SHIP-REFUTE-OWED.md
dod_command: npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/t0-flow.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a failed ship refutes a recorded success, the card runner shall record its `ATTEMPT_FINISHED`, with `refutedBy` `ship <outcome>`, as owed in the result write.
  - R2. WHEN the ladder step of that refutation promotes a running repair, the card runner shall also record the promoted `ATTEMPT_STARTED` as owed in that write, with `startedAt`, the time of that write.
  - R3. The command shall append the events of R1 and R2 after the result write and before the failed `OPERATION_RESULT`, as on main.
  - R4. WHEN an append of R1 or R2 is lost, the command shall throw that error with the event left owed, and the next `card next` on the card shall append each owed event once, marked `completed: true`.
  - R5. With no fault, the events of R1 and R2 shall carry the data of main and their `eventKey`, and the promoted `ATTEMPT_STARTED` also `startedAt`, as every other owed `ATTEMPT_STARTED` does.
  - R6. `tests/scenarios/fault-points.test.ts` shall cover stage J, `card next` at SHIP after the R3 pass whose ship ends `dod-failed` once and then merges, with the fault-free end `FAULT_FREE_REFUTED` of section Stage J.
  - R7. `KNOWN_VIOLATIONS` shall pin `J/append OPERATION_ISSUED` (H9) and `J/record 1` (H10), each with the exact difference the check prints, and no other fault point of stage J.
  - R8. The Fault-point check paragraph of `docs/OPERATIONS.md` and its `DOC_SENTENCES` pins shall count ten covered commands and name stage J with its end.
  - R9. `SKILL.md` of verify-card-run-writes shall describe stage J under Coverage and count its tests under Run, and `references/not-covered.md` shall state that the check drives two failed ship results, the `ci-timeout` of stage I and the `dod-failed` of stage J.
  - R10. A new sentence in `docs/OPERATIONS.md` shall state that a failed ship's result write owes its refutation `ATTEMPT_FINISHED` and promoted `ATTEMPT_STARTED`, and that the command appends them after that write.
  - R11. The sentence of R10 shall follow the sentence that card T0-SHIP-APPENDS-OWED adds to the Audit paragraph on owed events.
  - R12. A new sentence at the end of the `docs/ARCHITECTURE.md` bullet starting `The card runner maps outcomes to states` shall make the statement of R10.
  - R13. `changelog.d/T0-SHIP-REFUTE-OWED.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/fault-points.test.ts`, stage J (section Stage J): a `COVERED` entry with the writes of section Stage J and an `ends` that checks directive `build`, state `BUILD` and one ship request; `endOf` gives `close with FAULT_FREE_REFUTED`; the check passes with the two pins of R7. RED on the base: the fault run of `J/append ATTEMPT_FINISHED` rests with an unpinned difference that holds `'journal.ATTEMPT_FINISHED fail': [1, 0]`. [R1] [R3] [R4] [R6] [R7] [dod arm 2]
  - 2. `tests/scenarios/journal-owed.test.ts`, new block `T0-SHIP-REFUTE-OWED`, the promotion fixture of acceptance 3 of T0-SHIP-LOST-APPEND-FAILED (:645-653), outcome `dod-failed`, the `ATTEMPT_STARTED` append lost. The command throws the injected error; `ATTEMPT_FINISHED` n 3 journaled; `ATTEMPT_STARTED` n 5 and the failed `OPERATION_RESULT` owed and not journaled. The next `card next` journals `ATTEMPT_STARTED` n 5 once, then the result once, each `completed: true`. The test keeps the command's time and calls `fx.advance(1000)` before that `card next`; the start's `startedAt` equals the kept time. RED on main: `ATTEMPT_STARTED` n 5 never journaled. [R2] [R4] [dod arm 2]
  - 3. Same block, the same fixture, no fault. The journal holds, in this order, `ATTEMPT_FINISHED` with data exactly `{ n: 3, outcome: 'fail', cause: 'ship dod-failed: dry-run outcome dod-failed', refutedBy: 'ship dod-failed', eventKey }`, `ATTEMPT_STARTED` with data exactly `{ n: 5, effort: 'high', escalated: true, promoted: true, from: 'medium', reason: 'ship-failure', startedAt, eventKey }` and the failed `OPERATION_RESULT`. Each `eventKey` is the key of the run's owed entry of that event. RED on main: no `eventKey` and no `startedAt`. [R2] [R3] [R5] [dod arm 2]
  - 4. `tests/scenarios/t0-flow.test.ts:4612`, the expected data of the promoted start, gains `startedAt` and `eventKey`. The other existing test lines the card changes are in `fault-points.test.ts`: `type Stage`, `startAt`, `endOf`, the pin pattern (`:878`) and the `DOC_SENTENCES` pin of R8. `node --test tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/audit.test.ts` passes; every other test of these and the DoD files that exists on the base passes with no line changed, among them acceptances 1 and 3 of T0-SHIP-LOST-APPEND-FAILED. [R3] [R5]
  - 5. The attempt evidence holds, for Extending the check of verify-card-run-writes, the run of one scratch break. The break removes the owed `ATTEMPT_FINISHED` entry and restores its direct append in `refuteDirective`. Stage J then fails on `J/append ATTEMPT_FINISHED` with `'journal.ATTEMPT_FINISHED fail': [1, 0]`, and the break is restored. The sync commit is not moved before CLOSE. [R6] [R9]
  - 6. RED receipt, each from a run with the base `src/` files written over the candidate files, then restored: the complete raw TAP of items 2 and 3, from a run with `--test-name-pattern`; the complete raw TAP of `node --test tests/scenarios/fault-points.test.ts` for item 1, where the judge test (`:868`) fails on the stage J difference. [R1] [R2] [R6]
  - 7. Reviewer-verified against the diff: `docs/OPERATIONS.md` makes R8, R10 and R11; `docs/ARCHITECTURE.md` makes R12; `SKILL.md` and `not-covered.md` make R9; `node --test tests/surface/templates.test.ts tests/surface/agent-text-audit.test.ts` passes. [R8] [R9] [R10] [R11] [R12]
  - 8. `node --test tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R13]
depends_on: [T0-SHIP-APPENDS-OWED]
budget: 115
tdd: true
sweep: "Main 6661af15. `git grep -n -E 'refutePatch|refuteDirective|promoted' -- src/loop/card-runner.ts src/core/effort.ts`. `refutePatch` (`:3571`) has two callers, the CI code defect `:3663` and the failed checks `:3683`, each paired with `refuteDirective` (`:3670`, `:3683`); its appends are `:3581` and `:3583`. The ladder step is `afterShipFailure` (`src/core/effort.ts:134-136`, `refuted` and `promoted`). Owed starts carry `startedAt: now` (`:1393`, `:1677`, `:1750`); the audit reads it on a recovered start (`src/audit/verifier.ts:116`). The promoted start's data is pinned at `tests/scenarios/t0-flow.test.ts:4612`; `card-continue-ci.test.ts` strips keys first. `journal-owed.test.ts:581` and `:645` pin the refutation events with a lost result. Fault-point check: `type Stage` `fault-points.test.ts:46`, stage I start `:120-127`, its pins `:707`, the pin pattern `:878`, `DOC_SENTENCES` `:815-818`; `docs/OPERATIONS.md:799`. Skill text: `SKILL.md:42-45`, `references/not-covered.md:17-19`. A scratch probe of stage J on main gave the writes, drive and end of section Stage J."
forbid: [network, a new file under src/, deleting or weakening an existing test, a pin for a fault point after the result write]
non_goals:
  - "the history result, the merge-unconfirmed stop result and `CI_RERUN`: card T0-SHIP-APPENDS-OWED"
  - "a fault-point stage for the transient CI rerun: its `ship` directive asks for `aidlc card ci-reconcile`, a move the check does not model"
  - "the promoted `ATTEMPT_STARTED` of `card continue` (card T1-CONTINUE-CI), which keeps its data"
  - "the recovery after pins H9 and H10: `aidlc ops reconcile`"
hygiene: "Issue 916, card 2 of 2; it builds on the `finish` composition of T0-SHIP-APPENDS-OWED. Lessons checked on 2026-12-09: a queued owed entry keeps its place (T1-DOD-GATE); read each operation before the next ship (T0-SHIP-LOST-APPEND-FAILED); the RED receipt is the complete raw TAP of a run of only the named tests (T0-INTAKE-ROUTE-FACTS). verify-card-run-writes: follow Extending the check; a fault point of stage J after the result write that differs is a bug for the skill's Findings, never a pin; move the sync commit only at CLOSE. The full fault-point run takes about 10 minutes."
---

# T0-SHIP-REFUTE-OWED

From issue 916, item 1 (the refutation events) and item 2. Card 2 of 2, after T0-SHIP-APPENDS-OWED.

## Deliverable
A lost refutation `ATTEMPT_FINISHED` or promoted `ATTEMPT_STARTED` of a failed ship no longer loses the event. The fault-point check drives a `dod-failed` ship and proves it.

## Design
`refutePatch` (`src/loop/card-runner.ts:3571-3578`) owes the events inside the result write, as `continueStop` does for a continuation (`:750`). The promoted start carries `startedAt: now`, as the owed starts at `:1393`, `:1677` and `:1750` do. The audit counts a recovered `ATTEMPT_STARTED` at its `startedAt` (`src/audit/verifier.ts:114-116`), so a late delivery is not work after a terminal disposition. `refuteDirective` (`:3579-3590`) appends nothing. `finish` places the refutation entries before the failed result and delivers all of them, as the command's own, after the caller's step.

## Stage J
- Start: the end of stage D's start (the R3 pass). The ship path returns `dod-failed`, exit 1, on its first call and merges after.
- Writes of the fault-free command, in order: `appendFileSync OPERATION_INTENT`, `appendFileSync REVIEW_REQUESTED`, `appendFileSync REVIEW_ADMITTED`, `appendFileSync OPERATION_ISSUED`, `renameSync`, `appendFileSync CARD_STATE`, `appendFileSync ATTEMPT_FINISHED`, `appendFileSync OPERATION_RESULT`.
- Drive: `build`, then `card attempt` success on `sha-fp`, then `card next` ships again and closes. The R2 and R3 passes of the candidate stand.
- `FAULT_FREE_REFUTED`: `FAULT_FREE_CLOSE` with attempts `[[1, 'fail'], [2, 'success']]`, operations `[['merge', 'failed', true], ['merge', 'succeeded', true]]`, and journal counts `ATTEMPT_STARTED` 2, `ATTEMPT_FINISHED success` 2, `ATTEMPT_FINISHED fail` 1 and `OPERATION_RESULT failed` 1 added. Two ship requests.

A probe of this fixture on main e54c5f25 (no write path changed since) (scratch file, outside the worktree) gave these writes, this drive and this end.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/t0-flow.test.ts
```
- Expected exit code: 0
- Assertion: the tests of items 1 to 3 fail on the base and pass after. Every other test of the DoD files passes with no line changed, except the lines acceptance 4 names.

## Budget
| Part | Lines |
|---|---|
| `src/loop/card-runner.ts` | 14 |
| `tests/scenarios/journal-owed.test.ts` | 30 |
| `tests/scenarios/fault-points.test.ts` | 40 |
| `tests/scenarios/t0-flow.test.ts` | 2 |
| `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` | 6 |
| `SKILL.md`, `not-covered.md` | 6 |
| Changelog fragment | 1 |
| Margin | 16 |
