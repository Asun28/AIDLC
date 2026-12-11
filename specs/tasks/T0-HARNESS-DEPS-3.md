---
id: T0-HARNESS-DEPS-3
title: "The last three CardRunner literals spread fx.deps, and harness-deps scans all of tests/"
status: merged
branch: T0-HARNESS-DEPS-3
worktree: D:\wt\AIDLC\T0-HARNESS-DEPS-3
allow_paths:
  - tests/scenarios/pr-summary-ask.test.ts
  - tests/scenarios/review-r3-wait.test.ts
  - tests/scenarios/dispute-running-attempt.test.ts
  - tests/surface/harness-deps.test.ts
  - changelog.d/T0-HARNESS-DEPS-3.md
  - specs/tasks/T0-HARNESS-DEPS-3.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/harness-deps.test.ts tests/scenarios/pr-summary-ask.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/surface/test-git-helper.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each `new CardRunner` literal at `tests/scenarios/pr-summary-ask.test.ts:87`, `tests/scenarios/review-r3-wait.test.ts:47` and `tests/scenarios/dispute-running-attempt.test.ts:64` shall spread `fx.deps` in place of its eight `<k>: fx.<k>` fields, its other properties unchanged in text and order.
  - R2. Every other line of those three files shall stay as on main, `runnerWith` at `dispute-running-attempt.test.ts:82` (it overrides `config`) included, so no test or assertion changes.
  - R3. `tests/surface/harness-deps.test.ts` shall scan every `.ts` file under `tests/`, `_harness.ts` included, listed from the tree as `tests/surface/test-git-helper.test.ts:40` does, in place of `CONVERTED` (`:11-54`), with no allowlist.
  - R4. When the scanned list lacks `tests/scenarios/_harness.ts` or `tests/surface/reviewer-env.child.ts`, or `restatements` (`:57-71`, unchanged) reports a line in it, test 3 (`:97-99`) shall fail.
  - R5. In `harness-deps.test.ts`, only `CONVERTED`, test 3, the `:1` comment and the `node:fs` import (`:4`) shall change.
  - R6. `changelog.d/T0-HARNESS-DEPS-3.md` shall state R1 and R3 in one `(tests)` line, in the form of `changelog.d/README.md`.
acceptance:
  - 1. `harness-deps.test.ts` test 3 passes. RED on main with only R3 to R5 applied: test 3 lists the three lines of R1, `dispute-running-attempt.test.ts:64` first and `review-r3-wait.test.ts:47` last; tests 1 and 2 pass. [R1] [R3] [R4] [dod arm 3]
  - 2. Each converted file passes with as many tests as on main (4, 7 and 24), per-file counts at main text and at the candidate in the attempt evidence. `test-git-helper.test.ts`, which names `review-r3-wait.test.ts#git` (`:15`), passes unchanged. [R1] [R2] [dod arm 3]
  - 3. Reviewer-verified on `git diff origin/main...HEAD -U0` of the three files: one one-line hunk each; each removed line, with its eight `<k>: fx.<k>` and their separators taken out, equals its added line with `...fx.deps, ` taken out. [R1] [R2]
  - 4. Mutants in the attempt evidence, each alone, then restored; each fails test 3: `pr-summary-ask.test.ts:87` put back to its main text (names that line); `reviewer-env.child.ts:95` given the eight fields (names it); `tests/infra/dod-shell.test.ts:96` given `config: fx.config` (names it); the file filter narrowed to `.test.ts`; `recursive` set to false; `_harness.ts` left out of the list. [R3] [R4] [dod arm 3]
  - 5. Reviewer-verified: `git diff origin/main...HEAD --stat` lists only allow_paths, `harness-deps.test.ts` hunks hold only the lines of R5, and the fragment states R6; `changelog-fragments.test.ts` passes. [R5] [R6] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [R1] [R3] [dod arm 1] [dod arm 2]
depends_on: [T0-HARNESS-DEPS-2]
budget: 80
tdd: true
sweep: "Main b12ba2fe; no cited file changes to 61eed4d9, so the cited lines stand. Syntax-tree scan of the 365 `.ts` files under tests/ at 61eed4d9: 153 `new CardRunner(` in 69 files, each with an object literal. 3 give all eight shared fields as `<k>: <id>.<k>`, the three of R1; 63 give five to seven (they override or leave out a field) and do not match, so the issue's allowlist would be empty. `_harness.ts:90` spreads `deps` and does not match. Each converted `fx` is a `makeFixture` result (`pr-summary-ask:80`, `review-r3-wait:34`, `dispute-running-attempt:49`), with no field assigned before the literal. The worktrees of the open lanes T0-PATH-MATCH-CORE and T0-TYPES-ENUM-ONCE-2 give the same 3 and change no allow_paths file. No doc names `CONVERTED` or `harness-deps`."
forbid: [network, "a change under src/", "a change to an assertion line outside tests/surface/harness-deps.test.ts"]
non_goals:
  - "the 63 literals that override or leave out a shared field (`dispute-running-attempt.test.ts:82`, `t0-flow.test.ts:113`, ...), and the `GoalController` construction"
  - "a change to `restatements` or to what it matches"
hygiene: "Issue 579, card 3 of 3. Budget: added plus deleted lines; the card file is registered on main before the branch and is outside it, attempt evidence included (as T0-HARNESS-DEPS-2). Prototype (`git archive b12ba2fe`, Windows, Node 22.23.1): three files +3 -3, `harness-deps.test.ts` +7 -48, fragment 1; 62. Items 1, 2 and 4 as stated (test 3 takes about 2.4 s). DoD exit 0: main b12ba2fe 28 s, prototype with this card 88 s (check:tree 102 pass; last arm 45 pass)."
doc_sync: none
---

# T0-HARNESS-DEPS-3

## Deliverable
No file under tests/ restates the eight `CardRunner` fields that `fx.deps` holds, and `harness-deps.test.ts` checks that over all of tests/. Issue 579, card 3 of 3: the last three literals, and the issue's guard in place of `CONVERTED`.

## Acceptance
The `dod_command` above; expected exit code 0.
