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

## PR summary

### What
The open-set scan in `tests/surface/ledger-open-sets.test.ts` reports each hit at the line the TypeScript parser gives it. A set literal after a lone CR, U+2028 or U+2029 now scans at line 2, not line 1.

### Why / Intent
Issue 766: the scan counted line feeds, but the parser also ends a line at CR, U+2028 and U+2029. On such a file, test 3 reports the permitted declarations at wrong lines and fails. Seven other syntax-tree readers under `tests/` already use the parser's line map.

### How / Behaviour
`scan` takes the line from `getLineAndCharacterOfPosition` of the source file it already parses, plus 1. What the scan matches does not change.

### System impact
Only a test helper changes. No shipped code changes.
CLI/API/state compatibility: Not applicable: no command, option, exit code or stored record changes.
Performance and resource lifetime: Not applicable: the scan reuses the parsed source file; no new process or file.
Concurrency and locking: Not applicable: no lock or shared state.

### Security
Permissions and trust boundaries: Not applicable: test code only.
Untrusted input: Not applicable: the scan reads repository source files only.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
Acceptance 1 scans a set literal after each of CR, U+2028 and U+2029 and expects `f.ts:2`; it asserts the code point of each line end. Acceptance 2 scans `reconcile.ts` with each line feed replaced by CR, CRLF, U+2028 or U+2029 and expects the hits of the LF text. Tests 1 to 3 pass with no line changed.
Failure cases: both new tests failed on the base (RED commit f57b2f6c); dropping the `+ 1` fails tests 2 to 4.
Evidence and verification limits: the DoD passed on Windows 11 with Node 22 (see Attempt evidence). The full suite and the build run in CI only.

### Risk
Low: a test helper reads lines from the parser instead of counting line feeds.
Failure and detection: a wrong line shows as a failed assertion in test 2, 3 or the new tests.
Rollback and state recovery: revert the commit. No state is written.

### Ownership
Card T0-LEDGER-OPEN-SETS-LINES, goal g-20261206140913-ec40fc, issue 766.

### Docs
Not applicable: no command, flag or loop behaviour changes; the changelog fragment records the change.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-LEDGER-OPEN-SETS-LINES acceptance 1`. RED on f57b2f6c: CR scanned as `f.ts:1`, expected `f.ts:2` | pass |
| 2 | `T0-LEDGER-OPEN-SETS-LINES acceptance 2`. RED on f57b2f6c: CR gave `r.ts:1` twice, expected `r.ts:29`, `r.ts:31` | pass |
| 3 | Tests 1 to 3 of `tests/surface/ledger-open-sets.test.ts`, no line changed | pass |
| 4 | `tests/surface/changelog-fragments.test.ts` | pass |
| 5 | Complete RED TAP of the file on f57b2f6c (base 2a06126e plus the two tests): pass 3, fail 2, items 1 and 2 failed | recorded |

Guard sweep: the change adds one guard, the `+ 1` that makes the parser's 0-based line 1-based. Loosened to `.line`: tests 2, 3 and acceptance 1 failed, then restored.

RED TAP (f57b2f6c, `node --test tests/surface/ledger-open-sets.test.ts`, exit 1):

```
TAP version 13
# Subtest: reconcile.ts exports OPEN_OPERATION_STATUSES (intended, issued, running, UNKNOWN) and OPEN_PAST_INTENT_STATUSES (issued, running, UNKNOWN), both frozen
ok 1 - reconcile.ts exports OPEN_OPERATION_STATUSES (intended, issued, running, UNKNOWN) and OPEN_PAST_INTENT_STATUSES (issued, running, UNKNOWN), both frozen
  ---
  duration_ms: 1.1599
  type: 'test'
  ...
# Subtest: test 2, R2: the scan finds either set in any order, quotes, spacing or line breaks, at the line of its [
ok 2 - test 2, R2: the scan finds either set in any order, quotes, spacing or line breaks, at the line of its [
  ---
  duration_ms: 9.2949
  type: 'test'
  ...
# Subtest: test 3, R1 R2: under src/, only the two declarations in reconcile.ts write either set as an array literal
ok 3 - test 3, R1 R2: under src/, only the two declarations in reconcile.ts write either set as an array literal
  ---
  duration_ms: 394.0402
  type: 'test'
  ...
# Subtest: T0-LEDGER-OPEN-SETS-LINES acceptance 1, R1: a set literal after a lone CR, U+2028 or U+2029 line end scans at line 2
not ok 4 - T0-LEDGER-OPEN-SETS-LINES acceptance 1, R1: a set literal after a lone CR, U+2028 or U+2029 line end scans at line 2
  ---
  duration_ms: 1.3252
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LEDGER-OPEN-SETS-LINES\\tests\\surface\\ledger-open-sets.test.ts:88:1'
  failureType: 'testCodeFailure'
  error: |-
    "\r"
    + actual - expected
    
      [
    +   'f.ts:1'
    -   'f.ts:2'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'f.ts:2'
  actual:
    0: 'f.ts:1'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEDGER-OPEN-SETS-LINES/tests/surface/ledger-open-sets.test.ts:90:34)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-LEDGER-OPEN-SETS-LINES acceptance 2, R2: reconcile.ts scans the same with CR, CRLF, U+2028 or U+2029 for each line feed
not ok 5 - T0-LEDGER-OPEN-SETS-LINES acceptance 2, R2: reconcile.ts scans the same with CR, CRLF, U+2028 or U+2029 for each line feed
  ---
  duration_ms: 2.6155
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LEDGER-OPEN-SETS-LINES\\tests\\surface\\ledger-open-sets.test.ts:93:1'
  failureType: 'testCodeFailure'
  error: |-
    "\r"
    + actual - expected
    
      [
    +   'r.ts:1',
    +   'r.ts:1'
    -   'r.ts:29',
    -   'r.ts:31'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'r.ts:29'
    1: 'r.ts:31'
  actual:
    0: 'r.ts:1'
    1: 'r.ts:1'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEDGER-OPEN-SETS-LINES/tests/surface/ledger-open-sets.test.ts:97:47)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..5
# tests 5
# suites 0
# pass 3
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 937.959
```
