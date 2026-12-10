---
id: T0-RESUME-GATES
title: "A goal resumed with no revision re-enters PLAN with no card and CARDS otherwise, so planning, projection validation and the T2 checkpoint run before any dispatch"
status: merged
branch: T0-RESUME-GATES
worktree: D:\wt\AIDLC\T0-RESUME-GATES
allow_paths:
  - src/core/goal-machine.ts
  - tests/scenarios/resume-gates.test.ts
  - tests/core/goal-machine.test.ts
  - tests/scenarios/goal-owed.test.ts
  - tests/scenarios/prod-gate-generation.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-RESUME-GATES.md
  - specs/tasks/T0-RESUME-GATES.md
dod_command: npm run typecheck && node --test tests/scenarios/resume-gates.test.ts tests/core/goal-machine.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/prod-gate-generation.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/deadline.test.ts tests/scenarios/two-windows.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `resumedGoal` resumes a goal that is in `STOP` or stopped for time, it shall return the state `PLAN` for a goal with no card and `CARDS` for a goal with a card.
  - R2. WHEN a stopped goal without cards resumes without revision and passes existing admission and planning guards, `next` shall return `plan` without an accepted plan or `project-cards` with one.
  - R3. After existing admission guards pass, a resumed goal in `CARDS` shall return `project-cards` for an invalid projection, otherwise `checkpoint` when T2 lacks current-revision plan-checkpoint authorization.
  - R4. WHEN a resumed goal reaches projection validation with a valid, authorized projection, its derived next step shall journal exactly one `CARDS`-to-`RUN` `GOAL_STATE` event in the new generation.
  - R5. The `resumedGoal` comment, `docs/ARCHITECTURE.md` goal state table and `docs/OPERATIONS.md` resume section shall state (a) the stopped-goal PLAN/CARDS selection and (b) that projection validation and the T2 checkpoint precede dispatch.
  - R6. `changelog.d/T0-RESUME-GATES.md` shall hold one line that states the deliverable.
  - R7. WHILE a resumed goal is in `PLAN`, reporting `arc-verified` shall be refused.
acceptance:
  - 1. New `tests/scenarios/resume-gates.test.ts`, on the real `GoalController` of `makeFixture`. A T1 goal with no card is cancelled in PLAN and resumed: the resume report's returned goal snapshot has state `PLAN`, `next` returns `plan`, `report arc-verified` throws and the goal is not terminal. The same goal with an accepted plan gets `project-cards` in `PLAN`. [R1] [R2] [R7] [dod arm 2]
  - 2. Same file. A T2 goal whose plan checkpoint is `rejected` is resumed: the resume report's returned goal snapshot has state `CARDS`, `next` returns `checkpoint`, the goal holds no `plan-checkpoint` authorization and no card run exists. A T2 goal `approved` before the stop gets `run-card` in `RUN` after the resume. [R1] [R3] [R4] [dod arm 2]
  - 3. Same file. A T1 goal whose projected card has `branch` different from its id gets `project-cards` in `CARDS` before the stop and after the resume, with no card run. A T1 goal in `RUN` whose card file is removed gets `project-cards` in `CARDS` after the resume. [R3] [dod arm 2]
  - 4. Same file. A T0 goal and a T1 goal with a valid card, cancelled after their first `run-card`: the resume report returns a goal snapshot in `CARDS`; before a separate `next`, the stored goal is `RUN` at generation 1 and its journal contains exactly one generation-1 `GOAL_STATE`, from `CARDS` to `RUN`. The subsequent `next` returns `run-card` for the same card and adds no second transition. [R1] [R4] [dod arm 2]
  - 5. `tests/core/goal-machine.test.ts`, T0-GOAL-READMIT-MACHINE acceptance 1: its four rows run once with one card (`CARDS`, `CARDS`, `DONE`, `CARDS`) and once with none (`PLAN`, `PLAN`, `DONE`, `PLAN`); every other assertion of the row loop stays. [R1] [dod arm 2]
  - 6. `tests/scenarios/goal-owed.test.ts`: the fault row `a resume` gains `append GOAL_STATE 1`, the row `a resume whose derived stop follows` gains `append GOAL_STATE 1` and `record 3`, each recovered by `next`, and the owed-event row `a resume after a cancellation` lists `GOAL_STATE` after `GOAL_TAKEOVER`. `tests/scenarios/prod-gate-generation.test.ts:421` expects `CARDS`. No other line of the two files changes. [R4] [dod arm 2]
  - 7. Every other test of the DoD files passes with no line changed. [R1] [R2] [R3] [R4] [dod arm 2]
  - 8. Reviewer-verified against the diff. The source comment and both documents make statements (a) and (b) of R5, and the fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R5] [R6]
  - 9. The typecheck and `npm run check:tree` pass. [R1] [R3] [dod arm 1]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "`resumedGoal` (`src/core/goal-machine.ts:99`) puts every stopped goal in `WAIT`, and `next` sends `WAIT` to `nextInRun` (`src/loop/controller.ts:330`). The checks of `nextInPlan` and `nextInCards` (`controller.ts:384-397`: registry validation, the T2 plan checkpoint) run only on the way from `PLAN` and `CARDS`, so a goal stopped before them skips them. With no card, `selectArc` reports every card closed and the goal goes to `VERIFY_ARC`."
  same_class: "`readmittedGoal` (`goal-machine.ts:105`), used by a deadline extension, a ruling and a continuation, already re-enters through `CARDS`. A resume that carries a revision sets `CARDS` in the controller (`controller.ts:887`). `selectArc` with no card returns `done` (`src/core/arc.ts:136`); the resumed PLAN/CARDS paths check the projection before arc selection; direct RUN/WAIT behavior is unchanged."
sweep: "Main 8f66b534. `git grep -n -E 'resumedGoal\\(|readmittedGoal\\(' -- src` gives goal-machine.ts:99, :105 and controller.ts:876, :1175, :1347. Tests that pin the resumed state or its writes: goal-machine.test.ts:109, goal-owed.test.ts:207, :209, :304 and prod-gate-generation.test.ts:421; the first prototype suite identified resume-related failures in these three files; with their expectation changes the suite of all seven prototype changes has 0 failures."
forbid: [network, credentials]
non_goals:
  - "`src/loop/controller.ts`: unchanged; the check stays where `PLAN` and `CARDS` already make it"
  - "a goal that is not stopped when it is resumed (not in `STOP`, no time stop): keeps its state, as on main"
  - "a `DONE` goal: refused without a revision, as on main (card T0-DONE-GOAL-TERMINAL)"
  - "`selectArc` with an empty card list: still returns `done`"
  - "a deadline extension, a ruling and a continuation: `readmittedGoal` is unchanged"
hygiene: "Prototype on a copy of the tree at 8f66b534, `git diff --numstat`: src/core/goal-machine.ts 3 added, 1 deleted; new test 95 lines; goal-machine.test.ts 11 and 7; goal-owed.test.ts 3 and 3; prod-gate-generation.test.ts 1 and 1; with two doc sentences (4) and the fragment (1) the estimate is 130; budget 150 adds 15%. Mutants the prototype tests catch: `WAIT` for a goal with a card (acceptance 2 to 6), `CARDS` for a goal with no card (acceptance 1 and 5), the rule applied to a goal that is not stopped (acceptance 5, the `DONE` rows)."
---

# T0-RESUME-GATES

## Deliverable
A goal resumed with no revision passes the checks of PLAN or CARDS again, so it cannot reach DONE with no card, dispatch a card of an invalid projection, or dispatch a T2 card without the plan checkpoint.

## Context
Four runs on the real `GoalController` at 8f66b534, each a stop followed by `aidlc goal resume` with no revision and `aidlc next`:

```
T1 goal, no card, cancelled in PLAN            -> verify-arc; arc-verified -> CLOSE; next -> done (DONE with no card and no plan)
T2 goal, plan checkpoint rejected              -> run-card T2-ALPHA, 0 plan-checkpoint authorizations
T1 goal, card with a blocking finding          -> run-card T1-BETA (project-cards before the stop)
T1 goal, plan accepted, no card projected      -> verify-arc
```

The resumed goal makes one more journaled step, `CARDS` to `RUN`, inside the resume command. `tests/scenarios/goal-owed.test.ts` fails each write of that command in turn; with the two new write points added to its rows the prototype passes, so the recovery holds at each of them. A T2 plan-checkpoint authorization is bound to the revision, not the generation, so an approved T2 goal is not asked again.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/resume-gates.test.ts tests/core/goal-machine.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/prod-gate-generation.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/deadline.test.ts tests/scenarios/two-windows.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 6 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype scenario test on the tree at 8f66b534 | 5 of 5 tests fail |
| Prototype scenario test with the prototype change | pass 5 of 5 |
| The three changed test files with the changes of acceptance 5 and 6 | pass (71 tests with `resume-done-goal.test.ts`) |
| Prototype scenario test after round 3 (stored state and journal read before a separate `next`), 98 lines | 5 of 5 fail on main, 5 of 5 pass |
| Found by | a Claude agent's scenario run (cases 1 and 2); Codex round 2 gave the rule for every goal with a card; Claude ran cases 3 and 4 |
| Full suite with all seven prototype changes together | 8,130 tests: 8,084 pass, 0 fail, 46 skipped (`_local/four-goals-consensus/suite-all.txt`) |
| Codex agreement | round 2 AGREE on the item; round 3 AMEND, every amendment applied; round 4 CONFIRMED (`_local/four-goals-consensus/codex-round4.md`) |

## Attempt evidence
Base 4a213b7e (main after T0-QUOTA-DELAY-BOUND), Node 22.23.1, Windows 11.

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1` of `tests/scenarios/resume-gates.test.ts` | RED at 6f69142a (tests only): resumed state `WAIT`, `arc-verified` accepted. GREEN: ok |
| 2 | both `acceptance 2` tests of the same file | RED at 6f69142a: state `WAIT`, `run-card` dispatched. GREEN: ok |
| 3 | `acceptance 3` of the same file | RED at 6f69142a: state `WAIT`. GREEN: ok |
| 4 | `acceptance 4` of the same file | RED at 6f69142a: state `WAIT`, no `CARDS->RUN` event. GREEN: ok |
| 5 | `T0-GOAL-READMIT-MACHINE acceptance 1` of `tests/core/goal-machine.test.ts`, eight rows | RED at 6f69142a. GREEN: ok |
| 6 | `tests/scenarios/goal-owed.test.ts` rows `a resume`, `a resume whose derived stop follows`, `a resume after a cancellation`; `prod-gate-generation.test.ts:421` expects `CARDS` | RED at 6f69142a. GREEN: ok |
| 7 | the other DoD files, no line changed (`resume-done-goal`, `journal-owed`, `card-terminal-goal`, `review-rule-goal`, `deadline`, `two-windows`) | pass |
| 8 | `resumedGoal` comment, `docs/ARCHITECTURE.md` goal state table (DONE / STOP row), `docs/OPERATIONS.md` Deadline extensions (resume bullet); `changelog.d/T0-RESUME-GATES.md`, one line; `changelog-fragments.test.ts` | pass |
| 9 | `npm run typecheck` (tsc, then `npm run check:tree`) | exit 0; check:tree 459 pass, 0 fail |

DoD: exit 0; check:tree 459 pass, 0 fail; card tests 196: 195 pass, 0 fail, 1 skipped.

Other test files that resume a goal or that `cards impact` lists for `goal-machine.ts`, with `prose` and `readme`: 615 tests, 607 pass, 0 fail, 8 skipped.
The 37 test files that read `docs/ARCHITECTURE.md`: 1,231 tests, 1,222 pass, 0 fail.

Guard sweep (each loosened form applied alone; `resume-gates.test.ts` and `goal-machine.test.ts` run; source restored):
| Guard | Loosened form | Result |
|---|---|---|
| stopped: `stop.reason === 'time'` arm | removed | goal-machine acceptance 1 fails (RUN rows) |
| stopped: `state === 'STOP'` arm | removed | goal-machine acceptance 1 and resume-gates acceptance 1 to 4 fail |
| stopped | every goal stopped | goal-machine acceptance 1 fails (DONE rows) |
| `cards.length === 0` gives PLAN | `cards.length <= 1` | goal-machine acceptance 1 and resume-gates acceptance 2 to 4 fail |
| `cards.length === 0` gives PLAN | always CARDS | goal-machine acceptance 1 and resume-gates acceptance 1 fail |
| CARDS with a card | always PLAN | goal-machine acceptance 1 and resume-gates acceptance 2 to 4 fail |
| PLAN and CARDS | swapped | goal-machine acceptance 1 and resume-gates acceptance 1 to 4 fail |
| CARDS with a card | WAIT, as on main | goal-machine acceptance 1 and resume-gates acceptance 2 to 4 fail |

## PR summary

### What
A goal resumed with no revision re-enters PLAN when it has no card, else CARDS. Before, it resumed in WAIT. A T1 goal cancelled in PLAN then reached DONE with no card.

### Why / Intent
`resumedGoal` put every stopped goal in WAIT, and `next` sends WAIT to the run step. The PLAN and CARDS checks then never ran: registry validation and the T2 plan checkpoint. The controller was left unchanged; the checks stay where PLAN and CARDS already make them.

### How / Behaviour
`resumedGoal` in `src/core/goal-machine.ts` selects PLAN for a stopped goal with no card, else CARDS. A goal that is not stopped keeps its state. The controller then runs its existing PLAN and CARDS steps before any dispatch.

### System impact
A resume now journals one more `GOAL_STATE` event, CARDS to RUN, when the projection is valid and authorized.
CLI/API/state compatibility: `aidlc goal resume` returns a goal in PLAN or CARDS, not WAIT. No option, exit code or record shape changes.
Performance and resource lifetime: Not applicable: one more goal write on a valid resume; no process or file handle.
Concurrency and locking: Not applicable: no new lock; the resume writes through the existing goal write path.

### Security
Permissions and trust boundaries: a resumed T2 goal again needs the plan checkpoint before a card runs.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: nothing new is logged or stored.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/resume-gates.test.ts` runs five resume cases on the real `GoalController`. Three existing tests change pinned expectations from WAIT to CARDS or PLAN.
Failure cases: no card, a rejected T2 checkpoint, a card with a blocking finding, a removed card file, and the fault rows of `goal-owed.test.ts`.
Evidence and verification limits: the DoD passed on Windows 11 with Node 22.23.1. CI runs the full suite and the build.

### Risk
Medium: every resume of a stopped goal takes a new path through PLAN or CARDS.
Failure and detection: a wrong state skips or repeats a check; the scenario and fault-point tests fail.
Rollback and state recovery: revert the commit; stored goals keep their state.

### Ownership
Card T0-RESUME-GATES, goal g-20261210002052-4c0229.

### Docs
`docs/ARCHITECTURE.md` (goal state table) and `docs/OPERATIONS.md` (Deadline extensions) state the rule. `changelog.d/T0-RESUME-GATES.md` records the change.
