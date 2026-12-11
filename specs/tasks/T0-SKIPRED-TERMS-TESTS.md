---
id: T0-SKIPRED-TERMS-TESTS
title: "Four test rows pin the four `-SkipRed` parameter-block statements that no test catches (issue 798)"
status: merged
branch: T0-SKIPRED-TERMS-TESTS
worktree: D:\wt\AIDLC\T0-SKIPRED-TERMS-TESTS
allow_paths:
  - tests/infra/ship.test.ts
  - specs/tasks/T0-SKIPRED-TERMS-TESTS.md
dod_command: npm run typecheck && node --test tests/infra/ship.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `req.skipRed` is true and `scripts/task.ps1` holds no `param(` line, `ScaffoldShipPath.ship` shall pass no `-SkipRed`, also when the last line holds `$SkipRed` and no line feed follows it.
  - R2. WHEN `req.skipRed` is true and the parameter block opens with `Param(` and declares `$SkipRed`, `ScaffoldShipPath.ship` shall pass `-SkipRed`.
  - R3. WHEN `req.skipRed` is true and the only `param(` of the script follows other text on its line, `ScaffoldShipPath.ship` shall pass no `-SkipRed`.
  - R4. WHEN `req.skipRed` is true and the first `param(` line is a one-line block without `$SkipRed`, `ScaffoldShipPath.ship` shall pass no `-SkipRed`, also when a later line holds `$SkipRed`.
acceptance:
  - 1. `tests/infra/ship.test.ts`, T0-SHIP-SKIPRED-DECLARED describe block, row `G6` with fixture G6: exactly `argv(root, false)`. [R1] [dod arm 2]
  - 2. Same block, row `G9` with fixture G9: exactly `argv(root, true)`. [R2] [dod arm 2]
  - 3. Same block, row `G10` with fixture G10: exactly `argv(root, false)`. [R3] [dod arm 2]
  - 4. Same block, row `G11` with fixture G11: exactly `argv(root, false)`. [R4] [dod arm 2]
  - 5. Attempt evidence, section Guard sweep. A script file makes each edit alone, runs the test file and restores the source by copy. `cmp` against the saved copy passes at the end. Each edit fails its own row, and the evidence names every test it fails. [R1] [R2] [R3] [R4]
  - 6. Every test of the file on main passes with no line changed. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [R1] [R2] [R3] [R4] [dod arm 1] [dod arm 2]
depends_on: []
budget: 12
tdd: false
forbid: [network, credentials, a committed change under src/, a change to an existing test row or its fixture]
non_goals:
  - "a change of the parameter-block rule or of any other `-SkipRed` behaviour"
  - "the T0-SHIP-SKIPRED-DECLARED sweep edits that a test already catches, and the equivalent edit G14"
hygiene: "Issue 798, rows G6, G9, G10 and G11 of the T0-SHIP-SKIPRED-DECLARED guard sweep. tdd false: main already has the behaviour, so no RED exists. The guard sweep is the proof (precedent T0-R3-RESERVE-FENCE-TEST). No behaviour changes, so there is no changelog fragment. Drafting check on main fef87a92: each fixture gives its argv, and each edit changes its own row only. Lessons checked, the ten newest: rows compare the whole argv (T0-DONE-GOAL-TERMINAL). The card asks for no raw TAP. Set TEMP and TMP outside the user profile for output pasted here (T0-SHIP-SKIPRED-DECLARED). Overlap: eight todo cards list `tests/infra/ship.test.ts`; run apart from each."
doc_sync: none
---

# T0-SKIPRED-TERMS-TESTS

## Deliverable
Four new rows in `tests/infra/ship.test.ts` each fail when one guard of `acceptsSkipRed` (`src/delivery/ship.ts:359`) is removed.

## Fixtures
Each row writes its script with `shipWith`. Its name starts with its label.

| Label | Script (JavaScript string) | Statement in Terms of T0-SHIP-SKIPRED-DECLARED |
|---|---|---|
| G6 | `'[CmdletBinding()]\nWrite-Host $SkipRed'` | A script with no opening line declares nothing. |
| G9 | `'Param(\n  [string]$TaskId,\n  [switch]$SkipRed\n)\n'` | `param(` in any letter case. |
| G10 | `'function Run { param([switch]$SkipRed) }\n'` | The line starts, after white space, with `param(`. |
| G11 | `'param([string]$TaskId)\nWrite-Host $SkipRed\n'` | A `param(` line ending in `)` is the whole block. |

## Guard sweep
| Edit of `src/delivery/ship.ts` | Row it fails |
|---|---|
| `if (open < 0) return false;` removed | G6 |
| the `i` flag removed from `/^\s*param\(/i` | G9 |
| `/^\s*param\(/i` made `/param\(/i` | G10 |
| `/\)\s*$/.test(lines[open]!) ? open : ` removed | G11 |

## Budget
About 4 added lines in the `undeclared` and `declared` arrays, outside this card file.

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/ship.test.ts
```
- Expected exit code: 0
- Assertion: the four new rows pass, and each guard sweep edit fails its own row.
