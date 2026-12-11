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
