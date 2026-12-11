---
id: T0-SHIP-SKIPRED-DECLARED
title: "The scaffold ship path passes `-SkipRed` to a `scripts/task.ps1` it can read only when the parameter block declares it"
status: merged
branch: T0-SHIP-SKIPRED-DECLARED
worktree: D:\wt\AIDLC\T0-SHIP-SKIPRED-DECLARED
allow_paths:
  - src/delivery/ship.ts
  - tests/infra/ship.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-SKIPRED-DECLARED.md
  - specs/tasks/T0-SHIP-SKIPRED-DECLARED.md
dod_command: npm run typecheck && node --test tests/infra/ship.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `req.skipRed` is true and the parameter block of `<mainRoot>/scripts/task.ps1` declares `SkipRed`, `ScaffoldShipPath.ship` shall pass `-SkipRed` after `-Local` and before `-NoAutoMerge`, as on the base.
  - R2. WHEN `req.skipRed` is true and the script is read and its parameter block does not declare `SkipRed`, `ScaffoldShipPath.ship` shall pass no `-SkipRed` and keep every other argument in its order.
  - R3. WHEN `req.skipRed` is true and the read of the script throws, `ScaffoldShipPath.ship` shall pass `-SkipRed` as on the base.
  - R4. WHEN `req.skipRed` is not true, `ScaffoldShipPath.ship` shall pass no `-SkipRed`.
  - R5. The `ScaffoldShipPath` item of `docs/ARCHITECTURE.md` shall state the three statements of section Doc text.
  - R6. `changelog.d/T0-SHIP-SKIPRED-DECLARED.md` shall state in one line that the scaffold ship path passes `-SkipRed` to a `scripts/task.ps1` it can read only when the script declares it.
acceptance:
  - 1. `tests/infra/ship.test.ts`, new test. With the script of fixture D, `ship({ cardId, base: 'origin/main', mode: 'local', skipRed: true, noAutoMerge: true })` gives the argv the test at `:253` expects. [R1] [dod arm 2]
  - 2. Same file, new test. With fixture D less its `$SkipRed` line, the argv is that argv without `-SkipRed`. Fails on the base. [R2] [dod arm 2]
  - 3. Same file, new test, one row per form, each without `-SkipRed` in the argv. `$SkipRed` occurs only (a) in a comment line of the block, (b) after a `#` on a parameter line of the block, (c) in the parameter block of a function below the block, (d) in the script body below the block, (e) as `$SkipRedirect` in the block; and (f) the script holds no `param(` line. Fails on the base. [R2] [dod arm 2]
  - 4. Same file, new test, one row per form, each with `-SkipRed` in the argv. (a) `[Switch] $skipred`, (b) the one-line block `param([string]$TaskId, [switch]$SkipRed)`, (c) fixture D with CRLF line ends, (d) fixture D after a UTF-8 byte order mark, (e) fixture P, (f) a block of several lines that closes on the line `  [switch]$SkipRed)`. [R1] [dod arm 2]
  - 5. Same file. The test at `:253`, which has no script file, passes with no line changed. A new test with a directory at `scripts/task.ps1` gives the same argv. [R3] [dod arm 2]
  - 6. Same file, new test. With fixture D, a request without `skipRed` and a request with `skipRed: false` each give an argv without `-SkipRed`. [R4] [dod arm 2]
  - 7. RED receipt, raw TAP lines. On the base, items 2 and 3 fail and every other test of the file passes. [R2]
  - 8. Reviewer-verified against the diff. The `ScaffoldShipPath` item of `docs/ARCHITECTURE.md` states (a) to (c) of section Doc text and keeps the three sentences that `tests/infra/ship.test.ts:701` pins. The changelog line states R6, and `tests/surface/changelog-fragments.test.ts` passes. [R5] [R6] [dod arm 2]
  - 9. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 90
tdd: true
sweep: "Main 4a3da522. `git grep -n SkipRed -- src tests docs`: `src/delivery/ship.ts:352` (the push), `src/loop/card-runner.ts:2000` (`skipRed: !card.tdd`, the only caller that sets it), `tests/infra/ship.test.ts:268` (the argv of the test at `:253`), `docs/ARCHITECTURE.md:240` (`[-SkipRed]` in the command form), `docs/references/README.md:10` (a source row, not changed). The scaffold phase commands of `src/cli/main.ts` build their argv with `taskPs1Args` and pass no `-SkipRed`."
forbid: [network, credentials]
non_goals:
  - "a PowerShell parser: a block comment inside the parameter block, a `#` inside a quoted default on the declaring line, a block whose closing parenthesis shares a line with a parameter, and a script with no script-level block, where the first `param(` line of a function opens the block, are read by the line rule of section Terms, with the result that rule gives"
  - "a probe of `-Base`, `-Local` or `-NoAutoMerge`, and a second ship after a parameter binding error"
  - "`skipRed: !card.tdd` in `src/loop/card-runner.ts`, and the RED receipt rule of the card machine"
hygiene: "Put each new fixture script in its own temporary directory: the test at `:253` relies on a main root that has no script. Keep the three sentences of `SAGA_LEG_ARCHITECTURE_SENTENCES` (`tests/infra/ship.test.ts:701`) byte-equal in `docs/ARCHITECTURE.md`. Mutation rows for the attempt evidence, each one edit of `src/delivery/ship.ts`, restored by copy: the declared check made always true fails items 2 and 3; made always false fails items 1 and 4; the comment cut removed fails rows 3a and 3b; the block end ignored fails rows 3c and 3d. Overlap, main 4a3da522: `src/delivery/ship.ts` is in the allow_paths of the active todo cards T1-SHIP-PUBLISH and T1-SHIP-PUBLISH-WIRE, and `docs/ARCHITECTURE.md` in those of 10 active todo cards; run apart from each."
doc_sync: required
---

# T0-SHIP-SKIPRED-DECLARED

## Deliverable
`ScaffoldShipPath.ship` passes `-SkipRed` for a `tdd: false` card only when the project's `scripts/task.ps1` declares that parameter. A script that no longer declares it ships such a card. When the script cannot be read, the argv stays as before.

## Why
The scaffold retired the switch. Commit 4e43ab24 of claude-devops-scaffold (T315-RETIRE-DEAD-SURFACES, 2026-10-15) removed `[switch]$SkipRed` from `scripts/task.ps1`, which keeps `[CmdletBinding()]`. This repository still passes it for every card with `tdd: false` (`src/loop/card-runner.ts:2000`, `src/delivery/ship.ts:352`).

Measured on 2026-12-06 with a script that holds the scaffold HEAD parameter set: `pwsh -File <script> -TaskId X -Phase ship -Base main -SkipRed` exits 1 with "A parameter cannot be found that matches parameter name 'SkipRed'." Without the switch it exits 0.

Three script generations exist, so removing the switch is wrong too:

| Generation | Example | `-SkipRed` |
|---|---|---|
| Live | MyInspection at e56b00fd, line 46 and 434 to 437 | needed: a ship with no RED evidence throws without it |
| No-op | scaffold at cecf7f63 (v0.47.0), MyInspection at f9a47d3e | accepted and ignored |
| Removed | scaffold at 9876d028 | refused by parameter binding |

Claude and Codex gpt-6-astra agreed this shape on 2026-12-06 (`_local/upstream-refresh-consensus/`, not tracked).

## Terms
- The parameter block: the lines from the first line that starts, after white space, with `param(` in any letter case, to the first later line that holds only `)`, white space and an optional `#` comment. A `param(` line whose text before its first `#` ends with `)` is the whole block. A script with no such opening line declares nothing. An opening line with no such closing line opens a block that runs to the end of the file.
- The block declares `SkipRed` when one of its lines, in the text before that line's first `#`, holds `$SkipRed` in any letter case, not followed by a letter, a digit or `_`.
- The script is read as UTF-8. A leading byte order mark and CRLF line ends change nothing.

## Fixture D
```powershell
[CmdletBinding()]
param(
  [Parameter(Mandatory)]
  [string]$TaskId,
  [string]$Base = '',
  [switch]$Local,
  [switch]$SkipRed,    # compat no-op (kept so documented commands still bind)
  [switch]$NoAutoMerge
)
```

## Fixture P
The shape of the real scripts before the block (scaffold at cecf7f63 and 9876d028, MyInspection at e56b00fd and f9a47d3e): a `#requires` line, comment-based help, `[CmdletBinding()]`, and a validation attribute on a parameter before `$SkipRed`.
```powershell
#requires -Version 7
<#
.SYNOPSIS
  Card phase driver. Run with -Phase ship to ship a card.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)]
  [string]$TaskId,
  [ValidateSet('start', 'red', 'ship', 'cleanup')][string]$Phase = 'start',
  [switch]$SkipRed,
  [switch]$Force
)
```

## Doc text
R5 and acceptance 8. The `ScaffoldShipPath` item of `docs/ARCHITECTURE.md` states:

(a) For a card with `tdd: false` and a `scripts/task.ps1` that is read, `-SkipRed` is passed only when the parameter block of the script declares that parameter.
(b) A script that is read and does not declare it gets no `-SkipRed`.
(c) A script that cannot be read gets `-SkipRed`, as before this card.

## Budget
Added plus deleted lines of the lane outside this card file.

| Part | Lines |
|---|---|
| `src/delivery/ship.ts`: one function that reads the block, the changed push, their comments | 18 |
| `tests/infra/ship.test.ts`: six tests, two fixtures, one helper that writes a script | 63 |
| `docs/ARCHITECTURE.md`: the item's added sentences | 2 |
| Changelog fragment | 1 |
| Total | 84 |

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/ship.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 2 and 3 fail on the base and pass after; every test that exists on the base passes with no assertion changed.
