---
id: T0-LEASE-RULES-CORE
title: "`src/core/types.ts` defines the lease owner rule as `sameLeaseOwner` and the lease liveness rule as `leaseLive`, and the lease store, the board, the hooks and `aidlc card status` call them"
status: merged
branch: T0-LEASE-RULES-CORE
worktree: D:\wt\AIDLC\T0-LEASE-RULES-CORE
allow_paths:
  - src/core/types.ts
  - src/coordination/lease.ts
  - src/state/board.ts
  - src/hooks/index.ts
  - src/cli/main.ts
  - tests/infra/lease-owner.test.ts
  - tests/surface/lease-ttl-once.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-LEASE-RULES-CORE.md
  - specs/tasks/T0-LEASE-RULES-CORE.md
dod_command: npm run typecheck && node --test tests/infra/lease-owner.test.ts tests/core/types.test.ts tests/surface/lease-ttl-once.test.ts tests/infra/lease.test.ts tests/infra/board.test.ts tests/infra/claims.test.ts tests/surface/hooks.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/hook-activity.test.ts tests/surface/hook-lazy.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/board-watch.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/doc-claims.test.ts tests/surface/release-version.test.ts tests/surface/providers.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/grace-once.test.ts tests/surface/planning-limit-constants.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/types.ts` shall export `sameLeaseOwner(owner, actor)`, which returns true exactly when `owner.session === actor.session` and `owner.host === actor.host`.
  - R2. `src/core/types.ts` shall export `leaseLive(lease, now)`, which returns true exactly when `lease.released` is false and `Date.parse(lease.expiresAt) >= Date.parse(now)`.
  - R3. For the same lease files, actor, time and options, each `LeaseStore` method shall return, write or throw what it returns, writes or throws on the base.
  - R4. For the same state, environment and time, the board view, `aidlc card status`, the Stop hook and the heartbeat hook shall give the output and writes that they give on the base.
  - R5. `src/coordination/lease.ts` shall define no member named `sameOwner`.
  - R6. `src/coordination/lease.ts`, `src/state/board.ts`, `src/hooks/index.ts` and `src/cli/main.ts` shall hold no comparison of `owner.session` or `owner?.session` by `===` or `!==`.
  - R7. The library shall export `sameLeaseOwner` and `leaseLive`.
  - R8. `changelog.d/T0-LEASE-RULES-CORE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/lease-owner.test.ts`, new, test `acceptance 1`, through a namespace import of `src/core/types.ts`. `sameLeaseOwner` is true for equal session and host, also when pid and `processStart` differ. It is false for the same session on another host and for another session on the same host. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`, at now `2026-12-07T00:00:00.000Z`. `leaseLive` is true for `expiresAt` equal to now and one millisecond after. It is false one millisecond before, for a released lease that expires later, for `expiresAt` `2026-13-45T99:99:99Z`, and for now `x`. [R2] [dod arm 2]
  - 3. Same file, test `acceptance 3`, on a `LeaseStore` in a temporary directory, as the Store rows section lists. Passes on the base. [R3] [dod arm 2]
  - 4. `tests/surface/lease-ttl-once.test.ts`, new test `T0-LEASE-RULES-CORE acceptance 4`. For each file of R6, the matches of `/\bowner\??\.session\s*[!=]==/g` are `[]`. The matches of `/\bsameOwner\b/g` in `src/coordination/lease.ts` are `[]`. [R5] [R6] [dod arm 2]
  - 5. The base tests of the DoD files pass with no line changed, among them `tests/infra/lease.test.ts`, the lease rows of `board.test.ts` and `board-watch.test.ts`, the `ownedByThisSession` rows of `two-windows.test.ts:197-201`, the Stop hook rows of `hooks.test.ts` and the renewal rows of `lease-heartbeat.test.ts`. [R3] [R4] [dod arm 2]
  - 6. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains the two names), `tests/surface/export-importers.test.ts` and `tests/surface/layers.test.ts`. [R7] [dod arm 1]
  - 7. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R8] [dod arm 2]
  - 8. RED receipt: the complete raw TAP of items 1 to 4 on the base. Items 1, 2 and 4 fail; item 3 passes. [R1] [R2] [R5] [R6]
  - 9. Reviewer-verified against the diff. The five `sameOwner` calls of `lease.ts` call `sameLeaseOwner` with the same two identities, and `successor` tests `leaseLive`. `board.ts:155` calls `leaseLive`. `hooks/index.ts:667`, `:742`, `:826` and `cli/main.ts:1002` call `sameLeaseOwner` with the same two identities. The `expiresAt < now` checks stay. [R3] [R4]
depends_on: []
budget: 115
tdd: true
sweep: "Main fc44690b. Searches of `src/`: greps for `owner.session` and `owner?.session` followed by `===` or `!==`, for `sameOwner` and for `expiresAt` next to `Date.parse`. `sameOwner` `src/coordination/lease.ts:72-75`, called at `:86`, `:113`, `:125`, `:132`, `:142`; liveness `:113`. Session and host inline: `src/hooks/index.ts:667` (raw record, `owner?.session`), `:742`, `:826`; `src/cli/main.ts:1002` (`aidlc card status`). Liveness: `src/state/board.ts:155`. The loop sites are T0-LEASE-RULES-LOOP. Not migrated: the `expiresAt < now` checks `lease.ts:89`, `:143` and `src/state/claims.ts:267`, and `src/state/status.ts:28`, which compares numbers. `src/index.ts:7` re-exports `types.ts`. `hooks/index.ts:38` already imports values of `types.ts`, so the hook journeys load no new module. Issue 538 cited `lease.ts:61-63`, `:77`, `:101`, `:131`, `hooks/index.ts:703`, `:787`, `cli/main.ts:848` and `board.ts:155` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 538: whether the four session-only sites (`card-runner.ts:1152`, `:1196`, `controller.ts:292`, `delivery/worktree.ts:50`) should compare the host. They stay as on the base"
  - "the loop sites, `foreignLive` and the guard over all of `src/`: card T0-LEASE-RULES-LOOP"
  - "the `expiresAt < now` checks: for an `expiresAt` that `Date.parse` reads as `NaN` they answer not expired, and `!leaseLive` would answer expired, so they stay as on the base"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-REVIEW-EVIDENCE-IDS to T0-LOCK-ORDER-HARNESS. Item 2 has rows at equality with now and for an unreadable value (T0-SHIP-CI-MERGE-BY). Item 3 keeps a store test of what the moved owner check accepts and refuses (T0-TYPES-ENUM-ONCE-2) and expects literals from main (T0-REVIEW-R3-AREAS). Items 1 and 2 use a namespace import (T1-ORCH-SELECT). Item 4 asserts on the matched lists (T0-TEMP-CHECKOUT-BENCH); read back each regex in the file (T0-REVIEW-EVIDENCE-IDS). src/cli/main.ts changes, so cli-cwd-paths.test.ts is in the DoD (T0-CARD-DRIFT-REPORT-2). Text readers in the DoD: base-sync-jsdoc.test.ts:28, enum-once.test.ts:29 and grace-once.test.ts:18 (types.ts); doc-claims.test.ts:24, release-version.test.ts:44, providers.test.ts:402 and enum-once.test.ts:78 (main.ts); planning-limit-constants.test.ts:23 (board.ts); lease-ttl-once.test.ts:37 (hooks); bench.test.ts:253 and review-bench.test.ts:424 read every src file (T0-GATE-LINE-CORE). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-BUDGET-COUNT-RULE). No verify-card-run-writes file changes. Overlap: public-surface.txt with T0-WORKTREE-PATH-ONE (running) and T0-EFFORT-LADDER-ONE (queued). Base DoD tests on main fc44690b, without typecheck and new tests: 38 s, 277 pass, 9 skipped. Issue 538, audit index 532; card 1 of 2."
---

# T0-LEASE-RULES-CORE

From issue 538 (audit index 532). Card 1 of 2, before T0-LEASE-RULES-LOOP.

## Deliverable
Two pure functions beside the `Lease` type state who owns a lease and whether it is live; the lease store, the board, the hooks and `aidlc card status` call them and behave as before.

## Store rows
Actors: `A` is `actor('window-a')` of `tests/infra/helpers.ts` (host `test-host`), `A2` is `A` on host `other-host`, and `A3` is `A` with pid 2000. `A` claims key `k` at `T` with a TTL of 1000 ms. The calls run in this order.

| Call | Result |
|---|---|
| `claim(k, { actor: A2, now: T+10 })` | status `held` |
| `heartbeat(k, 0, { actor: A2, now: T+10 })` | throws `FencedError` |
| `release(k, 0, A2)` | throws `FencedError` |
| `fence(k, 0, A2, T+10)` | throws `FencedError` that names `owned by window-a` |
| `successor(k, read(k), { actor: A2, now: T+10 })` | throws `still held by window-a` |
| `successor(k, read(k), { actor: A2, now: T+5000 })` | a lease of generation 1 owned by `A2`; nothing is written |
| `claim(k, { actor: A3, now: T+10, ttlMs: 1000 })` | status `renewed` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/lease-owner.test.ts tests/core/types.test.ts tests/surface/lease-ttl-once.test.ts tests/infra/lease.test.ts tests/infra/board.test.ts tests/infra/claims.test.ts tests/surface/hooks.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/hook-activity.test.ts tests/surface/hook-lazy.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/board-watch.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/doc-claims.test.ts tests/surface/release-version.test.ts tests/surface/providers.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/grace-once.test.ts tests/surface/planning-limit-constants.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 4 fail on the base and pass after; item 3 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/types.ts` | 10 |
| `src/coordination/lease.ts` | 16 |
| `src/state/board.ts` | 4 |
| `src/hooks/index.ts` | 8 |
| `src/cli/main.ts` | 4 |
| `tests/infra/lease-owner.test.ts` | 50 |
| `tests/surface/lease-ttl-once.test.ts` | 10 |
| `tests/surface/public-surface.txt` | 2 |
| Changelog fragment | 1 |
| Margin | 10 |

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/lease-owner.test.ts` `acceptance 1`; RED on c69a53ea: `types.sameLeaseOwner is not a function` | pass |
| 2 | Same file, `acceptance 2`; RED on c69a53ea: `types.leaseLive is not a function` | pass |
| 3 | Same file, `acceptance 3`, the seven Store rows; passes on c69a53ea and after | pass |
| 4 | `tests/surface/lease-ttl-once.test.ts` `T0-LEASE-RULES-CORE acceptance 4`; RED on c69a53ea listed 3 matches in `src/hooks/index.ts` and 1 in `src/cli/main.ts` | pass |
| 5 | Base DoD test files, no line changed | pass |
| 6 | `npm run typecheck`, with `public-surface.test.ts` (two names added), `export-importers.test.ts`, `layers.test.ts` | pass |
| 7 | `changelog.d/T0-LEASE-RULES-CORE.md`, `changelog-fragments.test.ts` | pass |
| 8 | RED TAP below | items 1, 2, 4 fail; item 3 passes |
| 9 | Diff: five `sameOwner` calls became `sameLeaseOwner` with the same two identities; `successor` tests `leaseLive(existing, now)`; `board.ts` calls `leaseLive(l, now)`; the hooks at the heartbeat scan, `verifyBeforeDone` and `planningArtifactsContexts`, and `aidlc card status` call `sameLeaseOwner`. The `expiresAt < now` checks of `claim` and `fence` stay. | reviewer reads the diff |

Site moves on c69a53ea: none; every site is at the line the sweep names.

DoD on the working tree before commit: exit 0; tests 375, pass 365, fail 0, skipped 10. After the RED run, `acceptance 1` moved its other-process actor into a named constant, because tsc refused the extra `pid` of an object literal; the rows and the expected values are unchanged.

Other checks: `tests/surface/removed-surface.test.ts` passes.

Guard sweep (each loosened form run against `tests/infra/lease-owner.test.ts`, then restored):

| Guard | Loosened form | Failing test |
|---|---|---|
| G1 `owner.session === actor.session` | `true` | acceptance 1 |
| G2 `owner.host === actor.host` | `true` | acceptance 1, acceptance 3 |
| G3 `!lease.released` | dropped | acceptance 2 |
| G4 `>=` in `leaseLive` | `>` | acceptance 2 |
| G5 expiry comparison in `leaseLive` | dropped | acceptance 2, acceptance 3 |
| G6 `!raw.owner \|\|` in the heartbeat scan | dropped | equivalent: tsc refuses the possibly undefined owner, and at run time a null or missing owner throws a TypeError in `sameLeaseOwner`, which the scan's catch skips, as the base skips it |

RED TAP (`node --test tests/infra/lease-owner.test.ts tests/surface/lease-ttl-once.test.ts` on c69a53ea, exit 1):

```text
TAP version 13
# Subtest: the lease owner and liveness rules of src/core/types.ts (card T0-LEASE-RULES-CORE)
    # Subtest: acceptance 1: sameLeaseOwner compares session and host only [R1]
    not ok 1 - acceptance 1: sameLeaseOwner compares session and host only [R1]
      ---
      duration_ms: 1.0703
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEASE-RULES-CORE\\tests\\infra\\lease-owner.test.ts:9:3'
      failureType: 'testCodeFailure'
      error: 'types.sameLeaseOwner is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEASE-RULES-CORE/tests/infra/lease-owner.test.ts:12:13)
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
    # Subtest: acceptance 2: leaseLive is true for an unreleased lease that expires at or after now [R2]
    not ok 2 - acceptance 2: leaseLive is true for an unreleased lease that expires at or after now [R2]
      ---
      duration_ms: 0.2069
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-LEASE-RULES-CORE\\tests\\infra\\lease-owner.test.ts:19:3'
      failureType: 'testCodeFailure'
      error: 'types.leaseLive is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        live (file:///D:/wt/AIDLC/T0-LEASE-RULES-CORE/tests/infra/lease-owner.test.ts:21:84)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEASE-RULES-CORE/tests/infra/lease-owner.test.ts:23:7)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: acceptance 3: the lease store accepts and refuses owners as on the base [R3]
    ok 3 - acceptance 3: the lease store accepts and refuses owners as on the base [R3]
      ---
      duration_ms: 405.3919
      type: 'test'
      ...
    1..3
not ok 1 - the lease owner and liveness rules of src/core/types.ts (card T0-LEASE-RULES-CORE)
  ---
  duration_ms: 409.7857
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-LEASE-RULES-CORE\\tests\\infra\\lease-owner.test.ts:8:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: the default lease TTL is defined once (card T0-LEASE-TTL-ONCE)
    # Subtest: the only TTL_MS variable declared under src/ is DEFAULT_LEASE_TTL_MS in src/core/types.ts [R1] [R3]
    ok 1 - the only TTL_MS variable declared under src/ is DEFAULT_LEASE_TTL_MS in src/core/types.ts [R1] [R3]
      ---
      duration_ms: 364.8813
      type: 'test'
      ...
    # Subtest: src/hooks/index.ts declares no TTL_MS variable [R3]
    ok 2 - src/hooks/index.ts declares no TTL_MS variable [R3]
      ---
      duration_ms: 5.6137
      type: 'test'
      ...
    # Subtest: DEFAULT_LEASE_TTL_MS is 600000 from src/core/types.ts, src/coordination/lease.ts and src/index.ts [R1] [R2]
    ok 3 - DEFAULT_LEASE_TTL_MS is 600000 from src/core/types.ts, src/coordination/lease.ts and src/index.ts [R1] [R2]
      ---
      duration_ms: 0.1597
      type: 'test'
      ...
    1..3
ok 2 - the default lease TTL is defined once (card T0-LEASE-TTL-ONCE)
  ---
  duration_ms: 371.8742
  type: 'suite'
  ...
# Subtest: T0-LEASE-RULES-CORE acceptance 4: no owner session comparison in the four call sites and no sameOwner in the lease store [R5] [R6]
not ok 3 - T0-LEASE-RULES-CORE acceptance 4: no owner session comparison in the four call sites and no sameOwner in the lease store [R5] [R6]
  ---
  duration_ms: 2.6973
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LEASE-RULES-CORE\\tests\\surface\\lease-ttl-once.test.ts:45:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   'src/hooks/index.ts:owner?.session !==',
    +   'src/hooks/index.ts:owner.session ===',
    +   'src/hooks/index.ts:owner.session ===',
    +   'src/cli/main.ts:owner.session ==='
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'src/hooks/index.ts:owner?.session !=='
    1: 'src/hooks/index.ts:owner.session ==='
    2: 'src/hooks/index.ts:owner.session ==='
    3: 'src/cli/main.ts:owner.session ==='
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEASE-RULES-CORE/tests/surface/lease-ttl-once.test.ts:48:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Suite.postRun (node:internal/test_runner/test:1173:19)
    Suite.run (node:internal/test_runner/test:1457:10)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
1..3
# tests 7
# suites 2
# pass 4
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1281.7944
```
