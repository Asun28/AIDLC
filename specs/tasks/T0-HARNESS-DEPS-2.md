---
id: T0-HARNESS-DEPS-2
title: "40 more test files spread fx.deps in place of the eight CardRunner fields"
status: todo
branch: T0-HARNESS-DEPS-2
worktree: D:\wt\AIDLC\T0-HARNESS-DEPS-2
allow_paths:
  - tests/scenarios/accept-table.test.ts
  - tests/scenarios/adopt-merge.test.ts
  - tests/scenarios/amend-delta.test.ts
  - tests/scenarios/base-sync-committed.test.ts
  - tests/scenarios/candidate-withdraw.test.ts
  - tests/scenarios/card-amend-command.test.ts
  - tests/scenarios/card-amend-continue.test.ts
  - tests/scenarios/card-amend.test.ts
  - tests/scenarios/card-continue-auth.test.ts
  - tests/scenarios/card-continue-ci.test.ts
  - tests/scenarios/card-continue-command.test.ts
  - tests/scenarios/card-continue-goal.test.ts
  - tests/scenarios/card-continue.test.ts
  - tests/scenarios/card-contract-gate.test.ts
  - tests/scenarios/dispute-kind.test.ts
  - tests/scenarios/fault-points.test.ts
  - tests/scenarios/finding-identity.test.ts
  - tests/scenarios/finding-repro.test.ts
  - tests/scenarios/goal-owed.test.ts
  - tests/scenarios/goal-update.test.ts
  - tests/scenarios/journal-owed.test.ts
  - tests/scenarios/mutants-review.test.ts
  - tests/scenarios/narration-quote.test.ts
  - tests/scenarios/op-intent-dup.test.ts
  - tests/scenarios/pre-existing.test.ts
  - tests/scenarios/r2-billing-hold.test.ts
  - tests/scenarios/r2-fallback.test.ts
  - tests/scenarios/repair-check.test.ts
  - tests/scenarios/review-admit-foreign.test.ts
  - tests/scenarios/review-admit-strand.test.ts
  - tests/scenarios/review-block.test.ts
  - tests/scenarios/review-limit.test.ts
  - tests/scenarios/review-rule-goal.test.ts
  - tests/scenarios/review-rule-ship.test.ts
  - tests/scenarios/review-rule.test.ts
  - tests/scenarios/run-driver.test.ts
  - tests/scenarios/two-windows.test.ts
  - tests/scenarios/web-card-skills.test.ts
  - tests/surface/pre-review.test.ts
  - tests/surface/reviewer-env.child.ts
  - tests/surface/harness-deps.test.ts
  - changelog.d/T0-HARNESS-DEPS-2.md
  - specs/tasks/T0-HARNESS-DEPS-2.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/harness-deps.test.ts tests/scenarios/accept-table.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/amend-delta.test.ts tests/scenarios/base-sync-committed.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/card-amend-command.test.ts tests/scenarios/card-amend-continue.test.ts tests/scenarios/card-amend.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/card-continue-command.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/dispute-kind.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/finding-identity.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/mutants-review.test.ts tests/scenarios/narration-quote.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/review-admit-foreign.test.ts tests/scenarios/review-admit-strand.test.ts tests/scenarios/review-block.test.ts tests/scenarios/review-limit.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/review-rule.test.ts tests/scenarios/run-driver.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/web-card-skills.test.ts tests/surface/pre-review.test.ts tests/surface/reviewer-env.test.ts tests/surface/test-temp-cleanup.test.ts tests/surface/templates.test.ts tests/surface/test-git-helper.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In the 40 files that allow_paths lists first, each `new CardRunner` literal giving all eight `FixtureDeps` fields (`tests/scenarios/_harness.ts:29`, built at `:70`) as `<k>: fx.<k>` shall become `{ ...fx.deps, <its other properties> }`, their text and order unchanged. These are 44 one-line literals, `accept-table.test.ts:66` first and `reviewer-env.child.ts:95` last.
  - R2. Every other line of those files shall stay as on main. The 16 literals there that override a field (`adopt-merge.test.ts:66`, `review-block.test.ts:27`, `fault-points.test.ts:97`, six in `two-windows`, ...) keep their form; no assertion changes, and no test is added, removed, renamed or skipped.
  - R3. `CONVERTED` (`tests/surface/harness-deps.test.ts:12`) shall list `tests/scenarios/t0-flow.test.ts` and the 40 files of R1, one per line in path order. No other line of that file changes.
  - R4. `changelog.d/T0-HARNESS-DEPS-2.md` shall state R1 as a `(tests)` line in the form of `changelog.d/README.md`.
acceptance:
  - 1. `harness-deps.test.ts` test 3 (`:55`) passes. RED on main with only R3 applied: it lists the 44 lines of R1, `accept-table.test.ts:66` first and `reviewer-env.child.ts:95` last. Tests 1 and 2 pass unchanged. [R1] [R3] [dod arm 3]
  - 2. Each of the 39 converted test files passes with as many tests as on main (per-file counts in the attempt evidence). `reviewer-env.test.ts`, which runs `reviewer-env.child.ts` and asserts its counts (`:84-91`), passes; `test-temp-cleanup.test.ts` (runs `pre-review` and `op-intent-dup` tests), `templates.test.ts` (reads `fault-points.test.ts`) and `test-git-helper.test.ts` pass unchanged. [R1] [R2] [dod arm 3]
  - 3. Reviewer-verified on `git diff origin/main...HEAD -U0` of the 40 files, check script and output in the attempt evidence: each removed line, with its eight `<k>: fx.<k>` and their separators taken out, equals its added line with `...fx.deps, ` taken out; 44 spreads, each field taken out 44 times, no other changed line. [R1] [R2]
  - 4. Mutants in the attempt evidence, each alone, then restored: `two-windows.test.ts:1036` put back to its main text fails test 3 naming that line; the same for `reviewer-env.child.ts:95`. [R1] [R3] [dod arm 3]
  - 5. Reviewer-verified: `git diff origin/main...HEAD --stat` lists only allow_paths, `harness-deps.test.ts` changes only `CONVERTED`, the fragment states R4 and `changelog-fragments.test.ts` passes. Before SHIP the `verify-card-run-writes` Keeping in sync check gives `in sync` (its record names `fault-points.test.ts`). [R3] [R4] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-HARNESS-DEPS]
budget: 150
tdd: true
sweep: "Main c3592040, syntax-tree scan of tests/: 153 `new CardRunner(` in 69 files; 47 give all eight as `<k>: fx.<k>`, in 43 files, 3 of them in held files (`pr-summary-ask.test.ts:87`, `review-r3-wait.test.ts:47`, `dispute-running-attempt.test.ts:64`); none as `<expr>.fx.<k>`. Each converted `fx` is a `makeFixture` result: the fixture copies in these files (`review-rule-goal.test.ts:28`, own `store`; `goal-update.test.ts:322`, `:404`, `:475`, own controller) reach no converted literal. DoD adds `reviewer-env.test.ts` and the tests that name a converted file (`git grep`). No open PR or worktree branch changes a file of allow_paths."
forbid: [network, "a change under src/", "a change to an assertion line"]
non_goals:
  - "the 3 eight-field literals in held files, and the issue's guard over all of tests/ in place of `CONVERTED`: one last card of issue 579, after the cards that hold those files merge"
  - "the 16 literals of R2, which override a field"
hygiene: "Issue 579, card 2. Budget: added plus deleted lines; the card file is registered on main before the branch and is outside it, attempt evidence included (as T0-HARNESS-DEPS). Prototype (`git archive c3592040`, Windows, Node 22.23.1): 40 files +44 -44, `harness-deps.test.ts` +43 -1, fragment 1; 133. Items 1, 3, 4 as stated; per-file test counts equal (613 in 39 files). DoD exit 0: prototype 89 s, main 101 s (last arm 727 tests, 726 pass, 1 skipped)."
doc_sync: "verify-card-run-writes check before SHIP, sync commit at CLOSE"
---

# T0-HARNESS-DEPS-2

## Deliverable
Issue 579, card 2 of 3: the 44 eight-field `CardRunner` literals outside `t0-flow.test.ts` and the held files.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
44 `CardRunner` literals in 40 test files spread `fx.deps` in place of the eight fields they restated.

### Why / Intent
Issue 579: 47 literals still restated the eight fields; this card converts the 44 outside held files.

### How / Behaviour
Each literal becomes `{ ...fx.deps, <its other properties> }`; `CONVERTED` in `harness-deps.test.ts` lists the 40 files.

### System impact
Tests only; each runner gets the same values.

### Security
No new input, file access, command or network use.

### Tests and review
`harness-deps.test.ts` also scans the 40 files; no assertion changes.

### Risk
Low. Each converted `fx` is a `makeFixture` result, whose `deps` holds its own eight fields.

### Ownership
Card T0-HARNESS-DEPS-2.

### Docs
The changelog fragment; no doc names these literals.
