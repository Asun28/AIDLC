---
id: T0-GOAL-READMIT-FINISHED
title: "`src/core/types.ts` defines the finished-goal test as `goalFinished`, and the four checks of `terminal`, `DONE` and `STOP` in the controller, the card-goal refusal and the hooks call it"
status: merged
branch: T0-GOAL-READMIT-FINISHED
worktree: D:\wt\AIDLC\T0-GOAL-READMIT-FINISHED
allow_paths:
  - src/core/types.ts
  - src/core/card-goal.ts
  - src/loop/controller.ts
  - src/hooks/index.ts
  - tests/core/goal-finished.test.ts
  - tests/surface/public-surface.txt
  - package.json
  - tests/surface/check-tree.test.ts
  - changelog.d/T0-GOAL-READMIT-FINISHED.md
  - specs/tasks/T0-GOAL-READMIT-FINISHED.md
dod_command: npm run typecheck && node --test tests/core/goal-finished.test.ts tests/core/types.test.ts tests/core/card-goal.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/ownership-wait.test.ts tests/infra/board.test.ts tests/scenarios/prod-gate-generation.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/surface/lease-ttl-once.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `goalFinished(goal)` of `src/core/types.ts` shall return true exactly when `goal.terminal` is true or `goal.state` is `DONE` or `STOP`.
  - R2. For the same state, environment and time, `GoalController.next`, the board's live owners, `terminalGoalRefusal` and the release-approval scan of the PreToolUse hook shall return and write what they return and write on the base.
  - R3. No `.ts` file under `src/` shall hold a match of `/goal\.state [!=]== '(?:DONE|STOP)' (?:\|\||&&) goal\.state [!=]== '(?:DONE|STOP)'/g`.
  - R4. The library shall export `goalFinished`.
  - R5. `changelog.d/T0-GOAL-READMIT-FINISHED.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/goal-finished.test.ts`, new, test `T0-GOAL-READMIT-FINISHED acceptance 1`, through a namespace import of `src/core/types.ts`. With `terminal` false, `goalFinished` is true for `DONE` and `STOP`. It is false for each other state of `GoalState`. With `terminal` true, it is true for `RUN` and `CARDS`. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`. Over the `.ts` files under `src/`, the matched texts of the R3 regex deep-equal `[]`. [R3] [dod arm 2]
  - 3. The base tests of the DoD files pass with no line changed. They hold the terminal-goal directives of `directive-base.test.ts`, the refusal rows of both `card-goal.test.ts` files and `card-terminal-goal.test.ts`, the owner rows of `ownership-wait.test.ts` and `board.test.ts`, and the approval rows of `prod-gate-generation.test.ts` and `hooks.test.ts`. [R2] [dod arm 2]
  - 4. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains the name), `tests/surface/export-importers.test.ts` and `tests/surface/layers.test.ts`. [R4] [dod arm 1]
  - 5. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R5] [dod arm 2]
  - 6. RED receipt: the complete raw TAP of items 1 and 2 on the base. Item 1 fails with `is not a function`; item 2 fails with four matches. [R1] [R3]
  - 7. Reviewer-verified against the diff. `controller.ts` `nextInScope` and `liveOwners` and `hooks/index.ts` call `goalFinished(goal)`; `terminalGoalRefusal` returns early on `!goalFinished(goal)`. No other condition of the four sites changes. [R2]
  - 8. `npm run build && npm run bench -- --check` exits 0 before the first review, as `docs/OPERATIONS.md` (Loop benchmark) asks of a card that changes a hook. The attempt evidence holds its output. [R2]
  - 9. `tests/core/goal-finished.test.ts` is added to the `check:tree` script of `package.json` and to `FILES` of `tests/surface/check-tree.test.ts`, at its sorted place in both. `npm run typecheck` exits 0, with acceptance 1 and 4 of `check-tree.test.ts`. [R3] [dod arm 1]
depends_on: [T0-GOAL-READMIT-MACHINE]
budget: 63
tdd: true
sweep: "Refreshed on main a230896a (2026-12-08), after T0-GOAL-READMIT-MACHINE (PR 858) and T0-LEASE-RULES-LOOP (PR 848) merged: the R3 regex matches exactly `src/loop/controller.ts:269` and `:401`, `src/core/card-goal.ts:58` and `src/hooks/index.ts:468`; the kept sites are `src/cli/main.ts:97` and `src/loop/controller.ts:1138` and `:1275`; `goalFinished` does not exist yet. The rest of this field is from main 429b550a. A grep of the R3 regex over `src/` finds four: `src/loop/controller.ts:267` (`nextInScope`), `:399` (`liveOwners`, STOP before DONE), `src/core/card-goal.ts:58` (`terminalGoalRefusal`, the negated form) and `src/hooks/index.ts:473` (the release-approval scan). Kept: `src/cli/main.ts:97` (`goalEnded`, terminal or DONE), `controller.ts:1136` (a card run), `controller.ts:1273` (STOP and terminal) and the `terminal`-only reads. `hooks/index.ts:38` already imports values of `types.ts`, so the hook journeys load no new module. `card-goal.ts` imports nothing today; it gains an import of `types.ts`, which every caller of it already loads. Text readers: `base-sync-jsdoc.test.ts:28`, `enum-once.test.ts:29`, `grace-once.test.ts:18` (types.ts); `lease-ttl-once.test.ts:37`, `:46` (hooks); `directive-base.test.ts:13`, `enum-once.test.ts:19`, `op-clock.test.ts:198`, `task-ps1-argv.test.ts:86` (controller.ts); `bench.test.ts:253`, `review-bench.test.ts:424` (all of src). Issue 541 cited `controller.ts:263`, `:393`, `card-goal.ts:56` and `hooks/index.ts:457` at fc3b8684. At c2efecc5, `check:tree` of `package.json` does not list `tests/core/goal-finished.test.ts`; acceptance 4 of `tests/surface/check-tree.test.ts` fails on a test file that reads `src/` whole and is not listed."
forbid: [network, credentials]
non_goals:
  - "the `terminal`-only reads, `goalEnded` of `src/cli/main.ts` and the STOP-and-terminal check of `actAndReadmit`: issue 541 keeps them as they are"
  - "a home in `src/core/goal-machine.ts`: the hooks do not load that module, so the hook journeys would load one more module; `types.ts` is already loaded"
  - "the re-admission functions of issue 541: card T0-GOAL-READMIT-MACHINE"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Item 2 asserts on the matched texts (T0-TEMP-CHECKOUT-BENCH). Write the R3 regex through a script file that builds each backslash with String.fromCharCode(92), and read its bytes back before RED (T0-GATE-LINE-SHIP, T0-MERGE-TOKEN-ONE). The guard sweep drops each of the three clauses of `goalFinished`. It also drops each of the three refusal exceptions that `terminalGoalRefusal` keeps after the call: `tests/core/card-goal.test.ts` catches the ruling and continuation ones, `adopt-merge-stopped-goal.test.ts:264` the adoption one (T0-JOURNAL-PAYLOAD-AUDIT). No new src file, so the bench startFsCalls count does not move. Wait for the DoD exit; edit no test while a run reads it; check `loopDod.timedOut` and cite the loop-run DoD time (T0-TEMP-CHECKOUT-REPRO, T0-LOCK-ORDER-HARNESS, T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. None of the four files is in the verify-card-run-writes coverage record. Busy: T0-LEASE-RULES-LOOP (running) changes lease checks in controller.ts; after its PR and that of T0-GOAL-READMIT-MACHINE merge, the lane re-checks every line of the sweep. Overlap: types.ts and public-surface.txt with queued cards. Base DoD tests on main 429b550a, without typecheck and new tests: 215 s, 284 tests, 279 pass, 5 skipped. Issue 541, audit index 532; card 2 of 2. check:tree registration added (lesson from T0-PROMPT-TRANSPORT-LOOP stop, 2026-12-07). Overlap: `package.json` and `check-tree.test.ts` with T0-REVIEW-REASONS-CITATION and T0-VERDICT-BINDING-LOOP (todo)."
---

# T0-GOAL-READMIT-FINISHED

From issue 541 (audit index 532). Card 2 of 2, after T0-GOAL-READMIT-MACHINE.

## Deliverable
One predicate in `src/core/types.ts` states when a goal is finished. Four former inline checks call it and behave as before.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/goal-finished.test.ts tests/core/types.test.ts tests/core/card-goal.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/ownership-wait.test.ts tests/infra/board.test.ts tests/scenarios/prod-gate-generation.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/surface/lease-ttl-once.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/types.ts` | 4 |
| `src/core/card-goal.ts` | 4 |
| `src/loop/controller.ts` | 6 |
| `src/hooks/index.ts` | 4 |
| `tests/core/goal-finished.test.ts` | 28 |
| `tests/surface/public-surface.txt` | 1 |
| `package.json`, `tests/surface/check-tree.test.ts` (`check:tree`) | 3 |
| Changelog fragment | 1 |
| Margin | 12 |

## PR summary

### What
`src/core/types.ts` exports `goalFinished(goal)`: true when the goal is terminal, DONE or STOP. Four inline copies of that test now call it. No command output changes.

### Why / Intent
Issue 541, card 2 of 2 after T0-GOAL-READMIT-MACHINE. Four sites wrote the same three conditions by hand, in two orders and one negated form. A change at one site could split them. A home in `goal-machine.ts` was not taken: the hooks do not load that module.

### How / Behaviour
`goalFinished` returns `goal.terminal || ['DONE', 'STOP'].includes(goal.state)`. `GoalController.nextInScope`, `liveOwners`, the release-approval scan of the PreToolUse hook and `terminalGoalRefusal` call it. `terminalGoalRefusal` returns early on `!goalFinished(goal)`; its three exceptions stay as they were.

### System impact
CLI/API/state compatibility: the library exports one new name, `goalFinished`; no command, option, exit code, key or record changes.
Performance and resource lifetime: Not applicable: no new module, process or file read; `bench --check` passes.
Concurrency and locking: Not applicable: no lock or write order changes.

### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
`tests/core/goal-finished.test.ts` acceptance 1 checks `goalFinished` for each `GoalState` and for a terminal goal. Acceptance 2 finds no inline DONE-and-STOP check of `goal.state` under `src/`. The file is in `check:tree`.
Failure cases: the guard sweep dropped each clause of `goalFinished`, each refusal exception and each call; a test failed each time.
Evidence and verification limits: the DoD passed on Windows; CI runs the full suite and the build.

### Risk
Low: the four sites keep the same conditions through one function.
Failure and detection: a wrong predicate fails acceptance 1 and the terminal-goal tests of the DoD files.
Rollback and state recovery: revert the commit; no state is written differently.

### Ownership
Card T0-GOAL-READMIT-FINISHED, issue 541.

### Docs
`changelog.d/T0-GOAL-READMIT-FINISHED.md`. Not applicable for `docs/`: the loop behaviour does not change.

## Attempt evidence
Build attempt 1. RED commit `655ca7fb`, test file only, on base `2adb4cfc`. On the base, item 1 failed with `TypeError: types.goalFinished is not a function`. Item 2 failed with four matches: `card-goal.ts` (negated form), `controller.ts` twice and `hooks/index.ts`. The first GREEN form of `goalFinished` wrote the two comparisons inline and matched the R3 regex itself; it now uses `includes`.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-GOAL-READMIT-FINISHED acceptance 1` in `tests/core/goal-finished.test.ts` | pass (failed at RED) |
| 2 | `T0-GOAL-READMIT-FINISHED acceptance 2`, same file | pass (failed at RED, four matches) |
| 3 | every base test of the DoD files, no line changed | pass, DoD exit 0 |
| 4 | `npm run typecheck` with `public-surface`, `export-importers` and `layers` tests | exit 0 |
| 5 | `changelog-fragments.test.ts` | pass |
| 6 | raw TAP of items 1 and 2 on the base | both not ok, causes above |
| 7 | `git diff` of the four sites | reviewer-verified |
| 8 | `npm run build && npm run bench -- --check` | exit 0, 6 journeys within ceilings |
| 9 | `check:tree` and `FILES` list the file before `parse-guard.test.ts`; `check-tree.test.ts` | pass in typecheck |

Guard sweep, one mutant at a time in the worktree, restored with `git checkout`; the named files run alone:

| Row | Mutant | Test that failed |
|---|---|---|
| G1 | `goalFinished` without `goal.terminal ||` | `goal-finished.test.ts` acceptance 1 |
| G2 | `goalFinished` without `DONE` | `goal-finished.test.ts` acceptance 1 |
| G3 | `goalFinished` without `STOP` | `goal-finished.test.ts` acceptance 1 |
| G4 | refusal without the adoption exception | `adopt-merge-stopped-goal.test.ts` 3a, 3e-3g, 4a and others (16) |
| G5 | refusal without the ruling exception | `card-goal.test.ts` "terminalGoalRefusal with the continue flag" |
| G6 | refusal without the continuation exception | `card-goal.test.ts` "terminalGoalRefusal with the continue flag" |
| G7 | refusal early return not negated | `card-goal.test.ts` (both files), 11 tests |
| G8 | hook scan does not skip a finished goal | `prod-gate-generation.test.ts` "production gate generation" |
| G9 | `liveOwners` does not return early | `ownership-wait.test.ts` T0-BOARD-OWNER-WAIT acceptance 6 |
| G10 | `nextInScope` does not return early | `directive-base.test.ts` acceptance 4 |
