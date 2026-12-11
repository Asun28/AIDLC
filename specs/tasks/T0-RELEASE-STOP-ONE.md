---
id: T0-RELEASE-STOP-ONE
title: "`ReleaseRunner` saves every STOP through one private method and builds every stop directive through one function"
status: merged
branch: T0-RELEASE-STOP-ONE
worktree: D:\wt\AIDLC\T0-RELEASE-STOP-ONE
allow_paths:
  - src/loop/release-runner.ts
  - tests/scenarios/release-lease.test.ts
  - changelog.d/T0-RELEASE-STOP-ONE.md
  - specs/tasks/T0-RELEASE-STOP-ONE.md
dod_command: npm run typecheck && node --test tests/scenarios/release-lease.test.ts tests/scenarios/release.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-report-step.test.ts tests/core/release-machine.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/health-op.test.ts tests/scenarios/grace-stored.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the stored attempt, ledger, leases, ops configuration and clock of each Stop row, `ReleaseRunner.next` shall store the attempt record that it stores on the base.
  - R2. For the stored attempt, ledger, leases, ops configuration and clock of each Stop row, `ReleaseRunner.next` shall return the directive that it returns on the base.
  - R3. `src/loop/release-runner.ts` shall hold one object literal that sets `state: 'STOP'`, in the private method that each of the thirteen STOP paths calls with its stop record and disposition.
  - R4. `src/loop/release-runner.ts` shall hold one object literal of a directive of kind `stop`, in the function that builds each stop directive the runner returns.
  - R5. `changelog.d/T0-RELEASE-STOP-ONE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/release-lease.test.ts`, new test `T0-RELEASE-STOP-ONE acceptance 1`, one fixture per Stop row. The whole stored attempt deep-equals the seeded attempt with the row's base-run literals for `state`, `disposition`, `stop`, `updatedAt` and, in row 6, `healthResult`. The returned directive deep-equals its base-run literal. Ids come from the fixture and from `record`. Passes on the base. [R1] [R2] [dod arm 2]
  - 2. Same file, test `T0-RELEASE-STOP-ONE acceptance 2`. In `src/loop/release-runner.ts` the matched texts of `/\bstate: 'STOP'/g` deep-equal a list of one, and so do those of `/kind: 'stop', attemptId/g`. [R3] [R4] [dod arm 2]
  - 3. The base tests of the DoD files pass with no line changed, among them the failed-step stops of `release-report-step.test.ts`, the stops of `ops-cwd.test.ts`, the audit stops of `release-reissue.test.ts` and `tests/core/release-machine.test.ts`. `npm run typecheck` exits 0. [R1] [R2] [dod arm 1] [dod arm 2]
  - 4. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R5] [dod arm 2]
  - 5. RED receipt: the complete raw TAP of items 1 and 2 on the base. Item 2 fails with thirteen and seven matches; item 1 passes. [R3] [R4]
  - 6. Reviewer-verified against the diff. Each of the thirteen sites passes its base `makeStop` arguments and the disposition of its Stop row; `recoverOrStop` passes the narration `<cause>: <stop detail>`. [R1] [R2]
depends_on: []
budget: 125
tdd: true
sweep: "Main 429b550a, a grep for `STOP` in `src/loop/release-runner.ts`. STOP writes: `:337` (ownership), `:345`, `:356`, `:369`, `:388`, `:438`, `:443`, `:455` in `step`; `:492` in `unknownOutcome`; `:508` in `settleStep`; `:557`, `:561`, `:565` in `issue`. Stop directive literals: the `stopOut` closure `:304`, inline `:493`, `:509`, `:558`, `:562`, `:566`, and the `recoverOrStop` variant `:479` with narration `<cause>: <detail>`. `stopOut` callers that write nothing: `:305`, `:365`, `:385`. The `ReleaseDirective` type `:50` writes `kind: 'stop';` and is not matched. Dispositions: `:337` and `:561` keep the incoming one; the other eleven write `failed`, also over `recovered` at `:443` and `:455`. Text readers: `grace-once.test.ts:12`, `directive-base.test.ts:23`, `op-clock.test.ts:198`, `bench.test.ts:253`, `review-bench.test.ts:424`. Issue 539 cites the sites at fc3b8684, one to four lines lower."
forbid: [network, credentials]
non_goals:
  - "Owner decision 1 of issue 539: whether the ownership stop and the `release-auth` stop of `issue` store `failed`, as the machine's own `release-auth` stops do (`src/core/release-machine.ts:81`, `:91`). Both keep the incoming disposition"
  - "Owner decision 2 of issue 539: whether runner stops go through the disposition rule of `transitionRelease`. The recovery stops keep writing `failed` over `recovered`"
  - "the stops that `transitionRelease` writes, and any change of a stop record, its text or the order of checks"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Item 1 compares the whole stored attempt and the whole directive, not chosen fields (T0-SHIP-CI-WAIT-RESULTS). Item 2 asserts on the matched texts (T0-TEMP-CHECKOUT-BENCH). Write both regexes through a script file that builds each backslash with String.fromCharCode(92), and read their bytes back before RED (T0-GATE-LINE-SHIP, T0-MERGE-TOKEN-ONE). Bind each override object to a const before passing it, if tsc refuses an excess property (T0-LEASE-RULES-CORE). The guard sweep swaps the disposition argument of rows 1, 7, 8 and 12 and drops the narration prefix of row 14 (T0-JOURNAL-PAYLOAD-AUDIT). The module function `stopOut` stays unexported: `export-importers.test.ts` requires an importer for each exported value. No new src file, so the bench startFsCalls count does not move; run `npm run build && npm run bench -- --check` before the first review (docs/OPERATIONS.md, Loop benchmark). Wait for the DoD exit; edit no test while a run reads it; check `loopDod.timedOut` and cite the loop-run DoD time (T0-TEMP-CHECKOUT-REPRO, T0-LOCK-ORDER-HARNESS, T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. release-runner.ts is not in the verify-card-run-writes coverage record. Busy: T0-LEASE-RULES-LOOP (running) changes `release-runner.ts:185`; after its PR merges, the lane re-checks every line of the sweep. Base DoD tests on main 429b550a, without typecheck and new tests: 193 s, 200 tests, 197 pass, 3 skipped. Issue 539, audit index 532; card 1 of 1."
---

# T0-RELEASE-STOP-ONE

From issue 539 (audit index 532). Card 1 of 1.

## Deliverable
`ReleaseRunner` writes each STOP through one private method. Each stop path stores and returns what it does on the base.

## Design
- A private method of `ReleaseRunner` saves `{ ...attempt, state: 'STOP', stop, disposition }` and returns the stop directive of the saved attempt. Each of the thirteen sites calls it with its base `makeStop` call and the disposition of its Stop row. A site that keeps the incoming disposition passes `attempt.disposition`.
- One module function, not exported, builds `{ attempt, directive: { kind: 'stop', attemptId, stop, narration } }`. The narration is the stop detail unless the caller passes one. The private method, the three `stopOut` callers of `step` and `recoverOrStop` call it. The card deletes the `stopOut` closure of `step` and the six inline directive literals.

## Stop rows
Fixtures of `tests/scenarios/release-lease.test.ts`: `stored(fx, state, overrides)`, `hold`, `record`, `releaseRunner(fx, extra)` with `opsConfigured()` unless the row names other ops. Each row runs `next` once on the stored attempt.

| Row | Stored attempt and other state | Ops | Reason | Disposition | Site |
|---|---|---|---|---|---|
| 1 | `STAGE`; an `env:staging` lease of `actorB` acquired 20 minutes before now | default | `ownership` | `pending` | `:337` |
| 2 | `PREPARE`, target `package`, no environment, step `package-run-proof` `failed` | default | `release-health` | `failed` | `:345` |
| 3 | `PREPARE` | all roles but `deploy` | `release-config` | `failed` | `:356` |
| 4 | `STAGE`, steps `stage-deploy` `succeeded` and `stage-verify` `failed` | default | `release-health` | `failed` | `:369` |
| 5 | `STAGE`, step `stage-deploy` `failed` | default | `release-health` | `failed` | `:388` |
| 6 | `OBSERVE`, a `healthWindow` whose end plus the maximum wait is before now; `signals` returns `[]` | default | `release-health` | `failed` | `:438` |
| 7 | `RECOVER`, target `production`, disposition `recovered`, step `recover-verify` `failed` | default | `release-health` | `failed` | `:443` |
| 8 | `RECOVER`, target `production`, disposition `recovered`, step `recover` `failed` | default | `release-health` | `failed` | `:455` |
| 9 | `STAGE`, deadline earlier than now by more than the goal's `graceMs`; an `intended` record of the attempt | default | `time` | `failed` | `:492` |
| 10 | `STAGE`; a `succeeded` `rollback` record with key `<attempt id>:stage-deploy:c1` | default | `audit` | `failed` | `:508` |
| 11 | `STAGE` | all roles but `deploy` | `release-config` | `failed` | `:557` |
| 12 | `STAGE` | `deploy` with `triggersPublication: true` | `release-auth` | `pending` | `:561` |
| 13 | `STAGE` | `deploy` with `cwd: 'missing'` | `release-config` | `failed` | `:565` |
| 14 | `APPLY`, target `production`, step `apply-deploy` `failed` | all roles but `recover` | `rollback-auth` | `failed` | `:479`, narration `production apply failed: <detail>` |

Row 13's detail holds `path.resolve(fx.tmp, 'missing')`; the row builds it from the fixture directory.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/release-lease.test.ts tests/scenarios/release.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-report-step.test.ts tests/core/release-machine.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/health-op.test.ts tests/scenarios/grace-stored.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 2 fails on the base and passes after; item 1 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/loop/release-runner.ts` (thirteen sites at 3 lines, the closure, `recoverOrStop`, two helpers) | 50 |
| `tests/scenarios/release-lease.test.ts` (fourteen rows, the loop, the scan) | 66 |
| Changelog fragment | 1 |
| Margin | 8 |
