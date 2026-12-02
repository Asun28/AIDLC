---
id: T0-LOCK-ORDER-TEST
title: "`withLock` takes a rank from the new `LOCK_ORDER`, the goal, card-run, lease and journal sections pass theirs, and a test observer sees each lock with the sections open around it"
status: merged
branch: T0-LOCK-ORDER-TEST
worktree: D:\wt\AIDLC\T0-LOCK-ORDER-TEST
allow_paths:
  - src/state/store.ts
  - src/state/goal-store.ts
  - src/coordination/lease.ts
  - src/state/journal.ts
  - tests/infra/lock-order.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-LOCK-ORDER-TEST.md
  - specs/tasks/T0-LOCK-ORDER-TEST.md
dod_command: npm run typecheck && node --test tests/infra/lock-order.test.ts tests/infra/store.test.ts tests/infra/lock-age.test.ts tests/infra/goal-store.test.ts tests/infra/lease.test.ts tests/infra/journal.test.ts tests/infra/journal-lock.test.ts tests/infra/review-queue-lock-wait.test.ts tests/infra/dead-pid.test.ts tests/scenarios/manifest-lock.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/release-lease.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/state/store.ts` shall export `LOCK_ORDER`, the ranks `goal lease`, `goal record`, `card run`, `card lease` and `journal` in that order.
  - R2. WHEN `setLockObserverForTests` has set an observer, `withLock` shall call it once before its first create of `<file>.lock`, with the file and rank of the section and of each section open in this process, outermost first.
  - R3. WHEN the `body` of a section has returned or thrown, `withLock` shall leave that section out of the open sections it passes to the observer.
  - R4. WHEN `setLockObserverForTests(undefined)` has run, `withLock` shall call no observer.
  - R5. `GoalStore.updateGoal` (`src/state/goal-store.ts:73`) shall take the goal record lock with the rank `goal record`.
  - R6. `GoalStore.updateCardRun` (`src/state/goal-store.ts:119`) shall take the card-run lock with the rank `card run`.
  - R7. `LeaseStore.update` (`src/coordination/lease.ts:48`) shall take the lease lock with the rank `goal lease` for a resource key that starts with `goal:`, `card lease` for one that starts with `card:`, and no rank for any other key.
  - R8. `Journal.append` (`src/state/journal.ts:146`) shall take the journal lock with the rank `journal`.
  - R9. WHEN the base holds `tests/surface/public-surface.txt`, the candidate shall add the names `LOCK_ORDER` and `setLockObserverForTests` to it in ascending code-unit order.
  - R10. `changelog.d/T0-LOCK-ORDER-TEST.md` shall state in one line that the goal, card-run, lease and journal sections pass their rank from `LOCK_ORDER` to `withLock`, which shows each lock and the open sections to a test observer.
acceptance:
  - 1. `tests/infra/lock-order.test.ts`, new, test 1, in a temporary directory where another owner holds `c.lock`. The calls of section Observer calls give the observer, in order, each lock as its file and rank with the files and ranks of the open sections: `a goal lease` with none, `b card run` with `a goal lease`, `c journal` with `a goal lease` and `b card run`, `b -` with none and `a -` with none. [R2] [R3] [R4] [dod arm 2]
  - 2. Same file, test 2. `LOCK_ORDER` equals the five ranks of R1 in that order. [R1] [dod arm 2]
  - 3. In test 2, on a temporary state directory, `updateGoal`, `updateCardRun`, `LeaseStore.update` with the keys `goal:r:g`, `card:r:t0-a` and `env:prod`, and `Journal.append` with a fixed actor give the observer the ranks `goal record`, `card run`, `goal lease`, `card lease`, none and `journal`. [R5] [R6] [R7] [R8] [dod arm 2]
  - 4. RED. The new file reads the store through `import * as store`, so on the base both tests fail on the missing export and not at module link. [dod arm 2]
  - 5. Every test that exists on the base passes with no line changed (reviewer-verified against the diff). [R2] [dod arm 2]
  - 6. WHEN the base holds `tests/surface/public-surface.txt`, the list holds the two names of R9 and `npm run typecheck` runs `tests/surface/public-surface.test.ts` through `check:tree`; WHEN it does not, the candidate creates no such file. [R9] [dod arm 1]
  - 7. The changelog line states R10 (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes. [R10] [dod arm 2]
  - 8. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 147
tdd: true
sweep: "Main af575e7b; `src/state/`, `src/coordination/lease.ts`, `tests/scenarios/_harness.ts`, `tests/infra/` and `docs/ARCHITECTURE.md` are unchanged since 58fc361a. `git grep -n -w -E 'withLock|updateJson' -- src`: `withLock` calls at `src/state/store.ts:250` (inside `updateJson`), `src/state/journal.ts:151` and `src/coordination/review-queue.ts:96`; `updateJson` calls at `src/state/goal-store.ts:74` and `:120`, `src/coordination/lease.ts:49`, `src/audit/manifest.ts:115` and `:161`, `src/delivery/web.ts:143`, `:164` and `:414`, `src/delivery/web-devtools.ts:254`, `:290`, `:335`, `:474` and `:589`. This card ranks goal-store.ts:74 and :120, lease.ts:49 and journal.ts:151; the others stay without a rank. Lease keys (`src/coordination/lease.ts:174-182`): `goal:` and `card:` from `resourceKeys`, `env:` from `resourceKeys.environment` (6 call sites), and `release-attempt:` at `src/loop/release-runner.ts:189`. `src/index.ts:26` re-exports `store.ts`, so `LOCK_ORDER` and `setLockObserverForTests` become package exports; `tests/surface/public-surface.txt` comes with T0-PUBLIC-SURFACE-LIST (todo). Order prose: `src/state/store.ts:211-213`, `src/state/goal-store.ts:70-71`, `src/state/journal.ts:139-141`, `docs/ARCHITECTURE.md:14` and `:231`; `tests/surface/prose.test.ts:386` pins the card-run-then-lease sentence of line 14. Test seams of the same form: `setRenameRetryForTests` (`src/state/store.ts:53`) and `setLockClockForTests` (`:59`)."
forbid: [network, credentials]
non_goals:
  - "the check of the order: the scenario harness that fails a test which takes a ranked lock inside a lock of a later rank, the scratch test of the issue and the doc sentence are the second card, T0-LOCK-ORDER-HARNESS, which keeps every assertion of the four window simulations of section Second card and checks the lock order within each simulated process"
  - "a rank for the review-queue, manifest, web, devtools, environment lease and release-attempt lease locks: the issue leaves them without a rank in the first card"
  - "a change of a lock file name, an owner text, a deadline, a refusal or the lock order; the prose of the order at `src/state/store.ts:211-213`, `src/state/goal-store.ts:70-71`, `src/state/journal.ts:139-141` and `docs/ARCHITECTURE.md:14` and `:231` stays as it is"
  - "an observer in a child process: the setter acts only in the process that calls it, and no environment variable or configuration key turns it on"
hygiene: "Prototype on 58fc361a: `src/` 26 lines, the test file 45 (rechecked on af575e7b); `tsc` clean, `npm run typecheck` 190 of 190, DoD arm 2 141 tests (135 pass, 6 skipped, 0 fail) in 44 s, and `npm run bench -- --check` within every ceiling. RED on the base: test 1 fails on `store.setLockObserverForTests is not a function`, test 2 on `LOCK_ORDER` undefined. Guard sweep, each mutant run with the new file alone, then restored; each fails at least one test: the ranks of the open sections stripped (`held` passed as files only); the rank of the lock itself stripped; the pop only after a return; the observer after the create; the open sections innermost first; `setLockObserverForTests(undefined)` ignored; the push before the create; `goal lease` for every key that is not `card:`; `updateJson` passing only `timeoutMs`. The observer call is optional (`?.`), so with no observer the open sections are not copied; the push and the pop run in every section, the pop in its `finally`. `LeaseStore.update` now passes `within` as undefined when it has none, which `updateJson` reads as absent. `heldLocks` is module state (lesson T1-TEST-CLI-INPROC-2); every section removes its own entry, so no in-process CLI call needs a reset."
doc_sync: none
---

# T0-LOCK-ORDER-TEST

## Deliverable
Each goal lease, goal record, card-run, card lease and journal section names its rank, and a test can see every lock with the sections open around it. With no observer set, `withLock` takes and refuses locks as on the base.

## Why
Issue 550 (audit index 532). Six places state the lock order goal lease, goal record, card run, card lease, journal in prose: `src/state/store.ts:211-213`, `src/state/goal-store.ts:70-71`, `src/state/journal.ts:139-141`, `src/coordination/review-queue.ts:10-12` (the queue lock is not reentrant), and `docs/ARCHITECTURE.md:14` and `:231`. `tests/surface/prose.test.ts:386` pins one sentence. `tests/infra/journal-lock.test.ts:297` checks one nesting: an append inside an append of the same journal. No test checks the order of two different locks. A wrong nesting shows only when two processes wait each other into `LOCKED`.

T0-STORE-LOCK-SECTION (PR 757) and T0-STORE-LOCK-CALLERS (PR 760) made `withLock` (`src/state/store.ts:215`) the one place that takes a lock. `updateJson` (`:249`), `Journal.append` (`src/state/journal.ts:151`) and the review queue (`src/coordination/review-queue.ts:96`) go through it. So one observer in `withLock` sees every lock of a process.

This card is the first of two. The issue estimates 90 lines. With the card sections, the two cards come to about 290 lines, above the 150-line limit for a card that changes `src/`. This card holds every change under `src/`. The second card changes no file under `src/` (section Second card).

## Observer calls
Test 1 makes these calls in order, with the observer set (item 1):
1. `withLock(a)` of rank `goal lease` around `withLock(b)` of rank `card run` around `withLock(c)` of rank `journal` with `timeoutMs` 20, which refuses with `LOCKED`.
2. `withLock(b)` with no rank, whose `body` throws.
3. `withLock(a)` with no rank, whose `body` calls `setLockObserverForTests(undefined)`.
4. `withLock(b)` with no rank, which the observer does not see.

## Second card
T0-LOCK-ORDER-HARNESS. `tests/scenarios/_harness.ts` sets an observer at import and registers an `afterEach` that fails a test which took a ranked lock while it held a lock of a later rank. A child test run takes the journal lock and then a card-run lock and fails (the scratch test of the issue). `docs/ARCHITECTURE.md:14` states the check.

A prototype of that check ran the scenario suite on 58fc361a: 2209 tests, 4 failures, all on the check, in 620 s. Each failure is a test that runs another window's command in-process inside an open section: `tests/scenarios/card-contract-gate.test.ts:436`, `tests/scenarios/goal-update.test.ts:419`, `tests/scenarios/t0-flow.test.ts:3041` and `tests/scenarios/two-windows.test.ts:1116`. No production path nests out of order. The second card therefore also needs a harness helper that runs such a call as another process's, and changes those four test files. The helper judges the locks of the simulated command against the sections that command opens, not against the caller's, so the order is still checked within each simulated process. Each of the four tests keeps every assertion it has on the base.

## Budget
Added plus deleted lines of the lane, with the sections the lane adds to this file.

| Part | Lines |
|---|---|
| `src/state/store.ts` | 18 |
| `src/state/goal-store.ts` | 4 |
| `src/coordination/lease.ts` | 2 |
| `src/state/journal.ts` | 2 |
| `tests/infra/lock-order.test.ts` | 45 |
| Changelog fragment | 1 |
| `tests/surface/public-surface.txt`, only when the base holds it | 2 |
| `## PR summary` | 42 |
| `## Attempt evidence` | 31 |
| Total | 147 |

The first five rows are the counts of the prototype that `hygiene` describes. The PR summary has no blank line inside: `## PR summary`, then each of the nine headings, each sentence and each `PR-TEMPLATE.md` label on its own line, and one blank line after. The Attempt evidence holds: its heading and a blank line (2), the attempt line (1), one fence with a label line (3), the raw TAP summaries of the RED run, DoD arm 1 and DoD arm 2 with all five lines each (15), the raw `git diff --numstat` of the candidate (7), a blank line (1), the items each run proves in one line (1) and the guard sweep in one line (1).

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/lock-order.test.ts tests/infra/store.test.ts tests/infra/lock-age.test.ts tests/infra/goal-store.test.ts tests/infra/lease.test.ts tests/infra/journal.test.ts tests/infra/journal-lock.test.ts tests/infra/review-queue-lock-wait.test.ts tests/infra/dead-pid.test.ts tests/scenarios/manifest-lock.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/release-lease.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the two new tests pass, and every test that exists on the base passes with no line changed.

## PR summary
### What
`withLock` takes an optional rank from the new `LOCK_ORDER` export.
The goal record, card-run, goal lease, card lease and journal sections pass their rank.
A test sets an observer with `setLockObserverForTests` and sees each lock with the sections open around it.
### Why / Intent
Issue 550. Six places state the lock order in prose, and no test checks the order of two different locks.
This card adds the ranks and the observer. T0-LOCK-ORDER-HARNESS adds the check in the scenario harness.
### How / Behaviour
Before its first create, `withLock` calls the observer with the lock and a copy of the open sections, outermost first.
A section enters the open list after its create succeeds and leaves it in the `finally` of its body.
`LeaseStore.update` derives the rank from the key prefix `goal:` or `card:`; other keys get no rank.
### System impact
With no observer set, `withLock` takes, refuses and releases each lock as on the base.
CLI/API/state compatibility: the package gains `LOCK_ORDER`, `setLockObserverForTests` and the type `HeldLock`. No command, record or lock file changes.
Performance and resource lifetime: each section pushes and pops one entry; the bench counts are identical to the base.
Concurrency and locking: the lock names, owner texts, deadlines and order do not change. The open list is per process.
### Security
Permissions and trust boundaries: Not applicable: no boundary changes.
Untrusted input: Not applicable: only a test call sets the observer, and no variable or key turns it on.
Secrets and personal data: Not applicable: the observer receives file paths and ranks only.
Dependency changes: Not applicable: no package changes.
### Tests and review
`tests/infra/lock-order.test.ts` checks the observer calls of the card's Observer calls section, `LOCK_ORDER` and each rank.
Failure cases: a refused lock, a body that throws, and an observer removed inside a section.
Evidence and verification limits: the DoD and every test file that imports the four changed modules passed on Windows with Node 22. CI runs the full suite and the build.
### Risk
Low. The ranks are data, and the observer call is skipped when no observer is set.
Failure and detection: a wrong rank or open list fails `lock-order.test.ts`. The guard sweep in Attempt evidence shows each one.
Rollback and state recovery: revert the commit. The change leaves no state.
### Ownership
Card T0-LOCK-ORDER-TEST, goal g-20261202110517-f24112, issue 550.
### Docs
Not applicable: the card sets `doc_sync: none` and keeps the order prose. The changelog fragment records the change.

## Attempt evidence

Attempt 1 on Windows, Node 22. RED commit 3d10cb73, GREEN commit 65cc40c2, base 17b2cbd5.
RED `node --test tests/infra/lock-order.test.ts` on 3d10cb73; DoD on 65cc40c2, exit 0: arm 1 `npm run typecheck`, arm 2 the fifteen files; then `git diff --numstat 17b2cbd5 HEAD`:
```
# tests 2
# pass 0
# fail 2
# skipped 0
# duration_ms 300.6751
# tests 190
# pass 190
# fail 0
# skipped 0
# duration_ms 7569.7149
# tests 152
# pass 146
# fail 0
# skipped 6
# duration_ms 38364.335
1	0	changelog.d/T0-LOCK-ORDER-TEST.md
67	0	specs/tasks/T0-LOCK-ORDER-TEST.md
1	1	src/coordination/lease.ts
2	2	src/state/goal-store.ts
1	1	src/state/journal.ts
16	2	src/state/store.ts
45	0	tests/infra/lock-order.test.ts
```

Items: RED fails test 1 on `store.setLockObserverForTests is not a function` and test 2 on `LOCK_ORDER` undefined (item 4); arm 1 proves 6 (no `public-surface.txt` on the base, none created) and 8; arm 2 proves 1, 2, 3 and 7; item 5: numstat changes no base test file, and the 73 test files that import the four changed modules ran 1741 tests, 1717 pass, 0 fail, 24 skipped; `npm run build && npm run bench -- --check` prints the same counts on 17b2cbd5 and 65cc40c2.
Guard sweep, each mutant with `lock-order.test.ts` alone, then restored, every one exit 1: open-section ranks stripped (test 1); own rank stripped (1, 2); pop only after a return (1); observer after the create (1); open sections innermost first (1); `setLockObserverForTests(undefined)` ignored (1); push before the create (1); `goal lease` for every key not `card:` (2); `card lease` for every key not `goal:` (2); `updateJson` passing only `timeoutMs` (2). equivalent: `goal:` or `card:` loosened to `goal` or `card`, since `resourceKeys` (`src/coordination/lease.ts:173-181`) and `release-attempt:` give no key that starts with `goal` or `card` without the colon.
