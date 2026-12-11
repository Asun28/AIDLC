---
id: T0-INTAKE-LOCK
title: "`aidlc goal new` runs its busy-card scan and its goal, lease and journal writes in one section of a repository intake lock, ranked first in `LOCK_ORDER`"
status: merged
branch: T0-INTAKE-LOCK
worktree: D:\wt\AIDLC\T0-INTAKE-LOCK
allow_paths:
  - src/loop/controller.ts
  - src/state/store.ts
  - tests/scenarios/goal-card-busy.test.ts
  - tests/infra/lock-order.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-INTAKE-LOCK.md
  - specs/tasks/T0-INTAKE-LOCK.md
dod_command: npm run typecheck && node --test tests/scenarios/goal-card-busy.test.ts tests/infra/lock-order.test.ts tests/scenarios/lock-order-harness.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/goal-merged-card.test.ts tests/infra/lock-age.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/surface/prose.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `createGoal` shall run its busy-card scan, its goal lease claim, its goal write and its `GOAL_CREATED` and `GOAL_ROUTED` appends in one `withLock` section on the record path `<state>/goals/intake` (the intake lock, file `goals/intake.lock`).
  - R2. `createGoal` shall load the card registry before it takes the intake lock.
  - R3. `LOCK_ORDER` in `src/state/store.ts` shall hold the rank `intake` before `goal lease`, and the section of R1 shall pass that rank.
  - R4. Every `createGoal` call shall take the intake lock, a request with no card and a `card-amendment` request included.
  - R5. The busy-card refusal of cards T0-INTAKE-BUSY-CARD-HELD and T0-INTAKE-BUSY-CARD-MERGED shall be decided on the goals and card runs read inside the section of R1, with its text unchanged.
  - R6. WHEN the intake lock stays held past the store's lock deadline, `createGoal` shall throw the `StoreError` `LOCKED` of the record path of R1 and write no goal, lease or journal record.
  - R7. In `docs/ARCHITECTURE.md`, the sentence starting `Nested sections take the goal lease lock` shall name the intake lock first. The paragraph starting `` `createGoal` refuses a card `` shall state (a) R1 and (b) that two concurrent busy-checked intakes of one card create at most one goal.
  - R8. The `docs/OPERATIONS.md` paragraph starting `Intake refuses a card that an open goal lists` shall state that a `goal new` finding the intake lock held (a) waits up to 2 s, then scans; (b) fails with `LOCKED`, writing nothing, if the lock stays held.
  - R9. The comment of `withLock` in `src/state/store.ts` shall name the intake lock first in the nested lock order.
  - R10. `changelog.d/T0-INTAKE-LOCK.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/goal-card-busy.test.ts`, new test `T0-INTAKE-LOCK acceptance 1`. The registry holds `T0-A`, and no goal exists. A `GoalController` on `fx.deps` uses a `GoalStore` subclass. Its first `listGoals` call reads the goals, runs `fx.controller.createGoal(FIX, { cards: ['T0-A'] })` as `actorB` inside `asAnotherProcess`, keeps the result or error, and returns its own read. That controller's `createGoal(FIX, { cards: ['T0-A'] })` as `actorA` returns goal G. The inner call threw a `StoreError` with `code` `LOCKED` and `file` `path.join(fx.paths.goals, 'intake')`. `fx.store.listGoals()` holds G only. The journal and lease directories hold the files of G only. Then `fx.controller.createGoal(FIX, { cards: ['T0-A'] })` as `actorB` throws exactly the held text naming G. RED on main: the inner call returns a second goal, so two goals list `T0-A`. [R1] [R5] [R6] [dod arm 2]
  - 2. Same file, test `T0-INTAKE-LOCK acceptance 2`. The test creates `goals/intake.lock` with `createExclusive` and the owner text `pid=1 at=2020-01-01T00:00:00.000Z nonce=held`. Three requests each throw a `StoreError` with `code` `LOCKED` and the `file` of item 1: `NO_CARD`, `FIX` with `{ cards: ['T0-A'] }`, and the card-text amendment `reword the card text of T0-A`. The goals, journal and lease snapshots of `assertRefused` stay unchanged. `interruptedWritesReport(fx.paths)` holds one entry that starts with `"goals/intake.lock": lock,`. RED on main: each call creates a goal. [R4] [R6] [dod arm 2]
  - 3. `tests/infra/lock-order.test.ts`. The `LOCK_ORDER` assertion (`:36`) of the test `LOCK_ORDER holds the five ranks` expects `['intake', 'goal lease', 'goal record', 'card run', 'card lease', 'journal']`. That test's name says six ranks. These are the two existing test lines the card changes. A new test runs `createGoal` of a request with no card inside `observed`. Its `GoalController` uses a temporary state directory and a registry loader over an empty cards directory. The observed ranks are `intake`, `goal lease`, `goal record`, `journal` and `journal`, in that order. The first lock has no open section; every later lock has the intake section outermost. The registry loader runs once and finds no `goals/intake.lock`. RED on main: five ranks, and no intake lock. [R2] [R3] [R4] [dod arm 2]
  - 4. Every other test of the DoD files that exists on main passes with no line changed. Among them are the busy-card acceptance tests of T0-INTAKE-BUSY-CARD-HELD and -MERGED. [R5] [dod arm 2]
  - 5. RED receipt: the complete raw TAP of the tests of items 1 to 3, from a run with `--test-name-pattern`. That run uses the base `src/` files written over the candidate files, which are then restored. [R1] [R3] [R6]
  - 6. Guard sweep in the attempt evidence. Each row is one edit, run alone against the DoD files, then restored. G1: the scan runs before the section, the writes inside it, no second scan; fails item 1. G2: no rank passed; fails item 3. G3: the lock taken only for a request with cards; fails items 2 and 3. G4: the registry loaded inside the section; fails item 3. G5: the lock skipped for a `card-amendment` request; fails item 2. [R1] [R2] [R3] [R4] [dod arm 2]
  - 7. Reviewer-verified against the diff: `docs/ARCHITECTURE.md` makes R7 (a) and (b) and names the intake lock first. `docs/OPERATIONS.md` makes R8 (a) and (b) in the named paragraph. Its Sessions section stays unchanged. The `withLock` comment makes R9. `node --test tests/surface/prose.test.ts tests/surface/doc-claims.test.ts` passes. [R7] [R8] [R9]
  - 8. `node --test tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R10]
depends_on: [T0-INTAKE-BUSY-CARD-MERGED]
budget: 85
tdd: true
sweep: "Main 6661af15. `git grep -n -E 'createGoal[(]|LOCK_ORDER|withLock[(]|interruptedWritesReport' -- src tests`. `createGoal` (`src/loop/controller.ts:171`) has one production caller, `src/cli/main.ts:520`; `createGoalInScope` loads the registry first (`:177`), scans holders at `:195-203`, claims the lease at `:255` and saves the goal with its two appends at `:258-262`. `LOCK_ORDER` is `src/state/store.ts:71`; its one test pin is `tests/infra/lock-order.test.ts:36`, and `tests/scenarios/_harness.ts:30` ranks by index. Lock-watching tests: `goal-update.test.ts:335` (no `createGoal` inside its logged acts), `journal-lock-refusal.test.ts:41` (journal locks only), `two-windows.test.ts:599` (one named lock). `registry-per-call.test.ts:97` pins one registry load per `createGoal`. `interruptedWritesReport` (`store.ts:402`) scans `goals/`; `listJsonFiles` (`:386`) and `GoalStore.recover` (`src/state/goal-store.ts:151`) skip `.lock` names. Docs: `docs/ARCHITECTURE.md:14` and `:56`, `docs/OPERATIONS.md:139`; `:356` (the goal record lock inside the goal lease lock) stays true. Bench journeys run no `goal new`. Open cards on `controller.ts`: T0-RELEASE-DEADLINE-EXTEND and T0-RELEASE-RESULT-RAW-REFUSE, on release paths."
forbid: [network, a new file under src/, a timeout option, a flag or environment variable that skips the lock, deleting or weakening an existing test]
non_goals:
  - "a card added to a goal by `cards-projected`, `aidlc goal amend`, `goal repair` or `goal resume`: intake only, as in T0-INTAKE-BUSY-CARD-HELD"
  - "a wait longer than the store's 2 s lock deadline, or a timeout option"
  - "a second busy-card scan outside the lock"
  - "removing a stale intake lock: `withLock` refuses it as any lock, and `aidlc doctor` names it"
  - "the Sessions section of `docs/OPERATIONS.md` (its byte limit in `tests/surface/prose.test.ts`)"
  - "`aidlc orch claim`, which already gives each card to one lane"
hygiene: "Lessons checked on 2026-12-09: the RED receipt is the complete raw TAP of a run of only the named tests (T0-INTAKE-ROUTE-FACTS, T0-SWEEP3-METHODS); never loosen an assertion this card adds (T0-INTAKE-TARGET-2). Comments count in the budget. The journal appends stay inside the intake section, after the goal lease and goal record ranks. Item 1 waits out one 2 s lock deadline and item 2 three. The record path `goals/intake` is never written, so no reader of `goals/` sees a new JSON file."
---

# T0-INTAKE-LOCK

From issue 904 (R3 decision 2 on candidate b9a25160 of T0-INTAKE-BUSY-CARD-HELD, finding F1, deferred by the owner on 2026-12-08).

## Deliverable
Two `aidlc goal new` calls for one card at the same moment create at most one goal, unless the busy-card check exempts the request (a card-text amendment). The second call waits up to 2 s for the intake lock. It then scans and gives the busy-card refusal, or fails with `LOCKED` and writes nothing.

## Design
`createGoal` loads the registry in its registry scope, then calls `createGoalInScope` inside `withLock(path.join(this.paths.goals, 'intake'), ..., { rank: 'intake' })`. `controller.ts` already imports `StoreError` from `src/state/store.ts`, so `withLock` joins that import. No line of `createGoalInScope` moves. The section also holds the routing and the board write, which take no lock.

The record path `goals/intake` is never written. Its lock file sits in `goals/`, which `interruptedWritesReport` scans for stale locks, while `listJsonFiles` reads `.json` names only and `GoalStore.recover` removes `.tmp-` names only.

The lock is not reentrant. A second intake in the same process fails like one in another process.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/goal-card-busy.test.ts tests/infra/lock-order.test.ts tests/scenarios/lock-order-harness.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/goal-merged-card.test.ts tests/infra/lock-age.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/surface/prose.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the tests of items 1 to 3 fail on main and pass after; every other test of the DoD files passes with no line changed.

## Budget
| Part | Lines |
|---|---|
| `src/loop/controller.ts` | 4 |
| `src/state/store.ts` (`LOCK_ORDER`, `withLock` comment) | 6 |
| `tests/scenarios/goal-card-busy.test.ts` | 38 |
| `tests/infra/lock-order.test.ts` | 16 |
| `docs/ARCHITECTURE.md`, `docs/OPERATIONS.md` | 6 |
| Changelog fragment | 1 |
| Margin | 14 |
