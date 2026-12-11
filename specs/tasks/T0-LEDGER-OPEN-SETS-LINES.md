---
id: T0-LEDGER-OPEN-SETS-LINES
title: "The open-set scan of `tests/surface/ledger-open-sets.test.ts` takes each hit's line from the parser's line map, so CR, U+2028 and U+2029 end a line"
status: merged
branch: T0-LEDGER-OPEN-SETS-LINES
worktree: D:\wt\AIDLC\T0-LEDGER-OPEN-SETS-LINES
allow_paths:
  - tests/surface/ledger-open-sets.test.ts
  - changelog.d/T0-LEDGER-OPEN-SETS-LINES.md
  - specs/tasks/T0-LEDGER-OPEN-SETS-LINES.md
dod_command: npm run typecheck && node --test tests/surface/ledger-open-sets.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `scan` in `tests/surface/ledger-open-sets.test.ts` shall give each hit the 1-based line of its `[` that `getLineAndCharacterOfPosition` of the file's TypeScript source file returns.
  - R2. WHEN the text of `src/coordination/reconcile.ts` has each line feed replaced by CR, CRLF, U+2028 or U+2029, `scan` shall return the hits it returns for the text with line feeds.
  - R3. `changelog.d/T0-LEDGER-OPEN-SETS-LINES.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/ledger-open-sets.test.ts`, new test `T0-LEDGER-OPEN-SETS-LINES acceptance 1`. For each of CR, U+2028 and U+2029, a set literal after one such line end scans as `f.ts:2`. The test asserts the code point of each line end. [R1] [dod arm 2]
  - 2. Same file, new test `T0-LEDGER-OPEN-SETS-LINES acceptance 2`. The scan of the `reconcile.ts` text, CRLF first read as LF, equals the scan of that text with each line feed replaced by each line end of R2. [R2] [dod arm 2]
  - 3. Tests 1 to 3 of the file pass with no line changed. [R1] [dod arm 1] [dod arm 2]
  - 4. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R3] [dod arm 2]
  - 5. RED receipt: the complete raw TAP of the file on the base, where items 1 and 2 fail. [R1] [R2]
budget: 30
tdd: true
diagnosis:
  root_cause: "`scan` (`:44`) counts `\n` before the match, but the parser also ends a line at a lone CR, U+2028 and U+2029. On such a file test 3 reports the permitted declarations at wrong lines and fails."
  same_class: "Main 19042203. Seven syntax-tree readers under `tests/` already call `getLineAndCharacterOfPosition` (for example `tests/surface/convention-checks.test.ts:39`). `tests/surface/test-temp.test.ts:62` counts by LF on purpose, as its comment at `:61` states."
forbid: [network, credentials]
non_goals:
  - "U+0085 and any other line end that ECMAScript does not define: the line map does not count it"
  - "the LF count of `tests/surface/test-temp.test.ts:62`, a stated choice of that test"
  - "any change to what the scan matches (`ARRAY`, `arrayAt`, `SETS`) or to the hits test 3 expects"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, to T0-PROTECT-GIT-SPELLINGS. Line ends are `\u` escapes with asserted code points (T1-OUTCOME-HISTORY). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). `tests/surface/check-tree.test.ts:74-79` and `tests/surface/test-temp.test.ts` read every test file as text; both run in `check:tree` (T0-GATE-LINE-CORE). No verify-card-run-writes file and no busy file changes. Base DoD tests: 1 s. Issue 766, follow-up F4 of T0-LEDGER-OPEN-SETS-GUARD (PR 764)."
---
# T0-LEDGER-OPEN-SETS-LINES

## Deliverable
The open-set scan reports each hit at the line the TypeScript parser gives it.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ledger-open-sets.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after.

## Budget
| Part | Lines |
|---|---|
| `tests/surface/ledger-open-sets.test.ts` | 20 |
| Changelog fragment | 1 |
| Margin | 9 |
