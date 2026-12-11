---
id: T0-GOAL-READMIT-MACHINE
title: "`src/core/goal-machine.ts` builds the resumed goal as `resumedGoal` and the re-admitted goal as `readmittedGoal`, and the controller's resume, deadline extension and card-lift re-admission call them"
status: merged
branch: T0-GOAL-READMIT-MACHINE
worktree: D:\wt\AIDLC\T0-GOAL-READMIT-MACHINE
allow_paths:
  - src/core/goal-machine.ts
  - src/loop/controller.ts
  - tests/core/goal-machine.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-GOAL-READMIT-MACHINE.md
  - specs/tasks/T0-GOAL-READMIT-MACHINE.md
dod_command: npm run typecheck && node --test tests/core/goal-machine.test.ts tests/scenarios/amendment.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/deadline.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/audit.test.ts tests/scenarios/goal-close-stages.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/surface/stop-journal.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `resumedGoal(goal)` of `src/core/goal-machine.ts` shall return a goal in state `WAIT` when the input's stop reason is `time` or its state is `STOP`, and in the input's state otherwise.
  - R2. `resumedGoal(goal)` shall return a goal with `generation` one higher, `terminal` false, `stop` undefined, `linkedFrom` `<id>@<input generation>`, the state of R1, and every other field equal to the input's.
  - R3. `readmittedGoal(goal)` of `src/core/goal-machine.ts` shall return a goal with state `CARDS`, `terminal` false, `stop` undefined, and every other field equal to the input's.
  - R4. For the same state, clock and session, the resume, the deadline extension and the card-lift re-admission of `GoalController` shall write the records and journal lines, and return the results, that they give on the base.
  - R5. `src/loop/controller.ts` shall hold one match of `/terminal: false/g`, the one in `createGoal`.
  - R6. The library shall export `resumedGoal` and `readmittedGoal`.
  - R7. `changelog.d/T0-GOAL-READMIT-MACHINE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/goal-machine.test.ts`, new test `T0-GOAL-READMIT-MACHINE acceptance 1`, through a namespace import of `src/core/goal-machine.ts`, on the Resume rows with the file's `goal()` fixture. Each output deep-equals the input with the row's state and the R2 fields; the input is unchanged. [R1] [R2] [dod arm 2]
  - 2. Same file, test `acceptance 2`. For a terminal goal in STOP for `time`, and one in STOP for `review` with stop `cards` `['T1-A']`, `readmittedGoal` returns the input with the R3 fields; the input is unchanged. [R3] [dod arm 2]
  - 3. Same file, test `acceptance 3`. The matched texts of `/terminal: false/g` in `src/loop/controller.ts` deep-equal `['terminal: false']`. [R5] [dod arm 2]
  - 4. The base tests of the DoD files pass with no line changed. They hold the resumes of `amendment.test.ts` and `resume-done-goal.test.ts`, the time re-admissions of `deadline.test.ts` and `extend-running-card.test.ts`, the lifts of `review-rule-goal.test.ts`, `card-continue-goal.test.ts` and `adopt-merge-stopped-goal.test.ts`, the concurrent re-admissions of `tests/scenarios/goal-update.test.ts`, and the re-admission rows of `audit.test.ts`. [R4] [dod arm 2]
  - 5. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains the two names), `tests/surface/export-importers.test.ts` and `tests/surface/layers.test.ts`. [R6] [dod arm 1]
  - 6. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R7] [dod arm 2]
  - 7. RED receipt: the complete raw TAP of items 1 to 3 on the base. Items 1 and 2 fail with `is not a function`; item 3 fails with four matches. [R1] [R2] [R3] [R5]
  - 8. Reviewer-verified against the diff. The resume builds its takeover with `resumedGoal(goal)`; the extension calls `readmittedGoal(extended)`; `actAndReadmit` returns `readmittedGoal(current)`. Each admission check, journal append and goal write keeps its order. [R4]
depends_on: []
budget: 80
tdd: true
sweep: "Main 429b550a, greps for `terminal: false` and `stop: undefined` in `src/loop/controller.ts`. Goal re-admissions: `:821` (`report` result `resume`: `generation`, `terminal`, the WAIT rule, `stop`, `linkedFrom`), `:1115` (`extendDeadline`, a time stop, from `extended`), `:1279` (`actAndReadmit`, for `ruleFinding`, `continueCard` and `adoptMerge`). Kept: `:238` (`createGoal`) and `:1134`, a card run. `GOAL_TRANSITIONS` `:19-20` gives STOP and DONE no exits, and `assertGoalTransition` `:50` refuses every transition of a terminal goal. `src/index.ts:19` re-exports `goal-machine.ts`; `controller.ts:24` already imports it. Text readers of controller.ts: `directive-base.test.ts:13`, `enum-once.test.ts:19`, `op-clock.test.ts:198`, `task-ps1-argv.test.ts:86`, `bench.test.ts:253`, `review-bench.test.ts:424`. Of goal-machine.ts, only those two whole-source readers read the text. Issue 541 cited `:814`, `:1108` and `:1235` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "the one `goalFinished` predicate of issue 541: card T0-GOAL-READMIT-FINISHED"
  - "a third function for the extension: the extension and the card-lift re-admission build the same record, so both call `readmittedGoal`"
  - "`GOAL_TRANSITIONS` and the terminal refusal of `assertGoalTransition`: STOP and DONE keep no exits; the re-admission stays outside the transition table"
  - "the admission checks, journal order and lease writes of the three controller sites, and `docs/ARCHITECTURE.md`, whose re-admission rules do not change"
  - "the STOP-and-terminal check of `actAndReadmit` (`controller.ts:1273`) and the `terminal`-only reads"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Items 1 and 2 compare whole records, not chosen fields (T0-SHIP-CI-WAIT-RESULTS). Item 3 asserts on the matched texts (T0-TEMP-CHECKOUT-BENCH). Bind fixture overrides to a const if tsc refuses an excess property (T0-LEASE-RULES-CORE). The guard sweep drops each clause of the R1 state rule, and the resume rows hold a row for each (T0-JOURNAL-PAYLOAD-AUDIT). No new src file, so the bench startFsCalls count does not move; run `npm run build && npm run bench -- --check` before the first review (docs/OPERATIONS.md, Loop benchmark). Wait for the DoD exit; edit no test while a run reads it; check `loopDod.timedOut` and cite the loop-run DoD time (T0-TEMP-CHECKOUT-REPRO, T0-LOCK-ORDER-HARNESS, T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. controller.ts and goal-machine.ts are not in the verify-card-run-writes coverage record. Busy: T0-LEASE-RULES-LOOP (running) changes lease checks in controller.ts; after its PR merges, the lane re-checks every line of the sweep. Overlap: public-surface.txt with queued cards. Base DoD tests on main 429b550a, without typecheck and new tests: 230 s, 262 tests, 258 pass, 4 skipped, and 27 s for `tests/scenarios/goal-update.test.ts` (14 pass). Issue 541, audit index 532; card 1 of 2."
---

# T0-GOAL-READMIT-MACHINE

From issue 541 (audit index 532). Card 1 of 2, before T0-GOAL-READMIT-FINISHED.

## Deliverable
The goal machine builds the resumed goal and the re-admitted goal; the controller's three re-admission sites call it and write the same records as before.

## Resume rows
`resumedGoal` on `goal()` of `tests/core/_fixtures.ts` (id `g1`, generation 0) with these overrides; each output has `generation` 1, `terminal` false, `stop` undefined and `linkedFrom` `g1@0`.

| Input state | `terminal` | Stop reason | Output state |
|---|---|---|---|
| `STOP` | true | `time` | `WAIT` |
| `STOP` | true | `review` | `WAIT` |
| `DONE` | true | none | `DONE` |
| `RUN` | true | `time` | `WAIT` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/goal-machine.test.ts tests/scenarios/amendment.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/deadline.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/audit.test.ts tests/scenarios/goal-close-stages.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/surface/stop-journal.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 fail on the base and pass after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/goal-machine.ts` | 14 |
| `src/loop/controller.ts` | 8 |
| `tests/core/goal-machine.test.ts` | 40 |
| `tests/surface/public-surface.txt` | 2 |
| Changelog fragment | 1 |
| Margin | 15 |
