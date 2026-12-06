---
id: T0-LEASE-RULES-LOOP
title: "The loop calls `sameLeaseOwner` and `leaseLive` at its session-and-host and liveness sites, `foreignLive` leaves `card-runner.ts`, and outside `src/core/types.ts` only the four session-only sites compare `owner.session`"
status: merged
branch: T0-LEASE-RULES-LOOP
worktree: D:\wt\AIDLC\T0-LEASE-RULES-LOOP
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/controller.ts
  - src/loop/release-runner.ts
  - src/loop/worktree-reclaim.ts
  - tests/surface/lease-ttl-once.test.ts
  - changelog.d/T0-LEASE-RULES-LOOP.md
  - specs/tasks/T0-LEASE-RULES-LOOP.md
dod_command: npm run typecheck && node --test tests/surface/lease-ttl-once.test.ts tests/infra/lease-owner.test.ts tests/scenarios/foreign-dispatch.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/ownership-wait.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/ship-replay-decision.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/grace-once.test.ts tests/surface/templates.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same state, clock and session, `CardRunner`, `GoalController`, `ReleaseRunner` and the worktree reclaim shall write the records, journal lines and lease files, and return the results, that they give on the base.
  - R2. Of the `.ts` files under `src/`, the comparisons of `owner.session` or `owner?.session` by `===` or `!==` shall be one in `src/core/types.ts`, two in `src/loop/card-runner.ts`, one in `src/loop/controller.ts` and one in `src/delivery/worktree.ts`.
  - R3. `src/loop/card-runner.ts` shall define no function named `foreignLive`.
  - R4. While the card lease is released, the worktree reclaim shall not call its `now` clock, as on the base.
  - R5. `changelog.d/T0-LEASE-RULES-LOOP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/lease-ttl-once.test.ts`, new test `T0-LEASE-RULES-LOOP acceptance 1`, with the file's `sourceFiles`. The count of matches of `/\bowner\??\.session\s*[!=]==/g` per file, for files with one or more, equals `{ 'src/core/types.ts': 1, 'src/delivery/worktree.ts': 1, 'src/loop/card-runner.ts': 2, 'src/loop/controller.ts': 1 }`. The matches of `/\bforeignLive\b/g` in `card-runner.ts` are `[]`. [R2] [R3] [dod arm 2]
  - 2. The base tests of the DoD files pass with no line changed, among them the other-host rows of `foreign-dispatch.test.ts`, the takeovers of `two-windows.test.ts` and `takeover-foreign-line.test.ts`, the owner wait of `ownership-wait.test.ts`, the lease skip of `worktree-reclaim.test.ts`, `release-lease.test.ts` and `fault-points.test.ts`. [R1] [dod arm 2]
  - 3. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R5] [dod arm 2]
  - 4. RED receipt: the complete raw TAP of item 1 on the base; it fails. [R2] [R3]
  - 5. Reviewer-verified against the diff. Each site of the sweep calls `sameLeaseOwner` with the same two identities, or `leaseLive` with the same lease and time. The two former `foreignLive` callers read `currentActor()` whenever a lease is present, as `foreignLive` did. `worktree-reclaim.ts:148` keeps `!lease.released` before the call that reads `deps.now()`. The session-only comparisons and the `expiresAt < now` checks keep their text. [R1] [R4]
depends_on: [T0-LEASE-RULES-CORE]
budget: 65
tdd: true
sweep: "Main fc44690b. Searches of `src/`: greps for `owner.session` and `owner?.session` followed by `===` or `!==`, for `foreignLive` and for `expiresAt` next to `Date.parse`. Session and host: `src/loop/card-runner.ts:220` (`foreignLive` `:217-221`, callers `:1267`, `:1290`), `:892`, `:1120` (owner part only), `:1137`, `:1300`, `:1453`, `:1479` (negated), `:3914`; `src/loop/controller.ts:554`; `src/loop/release-runner.ts:185`; `src/loop/worktree-reclaim.ts:148`. Liveness: `card-runner.ts:220`, `:3914`; `controller.ts:292`, `:406`; `worktree-reclaim.ts:148`. Session-only, kept: `card-runner.ts:1152`, `:1196`, `controller.ts:292`, `src/delivery/worktree.ts:50`. The `expiresAt < now` checks `card-runner.ts:1120`, `:1138`, `:1152` stay. Other `.session` comparisons under `src/` are not lease owners: `delivery/web.ts:455`, `:464`, `state/orch-ledger.ts:58`, and the `acquirer?.session` reads that T0-JOURNAL-PAYLOAD-GOAL and -CARD move. Issue 538 cited lines at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 538: whether the four session-only sites should compare the host. They stay as on the base and are the named exceptions of acceptance 1"
  - "the `expiresAt < now` checks, which answer differently from `!leaseLive` for an `expiresAt` that `Date.parse` reads as `NaN`"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-REVIEW-EVIDENCE-IDS to T0-LOCK-ORDER-HARNESS. src/loop/card-runner.ts is in the coverage record of .claude/skills/verify-card-run-writes/SKILL.md, so tests/scenarios/fault-points.test.ts is in the DoD; run the DoD in the background before card attempt and expect the 540 s loop-run DoD to time out (T0-LEASE-RELEASED-DIR, T0-SHIP-READ-TIMEOUTS). The reclaim reads its injected clock only for an unreleased lease (R4), since a test clock may advance or throw. Text readers in the DoD: directive-base.test.ts:13 and :23 (controller.ts, release-runner.ts), grace-once.test.ts:12 (release-runner.ts), op-clock.test.ts:198 (src/loop), bench.test.ts:253 and review-bench.test.ts:424 (all of src), ship-replay-decision.test.ts:101, base-sync-jsdoc.test.ts:27, enum-once.test.ts:19 and :78, templates.test.ts:464 (T0-GATE-LINE-CORE). Item 1 asserts on matched lists and reads back its regexes (T0-TEMP-CHECKOUT-BENCH, T0-REVIEW-EVIDENCE-IDS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-BUDGET-COUNT-RULE). Overlap: card-runner.ts with T0-WORKTREE-PATH-ONE (running), T0-SHIP-CI-WAIT-RESULTS, -ON and T0-EFFORT-LADDER-ONE (queued) and T0-JOURNAL-PAYLOAD-CARD; controller.ts with T0-EFFORT-LADDER-ONE and T0-JOURNAL-PAYLOAD-GOAL (`:558-563`, next to `:554`); worktree-reclaim.ts with T0-WORKTREE-PATH-ONE (`:134`). Base DoD tests on main fc44690b, without typecheck, new tests and fault-points: 68 s, 334 pass, 7 skipped. Issue 538, audit index 532; card 2 of 2."
---

# T0-LEASE-RULES-LOOP

From issue 538 (audit index 532). Card 2 of 2, after T0-LEASE-RULES-CORE.

## Deliverable
The loop decides lease ownership and liveness through `sameLeaseOwner` and `leaseLive`, with the same results as before; only the four session-only sites still compare `owner.session` inline.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/lease-ttl-once.test.ts tests/infra/lease-owner.test.ts tests/scenarios/foreign-dispatch.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/ownership-wait.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/ship-replay-decision.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/grace-once.test.ts tests/surface/templates.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/loop/card-runner.ts` | 25 |
| `src/loop/controller.ts` | 8 |
| `src/loop/release-runner.ts` | 4 |
| `src/loop/worktree-reclaim.ts` | 4 |
| `tests/surface/lease-ttl-once.test.ts` | 14 |
| Changelog fragment | 1 |
| Margin | 9 |

## PR summary

### What
The loop decides lease ownership with `sameLeaseOwner` and lease liveness with `leaseLive`. Results stay the same. The private helper `foreignLive` is removed.

### Why / Intent
Issue 538, card 2 of 2: one rule for owner and liveness, defined in `src/core/types.ts`. The four session-only sites stay as they are, because the host comparison there is an open owner decision.

### How / Behaviour
Read in this order: `src/loop/card-runner.ts`, `src/loop/controller.ts`, `src/loop/release-runner.ts`, `src/loop/worktree-reclaim.ts`. Each inline session-and-host test becomes `sameLeaseOwner`, and each `!released && expiresAt >= now` test becomes `leaseLive`. The two former `foreignLive` callers still read `currentActor()` whenever a lease is present.

### System impact
No caller sees a different result. The `expiresAt < now` checks keep their text, so an unreadable `expiresAt` gives the same answer as before.
CLI/API/state compatibility: Not applicable: no command, option, record or exit code changes.
Performance and resource lifetime: Not applicable: the same pure comparisons run; no process, file or handle is added.
Concurrency and locking: Not applicable: no lock is added, removed or reordered.

### Security
The owner test still compares session and host at every site that compared both.
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/lease-ttl-once.test.ts` adds acceptance 1. It counts `owner.session` comparisons per source file and checks that `foreignLive` is absent. The base scenario tests of the DoD pass unchanged.
Failure cases: the guard sweep in Attempt evidence loosens each rewritten check and names the test that fails.
Evidence and verification limits: the DoD result is in Attempt evidence. CI runs the full suite and the build.

### Risk
Low. The change is a behaviour-preserving rewrite of boolean conditions.
Failure and detection: a wrong rewrite shows as a failed takeover, foreign-dispatch, ownership-wait or reclaim scenario test.
Rollback and state recovery: revert the commit. The change leaves no stored state.

### Ownership
Card T0-LEASE-RULES-LOOP, goal g-20261206204530-2ec968, issue 538.

### Docs
`changelog.d/T0-LEASE-RULES-LOOP.md`. Not applicable for `docs/`: the loop behaviour does not change.

## Attempt evidence

RED: commit f54875bd, `node --test --test-name-pattern "T0-LEASE-RULES-LOOP" tests/surface/lease-ttl-once.test.ts` on base 30ff6d6d, exit 1. Complete TAP: see the RED receipt below.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/lease-ttl-once.test.ts`, test `T0-LEASE-RULES-LOOP acceptance 1` | RED on base (counts card-runner 10, controller 2, release-runner 1, worktree-reclaim 1); passes after |
| 2 | DoD files unchanged, run by the DoD command | pass: DoD exit 0 on 8460ef6b, 441 tests, 434 pass, 0 fail, 7 skipped, 654 s |
| 3 | `tests/surface/changelog-fragments.test.ts` in the DoD | pass: DoD exit 0 on 8460ef6b, 441 tests, 434 pass, 0 fail, 7 skipped, 654 s |
| 4 | RED TAP below | fails on base, exit 1 |
| 5 | Reviewer reads the diff | open for R3 |

Guard sweep (each rewritten check loosened, test files run, source restored):

| Id | Site | Loosened form | Failing test |
|---|---|---|---|
| G1 | `card-runner.ts` dispatch read | drop `!sameLeaseOwner(...)` | foreign-dispatch.test.ts, 6 fail, e.g. T0-FOREIGN-DISPATCH-NO-WRITE acceptance 1 |
| G2 | `card-runner.ts` dispatch read | drop `leaseLive(...)` | foreign-dispatch.test.ts, 7 fail, e.g. T0-FOREIGN-DISPATCH-NO-WRITE acceptance 3 |
| G3 | `card-runner.ts` dispatch writer fence | drop `!sameLeaseOwner(...)` | adopt-merge.test.ts, 2 fail, T0-ADOPT-EXTERNAL-MERGE acceptance 1 and 9 (foreign-dispatch and two-windows pass) |
| G4 | `worktree-reclaim.ts` lease skip | drop `!sameLeaseOwner(...)` | worktree-reclaim.test.ts, T0-WORKTREE-RECLAIM-2 acceptance 4 |
| G5 | `controller.ts` goal ownership wait | drop `leaseLive(...)` | ownership-wait.test.ts and two-windows.test.ts, 6 fail, e.g. T0-GOAL-CLOSE-LEASE acceptance 1 |
| G6 | `release-runner.ts` own release lease | drop `sameLeaseOwner(...)` | release-lease.test.ts, "only the attempt's own lease of this session and host is released" |

RED receipt (complete TAP, base 30ff6d6d plus test commit f54875bd):

```text
TAP version 13
# Subtest: T0-LEASE-RULES-LOOP acceptance 1: owner session comparisons only at the five named sites and no foreignLive in card-runner.ts [R2] [R3]
not ok 1 - T0-LEASE-RULES-LOOP acceptance 1: owner session comparisons only at the five named sites and no foreignLive in card-runner.ts [R2] [R3]
  ---
  duration_ms: 19.8146
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-LEASE-RULES-LOOP\\tests\\surface\\lease-ttl-once.test.ts:52:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        'src/core/types.ts': 1,
        'src/delivery/worktree.ts': 1,
    +   'src/loop/card-runner.ts': 10,
    +   'src/loop/controller.ts': 2,
    +   'src/loop/release-runner.ts': 1,
    +   'src/loop/worktree-reclaim.ts': 1
    -   'src/loop/card-runner.ts': 2,
    -   'src/loop/controller.ts': 1
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    src/core/types.ts: 1
    src/delivery/worktree.ts: 1
    src/loop/card-runner.ts: 2
    src/loop/controller.ts: 1
  actual:
    src/core/types.ts: 1
    src/delivery/worktree.ts: 1
    src/loop/card-runner.ts: 10
    src/loop/controller.ts: 2
    src/loop/release-runner.ts: 1
    src/loop/worktree-reclaim.ts: 1
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-LEASE-RULES-LOOP/tests/surface/lease-ttl-once.test.ts:61:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..1
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 818.9139
```
