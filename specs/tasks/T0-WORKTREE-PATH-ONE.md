---
id: T0-WORKTREE-PATH-ONE
title: "The ship paths share one verdict-file read, and the eight joins of the worktree root with a card id call `cardWorktreePath`"
status: merged
branch: T0-WORKTREE-PATH-ONE
worktree: D:\wt\AIDLC\T0-WORKTREE-PATH-ONE
allow_paths:
  - src/delivery/worktree.ts
  - src/delivery/ship.ts
  - src/delivery/github-ship.ts
  - src/loop/card-runner.ts
  - src/loop/worktree-reclaim.ts
  - tests/infra/ship.test.ts
  - tests/surface/worktree-path-once.test.ts
  - tests/surface/check-tree.test.ts
  - tests/surface/public-surface.txt
  - package.json
  - changelog.d/T0-WORKTREE-PATH-ONE.md
  - specs/tasks/T0-WORKTREE-PATH-ONE.md
dod_command: npm run typecheck && node --test tests/surface/worktree-path-once.test.ts tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/worktree.test.ts tests/scenarios/prepare-worktree.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/ship-replay-decision.test.ts tests/surface/removed-surface.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/bench.test.ts tests/surface/ci-shard.test.ts tests/surface/tsconfig-gate.test.ts tests/surface/release-version.test.ts tests/surface/small-issues-463-428-zod.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/delivery/worktree.ts` shall export `cardWorktreePath(worktreeRoot, cardId)`, which returns `path.join(worktreeRoot, cardId)`.
  - R2. Under `src/`, the only `path.join` call with two arguments whose second argument is `cardId`, a property named `cardId` or `card.id` shall be the call in `cardWorktreePath`.
  - R3. `src/delivery/ship.ts` shall export `readVerdictFile(worktree, cardId)`, which returns for `<worktree>/.review/<cardId with each / and \ replaced by ->.json` what `GitHubShipPath.readVerdict` returns for that file on the base.
  - R4. For the same files, `ScaffoldShipPath.readVerdict` and `GitHubShipPath.readVerdict` shall return what they return on the base.
  - R5. `ScaffoldShipPath.readVerdict` shall read the `.rounds` file before it calls `readVerdictFile`.
  - R6. For the same configuration and card, each of the eight callers shall get the path that it gets on the base, with its own override or fallback unchanged.
  - R7. The library shall export `cardWorktreePath` and `readVerdictFile`.
  - R8. `package.json` `check:tree` shall run `tests/surface/worktree-path-once.test.ts`.
  - R9. `changelog.d/T0-WORKTREE-PATH-ONE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/worktree-path-once.test.ts`, new, test `acceptance 1`. A syntax-tree reader over every `.ts` file under `src/` returns the calls of R2 as `file:line`. The list is one entry in `src/delivery/worktree.ts`. On the base it is the eight sites of the sweep. [R2] [dod arm 2]
  - 2. Same file, test `acceptance 2`. On a fixture text the reader finds `path.join(r, cardId)`, `path.join(r, input.cardId)` and `path.join(r(), card.id)`. It finds none in `path.join(r, 'x', cardId)`, `path.join(r, card.name)` or `other.join(r, cardId)`. [R2] [dod arm 2]
  - 3. Same file, test `acceptance 3`, through namespace imports. `cardWorktreePath('R', 'T1-A')` equals `path.join('R', 'T1-A')`. [R1] [dod arm 2]
  - 4. `tests/infra/ship.test.ts`, new test `T0-WORKTREE-PATH-ONE acceptance 4`, through a namespace import, under a temporary worktree. For card id `T1/A`, `file` ends in `T1-A.json`; an id with a backslash maps the same way. No file gives `{ file }`. A valid verdict gives `{ verdict, raw, file }`. Text that is not JSON gives `{ raw, file }`; JSON for which `parseVerdictDocument` returns `undefined`, such as `{}`, gives `{ verdict: undefined, raw, file }`. A verdict path that is a directory throws `EISDIR`. [R3] [dod arm 2]
  - 5. Same file, test `T0-WORKTREE-PATH-ONE acceptance 5`. A spy on `fs.readFileSync` (`mock.method`, then `syncBuiltinESMExports`) records each path read. When both the `.rounds` path and the verdict path are directories, `ScaffoldShipPath.readVerdict` throws code `EISDIR`, and the one recorded read is the `.rounds` path. Passes on the base. [R5] [dod arm 2]
  - 6. The base tests of the DoD files pass with no line changed. They pin both `readVerdict` methods, `worktreePath` (`ship.test.ts:271`), PREPARE start and attach, the reclaim skip, and CLOSE. [R4] [R6] [dod arm 2]
  - 7. `npm run typecheck` exits 0, with `tests/surface/check-tree.test.ts` (its list gains the new file), `tests/surface/public-surface.test.ts` (the list gains the two names) and `tests/surface/layers.test.ts`. [R7] [R8] [dod arm 1]
  - 8. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R9] [dod arm 2]
  - 9. RED receipt: the complete raw TAP of items 1 to 5 on the base. Items 1, 3 and 4 fail; items 2 and 5 pass. [R1] [R2] [R3]
  - 10. Reviewer-verified against the diff. The eight sites call `cardWorktreePath` and keep `run.worktree ??`, the dry-run branch and the reclaim comparison. Both `readVerdict` methods call `readVerdictFile`, and the scaffold one keeps its `.rounds` read first. [R4] [R5] [R6]
depends_on: [T0-MERGE-TOKEN-ONE]
budget: 145
tdd: true
sweep: "Main 7b26efc5. The two-argument joins: `src/delivery/ship.ts:378`, `src/delivery/github-ship.ts:321`, `src/delivery/worktree.ts:28`, `src/loop/card-runner.ts:388`, `:1530`, `:1537`, `:4200` and `src/loop/worktree-reclaim.ts:134`. The other joins with a card id have more arguments (`ship.ts:412`, `github-ship.ts:825`, `card-runner.ts:4211`, `worktree-reclaim.ts:193`). Verdict reads: `ship.ts:381-398` (`.rounds` first) and `github-ship.ts:834-843`. `card-runner.ts:35` already imports `src/delivery/worktree.ts`; `worktree-reclaim.ts` will import it (loop above delivery in `tests/surface/layers.test.ts:12`). `src/index.ts:36-37` re-exports `worktree.ts` and `ship.ts`. `src/config.ts:224` and `docs/OPERATIONS.md:78` stay true."
forbid: [network, credentials]
non_goals:
  - "a change to a returned path, an override (`run.worktree ??`), the dry-run decision or the reclaim comparison"
  - "`readRedReceipt`, the `.rounds` parse and the `.review` file names"
  - "a doc change: `src/config.ts:224` and `docs/OPERATIONS.md:78` stay true"
diagnosis:
  root_cause: "Each caller wrote the join of the worktree root with the card id itself, and the GitHub ship path copied the scaffold verdict read, so a change to either rule has several sites."
  same_class: "The merge-token copy is T0-MERGE-TOKEN-ONE. No other two-argument join with a card id is under `src/` (sweep)."
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, T0-SHIP-CI-RESUME to T0-GATE-LINE-SHIP. src/loop/card-runner.ts is in the coverage record of .claude/skills/verify-card-run-writes/SKILL.md, so tests/scenarios/fault-points.test.ts is in the DoD. The DoD holds fault-points, worktree-reclaim and github-ship files: run it in the background before card attempt and expect the 540 s loop-run DoD to time out (T0-LEASE-RELEASED-DIR, T0-SHIP-READ-TIMEOUTS). Tests that read a touched file as text are in the DoD: removed-surface.test.ts:103 (ship.ts), ship-replay-decision.test.ts:101 (card-runner.ts), base-sync-jsdoc.test.ts:27 (card-runner.ts), bench.test.ts:253 (all of `src/`), enum-once.test.ts:78, budget-doc.test.ts:31 and github-ship.test.ts:1295; path-match-core.test.ts:43 runs in check:tree (T0-GATE-LINE-CORE). Readers of package.json in the DoD: ci-shard, tsconfig-gate, release-version and small-issues-463-428-zod. install-smoke.test.ts:145 and build-atomic.test.ts:346 read only the `prepare` and `build` scripts, which the card does not change, and run a pack, an install or a build; CI runs them. Reader fixture per form (T0-CONVENTION-CHECKS); read back generated regexes (T0-REVIEW-EVIDENCE-IDS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-BUDGET-COUNT-RULE). Overlap: card-runner.ts with T0-SHIP-CI-WAIT-GUARDS, -RESUME, -RESULTS, -ON and T0-EFFORT-LADDER-ONE; package.json and check-tree.test.ts with T0-TEMP-CHECKOUT-EVALS and T0-EXPORT-IMPORTERS; public-surface.txt with T0-TEMP-CHECKOUT-BENCH and T0-EFFORT-LADDER-ONE. Issue 552, audit index 532; second card of two."
---

# T0-WORKTREE-PATH-ONE

From issue 552 (audit index 532). Second card of two, after T0-MERGE-TOKEN-ONE.

## Deliverable
One function joins the worktree root with a card id, and one function reads the verdict file; every caller gets the same result as before.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/worktree-path-once.test.ts tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/worktree.test.ts tests/scenarios/prepare-worktree.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/ship-replay-decision.test.ts tests/surface/removed-surface.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/bench.test.ts tests/surface/ci-shard.test.ts tests/surface/tsconfig-gate.test.ts tests/surface/release-version.test.ts tests/surface/small-issues-463-428-zod.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 3 and 4 fail on the base and pass after; items 2 and 5 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/delivery/worktree.ts` | 6 |
| `src/delivery/ship.ts` | 24 |
| `src/delivery/github-ship.ts` | 14 |
| `src/loop/card-runner.ts` | 10 |
| `src/loop/worktree-reclaim.ts` | 3 |
| `tests/surface/worktree-path-once.test.ts` | 45 |
| `tests/infra/ship.test.ts` | 32 |
| `public-surface.txt`, `check-tree.test.ts`, `package.json` | 5 |
| Changelog fragment | 1 |
| Margin | 5 |

## PR summary

### What
One function now joins the worktree root with a card id, and one function reads a card's verdict file. Every caller gets the same path and the same verdict read as before.

### Why / Intent
Issue 552, part 2 (audit index 532). Eight call sites wrote the same join, and the GitHub ship path copied the scaffold verdict read. A change to either rule had to touch each copy. The option not taken: a method on the `ShipPath` interface, which would not reach the loop callers.

### How / Behaviour
Read in this order: `src/delivery/worktree.ts`, `src/delivery/ship.ts`, `src/delivery/github-ship.ts`, `src/loop/card-runner.ts`, `src/loop/worktree-reclaim.ts`. `cardWorktreePath(worktreeRoot, cardId)` returns `path.join(worktreeRoot, cardId)`. `readVerdictFile(worktree, cardId)` reads `.review/<card id>.json` with each slash or backslash of the id as a hyphen. The scaffold `readVerdict` reads its `.rounds` file first, then calls `readVerdictFile`.

### System impact
Callers get the same paths and verdict reads. The `run.worktree ??` override, the dry-run branch and the reclaim comparison are unchanged.
CLI/API/state compatibility: The library exports two new names. No command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: the same files are read in the same order; no process or file is added.
Concurrency and locking: Not applicable: no lock or concurrent path changes.

### Security
Permissions and trust boundaries: Not applicable: no new path can be reached.
Untrusted input: The card id and the verdict file text are read as before; the verdict text is parsed by `parseVerdictDocument` as before.
Secrets and personal data: Not applicable: nothing new reaches logs, errors or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/worktree-path-once.test.ts` reads the syntax tree of every `src/` file and finds one two-argument join with a card id. `tests/infra/ship.test.ts` pins `readVerdictFile` and the `.rounds` read order.
Failure cases: A missing file, text that is not JSON, JSON that is no verdict, a directory in place of the file, and a card id with a slash or a backslash each have a test.
Evidence and verification limits: The DoD passed on Windows 11 with Node 22 (see Attempt evidence). CI runs the full suite and the build.

### Risk
Low: a behaviour-preserving refactor, and the base tests of every caller pass with no line changed.
Failure and detection: A changed path would fail the PREPARE, reclaim, CLOSE and ship tests in the DoD.
Rollback and state recovery: Revert the commit; the change leaves no state behind.

### Ownership
Card T0-WORKTREE-PATH-ONE, goal g-20261206173904-5a86ef, issue 552.

### Docs
Not applicable: `src/config.ts:224` and `docs/OPERATIONS.md:78` stay true; the changelog fragment records the change.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22, base origin/main 1f12e8ee. Effort: medium. TEMP and TMP: a lane directory outside the user profile. Commits: first RED tests 162f06f7, final RED tests e1003b0e, implementation and card text after it.

The sweep names main 7b26efc5. On 1f12e8ee the same eight sites hold, with moved lines: `src/delivery/ship.ts:404` (was 378), `src/delivery/github-ship.ts:321`, `src/delivery/worktree.ts:28`, `src/loop/card-runner.ts:388`, `:1547` (was 1530), `:1554` (was 1537), `:4226` (was 4200), `src/loop/worktree-reclaim.ts:134`. The RED TAP of item 1 lists them.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/worktree-path-once.test.ts` `acceptance 1`; RED on the base lists the eight sites | pass |
| 2 | Same file, `acceptance 2`: the six fixture rows of the card, plus `path.join(r, other.id)`, `path.join(r, cardIds)`, `path.resolve(r, cardId)` and `path.join(r, cardId, 'x')`; passes on the base | pass |
| 3 | Same file, `acceptance 3`, `import * as worktreeApi` and `import * as lib` (`src/index.ts`); RED on the base | pass |
| 4 | `tests/infra/ship.test.ts` `T0-WORKTREE-PATH-ONE acceptance 4`, `import * as shipApi`; RED on the base | pass |
| 5 | Same file, `T0-WORKTREE-PATH-ONE acceptance 5`, `t.mock.method(fs, 'readFileSync')` and `syncBuiltinESMExports`; passes on the base | pass |
| 6 | DoD run below; `git diff 1f12e8ee -- tests/` changes no base test line (`ship.test.ts` adds `fs` and `syncBuiltinESMExports` to its imports and adds a describe block) | pass |
| 7 | `npm run typecheck` exits 0 in the DoD run (check:tree runs `check-tree.test.ts`, `public-surface.test.ts` and `layers.test.ts`) | pass |
| 8 | `changelog.d/T0-WORKTREE-PATH-ONE.md`; `changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |
| 9 | RED receipt below: items 1, 3 and 4 fail on the base sources, items 2 and 5 pass | pass |
| 10 | Diff: the eight sites call `cardWorktreePath`; both `readVerdict` methods call `readVerdictFile`; the scaffold one reads `.rounds` first | reviewer |

Budget (added plus deleted outside the card file, `git diff --numstat 1f12e8ee`): `worktree.ts` 7, `ship.ts` 28, `github-ship.ts` 15, `card-runner.ts` 10, `worktree-reclaim.ts` 3, `worktree-path-once.test.ts` 42, `ship.test.ts` 32, `package.json`, `check-tree.test.ts` and `public-surface.txt` 5, changelog 1: 143 of 145.

### Guard sweep

Each loosened form was applied, the named test file was run, and the file was restored.

| Guard | Loosened form | Failing rows |
|---|---|---|
| G1 `readVerdictFile`: an absent file gives `{ file }` (moved from both readers) | early return removed | acceptance 4; base `readVerdict reads .review/<branch>.json and .rounds` |
| G2 `readVerdictFile`: each slash and backslash of the id is a hyphen | class `[/]` | acceptance 4 |
| G3 `readVerdictFile`: text that is not JSON gives `{ raw, file }` | catch returns `verdict: undefined` | acceptance 4 |
| G4 scaffold `readVerdict` reads `.rounds` first | `readVerdictFile` called before the `.rounds` read | acceptance 5 |
| G5 reader: exactly two arguments | `>= 2` | acceptance 2 |
| G6 reader: identifier `cardId` | any name starting with `cardId` | acceptance 2 |
| G7 reader: property `cardId` | any property name | acceptance 1, acceptance 2 |
| G8 reader: object `card` of `.id` | any object | acceptance 1, acceptance 2 |
| G9 reader: method `join` | any method | acceptance 2 |
| G10 reader: object `path` | any object | acceptance 2 |

equivalent: the `.sort()` of the file list in acceptance 1 changes only the order of the list, and the asserted list has one entry.

### DoD

The card's `dod_command` on commit 40f2cc26, TEMP and TMP in the lane directory, 627 s:

```text
npm run typecheck (tsc, then its check:tree tests):
# tests 227
# suites 34
# pass 227
# fail 0
# cancelled 0
# skipped 0
# todo 0
node --test of the twenty-two DoD files:
# tests 509
# suites 34
# pass 503
# fail 0
# cancelled 0
# skipped 6
# todo 0
exit 0
```

The six skips are base tests that skip on this file system: case folding (`card-close-cleanup` acceptance 10, `worktree-reclaim` T0-RECLAIM-ROOT-FOLDERS rows 200, 205 and 206) and no symbolic links without privilege (`card-close-cleanup` acceptance 12, `worktree-reclaim` row 125). CI runs them on Linux.

### RED receipt

The five new tests on the base sources (commit e1003b0e, `src/` at 1f12e8ee), in a temporary detached checkout: `node --test --test-name-pattern "^acceptance [1-3]: (under src|the reader|cardWorktreePath)|T0-WORKTREE-PATH-ONE" tests/surface/worktree-path-once.test.ts tests/infra/ship.test.ts`, exit 1. Complete raw TAP:

```text
TAP version 13
# Subtest: T0-WORKTREE-PATH-ONE: one verdict-file reader
    # Subtest: T0-WORKTREE-PATH-ONE acceptance 4: readVerdictFile reads <worktree>/.review/<card id, each / and \\ as ->.json by the base rule [R3]
    not ok 1 - T0-WORKTREE-PATH-ONE acceptance 4: readVerdictFile reads <worktree>/.review/<card id, each / and \\ as ->.json by the base rule [R3]
      ---
      duration_ms: 0.5101
      type: 'test'
      location: 'D:\\tmp\\aidlc-wtpath\\redwt\\tests\\infra\\ship.test.ts:817:3'
      failureType: 'testCodeFailure'
      error: 'shipApi.readVerdictFile is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/tmp/aidlc-wtpath/redwt/tests/infra/ship.test.ts:819:31)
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
    # Subtest: T0-WORKTREE-PATH-ONE acceptance 5: ScaffoldShipPath.readVerdict reads the .rounds file before the verdict file [R5]
    ok 2 - T0-WORKTREE-PATH-ONE acceptance 5: ScaffoldShipPath.readVerdict reads the .rounds file before the verdict file [R5]
      ---
      duration_ms: 2.2629
      type: 'test'
      ...
    1..2
not ok 1 - T0-WORKTREE-PATH-ONE: one verdict-file reader
  ---
  duration_ms: 5.0837
  type: 'suite'
  location: 'D:\\tmp\\aidlc-wtpath\\redwt\\tests\\infra\\ship.test.ts:814:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: acceptance 1: under src/, the one two-argument path.join with a card id is in src/delivery/worktree.ts [R2]
not ok 2 - acceptance 1: under src/, the one two-argument path.join with a card id is in src/delivery/worktree.ts [R2]
  ---
  duration_ms: 443.9915
  type: 'test'
  location: 'D:\\tmp\\aidlc-wtpath\\redwt\\tests\\surface\\worktree-path-once.test.ts:28:1'
  failureType: 'testCodeFailure'
  error: |-
    src/delivery/github-ship.ts:321, src/delivery/ship.ts:404, src/delivery/worktree.ts:28, src/loop/card-runner.ts:388, src/loop/card-runner.ts:1547, src/loop/card-runner.ts:1554, src/loop/card-runner.ts:4226, src/loop/worktree-reclaim.ts:134
    + actual - expected
    
      [
    +   'src/delivery/github-ship.ts',
    +   'src/delivery/ship.ts',
        'src/delivery/worktree.ts',
    +   'src/loop/card-runner.ts',
    +   'src/loop/card-runner.ts',
    +   'src/loop/card-runner.ts',
    +   'src/loop/card-runner.ts',
    +   'src/loop/worktree-reclaim.ts'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/delivery/worktree.ts'
  actual:
    0: 'src/delivery/github-ship.ts'
    1: 'src/delivery/ship.ts'
    2: 'src/delivery/worktree.ts'
    3: 'src/loop/card-runner.ts'
    4: 'src/loop/card-runner.ts'
    5: 'src/loop/card-runner.ts'
    6: 'src/loop/card-runner.ts'
    7: 'src/loop/worktree-reclaim.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/tmp/aidlc-wtpath/redwt/tests/surface/worktree-path-once.test.ts:31:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 2: the reader finds a two-argument path.join with cardId, a cardId property or card.id, and no other call [R2]
ok 3 - acceptance 2: the reader finds a two-argument path.join with cardId, a cardId property or card.id, and no other call [R2]
  ---
  duration_ms: 0.5935
  type: 'test'
  ...
# Subtest: acceptance 3: cardWorktreePath joins the worktree root with the card id, from its module and from the library [R1]
not ok 4 - acceptance 3: cardWorktreePath joins the worktree root with the card id, from its module and from the library [R1]
  ---
  duration_ms: 0.1126
  type: 'test'
  location: 'D:\\tmp\\aidlc-wtpath\\redwt\\tests\\surface\\worktree-path-once.test.ts:39:1'
  failureType: 'testCodeFailure'
  error: 'worktreeApi.cardWorktreePath is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    TestContext.<anonymous> (file:///D:/tmp/aidlc-wtpath/redwt/tests/surface/worktree-path-once.test.ts:40:28)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..4
# tests 5
# suites 1
# pass 2
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1262.31
```
