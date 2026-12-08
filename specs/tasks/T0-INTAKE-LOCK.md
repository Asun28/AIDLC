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

## PR summary

### What
`aidlc goal new` now scans for busy cards and writes its goal, lease and journal records inside one intake lock. Two intakes of one card at the same moment create at most one goal.

### Why / Intent
Issue 904 (R3 finding F1 of T0-INTAKE-BUSY-CARD-HELD): the busy-card scan and the writes ran with no shared lock. Two concurrent intakes could both pass the scan and both create a goal. A second scan outside the lock was not taken: it still leaves a gap.

### How / Behaviour
`createGoal` in `src/loop/controller.ts` loads the card registry, then runs the whole intake inside `withLock` on the record path `goals/intake`. `LOCK_ORDER` in `src/state/store.ts` gets the new first rank `intake`. Read `src/state/store.ts`, then `src/loop/controller.ts`, then the two test files.

### System impact
Every `goal new` now takes the lock file `goals/intake.lock` for the length of the intake.
CLI/API/state compatibility: no command, option, exit code or configuration key changes. The record path `goals/intake` is never written, so no reader of `goals/` sees a new record.
Performance and resource lifetime: one lock file is created and removed per intake. A second intake waits up to the store's 2 s lock deadline.
Concurrency and locking: the intake lock is outermost, before the goal lease, goal record and journal locks. A second intake that finds the lock held waits, then scans, or fails with `LOCKED` and writes nothing. An interrupted intake leaves a lock that `aidlc doctor` names.

### Security
Permissions and trust boundaries: Not applicable: no new path, command or permission.
Untrusted input: Not applicable: the lock path is fixed; no new input is read.
Secrets and personal data: Not applicable: the lock owner text holds a process id, a time and a nonce only.
Dependency changes: Not applicable: no package changes.

### Tests and review
`T0-INTAKE-LOCK acceptance 1` runs a second intake of a card inside the first intake's scan and proves it fails with `LOCKED` and writes nothing. `T0-INTAKE-LOCK acceptance 2` proves a held lock refuses a request with no card, with a card and a card-text amendment. `T0-INTAKE-LOCK acceptance 3` proves the lock order and one registry load before the lock.
Failure cases: a lock held during the scan, a stale lock held past the deadline, and the three request kinds have tests.
Evidence and verification limits: the DoD passed on Windows 11, Node v22.23.1; the full suite and the build run in CI only.

### Risk
Low: the change wraps one existing function in an existing lock primitive.
Failure and detection: a stale `goals/intake.lock` makes every `goal new` fail with `LOCKED`, naming the lock file and its process; `aidlc doctor` lists it.
Rollback and state recovery: revert the commit. Remove a stale `goals/intake.lock` by hand after you confirm its process is gone.

### Ownership
Card T0-INTAKE-LOCK, goal g-20261208195014-e0c809, issue 904.

### Docs
`docs/ARCHITECTURE.md` (lock order sentence and the intake paragraph), `docs/OPERATIONS.md` (the intake refusal paragraph) and `changelog.d/T0-INTAKE-LOCK.md`.

## Attempt evidence

Attempt 1. RED commit 71bea54c adds the tests of items 1 to 3 on base 9719eff3 with no `src/` change. The RED run below used the base `src/loop/controller.ts` and `src/state/store.ts` written over the candidate files, then restored. Item 1 fails because the inner intake returns a second goal. Item 2 fails with `Missing expected exception.`. Item 3 fails because the base has five ranks and no intake lock.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-INTAKE-LOCK acceptance 1` | fail on base, pass after |
| 2 | `T0-INTAKE-LOCK acceptance 2` | fail on base, pass after |
| 3 | `LOCK_ORDER holds the six ranks` and `T0-INTAKE-LOCK acceptance 3` | fail on base, pass after |
| 4 | DoD files: every other test unchanged and passing, the busy-card tests of HELD and MERGED included | pass |
| 5 | RED TAP below | recorded |
| 6 | Guard sweep below | each row fails its item |
| 7 | Diff of `docs/ARCHITECTURE.md`, `docs/OPERATIONS.md` (Running a goal, not Sessions) and the `withLock` comment; `prose.test.ts`, `doc-claims.test.ts` in the DoD | pass, reviewer |
| 8 | `changelog-fragments.test.ts` in the DoD | pass, reviewer |

Budget: 85 added plus deleted lines outside this card file, the card budget: controller 8, store 4, busy test 40, lock-order test 26, docs 6, changelog 1.

Guard sweep (each edit alone in `src/loop/controller.ts`, run against the DoD test files, then restored):

| Row | Edit | Failing tests |
|---|---|---|
| G1 | scan before the section, claim and writes inside it, no second scan | acceptance 1 |
| G2 | no rank passed to `withLock` | acceptance 3 |
| G3 | lock taken only when `options.cards` is non-empty | acceptance 2, acceptance 3 |
| G4 | registry load before the lock removed (loaded inside the section) | acceptance 3 |
| G5 | lock skipped for a request routed as `card-amendment` | acceptance 2 |

DoD run:

```text
$ npm run typecheck && node --test <the 13 DoD files>
> aidlc@0.2.0 typecheck
> tsc -p tsconfig.test.json --noEmit && npm run check:tree
> aidlc@0.2.0 check:tree
> node --test tests/core/goal-finished.test.ts tests/core/parse-guard.test.ts tests/core/verdict-binding.test.ts tests/infra/goal-update.test.ts tests/infra/update-json.test.ts tests/surface/check-tree.test.ts tests/surface/claude-md-dupes.test.ts tests/surface/claude-md-size.test.ts tests/surface/continue-act-checks.test.ts tests/surface/convention-checks.test.ts tests/surface/export-importers.test.ts tests/surface/fix-task-path.test.ts tests/surface/gate-line-once.test.ts tests/surface/harness-deps.test.ts tests/surface/layers.test.ts tests/surface/lease-ttl-once.test.ts tests/surface/ledger-open-sets.test.ts tests/surface/mirror.test.ts tests/surface/module-map.test.ts tests/surface/path-match-core.test.ts tests/surface/prompt-transport.test.ts tests/surface/prose.test.ts tests/surface/public-surface.test.ts tests/surface/read-error-code-once.test.ts tests/surface/readme.test.ts tests/surface/review-allowance-literals.test.ts tests/surface/review-ids-once.test.ts tests/surface/review-reasons-once.test.ts tests/surface/route-reasons-once.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/temp-checkout-once.test.ts tests/surface/test-audit.test.ts tests/surface/test-git-helper.test.ts tests/surface/test-temp.test.ts tests/surface/worktree-path-once.test.ts
... (check:tree TAP)
# tests 267
# suites 34
# pass 267
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 13457.6971
... (DoD test files TAP)
# tests 181
# suites 11
# pass 181
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 26830.3822
exit code 0
```

RED TAP of items 1 to 3:

```text
TAP version 13
# Subtest: LOCK_ORDER holds the six ranks; the goal, card-run, lease and journal sections take theirs, and a lease of another kind none [R1] [R5] [R6] [R7] [R8]
not ok 1 - LOCK_ORDER holds the six ranks; the goal, card-run, lease and journal sections take theirs, and a lease of another kind none [R1] [R5] [R6] [R7] [R8]
  ---
  duration_ms: 2.4484
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-INTAKE-LOCK\\tests\\infra\\lock-order.test.ts:39:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    -   'intake',
        'goal lease',
        'goal record',
        'card run',
        'card lease',
        'journal'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'intake'
    1: 'goal lease'
    2: 'goal record'
    3: 'card run'
    4: 'card lease'
    5: 'journal'
  actual:
    0: 'goal lease'
    1: 'goal record'
    2: 'card run'
    3: 'card lease'
    4: 'journal'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-LOCK/tests/infra/lock-order.test.ts:40:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-INTAKE-LOCK acceptance 3: createGoal loads the registry, then takes the intake lock outermost around its goal lease, goal record and journal locks [R2] [R3] [R4]
not ok 2 - T0-INTAKE-LOCK acceptance 3: createGoal loads the registry, then takes the intake lock outermost around its goal lease, goal record and journal locks [R2] [R3] [R4]
  ---
  duration_ms: 71.0058
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-INTAKE-LOCK\\tests\\infra\\lock-order.test.ts:51:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    -   'intake',
        'goal lease',
        'goal record',
        'journal',
        'journal'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'intake'
    1: 'goal lease'
    2: 'goal record'
    3: 'journal'
    4: 'journal'
  actual:
    0: 'goal lease'
    1: 'goal record'
    2: 'journal'
    3: 'journal'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-LOCK/tests/infra/lock-order.test.ts:60:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: T0-INTAKE-LOCK acceptance 1: a second intake of the card during the first one waits, fails with LOCKED and writes nothing [R1] [R5] [R6]
not ok 3 - T0-INTAKE-LOCK acceptance 1: a second intake of the card during the first one waits, fails with LOCKED and writes nothing [R1] [R5] [R6]
  ---
  duration_ms: 96.722
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-INTAKE-LOCK\\tests\\scenarios\\goal-card-busy.test.ts:185:1'
  failureType: 'testCodeFailure'
  error: |-
    the inner intake created no goal
    + actual - expected
    
    + {
    +   authorizations: [
    +     {
    +       evidenceRefs: [],
    +       goalGeneration: 0,
    +       goalRevision: 0,
    +       grantedAt: '2026-09-11T00:00:00.000Z',
    +       grantedBy: 'card',
    +       id: 'auth-dev-g-20260911000000-4d7618',
    +       kind: 'development',
    +       migrations: [],
    +       operations: [],
    +       ref: 'the request itself authorises development-only work under installed policy'
    +     }
    +   ],
    +   cardRevisions: {
    +     'T0-A': 0
    +   },
    +   cards: [
    +     'T0-A'
    +   ],
    +   counters: {
    +     integrationRepairCycles: 0,
    +     planningInvocations: 0
    +   },
    +   createdAt: '2026-09-11T00:00:00.000Z',
    +   deadlines: {
    +     createdAt: '2026-09-11T00:00:00.000Z',
    +     extensions: [],
    +     goalDeadline: '2026-09-11T03:00:00.000Z',
    +     graceMs: 300000
    +   },
    +   evidence: [],
    +   generation: 0,
    +   id: 'g-20260911000000-4d7618',
    +   intentRef: undefined,
    +   maxWorkers: 2,
    +   repository: 'C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-uq8SdS',
    +   reviewPool: 'default',
    +   revision: 0,
    +   revisions: [
    +     {
    +       at: '2026-09-11T00:00:00.000Z',
    +       reason: 'intake',
    +       removedCards: [],
    +       request: {
    +         affectedSurfaces: [],
    +         ref: 'T0-A',
    +         source: 'card',
    +         text: 'Fix the thing'
    +       },
    +       revision: 0,
    +       supersededCards: {}
    +     }
    +   ],
    +   roleProfiles: [
    +     {
    +       contextLimit: undefined,
    +       model: 'claude-opus-5-5',
    +       pool: 'anthropic:default',
    +       provider: 'anthropic',
    +       readOnly: false,
    +       role: 'planner',
    +       roleCheck: 'not-run',
    +       supportedEfforts: [
    +         'low',
    +         'medium',
    +         'high',
    +         'xhigh',
    +         'max'
    +       ],
    +       tools: [
    +         'Read',
    +         'Grep',
    +         'Glob'
    +       ]
    +     },
    +     {
    +       contextLimit: undefined,
    +       model: 'claude-opus-5-5',
    +       pool: 'anthropic:default',
    +       provider: 'anthropic',
    +       readOnly: false,
    +       role: 'implementer',
    +       roleCheck: 'not-run',
    +       supportedEfforts: [
    +         'low',
    +         'medium',
    +         'high',
    +         'xhigh',
    +         'max'
    +       ],
    +       tools: [
    +         'Read',
    +         'Edit',
    +         'Write',
    +         'Bash'
    +       ]
    +     },
    +     {
    +       contextLimit: undefined,
    +       model: 'claude-sonnet-5-5',
    +       pool: 'anthropic:default',
    +       provider: 'anthropic',
    +       readOnly: true,
    +       role: 'investigator',
    +       roleCheck: 'not-run',
    +       supportedEfforts: [
    +         'low',
    +         'medium',
    +         'high',
    +         'xhigh',
    +         'max'
    +       ],
    +       tools: [
    +         'Read',
    +         'Grep',
    +         'Glob',
    +         'Bash(git *)',
    +         'Bash(gh run view *)'
    +       ]
    +     },
    +     {
    +       contextLimit: undefined,
    +       model: 'claude-opus-5-5',
    +       pool: 'anthropic:default',
    +       provider: 'anthropic',
    +       readOnly: true,
    +       role: 'reviewer',
    +       roleCheck: 'not-run',
    +       supportedEfforts: [
    +         'low',
    +         'medium',
    +         'high',
    +         'xhigh',
    +         'max'
    +       ],
    +       tools: [
    +         'Read',
    +         'Grep',
    +         'Glob'
    +       ]
    +     },
    +     {
    +       contextLimit: undefined,
    +       model: 'claude-opus-5-5',
    +       pool: 'anthropic:default',
    +       provider: 'anthropic',
    +       readOnly: false,
    +       role: 'release-specialist',
    +       roleCheck: 'not-run',
    +       supportedEfforts: [
    +         'low',
    +         'medium',
    +         'high',
    +         'xhigh',
    +         'max'
    +       ],
    +       tools: [
    +         'Read',
    +         'Bash'
    +       ]
    +     }
    +   ],
    +   routing: {
    +     ambiguity: undefined,
    +     cardCount: 1,
    +     dataImpact: false,
    +     impactEscalation: undefined,
    +     kind: 'change',
    +     modules: [
    +       'router',
    +       'card-loop'
    +     ],
    +     nextModule: 'card-loop',
    +     reasons: [
    +       'ref=T0-A',
    +       'kind=change',
    +       'size=T0 (inferred)',
    +       'target=development (default; hosting/deploy not authorised by this request)'
    +     ],
    +     size: 'T0',
    +     sizeSource: 'inferred',
    +     skills: [
    +       'tdd'
    +     ],
    +     target: 'development',
    +     targetSource: 'default'
    +   },
    +   schemaVersion: 1,
    +   stages: {
    +     development: 'pending',
    +     migration: 'not_requested',
    +     operations: 'not_requested',
    +     package: 'not_requested',
    +     production: 'not_requested',
    +     staging: 'not_requested'
    +   },
    +   state: 'PLAN',
    +   target: 'development',
    +   terminal: false,
    +   updatedAt: '2026-12-08T19:59:52.650Z',
    +   writes: 0
    + }
    - undefined
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  actual:
    schemaVersion: 1
    id: 'g-20260911000000-4d7618'
    generation: 0
    revision: 0
    revisions:
      0:
        revision: 0
        at: '2026-09-11T00:00:00.000Z'
        reason: 'intake'
        request:
          text: 'Fix the thing'
          source: 'card'
          ref: 'T0-A'
          affectedSurfaces:
        supersededCards:
        removedCards:
    repository: 'C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-uq8SdS'
    routing:
      size: 'T0'
      sizeSource: 'inferred'
      kind: 'change'
      target: 'development'
      targetSource: 'default'
      cardCount: 1
      modules:
        0: 'router'
        1: 'card-loop'
      nextModule: 'card-loop'
      skills:
        0: 'tdd'
      dataImpact: false
      reasons:
        0: 'ref=T0-A'
        1: 'kind=change'
        2: 'size=T0 (inferred)'
        3: 'target=development (default; hosting/deploy not authorised by this request)'
    target: 'development'
    stages:
      development: 'pending'
      package: 'not_requested'
      staging: 'not_requested'
      production: 'not_requested'
      migration: 'not_requested'
      operations: 'not_requested'
    state: 'PLAN'
    deadlines:
      createdAt: '2026-09-11T00:00:00.000Z'
      goalDeadline: '2026-09-11T03:00:00.000Z'
      extensions:
      graceMs: 300000
    authorizations:
      0:
        id: 'auth-dev-g-20260911000000-4d7618'
        kind: 'development'
        grantedBy: 'card'
        grantedAt: '2026-09-11T00:00:00.000Z'
        ref: 'the request itself authorises development-only work under installed policy'
        goalRevision: 0
        goalGeneration: 0
        operations:
        migrations:
        evidenceRefs:
    cards:
      0: 'T0-A'
    cardRevisions:
      T0-A: 0
    counters:
      planningInvocations: 0
      integrationRepairCycles: 0
    roleProfiles:
      0:
        role: 'planner'
        provider: 'anthropic'
        model: 'claude-opus-5-5'
        supportedEfforts:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        tools:
          0: 'Read'
          1: 'Grep'
          2: 'Glob'
        pool: 'anthropic:default'
        readOnly: false
        roleCheck: 'not-run'
      1:
        role: 'implementer'
        provider: 'anthropic'
        model: 'claude-opus-5-5'
        supportedEfforts:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        tools:
          0: 'Read'
          1: 'Edit'
          2: 'Write'
          3: 'Bash'
        pool: 'anthropic:default'
        readOnly: false
        roleCheck: 'not-run'
      2:
        role: 'investigator'
        provider: 'anthropic'
        model: 'claude-sonnet-5-5'
        supportedEfforts:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        tools:
          0: 'Read'
          1: 'Grep'
          2: 'Glob'
          3: 'Bash(git *)'
          4: 'Bash(gh run view *)'
        pool: 'anthropic:default'
        readOnly: true
        roleCheck: 'not-run'
      3:
        role: 'reviewer'
        provider: 'anthropic'
        model: 'claude-opus-5-5'
        supportedEfforts:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        tools:
          0: 'Read'
          1: 'Grep'
          2: 'Glob'
        pool: 'anthropic:default'
        readOnly: true
        roleCheck: 'not-run'
      4:
        role: 'release-specialist'
        provider: 'anthropic'
        model: 'claude-opus-5-5'
        supportedEfforts:
          0: 'low'
          1: 'medium'
          2: 'high'
          3: 'xhigh'
          4: 'max'
        tools:
          0: 'Read'
          1: 'Bash'
        pool: 'anthropic:default'
        readOnly: false
        roleCheck: 'not-run'
    maxWorkers: 2
    reviewPool: 'default'
    evidence:
    terminal: false
    writes: 0
    createdAt: '2026-09-11T00:00:00.000Z'
    updatedAt: '2026-12-08T19:59:52.650Z'
  operator: 'strictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-INTAKE-LOCK/tests/scenarios/goal-card-busy.test.ts:196:10
    withCard (file:///D:/wt/AIDLC/T0-INTAKE-LOCK/tests/scenarios/goal-card-busy.test.ts:182:60)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-LOCK/tests/scenarios/goal-card-busy.test.ts:185:152)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-INTAKE-LOCK acceptance 2: a held intake lock refuses a request with no card, with a card and a card-text amendment, with LOCKED and no write [R4] [R6]
not ok 4 - T0-INTAKE-LOCK acceptance 2: a held intake lock refuses a request with no card, with a card and a card-text amendment, with LOCKED and no write [R4] [R6]
  ---
  duration_ms: 33.9111
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-INTAKE-LOCK\\tests\\scenarios\\goal-card-busy.test.ts:203:1'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  stack: |-
    file:///D:/wt/AIDLC/T0-INTAKE-LOCK/tests/scenarios/goal-card-busy.test.ts:207:139
    withCard (file:///D:/wt/AIDLC/T0-INTAKE-LOCK/tests/scenarios/goal-card-busy.test.ts:182:60)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-LOCK/tests/scenarios/goal-card-busy.test.ts:203:169)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
1..4
# tests 4
# suites 0
# pass 0
# fail 4
# cancelled 0
# skipped 0
# todo 0
# duration_ms 789.7383
```
