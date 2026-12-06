---
id: T0-MERGE-TOKEN-ONE
title: "`src/delivery/ship.ts` holds the one merge-token path, format and reader; the scaffold and GitHub ship paths call them and the token bytes do not change"
status: merged
branch: T0-MERGE-TOKEN-ONE
worktree: D:\wt\AIDLC\T0-MERGE-TOKEN-ONE
allow_paths:
  - src/delivery/ship.ts
  - src/delivery/github-ship.ts
  - tests/infra/ship.test.ts
  - tests/infra/github-ship.test.ts
  - tests/surface/task-ps1-argv.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-MERGE-TOKEN-ONE.md
  - specs/tasks/T0-MERGE-TOKEN-ONE.md
dod_command: npm run typecheck && node --test tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/removed-surface.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/delivery/ship.ts` shall export `mergeTokenPath(mainRoot, cardId)`, which returns `path.join(mainRoot, '.git', 'scaffold-merged', cardId)`.
  - R2. `src/delivery/ship.ts` shall export `formatMergeToken(token)`, which returns `tip=<tip>`, then `merged_pr=#<mergedPr>` for a pull request merge or `merged=<merged>` otherwise, then `utc=<utc>`, joined by line feeds with no final line feed.
  - R3. `src/delivery/ship.ts` shall export `readMergeTokenFile(mainRoot, cardId)`, which returns `undefined` when the token file is absent and otherwise the fields that `ScaffoldShipPath.readMergeToken` returns for that file on the base.
  - R4. For the same head, merge commit or pull request number and time, the GitHub ship path shall write the token file bytes that it writes on the base, for a local and a remote merge.
  - R5. Of the `.ts` files under `src/`, only `src/delivery/ship.ts` shall hold a string literal whose value is `scaffold-merged`.
  - R6. The library shall export `mergeTokenPath`, `formatMergeToken` and `readMergeTokenFile`.
  - R7. `changelog.d/T0-MERGE-TOKEN-ONE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/ship.test.ts`, new test `T0-MERGE-TOKEN-ONE acceptance 1`, through a namespace import of `src/delivery/ship.ts`. `mergeTokenPath('M', 'T1-A')` equals `path.join('M', '.git', 'scaffold-merged', 'T1-A')`. `formatMergeToken` gives `tip=a\nmerged=b\nutc=u` and `tip=a\nmerged_pr=#42\nutc=u`. [R1] [R2] [dod arm 2]
  - 2. Same file, test `acceptance 2`, on a temporary main root. An absent token file gives `undefined`. Each text of item 1 reads back as its fields, also with CRLF line ends and a final line feed. The rows of the Parse rule section give their results. A token path that is a directory throws `EISDIR`. [R3] [dod arm 2]
  - 3. `tests/infra/github-ship.test.ts`, new test `acceptance 3`, with `Date` frozen at `2026-12-07T01:02:03.004Z` by `mock.timers`. After a remote merge of PR 42 the token file text equals `tip=<HEAD>\nmerged_pr=#42\nutc=2026-12-07T01:02:03.004Z`. After a local merge, with a scripted main head that differs from HEAD, it equals `tip=<HEAD>\nmerged=<main head>\nutc=2026-12-07T01:02:03.004Z`. Passes on the base. [R4] [dod arm 2]
  - 4. `tests/surface/task-ps1-argv.test.ts`, new test `acceptance 4`, with the file's `sourceFiles` and `holdsLiteral`. The files under `src/` that hold the literal `scaffold-merged` are `['src/delivery/ship.ts']`. [R5] [dod arm 2]
  - 5. The base tests of the DoD files pass with no line changed, among them `readMergeToken parses the T24 merge credential` (`ship.test.ts:242`) and the `readMergeToken` assertions of `github-ship.test.ts` (`:84-85`, `:272`, `:1008`, `:1046`, `:1190`). [R3] [R4] [dod arm 2]
  - 6. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains the three names) and `tests/surface/layers.test.ts`. [R6] [dod arm 1]
  - 7. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R7] [dod arm 2]
  - 8. RED receipt: the complete raw TAP of items 1 to 4 on the base. Items 1, 2 and 4 fail; item 3 passes. [R1] [R2] [R3] [R5]
  - 9. Reviewer-verified against the diff. Both `readMergeToken` methods return `readMergeTokenFile(mainRoot, cardId)`. The GitHub writer takes its path from `mergeTokenPath` and its two texts from `formatMergeToken`. `tokenFile` and both parse loops leave. The `ShipPath` interface does not change. [R3] [R4]
depends_on: []
budget: 125
tdd: true
sweep: "Main 7b26efc5. Token path: `src/delivery/ship.ts:411-412` (`readMergeToken`) and `src/delivery/github-ship.ts:824-826` (`tokenFile`). Parse loops: `ship.ts:410-424` and `github-ship.ts:845-858`, the same lines. Writers: `github-ship.ts:468` (local, `merged=`) and `:583` (remote, `merged_pr=#`); `writeToken` at `:828-832`. No other `.ts` file under `src/` holds `scaffold-merged`. Readers: `src/loop/card-runner.ts:3547` through the `ShipPath` interface, which does not change. `src/index.ts:37-38` re-exports both modules. Issue 552 cited `ship.ts:376-390` and `github-ship.ts:717-751` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "the common verdict-file read and the worktree path rule: card T0-WORKTREE-PATH-ONE"
  - "a change to the token bytes, the parse rule of the Parse rule section or the `ShipPath` interface"
  - "`readRedReceipt` and the `.review` file names"
diagnosis:
  root_cause: "The GitHub ship path copied the scaffold token reader and its path when it was added, so the token format has two parsers and two writer strings."
  same_class: "The verdict-file reader and the worktree path rule have the same copy; T0-WORKTREE-PATH-ONE covers both."
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, T0-SHIP-CI-RESUME to T0-GATE-LINE-SHIP. tests/surface/removed-surface.test.ts:103-105 pins a comment of ship.ts, and github-ship.test.ts:1295, budget-doc.test.ts:31 and enum-once.test.ts:78 read github-ship.ts as text, and bench.test.ts:252 reads every `src/` file: all are in the DoD (T0-GATE-LINE-CORE). The test texts hold `\\n` escapes: write them through a script file and read their bytes back with cat -A before RED, since the Edit tool can turn escapes into literal characters (T0-GATE-LINE-SHIP); read back each generated regex (T0-REVIEW-EVIDENCE-IDS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-BUDGET-COUNT-RULE). The DoD runs github-ship.test.ts (about 230 s in T0-GATE-LINE-SHIP): time it before card attempt. No verify-card-run-writes file changes. Overlap: public-surface.txt with T0-TEMP-CHECKOUT-BENCH and T0-EFFORT-LADDER-ONE; T1-SHIP-PUBLISH and T1-SHIP-SCAN list both adapters. Issue 552, audit index 532; first card of two."
---

# T0-MERGE-TOKEN-ONE

From issue 552 (audit index 532). First card of two, before T0-WORKTREE-PATH-ONE.

## Deliverable
The merge token has one path, one format and one reader, in `src/delivery/ship.ts`; both ship paths use them and write the same bytes.

## Parse rule
The base rule, kept: a line splits into at most two pieces at `=`; keys are not trimmed, values are; unknown keys are ignored; a later key wins; `merged_pr` loses its first `#` and goes through `Number` unchecked. A read error is thrown.

| Token text | Fields |
|---|---|
| `tip= a \nmerged= b \nutc= u =ignored` | `{ tip: 'a', merged: 'b', utc: 'u' }` |
| ` tip=x` (leading space) | `{}` |
| `tip=a\ntip=b` | `{ tip: 'b' }` |
| `merged_pr=x` | `{ mergedPr: NaN }` |
| `merged_pr=##7` | `{ mergedPr: NaN }` |
| `other=1\ntip` | `{}` |
| empty file | `{}` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/removed-surface.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 4 fail on the base and pass after; item 3 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/delivery/ship.ts` | 40 |
| `src/delivery/github-ship.ts` | 28 |
| `tests/infra/ship.test.ts` | 30 |
| `tests/infra/github-ship.test.ts` | 16 |
| `tests/surface/task-ps1-argv.test.ts` | 5 |
| `tests/surface/public-surface.txt` | 3 |
| Changelog fragment | 1 |
| Margin | 2 |

## PR summary

### What
`src/delivery/ship.ts` now exports `mergeTokenPath`, `formatMergeToken` and `readMergeTokenFile`. The scaffold and GitHub ship paths read the merge token through `readMergeTokenFile`. The GitHub path writes it at `mergeTokenPath` with the text of `formatMergeToken`. The token bytes do not change.

### Why / Intent
Issue 552 found that the GitHub ship path copied the scaffold token path and reader, so the format had two parsers and two writer strings. This card is the first of two. T0-WORKTREE-PATH-ONE moves the verdict-file read and the worktree path rule.

### How / Behaviour
`mergeTokenPath` joins the main root, `.git`, `scaffold-merged` and the card id. `formatMergeToken` writes `tip=`, then `merged_pr=#<n>` or `merged=<sha>`, then `utc=`, joined by line feeds. `readMergeTokenFile` is the base parse loop, unchanged. Read `src/delivery/ship.ts`, then `src/delivery/github-ship.ts`, then the tests.

### System impact
Both ship paths write and read the same file with the same text as before.
CLI/API/state compatibility: the public surface gains the three names. No command, option, exit code, message, stored record or `ShipPath` member changes.
Performance and resource lifetime: the same one read and one write of the token file. No new file under `src/`.
Concurrency and locking: Not applicable: no lock is added or removed, and the write is the same single `writeFileSync`.

### Security
Permissions and trust boundaries: Not applicable: the same file under the git common dir of the main checkout.
Untrusted input: the token file text is parsed by the same rule as before. The card id reaches `path.join` as before.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
`tests/infra/ship.test.ts` tests the path, both texts, and the parse rule rows of the card, with CRLF and final line feeds. `tests/infra/github-ship.test.ts` freezes `Date` and checks the token bytes of a remote and a local merge. `tests/surface/task-ps1-argv.test.ts` keeps the `scaffold-merged` literal in `ship.ts` only.
Failure cases: an absent file, unknown keys, a key with no value, a bad pull request number, and a directory at the token path, which throws `EISDIR`.
Evidence and verification limits: the DoD ran on Windows 11 with Node 22 (see Attempt evidence). The full suite and the build run in CI only.

### Risk
Low: a behaviour-preserving move of one reader and two writer strings into shared functions.
Failure and detection: a wrong text or path would show as a missing or unreadable merge token after a ship; the acceptance 3 test and the base `readMergeToken` tests show it.
Rollback and state recovery: revert the commit. Token files already written keep the same format.

### Ownership
Card T0-MERGE-TOKEN-ONE, goal g-20261206145846-2a743a, issue 552.

### Docs
Not applicable: no document names the token path, format or reader by line; the changelog fragment records the change.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22, base origin/main 73a9e5ca (the card's sweep names 7b26efc5; every site it names is at its line on 73a9e5ca). Effort: medium. TEMP and TMP: a lane directory outside the user profile. Commits: RED tests 9110dc6a, implementation 6938e261.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/ship.test.ts` `T0-MERGE-TOKEN-ONE acceptance 1`, `import * as shipApi`; RED on the base | pass |
| 2 | Same file, `T0-MERGE-TOKEN-ONE acceptance 2`: absent file, the two texts with LF, CRLF and final line feeds, the seven Parse rule rows, `EISDIR`; RED on the base | pass |
| 3 | `tests/infra/github-ship.test.ts` `T0-MERGE-TOKEN-ONE acceptance 3`, `Date` frozen by `mock.timers`, main head `c` x40 scripted for the main checkout; passes on the base | pass |
| 4 | `tests/surface/task-ps1-argv.test.ts` `T0-MERGE-TOKEN-ONE acceptance 4`; RED on the base (it listed `src/delivery/github-ship.ts` too) | pass |
| 5 | DoD run below; `git diff 73a9e5ca -- tests/` only adds lines (numstat: 0 deleted in each test file) | pass |
| 6 | `npm run typecheck` exits 0 in the DoD run; also `node --test tests/infra/ship.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/public-surface.test.ts tests/surface/layers.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts`: pass 102, fail 0 | pass |
| 7 | `changelog.d/T0-MERGE-TOKEN-ONE.md`; `changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |
| 8 | RED receipt below: items 1, 2 and 4 fail on the base sources, item 3 passes | pass |
| 9 | Diff: both `readMergeToken` methods return `readMergeTokenFile(mainRoot, cardId)`; `writeToken` takes its path from `mergeTokenPath` and both texts from `formatMergeToken`; `tokenFile` and both parse loops leave; `ShipPath` unchanged | reviewer |

Budget (added plus deleted outside the card file, `git diff --numstat 73a9e5ca`): `ship.ts` 40, `github-ship.ts` 25, `ship.test.ts` 31, `github-ship.test.ts` 15, `task-ps1-argv.test.ts` 5, `public-surface.txt` 3, changelog 1: 120 of 125.

### Guard sweep

Each loosened form was applied to `src/delivery/ship.ts`, the `T0-MERGE-TOKEN-ONE` tests of `tests/infra/ship.test.ts` were run, and the source was restored (byte compare).

| Guard | Loosened form | Failing rows |
|---|---|---|
| G1 `'mergedPr' in token` picks `merged_pr=#` | always `merged=` | acceptance 1 |
| G2 an absent token file is `undefined` (moved from both readers) | early return removed | acceptance 2 |

The parse loop guards move unchanged from the base; the Parse rule rows of acceptance 2 pin them.

### DoD

The card's `dod_command` on commit 6938e261, TEMP and TMP in the lane directory, 384 s:

```text
npm run typecheck (tsc, then its check:tree tests):
# tests 215
# suites 34
# pass 215
# fail 0
# cancelled 0
# skipped 0
# todo 0
node --test of the eleven DoD files:
# tests 275
# suites 30
# pass 275
# fail 0
# cancelled 0
# skipped 0
# todo 0
exit 0
```

### RED receipt

The four new tests on the base sources (commit 9110dc6a, `src/` at 73a9e5ca): `node --test --test-name-pattern "T0-MERGE-TOKEN-ONE" tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/surface/task-ps1-argv.test.ts`, exit 1. Complete raw TAP:

```text
TAP version 13
# (node:22840) ExperimentalWarning: The MockTimers API is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: T0-MERGE-TOKEN-ONE acceptance 3: a remote and a local merge write the base token bytes [R4]
ok 1 - T0-MERGE-TOKEN-ONE acceptance 3: a remote and a local merge write the base token bytes [R4]
  ---
  duration_ms: 17.6884
  type: 'test'
  ...
# Subtest: T0-MERGE-TOKEN-ONE: one merge-token path, format and reader
    # Subtest: T0-MERGE-TOKEN-ONE acceptance 1: the token path is under the git common dir and the text lists tip, merge and time [R1] [R2]
    not ok 1 - T0-MERGE-TOKEN-ONE acceptance 1: the token path is under the git common dir and the text lists tip, merge and time [R1] [R2]
      ---
      duration_ms: 0.4282
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-MERGE-TOKEN-ONE\\tests\\infra\\ship.test.ts:793:3'
      failureType: 'testCodeFailure'
      error: 'shipApi.mergeTokenPath is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-MERGE-TOKEN-ONE/tests/infra/ship.test.ts:794:26)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: T0-MERGE-TOKEN-ONE acceptance 2: readMergeTokenFile reads a token file by the parse rule and throws a read error [R3]
    not ok 2 - T0-MERGE-TOKEN-ONE acceptance 2: readMergeTokenFile reads a token file by the parse rule and throws a read error [R3]
      ---
      duration_ms: 0.1801
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-MERGE-TOKEN-ONE\\tests\\infra\\ship.test.ts:799:3'
      failureType: 'testCodeFailure'
      error: 'shipApi.readMergeTokenFile is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-MERGE-TOKEN-ONE/tests/infra/ship.test.ts:800:26)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    1..2
not ok 2 - T0-MERGE-TOKEN-ONE: one merge-token path, format and reader
  ---
  duration_ms: 1.7863
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-MERGE-TOKEN-ONE\\tests\\infra\\ship.test.ts:783:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-MERGE-TOKEN-ONE acceptance 4: one file under src/ holds the scaffold-merged literal, src/delivery/ship.ts [R5]
not ok 3 - T0-MERGE-TOKEN-ONE acceptance 4: one file under src/ holds the scaffold-merged literal, src/delivery/ship.ts [R5]
  ---
  duration_ms: 412.952
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-MERGE-TOKEN-ONE\\tests\\surface\\task-ps1-argv.test.ts:75:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   'src/delivery/github-ship.ts',
        'src/delivery/ship.ts'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/delivery/ship.ts'
  actual:
    0: 'src/delivery/github-ship.ts'
    1: 'src/delivery/ship.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-MERGE-TOKEN-ONE/tests/surface/task-ps1-argv.test.ts:77:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..3
# tests 4
# suites 1
# pass 1
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1000.5345
```
