---
id: T0-UNUSED-WAIT-EDGES
title: "The goal and release transition tables lose the `WAIT` edges that no command takes, so no accepted path reaches DONE without a mandatory guard (issue 1545)"
status: todo
branch: T0-UNUSED-WAIT-EDGES
worktree: D:\wt\AIDLC\T0-UNUSED-WAIT-EDGES
allow_paths:
  - src/core/goal-machine.ts
  - src/core/release-machine.ts
  - tests/core/mandatory-guards.test.ts
  - tests/core/release-machine.test.ts
  - docs/ARCHITECTURE.md
  - docs/plans/PLAN-aidlc-loop.md
  - changelog.d/T0-UNUSED-WAIT-EDGES.md
  - specs/tasks/T0-UNUSED-WAIT-EDGES.md
dod_command: npm run typecheck && node --test tests/core/mandatory-guards.test.ts tests/core/goal-machine.test.ts tests/core/release-machine.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `GOAL_TRANSITIONS` shall name `WAIT` as a next state of `RUN` alone, and shall give `WAIT` the next states `RUN`, `PLAN` and `STOP`.
  - R2. `RELEASE_TRANSITIONS` shall name `WAIT` as a next state of no state, and shall give `WAIT` the next state `STOP` alone.
  - R3. IF `intentAccepted`, `projectionAuthorized`, `requiredCardsClosed`, `integratedAcceptancePassed`, `closureComplete` or, for a production goal, `deliveryVerified` is false, THEN `assertGoalTransition` shall accept no path from PLAN to DONE.
  - R4. IF one guard of the release target is not met, THEN `assertReleaseTransition` shall accept no path from PREPARE to a delivered DONE. Package has `packageRunProof`. Staging has `candidateVerified`, `providersConfigured`, `stagingVerified` and staging authority. Production has those four, production authority, health `PASS` and `closureComplete`.
  - R5. WHERE a transition is not one of the removed edges, both functions shall answer as on 02333469.
  - R6. The two diagrams of `docs/ARCHITECTURE.md` shall show the edges of the tables, and `OBSERVE --> OBSERVE` with the text of the removed `OBSERVE --> WAIT`.
  - R7. The goal diagram of `docs/plans/PLAN-aidlc-loop.md` shall show a wait in PLAN and in DELIVER as an edge of that state to itself, and no `WAIT --> DELIVER`.
  - R8. `changelog.d/T0-UNUSED-WAIT-EDGES.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/core/mandatory-guards.test.ts :: `T0-UNUSED-WAIT-EDGES acceptance 1`: a search over the real function finds no path to DONE with one guard of R3 false, for a development and a production goal. With each guard true it finds the path PLAN, CARDS, RUN, VERIFY_ARC, then DELIVER for production, CLOSE, DONE. [R3] [R5] [dod arm 2]"
  - "2. Same file :: `T0-UNUSED-WAIT-EDGES acceptance 2`: the same search for each guard of R4 and each of the three targets, and the whole path of each target with every guard met. [R4] [R5] [dod arm 2]"
  - "3. Same file :: `T0-UNUSED-WAIT-EDGES acceptance 3`: the states that lead to WAIT and the next states of WAIT, compared whole, in both tables. [R1] [R2] [dod arm 2]"
  - "4. The other tests of the DoD pass. In tests/core/release-machine.test.ts only the title `reachable only from STAGE/WAIT` changes, to `from STAGE`. [R5] [dod arm 2]"
  - "5. Attempt evidence: each mutant alone fails a test: each of the 16 removed edges put back; `RUN` to `WAIT` or `WAIT` to `RUN` lost; each guard of R3 and R4 not read, at each place that reads it. [R1] [R2] [R3] [R4]"
  - "6. reviewer-verified against the diff: no other edge and no guard changes, and the texts of R6 to R8. [R5] [R6] [R7] [R8]"
depends_on: []
budget: 115
tdd: true
sweep: "On 02333469 `git grep -n -E 'transitionGoal\\(|transitionRelease\\(' -- src` finds each caller. A goal enters WAIT in `nextInRun` alone, from RUN. It leaves to RUN there, to PLAN in the `revision` report and to STOP in `persistStop`. No release call names WAIT: `nextAfterObserve` answers `WAIT`, and the runner then saves the attempt in OBSERVE."
forbid:
  - network
non_goals:
  - "the state `WAIT` itself, which stays in `GoalState` and `ReleaseState`, so a stored record still parses"
  - "a field that records where a wait began (option B of the issue)"
  - "a path that ends as `recovered`"
  - "a change of the target of a stored attempt by `aidlc report --result release-result`"
diagnosis:
  root_cause: "The tables hold edges into and out of WAIT that no code uses, and the guards are checked for the pair of states, not for the path."
  repro: "`assertGoalTransition` with `deliveryVerified` and `closureComplete` alone accepts PLAN, WAIT, DELIVER, CLOSE, DONE for a production goal. `assertReleaseTransition` with health `PASS` and `closureComplete` alone accepts PREPARE, WAIT, OBSERVE, CLOSE, DONE."
  same_class: "The search of acceptance 1 and 2 covers each other edge of both tables. The card state is derived from evidence and has no table."
doc_sync: "R6 and R7 are part of the card."
---

# T0-UNUSED-WAIT-EDGES

Issue: 1545

## Deliverable
For a fixed release target, no path that the exported goal and release transitions accept reaches a delivered DONE without a mandatory guard.

## Decisions
- Option A of the issue: the edges go. No command takes one, so no command changes.
- The accepted plan draws three of the removed edges, so it changes with the code, in these three lines only. `plans/README.md` asks for that: "If implementation departs from the plan, update the plan in the same commit." Its text on a planning wait and a provider wait stays, as an edge of the state to itself: that is what the code does.
- Two other guards were passed over on the way: `repairCycleAvailable` by DELIVER, WAIT, CARDS or RUN, and `intentAccepted` by PLAN, WAIT, CARDS. The same edges cause both.

## Contract change
A library caller that takes a removed edge now gets `GoalTransitionError` or `ReleaseTransitionError`.

## RED
All three tests fail on the base. Acceptance 1 finds six paths and acceptance 2 finds ten, each through WAIT. Acceptance 3 finds the 16 edges.

## Order
- docs/ARCHITECTURE.md is shared with T0-AUDIT-LOST-RECORDS and T0-DEFAULT-SESSION-RACE, which change other paragraphs. No two of the three run side by side. This card shares no file with T0-HOOK-NESTED-COMMANDS, T0-REVIEWER-ENV-NAMES or T0-KEEP-UNKNOWN-FIELDS.

## Attempt evidence
RED is commit 696da047: acceptance 1, 2 and 3 fail on the tables of the base, with 6 paths, 10 paths and the 16 edges.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-UNUSED-WAIT-EDGES acceptance 1` in tests/core/mandatory-guards.test.ts | pass; no path for 5 development and 6 production guards |
| 2 | `T0-UNUSED-WAIT-EDGES acceptance 2`, same file | pass; no path for 1 package, 4 staging and 7 production guards |
| 3 | `T0-UNUSED-WAIT-EDGES acceptance 3`, same file | pass |
| 4 | the DoD command | exit 0; 484 of 484 in the check:tree part of the typecheck, 64 of 64 in the test files |
| 5 | 35 mutants, each alone on a copy, with the three state machine test files | 35 killed; the unchanged copy passes |
| 6 | the answers of both functions against 02333469, for each pair of states and each target, with 256 sets of goal guards and 1024 sets of release guards; the diagrams of docs/ARCHITECTURE.md against the tables | only the 16 removed pairs differ; the diagrams have the edges of the tables and `OBSERVE --> OBSERVE` |

Mutants of item 5, by the test that fails:
- Each of the 16 removed edges put back, `RUN` to `WAIT` lost, `WAIT` to `RUN` lost: acceptance 3. `PLAN` to `WAIT` and `WAIT` to `DELIVER` also fail acceptance 1.
- `intentAccepted`, `projectionAuthorized`, `requiredCardsClosed`, `integratedAcceptancePassed` (at DELIVER and at CLOSE), `deliveryVerified`, `closureComplete` of the goal: acceptance 1.
- `candidateVerified`, `packageRunProof`, `providersConfigured` at STAGE, `stagingVerified` (at CHECKPOINT and at DONE), staging authority, production authority, health, `closureComplete` of the release: acceptance 2.
- `providersConfigured` at APPLY: the test `Q18/LC3` of tests/core/release-machine.test.ts. STAGE reads the same guard first, so the path search does not show it.

Guard sweep: the change adds no guard to `src/`. It removes table entries only.
