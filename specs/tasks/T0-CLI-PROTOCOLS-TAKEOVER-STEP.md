---
id: T0-CLI-PROTOCOLS-TAKEOVER-STEP
title: "`LeaseStore.takeoverRecord` is the successor-then-reconcile step of a takeover with its refusal, and `LeaseStore.takeover` runs it inside its lease section"
status: merged
branch: T0-CLI-PROTOCOLS-TAKEOVER-STEP
worktree: D:\wt\AIDLC\T0-CLI-PROTOCOLS-TAKEOVER-STEP
allow_paths:
  - src/coordination/lease.ts
  - tests/infra/lease.test.ts
  - changelog.d/T0-CLI-PROTOCOLS-TAKEOVER-STEP.md
  - specs/tasks/T0-CLI-PROTOCOLS-TAKEOVER-STEP.md
dod_command: npm run typecheck && node --test tests/infra/lease.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/followup-issue.test.ts tests/scenarios/foreign-dispatch.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/health-op.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `LeaseStore.takeoverRecord(resourceKey, existing, reconcile, options)` of `src/coordination/lease.ts` shall return `{ lease, report }`, with `lease` from `successor(resourceKey, existing, options)` and `report` from `reconcile(existing)`.
  - R2. WHEN `successor` throws, `takeoverRecord` shall rethrow its error without calling `reconcile`.
  - R3. WHEN `reconcile` returns a report whose `reconciled` is false, `takeoverRecord` shall throw the refusal text that `LeaseStore.takeover` throws on the base.
  - R4. `takeoverRecord` shall write no lease record.
  - R5. For the same lease files, reconciliation, options and clock, `LeaseStore.takeover` shall write, return and throw what it does on the base, through `takeoverRecord` inside its `update`.
  - R6. `src/coordination/lease.ts` shall hold the text `takeover refused` once.
  - R7. `changelog.d/T0-CLI-PROTOCOLS-TAKEOVER-STEP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/lease.test.ts`, new test `T0-CLI-PROTOCOLS-TAKEOVER-STEP acceptance 1`. A key claimed by `A` at `t0` with `ttlMs: 1000`. As `B` at `iso(500)`, `takeoverRecord` with a counting `reconcile` throws `still held by window-a`, and the count is 0. At `iso(5000)` with `{ reconciled: false, unresolvedOperations: ['op-1'] }`, it throws `takeover refused: old owner effects not reconciled (op-1)`, and the count is 1. [R2] [R3] [dod arm 2]
  - 2. Same test. At `iso(5000)` with a reconciled report, it returns `lease` deep-equal to `successor` of the same arguments and `report` as the same object; `reconcile` got the stored record. The lease file keeps its bytes after every call. [R1] [R4] [dod arm 2]
  - 3. Same test. Counted by `split` on plain text, `src/coordination/lease.ts` holds `takeover refused` once. Passes on the base. [R6] [dod arm 2]
  - 4. The base tests of the DoD files pass with no line changed: the `LeaseStore.takeover` rows of `lease.test.ts` (`:65`, `:79`, `:135`, `:208`), the test-store callers of `two-windows.test.ts`, `followup-issue.test.ts`, `foreign-dispatch.test.ts` and `unresolved-narration.test.ts`, the close takeover of `CardRunner` in `t0-flow.test.ts`, and the `takeover` subclass of `health-op.test.ts`. [R5] [dod arm 2]
  - 5. RED receipt: the complete raw TAP of the item 1 test on the base, failing with `is not a function`. [R1] [R2] [R3]
  - 6. Guard sweep in the attempt evidence. Each row is one edit, run alone against `lease.test.ts`, then restored by copy. G1: `reconcile` called before `successor`; fails item 1. G2: the refusal check dropped; fails item 1. G3: `reconcile` given `undefined`; fails item 2. [R1] [R2] [R3] [dod arm 2]
  - 7. Reviewer-verified against the diff: `takeover` keeps its signature and result type, and its `update` change returns `takeoverRecord(...).lease`. [R5]
  - 8. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R7] [dod arm 2]
depends_on: []
budget: 60
tdd: true
sweep: "Main 5882b793. `git grep -n -E 'takeover refused|\\.successor\\(|leases\\.takeover|\\.takeover\\(key' -- src tests`. `LeaseStore.takeover` `src/coordination/lease.ts:91-100` (refusal `:97`, `successor` `:103`). Callers: `src/loop/card-runner.ts:3842` (busy; not touched, its result type does not change) and the test-store calls listed in item 4. The goal takeover of `src/cli/main.ts:611-646` re-implements the step; card T0-CLI-PROTOCOLS-TAKEOVER moves it and calls `takeoverRecord`. Other `takeover refused` texts are other refusals: `card-runner.ts:1445` and `controller.ts:579`."
forbid: [network, credentials]
non_goals:
  - "the goal takeover handler: card T0-CLI-PROTOCOLS-TAKEOVER"
  - "a change to `successor`, `update`, the refusal text or the `takeover` result"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-TEMP-CHECKOUT-EVALS to T0-CONFIG-DEFAULTS-ONE. Item 3 counts with `split` (T0-TEMP-CHECKOUT-BENCH). Item 6 sweeps each check of the step (T0-JOURNAL-PAYLOAD-AUDIT). Bind actor literals to consts (T0-LEASE-RULES-CORE). Wait for the DoD exit; edit no test while a run reads it; cite the loop-run DoD time and check `loopDod.timedOut`. Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. No new module, no new runtime export (a method), no whole-tree scan. `lease.ts` is read whole by `lease-ttl-once.test.ts` (check:tree), `bench.test.ts` and `review-bench.test.ts`. No verify-card-run-writes file changes. Issue 568, audit index 532; card 1 of 3."
---

# T0-CLI-PROTOCOLS-TAKEOVER-STEP

From issue 568 (audit index 532). Card 1 of 3; T0-CLI-PROTOCOLS-TAKEOVER depends on it.

## Deliverable
The takeover step of a lease, the successor and then the reconciliation with its refusal, is one `LeaseStore` method that the goal takeover can call inside its own lease section.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/lease.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/followup-issue.test.ts tests/scenarios/foreign-dispatch.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/health-op.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the item 1 test fails on the base and passes after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/coordination/lease.ts` (`takeoverRecord`, `takeover` calls it) | 16 |
| `tests/infra/lease.test.ts` | 30 |
| Changelog fragment | 1 |
| Margin | 13 |

## PR summary
### What
`LeaseStore.takeoverRecord` is a new method that runs the takeover step of a lease and writes nothing. `LeaseStore.takeover` now calls it inside its lease section and behaves as before.

### Why / Intent
Issue 568, card 1 of 3. The goal takeover of `src/cli/main.ts` repeats this step inside its own lease section. Card T0-CLI-PROTOCOLS-TAKEOVER moves that handler to call this method. This card does not change that handler.

### How / Behaviour
`takeoverRecord` calls `successor` first, so a missing or live lease of another session refuses before reconciliation. It then calls `reconcile` with the stored record. A report that is not reconciled throws the same `takeover refused` text as before. `takeover` returns the `lease` of the step from its `update` change and keeps the report.
CLI/API/state compatibility: one new public method. No command, option, exit code, configuration key or stored record changes.

### System impact
Callers of `takeover` see the same writes, results and errors. The new method reads and writes no file.
Performance and resource lifetime: Not applicable: no process, file or handle is added.
Concurrency and locking: `takeover` takes the same lease lock as before. `takeoverRecord` takes no lock; its caller holds the lease section.

### Security
Permissions and trust boundaries: Not applicable: no new path for a user or process.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: the error texts are unchanged.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/infra/lease.test.ts` adds `T0-CLI-PROTOCOLS-TAKEOVER-STEP acceptance 1`. It proves the live-lease refusal before reconciliation, the unreconciled refusal, the returned successor and report, and that no lease bytes change.
Failure cases: a live lease of another owner, an unreconciled report with an operation id, and three guard mutants. Each mutant fails the new test.
Evidence and verification limits: the card DoD passes on Windows with Node 22. CI runs the full suite and the build. The full suite was not run locally.

### Risk
Low. The change moves four lines of `takeover` into a method with the same order and text.
Failure and detection: a wrong order or a lost refusal fails the takeover rows of `lease.test.ts` and the new test.
Rollback and state recovery: revert the commit. No stored state changes.

### Ownership
Card T0-CLI-PROTOCOLS-TAKEOVER-STEP, goal g-20261207092111-68f66e, issue 568.

### Docs
`changelog.d/T0-CLI-PROTOCOLS-TAKEOVER-STEP.md` states the change. Not applicable for `docs/`: the loop behaviour does not change.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/lease.test.ts` test `T0-CLI-PROTOCOLS-TAKEOVER-STEP acceptance 1`: `still held by window-a` with count 0 at `iso(500)`; the exact `takeover refused: old owner effects not reconciled (op-1)` text with count 1 at `iso(5000)` | pass |
| 2 | Same test: `lease` deep-equals `successor(key, stored, options)`, `report` is the same object, `reconcile` got the stored record (`Object.is`), and the lease file bytes are equal after each of the three calls | pass |
| 3 | Same test: `split('takeover refused').length - 1` on `src/coordination/lease.ts` is 1; also 1 on the base, where the method throws first | pass |
| 4 | DoD files unchanged apart from the new test, which is appended at the end of `lease.test.ts`, so the cited rows stay at `:65`, `:79`, `:135`, `:208` | pass (DoD exit 0) |
| 5 | RED TAP below, on the base `14d0be5a` plus the test (commit `6971d54c`): `store.takeoverRecord is not a function` | fail on base, as required |
| 6 | Guard sweep below; each mutant run alone against `lease.test.ts` and restored by copy from a saved original (`cmp` equal after) | each mutant fails item 1 or 2 |
| 7 | `takeover` keeps its signature and `{ lease; report }` result; its `update` change returns `step.lease`, where `step = this.takeoverRecord(...)` | reviewer-verified |
| 8 | `tests/surface/changelog-fragments.test.ts` in the DoD | pass |

Guard sweep (each guard the change adds is a step of `takeoverRecord`):
| Row | Loosened form | Result |
|---|---|---|
| G1 | `reconcile` called before `successor` | `lease.test.ts` 16 pass, 1 fail: acceptance 1, `a live lease refuses before reconcile` |
| G2 | refusal check dropped (`if (false)`) | 15 pass, 2 fail: acceptance 1, `Missing expected exception (refused)`; also Q23 `:65` |
| G3 | `reconcile` given `undefined` | 15 pass, 2 fail: acceptance 1, `reconcile gets the stored record`; also Q23 `:79` |

Lines outside the card file: `src/coordination/lease.ts` +11 -4 (15 of 16), `tests/infra/lease.test.ts` +26 -1 (27 of 30), changelog 1; total 43 of 60.

RED receipt (complete raw TAP, `node --test --test-name-pattern "T0-CLI-PROTOCOLS-TAKEOVER-STEP acceptance 1" tests/infra/lease.test.ts`, exit 1):
```text
TAP version 13
# Subtest: coordination/lease (Q23 shared ownership, generations, fencing)
    # Subtest: T0-CLI-PROTOCOLS-TAKEOVER-STEP acceptance 1: takeoverRecord refuses a live lease before reconciling and an unreconciled one with the takeover text, else returns the successor and the report, and writes no lease [R1] [R2] [R3] [R4] [R6]
    not ok 1 - T0-CLI-PROTOCOLS-TAKEOVER-STEP acceptance 1: takeoverRecord refuses a live lease before reconciling and an unreconciled one with the takeover text, else returns the successor and the report, and writes no lease [R1] [R2] [R3] [R4] [R6]
      ---
      duration_ms: 199.6543
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-CLI-PROTOCOLS-TAKEOVER-STEP\\tests\\infra\\lease.test.ts:286:3'
      failureType: 'testCodeFailure'
      error: |-
        The input did not match the regular expression /still held by window-a/. Input:
        
        'TypeError: store.takeoverRecord is not a function'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
      error: 'store.takeoverRecord is not a function'
      name: 'TypeError'
      stack: |-
        file:///D:/wt/AIDLC/T0-CLI-PROTOCOLS-TAKEOVER-STEP/tests/infra/lease.test.ts:293:31
        getActual (node:assert:609:5)
        Function.throws (node:assert:757:24)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-CLI-PROTOCOLS-TAKEOVER-STEP/tests/infra/lease.test.ts:293:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
      operator: 'throws'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-CLI-PROTOCOLS-TAKEOVER-STEP/tests/infra/lease.test.ts:293:12)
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
    1..1
not ok 1 - coordination/lease (Q23 shared ownership, generations, fencing)
  ---
  duration_ms: 208.1056
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-CLI-PROTOCOLS-TAKEOVER-STEP\\tests\\infra\\lease.test.ts:10:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 1
# suites 1
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1520.4554
```
