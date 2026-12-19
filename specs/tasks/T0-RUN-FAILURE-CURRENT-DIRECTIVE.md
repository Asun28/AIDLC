---
id: T0-RUN-FAILURE-CURRENT-DIRECTIVE
title: "aidlc run returns the directive the controller derives after a failed provider call, so a report the worker made before the failure counts (issue 1203)"
status: todo
branch: T0-RUN-FAILURE-CURRENT-DIRECTIVE
worktree: D:\wt\AIDLC\T0-RUN-FAILURE-CURRENT-DIRECTIVE
allow_paths:
  - src/loop/run-driver.ts
  - src/cli/main.ts
  - tests/scenarios/run-driver.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-RUN-FAILURE-CURRENT-DIRECTIVE.md
  - specs/tasks/T0-RUN-FAILURE-CURRENT-DIRECTIVE.md
dod_command: npm run typecheck && node --test tests/scenarios/run-driver.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the provider call throws, gives a malformed result or gives an outcome other than `ok`, `runGoal` shall call `onFailure` once and then return the directive that `controller.next` gives.
  - R2. After such a failure, `runGoal` shall make no further provider call and no report.
  - R3. IF the failed call changed no goal or card-run state, THEN `runGoal` shall return a directive equal to the one it dispatched.
  - R4. IF that `controller.next` call throws, THEN `runGoal` shall reject with its error after the one `onFailure` call.
  - R5. The `onFailure` callback of `aidlc run` shall write `aidlc run: <reason>` on stderr and set exit status 1 when it is called.
  - R6. `docs/OPERATIONS.md` shall state: (a) thrown calls, malformed results and non-`ok` outcomes return the post-call directive; (b) prior worker reports count; (c) no second dispatch occurs; (d) the stderr reason survives a failed read; (e) this card and issue 1203.
  - R7. `changelog.d/T0-RUN-FAILURE-CURRENT-DIRECTIVE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/run-driver.test.ts`, new, `a failed dispatch returns the directive the controller derives after the call`. Nine rows: a T1 goal in PLAN, and a stub that acts, then fails by an `error` outcome, a throw or `null`. A `plan-produced` report gives `project-cards` at generation 0. `cancel` then `resume` gives `plan` at generation 1. No report gives the dispatched `plan` itself. Each row has one dispatch and one failure. RED on eb96133a: row `plan/error` gives `plan`. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, new, `a directive read that throws after a failure rejects after the one failure reason`. Rows `error` and `throw`; `controller.next` throws once the provider was called. `runGoal` rejects with that error after one dispatch and one reason naming `unavailable`. RED on eb96133a: `Missing expected rejection.` [R4] [dod arm 2]
  - 3. Existing tests of the DoD files pass, and no existing test line changes (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R2] [R3] [dod arm 2]
  - 4. Reviewer-verified against the diff: the `aidlc run` callback writes the stderr line and sets exit status 1; no deferred `failure` variable remains; stdout still gets the returned directive. [R5]
  - 5. Mutant sweep in the attempt evidence; each mutant runs alone. Each of the two failure exits gets three mutants. It returns the dispatched directive (items 1 and 2 fail). It continues the loop (item 1 fails). It reads the directive before `onFailure` (item 2 fails). [R1] [R2] [R4]
  - 6. The docs make the statements of R6 (reviewer-verified against the diff). The fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R6] [R7] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 74
tdd: true
diagnosis:
  root_cause: "`runGoal` reads the directive before the provider call and returns it from both failure exits (src/loop/run-driver.ts:96-103 on eb96133a). A worker that reported a transition before it failed has moved the goal on, unread."
  same_class: "`git grep -n 'return directive' -- src/loop/run-driver.ts` on eb96133a. Lines 32-75 return before any dispatch. Line 110 follows a dispatch that changed nothing. Line 115 follows a bookkeeping-only `plan` dispatch (non-goal)."
sweep: "Base eb96133a: the issue's cited lines are unchanged, and a row probe reproduced its table. origin/main e20831a6 changes none of the allow_paths files. docs/ARCHITECTURE.md line 10 says nothing about the failure exits. T0-RED-RECEIPT-NONBLANK edits another OPERATIONS.md paragraph (line 189). Before R3 the lane reruns the tests that call `runGoal`, tests/surface/cli-cwd-paths.test.ts and tests/surface/providers.test.ts."
forbid:
  - network
  - "a paid model call: every test uses MockProvider"
  - "a new state file, a retry or an automatic approval"
non_goals:
  - "the no-transition and bookkeeping failures (src/loop/run-driver.ts:108-116 on eb96133a): they keep the dispatched directive"
  - "a fallback to the dispatched directive when `controller.next` throws: the error propagates (R4)"
  - "a CLI test of a provider failure: it would start the `claude` binary, so R5 is reviewer-verified"
hygiene: "Prototype on eb96133a, `git diff --numstat` with `git add -N`: 59 lines outside the card file (run-driver.ts 5, main.ts 7, test 44, docs 2, fragment 1). Budget 74 is 125% of 59, rounded up. Lessons checked: T1-OPUS55-R3-3 (item 5), T1-RUNNER-SPLIT-ATTEMPT (cards impact tests), T0-CARD-SIZE-PATHS (base line numbers)."
---

# T0-RUN-FAILURE-CURRENT-DIRECTIVE

Issue: 1203

## Deliverable
After a failed provider call, `aidlc run` returns the directive the controller derives after the call. A report the worker made before the failure counts. The stderr reason, exit status 1 and the single dispatch stay.

## Size estimate
The issue caps the change below 100 changed lines over every file, counted with `git diff --numstat`. The prototype has 59. The lane adds about 15 lines of run records to this card file. The card PR, run records included, stays within the issue's cap at about 74. IF the card PR's total exceeds 99 changed lines, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/run-driver.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on eb96133a they fail as each states. Every other test of the DoD files passes.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 2 | RED at 1e2ef95c (base 6881efad): the two new tests | row `plan/error` gives `plan`; `Missing expected rejection.` |
| 1 to 3, 6, 7 | the DoD after the fix | exit 0; 47 tests, 47 pass |
| 4, 6 | the diff of `src/cli/main.ts`, `docs/OPERATIONS.md` and the fragment | for R3 |
| 5 | M1 to M6, each applied alone, then restored | M1, M2 fail items 1 and 2; M3, M4 fail item 1; M5, M6 fail item 2 |
| sweep | the other `runGoal` test files, `cli-cwd-paths`, `providers` | 136 tests, 0 fail, 3 skipped |

## PR summary
### What
After a failed provider call, `aidlc run` prints the directive the controller derives after the call, not the one it dispatched.
### Why / Intent
Issue 1203. A worker that reported a transition and then failed had moved the goal on, but the driver printed the old directive.
### How / Behaviour
Both failure exits of `runGoal` call `onFailure`, then return `controller.next`. The `aidlc run` callback writes the stderr reason and exit status 1 at once.
### System impact
CLI/API/state compatibility: only the printed directive after a failure changes. Exit status and stderr text stay.
Performance and resource lifetime: one more controller read on a failure.
Concurrency and locking: Not applicable: no new lock or write.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none.
Dependency changes: Not applicable: none.
### Tests and review
Two new tests in `run-driver.test.ts` cover nine failure rows and a directive read that throws.
Failure cases: an `error` outcome, a throw and a `null` result, each after a report, a new generation or no change.
Evidence and verification limits: the DoD passed on Windows. Not verified: the CLI callback by test, because it would start `claude`.
### Risk
Low: two return values and one callback change.
Failure and detection: a failed read after a failure rejects; the stderr reason is already written.
Rollback and state recovery: revert the commit; no state is left behind.
### Ownership
Card T0-RUN-FAILURE-CURRENT-DIRECTIVE, goal g-20261219081312-331e2b, issue 1203.
### Docs
`docs/OPERATIONS.md` (`aidlc run` paragraph) and `changelog.d/T0-RUN-FAILURE-CURRENT-DIRECTIVE.md`.
