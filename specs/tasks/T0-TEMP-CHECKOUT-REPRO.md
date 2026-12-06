---
id: T0-TEMP-CHECKOUT-REPRO
title: "`aidlc review repro` adds and removes its temporary checkouts through `addTemporaryCheckout` and `removeTemporaryCheckout` of `src/probes/git.ts`"
status: merged
branch: T0-TEMP-CHECKOUT-REPRO
worktree: D:\wt\AIDLC\T0-TEMP-CHECKOUT-REPRO
allow_paths:
  - src/review/repro.ts
  - tests/surface/temp-checkout-once.test.ts
  - changelog.d/T0-TEMP-CHECKOUT-REPRO.md
  - specs/tasks/T0-TEMP-CHECKOUT-REPRO.md
dod_command: npm run typecheck && node --test tests/surface/temp-checkout-once.test.ts tests/infra/temp-checkout.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/review-block.test.ts tests/surface/review-exports.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same git answers, argv and file system, `runRepro` shall resolve to the runs and `leftOver` list, or reject with the message, that it gives on the base.
  - R2. `src/review/repro.ts` shall hold none of the texts `'worktree', 'add'`, `'worktree', 'remove'`, `'worktree', 'prune'` and `'worktree', 'list'`, and no definition of `samePath`.
  - R3. `changelog.d/T0-TEMP-CHECKOUT-REPRO.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/temp-checkout-once.test.ts`, new test `T0-TEMP-CHECKOUT-REPRO acceptance 1`. The text of `src/review/repro.ts` matches neither `/'worktree', '(add|remove|prune|list)'/` nor `/\b(const|function) samePath\b/`. [R2] [dod arm 2]
  - 2. The base tests of the DoD files pass with no line changed, among them the `tests/scenarios/finding-repro.test.ts` rows that find the checkout and state directory removed and no temporary checkout listed. [R1] [dod arm 2]
  - 3. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R3] [dod arm 2]
  - 4. RED receipt: the complete raw TAP of `tests/surface/temp-checkout-once.test.ts` on the base. Item 1 fails; the test of T0-TEMP-CHECKOUT-BENCH passes. [R2]
  - 5. Reviewer-verified against the diff. The `samePath` copy and the checkout removal of `closeWorkspace` leave `repro.ts`. `runAt` adds through `addTemporaryCheckout` with the module's `git` step and awaits the removal. The `deleteDir` of repro calls `rmSync` once. Each message keeps its text and its `q()`. Only `repro.ts` changes under `src/`. [R1]
depends_on: [T0-TEMP-CHECKOUT-BENCH]
budget: 50
tdd: true
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 555: whether repro retries a busy directory as evals does. Repro keeps one `rmSync` call"
  - "the link removal, the state directory removal, the `--files` overlay and the `root/node_modules` link source: they stay as on the base"
  - "a doc change: the repro paragraphs of `docs/OPERATIONS.md` stay true"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, to T0-PROTECT-GIT-SPELLINGS. Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Regexes read back (T0-REVIEW-EVIDENCE-IDS). Main 19042203: `samePath` `src/review/repro.ts:125-128`, `closeWorkspace` `:134-171` (equal lines `:154-156`), add `:181`, `runAt` `:174-198`. No test names `repro.ts` as a text path; whole-tree readers run in `check:tree` (T0-GATE-LINE-CORE). The finding write goes through `GoalStore.updateCardRun`, which does not change: no verify-card-run-writes file changes. No live todo card lists `repro.ts`. Base DoD tests: 23 s. Issue 555; card 2 of 3."
---
# T0-TEMP-CHECKOUT-REPRO

From issue 555. Card 2 of 3, after T0-TEMP-CHECKOUT-BENCH.

## Deliverable
`aidlc review repro` adds and removes each temporary checkout through the functions of `src/probes/git.ts`, with the same results and messages.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/temp-checkout-once.test.ts tests/infra/temp-checkout.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/review-block.test.ts tests/surface/review-exports.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after.

## Budget
| Part | Lines |
|---|---|
| `src/review/repro.ts` | 25 |
| `tests/surface/temp-checkout-once.test.ts` | 6 |
| Changelog fragment | 1 |
| Margin | 18 |

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22, base origin/main 72add47b. Effort: medium, as the directive gave. TEMP and TMP: `D:\tmp\aidlc-tcrepro`.

Moves against the hygiene line (main 19042203): none in `repro.ts`. `samePath` was at `:125-128`, `closeWorkspace` at `:134-171` (equal lines `:154-156`), the add at `:181`, `runAt` at `:174-198`. The helpers match their merged signatures in `src/probes/git.ts`: `addTemporaryCheckout<R>(step, checkout, ref): R` and `removeTemporaryCheckout(step, holder, deleteDir): Promise<boolean>`.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/temp-checkout-once.test.ts` `T0-TEMP-CHECKOUT-REPRO acceptance 1`: deepEqual of the matched texts with `[]`, as the T0-TEMP-CHECKOUT-BENCH lesson says; RED on the base | pass |
| 2 | DoD run below; `git diff 72add47b -- tests/` adds 5 lines to `temp-checkout-once.test.ts` and changes no other test line | pass |
| 3 | `changelog.d/T0-TEMP-CHECKOUT-REPRO.md`; `changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |
| 4 | RED receipt below: item 1 fails on the base, the T0-TEMP-CHECKOUT-BENCH test passes | pass |
| 5 | Diff: `samePath` and the removal body leave `repro.ts`; `runAt` adds through `addTemporaryCheckout` with the module's `git` step and awaits `closeWorkspace`, which awaits `removeTemporaryCheckout`; the `deleteDir` is one `rmSync` call; messages keep their text and `q()`; only `repro.ts` changes under `src/` | reviewer |

Behaviour: the base sequence was remove, `rmSync` in a try, prune when the remove did not exit 0, list, holder check. `removeTemporaryCheckout` runs the same steps in the same order and gives the same boolean. The module's `git` step already turns a throw into `undefined`, which the helper reads as failed, as the base did.

Budget (added plus deleted outside the card file, `git diff --numstat 72add47b`): `repro.ts` 25, `temp-checkout-once.test.ts` 5, changelog 1: 31 of 50.

`npm run build && npm run bench -- --check`: exit 0, every count within its ceiling (6 journeys); no new file under `src/`.

### Guard sweep

Each loosened form was applied to the candidate `repro.ts`, `tests/scenarios/finding-repro.test.ts` was run, and the file was restored (`cmp` equal).

| Guard | Loosened form | Failing rows |
|---|---|---|
| G1 a checkout is left over only when `removeTemporaryCheckout` is false | negation dropped | 2 of 10, first `acceptance 1: review repro with --files ... leaves no temporary checkout ...` |
| G2 `deleteDir` removes the holder | `deleteDir` does nothing | 2 of 10, first the same `acceptance 1` row |
| G3 `runAt` awaits `closeWorkspace` | Promise spread without `await` | 4 of 10, first the same `acceptance 1` row; `tsc` refuses it too |

A first G1 run used a malformed edit that failed to parse; it was rerun with the negation alone removed, with the result above.

### DoD

```text
> aidlc@0.2.0 typecheck
> tsc -p tsconfig.test.json --noEmit && npm run check:tree
(check:tree)
# tests 214
# suites 34
# pass 214
# fail 0
# cancelled 0
# skipped 0
# todo 0
(DoD tests)
# tests 60
# suites 0
# pass 60
# fail 0
# cancelled 0
# skipped 0
# todo 0
exit=0 secs=331
```

### RED receipt

Commit d03590af (the test on base 72add47b), `node --test tests/surface/temp-checkout-once.test.ts`, exit 1, complete raw TAP:

```text
TAP version 13
# Subtest: T0-TEMP-CHECKOUT-BENCH acceptance 4: src/review/bench.ts holds no worktree argv and no samePath definition [R7]
ok 1 - T0-TEMP-CHECKOUT-BENCH acceptance 4: src/review/bench.ts holds no worktree argv and no samePath definition [R7]
  ---
  duration_ms: 1.4749
  type: 'test'
  ...
# Subtest: T0-TEMP-CHECKOUT-REPRO acceptance 1: src/review/repro.ts holds no worktree argv and no samePath definition [R2]
not ok 2 - T0-TEMP-CHECKOUT-REPRO acceptance 1: src/review/repro.ts holds no worktree argv and no samePath definition [R2]
  ---
  duration_ms: 1.3568
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-REPRO\\tests\\surface\\temp-checkout-once.test.ts:12:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   'const samePath',
    +   "'worktree', 'remove'",
    +   "'worktree', 'prune'",
    +   "'worktree', 'list'",
    +   "'worktree', 'add'"
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'const samePath'
    1: "'worktree', 'remove'"
    2: "'worktree', 'prune'"
    3: "'worktree', 'list'"
    4: "'worktree', 'add'"
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-REPRO/tests/surface/temp-checkout-once.test.ts:14:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
1..2
# tests 2
# suites 0
# pass 1
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 112.3394
```
