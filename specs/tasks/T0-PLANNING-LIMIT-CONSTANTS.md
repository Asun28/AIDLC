---
id: T0-PLANNING-LIMIT-CONSTANTS
title: "The arc admission default, the board counters and the bounds report read the planning and integration-repair limits from their constants"
status: merged
branch: T0-PLANNING-LIMIT-CONSTANTS
worktree: D:\wt\AIDLC\T0-PLANNING-LIMIT-CONSTANTS
allow_paths:
  - src/core/arc.ts
  - src/state/board.ts
  - src/state/bounds.ts
  - tests/surface/planning-limit-constants.test.ts
  - specs/tasks/T0-PLANNING-LIMIT-CONSTANTS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/planning-limit-constants.test.ts tests/core/arc.test.ts tests/infra/board.test.ts tests/infra/bounds.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The default of the `max` parameter of `canOpenIntegrationRepair` in `src/core/arc.ts` shall be `MAX_INTEGRATION_REPAIR_CYCLES`, and an explicit `max` argument shall still decide.
  - R2. The `Counters` line of the board (`src/state/board.ts`) shall take its two denominators from `MAX_PLANNING_INVOCATIONS` and `MAX_INTEGRATION_REPAIR_CYCLES`.
  - R3. The two exhausted-bound checks of `src/state/bounds.ts` shall compare `planningInvocations` with `MAX_PLANNING_INVOCATIONS` and `integrationRepairCycles` with `MAX_INTEGRATION_REPAIR_CYCLES`.
  - R4. With the constants at their values on main (2 and 1), the board text, the bounds report and every admission result shall be byte-identical to main.
acceptance:
  - 1. `tests/surface/planning-limit-constants.test.ts`, new file, reads `src/core/arc.ts`, `src/state/board.ts` and `src/state/bounds.ts` with the TypeScript syntax tree (the approach of `tests/surface/layers.test.ts`) and asserts: the default initializer of `max` in `canOpenIntegrationRepair` is the identifier `MAX_INTEGRATION_REPAIR_CYCLES`; the template of the `Counters` line holds the identifiers `MAX_PLANNING_INVOCATIONS` and `MAX_INTEGRATION_REPAIR_CYCLES` and no `/2` or `/1` literal text; each of the two `>=` comparisons in `bounds.ts` whose left side is `planningInvocations` or `integrationRepairCycles` has the matching constant identifier on its right. Five separate tests, one per literal (the admission default, the planning denominator, the repair denominator, the planning bound and the repair bound), each of which first fails on main on its own constant-reference assertion, so no failure hides the next. RED on main. [R1] [R2] [R3] [dod arm 3]
  - 2. Same file, `canOpenIntegrationRepair(1, 2).allowed` is true and `canOpenIntegrationRepair(2, 2).allowed` is false, and `canOpenIntegrationRepair(1).detail` names `1/1`. [R1] [R4] [dod arm 3]
  - 3. `tests/core/arc.test.ts`, `tests/infra/board.test.ts` and `tests/infra/bounds.test.ts` pass unchanged; `git diff origin/main --stat -- tests/` lists only the new file. [R4] [dod arm 3]
  - 4. The typecheck is clean and `npm run check:tree` passes (the layer rules hold: `core/` imports only `./types.ts`, `state/` imports `core/`). [dod arm 1] [dod arm 2]
depends_on: []
budget: 20
tdd: true
sweep: "Issue 533, audit index 532, main at 32526b49. The constants are `src/core/types.ts:1345-1346`; the controller already reads them (`src/loop/controller.ts:336`, `:471`). The five literals: `src/core/arc.ts:191` (`max = 1`), `src/state/board.ts:63` (`/2`, `/1`), `src/state/bounds.ts:47` (`>= 2`), `:48` (`>= 1`). `canOpenIntegrationRepair` callers: `src/loop/controller.ts:756` (no `max`), `tests/core/arc.test.ts:126-128`. No other expression in `src/` restates the two allowances (`grep -rn \"planningInvocations\\|integrationRepairCycles\" src`, the attempt evidence lists the result). No behaviour changes, so there is no changelog fragment."
forbid: [network, changing the value of a constant, changing review or effort denominators, changing board or report text]
non_goals:
  - "review and effort allowance denominators, which differ by baseline, continuation and effective allowance (issue 533 leaves them out)"
  - "a configurable planning or repair limit"
---

# T0-PLANNING-LIMIT-CONSTANTS

## Deliverable
Issue 533: the five literals that restate the planning and integration-repair limits read the two constants of `src/core/types.ts`.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/planning-limit-constants.test.ts tests/core/arc.test.ts tests/infra/board.test.ts tests/infra/bounds.test.ts
```
- Expected exit code: 0
