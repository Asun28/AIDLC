---
id: T0-LOOP-DEAD-PARAMS
title: "The goal controller builds the directive base fields only in `baseOf`, and `nextInVerifyArc` and `defaultEnvironment` lose the unused parameters `now` and `fallback`"
status: merged
branch: T0-LOOP-DEAD-PARAMS
worktree: D:\wt\AIDLC\T0-LOOP-DEAD-PARAMS
allow_paths:
  - src/loop/controller.ts
  - src/loop/release-runner.ts
  - tests/scenarios/directive-base.test.ts
  - specs/tasks/T0-LOOP-DEAD-PARAMS.md
dod_command: npm run typecheck && node --test tests/scenarios/directive-base.test.ts tests/scenarios/release.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/deadline.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/goal-close-stages.test.ts tests/surface/enum-once.test.ts tests/surface/grace-once.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/controller.ts` shall build the directive base fields `goalId`, `generation`, `revision`, `goalState`, `deadline` and `skills` only in `baseOf` (`:935-937`).
  - R2. `nextInVerifyArc` (`src/loop/controller.ts:476`) shall take the goal as its only parameter.
  - R3. `defaultEnvironment` (`src/loop/release-runner.ts:647`) shall take the environment kind as its only parameter.
  - R4. For each row of the Test cases section, `JSON.stringify` of the directive that `GoalController.next` returns shall equal the text of that directive on main.
acceptance:
  - '1. `tests/scenarios/directive-base.test.ts`, new, test 1. In the text of `src/loop/controller.ts`, `\bgoalState\s*:\s*\w+\s*\.\s*state\b` matches once and `\bskills\s*:\s*\w+\s*\.\s*routing\s*\.\s*skills\s*\?\?\s*\[\s*\]` matches once. Main has 2 and 2. [R1] [dod arm 2]'
  - '2. In test 2, `\bvoid\s+now\b` matches 0 times in `src/loop/controller.ts`, so strict `tsc` (`noUnusedParameters`) refuses a kept `now`; the signature is reviewer-verified against the diff. Main has 1. [R2] [dod arm 1] [dod arm 2]'
  - '3. In test 3, `\bfallback\b` matches 0 times in the text of `defaultEnvironment`, from `private defaultEnvironment(` to the first line `  }` after it; the test fails when the method is not found. Main has 3. [R3] [dod arm 2]'
  - 4. In test 4, the eight rows of the Test cases section run in one fixture. Each expected text is the output of main, written as a literal; only the goal ids and the operation id come from the fixture. [R4] [dod arm 2]
  - 5. RED. On main, tests 1 to 3 fail on their count assertions and test 4 passes. [dod arm 2]
  - 6. The DoD files other than the new one pass with no line changed. `release.test.ts` and `checkpoint-packet.test.ts` reach both callers of `defaultEnvironment` (`:145`, `:360`). [R3] [R4] [dod arm 2]
  - 7. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 146
tdd: true
sweep: "Main 94e76e1d; both src files and `tests/scenarios/` are unchanged since 23ff6476, and issue 542 cites the lines of fc3b8684. `git grep -n -E 'defaultEnvironment|fallback' -- src/loop/release-runner.ts`: callers :145 and :360, signature :647-648. `git grep -n -E 'nextInVerifyArc|void now|baseOf|base\\(' -- src/loop/controller.ts`: closure :264, used at :268, :269, :278, :280, :287, :295 and :313; `nextInVerifyArc` :476, callers :307 and :432, `void now;` :480; `baseOf` :935-937, ten calls. The same names under `tests`, `bench` and `docs`: only a comment at `tests/scenarios/release.test.ts:147`, which this card leaves as it is. No test compares a whole goal directive on these paths. Of the tests that `aidlc cards impact` lists, `tests/surface/enum-once.test.ts` and `tests/surface/grace-once.test.ts` read a changed file; both are in the DoD."
forbid: [network, credentials]
non_goals:
  - "removing `ReleaseRunner.nextState` (`src/loop/release-runner.ts:671`), `ReleaseRunner.opsConfigured` (`:667`), `GoalController.cardDeadline` (`src/loop/controller.ts:1309`) or `GoalController.addMs` (`:1313`): the owner decision of issue 542; they stay"
  - "`void blocker;` and `void followupNote;` (`src/loop/card-runner.ts:3928`, `:4116`), a file of a running lane"
  - "a change to `baseOf`, or to the fields, values or key order of any directive"
  - "the `unknown-state` wait (`src/loop/controller.ts:313`) in test 4: no state of `GoalState` (`src/core/types.ts:89`) reaches it"
  - "an edit of an existing test file, the stale comment at `tests/scenarios/release.test.ts:147-150` included"
  - "a changelog fragment or a doc change: the changed members are private, and no behaviour or export changes"
hygiene: "A prototype on 94e76e1d gave the Budget counts: on main its tests 1 to 3 failed with counts 2, 1 and 3, and test 4 passed; on the candidate the DoD files and `npm run check:tree` passed. `Directive.parse` orders keys by the schema (`narration` sits between `deadline` and `skills`), so copy each literal from a run on the base. Guard sweep: one `const b0 = this.baseOf(goal)` hoisted in `nextInScope` fails row 6, because `persistStop` reassigns `goal` at :277 and :286. The PreToolUse release hook refused a Bash `sed` that named `release-runner.ts` and `production`; use the Edit tool."
doc_sync: none
---

# T0-LOOP-DEAD-PARAMS

## Deliverable
`src/loop/controller.ts` builds the directive base fields in one place, `baseOf`, and two private methods lose a parameter that no caller passes or reads. Every directive keeps its JSON text.

## Why
Issue 542 (audit index 532), its private items. The closure `base` builds the same six fields as `baseOf`, so a new base field needs two edits.

## Test cases
One `makeFixture`, cards T1-A, T1-B and T1-C, one goal each through `goalForCards` at `T0`. Each row is one `next` call. The last column is the line of main that builds the directive; for `verify-arc` it is the call of `nextInVerifyArc`.

| Row | Before the call | Goal | Directive | Line |
|---|---|---|---|---|
| 1 | acting session `actorB` | T1-A | `wait`, `owner:win-A` | :295 |
| 2 | `actorA`; `driveCardToDone` | T1-A | `verify-arc` | :432 |
| 3 | none | T1-A | `verify-arc` | :307 |
| 4 | `report` `arc-verified` | T1-A | `done`, terminal | :268 |
| 5 | `fx.ops.recordIntent` of a `merge` at `T0` | T1-B | `wait`, `reconcile:<op>` | :280 |
| 6 | clock 4 h later | T1-B | `stop`, grace expired | :278 |
| 7 | none | T1-C | `stop`, admission deadline | :287 |
| 8 | none | T1-B | `stop`, terminal | :269 |

## Budget
Added plus deleted lines of the lane, with the sections the lane adds to this file.

| Part | Lines |
|---|---|
| `src/loop/controller.ts`: the closure, seven calls, the `nextInVerifyArc` signature, `void now;`, two callers | 22 |
| `src/loop/release-runner.ts`: the signature and `if (fallback)` | 3 |
| `tests/scenarios/directive-base.test.ts`, new | 57 |
| `## PR summary` | 31 |
| `## Attempt evidence` | 33 |
| Total | 146 |

The first three rows are the `git diff --numstat` of the prototype. The PR summary is `## PR summary`, the nine headings, and each sentence and `PR-TEMPLATE.md` label on its own line, 30 lines, then one blank line. The Attempt evidence holds its heading and a blank line (2), the attempt line (1), the provenance line that names the base commit whose `next` output gave the test 4 literals (1), one fence (2) with three label lines (3) and the raw five-line TAP summaries (`# tests`, `# pass`, `# fail`, `# skipped`, `# duration_ms`) of the RED run, DoD arm 1 and DoD arm 2 (15), a blank line (1), a table of five rows for items 1 to 7 (7) and a blank line (1).

## Acceptance
```powershell
npm run typecheck && node --test tests/scenarios/directive-base.test.ts tests/scenarios/release.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/deadline.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/goal-close-stages.test.ts tests/surface/enum-once.test.ts tests/surface/grace-once.test.ts
```
- Expected exit code: 0
- Assertion: the four tests of `tests/scenarios/directive-base.test.ts` pass, and every other test of the DoD files passes with no line changed.
