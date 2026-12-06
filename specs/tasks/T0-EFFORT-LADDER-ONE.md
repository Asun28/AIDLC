---
id: T0-EFFORT-LADDER-ONE
title: "`implementerLadder` in `src/core/roles.ts` is the one lookup of the implementer's effort ladder and its fallback; the goal controller and the card runner call it"
status: merged
branch: T0-EFFORT-LADDER-ONE
worktree: D:\wt\AIDLC\T0-EFFORT-LADDER-ONE
allow_paths:
  - src/core/roles.ts
  - src/loop/controller.ts
  - src/loop/card-runner.ts
  - tests/surface/effort-ladder-once.test.ts
  - tests/scenarios/run-card-effort.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-EFFORT-LADDER-ONE.md
  - specs/tasks/T0-EFFORT-LADDER-ONE.md
dod_command: npm run typecheck && node --test tests/surface/effort-ladder-once.test.ts tests/core/roles.test.ts tests/scenarios/run-card-effort.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/roles.ts` shall export `implementerLadder(profiles)`, which returns the `supportedEfforts` of the first profile whose role is `implementer`, and else a new array of `low`, `medium` and `high` on each call.
  - R2. Of the `.ts` files directly in `src/loop/`, none shall hold an array literal whose elements are exactly the strings `low`, `medium` and `high`, in that order.
  - R3. For the same goal, card and stored card run, the run-card directive effort, the BUILD directive effort and the stored effort episode shall equal those of the base.
  - R4. `resolveRoleProfile` and `implementerLadder` shall take the fallback ladder from one declaration in `src/core/roles.ts`.
  - R5. The library shall export `implementerLadder`.
  - R6. `changelog.d/T0-EFFORT-LADDER-ONE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/effort-ladder-once.test.ts`, new, test `acceptance 1`, through `import * as roles`. `roles.implementerLadder` returns the implementer profile's own `supportedEfforts` array, the first of two implementer profiles, and `['low', 'medium', 'high']` for `[]` and for profiles with no implementer. Two fallback calls return different array objects. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`. A syntax-tree reader over the `.ts` files directly in `src/loop/` returns `[]`. [R2] [dod arm 2]
  - 3. Same file, test `acceptance 3`. The reader finds the literal through parentheses, `as const`, `satisfies`, `<const>`, `!`, double quotes and a template literal with no substitution. It finds no array in another order, with a fourth element or with one missing. [R2] [dod arm 2]
  - 4. `tests/scenarios/run-card-effort.test.ts`, new test `T0-EFFORT-LADDER-ONE acceptance 4`, on a goal whose role profiles hold no implementer, with the fixture clock. It pins the run-card directive effort, the BUILD directive effort of `card next`, and the whole stored episode as a literal. With the episode then removed from the run, `card attempt` stores an episode pinned whole as a literal. The test passes on the base. [R3] [dod arm 2]
  - 5. The base tests of the DoD files pass with no line changed. [R3] [dod arm 2]
  - 6. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains `implementerLadder`) and `tests/surface/layers.test.ts`. [R5] [dod arm 1]
  - 7. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R6] [dod arm 2]
  - 8. RED receipt: the complete raw TAP of the new file and of item 4 on the base. Items 1 and 2 fail; items 3 and 4 pass. [R1] [R2] [R3]
  - 9. Reviewer-verified against the diff. The three `src/loop/` sites call `implementerLadder`; `resolveRoleProfile` reads the same fallback declaration. The build rule (`medium` when the ladder has it, else the first level) and the `baselineEffort` call stay as on the base. [R3] [R4]
budget: 140
tdd: true
sweep: "Main ebb3326c. The fallback ladder is at `src/core/roles.ts:45`, `src/loop/card-runner.ts:1619` (`build`), `:1702` (`recordAttempt`) and `src/loop/controller.ts:456`; the implementer lookup is at the three `src/loop/` sites, and `profile` (`card-runner.ts:1618`) has no other use. `roles.ts:78` holds the three strings twice as an `indexOf` scale and stays. First-attempt rules: `baselineEffort` (`controller.ts:457`, `roles.ts:86-88`) and `medium` when the ladder has it (`card-runner.ts:1620`, `:1703`). `src/index.ts:23` re-exports `roles.ts`. No doc names the fallback ladder."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 567: one baseline rule for the run-card directive and the effort episode; either choice changes a directive value or a recorded baseline"
  - "moving the build rule into a shared function, or a change to `EFFORT_LADDERS`, `assessTaskEffort`, `baselineEffort` or the `indexOf` scales"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, to T0-SHIP-CI-MERGE-BY. Reader fixture per wrapper form (T0-CONVENTION-CHECKS). Item 4 pins whole records, budgeted per record (T0-DONE-GOAL-TERMINAL, T0-GRACE-STORED-GE). Namespace import. Complete RED TAP, TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Generated regexes read back (T0-REVIEW-EVIDENCE-IDS). `src/loop/card-runner.ts` is in the verify-card-run-writes coverage record (`CardRunner.next`, `CardRunner.recordAttempt`), so the DoD runs `tests/scenarios/fault-points.test.ts`; no write changes. The DoD without the new file took 54 s on main; time the whole DoD again before card attempt (T0-LEASE-RELEASED-DIR). Overlap: T0-SHIP-CI-WAIT, -GUARDS, -ON, -RESULTS and -RESUME list `card-runner.ts`; T0-SHIP-CI-WAIT also lists `controller.ts`. Issue 567, audit index 532."
---

# T0-EFFORT-LADDER-ONE

From issue 567 (audit index 532).

## Deliverable
The goal controller and the card runner take the implementer's effort ladder from one core function, and every effort value stays as before.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/effort-ladder-once.test.ts tests/core/roles.test.ts tests/scenarios/run-card-effort.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after; every other test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/roles.ts` | 8 |
| `src/loop/card-runner.ts` | 7 |
| `src/loop/controller.ts` | 4 |
| `tests/surface/effort-ladder-once.test.ts` | 60 |
| `tests/scenarios/run-card-effort.test.ts` | 45 |
| `tests/surface/public-surface.txt` | 1 |
| Changelog fragment | 1 |
| Margin | 14 |

## PR summary

### What
`src/core/roles.ts` exports `implementerLadder(profiles)`. The goal controller and the card runner call it for the implementer's effort ladder. Every effort value stays as before.

### Why / Intent
Issue 567. Three `src/loop/` sites and `resolveRoleProfile` each wrote the fallback ladder `low`, `medium`, `high`. Now one declaration holds it. The owner question of issue 567 about one first-attempt rule stays open.

### How / Behaviour
`implementerLadder` returns the `supportedEfforts` of the first implementer profile. With no implementer profile it returns a new copy of `FALLBACK_LADDER`. `resolveRoleProfile` also copies `FALLBACK_LADDER` when a family has no ladder. The build rule and the `baselineEffort` call do not change.

### System impact
The directives and the stored effort episodes stay the same.
CLI/API/state compatibility: the library gains the export `implementerLadder`; no command, option, key or record changes.
Performance and resource lifetime: Not applicable: the same lookup runs; it moves into one function.
Concurrency and locking: Not applicable: no lock or write order changes.

### Security
The change moves a lookup only.
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: nothing new reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
A new surface test checks `implementerLadder` and reads the syntax tree of each `src/loop/*.ts` file for the ladder literal. A scenario test pins the efforts and stored episodes with no implementer profile; it passes on the base.
Failure cases: no implementer, two implementers, an empty list, and each literal wrapper form have a test.
Evidence and verification limits: the DoD result and the RED receipt are in the Attempt evidence section. CI runs the full suite and the build.

### Risk
Low. The function holds the same expression as the removed code, and the base tests pass unchanged.
Failure and detection: a wrong ladder shows as a changed effort in `run-card-effort.test.ts` or `t0-flow.test.ts`.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T0-EFFORT-LADDER-ONE, goal g-20261206222948-8fb04b, issue 567.

### Docs
Not applicable: no doc names the fallback ladder; `changelog.d/T0-EFFORT-LADDER-ONE.md` records the change.

## Attempt evidence

Attempt 1, 2026-12-07 UTC, Windows 11, Node 22, base origin/main 81ea6f2d. Effort: medium. TEMP and TMP: default. Commits: RED test 58eb8bd8, implementation and card text after it.

The sweep names main ebb3326c. On 81ea6f2d the sites are: `roles.ts:45`, `card-runner.ts:1621-1622` (`build`), `:1705` (`recordAttempt`) and `controller.ts:461`. Earlier PRs moved them by a few lines; no site changed form, and `profile` in `build` still had no other use.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/effort-ladder-once.test.ts` `acceptance 1` | pass |
| 2 | same file, `acceptance 2` | pass |
| 3 | same file, `acceptance 3` | pass |
| 4 | `tests/scenarios/run-card-effort.test.ts` `T0-EFFORT-LADDER-ONE acceptance 4`; passes on 81ea6f2d (RED receipt below) | pass |
| 5 | DoD run below; the base tests of the DoD files have no line changed (`git diff 81ea6f2d -- tests/` adds 95 lines and deletes none) | pass |
| 6 | `npm run typecheck` exits 0 in the DoD run; `public-surface.test.ts`, `layers.test.ts`, `removed-surface.test.ts` and `enum-once.test.ts` pass by hand (44 pass, 0 fail) | pass |
| 7 | `changelog.d/T0-EFFORT-LADDER-ONE.md`; `changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |
| 8 | RED receipt below: items 1 and 2 fail on 81ea6f2d, items 3 and 4 pass | pass |
| 9 | Diff: `build`, `recordAttempt` and `controller.ts` call `implementerLadder(goal.roleProfiles)`; `resolveRoleProfile` copies `FALLBACK_LADDER`; the build rule and `baselineEffort(card, ladder)` are unchanged | reviewer |

Budget (added plus deleted outside the card file, `git diff --numstat 81ea6f2d`): `roles.ts` 10, `card-runner.ts` 6, `controller.ts` 4, `effort-ladder-once.test.ts` 74, `run-card-effort.test.ts` 20, `public-surface.txt` 1, changelog 1: 116 of 140.

### Guard sweep

A script file outside the worktree applied each mutant to `src/core/roles.ts`, ran `tests/surface/effort-ladder-once.test.ts` and restored the file.

| Guard | Loosened form | Failing test |
|---|---|---|
| G1 first implementer profile (`find`) | last implementer profile (`filter(...).at(-1)`) | acceptance 1 |
| G2 role test `p.role === 'implementer'` | any role | acceptance 1 |
| G3 new copy `[...FALLBACK_LADDER]` | the shared `FALLBACK_LADDER` array | acceptance 1 |

### RED receipt

Commit 58eb8bd8 (tests only, source as on 81ea6f2d). `node --test tests/surface/effort-ladder-once.test.ts`, exit 1:

```
TAP version 13
# Subtest: acceptance 1: implementerLadder returns the first implementer profile ladder, else a new low, medium, high array [R1]
not ok 1 - acceptance 1: implementerLadder returns the first implementer profile ladder, else a new low, medium, high array [R1]
  ---
  duration_ms: 0.9106
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-EFFORT-LADDER-ONE\\tests\\surface\\effort-ladder-once.test.ts:36:1'
  failureType: 'testCodeFailure'
  error: 'roles.implementerLadder is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-LADDER-ONE/tests/surface/effort-ladder-once.test.ts:40:22)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 2: no .ts file directly in src/loop/ holds a low, medium, high array literal [R2]
not ok 2 - acceptance 2: no .ts file directly in src/loop/ holds a low, medium, high array literal [R2]
  ---
  duration_ms: 374.7564
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-EFFORT-LADDER-ONE\\tests\\surface\\effort-ladder-once.test.ts:48:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   'src/loop/card-runner.ts:1622',
    +   'src/loop/card-runner.ts:1705',
    +   'src/loop/controller.ts:461'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'src/loop/card-runner.ts:1622'
    1: 'src/loop/card-runner.ts:1705'
    2: 'src/loop/controller.ts:461'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EFFORT-LADDER-ONE/tests/surface/effort-ladder-once.test.ts:52:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: acceptance 3: the reader finds the literal through each wrapper and quote form and no other array [R2]
ok 3 - acceptance 3: the reader finds the literal through each wrapper and quote form and no other array [R2]
  ---
  duration_ms: 5.105
  type: 'test'
  ...
1..3
# tests 3
# suites 0
# pass 1
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1140.3628
```

`node --test --test-name-pattern "T0-EFFORT-LADDER-ONE acceptance 4" tests/scenarios/run-card-effort.test.ts`, exit 0:

```
TAP version 13
# Subtest: T0-EFFORT-LADDER-ONE acceptance 4: with no implementer profile, the run-card effort, the BUILD effort and the stored episodes keep the low, medium, high ladder [R3]
ok 1 - T0-EFFORT-LADDER-ONE acceptance 4: with no implementer profile, the run-card effort, the BUILD effort and the stored episodes keep the low, medium, high ladder [R3]
  ---
  duration_ms: 395.4742
  type: 'test'
  ...
1..1
# tests 1
# suites 0
# pass 1
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1242.5462
```

### DoD

Session run on the candidate, exit 0, 149 s:

```
> aidlc@0.2.0 typecheck
> tsc -p tsconfig.test.json --noEmit && npm run check:tree
> aidlc@0.2.0 check:tree
> node --test tests/core/parse-guard.test.ts tests/infra/goal-update.test.ts tests/infra/update-json.test.ts tests/surface/check-tree.test.ts tests/surface/claude-md-dupes.test.ts tests/surface/claude-md-size.test.ts tests/surface/continue-act-checks.test.ts tests/surface/convention-checks.test.ts tests/surface/export-importers.test.ts tests/surface/fix-task-path.test.ts tests/surface/gate-line-once.test.ts tests/surface/harness-deps.test.ts tests/surface/layers.test.ts tests/surface/lease-ttl-once.test.ts tests/surface/ledger-open-sets.test.ts tests/surface/mirror.test.ts tests/surface/module-map.test.ts tests/surface/path-match-core.test.ts tests/surface/prose.test.ts tests/surface/public-surface.test.ts tests/surface/read-error-code-once.test.ts tests/surface/readme.test.ts tests/surface/review-allowance-literals.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/temp-checkout-once.test.ts tests/surface/test-audit.test.ts tests/surface/test-git-helper.test.ts tests/surface/test-temp.test.ts tests/surface/worktree-path-once.test.ts
# tests 232
# suites 34
# pass 232
# fail 0
# cancelled 0
# skipped 0
# todo 0
# tests 193
# suites 7
# pass 193
# fail 0
# cancelled 0
# skipped 0
# todo 0
exit 0 secs 149
```
