---
id: T0-SMALL-ISSUES-542-564
title: "Two small fixes in one card: `GoalController` and `ReleaseRunner` lose four public members that nothing calls (issue 542), and the R3 line and the board print the decision count with no `/2` (issue 564)"
status: todo
branch: T0-SMALL-ISSUES-542-564
worktree: D:\wt\AIDLC\T0-SMALL-ISSUES-542-564
allow_paths:
  - src/loop/release-runner.ts
  - src/loop/controller.ts
  - src/cli/main.ts
  - src/state/board.ts
  - tests/surface/removed-surface.test.ts
  - tests/scenarios/review-r3-areas.test.ts
  - tests/infra/board.test.ts
  - changelog.d/T0-SMALL-ISSUES-542-564.md
  - specs/tasks/T0-SMALL-ISSUES-542-564.md
dod_command: npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/scenarios/review-r3-areas.test.ts tests/infra/board.test.ts tests/surface/changelog-fragments.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/release.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `ReleaseRunner` (`src/loop/release-runner.ts`) shall have no instance method `opsConfigured` and no static member `nextState`.
  - R2. `GoalController` (`src/loop/controller.ts`) shall have no instance method `cardDeadline` and no static member `addMs`.
  - R3. `src/index.ts` shall still export `ReleaseRunner`, `GoalController` and the function `addMs`.
  - R4. The human output of `aidlc review r3` shall print `decisions <n>, blocks <m>` on its first line, with no denominator after `<n>`.
  - R5. The board view shall print the Reviews cell of a card run as `decisions=<n> blocks=<m> nv=<k>`, read from the run's `substantiveDecisions`, `substantiveBlocks` and `noVerdictRetriesUsed`.
  - R6. The JSON output of `aidlc review r3` shall keep its `decisions` and `blocks` fields with the values of main.
  - R7. `changelog.d/T0-SMALL-ISSUES-542-564.md` shall name the four removed members and the two changed displays.
acceptance:
  - 1. `tests/surface/removed-surface.test.ts`, one new test. `'opsConfigured' in lib.ReleaseRunner.prototype`, `Object.hasOwn(lib.ReleaseRunner, 'nextState')`, `'cardDeadline' in lib.GoalController.prototype` and `Object.hasOwn(lib.GoalController, 'addMs')` are each false. `lib.ReleaseRunner`, `lib.GoalController` and `lib.addMs` are each a function. RED on main, where the four members exist. [R1] [R2] [R3] [dod arm 2]
  - 2. `tests/scenarios/review-r3-areas.test.ts`. The five expected first lines (`:123`, `:133`, `:144`, `:152`, `:165`) read `decisions 1, blocks 1`, `decisions 1, blocks 0` and `decisions 0, blocks 0` in place of `decisions 1/2`, `decisions 0/2`. No other line of the file changes. The five lines hold decisions 1 and 0 and blocks 1 and 0, so a fixed count fails one of them. RED on main. [R4] [dod arm 2]
  - 3. Same file. The JSON assertions of the file pass with no line changed. [R6] [dod arm 2]
  - 4. `tests/infra/board.test.ts`. The row match at `:64` and the row equality at `:248` expect `| decisions=0 blocks=0 nv=0 | 0/1 |`. RED on main. [R5] [dod arm 2]
  - 4a. Same file, one new test. A run with `review.substantiveDecisions` 4, `substantiveBlocks` 1 and `noVerdictRetriesUsed` 1 renders the Reviews cell `| decisions=4 blocks=1 nv=1 |`. A Reviews cell that does not read the three stored counters (`src/state/board.ts:80`) fails it. RED on main. [R5] [dod arm 2]
  - 5. `tests/surface/changelog-fragments.test.ts` passes with the new fragment. The fragment names `opsConfigured`, `nextState`, `cardDeadline`, `addMs` and both displays (reviewer-verified against the diff). [R7] [dod arm 2]
  - 6. `tests/scenarios/extend-running-card.test.ts` and `tests/scenarios/release.test.ts` pass with no line changed. They cover the `cardDeadline` directive field and the release runner after the removal. [R1] [R2] [dod arm 2]
  - 7. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. The imports that only the removed members used are gone: `existsSync` and `ReleaseState` in `release-runner.ts`, `addMs` in `controller.ts`. [R1] [R2] [dod arm 1]
depends_on: []
budget: 150
tdd: true
sweep: "Main 3cee0ac8. Issue 542: `src/loop/release-runner.ts:666` `opsConfigured()`, `:670` `static nextState`; `src/loop/controller.ts:1306-1309` `cardDeadline(goal, start)` with its comment, `:1311` `static addMs = addMs`. `git grep -n -E '\\.opsConfigured\\(|ReleaseRunner\\.nextState|\\.cardDeadline\\(|GoalController\\.addMs' -- src tests bench bin scripts` finds no caller. Same-named items that stay: the harness helper `opsConfigured()` (`tests/scenarios/_harness.ts:195`), the local `nextState` (`release-runner.ts:429`), the `run-card` directive field `cardDeadline` (`src/loop/directive.ts:29`, `controller.ts:456`, `run-driver.ts:61`), the free function `addMs` (`src/core/types.ts:1335`). Only use of `existsSync` in release-runner.ts: `:667`; of `ReleaseState`: `:670`; of the `addMs` import in controller.ts (`:48`): `:1311`. Both classes are library exports (`src/index.ts:56`, `:58`); `removed-surface.test.ts:59-66` holds the precedent (`Object.hasOwn(lib.CardRunner, 'classify')`). Issue 564: `src/cli/main.ts:1411` prints `decisions ${summary.decisions}/2`; `src/state/board.ts:80` prints `${substantiveDecisions}/2 blocks=`. Pins: `review-r3-areas.test.ts:123`, `:133`, `:144`, `:152`, `:165`; `board.test.ts:64`, `:248`. No doc, README, template or changelog holds `/2 blocks`, `blocks=` or `decisions N/2`. T0-PUBLIC-SURFACE-LIST (todo) lists the namespace keys of `src/index.ts`; class members are not keys, so its list loses no name."
forbid: [network, credentials]
non_goals:
  - "the `decisions` and `blocks` fields of the JSON output of `aidlc review r3`"
  - "the `/1` CI-rerun cell and the `/4` attempts cell of `src/state/board.ts:81-82`, the R2 narration `round N/2` and the `planning=0/2` Counters line: other allowances"
  - "a denominator read from `MAX_SUBSTANTIVE_REVIEW_DECISIONS` or `MAX_R3_DECISIONS`: the allowance depends on reviewer mode, continuation and second-pass eligibility (`src/loop/card-runner.ts:2217`), so no single constant is correct"
  - "other members with no caller, and the exports of `src/index.ts`"
  - "a change to `docs/` or `README.md`: neither shows the removed members or the `/2` text"
hygiene: "Line numbers are those of main 3cee0ac8; read the current lines at intake. Active cards (status `todo`, no `superseded_by`) at main 54304c2d that change the same files, none to run in parallel with this card: T0-GRACE-STORED-GE (`src/loop/release-runner.ts`); T0-RELEASE-DEADLINE-EXTEND and T1-ORCH-EFFORT-RULE (`src/loop/controller.ts`); T1-DOD-GATE, T1-INIT-PROFILE, T1-ORCH-AGREE, T1-ORCH-AGREE-2, T1-ORCH-CLAIM-CLI, T1-ORCH-CLI and T1-ORCH-HOLDS-CLI (`src/cli/main.ts`). The removed-surface test reads members through `lib`, the namespace of `src/index.ts`, so it also shows the classes stay exported."
doc_sync: none
---

# T0-SMALL-ISSUES-542-564

## Deliverable
Two small changes, one pull request.
Issue 542: four public members with no caller are removed. They are `ReleaseRunner.prototype.opsConfigured`, `ReleaseRunner.nextState`, `GoalController.prototype.cardDeadline` and `GoalController.addMs`.
Issue 564: the R3 line of `aidlc review r3` and the board's Reviews cell print the decision count with no `/2`.

## Why
Issue 542 (audit index 532). T0-LOOP-DEAD-PARAMS removed the private items and left the public members for the owner. Both classes are library exports, so the removal is an API change. The changelog fragment records it.
Issue 564 (audit index 532). T0-REVIEW-ALLOWANCE-CONST and T0-REVIEW-EXHAUSTED-CORE moved the allowance rules to core and left the display for the owner. The `/2` is wrong for a command reviewer, whose allowance can be 4; a stored board of this checkout shows `4/2`.

## Owner decision
Session of 2026-12-05. The owner told the coordinator to card the recommendations Codex gave for issues 542 and 564: remove the four members, and print the count alone.

## Budget
Added plus deleted lines of the lane. The card text committed before the lane does not count; the sections the lane adds to this file do.

| Part | Lines |
|---|---|
| `src/loop/release-runner.ts`: two members, two blank lines, two import edits | 12 |
| `src/loop/controller.ts`: one method with its comment, one static, blank lines, one import line | 8 |
| `src/cli/main.ts` and `src/state/board.ts`: one line each | 4 |
| `tests/scenarios/review-r3-areas.test.ts` (5 lines) and `tests/infra/board.test.ts` (2 lines) | 14 |
| `tests/infra/board.test.ts`: one new test with nonzero counters | 7 |
| `tests/surface/removed-surface.test.ts`: one new test | 9 |
| `changelog.d/T0-SMALL-ISSUES-542-564.md` | 1 |
| `## PR summary`: nine headings and the labelled lines of `PR-TEMPLATE.md` | 42 |
| `## Attempt evidence`: RED run, both DoD arms as five-line TAP summaries, the acceptance table | 50 |
| Total | 147 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/scenarios/review-r3-areas.test.ts tests/infra/board.test.ts tests/surface/changelog-fragments.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/release.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 4 and 4a fail on main and pass after; items 3, 5 and 6 pass after with no line of their tests changed.
