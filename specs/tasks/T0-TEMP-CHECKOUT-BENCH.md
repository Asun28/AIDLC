---
id: T0-TEMP-CHECKOUT-BENCH
title: "`src/probes/git.ts` adds and removes a detached temporary checkout and holds `samePath`; the reviewer bench calls them in place of its own copies"
status: merged
branch: T0-TEMP-CHECKOUT-BENCH
worktree: D:\wt\AIDLC\T0-TEMP-CHECKOUT-BENCH
allow_paths:
  - src/probes/git.ts
  - src/review/bench.ts
  - tests/infra/temp-checkout.test.ts
  - tests/surface/temp-checkout-once.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-TEMP-CHECKOUT-BENCH.md
  - specs/tasks/T0-TEMP-CHECKOUT-BENCH.md
dod_command: npm run typecheck && node --test tests/infra/temp-checkout.test.ts tests/surface/temp-checkout-once.test.ts tests/infra/git.test.ts tests/infra/git-drift.test.ts tests/infra/git-optional-locks.test.ts tests/infra/git-min-version.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-export.test.ts tests/surface/review-bench-formal-command.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/review-bench-rounds.test.ts tests/surface/outcome-clean.test.ts tests/surface/outcome-replay.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/probes/git.ts` shall export `samePath(a, b)`, which returns whether `path.resolve(a)` equals `path.resolve(b)`, compared without letter case when `process.platform` is `win32`.
  - R2. `src/probes/git.ts` shall export `addTemporaryCheckout(step, checkout, ref)`, which calls `step` once with `['worktree', 'add', '--detach', checkout, ref]` and returns its result; a throw of `step` reaches the caller.
  - R3. `src/probes/git.ts` shall export `removeTemporaryCheckout(step, holder, deleteDir)`, which runs `worktree remove --force <holder>/checkout`, awaits `deleteDir(holder)`, runs `worktree prune` only when that remove did not exit 0, then `worktree list --porcelain`.
  - R4. `removeTemporaryCheckout` shall resolve to true only when `holder` is gone, the remove or the prune exited 0, and the listing exited 0 with no `worktree ` line that `samePath` matches to the checkout.
  - R5. WHEN `step` returns undefined or throws, or `deleteDir` throws or rejects, `removeTemporaryCheckout` shall run the remaining steps and resolve by R4, counting that step as one that did not exit 0.
  - R6. For the same runner answers and file system, `runReviewBench` shall return the case results and `leftCheckouts` that it returns on the base.
  - R7. `src/review/bench.ts` shall hold none of the texts `'worktree', 'add'`, `'worktree', 'remove'`, `'worktree', 'prune'` and `'worktree', 'list'`, and no definition of `samePath`.
  - R8. The library shall export `samePath`, `addTemporaryCheckout` and `removeTemporaryCheckout`.
  - R9. `changelog.d/T0-TEMP-CHECKOUT-BENCH.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/temp-checkout.test.ts`, new, test `acceptance 1`, through `import * as git`. `samePath('x/../y', path.resolve('y'))` is true, `samePath('a', 'b')` is false, and `samePath('A', 'a')` equals `process.platform === 'win32'`. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`. A recording step sees the one argv of R2, and the call returns the step's own receipt object. A step that throws makes the call throw the same error. [R2] [dod arm 2]
  - 3. Same file, test `acceptance 3`, one subtest per row over a real holder directory and a scripted step. Each row pins the argv sequence and the result. Where a row does not say otherwise, each step exits 0, `deleteDir` deletes and the listing omits the checkout. (a) Remove exits 0, `deleteDir` deletes, the listing omits the checkout: true, no prune. (b) Remove exits 1, prune exits 0: true. (c) Remove and prune exit 1: false. (d) Remove exits 1, prune returns undefined: false. (e) The remove step throws, prune exits 0: true. (f) The listing names the checkout: false. (g) The listing exits 1: false. (h) The listing step throws: false. (i) Remove exits 0; `deleteDir` throws and leaves the holder: false, the listing runs. (j) Remove exits 0; `deleteDir` rejects after an awaited timer and leaves the holder: false, the listing runs after the rejection. (k) `deleteDir` deletes after an awaited timer: true. (l) `deleteDir` returns and leaves the holder: false. [R3] [R4] [R5] [dod arm 2]
  - 4. `tests/surface/temp-checkout-once.test.ts`, new, test `T0-TEMP-CHECKOUT-BENCH acceptance 4`. The text of `src/review/bench.ts` matches neither `/'worktree', '(add|remove|prune|list)'/` nor `/\b(const|function) samePath\b/`. [R7] [dod arm 2]
  - 5. The base tests of the DoD files pass with no line changed, `tests/surface/review-bench.test.ts` "T1-REVIEW-BENCH R3 decision 1 F2" and "T1-REVIEW-BENCH acceptance 4" among them. [R6] [dod arm 2]
  - 6. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains the three names of R8) and `tests/surface/layers.test.ts`. [R8] [dod arm 1]
  - 7. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R9] [dod arm 2]
  - 8. RED receipt: the complete raw TAP of the two new files on the base, where items 1 to 4 fail. [R1] [R2] [R3] [R4] [R5] [R7]
  - 9. Reviewer-verified against the diff. The `samePath` copy and the removal body of `removeCheckout` leave `bench.ts`. `reviewGroup` adds through a step that lets a runner throw reach its `catch`, and awaits the removal. The bench's `deleteDir` calls `rmSync` once. `src/review/repro.ts` and `src/evals/runner.ts` do not change. [R6]
  - 10. Attempt evidence holds the whole output of `npm run build && npm run bench -- --check`, which exits 0. [R8]
depends_on: []
budget: 145
tdd: true
sweep: "Main 19042203. Bench: `reviewGroup` `src/review/bench.ts:332-348` (add `:340`), `samePath` `:351-354`, `removeCheckout` `:384-396` (equal lines `:392-394`); `gitStep` (`:363-369`) stays. The copies in `src/review/repro.ts:125-171`, `:181` and `src/evals/runner.ts:169-172`, `:321`, `:366-398` are T0-TEMP-CHECKOUT-REPRO and T0-TEMP-CHECKOUT-EVALS. `GitProbe` keeps `worktree list` and `worktree remove` (`git.ts:87`, `:107`). `src/index.ts:34` re-exports `git.ts`; `src/hooks/index.ts:44` loads it. Text readers of `bench.ts`: `tests/surface/review-bench.test.ts:421`, `tests/surface/path-match-core.test.ts:43`, and whole-tree tests in `check:tree`."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 555: whether repro and the bench retry a busy directory as evals does. The bench keeps one `rmSync` call"
  - "the other two callers and the guard over all of `src/`: T0-TEMP-CHECKOUT-REPRO and T0-TEMP-CHECKOUT-EVALS"
  - "any change to the bench's messages, `leftCheckouts`, dependency links (it links none) or injected runner"
  - "a new file under `src/`: each one adds a `startFsCalls` count, which sits at its limit (T0-PATH-MATCH-CORE lesson)"
  - "a doc change: the module map line of `git.ts` (`docs/ARCHITECTURE.md:22`) and the bench paragraph stay true"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, to T0-PROTECT-GIT-SPELLINGS. Namespace import (T1-ORCH-SELECT). Windows paths use String.raw with asserted values (T1-OUTCOME-HISTORY). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Regexes read back (T0-REVIEW-EVIDENCE-IDS). Text readers of `bench.ts` are in the DoD (T0-GATE-LINE-CORE). One subtest per row (T0-GRACE-STORED-GE). Holders come from `tmpDir` of `tests/infra/helpers.ts`. The hooks load `git.ts`, so item 10 runs before the first review (T0-PATH-MATCH-CORE). Base DoD tests: 140 s on 2026-12-07. No verify-card-run-writes file changes. Overlap: T0-EFFORT-LADDER-ONE lists `tests/surface/public-surface.txt`; T1-REVIEW-POLICY-PIN lists `src/probes/git.ts`. Issue 555, audit index 532; card 1 of 3."
---
# T0-TEMP-CHECKOUT-BENCH

From issue 555. Card 1 of 3; T0-TEMP-CHECKOUT-REPRO and T0-TEMP-CHECKOUT-EVALS move the other callers.

## Deliverable
The reviewer bench adds and removes its temporary checkout through two functions of `src/probes/git.ts`, with the same results as before.

## Design
Each caller passes its own `step`, which decides what a runner throw does, and its own `deleteDir`, its cleanup policy. The functions return a receipt and a boolean; each caller keeps its messages.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/temp-checkout.test.ts tests/surface/temp-checkout-once.test.ts tests/infra/git.test.ts tests/infra/git-drift.test.ts tests/infra/git-optional-locks.test.ts tests/infra/git-min-version.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-export.test.ts tests/surface/review-bench-formal-command.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/review-bench-rounds.test.ts tests/surface/outcome-clean.test.ts tests/surface/outcome-replay.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 fail on the base and pass after.

## Budget
| Part | Lines |
|---|---|
| `src/probes/git.ts` | 30 |
| `src/review/bench.ts` | 20 |
| `tests/infra/temp-checkout.test.ts` | 70 |
| `tests/surface/temp-checkout-once.test.ts` | 10 |
| `tests/surface/public-surface.txt` | 3 |
| Changelog fragment | 1 |
| Margin | 11 |

## PR summary

### What
`src/probes/git.ts` now exports `samePath`, `addTemporaryCheckout` and `removeTemporaryCheckout`. The reviewer bench adds and removes its detached temporary checkout through them. Its case results and `leftCheckouts` do not change.

### Why / Intent
Issue 555 found three copies of the temporary-checkout code: the bench, the repro and the evals runner. This card is the first of three and moves the bench. T0-TEMP-CHECKOUT-REPRO and T0-TEMP-CHECKOUT-EVALS move the other two. Whether a caller retries a busy directory stays an owner decision, so each caller passes its own `deleteDir`.

### How / Behaviour
`addTemporaryCheckout` runs `worktree add --detach` through the caller's step and returns its result or throw. `removeTemporaryCheckout` runs `worktree remove --force`, awaits `deleteDir`, runs `worktree prune` when the remove failed, then lists the worktrees. It is true only when the holder is gone, the remove or prune exited 0, and the listing exited 0 without the checkout. A step or `deleteDir` that throws counts as failed, and the rest still run. Read `src/probes/git.ts`, then `src/review/bench.ts`, then the tests.

### System impact
The bench gives the same results. Its removal step is now awaited in the `finally` of `reviewGroup`.
CLI/API/state compatibility: the public surface gains the three names. No command, option, exit code, message or stored record changes.
Performance and resource lifetime: the same git calls and the same single `rmSync` of the holder on every path. No new source file under `src/`.
Concurrency and locking: Not applicable: the bench still reviews one candidate at a time and takes no lock.

### Security
Permissions and trust boundaries: Not applicable: the same git commands run in the same directory with the same runner.
Untrusted input: the candidate ref and paths reach git as argv entries, as before. The listing is compared with `samePath`, as before.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
`tests/infra/temp-checkout.test.ts` tests `samePath`, the add argv and throw, and twelve removal rows over a real holder directory. `tests/surface/temp-checkout-once.test.ts` keeps the worktree argv and `samePath` out of `bench.ts`. The bench tests pass unchanged.
Failure cases: a failed or throwing remove, prune and listing, a listing that names the checkout, and a `deleteDir` that throws, rejects, deletes late or leaves the holder.
Evidence and verification limits: the DoD and the bench check ran on Windows 11 with Node 22 (see Attempt evidence). The full suite and the build run in CI only.

### Risk
Low: a behaviour-preserving move of one module's code into a shared probe.
Failure and detection: a wrong removal result would add or drop a `leftCheckouts` entry in the bench report; the removal rows and the bench tests show it.
Rollback and state recovery: revert the commit. No state is written.

### Ownership
Card T0-TEMP-CHECKOUT-BENCH, goal g-20261206140920-b4086b, issue 555.

### Docs
Not applicable: the module map line of `git.ts` and the bench paragraph stay true; the changelog fragment records the change.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22, base origin/main 2a06126e (the card's sweep names 19042203; `bench.ts` and `git.ts` are unchanged between them, and every site the sweep names is at its line). Effort: medium, as the directive gave. TEMP and TMP: a lane directory outside the user profile. Commits: RED tests 844ab777, implementation df0557ca, test row repair from the guard sweep ab33c2d1.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/temp-checkout.test.ts` `acceptance 1`, `import * as git`; RED on the base | pass |
| 2 | Same file, `acceptance 2`: one argv `['worktree', 'add', '--detach', 'h/checkout', 'abc123']`, the step's own receipt object, the step's own error; RED on the base | pass |
| 3 | Same file, `acceptance 3`, subtests (a) to (l) over a `tmpDir` holder; each pins the event sequence (argv, `deleteDir`, late delete or rejection), the result and whether the holder exists; RED on the base | pass |
| 4 | `tests/surface/temp-checkout-once.test.ts` `T0-TEMP-CHECKOUT-BENCH acceptance 4`; RED on the base (it named `'worktree', 'add'`, `'worktree', 'remove'`, `'worktree', 'prune'`, `'worktree', 'list'` and `const samePath`) | pass |
| 5 | DoD run below; `git diff 2a06126e -- tests/` changes no line of an existing test file except the three added names of `public-surface.txt` | pass |
| 6 | `npm run typecheck` exits 0 in the DoD run (`check:tree` holds `public-surface.test.ts` and `layers.test.ts`); also `node --test tests/surface/public-surface.test.ts tests/surface/removed-surface.test.ts tests/surface/path-match-core.test.ts tests/surface/layers.test.ts`: pass 43, fail 0 | pass |
| 7 | `changelog.d/T0-TEMP-CHECKOUT-BENCH.md`; `changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |
| 8 | RED receipt below: 16 of 16 tests fail on the base sources | pass |
| 9 | Diff: `samePath` and the removal body leave `bench.ts`; `reviewGroup` adds through a step that calls `ctx.git` directly, so a throw reaches its `catch`, and awaits `removeCheckout` in `finally`; the bench's `deleteDir` is one `rmSync` call; `repro.ts` and `evals/runner.ts` unchanged | reviewer |
| 10 | `npm run build && npm run bench -- --check` output below, exit 0 | pass |

Budget (added plus deleted outside the card file, `git diff --numstat 2a06126e`): `git.ts` 29, `bench.ts` 27, `temp-checkout.test.ts` 75, `temp-checkout-once.test.ts` 10, `public-surface.txt` 3, changelog 1: 145 of 145.

### Guard sweep

Each loosened form was applied to the committed source, `tests/infra/temp-checkout.test.ts` was run, and the source was restored.

| Guard | Loosened form | Failing rows |
|---|---|---|
| G1 prune only when the remove failed | prune always runs | 3 (a), (f) to (l) |
| G2 prune counts only on exit 0 | any defined prune receipt counts | 3 (c) |
| G3 an absent listing counts as naming | `listed!.exitCode` | 3 (h) |
| G4 a listing exit other than 0 counts as naming | exit code ignored | 3 (g) |
| G5 `samePath` on the listed path | plain string equality | 3 (f) |
| G6 the holder must be gone | holder not checked | 3 (i), (j), (l) |
| G7 a step throw counts as failed | throw not caught | 3 (e), (h) |
| G8 a `deleteDir` throw or rejection is caught | not caught | 3 (i), (j) |
| G9 `deleteDir` is awaited | not awaited | 3 (j), (k) |
| G10 `samePath` ignores letter case on Windows | case kept | 1 |
| G11 only `worktree ` lines are compared | every line compared from character 9 | 3 (a), (b), (e), (k), after the default listing gained a lock reason that names the checkout (commit ab33c2d1); before that no row failed |
| G12 `reviewGroup` awaits the removal | `void removeCheckout(...)` | `tests/surface/review-bench.test.ts` "T1-REVIEW-BENCH R3 decision 1 F2" and "T1-REVIEW-BENCH-2 acceptance 17" |

### Bench check (item 10)

```text

> aidlc@0.2.0 build
> node scripts/build.ts


> aidlc@0.2.0 bench
> node bench/run.ts --check

ok   hook.pre-bash        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 142/117  fsCalls 8/7  fsBytesRead 4.0k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.pre-edit        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 142/117  fsCalls 9/8  fsBytesRead 4.0k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.prompt          [dist] modules 115/110  depBytes 854k/853k  startFsCalls 142/117  fsCalls 8/7  fsBytesRead 4.0k/3.6k  spawns 1/1  outBytes 258/258  | deps zod 854k
ok   hook.stop            [dist] modules 118/113  depBytes 854k/853k  startFsCalls 142/117  fsCalls 8/8  fsBytesRead 4.0k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.stop.200-goals  [dist] modules 118/113  depBytes 854k/853k  startFsCalls 142/117  fsCalls 208/409  fsBytesRead 310k/307k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   cli.start            [dist] modules 263/254  depBytes 1.27M/1.27M  startFsCalls 142/117  fsCalls 6/6  fsBytesRead 4.0k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet
exit=0
```

### DoD

The card's `dod_command` at ab33c2d1, run in the background: exit 0 in 313 s. The `npm run typecheck` arm runs `check:tree` (212 tests, all pass); the card's files: tests 146, pass 145, fail 0, skipped 1 (`git-min-version.test.ts` acceptance 2 needs a POSIX host, a platform skip of a file this card does not change). Summary, skip and exit lines:

```text
# tests 212
# suites 34
# pass 212
# fail 0
# cancelled 0
# skipped 0
# todo 0
ok 15 - T1-GIT-MIN-VERSION acceptance 2: aidlc doctor --json prints the marked git line second, after node, and exits 0 when git reports 2.43.0 [R2] # SKIP needs a POSIX host
# tests 146
# suites 2
# pass 145
# fail 0
# cancelled 0
# skipped 1
# todo 0
real	5m12.904s
exit=0
```

### RED receipt

Tests at ab33c2d1 (their final state) with `src/probes/git.ts` and `src/review/bench.ts` of the base 2a06126e written over the worktree copies, then restored from HEAD. Command: `node --test tests/infra/temp-checkout.test.ts tests/surface/temp-checkout-once.test.ts`, exit 1. Complete TAP:

```text
TAP version 13
# Subtest: acceptance 1: samePath compares resolved paths, without letter case on Windows [R1]
not ok 1 - acceptance 1: samePath compares resolved paths, without letter case on Windows [R1]
  ---
  duration_ms: 0.7535
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:13:1'
  failureType: 'testCodeFailure'
  error: 'git.samePath is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:14:20)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 2: addTemporaryCheckout runs one detached worktree add and returns what the step returns [R2]
not ok 2 - acceptance 2: addTemporaryCheckout runs one detached worktree add and returns what the step returns [R2]
  ---
  duration_ms: 0.1539
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:19:1'
  failureType: 'testCodeFailure'
  error: 'git.addTemporaryCheckout is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:22:22)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: acceptance 3: removeTemporaryCheckout runs its steps in order and is true only when every step is confirmed [R3] [R4] [R5]
    # Subtest: (a) remove exits 0, deleteDir deletes, the listing omits the checkout: true, no prune
    not ok 1 - (a) remove exits 0, deleteDir deletes, the listing omits the checkout: true, no prune
      ---
      duration_ms: 0.7709
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:49:13'
      failureType: 'testCodeFailure'
      error: 'git.removeTemporaryCheckout is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:68:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:49:13)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
      ...
    # Subtest: (b) remove exits 1, prune exits 0: true
    not ok 2 - (b) remove exits 1, prune exits 0: true
      ---
      duration_ms: 13.6447
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:49:13'
      failureType: 'testCodeFailure'
      error: 'git.removeTemporaryCheckout is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:68:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:49:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: (c) remove and prune exit 1: false
    not ok 3 - (c) remove and prune exit 1: false
      ---
      duration_ms: 0.4088
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:49:13'
      failureType: 'testCodeFailure'
      error: 'git.removeTemporaryCheckout is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:68:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:49:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: (d) remove exits 1, prune returns undefined: false
    not ok 4 - (d) remove exits 1, prune returns undefined: false
      ---
      duration_ms: 0.3508
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:49:13'
      failureType: 'testCodeFailure'
      error: 'git.removeTemporaryCheckout is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:68:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:49:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: (e) the remove step throws, prune exits 0: true
    not ok 5 - (e) the remove step throws, prune exits 0: true
      ---
      duration_ms: 0.4079
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:49:13'
      failureType: 'testCodeFailure'
      error: 'git.removeTemporaryCheckout is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:68:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:49:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: (f) the listing names the checkout: false
    not ok 6 - (f) the listing names the checkout: false
      ---
      duration_ms: 0.4253
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:49:13'
      failureType: 'testCodeFailure'
      error: 'git.removeTemporaryCheckout is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:68:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:49:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: (g) the listing exits 1: false
    not ok 7 - (g) the listing exits 1: false
      ---
      duration_ms: 0.4641
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:49:13'
      failureType: 'testCodeFailure'
      error: 'git.removeTemporaryCheckout is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:68:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:49:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: (h) the listing step throws: false
    not ok 8 - (h) the listing step throws: false
      ---
      duration_ms: 0.43
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:49:13'
      failureType: 'testCodeFailure'
      error: 'git.removeTemporaryCheckout is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:68:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:49:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: (i) deleteDir throws and leaves the holder: false, the listing runs
    not ok 9 - (i) deleteDir throws and leaves the holder: false, the listing runs
      ---
      duration_ms: 0.417
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:49:13'
      failureType: 'testCodeFailure'
      error: 'git.removeTemporaryCheckout is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:68:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:49:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: (j) deleteDir rejects after an awaited timer and leaves the holder: false, the listing runs after the rejection
    not ok 10 - (j) deleteDir rejects after an awaited timer and leaves the holder: false, the listing runs after the rejection
      ---
      duration_ms: 0.3424
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:49:13'
      failureType: 'testCodeFailure'
      error: 'git.removeTemporaryCheckout is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:68:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:49:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: (k) deleteDir deletes after an awaited timer: true
    not ok 11 - (k) deleteDir deletes after an awaited timer: true
      ---
      duration_ms: 0.3013
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:49:13'
      failureType: 'testCodeFailure'
      error: 'git.removeTemporaryCheckout is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:68:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:49:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: (l) deleteDir returns and leaves the holder: false
    not ok 12 - (l) deleteDir returns and leaves the holder: false
      ---
      duration_ms: 0.3096
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:49:13'
      failureType: 'testCodeFailure'
      error: 'git.removeTemporaryCheckout is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:68:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/infra/temp-checkout.test.ts:49:13)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..12
not ok 3 - acceptance 3: removeTemporaryCheckout runs its steps in order and is true only when every step is confirmed [R3] [R4] [R5]
  ---
  duration_ms: 19.7833
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\infra\\temp-checkout.test.ts:47:1'
  failureType: 'subtestsFailed'
  error: '12 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-TEMP-CHECKOUT-BENCH acceptance 4: src/review/bench.ts holds no worktree argv and no samePath definition [R7]
not ok 4 - T0-TEMP-CHECKOUT-BENCH acceptance 4: src/review/bench.ts holds no worktree argv and no samePath definition [R7]
  ---
  duration_ms: 3.4474
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-TEMP-CHECKOUT-BENCH\\tests\\surface\\temp-checkout-once.test.ts:7:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   "'worktree', 'add'",
    +   'const samePath',
    +   "'worktree', 'remove'",
    +   "'worktree', 'prune'",
    +   "'worktree', 'list'"
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: "'worktree', 'add'"
    1: 'const samePath'
    2: "'worktree', 'remove'"
    3: "'worktree', 'prune'"
    4: "'worktree', 'list'"
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TEMP-CHECKOUT-BENCH/tests/surface/temp-checkout-once.test.ts:9:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..4
# tests 16
# suites 0
# pass 0
# fail 16
# cancelled 0
# skipped 0
# todo 0
# duration_ms 285.7662
```
