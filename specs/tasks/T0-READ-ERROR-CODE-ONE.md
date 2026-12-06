---
id: T0-READ-ERROR-CODE-ONE
title: "`readErrorCode` and its three read codes are declared once, in `src/state/store.ts`; the planning-claims copy and the Stop hook copy go"
status: merged
branch: T0-READ-ERROR-CODE-ONE
worktree: D:\wt\AIDLC\T0-READ-ERROR-CODE-ONE
allow_paths:
  - src/state/store.ts
  - src/state/claims.ts
  - src/state/board.ts
  - src/state/bounds.ts
  - src/hooks/index.ts
  - src/cli/main.ts
  - tests/surface/read-error-code-once.test.ts
  - tests/surface/hook-lazy.test.ts
  - tests/infra/claims.test.ts
  - tests/surface/public-surface.txt
  - tests/surface/check-tree.test.ts
  - package.json
  - changelog.d/T0-READ-ERROR-CODE-ONE.md
  - specs/tasks/T0-READ-ERROR-CODE-ONE.md
dod_command: npm run typecheck && npm run bench -- --check && node --test tests/surface/read-error-code-once.test.ts tests/infra/store.test.ts tests/infra/claims.test.ts tests/infra/board.test.ts tests/infra/bounds.test.ts tests/surface/bounds.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/scenarios/board-watch.test.ts tests/scenarios/status.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/state/store.ts` shall export `readErrorCode`, which returns the code of a `StoreError` whose code is `READ_FAILED`, `MALFORMED_JSON` or `SCHEMA_VIOLATION`, and `UNREADABLE` for any other value.
  - R2. Under `src/`, the only array literal that holds the string literals `READ_FAILED`, `MALFORMED_JSON` and `SCHEMA_VIOLATION` shall be in `src/state/store.ts`.
  - R3. Neither `src/state/board.ts` nor `src/state/bounds.ts` shall import `src/state/claims.ts`.
  - R4. Except in the case of R8, every output that prints a read-failure code shall print, for the same error, the code the base prints.
  - R5. The library shall export `readErrorCode`.
  - R6. No journey of `npm run bench` shall load more modules on the candidate than on the base, in the same entry mode.
  - R7. `changelog.d/T0-READ-ERROR-CODE-ONE.md` shall hold one line that states the deliverable.
  - R8. When the Stop hook's planning check throws before it loads the planning claims, the hook shall add its planning note with the code, even when the planning claims cannot load.
acceptance:
  - 1. `tests/surface/read-error-code-once.test.ts`, new, test `acceptance 1`. A syntax-tree reader over every `.ts` file under `src/` returns `['src/state/store.ts']`. [R2] [dod arm 1]
  - 2. Same file, test `acceptance 2`. The reader finds the set when an element or the array carries parentheses, `as const`, `satisfies`, `<const>`, `!` or a template literal with no substitution. It finds no array that lacks one of the three. [R2] [dod arm 1]
  - 3. Same file, test `acceptance 3`, through `import * as store`. `store.readErrorCode` returns each of the three codes for a `StoreError` that carries it. It returns `UNREADABLE` for a `StoreError` with `LOCKED` or `NOT_FOUND`, a plain `Error` whose `code` is `READ_FAILED`, and a string. [R1] [dod arm 3]
  - 4. Same file, test `acceptance 4`. The relative imports of `src/state/board.ts` and `src/state/bounds.ts`, read from the syntax tree, include no `./claims.ts`. [R3] [dod arm 1]
  - 5. `package.json` `check:tree` and the `FILES` list of `tests/surface/check-tree.test.ts` name the new file, so `npm run typecheck` runs it. [R2] [dod arm 1]
  - 6. `tests/surface/hook-lazy.test.ts`, new test `T0-READ-ERROR-CODE-ONE acceptance 6`. In the lazy package, with `state/claims.ts` broken and an `aidlc.config.json` that does not parse, a Stop exits 0 with empty stderr. Its stdout holds `The planning-artifacts check did not run (UNREADABLE)`. [R8] [dod arm 3]
  - 7. Existing tests pass with no assertion changed. They include `tests/surface/hooks.test.ts` (lease codes and the planning note), `T0-HOOK-FAIL-CLOSED acceptance 1` (a claims load error still reaches stderr), board, bounds, board-watch, status and claims tests. `tests/infra/claims.test.ts` changes its import declarations only. [R4] [dod arm 3]
  - 8. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` and `tests/surface/layers.test.ts`. [R5] [dod arm 1]
  - 9. `npm run bench -- --check` exits 0. The attempt evidence holds each journey's `modules` count from `npm run bench -- --json`, base and candidate, both in the `src` entry; none rises. [R6] [dod arm 2]
  - 10. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R7] [dod arm 3]
  - 11. RED receipt: the complete raw TAP of the new file and of item 6 on the base. Items 1, 3 and 4 fail; item 2 passes; item 6 records its base result. [R1] [R2] [R3] [R8]
  - 12. Reviewer-verified against the diff. Both copies of the set and function leave. Each former caller calls the store function. The catch at `src/hooks/index.ts:796` keeps `rethrowLoadError`. No other logic changes. [R3] [R4]
budget: 150
tdd: true
sweep: "Main 704406d6. `git grep -n -E 'STORE_READ_CODES|readErrorCode|LEASE_READ_CODES|leaseReadCode' -- src tests docs README.md templates .claude bench` finds: `src/state/claims.ts:257-262`, used at `:131`, `:270`, `:344`; `src/hooks/index.ts:687-692`, used at `:744`; `lazy.claims().readErrorCode` at `:798`; `src/state/board.ts:10`, `:115`; `src/state/bounds.ts:11`, `:166`; `src/cli/main.ts:14`, `:744`, `:767`; `tests/infra/claims.test.ts:3`, `:281`. No doc names them. The hook (`:41`) and the CLI (`:27`) already import `store.ts` statically, so neither loads a new module. `src/hooks/lazy.ts` keeps `claims` for its other uses. `src/index.ts:26` re-exports `store.ts`, so `readErrorCode` becomes public. On the base, `:798` loads the claims; a config that does not parse makes `loadProjectConfig` at `:836` throw before the check loads them."
forbid: [network, credentials]
non_goals:
  - "`src/cli/main.ts:1006`, which prints any `StoreError` code"
  - "a new read code, such as `NOT_FOUND` or `LOCKED`, in the set"
  - "moving `quoteId` or `quotePath` out of `src/state/claims.ts`"
hygiene: "Checked against the ten newest lessons of docs/LESSONS.md, to T1-OUTCOME-HISTORY (2026-12-06): no test string holds a backslash; namespace import in the RED test; complete RED TAP, nested lines and error blocks included; TEMP and TMP outside the user profile for the RED run; a reader fixture for each wrapper form. Also T0-CARD-DRIFT-REPORT-2: the DoD runs `tests/surface/cli-cwd-paths.test.ts`. Issue 547, audit index 532."
---

# T0-READ-ERROR-CODE-ONE

## Deliverable
`readErrorCode` and its three read codes live once, in `src/state/store.ts` beside `StoreError`. The board, the bounds report, the planning claims, the CLI and the Stop hook call it there.

## Acceptance
```powershell
npm run typecheck && npm run bench -- --check && node --test tests/surface/read-error-code-once.test.ts tests/infra/store.test.ts tests/infra/claims.test.ts tests/infra/board.test.ts tests/infra/bounds.test.ts tests/surface/bounds.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/scenarios/board-watch.test.ts tests/scenarios/status.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 3 and 4 fail on the base and pass after; every base test passes with no assertion changed.

## PR summary

### What
`readErrorCode` and its set of three read codes now live once, in `src/state/store.ts` beside `StoreError`. The library exports `readErrorCode`. The planning-claims copy and the Stop hook copy are gone.

### Why / Intent
Issue 547. Two copies of the same set and function could drift apart. The option not taken was a third shared module; `store.ts` already defines `StoreError`, and every caller already imports it.

### How / Behaviour
`store.ts` declares the set and the function. `claims.ts`, `board.ts`, `bounds.ts`, `src/cli/main.ts` and `src/hooks/index.ts` import it from there. The Stop hook planning catch now calls it without loading the planning claims, so it keeps `rethrowLoadError` and adds its note even when the claims cannot load.

### System impact
CLI/API/state compatibility: every printed read code is the same as before. The library gains one export, `readErrorCode`. No stored record changes.
Performance and resource lifetime: no journey loads more modules. The bench counts in the `src` entry are equal before and after.
Concurrency and locking: Not applicable: no lock or write changes.

### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input. The function still prints a code only, never error text.
Secrets and personal data: Not applicable: no new output beyond the existing code.
Dependency changes: Not applicable: no package changes.

### Tests and review
New file `tests/surface/read-error-code-once.test.ts` holds four tests: one declaration, the reader wrapper forms, the function results, and no import of `src/state/claims.ts` in board and bounds. The import check resolves each specifier with the compiler, so `./claims.js` and other spellings count. `tests/surface/hook-lazy.test.ts` gains a Stop test with broken claims and a config that does not parse.
Failure cases: a plain `Error` with a read code, a string, and `StoreError` codes outside the set each give `UNREADABLE`.
Evidence and verification limits: the DoD ran on Windows in the card worktree. CI runs the full suite and the build.

### Risk
Low. The change moves one function and one set, and the hook catch stops loading a module.
Failure and detection: a wrong code would show in the hooks, board, bounds and status tests in the DoD.
Rollback and state recovery: revert the merge commit. No state is left behind.

### Ownership
Card T0-READ-ERROR-CODE-ONE, issue 547.

### Docs
No doc names the functions. The changelog fragment `changelog.d/T0-READ-ERROR-CODE-ONE.md` records the change.

## Attempt evidence

| Item | Proof | Result |
| --- | --- | --- |
| 1 | `read-error-code-once.test.ts` `acceptance 1`; RED on base 030f09e1 got `src/hooks/index.ts`, `src/state/claims.ts` | pass |
| 2 | `acceptance 2`: seven wrapper fixtures found, three fixtures that lack a code not found; passes on the base as required | pass |
| 3 | `acceptance 3` through `import * as store`; RED on base: `store.readErrorCode is not a function` | pass |
| 4 | `acceptance 4`. Repair 1 (R3 decision 2, F1): each import and export specifier becomes a file through `ts.resolveModuleName` with the tsconfig.json options, CommonJS mode, as in `layers.test.ts`. Fixtures `./claims.ts`, `./claims.js`, `./claims.jsx`, `./../state/claims.ts` and an `export from` each resolve to `src/state/claims.ts`. RED on base: `src/state/board.ts` resolves to `src/state/claims.ts` | pass |
| 5 | `package.json` `check:tree` and `check-tree.test.ts` `FILES` name the new file; `check-tree.test.ts` passes in `npm run typecheck` | pass |
| 6 | `hook-lazy.test.ts` `T0-READ-ERROR-CODE-ONE acceptance 6`; RED on base: stderr `[aidlc hook] cannot load ../state/claims: broken by the test` | pass |
| 7 | hooks, hook-lazy (`T0-HOOK-FAIL-CLOSED acceptance 1` unchanged), board, bounds, board-watch, status, store and claims tests in the DoD; `tests/infra/claims.test.ts` changes its two import lines only | pass |
| 8 | `npm run typecheck` in the DoD, with `public-surface.test.ts` (list gains `readErrorCode`) and `layers.test.ts` | pass |
| 9 | `npm run bench -- --json`, entry `src`, base / candidate modules: hook.pre-bash 114/114, hook.pre-edit 114/114, hook.prompt 115/115, hook.stop 118/118, hook.stop.200-goals 118/118, cli.start 263/263; `npm run bench -- --check` in the DoD | pass |
| 10 | `changelog-fragments.test.ts` in the DoD; one line in `changelog.d/T0-READ-ERROR-CODE-ONE.md` | pass |
| 11 | RED receipt below: complete TAP of the new file and of item 6 on base 030f09e1, TEMP and TMP set to `D:\tmp\aidlc-red` | recorded |
| 12 | reviewer item; both copies removed, each caller imports `readErrorCode` from `store.ts`, the hook catch keeps `lazy.rethrowLoadError(err)` | for review |

Guard sweep (each mutation applied to `src/state/store.ts`, `read-error-code-once.test.ts` run, file restored):
- `err instanceof StoreError &&` replaced by a duck-typed `code` read: killed by `acceptance 3` (plain `Error` with `READ_FAILED`).
- `STORE_READ_CODES.has(err.code)` removed: killed by `acceptance 3` (`LOCKED`, `NOT_FOUND`).
- `'SCHEMA_VIOLATION'` removed from the set: killed by `acceptance 1` and `acceptance 3`.
- Repair 1: the resolved-file comparison in `acceptance 4` replaced by the raw specifier: killed by the `./claims.js`, `./claims.jsx` and `./../state/claims.ts` fixtures. Base `src/state/board.ts` with the candidate test: `acceptance 4` fails, actual `src/state/claims.ts`.

RED, `node --test tests/surface/read-error-code-once.test.ts` on base 030f09e1 (exit 1):

```text
TAP version 13
# Subtest: acceptance 1: under src/, only src/state/store.ts holds an array literal of the three read codes [R2]
not ok 1 - acceptance 1: under src/, only src/state/store.ts holds an array literal of the three read codes [R2]
  ---
  duration_ms: 389.567
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-READ-ERROR-CODE-ONE\\tests\\surface\\read-error-code-once.test.ts:43:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   'src/hooks/index.ts',
    +   'src/state/claims.ts'
    -   'src/state/store.ts'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/state/store.ts'
  actual:
    0: 'src/hooks/index.ts'
    1: 'src/state/claims.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-READ-ERROR-CODE-ONE/tests/surface/read-error-code-once.test.ts:44:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 2: the reader finds the set through each wrapper form and no array that lacks one code [R2]
ok 2 - acceptance 2: the reader finds the set through each wrapper form and no array that lacks one code [R2]
  ---
  duration_ms: 0.7525
  type: 'test'
  ...
# Subtest: acceptance 3: store.readErrorCode returns a read code of a StoreError, and UNREADABLE for any other value [R1]
not ok 3 - acceptance 3: store.readErrorCode returns a read code of a StoreError, and UNREADABLE for any other value [R1]
  ---
  duration_ms: 0.161
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-READ-ERROR-CODE-ONE\\tests\\surface\\read-error-code-once.test.ts:66:1'
  failureType: 'testCodeFailure'
  error: 'store.readErrorCode is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    file:///D:/wt/AIDLC/T0-READ-ERROR-CODE-ONE/tests/surface/read-error-code-once.test.ts:67:48
    Array.map (<anonymous>)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-READ-ERROR-CODE-ONE/tests/surface/read-error-code-once.test.ts:67:28)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 4: neither src/state/board.ts nor src/state/bounds.ts imports ./claims.ts [R3]
not ok 4 - acceptance 4: neither src/state/board.ts nor src/state/bounds.ts imports ./claims.ts [R3]
  ---
  duration_ms: 1.6733
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-READ-ERROR-CODE-ONE\\tests\\surface\\read-error-code-once.test.ts:73:1'
  failureType: 'testCodeFailure'
  error: |-
    src/state/board.ts
    + actual - expected
    
    + [
    +   './claims.ts'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: './claims.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-READ-ERROR-CODE-ONE/tests/surface/read-error-code-once.test.ts:79:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..4
# tests 4
# suites 0
# pass 1
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 811.6765
```

RED, `node --test --test-name-pattern "T0-READ-ERROR-CODE-ONE acceptance 6" tests/surface/hook-lazy.test.ts` on base 030f09e1 (exit 1):

```text
TAP version 13
# Subtest: T0-READ-ERROR-CODE-ONE acceptance 6: with the planning claims broken and a config that does not parse, a Stop still adds the planning note with its code [R8]
not ok 1 - T0-READ-ERROR-CODE-ONE acceptance 6: with the planning claims broken and a config that does not parse, a Stop still adds the planning note with its code [R8]
  ---
  duration_ms: 1039.0371
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-READ-ERROR-CODE-ONE\\tests\\surface\\hook-lazy.test.ts:227:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        0,
    +   '[aidlc hook] cannot load ../state/claims: broken by the test\n'
    -   ''
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 0
    1: ''
  actual:
    0: 0
    1: |-
      [aidlc hook] cannot load ../state/claims: broken by the test
      
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-READ-ERROR-CODE-ONE/tests/surface/hook-lazy.test.ts:232:12
    withTemp (file:///D:/wt/AIDLC/T0-READ-ERROR-CODE-ONE/tests/surface/hook-lazy.test.ts:32:12)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-READ-ERROR-CODE-ONE/tests/surface/hook-lazy.test.ts:228:3)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..1
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1301.1577
```

RED after repair 1, `node --test tests/surface/read-error-code-once.test.ts` with `src/` of base 030f09e1 checked out in the worktree and then restored (exit 1):

```text
TAP version 13
# Subtest: acceptance 1: under src/, only src/state/store.ts holds an array literal of the three read codes [R2]
not ok 1 - acceptance 1: under src/, only src/state/store.ts holds an array literal of the three read codes [R2]
  ---
  duration_ms: 406.8095
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-READ-ERROR-CODE-ONE\\tests\\surface\\read-error-code-once.test.ts:43:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   'src/hooks/index.ts',
    +   'src/state/claims.ts'
    -   'src/state/store.ts'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/state/store.ts'
  actual:
    0: 'src/hooks/index.ts'
    1: 'src/state/claims.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-READ-ERROR-CODE-ONE/tests/surface/read-error-code-once.test.ts:44:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 2: the reader finds the set through each wrapper form and no array that lacks one code [R2]
ok 2 - acceptance 2: the reader finds the set through each wrapper form and no array that lacks one code [R2]
  ---
  duration_ms: 0.94
  type: 'test'
  ...
# Subtest: acceptance 3: store.readErrorCode returns a read code of a StoreError, and UNREADABLE for any other value [R1]
not ok 3 - acceptance 3: store.readErrorCode returns a read code of a StoreError, and UNREADABLE for any other value [R1]
  ---
  duration_ms: 0.1731
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-READ-ERROR-CODE-ONE\\tests\\surface\\read-error-code-once.test.ts:66:1'
  failureType: 'testCodeFailure'
  error: 'store.readErrorCode is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    file:///D:/wt/AIDLC/T0-READ-ERROR-CODE-ONE/tests/surface/read-error-code-once.test.ts:67:48
    Array.map (<anonymous>)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-READ-ERROR-CODE-ONE/tests/surface/read-error-code-once.test.ts:67:28)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 4: neither src/state/board.ts nor src/state/bounds.ts imports src/state/claims.ts, by any spelling the compiler resolves [R3]
not ok 4 - acceptance 4: neither src/state/board.ts nor src/state/bounds.ts imports src/state/claims.ts, by any spelling the compiler resolves [R3]
  ---
  duration_ms: 14.1072
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-READ-ERROR-CODE-ONE\\tests\\surface\\read-error-code-once.test.ts:87:1'
  failureType: 'testCodeFailure'
  error: |-
    src/state/board.ts
    + actual - expected
    
    + [
    +   'src/state/claims.ts'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'src/state/claims.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-READ-ERROR-CODE-ONE/tests/surface/read-error-code-once.test.ts:91:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..4
# tests 4
# suites 0
# pass 1
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 924.8954
```
