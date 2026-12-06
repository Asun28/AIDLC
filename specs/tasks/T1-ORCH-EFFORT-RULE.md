---
id: T1-ORCH-EFFORT-RULE
title: "`baselineEffort(card, ladder)` in `src/core/roles.ts` holds the baseline effort rule of `GoalController`, which the controller calls after a stored baseline"
status: merged
branch: T1-ORCH-EFFORT-RULE
worktree: D:\wt\AIDLC\T1-ORCH-EFFORT-RULE
allow_paths:
  - src/core/roles.ts
  - src/loop/controller.ts
  - tests/core/roles.test.ts
  - tests/scenarios/run-card-effort.test.ts
  - changelog.d/T1-ORCH-EFFORT-RULE.md
  - specs/tasks/T1-ORCH-EFFORT-RULE.md
dod_command: npm run typecheck && node --test tests/core/roles.test.ts tests/scenarios/run-card-effort.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/deadline.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/side-write-faults.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/narration-quote.test.ts tests/surface/enum-once.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The function `baselineEffort(card, ladder)` of `src/core/roles.ts` shall return `assessTaskEffort` of the ladder and a task whose uncertainty is `medium` for a card with `diagnosis`, else `low`, and whose scope is `moderate` for more than 3 `allow_paths`, else `narrow`. (spec R15)
  - R2. The task of R1 shall have the risk `high` for a card of tier `S`, else `medium`, and the verification burden `moderate` for a card whose `tdd` is true, else `light`. (spec R15)
  - R3. The `run-card` directive of `GoalController.next` shall carry the card run's stored `effort.baseline` when the run has one, else `baselineEffort` of the card and the implementer ladder of `src/loop/controller.ts:457`. (spec R15)
  - R4. `changelog.d/T1-ORCH-EFFORT-RULE.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/core/roles.test.ts`, one new test per `baselineEffort` row of section Test cases. Each expected level is a literal worked out from main's rule at `src/loop/controller.ts:458`, never from a call. [R1] [R2] [dod arm 2]
  - 2. The same rows hold one pair per condition of R1 and R2 whose answers differ when only that condition changes. [R1] [R2] [dod arm 2]
  - 3. `tests/scenarios/run-card-effort.test.ts`, new, test 1. With no card run, the `run-card` directive of a goal on the Claude ladder carries `high` for a card with `diagnosis`, 4 `allow_paths`, tier `S` and `tdd`. It passes on main and on the candidate. [R3] [dod arm 2]
  - 4. Same file, test 2. For the same card with a stored `effort.baseline` of `low`, the directive carries `low`. It passes on main and on the candidate. [R3] [dod arm 2]
  - 5. RED receipt: the rows of item 1 run against a seam commit whose `baselineEffort` returns the first rung of the ladder. Every row whose literal is not that rung fails on its assertion. [R1] [R2]
  - 6. The diff of `src/loop/controller.ts` changes its `roles.ts` import and line 458 only, and line 458 keeps `run?.effort?.baseline ??` before the call (reviewer-verified against the diff). [R3]
  - 7. With no line of them changed, the tests `tests/core/roles.test.ts` holds on main pass, and so do the twelve scenario files of the DoD that drive the controller, `enum-once` and `removed-surface`. [R1] [R3] [dod arm 2]
  - 8. The fragment holds its one line, and `tests/surface/changelog-fragments.test.ts` passes. [R4] [dod arm 2]
  - 9. The typecheck is clean, and the `check:tree` list it runs passes. [dod arm 1]
plan_ref: plans/orchestrator.md
depends_on: []
budget: 80
tdd: true
sweep: "Main 67832230. `src/loop/controller.ts:457` picks the implementer ladder, `['low', 'medium', 'high']` when the goal has no implementer profile. `:458` is `const effort = run?.effort?.baseline ?? assessTaskEffort({ uncertainty: card.diagnosis ? 'medium' : 'low', scope: card.allow_paths.length > 3 ? 'moderate' : 'narrow', risk: card.tier === 'S' ? 'high' : 'medium', verificationBurden: card.tdd ? 'moderate' : 'light' }, ladder);`. `:33` imports `resolveRoleProfile` and `assessTaskEffort`; `:458` is the only call of `assessTaskEffort` in `src/`. `src/core/roles.ts:77-83` holds `assessTaskEffort`; `:10` imports types only from `types.ts`. `src/index.ts:23` re-exports `roles.ts`, so `baselineEffort` becomes a public name. No test on main asserts the effort of a `run-card` directive: the effort asserts of `t0-flow.test.ts:76` and `ci-rerun.test.ts:117` read `build` directives of the card runner. So spec acceptance 9's controller test of the stored baseline does not exist yet; acceptance 3 and 4 add it. `tests/core/roles.test.ts:79` reads `roles.ts` text between `  claude: {` and its `planner:` line. `tests/scenarios/_harness.ts:111` writes cards with `tier`, `diagnosis` and `tdd`. The card runner starts its own episodes at `medium` or an override (`src/loop/card-runner.ts:1619`, `:1702`). `aidlc cards impact` lists `roles.test.ts` as the one importer of `roles.ts`, 11 importers of `controller.ts` (`_harness.ts` and 10 scenario files) and 7 files that name it. The 10 scenario files and two that name it (`goal-card-count`, `narration-quote`) are in the DoD; together they ran 153 tests in 25 s on main. `enum-once` and `removed-surface` are in the DoD; `layers` and `prose` run in `check:tree`; `r2-pass-notes.test.ts:29` names `controller.ts:126` inside a verdict literal, which this card does not change. No test compares a whole `run-card` directive. Other scenario files reach the controller through `_harness.ts`; CI runs them in the full suite."
forbid: [network, credentials]
non_goals:
  - "a change to what any directive carries: the move keeps every answer of main"
  - "the effort of the card runner's episodes (`src/loop/card-runner.ts:1619`, `:1702`)"
  - "a change to `assessTaskEffort` or to its tests"
  - "the item effort of `selectOrch` (T1-ORCH-SELECT)"
  - "the ladder choice of `src/loop/controller.ts:457`, which stays in the controller"
hygiene: "Work out each literal of acceptance 1 by hand from the score of `assessTaskEffort` (uncertainty, scope, risk and burden indexes over 8, times the usable rungs), and never from a run of the changed code (lesson 2026-12-01 T0-REVIEW-R3-AREAS). Register each row as its own `test` from a table (lesson 2026-11-29 T0-HOOK-STDIN-EOF). Commit the seam before the RED run (lesson 2026-09-26 T1-PARSE-GUARD). Put `baselineEffort` after `assessTaskEffort`, so the text `roles.test.ts:79` reads stays as on main."
doc_sync: none
---

# T1-ORCH-EFFORT-RULE

## Deliverable
`baselineEffort(card, ladder)` in `src/core/roles.ts` gives the baseline effort the controller gives a card, and the controller calls it.

## Why
`aidlc orch` gives each work item the effort its lane agent runs at (spec R14). That effort must be the one `aidlc next` gives the same card. The rule now sits inline at `src/loop/controller.ts:458`, which `src/core/orch.ts` cannot import (`tests/surface/layers.test.ts`, rule 2). This card moves it into `src/core/`. T1-ORCH-SELECT calls it.

## Test cases
The Claude ladder is `low, medium, high, xhigh, max`; the GPT ladder is `low, medium, high, xhigh`. A card is written as its conditions: `diag` (has `diagnosis`), the `allow_paths` count, the tier and `tdd`.

`baselineEffort` rows (acceptance 1 and 2):
- (a) no `diag`, 1 path, no tier, `tdd` false, Claude: `low`. (b) as (a) with `tdd` true: `medium`.
- (c) `diagnosis` pair, 3 paths, tier `S`, `tdd` true, Claude: no `diag` `medium`; `diag` `high`.
- (d) scope pair, `diag`, tier `S`, `tdd` false, Claude: 3 paths `medium`; 4 paths `high`.
- (e) tier pair, `diag`, 4 paths, `tdd` false, Claude: tier `1` `medium`; tier `S` `high`; tier `0` `medium`; no tier `medium`.
- (f) `tdd` pair, `diag`, 3 paths, tier `S`, Claude: `tdd` false `medium`; `tdd` true `high`.
- (g) `diag`, 4 paths, tier `S`, `tdd` true: Claude `high`; GPT `medium`; the ladder `medium` alone `medium`.
- (h) as (b), GPT: `low`.
- (i) as (c) with `diag`, the ladder `low, medium, high`: `medium`.

## Budget
Estimated added plus deleted lines of the lane. The card text committed before the lane does not count.

| Part | Lines |
|---|---|
| `src/core/roles.ts`: `baselineEffort` with its comment, the `Card` type import | 9 |
| `src/loop/controller.ts`: the import and line 458 | 4 |
| `tests/core/roles.test.ts`: 17 rows as table rows | 26 |
| `tests/scenarios/run-card-effort.test.ts`: two tests on the scenario fixture | 40 |
| `changelog.d/T1-ORCH-EFFORT-RULE.md` | 1 |
| Total | 80 |

Owner ruling 2026-12-05: the budget counts the src, test and doc diff. This file and the sections the lane adds to it do not count.

## Acceptance
```powershell
npm run typecheck && node --test tests/core/roles.test.ts tests/scenarios/run-card-effort.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/deadline.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/side-write-faults.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/narration-quote.test.ts tests/surface/enum-once.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: every row gives its literal, the controller keeps a stored baseline, and the tests of main pass unchanged.

## PR summary

### What
`baselineEffort(card, ladder)` in `src/core/roles.ts` now holds the baseline effort rule of `GoalController`. The controller calls it when the card run has no stored baseline. Every directive keeps the effort it had on main.

### Why / Intent
`aidlc orch` must give a work item the same effort that `aidlc next` gives the card (spec R15). `src/core/orch.ts` cannot import `src/loop/controller.ts` (layers rule 2), so the rule moves into `src/core/`. T1-ORCH-SELECT calls it.

### How / Behaviour
`baselineEffort` builds the task of `assessTaskEffort` from the card: uncertainty from `diagnosis`, scope from more than 3 `allow_paths`, risk from tier `S`, burden from `tdd`. `src/loop/controller.ts` keeps `run?.effort?.baseline ??` before the call. The ladder choice stays in the controller.
CLI/API/state compatibility: `baselineEffort` is a new public export through `src/index.ts`. No command, option, record or directive field changes.
Performance and resource lifetime: Not applicable: one pure function, no new file under `src/`, no I/O.
Concurrency and locking: Not applicable: the function reads no state and takes no lock.

### System impact
Callers of `aidlc next` see the same `run-card` effort as on main. Stored card runs are read as before.

### Security
Permissions and trust boundaries: Not applicable: no new path to run or reach.
Untrusted input: Not applicable: the input is a card that the registry already parsed with its schema.
Secrets and personal data: Not applicable: nothing new reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/core/roles.test.ts` adds 17 table rows, one per row of the card's Test cases. Each literal was worked out by hand from the `assessTaskEffort` score. `tests/scenarios/run-card-effort.test.ts` checks the `run-card` effort with no run and with a stored baseline.
Failure cases: each condition has a pair whose answers differ. The guard sweep in Attempt evidence shows a failing row for each loosened guard.
Evidence and verification limits: the DoD exits 0 on the candidate (Attempt evidence). CI runs the full suite and the build.

### Risk
Low. The change moves one expression, and the tests of main pass unchanged.
Failure and detection: a wrong rule gives a different `effort` in the `run-card` directive. The roles rows and the scenario tests fail on it.
Rollback and state recovery: revert the commit. The change writes no state.

### Ownership
Card T1-ORCH-EFFORT-RULE, goal g-20261205053424-58ed4d, plan `plans/orchestrator.md`.

### Docs
`changelog.d/T1-ORCH-EFFORT-RULE.md`. Other docs: Not applicable: no command, state or loop behaviour changes (`doc_sync: none`).

## Attempt evidence

Seam commit `6315dba9aaa80cbd1deaf26ce97a809252dd8f22`: `baselineEffort` returns the first rung of the ladder. Test commit `525bc06a23a5a9233500e91201586c3c05d1e7f4`. RED run of `node --test tests/core/roles.test.ts` on it: exit 1, 14 of 17 rows fail with `ERR_ASSERTION`. Rows (a), (g) with the ladder `medium` alone, and (h) expect the first rung and pass. GREEN commit `a9b9752fe3cea833f519a40d358441be1f3b27dd`. Commit `9e316c22d16ce52b909505a821646c99f07542be` corrects the type import of the new scenario file (`Directive` from `src/loop/directive.ts`); the typecheck refused it, and no assertion changed.

| Item | Proof | Result |
| --- | --- | --- |
| 1 [R1] [R2] | `tests/core/roles.test.ts`, 17 rows of `baselineEffort: the controller baseline rule` | pass |
| 2 [R1] [R2] | pairs (c) diag, (d) scope, (e) tier, (f) tdd, (g) ladder, (a)/(b) tdd, (b)/(h) ladder | pass |
| 3 [R3] | `tests/scenarios/run-card-effort.test.ts` test 1 | pass on candidate and on main's `roles.ts` and `controller.ts` |
| 4 [R3] | same file, test 2 | pass on candidate and on main's `roles.ts` and `controller.ts` |
| 5 [R1] [R2] | RED run on test commit `525bc06a` over seam `6315dba9` | 14 rows fail on their assertion, 3 first-rung rows pass |
| 6 [R3] | `git diff origin/main -- src/loop/controller.ts`: the import line and line 458 only; `run?.effort?.baseline ??` kept | 2 lines changed |
| 7 [R1] [R3] | DoD: the 12 controller scenario files, `enum-once`, `removed-surface`; the existing tests of `roles.test.ts` unchanged | pass |
| 8 [R4] | `changelog.d/T1-ORCH-EFFORT-RULE.md`, `tests/surface/changelog-fragments.test.ts` | pass |
| 9 | `npm run typecheck` with `check:tree` | 193 of 193 pass |

DoD on `9e316c22`: exit 0; `check:tree` 193 tests, 193 pass; node --test files 204 tests, 204 pass, 0 fail.

Budget: `git diff origin/main --numstat -- src tests changelog.d` gives 86 changed lines against 80. The roles rows took 34 lines against 26.

Guard sweep (each guard loosened, its test file run, then restored):

| Guard | Loosened form | Test that failed |
| --- | --- | --- |
| `card.diagnosis ? 'medium' : 'low'` | `'medium'` | rows (a), (c) no diag, (h) |
| `card.allow_paths.length > 3` | `>= 3` | rows (c) no diag, (d) 3 paths, (f) no tdd |
| `card.tier === 'S'` | `card.tier` (any tier) | rows (e) tier 1, (e) tier 0 |
| `card.tdd ? 'moderate' : 'light'` | `'moderate'` | rows (a), (d) 3 paths, (e) tier 1, (e) tier 0, (e) no tier, (f) no tdd |
| controller `run?.effort?.baseline ??` | dropped | `run-card-effort` test 2 (acceptance 4) |
