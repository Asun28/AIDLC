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

## PR summary

### What
The scaffold ship path passes `-SkipRed` for a `tdd: false` card only when `scripts/task.ps1` declares that parameter. A script that cannot be read still gets `-SkipRed`.
Example: a ship of a `tdd: false` card with the current scaffold script. Before: pwsh exits 1 on parameter binding. After: the argv has no `-SkipRed`.

### Why / Intent
The scaffold removed `[switch]$SkipRed` from `scripts/task.ps1` in commit 4e43ab24. Each `tdd: false` card then failed to ship with a parameter binding error.
Older scripts still need the switch or accept it, so removing it from the argv is wrong too. The ship path reads the script and decides.

### How / Behaviour
`ScaffoldShipPath.ship` calls the private method `acceptsSkipRed` only when `req.skipRed` is true. That method reads the script as UTF-8.
It cuts each line at its first `#` and finds the parameter block: the first `param(` line to the next line of only `)`, or to the end. It then looks for `$SkipRed` in any letter case, not followed by a letter, digit or `_`.
A read that throws returns true, so the argv stays as on the base.

### System impact
Callers keep the same `ShipRequest` and the same argv order. Only the presence of `-SkipRed` changes.
CLI/API/state compatibility: No command, option, exit code, configuration key or stored record changes. A script that declares `$SkipRed` gets the same argv as before.
Performance and resource lifetime: Each ship with `skipRed` reads `scripts/task.ps1` once with `readFileSync`. No process starts and no file is written.
Concurrency and locking: Not applicable: the read takes no lock and changes no state.

### Security
Permissions and trust boundaries: The ship path reads one file under the main checkout. It already runs that file with pwsh.
Untrusted input: The script text is read only by regular expressions. Its content cannot add an argument; it can only remove `-SkipRed`.
Secrets and personal data: Nothing from the script reaches logs, records or the pull request.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/infra/ship.test.ts` gets 17 tests, one for each named form of acceptance 1 to 6. The test at line 253 has no changed line.
Failure cases: A read that throws (a directory at the path), a comment, a nested function block, the script body, a longer name, and no block.
Evidence and verification limits: The DoD exits 0 on Windows 11 with Node 22. The full suite and the build run in CI, not locally.

### Risk
Low. The change touches one argument of one ship path. A script that cannot be read keeps the old argv.
Failure and detection: A wrong read drops a needed `-SkipRed`. The scaffold then stops the ship with its RED evidence message and exits 1.
Rollback and state recovery: Revert the commit. The change leaves no state behind.

### Ownership
Card T0-SHIP-SKIPRED-DECLARED, goal g-20261205225157-1e3c88. No issue.

### Docs
The `ScaffoldShipPath` item of `docs/ARCHITECTURE.md` states the new rule. `changelog.d/T0-SHIP-SKIPRED-DECLARED.md` records it.

## Attempt evidence

Attempt 1, effort medium. Base `f13c5c9f`. RED commit `17779fa1` holds the new tests alone.

| Item | Proof | Result |
|---|---|---|
| 1 | `1: a script whose parameter block declares $SkipRed gets the argv of the base` | pass; full argv compared |
| 2 | `2: a script read without $SkipRed in its parameter block gets no -SkipRed, other arguments in order` | fails on base, passes after |
| 3 | rows `3a` to `3f`, one test each, the form in the test name | each fails on base, passes after |
| 4 | rows `4a` to `4f`, one test each, the form in the test name | pass on base and after |
| 5 | `ship() drives task.ps1 from the main checkout with preserved base and mode` (no line changed) and `5: a directory at scripts/task.ps1, which cannot be read, gets -SkipRed as on the base` | pass |
| 6 | `6a: a request without skipRed, with fixture D: no -SkipRed` and `6b: a request with skipRed false, with fixture D: no -SkipRed` | pass |
| 7 | RED receipt below: 49 tests, 42 pass, 7 fail; the failures are items 2 and 3a to 3f, each a `deepStrictEqual` mismatch | as acceptance 7 states |
| 8 | Doc text (a) to (c) appended to the `ScaffoldShipPath` item; the three `SAGA_LEG_ARCHITECTURE_SENTENCES` stay byte-equal (their test passes in the DoD); `tests/surface/changelog-fragments.test.ts` passes | pass; reviewer to verify the text |
| 9 | `npm run typecheck`, which runs `npm run check:tree` | exit 0; check:tree 193 tests, 193 pass |

DoD: `npm run typecheck && node --test tests/infra/ship.test.ts tests/surface/changelog-fragments.test.ts` exits 0. The typecheck passes. `check:tree` runs 193 tests: 193 pass, 0 fail. The card tests run 53 tests: 53 pass, 0 fail.

Diff outside this card file: 90 changed lines against a budget of 90. `src/delivery/ship.ts` +18 -1, `tests/infra/ship.test.ts` +68, `docs/ARCHITECTURE.md` +1 -1, changelog fragment +1.

### Guard sweep
Each row is one edit of `src/delivery/ship.ts`, made by a script file. The script ran `tests/infra/ship.test.ts`, restored the file by copy and compared bytes. `cmp` against the saved copy passed at the end.

| Row | Guard and loosened form | Tests that failed |
|---|---|---|
| H1 | declared check made always true (`req.skipRed && true`) | 2, 3a, 3b, 3c, 3d, 3e, 3f |
| H2 | declared check made always false (`req.skipRed && false`) | the test at line 253, 1, 4a to 4f, 5 |
| H3 | comment cut removed (`.map((line) => line)`) | 3a, 3b |
| H4 | block end ignored (slice to the end of the file) | 3c, 3d |
| G5 | a read that throws returns false | the test at line 253, 5 |
| G6 | `if (open < 0) return false` removed | none: gap. With no `param(` line the slice reads the last line only, and the 3f fixture ends with an empty line. |
| G7 | name lookahead `(?![A-Za-z0-9_])` removed | 3e |
| G8 | `i` flag removed from the name pattern | 4a |
| G9 | `i` flag removed from the `param(` pattern | none: gap. No fixture spells `Param(` with another case. |
| G10 | `^\s*` anchor removed from the `param(` pattern | none: gap. No fixture has `param(` after other text before the block. |
| G11 | one-line block rule removed | none: gap. In 4b nothing follows the one-line block, so a block to the end gives the same result. |
| G12 | closing line pattern made `/\)/` | 1, 4c, 4d, 4e |
| G13 | slice end excludes the closing line | 4b |
| G14 | split on `\n` only | equivalent: `\s` matches the `\r` that a CRLF line keeps, and `\r` is not a letter, digit or `_`. |

The four gaps G6, G9, G10 and G11 have no test. The card names no fixture form for them. Adding one changes the tests after the RED commit, so they are reported here and not added.

### Input forms of the new hunk
- A read that throws: item 5 (a directory at the path). No script file: the test at line 253.
- A byte order mark: 4d. `\s` also matches U+FEFF, so a BOM before `param(` changes nothing.
- CRLF line ends: 4c.
- A comment: 3a (a comment line), 3b (after a parameter), 1 and 4c (a trailing comment on the declaring line).
- A nested block: 3c (a function block below the script block).
- A block with no closing line: 4f. A one-line block: 4b.

### RED receipt
Commit `17779fa1`, `src/delivery/ship.ts` of the base. Command as run, in Bash:

`TEMP='D:\wt\_tmp\skipred-red' TMP='D:\wt\_tmp\skipred-red' node --test --test-reporter=tap tests/infra/ship.test.ts`

The tests create their temporary directories under `TEMP`. The prefix keeps every path of a user profile out of the receipt. Exit status: 1. The output has 779 lines, sha256 `5fe37ef29376ed37ef3b747bb1d8f60b8312d87724784dc2dad9d8df4e02c367`. It is inserted whole by a script and is not edited.

```text
TAP version 13
# Subtest: delivery/ship (classification of the scaffold ship saga)
    # Subtest: maps every known sentinel to its outcome class
    ok 1 - maps every known sentinel to its outcome class
      ---
      duration_ms: 4.5671
      type: 'test'
      ...
    # Subtest: exit 0 is merged only on the [SAGA-DONE] contract; exit 0 with SAGA-FAIL still classifies the sentinel
    ok 2 - exit 0 is merged only on the [SAGA-DONE] contract; exit 0 with SAGA-FAIL still classifies the sentinel
      ---
      duration_ms: 0.4112
      type: 'test'
      ...
    # Subtest: captures the resume command and PR number; timeouts and unknown exits are unclassified
    ok 3 - captures the resume command and PR number; timeouts and unknown exits are unclassified
      ---
      duration_ms: 0.2777
      type: 'test'
      ...
    1..3
ok 1 - delivery/ship (classification of the scaffold ship saga)
  ---
  duration_ms: 6.7328
  type: 'suite'
  ...
# Subtest: delivery/ship merge contract (T0-EXIT-ZERO-NOT-MERGED)
    # Subtest: acceptance 1: each alternative that read an exit 0 as merged without the contract is merge-unconfirmed; a failure sentinel on exit 0 fails closed [R1]
    ok 1 - acceptance 1: each alternative that read an exit 0 as merged without the contract is merge-unconfirmed; a failure sentinel on exit 0 fails closed [R1]
      ---
      duration_ms: 0.4216
      type: 'test'
      ...
    # Subtest: acceptance 2: a scaffold success prints no sentinel and stays merge-unconfirmed with its token on disk; the adapter does not upgrade it [R1]
    ok 2 - acceptance 2: a scaffold success prints no sentinel and stays merge-unconfirmed with its token on disk; the adapter does not upgrade it [R1]
      ---
      duration_ms: 16.5861
      type: 'test'
      ...
    # Subtest: acceptance 2: a merged dry-run prints [SAGA-DONE] and classifies as merged again; a merge-unconfirmed dry-run exits 0 [R3]
    ok 3 - acceptance 2: a merged dry-run prints [SAGA-DONE] and classifies as merged again; a merge-unconfirmed dry-run exits 0 [R3]
      ---
      duration_ms: 0.4127
      type: 'test'
      ...
    1..3
ok 2 - delivery/ship merge contract (T0-EXIT-ZERO-NOT-MERGED)
  ---
  duration_ms: 17.7038
  type: 'suite'
  ...
# Subtest: delivery/ship merge contract rule (T0-EXIT-ZERO-NOT-MERGED-3)
    # Subtest: a receipt carrying several failure markers classifies by main's precedence (T0-SHIP-FAILURE-ORACLE)
    ok 1 - a receipt carrying several failure markers classifies by main's precedence (T0-SHIP-FAILURE-ORACLE)
      ---
      duration_ms: 0.5114
      type: 'test'
      ...
    # Subtest: every exit-0 receipt main read as merged is merged or merge-unconfirmed, and every other keeps its failure class
    ok 2 - every exit-0 receipt main read as merged is merged or merge-unconfirmed, and every other keeps its failure class
      ---
      duration_ms: 7.6667
      type: 'test'
      ...
    1..2
ok 3 - delivery/ship merge contract rule (T0-EXIT-ZERO-NOT-MERGED-3)
  ---
  duration_ms: 8.5167
  type: 'suite'
  ...
# Subtest: delivery/ship ScaffoldShipPath (file contracts)
    # Subtest: readVerdict reads .review/<branch>.json and .rounds from the card worktree
    ok 1 - readVerdict reads .review/<branch>.json and .rounds from the card worktree
      ---
      duration_ms: 4.2143
      type: 'test'
      ...
    # Subtest: readVerdict keeps a run_status outside the five values as malformed, never as a review that completed
    ok 2 - readVerdict keeps a run_status outside the five values as malformed, never as a review that completed
      ---
      duration_ms: 2.3602
      type: 'test'
      ...
    # Subtest: readRedReceipt reads the RED phase receipt
    ok 3 - readRedReceipt reads the RED phase receipt
      ---
      duration_ms: 0.7127
      type: 'test'
      ...
    # Subtest: readMergeToken parses the T24 merge credential from the git common dir
    ok 4 - readMergeToken parses the T24 merge credential from the git common dir
      ---
      duration_ms: 0.9203
      type: 'test'
      ...
    # Subtest: ship() drives task.ps1 from the main checkout with preserved base and mode
    ok 5 - ship() drives task.ps1 from the main checkout with preserved base and mode
      ---
      duration_ms: 0.2859
      type: 'test'
      ...
    1..5
ok 4 - delivery/ship ScaffoldShipPath (file contracts)
  ---
  duration_ms: 11.6735
  type: 'suite'
  ...
# Subtest: delivery/ship ScaffoldShipPath -SkipRed only when task.ps1 declares it (T0-SHIP-SKIPRED-DECLARED)
    # Subtest: 1: a script whose parameter block declares $SkipRed gets the argv of the base
    ok 1 - 1: a script whose parameter block declares $SkipRed gets the argv of the base
      ---
      duration_ms: 1.2443
      type: 'test'
      ...
    # Subtest: 2: a script read without $SkipRed in its parameter block gets no -SkipRed, other arguments in order
    not ok 2 - 2: a script read without $SkipRed in its parameter block gets no -SkipRed, other arguments in order
      ---
      duration_ms: 2.5856
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-SKIPRED-DECLARED\\tests\\infra\\ship.test.ts:299:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            '-NoProfile',
            '-ExecutionPolicy',
            'Bypass',
            '-File',
        ...
            '-Local',
        +   '-SkipRed',
            '-NoAutoMerge'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-fcq9MI\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-NoAutoMerge'
      actual:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-fcq9MI\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-SkipRed'
        13: '-NoAutoMerge'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-SKIPRED-DECLARED/tests/infra/ship.test.ts:301:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: 3a: $SkipRed only in a comment line of the block: no -SkipRed
    not ok 3 - 3a: $SkipRed only in a comment line of the block: no -SkipRed
      ---
      duration_ms: 1.3056
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-SKIPRED-DECLARED\\tests\\infra\\ship.test.ts:312:5'
      failureType: 'testCodeFailure'
      error: |-
        3a: $SkipRed only in a comment line of the block
        + actual - expected
        ... Skipped lines
        
          [
            '-NoProfile',
            '-ExecutionPolicy',
            'Bypass',
            '-File',
        ...
            '-Local',
        +   '-SkipRed',
            '-NoAutoMerge'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-F6yb5F\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-NoAutoMerge'
      actual:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-F6yb5F\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-SkipRed'
        13: '-NoAutoMerge'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-SKIPRED-DECLARED/tests/infra/ship.test.ts:314:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: 3b: $SkipRed only after a \# on a parameter line of the block: no -SkipRed
    not ok 4 - 3b: $SkipRed only after a \# on a parameter line of the block: no -SkipRed
      ---
      duration_ms: 0.8618
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-SKIPRED-DECLARED\\tests\\infra\\ship.test.ts:312:5'
      failureType: 'testCodeFailure'
      error: |-
        3b: $SkipRed only after a # on a parameter line of the block
        + actual - expected
        ... Skipped lines
        
          [
            '-NoProfile',
            '-ExecutionPolicy',
            'Bypass',
            '-File',
        ...
            '-Local',
        +   '-SkipRed',
            '-NoAutoMerge'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-XoKNbR\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-NoAutoMerge'
      actual:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-XoKNbR\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-SkipRed'
        13: '-NoAutoMerge'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-SKIPRED-DECLARED/tests/infra/ship.test.ts:314:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: 3c: $SkipRed only in the parameter block of a function below the block: no -SkipRed
    not ok 5 - 3c: $SkipRed only in the parameter block of a function below the block: no -SkipRed
      ---
      duration_ms: 0.7795
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-SKIPRED-DECLARED\\tests\\infra\\ship.test.ts:312:5'
      failureType: 'testCodeFailure'
      error: |-
        3c: $SkipRed only in the parameter block of a function below the block
        + actual - expected
        ... Skipped lines
        
          [
            '-NoProfile',
            '-ExecutionPolicy',
            'Bypass',
            '-File',
        ...
            '-Local',
        +   '-SkipRed',
            '-NoAutoMerge'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-MwoEBF\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-NoAutoMerge'
      actual:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-MwoEBF\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-SkipRed'
        13: '-NoAutoMerge'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-SKIPRED-DECLARED/tests/infra/ship.test.ts:314:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: 3d: $SkipRed only in the script body below the block: no -SkipRed
    not ok 6 - 3d: $SkipRed only in the script body below the block: no -SkipRed
      ---
      duration_ms: 1.688
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-SKIPRED-DECLARED\\tests\\infra\\ship.test.ts:312:5'
      failureType: 'testCodeFailure'
      error: |-
        3d: $SkipRed only in the script body below the block
        + actual - expected
        ... Skipped lines
        
          [
            '-NoProfile',
            '-ExecutionPolicy',
            'Bypass',
            '-File',
        ...
            '-Local',
        +   '-SkipRed',
            '-NoAutoMerge'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-oJgi6x\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-NoAutoMerge'
      actual:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-oJgi6x\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-SkipRed'
        13: '-NoAutoMerge'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-SKIPRED-DECLARED/tests/infra/ship.test.ts:314:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: 3e: only $SkipRedirect in the block: no -SkipRed
    not ok 7 - 3e: only $SkipRedirect in the block: no -SkipRed
      ---
      duration_ms: 1.087
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-SKIPRED-DECLARED\\tests\\infra\\ship.test.ts:312:5'
      failureType: 'testCodeFailure'
      error: |-
        3e: only $SkipRedirect in the block
        + actual - expected
        ... Skipped lines
        
          [
            '-NoProfile',
            '-ExecutionPolicy',
            'Bypass',
            '-File',
        ...
            '-Local',
        +   '-SkipRed',
            '-NoAutoMerge'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-S2ptDx\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-NoAutoMerge'
      actual:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-S2ptDx\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-SkipRed'
        13: '-NoAutoMerge'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-SKIPRED-DECLARED/tests/infra/ship.test.ts:314:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: 3f: a script with no param( line: no -SkipRed
    not ok 8 - 3f: a script with no param( line: no -SkipRed
      ---
      duration_ms: 1.0831
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-SKIPRED-DECLARED\\tests\\infra\\ship.test.ts:312:5'
      failureType: 'testCodeFailure'
      error: |-
        3f: a script with no param( line
        + actual - expected
        ... Skipped lines
        
          [
            '-NoProfile',
            '-ExecutionPolicy',
            'Bypass',
            '-File',
        ...
            '-Local',
        +   '-SkipRed',
            '-NoAutoMerge'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-ovK5bS\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-NoAutoMerge'
      actual:
        0: '-NoProfile'
        1: '-ExecutionPolicy'
        2: 'Bypass'
        3: '-File'
        4: 'D:\\wt\\_tmp\\skipred-red\\aidlc-skipred-ovK5bS\\scripts\\task.ps1'
        5: '-TaskId'
        6: 'T1-FOO'
        7: '-Phase'
        8: 'ship'
        9: '-Base'
        10: 'origin/main'
        11: '-Local'
        12: '-SkipRed'
        13: '-NoAutoMerge'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-SKIPRED-DECLARED/tests/infra/ship.test.ts:314:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: 4a: [Switch] $skipred: -SkipRed
    ok 9 - 4a: [Switch] $skipred: -SkipRed
      ---
      duration_ms: 0.8122
      type: 'test'
      ...
    # Subtest: 4b: the one-line block param([string]$TaskId, [switch]$SkipRed): -SkipRed
    ok 10 - 4b: the one-line block param([string]$TaskId, [switch]$SkipRed): -SkipRed
      ---
      duration_ms: 0.5498
      type: 'test'
      ...
    # Subtest: 4c: fixture D with CRLF line ends: -SkipRed
    ok 11 - 4c: fixture D with CRLF line ends: -SkipRed
      ---
      duration_ms: 0.4926
      type: 'test'
      ...
    # Subtest: 4d: fixture D after a UTF-8 byte order mark: -SkipRed
    ok 12 - 4d: fixture D after a UTF-8 byte order mark: -SkipRed
      ---
      duration_ms: 0.4668
      type: 'test'
      ...
    # Subtest: 4e: fixture P: -SkipRed
    ok 13 - 4e: fixture P: -SkipRed
      ---
      duration_ms: 0.5172
      type: 'test'
      ...
    # Subtest: 4f: a block that closes on the line   [switch]$SkipRed): -SkipRed
    ok 14 - 4f: a block that closes on the line   [switch]$SkipRed): -SkipRed
      ---
      duration_ms: 0.6034
      type: 'test'
      ...
    # Subtest: 5: a directory at scripts/task.ps1, which cannot be read, gets -SkipRed as on the base
    ok 15 - 5: a directory at scripts/task.ps1, which cannot be read, gets -SkipRed as on the base
      ---
      duration_ms: 0.6301
      type: 'test'
      ...
    # Subtest: 6a: a request without skipRed, with fixture D: no -SkipRed
    ok 16 - 6a: a request without skipRed, with fixture D: no -SkipRed
      ---
      duration_ms: 0.8867
      type: 'test'
      ...
    # Subtest: 6b: a request with skipRed false, with fixture D: no -SkipRed
    ok 17 - 6b: a request with skipRed false, with fixture D: no -SkipRed
      ---
      duration_ms: 0.7778
      type: 'test'
      ...
    1..17
not ok 5 - delivery/ship ScaffoldShipPath -SkipRed only when task.ps1 declares it (T0-SHIP-SKIPRED-DECLARED)
  ---
  duration_ms: 24.813
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-SKIPRED-DECLARED\\tests\\infra\\ship.test.ts:275:1'
  failureType: 'subtestsFailed'
  error: '7 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: delivery/ship DryRunShipPath
    # Subtest: returns scripted outcomes in order, clamping to the last one, and records requests
    ok 1 - returns scripted outcomes in order, clamping to the last one, and records requests
      ---
      duration_ms: 0.6158
      type: 'test'
      ...
    1..1
ok 6 - delivery/ship DryRunShipPath
  ---
  duration_ms: 0.8108
  type: 'suite'
  ...
# Subtest: delivery/ship failing line (T0-SHIP-FAILING-LINE-2)
    # Subtest: acceptance 1: a dod-failed or verify-failed receipt names its first failing test or compile line, for every shape
    ok 1 - acceptance 1: a dod-failed or verify-failed receipt names its first failing test or compile line, for every shape
      ---
      duration_ms: 3.0345
      type: 'test'
      ...
    # Subtest: acceptance 1: a passing line, a TODO or SKIP line, the spec heading and a FAIL word inside a line are never the failing line
    ok 2 - acceptance 1: a passing line, a TODO or SKIP line, the spec heading and a FAIL word inside a line are never the failing line
      ---
      duration_ms: 5.3987
      type: 'test'
      ...
    # Subtest: acceptance 2: a scope-blocked or budget-over receipt names its gate line; two budget lines that differ only in their counts are one detail
    ok 3 - acceptance 2: a scope-blocked or budget-over receipt names its gate line; two budget lines that differ only in their counts are one detail
      ---
      duration_ms: 0.5467
      type: 'test'
      ...
    # Subtest: acceptance 3: the failing line is a cause string only: escapes removed, controls as spaces, normalised, cut to 160 characters, encoded
    ok 4 - acceptance 3: the failing line is a cause string only: escapes removed, controls as spaces, normalised, cut to 160 characters, encoded
      ---
      duration_ms: 0.6729
      type: 'test'
      ...
    # Subtest: acceptance 3: complete ANSI escape sequences are removed before the shape is matched (T0-SHIP-FAILING-LINE R3 decision 1 F2)
    ok 5 - acceptance 3: complete ANSI escape sequences are removed before the shape is matched (T0-SHIP-FAILING-LINE R3 decision 1 F2)
      ---
      duration_ms: 1.1307
      type: 'test'
      ...
    # Subtest: acceptance 3: every terminal control sequence is removed from the whole receipt before it is split, so no payload line is read (T0-SHIP-FAILING-LINE R3 decision 2)
    ok 6 - acceptance 3: every terminal control sequence is removed from the whole receipt before it is split, so no payload line is read (T0-SHIP-FAILING-LINE R3 decision 2)
      ---
      duration_ms: 6.1024
      type: 'test'
      ...
    # Subtest: acceptance 3: a C0 control inside a sequence is executed as the terminal parser does, so the sequence is removed whole (T0-SHIP-FAILING-LINE-2 R3 decision 1 F2)
    ok 7 - acceptance 3: a C0 control inside a sequence is executed as the terminal parser does, so the sequence is removed whole (T0-SHIP-FAILING-LINE-2 R3 decision 1 F2)
      ---
      duration_ms: 5.9136
      type: 'test'
      ...
    # Subtest: acceptance 3: the cut to 160 characters counts code points, so it never splits a character (T0-SHIP-FAILING-LINE R2 cycle 0 advisory)
    ok 8 - acceptance 3: the cut to 160 characters counts code points, so it never splits a character (T0-SHIP-FAILING-LINE R2 cycle 0 advisory)
      ---
      duration_ms: 0.356
      type: 'test'
      ...
    # Subtest: acceptance 4: with no failing line the four outcomes keep their constant detail, and every other outcome keeps its detail
    ok 9 - acceptance 4: with no failing line the four outcomes keep their constant detail, and every other outcome keeps its detail
      ---
      duration_ms: 1.8219
      type: 'test'
      ...
    # Subtest: acceptance 5: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the rule and its limit
    ok 10 - acceptance 5: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the rule and its limit
      ---
      duration_ms: 5.2513
      type: 'test'
      ...
    1..10
ok 7 - delivery/ship failing line (T0-SHIP-FAILING-LINE-2)
  ---
  duration_ms: 30.7162
  type: 'suite'
  ...
# Subtest: delivery/ship effect of unknown outcome (T0-SHIP-TIMEOUT)
    # Subtest: effect-unknown precedence [R4]
    ok 1 - effect-unknown precedence [R4]
      ---
      duration_ms: 1.6203
      type: 'test'
      ...
    1..1
ok 8 - delivery/ship effect of unknown outcome (T0-SHIP-TIMEOUT)
  ---
  duration_ms: 1.7304
  type: 'suite'
  ...
# Subtest: delivery/ship saga leg report (T0-SHIP-SAGA-LEG)
    # Subtest: acceptance 1: the issue 347 DoD-leg failure holding license words is dod-failed with the DoD sentinel and the failing TAP line [R2]
    ok 1 - acceptance 1: the issue 347 DoD-leg failure holding license words is dod-failed with the DoD sentinel and the failing TAP line [R2]
      ---
      duration_ms: 0.3747
      type: 'test'
      ...
    # Subtest: acceptance 2: a leg report naming DoD, verify, license-gate or leak-gate decides that class over every other rule; without its throw text the detail is saga leg <leg> [R1] [R2]
    ok 2 - acceptance 2: a leg report naming DoD, verify, license-gate or leak-gate decides that class over every other rule; without its throw text the detail is saga leg <leg> [R1] [R2]
      ---
      duration_ms: 0.4666
      type: 'test'
      ...
    # Subtest: acceptance 2: the report decides alike with or without its suffix and with leading or trailing spaces; the last [SAGA-FAIL] line decides [R1]
    ok 3 - acceptance 2: the report decides alike with or without its suffix and with leading or trailing spaces; the last [SAGA-FAIL] line decides [R1]
      ---
      duration_ms: 0.3221
      type: 'test'
      ...
    # Subtest: acceptance 3: a report naming another leg leaves the bracketed sentinels to decide, and the four text rules never decide [R3]
    ok 4 - acceptance 3: a report naming another leg leaves the bracketed sentinels to decide, and the four text rules never decide [R3]
      ---
      duration_ms: 0.4487
      type: 'test'
      ...
    # Subtest: acceptance 3: a last [SAGA-FAIL] line that is neither a leg report nor a between-legs failure keeps main's class [R1] [R3]
    ok 5 - acceptance 3: a last [SAGA-FAIL] line that is neither a leg report nor a between-legs failure keeps main's class [R1] [R3]
      ---
      duration_ms: 0.3119
      type: 'test'
      ...
    # Subtest: acceptance 3: the exit-0 contract, [SHIP-EFFECT-UNKNOWN] and the whole-receipt timeout come before the leg report [R2]
    ok 6 - acceptance 3: the exit-0 contract, [SHIP-EFFECT-UNKNOWN] and the whole-receipt timeout come before the leg report [R2]
      ---
      duration_ms: 0.1019
      type: 'test'
      ...
    # Subtest: acceptance 5: docs/OPERATIONS.md, docs/ARCHITECTURE.md and CHANGELOG.md Unreleased state the rule under this card id [R4]
    ok 7 - acceptance 5: docs/OPERATIONS.md, docs/ARCHITECTURE.md and CHANGELOG.md Unreleased state the rule under this card id [R4]
      ---
      duration_ms: 4.3794
      type: 'test'
      ...
    1..7
ok 9 - delivery/ship saga leg report (T0-SHIP-SAGA-LEG)
  ---
  duration_ms: 6.6191
  type: 'suite'
  ...
1..9
# tests 49
# suites 9
# pass 42
# fail 7
# cancelled 0
# skipped 0
# todo 0
# duration_ms 515.8156
```
