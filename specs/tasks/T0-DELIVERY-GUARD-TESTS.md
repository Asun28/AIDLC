---
id: T0-DELIVERY-GUARD-TESTS
title: "Goal machine tests check VERIFY_ARC -> DELIVER without passed acceptance and DELIVER -> CARDS without a repair cycle, on each delivery target (issue 1228)"
status: todo
branch: T0-DELIVERY-GUARD-TESTS
worktree: D:\wt\AIDLC\T0-DELIVERY-GUARD-TESTS
allow_paths:
  - tests/core/goal-machine.test.ts
  - specs/tasks/T0-DELIVERY-GUARD-TESTS.md
dod_command: npm run typecheck && node --test tests/core/goal-machine.test.ts tests/scenarios/arc-verified-evidence.test.ts tests/scenarios/goal-close-stages.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For each of the targets `package`, `staging`, `production`, `migration` and `operations`, a new test of `tests/core/goal-machine.test.ts` shall assert that `transitionGoal` from VERIFY_ARC to DELIVER throws `/integrated acceptance not passed/` with `integratedAcceptancePassed` absent or false.
  - R2. For each of those five targets, the test of R1 shall assert that `transitionGoal` with `integratedAcceptancePassed` true returns a goal equal to the input apart from state DELIVER, and leaves the input unchanged.
  - R3. For each of those five targets, a new test of `tests/core/goal-machine.test.ts` shall assert that `transitionGoal` from DELIVER to CARDS throws `/repair cycle already used/` with `repairCycleAvailable` absent or false, and returns state CARDS with it true.
  - R4. The card shall leave every existing line of `tests/core/goal-machine.test.ts`, the CLOSE and development-only checks included, and every file under `src/` unchanged.
acceptance:
  - 1. The new test `T0-DELIVERY-GUARD-TESTS acceptance 1` passes on unchanged `src/`. [R1] [R2] [dod arm 2]
  - 2. The new test `T0-DELIVERY-GUARD-TESTS acceptance 2` passes on unchanged `src/`. [R3] [dod arm 2]
  - 3. Mutant sweep, in the attempt evidence. Each mutant of the Mutants table, applied alone in a disposable checkout of the candidate, fails the test that its row names. [R1] [R2] [R3]
  - 4. Every existing test of the three DoD files passes. No existing line of `tests/core/goal-machine.test.ts` changes (reviewer-verified). [R4] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 26
tdd: false
sweep: "Main 06e53d38; the cited files are unchanged on 8340b449. `src/core/goal-machine.ts`: the CARDS repair guard :55, the DELIVER guards :64-65, `transitionGoal` :83-93. Neither it nor `tests/core/goal-machine.test.ts` changed since the issue's commit 85278e07. No open card lists either file."
forbid:
  - network
  - credentials
non_goals:
  - "a controller path from DELIVER to CARDS: no report result on main takes it, and the issue names the exported contract (`src/index.ts:19`)"
  - "mutant X1, `transitionGoal` writing into its input on every transition: main's goal-machine and arc-verified-evidence tests already fail 2 tests on it"
hygiene: "Issue 1228, from the test audit of 85278e07. Lessons T0-TEST-GIT-HELPER and T0-CARDS-VALIDATE-WORKTREE apply to the mutant anchors. No behaviour of aidlc changes, so no changelog fragment and no document change."
doc_sync: none
---

# T0-DELIVERY-GUARD-TESTS

Issue: 1228

## Deliverable
`tests/core/goal-machine.test.ts` fails on seven one-line mutants of `src/core/goal-machine.ts` that main's goal-machine and goal scenario tests pass.

## Mutants
Lines of `src/core/goal-machine.ts` on 06e53d38. M1 and M2 are the issue's. Each row names the assertion it fails.

| Id | Change | Fails |
|---|---|---|
| M1 | the DELIVER acceptance check (:64) deleted | acceptance 1, absent flag |
| M2 | `from === 'DELIVER'` dropped from the CARDS repair guard (:55) | acceptance 2, absent flag |
| M3 | `!guards.integratedAcceptancePassed` made `=== undefined` (:64) | acceptance 1, false flag |
| M4 | `!guards.repairCycleAvailable` made `=== undefined` (:55) | acceptance 2, false flag |
| M5 | `transitionGoal` writes the new state into its input on DELIVER only (:85) | acceptance 1, input unchanged |
| M6 | `goal.target === 'development'` made `goal.target !== 'staging'` (:65) | acceptance 1, true flag on `package` |
| M7 | the CARDS repair guard refuses DELIVER with the cycle available (:55) | acceptance 2, true flag |

## Mutation evidence replacing RED
The new tests pass on main, so no commit of the branch fails for the right reason. The card sets `tdd: false`, so the loop asks no RED receipt. `aidlc card attempt` records the success with `--dod-receipt` alone. The mutant sweep of item 3 replaces RED and creates no RED receipt. Anchor each mutant on text that occurs once, and refuse a mutant whose text is absent. Run each mutant in a detached `git worktree add` of the candidate with a `node_modules` junction, never in the card worktree. Record each result in `## Attempt evidence`.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. The card PR, run records included, stays at most 99 changed lines. The card is registered on main first, so the PR changes this file by run records only. The prototype has 20 lines outside the card file. That leaves 79 lines for run records and R3 repairs, or 73 at the budget of 26. Recent card PRs wrote 34 to 46 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/goal-machine.test.ts tests/scenarios/arc-verified-evidence.test.ts tests/scenarios/goal-close-stages.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 4 pass, and the typecheck is clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1228/`, Windows 11, Node 22.23.1, on 06e53d38. The prototype adds 20 lines and deletes none (`proto.diff`). Main's three files pass 27 of 27 (`base.txt`). DoD exit 0: `check:tree` 470 of 470, then 29 of 29 (`dod.txt`). Each of M1 to M7 typechecks and passes main's three files, 27 of 27. Each fails the assertion its row names (`mutants.txt`). M6 passes main because `staging` is the only target the three files deliver.

## PR summary
### What
`tests/core/goal-machine.test.ts` gains two tests. They check VERIFY_ARC -> DELIVER and DELIVER -> CARDS on the five delivery targets.
### Why / Intent
Issue 1228: one-line mutants of both delivery guards passed every goal-machine and goal scenario test. The card adds tests only.
### How / Behaviour
Acceptance 1 checks the acceptance flag absent, false and true, the returned goal and the unchanged input. Acceptance 2 checks the repair flag absent, false and true.
### System impact
Not applicable: only a test file changes.
CLI/API/state compatibility: Not applicable: no code changes.
Performance and resource lifetime: Not applicable: two fast unit tests.
Concurrency and locking: Not applicable: no shared state.
### Security
Permissions and trust boundaries: Not applicable. Untrusted input: Not applicable: literal values only.
Secrets and personal data: none. Dependency changes: none.
### Tests and review
The new tests fail on each mutant M1 to M7 of the card, and main's three DoD files pass on each.
Failure cases: a deleted or narrowed guard, a guard that refuses a valid move, and a write into the input goal.
Evidence and verification limits: DoD exit 0 on Windows 11, 29 of 29 pass. CI runs the full suite.
### Risk
Low: tests only.
Failure and detection: a later change to either delivery guard fails these tests.
Rollback and state recovery: revert the commit; no state.
### Ownership
Card T0-DELIVERY-GUARD-TESTS, goal g-20261219145210-50cca7, issue 1228.
### Docs
Not applicable: no behaviour of aidlc changes.

## Attempt evidence
`tdd: false`: no RED receipt. Mutant sweep on candidate 5afb5048 in a detached worktree, since removed (`_local/lanes/T0-DELIVERY-GUARD-TESTS/mutants.txt`).

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-DELIVERY-GUARD-TESTS acceptance 1` | pass |
| 2 | `T0-DELIVERY-GUARD-TESTS acceptance 2` | pass |
| 3 | M1 absent flag, M3 false flag, M5 input unchanged (:64), M6 true flag on `package` (:63) fail acceptance 1; M2 absent flag, M4 false flag, M7 true flag fail acceptance 2; main's three files pass each, 27 of 27 | 7 of 7 killed |
| 4 | DoD: 29 of 29 pass; `git diff` adds 20 test lines and deletes none | pass |
| 5 | `npm run typecheck` exit 0, check:tree included | pass |

Guard sweep: the tests add no guard, and `src/` does not change.
