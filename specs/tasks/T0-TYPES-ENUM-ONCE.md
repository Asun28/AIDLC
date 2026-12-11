---
id: T0-TYPES-ENUM-ONCE
title: "Each enumeration of core/types.ts is written once; its users take the schema"
status: merged
branch: T0-TYPES-ENUM-ONCE
worktree: D:\wt\AIDLC\T0-TYPES-ENUM-ONCE
allow_paths:
  - src/core/types.ts
  - src/evals/runner.ts
  - src/loop/run-driver.ts
  - src/loop/controller.ts
  - src/core/review-policy.ts
  - src/artifacts/card.ts
  - src/config.ts
  - src/loop/directive.ts
  - src/delivery/ship.ts
  - tests/surface/enum-once.test.ts
  - specs/tasks/T0-TYPES-ENUM-ONCE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/enum-once.test.ts tests/surface/evals.test.ts tests/scenarios/run-driver.test.ts tests/core/review-policy.test.ts tests/core/finding-identity.test.ts tests/core/finding-severity.test.ts tests/core/types.test.ts tests/core/config.test.ts tests/surface/config.test.ts tests/surface/card.test.ts tests/infra/ship.test.ts tests/scenarios/t1-plan.test.ts tests/scenarios/card-writer-lessons.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/types.ts` shall export `ShipMode = z.enum(['local', 'remote'])` and its type, and `CardRun.mode` (`:954`) shall be `ShipMode.default('remote')`. `PreReviewRoundOutcome` (`:271`) shall be `PreReviewOutcome.options` followed by `pending`, and `ReviewInvocation.outcome` (`:318`) shall be `PreReviewRoundOutcome`. The definitions of `ProjectTier` (`:64`), `RunStatus` (`:214`), `PreReviewOutcome` (`:267`), `EffortLevel` (`:274`) and `Role` (`:613`) stay as on main.
  - R2. These users shall take the schema or its type in place of a written member list: `src/evals/runner.ts:41-42` (`Role.default('implementer')`, `EffortLevel.default('medium')`); `src/loop/run-driver.ts:82` (the run-card effort is the directive's when `EffortLevel` accepts it, else `medium`); `src/loop/controller.ts:195` (`Role.options`); `src/core/review-policy.ts:36` (`ProjectTier`), `:64` (`RunStatus`; a `run_status` outside it is still dropped) and `:448` (`PreReviewOutcome`); `src/artifacts/card.ts:138` (`ProjectTier`); `src/config.ts:128` (`ShipMode.default('remote')`); `src/loop/directive.ts:29` (`ShipMode`); `src/delivery/ship.ts:55` (`ShipMode`).
  - R3. Accepted values, defaults and order shall stay as on main: the eval case file, the run-card directive JSON, the `mode` of `aidlc.config.json`, stored card runs and review records, the `[CARD-TIER-BADVALUE]` finding and its text, and the role order of a new goal's `roleProfiles`.
  - R4. The checks of acceptance 1 to 4 shall be in the new file `tests/surface/enum-once.test.ts`; no existing test file changes.
acceptance:
  - 1. Scan test: for `EffortLevel`, `Role`, `RunStatus` and `PreReviewOutcome` (members from `.options`), `ProjectTier` (members written out as `S, 1, 0`) and `local, remote`, the members in order, each in `'` or `"`, joined by `,` or `|` with any spacing, occur once in `src/core/types.ts` and never in the R2 files of that enumeration. RED on main (`src/evals/runner.ts: low, medium, high, xhigh, max`). [R1] [R2] [dod arm 3]
  - 2. Schema test: `ShipMode.options` is `['local', 'remote']`; `PreReviewRoundOutcome.options` is `[...PreReviewOutcome.options, 'pending']`; `ReviewInvocation.shape.outcome`, the run-card member's `mode` in `Directive.options`, and the unwrapped `EvalCase.shape.role`, `EvalCase.shape.effort`, `CardRun.shape.mode` and `ProjectConfig.shape.mode` are the same objects as the R1 schemas (`assert.equal`). RED on main. [R1] [R2] [R3] [dod arm 3]
  - 3. `runGoal` with stub deps (a controller that returns one run-card directive, a provider that records `effort` and returns outcome `error`) sends each of `EffortLevel.options` unchanged and `medium` for `extreme`. Passes on main. [R2] [R3] [dod arm 3]
  - 4. A goal from `createGoal` (`makeFixture`) holds `roleProfiles` in the role order `planner, implementer, investigator, reviewer, release-specialist`. Passes on main. [R3] [dod arm 3]
  - 5. Mutants in the attempt evidence, each alone, then restored: a sixth `EffortLevel` member fails item 3 on main (`medium` sent) and passes it at the candidate; at the candidate, `review-policy.ts:64` back to the written list fails item 1; `types.ts:318` back to a written enum fails items 1 and 2; main's written role list at `controller.ts:195` fails item 1; the same list reordered fails item 4. [R1] [R2] [dod arm 3]
  - 6. Kept, unchanged and passing: the other DoD test files; `git diff origin/main...HEAD --stat -- tests/` lists only the new file. [R3] [R4] [dod arm 3]
  - 7. Reviewer-verified against `git diff origin/main...HEAD`: only allow_paths change; the five definitions named in R1 are unchanged; no accepted value or default changes; `src/artifacts/card.ts:139`, the `[CARD-TIER-BADVALUE]` finding with its text `tier "<value>" is not S, 1 or 0`, is unchanged. [R1] [R3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
  - 9. Issue 571's `npm run check`: before the first R3, a local `npm run check` at the candidate whose failing tests all fail at the base on the same machine (base and candidate summaries pasted), and the candidate's CI `check` jobs green. [R3] [R4]
depends_on: []
budget: 130
tdd: true
sweep: "Main ff045269, `git grep -n` in src for each member list joined by `, ` or ` | `: effort `runner.ts:42`, `run-driver.ts:82`, `cli/main.ts:776`; role `runner.ts:41`, `controller.ts:195`; tier `review-policy.ts:36`, `card.ts:138`; run status `review-policy.ts:64`; outcome `types.ts:271`, `:318`, `review-policy.ts:448`, `card-runner.ts:2908`; mode `config.ts:128`, `types.ts:954`, `directive.ts:29`, `ship.ts:55`, `card-runner.ts:83`, `github-ship.ts:621`. Open PRs 723 and 724 and the four worktrees change none of the allow_paths."
forbid: [network, changing an accepted value or default, changing an existing test file]
non_goals:
  - "the lists in files held by running lanes: `src/cli/main.ts:776` (`card next --effort`), `src/loop/card-runner.ts:83` and `:2908`, `src/delivery/github-ship.ts:621`; a follow-up card once those lanes merge"
  - "subsets of an enumeration: the family ladders `src/core/effort.ts:242-244` and the `low, medium, high` fallbacks (`src/core/roles.ts:45`, `src/loop/controller.ts:455`)"
  - "a repository-wide rule that two equal member sets are one concept, and any split of `types.ts` (issue 571, not proposed)"
hygiene: "Issue 571 (audit index 532). No behaviour change, so no changelog fragment and no changelog.d path (`changelog.d/README.md`; precedent T0-CHILDENV-HOOK-REST). `ProjectTier.options` is `['0', '1', 'S']`: zod keys the enum object by member and integer-like keys come first, so do not derive an ordered list from it; `Role` has no such member. Budget: added plus deleted lines under src/ and tests/; the card file is registered on main before the branch and is outside the budget, its attempt evidence included (precedent T0-CHILDENV-HOOK-REST; on the `github` ship path the budget is advisory, `docs/OPERATIONS.md:160`). Prototype in the drafter's scratch folder (`git archive 9149ad08`, Windows, Node 22.23.1): src +26 -19, test file 69 lines, 114 in all; items 1 and 2 RED on main and 3 and 4 pass; each mutant of item 5 fails exactly the items it names; DoD exit 0 in 34 s (last arm 305 pass); `npm test` 6911 tests, 3 fail, the same 3 that fail on main ff045269 (`outcome-github.test.ts:423`, `:535`, `outcome-usage.test.ts:253`: they run only where a `duckdb` binary exists, so CI skips them, and expect no `summary_review_by_week` view). DoD on main ff045269 without the new file: exit 0 in 35 s (check:tree 102 pass, last arm 301 pass)."
doc_sync: none
---

# T0-TYPES-ENUM-ONCE

## Deliverable
Issue 571: the member lists of `EffortLevel`, `Role`, `ProjectTier`, `RunStatus`, `PreReviewOutcome` and the `local | remote` mode are written once in `src/core/types.ts`; the eval case reader, `aidlc run`, goal creation, the verdict reader, the card reader, the config, the directive and the ship request take them from there.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/enum-once.test.ts tests/surface/evals.test.ts tests/scenarios/run-driver.test.ts tests/core/review-policy.test.ts tests/core/finding-identity.test.ts tests/core/finding-severity.test.ts tests/core/types.test.ts tests/core/config.test.ts tests/surface/config.test.ts tests/surface/card.test.ts tests/infra/ship.test.ts tests/scenarios/t1-plan.test.ts tests/scenarios/card-writer-lessons.test.ts
```
- Expected exit code: 0
