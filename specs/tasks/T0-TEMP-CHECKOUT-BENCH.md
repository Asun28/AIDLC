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
