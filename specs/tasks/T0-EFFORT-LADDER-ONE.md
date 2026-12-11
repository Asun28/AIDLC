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
