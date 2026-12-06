---
id: T0-PUBLIC-SURFACE-LIST
title: "A test compares the runtime export names of `src/index.ts` with a committed list, so adding or removing a public name is a reviewed change of that list"
status: merged
branch: T0-PUBLIC-SURFACE-LIST
worktree: D:\wt\AIDLC\T0-PUBLIC-SURFACE-LIST
allow_paths:
  - tests/surface/public-surface.test.ts
  - tests/surface/public-surface.txt
  - tests/surface/check-tree.test.ts
  - package.json
  - specs/tasks/T0-PUBLIC-SURFACE-LIST.md
dod_command: npm run typecheck && node --test tests/surface/public-surface.test.ts tests/surface/removed-surface.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the sorted runtime export names of `src/index.ts` differ from the names in `tests/surface/public-surface.txt`, `tests/surface/public-surface.test.ts` shall fail and name the list file, each name the list lacks and each listed name not exported.
  - R2. WHEN the names of `tests/surface/public-surface.txt` are not in ascending code-unit order, or one name occurs twice, `tests/surface/public-surface.test.ts` shall fail.
  - R3. WHEN the text of `tests/surface/public-surface.txt` holds a carriage return, does not end with a line feed, or has a line that is empty or holds a white-space character, `tests/surface/public-surface.test.ts` shall fail and name the case.
  - R4. `tests/surface/public-surface.txt` shall hold the runtime export names of `src/index.ts`, one per line, in ascending code-unit order, each line ended by a line feed.
  - R5. The `check:tree` script of `package.json` and the list of `tests/surface/check-tree.test.ts` shall name `tests/surface/public-surface.test.ts` beside every file they name on the base.
  - R6. The candidate shall change no file under `src/` and no line of `tests/surface/removed-surface.test.ts`.
acceptance:
  - 1. `tests/surface/public-surface.test.ts`, new, test 1. `Object.keys` of the module namespace of `src/index.ts`, sorted, equals the names that the parse function of item 4 reads from the list. [R1] [R4] [dod arm 2]
  - 2. Same file, test 2. One function of the file takes the exported names and the listed names and returns the names the list lacks and the listed names not exported. Rows for equal sets, one extra export and one extra listed name. Test 1 builds its failure message from it. [R1] [dod arm 2]
  - 3. Same file, test 3. The names of the list are in ascending code-unit order, and none occurs twice. [R2] [dod arm 2]
  - 4. Same file, tests 4 to 8, one per row of section List text, each through one parse function of the file. Each refusal names its case. [R3] [dod arm 2]
  - 5. RED receipt: the new test file run on the base with no list file. Tests 1 and 3 fail on the missing file; tests 2 and 4 to 8 pass. [R1] [R2]
  - 6. Probe table in the attempt evidence, each row on its own, run alone, then restored by copy: the rows of section Probes. [R1] [R2]
  - 7. `npm run typecheck` runs the new test through `check:tree`, and `tests/surface/check-tree.test.ts` passes with the file in its list. [R5] [dod arm 1]
  - 8. `tests/surface/removed-surface.test.ts` passes, and the diff changes no file under `src/` and no line of that test (reviewer-verified against the diff). [R6] [dod arm 2]
depends_on: [T0-LEDGER-OPEN-SETS, T0-LEDGER-OPEN-SETS-GUARD]
budget: 620
tdd: true
sweep: "Main c305fd67. `src/index.ts:7-59` holds 53 `export *` lines and no other export. `Object.keys` of its module namespace gives 454 names, the longest of 32 characters, none `default`. Tests that import it: `tests/surface/removed-surface.test.ts:8`, `tests/surface/incident.test.ts:11`, `tests/surface/lease-ttl-once.test.ts:8`; `layers` and `path-match-core` read its text. `removed-surface` asserts absent names at `:16-20`, `:59-66` and `:89-97`. `check:tree` is `package.json:35`; its list is `tests/surface/check-tree.test.ts:11-33`, titled `twenty-one` at `:47`. T0-LEDGER-OPEN-SETS adds `OPEN_OPERATION_STATUSES` and `OPEN_PAST_INTENT_STATUSES` to `src/coordination/reconcile.ts` (`src/index.ts:32`). T0-LEDGER-OPEN-SETS-GUARD adds a file to `check:tree`. After this merge, the coordinator adds `tests/surface/public-surface.txt` to the allow_paths of each todo card that adds or removes a re-exported value, at its pre-intake refresh. Prototype of 2026-12-02 on c305fd67: three tests in 31 lines passed in 0.7 s to 0.9 s, `tsc` was clean, and `npm run check:tree` passed 181 of 181 with the files present. An appended `export const` failed test 1 and named the name."
forbid: [network, credentials]
non_goals:
  - "exported types and interfaces: they do not exist at run time, and the list leaves them out"
  - "removing, renaming or narrowing an export, or replacing the `export *` lines of `src/index.ts`"
  - "the static members of an exported class, and the exports of modules that `src/index.ts` does not re-export"
  - "a `cards validate` finding for a card that adds an export without the list in its allow_paths"
  - "a changelog fragment: no behaviour or export of the package changes"
hygiene: "Generate the list from the namespace of `src/index.ts` at the build HEAD; do not type it. A base sync that brings new exports adds their names in place. Keep the `check:tree` entry of T0-LEDGER-OPEN-SETS-GUARD and set the test title to the new count. Restore a probe by copy from a backup: the PreToolUse hook refuses `git checkout --`."
doc_sync: none
---

# T0-PUBLIC-SURFACE-LIST

## Deliverable
A test fails when the runtime export names of `src/index.ts` differ from a committed list, and names each difference.

## Why
Issue 546 (audit index 532). `src/index.ts:7-59` re-exports 53 modules with `export *`. A new `export` in any of them becomes public API with no decision. The only guard lists names that must stay absent (`tests/surface/removed-surface.test.ts`). Two sweeps, T1-SWEEP-DEAD-CODE and T1-SWEEP2-TEST-ONLY, removed names after the fact.

## Order
T0-LEDGER-OPEN-SETS, then T0-LEDGER-OPEN-SETS-GUARD, then this card, then T0-REVIEW-EVIDENCE-IDS. The first adds two exports; the second edits the same `check:tree` lines. The list is generated after both merge, so it holds 456 names.

## The list
`tests/surface/public-surface.txt` holds one name per line. The failure message of test 1 tells the reader to update the list and to list it in the card's allow_paths.

## List text
Acceptance 4. One parse function reads the list text.
- Accepted: one or more lines, each a name with no white-space character, each ended by a line feed. `a\nb\n` gives `a` and `b`.
- Refused: a carriage return anywhere, such as `a\r\nb\r\n`.
- Refused: text that does not end with a line feed, such as `a\nb` or the empty text.
- Refused: an empty line, such as `a\n\nb\n`.
- Refused: a line with a space or a tab, such as ` a\n`, `a \n` or `a\tb\n`.

## check:tree
The test runs in `check:tree` (R5). It loads every module that `src/index.ts` re-exports, and each card that adds or removes a value export changes the list. That is the rule of the template for `check:tree`: a test that pins a document any card can change. Outside `check:tree`, such a card passes its DoD and R3 and then fails CI. Inside, its `npm run typecheck` fails at BUILD. The test adds 0.7 s to 0.9 s.

## Probes
Acceptance 6. Each row is a scratch edit of the candidate.
- (a) `export const SURFACE_PROBE = 1;` appended to `src/core/router.ts`: test 1 fails and names `SURFACE_PROBE` as a name the list lacks.
- (b) `export type SurfaceProbe = number;` appended there: every test passes.
- (c) `SURFACE_PROBE` added to the list in order: test 1 fails and names it as a listed name not exported.
- (d) Two adjacent names of the list swapped: test 3 fails.
- (e) One name of the list repeated on the next line: test 3 fails.

## Budget
Added plus deleted lines of the lane. The card text committed before the lane does not count; the sections the lane adds to this file do.

| Part | Lines |
|---|---|
| `tests/surface/public-surface.txt`: 456 names after T0-LEDGER-OPEN-SETS | 456 |
| `tests/surface/public-surface.test.ts`: header, imports, two functions, eight tests (prototype of three tests: 31) | 60 |
| `package.json` `check:tree`; the list and the test title of `tests/surface/check-tree.test.ts` | 5 |
| `## PR summary`: nine headings and the labelled lines of `PR-TEMPLATE.md` | 42 |
| `## Attempt evidence`: the RED run and both DoD arms as raw five-line TAP summaries, the probe and acceptance tables | 55 |
| Total | 618 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/public-surface.test.ts tests/surface/removed-surface.test.ts
```
- Expected exit code: 0
- Assertion: the eight new tests pass, `check:tree` runs them, and `tests/surface/removed-surface.test.ts` passes unchanged.

## PR summary

### What
A new test fails when the runtime export names of `src/index.ts` differ from `tests/surface/public-surface.txt`. Its message names each name the list lacks and each listed name not exported.

### Why / Intent
Issue 546: `src/index.ts` re-exports 53 modules with `export *`, so any new `export` becomes public API with no decision. The only guard listed names that must stay absent. The option not taken: a list of `export` lines, which `export *` hides.

### How / Behaviour
Read `tests/surface/public-surface.test.ts`, then the list. `parseList` reads the list text and refuses a carriage return, a missing final line feed, an empty line and white space. `difference` gives the names the list lacks and the listed names not exported. `orderFault` refuses names out of strict code-unit order, so it also refuses a repeated name.

### System impact
Only the test suite changes. `npm run check:tree`, and so `npm run typecheck`, runs the new test file.
CLI/API/state compatibility: Not applicable: no command, option, exit code, key, record or export changes.
Performance and resource lifetime: The test loads `src/index.ts` and reads one list file. It takes under one second and writes nothing.
Concurrency and locking: Not applicable: the test only reads files.

### Security
The change adds a check that public API changes are reviewed.
Permissions and trust boundaries: Not applicable: no runtime path changes.
Untrusted input: Not applicable: the test reads repository files only.
Secrets and personal data: Not applicable: a failure prints export names and the list path only.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/public-surface.test.ts` holds eight tests: the list against the exports, `difference`, the order, and five rows of list text. `tests/surface/check-tree.test.ts` lists the new file.
Failure cases: Probes (a) to (e) and the guard sweep in Attempt evidence show each failure.
Evidence and verification limits: The DoD passed on Windows 11 and Node 22.23.1 (Attempt evidence). CI runs the full suite and the build.

### Risk
Low: the change adds a test and changes no runtime code.
Failure and detection: A card that adds or removes a value export fails `npm run typecheck` and names the name.
Rollback and state recovery: Revert the commit. The change writes no state.

### Ownership
Card T0-PUBLIC-SURFACE-LIST, goal g-20261206023734-bf7ede, issue 546.

### Docs
Not applicable: no behaviour or export of the package changes, as the non_goals say.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22.23.1, base origin/main b761f894. Effort: medium, as the directive gave. RED commits 68a8ec7c and 96985ff3 hold the test file alone; 96985ff3 moves the order check into `orderFault` after the guard sweep found row G6.

List: generated from the namespace of `src/index.ts` at b761f894 by a script outside the worktree. It holds 462 names, not 456: the base gained 6 exports after the card was written. `OPEN_OPERATION_STATUSES` and `OPEN_PAST_INTENT_STATUSES` are in it.

Budget: added plus deleted lines against b761f894, this file included, are 739 against 620. The list adds 6 names. The complete RED TAP below adds about 70 lines over the five-line summary of the budget table, because the orchestrator asked for the complete TAP. The guard sweep rows and `orderFault` add about 30.

| Item | Proof | Result |
|---|---|---|
| 1 | test 1 "acceptance 1: the sorted runtime export names ..." | pass |
| 2 | test 2 "acceptance 2: difference returns ..." | pass |
| 3 | test 3 "acceptance 3: the names of the list are in ascending code-unit order ..." | pass |
| 4 | tests 4 to 8 "acceptance 4: parseList ..." | pass |
| 5 | RED run below at 96985ff3 with no list file: tests 1 and 3 fail on `ENOENT`, the others pass | as named |
| 6 | Probe rows (a) to (e) below | as named |
| 7 | `npm run typecheck` in the DoD run: `check:tree` runs 24 files; check-tree test title "twenty-four test files" | pass |
| 8 | `tests/surface/removed-surface.test.ts` in the DoD run; `git diff b761f894 --stat` names no file under `src/` and not that test | pass |

### RED run

`node --test tests/surface/public-surface.test.ts` at 96985ff3, list file absent, TEMP and TMP `D:\tmp\aidlc-red`, exit 1:

```text
TAP version 13
# Subtest: acceptance 1: the sorted runtime export names of src/index.ts equal the names of the list [R1] [R4]
not ok 1 - acceptance 1: the sorted runtime export names of src/index.ts equal the names of the list [R1] [R4]
  ---
  duration_ms: 1.4441
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-PUBLIC-SURFACE-LIST\\tests\\surface\\public-surface.test.ts:31:1'
  failureType: 'testCodeFailure'
  error: "ENOENT: no such file or directory, open 'D:\\wt\\AIDLC\\T0-PUBLIC-SURFACE-LIST\\tests\\surface\\public-surface.txt'"
  code: 'ENOENT'
  stack: |-
    readFileSync (node:fs:440:20)
    listed (file:///D:/wt/AIDLC/T0-PUBLIC-SURFACE-LIST/tests/surface/public-surface.test.ts:10:42)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PUBLIC-SURFACE-LIST/tests/surface/public-surface.test.ts:33:17)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 2: difference returns the names the list lacks and the listed names not exported [R1]
ok 2 - acceptance 2: difference returns the names the list lacks and the listed names not exported [R1]
  ---
  duration_ms: 0.9375
  type: 'test'
  ...
# Subtest: acceptance 3: the names of the list are in ascending code-unit order and none occurs twice [R2]
not ok 3 - acceptance 3: the names of the list are in ascending code-unit order and none occurs twice [R2]
  ---
  duration_ms: 0.3468
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-PUBLIC-SURFACE-LIST\\tests\\surface\\public-surface.test.ts:51:1'
  failureType: 'testCodeFailure'
  error: "ENOENT: no such file or directory, open 'D:\\wt\\AIDLC\\T0-PUBLIC-SURFACE-LIST\\tests\\surface\\public-surface.txt'"
  code: 'ENOENT'
  stack: |-
    readFileSync (node:fs:440:20)
    listed (file:///D:/wt/AIDLC/T0-PUBLIC-SURFACE-LIST/tests/surface/public-surface.test.ts:10:42)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-PUBLIC-SURFACE-LIST/tests/surface/public-surface.test.ts:53:27)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 4: parseList accepts lines that each hold a name and end with a line feed [R3]
ok 4 - acceptance 4: parseList accepts lines that each hold a name and end with a line feed [R3]
  ---
  duration_ms: 0.3157
  type: 'test'
  ...
# Subtest: acceptance 4: parseList refuses a carriage return [R3]
ok 5 - acceptance 4: parseList refuses a carriage return [R3]
  ---
  duration_ms: 1.3463
  type: 'test'
  ...
# Subtest: acceptance 4: parseList refuses text that does not end with a line feed [R3]
ok 6 - acceptance 4: parseList refuses text that does not end with a line feed [R3]
  ---
  duration_ms: 0.2628
  type: 'test'
  ...
# Subtest: acceptance 4: parseList refuses an empty line [R3]
ok 7 - acceptance 4: parseList refuses an empty line [R3]
  ---
  duration_ms: 0.1649
  type: 'test'
  ...
# Subtest: acceptance 4: parseList refuses a line with a space or a tab [R3]
ok 8 - acceptance 4: parseList refuses a line with a space or a tab [R3]
  ---
  duration_ms: 0.1826
  type: 'test'
  ...
1..8
# tests 8
# suites 0
# pass 6
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 488.3288
```

### Probes and guard sweep

Each row is one edit, then `node --test tests/surface/public-surface.test.ts` alone, then a restore by copy from a backup. Script: a file outside the worktree. In the first sweep, row G6 failed no test. `orderFault` and its three rows in test 3 now catch it.

| Row | Edit | Failed test |
|---|---|---|
| a | `export const SURFACE_PROBE = 1;` appended to `src/core/router.ts` | test 1: "names the list lacks: SURFACE_PROBE; listed names not exported: none" |
| b | `export type SurfaceProbe = number;` appended there | none, exit 0 |
| c | `SURFACE_PROBE` added to the list in order | test 1: "names the list lacks: none; listed names not exported: SURFACE_PROBE" |
| d | the first two names of the list swapped | tests 1 and 3 |
| e | the first name of the list repeated on the next line | tests 1 and 3 |
| G1 | carriage return check removed | test 5 |
| G2 | final line feed check removed | test 6 |
| G3 | empty line check removed | test 7 |
| G4 | white-space class narrowed to a space | test 8 |
| G5 | `.sort()` of the export names removed | equivalent: a module namespace lists its export names in code-unit order (ECMAScript ModuleNamespaceCreate), so no input can tell them apart |
| G6 | strict `<` of `orderFault` loosened to `<=` | test 3 |
| G7 | the filter of the names the list lacks removed | test 2 |
| G8 | the filter of the listed names not exported removed | test 2 |
| G9 | the final line feed not dropped before the split | tests 1, 3 and 4 |
| G10 | the line number of a refusal made zero-based | test 7 |
| G11 | the first-line skip of `orderFault` removed | test 3 |

### DoD run

`npm run typecheck && node --test tests/surface/public-surface.test.ts tests/surface/removed-surface.test.ts`, exit 0. Arm 1, `tsc` clean, then `check:tree` over 24 files:

```text
# tests 204
# suites 34
# pass 204
# fail 0
# cancelled 0
```

Arm 2, the new test file and `tests/surface/removed-surface.test.ts`:

```text
# tests 27
# suites 0
# pass 27
# fail 0
# cancelled 0
```
