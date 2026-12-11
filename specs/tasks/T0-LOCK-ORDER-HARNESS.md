---
id: T0-LOCK-ORDER-HARNESS
title: "The scenario harness fails a test that takes a ranked lock while it holds a lock of a later rank, and `asAnotherProcess` runs another window's call with its own open sections"
status: merged
branch: T0-LOCK-ORDER-HARNESS
worktree: D:\wt\AIDLC\T0-LOCK-ORDER-HARNESS
allow_paths:
  - tests/scenarios/_harness.ts
  - tests/scenarios/lock-order-harness.test.ts
  - tests/scenarios/lock-order-harness.child.ts
  - tests/scenarios/card-contract-gate.test.ts
  - tests/scenarios/goal-update.test.ts
  - tests/scenarios/t0-flow.test.ts
  - tests/scenarios/two-windows.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-LOCK-ORDER-HARNESS.md
  - specs/tasks/T0-LOCK-ORDER-HARNESS.md
dod_command: npm run typecheck && node --test tests/scenarios/lock-order-harness.test.ts tests/infra/lock-order.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/two-windows.test.ts tests/surface/harness-deps.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. While a test runs in a process that imported `tests/scenarios/_harness.ts`, the harness shall record each ranked lock that the process attempts to acquire while it holds a lock of a later rank in `LOCK_ORDER`.
  - R2. When a test has finished with a lock recorded under R1, the harness shall fail that test with a message that names the rank attempted and the later rank held, and clear the record.
  - R3. The harness shall judge no pair of an attempted lock and a held lock in which either has no rank or both have the same rank.
  - R4. While `asAnotherProcess(body)` runs `body`, the harness shall judge each lock that `body` attempts only against the sections that `body` opened.
  - R5. When `body` has returned or thrown, the harness shall judge each later lock against the open sections of the caller of `asAnotherProcess`.
  - R6. The four tests that run another window's call inside an open section shall run that call through `asAnotherProcess` and keep every assertion they have on the base.
  - R7. `docs/ARCHITECTURE.md`, `src/state/` paragraph, shall state (a) that the scenario harness fails a test that attempts a ranked lock inside a lock of a later rank, and (b) that `asAnotherProcess` judges a simulated window apart.
  - R8. `changelog.d/T0-LOCK-ORDER-HARNESS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/lock-order-harness.test.ts`, new, runs `tests/scenarios/lock-order-harness.child.ts` in a child `node --test` with the TAP reporter. Child test 1 attempts a card-run lock (`GoalStore.updateCardRun`) inside a section of rank `journal` and is `not ok`, naming `card run` and `journal`. RED on the base harness. [R1] [R2] [dod arm 2]
  - 2. Same run. Child test 2, run after test 1, takes the same two locks in order, card run outside journal, and is `ok`, so R2 cleared the record. [R1] [R2] [dod arm 2]
  - 3. Same run. Child test 3 takes an unranked lock and a `journal` lock of another file inside a section of rank `journal` and is `ok`. Child test 4 nests journal, then an unranked lock, then a card-run lock and is `not ok`. [R1] [R3] [dod arm 2]
  - 4. Same run. Child test 5 runs the card-run section of test 1 through `asAnotherProcess` inside the journal section and is `ok`. Child test 6 runs both sections of test 1 inside `asAnotherProcess` and is `not ok`, naming both ranks. [R4] [dod arm 2]
  - 5. Same run. Child tests 7 and 8, inside a journal section, call `asAnotherProcess` with a `body` that throws (7) or returns (8), then attempt a card-run lock. Both are `not ok`, naming both ranks. [R5] [dod arm 2]
  - 6. `card-contract-gate.test.ts` (`amendBudget`, :436), `goal-update.test.ts` (:419), `t0-flow.test.ts` (:3044) and `two-windows.test.ts` (:1116) pass, each with its injected call wrapped and no assertion changed. With any one wrap removed, that test fails on R2. [R6] [dod arm 2]
  - 7. `tests/infra/lock-order.test.ts` and `tests/surface/harness-deps.test.ts` pass with no line changed. [R1] [dod arm 2]
  - 8. CI on the candidate head passes the full suite, with the check on in every test process that imports the harness. Attempt evidence names the run and the head SHA. [R1] [R2] [R6]
  - 9. Doc text (reviewer-verified against the diff). `docs/ARCHITECTURE.md` makes statements (a) and (b) of R7. [R7]
  - 10. `tests/surface/changelog-fragments.test.ts` passes with the fragment of R8. [R8] [dod arm 2]
  - 11. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 125
tdd: true
diagnosis:
  root_cause: "No test judges the lock order. T0-LOCK-ORDER-TEST (PR 762) added `LOCK_ORDER`, the ranks and `setLockObserverForTests` (src/state/store.ts:71-79), and left the check to this card (its non_goals). The order stays prose at src/state/store.ts:228-230, src/state/goal-store.ts:70-71, src/state/journal.ts:139-141 and docs/ARCHITECTURE.md:14."
  same_class: "A probe on main 5873c75e set an observer through `node --import` and ran all 126 files of tests/scenarios/ (325 s, all pass) and the 13 other files that import the harness. Four nestings out of order, all test injections of another window inside an open section: card-contract-gate.test.ts:436 (card run inside card lease, from :484), goal-update.test.ts:419 (goal record inside journal), t0-flow.test.ts:3044 (card run inside card lease) and two-windows.test.ts:1116 (card lease inside journal, from :581). No production path nests out of order."
sweep: "Main 5873c75e. `git grep -l _harness -- tests`: 124 files under tests/scenarios/, plus tests/infra cli-inprocess, dod-shell, github-ship, review-queue-key and tests/surface continue-act-checks, enum-once, harness-deps, incident, lesson-retired, manifest-read, mutants, pre-review, removed-surface. `git grep -l setLockObserverForTests -- tests`: lease, lock-order, orch-ledger, orch-ledger-life, orch-ledger-verdict (tests/infra) and orch-cli (tests/surface); none imports the harness, so no test replaces the harness observer. A module-level `afterEach` of an imported file fails top-level and `describe`-nested tests (checked with node 22.23.1). Order prose: src/state/store.ts:228-230, src/state/goal-store.ts:70-71, src/state/journal.ts:139-141, src/coordination/review-queue.ts:10-13, docs/ARCHITECTURE.md:14. tests/surface/prose.test.ts:386 pins the card-run-then-lease sentence of line 14, which stays unchanged; the sentence `Nested sections take the goal lease lock, ...` has no pin under tests/. Child-file pattern: tests/surface/reviewer-env.child.ts. Open cards that list `tests/scenarios/_harness.ts`: T0-ARC-EXTERN-DEP and T1-REVIEW-FOLLOWUP-ISSUE; both also list docs/ARCHITECTURE.md, and T1-REVIEW-FOLLOWUP-ISSUE lists t0-flow.test.ts."
forbid: [network, credentials]
non_goals:
  - "a change under src/: the ranks, `withLock` and the observer stay as T0-LOCK-ORDER-TEST left them"
  - "a rank for the review-queue, manifest, web, devtools, environment lease and release-attempt locks: they stay unranked and unjudged (R3)"
  - "two nested locks of the same rank, such as two card runs: not judged (R3)"
  - "a check in tests that do not import the harness, and in child processes a test spawns: the observer acts in the importing process only"
  - "a test that sets its own observer: none imports the harness today; such a test replaces the harness observer while it runs"
  - "running the full scenario suite in the DoD: CI runs it on every candidate"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md. The DoD took 72 s on main, below the 540 s attempt limit; fault-points.test.ts stays out (T0-LEASE-RELEASED-DIR, T1-INSTALL-GIT-DEP). The RED receipt is the complete TAP, with TEMP and TMP in a lane scratch directory outside the user profile (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Test lines are budgeted per child test (T0-GRACE-STORED-GE). RED on the base: child tests 1 and 4 are `ok`. Tests 5 to 8 fail on the missing `asAnotherProcess`, which a namespace import reads at call time. Guard sweep, each mutant restored after: no judgement; `>=` for `>`; innermost held lock only; no clear; no frame; no frame restore after a throw; each of the four wraps removed. Each must fail an acceptance item. No file of the verify-card-run-writes coverage record changes. fault-points.test.ts imports the harness, had no violation in the probe, and runs in CI. No file under src/hooks, .claude or templates/claude changes, so no mirror applies."
doc_sync: docs/ARCHITECTURE.md
---

# T0-LOCK-ORDER-HARNESS

From issue 550 (audit index 532). Second card of two; T0-LOCK-ORDER-TEST (PR 762) added the ranks and the observer.

## Deliverable
A test that imports the scenario harness fails when it nests a ranked lock inside a lock of a later rank. A wrong nesting then fails in CI. Today it shows only when two processes wait each other into `LOCKED`.

## Design
`tests/scenarios/_harness.ts` sets an observer with `setLockObserverForTests` at import. The observer runs once per `withLock` call, before its first create. A module-level `afterEach` applies R2.

`asAnotherProcess(body)` opens a frame. The frame starts at the number of open sections that the first lock inside `body` sees. A `finally` closes the frame. Frames nest.

The four tests of R6 simulate another window in the same process. Without a frame, the check reads that window's locks as nested in the caller's sections.

The parent test reads the TAP lines of a child `node --test` run, the only way to observe that a test fails.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/lock-order-harness.test.ts tests/infra/lock-order.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/two-windows.test.ts tests/surface/harness-deps.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the child run reports tests 1, 4, 6, 7 and 8 `not ok` with both ranks named and tests 2, 3 and 5 `ok`; the four wrapped tests and every other DoD test pass.

## Budget
| Part | Lines |
|---|---|
| `tests/scenarios/_harness.ts` | 25 |
| `tests/scenarios/lock-order-harness.child.ts` | 40 |
| `tests/scenarios/lock-order-harness.test.ts` | 25 |
| The four wrapped tests, with their imports | 16 |
| `docs/ARCHITECTURE.md` | 2 |
| Changelog fragment | 1 |
| Margin | 16 |
