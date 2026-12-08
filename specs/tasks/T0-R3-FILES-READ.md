---
id: T0-R3-FILES-READ
title: "`completeEnvelope` moves from the card runner to `src/review/formal-artifacts.ts`, behind one reader of a reservation's result envelope"
status: merged
branch: T0-R3-FILES-READ
worktree: D:\wt\AIDLC\T0-R3-FILES-READ
allow_paths:
  - src/review/formal-artifacts.ts
  - src/loop/card-runner.ts
  - tests/surface/review-ids-once.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-R3-FILES-READ.md
  - specs/tasks/T0-R3-FILES-READ.md
dod_command: npm run typecheck && node --test tests/surface/review-ids-once.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-r3-areas.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance [79]:" tests/surface/review-bench.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/review/formal-artifacts.ts` shall hold `completeEnvelope` with the parameters, body and return type of the card-runner method of that name at the base.
  - R2. `src/review/formal-artifacts.ts` shall export one reader that returns `completeEnvelope` of the parsed `<stem>.result.json` of a review directory for a supplied review invocation.
  - R3. `repairCanonical` and `retainedFormalResult` shall read the result envelope through the R2 reader.
  - R4. For the same state, clock, configuration and envelope files, the card runner shall recover, repair and commit the results, and append the journal events, that it does on the base.
  - R5. The text of `src/loop/card-runner.ts` shall not hold `completeEnvelope`.
  - R6. The Module map sentence on `src/review/formal-artifacts.ts` in `docs/ARCHITECTURE.md` shall also state (a) that the module checks a result envelope against its review invocation.
  - R7. `changelog.d/T0-R3-FILES-READ.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/review-ids-once.test.ts`, new test `T0-R3-FILES-READ acceptance 1`: the matched texts of `/completeEnvelope/g` in `src/loop/card-runner.ts` are `[]`. RED on the base. [R5] [dod arm 1] [dod arm 2]
  - 2. The base tests of the DoD files pass with no line changed, among them the envelope checks of `t0-flow.test.ts` (T1-ENV2, T1-ENV3: an empty, foreign, inconsistent or keyless envelope recovers nothing; the policy hash at `:3564-3568`), the retained results and the three cases of T0-R3-FILES-PUBLISH acceptance 2 in `r3-fallback.test.ts`, `enum-once.test.ts` and `fault-points.test.ts`. [R1] [R2] [R3] [R4] [dod arm 2]
  - 3. RED receipt: the complete raw TAP of item 1 on the base, failing. [R5]
  - 4. Guard sweep in the attempt evidence, each row alone in a scratch copy, the named test file run alone: the rows of section Guard sweep. [R1] [R2] [R3] [R4]
  - 5. Reviewer-verified against the diff: the base method body and the moved function body differ only in indentation and the `private`/`function` keyword, and each changed line of `card-runner.ts` is a site of section Sites, the removed method or an import. [R1] [R3]
  - 6. `npm run typecheck` passes `layers.test.ts`, `export-importers.test.ts` and `module-map.test.ts` through `check:tree` (a path function the card runner no longer imports loses its export), and the third DoD arm passes. [R2] [R6] [dod arm 1] [dod arm 3]
  - 7. The Module map text states R6 (a) (reviewer-verified against the diff). [R6]
  - 8. The changelog line states R7 (reviewer-verified against the diff), and `changelog-fragments.test.ts` passes. [R7] [dod arm 2]
depends_on: [T0-R3-FILES-PUBLISH]
budget: 145
tdd: true
sweep: "Main a230896a, before T0-R3-FILES-NAMES and T0-R3-FILES-PUBLISH; line numbers move with them. `completeEnvelope` `src/loop/card-runner.ts:2919-2970` (doc `:2919-2925`, body `:2927-2969`), called at `:2809` (`repairCanonical`) and `:2897` (`retainedFormalResult`), each on the parsed `<stem>.result.json`. It reads `PreReviewOutcome.options` and `RunStatus.options` (`src/core/types.ts`), `parseVerdict` and `FindingSnapshot` (`src/core/review-policy.ts`) and `PanelResult` (`src/review/pre-review.ts`), all importable from `src/review`; `PreReviewOutcome` and `RunStatus` have no other use in card-runner.ts, so they leave its import. Pins: `t0-flow.test.ts:2696-2760` (T1-ENV2), `:2908-2941` (T1-ENV3), `:3216-3261`, `:3564-3568`; `enum-once.test.ts:94`; `r3-fallback.test.ts:499-525` and T0-R3-FILES-PUBLISH acceptance 2, whose third case guards the `invocationId` check. Estimate (added plus deleted): the method 53 out and 53 in; the reader 5; two call sites 4; card-runner imports 4; formal-artifacts imports 6 and one export dropped 2; review-ids-once.test.ts 4; ARCHITECTURE.md 2; changelog 1; total 134."
forbid: [network, credentials]
non_goals:
  - "a change of what `completeEnvelope` accepts, or a zod schema for the envelope (issue 565, later and separate)"
  - "the R2 failure marker and the reviewer's sidecar and log"
hygiene: "Issue 565 (audit index 532), card 3 of 3; the issue's acceptance is item 1 and the r3-fallback recovery tests of item 2. Lessons checked 2026-12-08: grep tests for a comment's text before moving it (T0-GATE-LINE-CORE); assert on matched lists (T0-TEMP-CHECKOUT-BENCH); no git checkout of a probe (T1-DOD-GATE-FIXTURES-SCAFFOLD); own TEMP and TMP (T0-BUDGET-COUNT-RULE); check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL). verify-card-run-writes covers `CardRunner.formalReview`: no store write or journal append changes, in sync. Unloaded, each file alone: t0-flow 85 s, fault-points 34 s. Depends on T0-R3-FILES-PUBLISH, which changes the two call lines this card changes."
doc_sync: "docs/ARCHITECTURE.md (Module map)"
---

# T0-R3-FILES-READ

From issue 565 (audit index 532), card 3 of 3, after T0-R3-FILES-PUBLISH.

## Deliverable
The validation of the R3 result envelope moves from the card runner into `src/review/formal-artifacts.ts`, and the card runner reads an envelope through one module reader with the same results.

## Sites
`src/loop/card-runner.ts` at main a230896a.

| Site | Method | Becomes |
|---|---|---|
| `:2809` | `repairCanonical` | the R2 reader for `stem` and `decided` |
| `:2897` | `retainedFormalResult` | the R2 reader for `fileStem` and `pending` |
| `:2919-2970` | `completeEnvelope` | removed; the module holds it |

## Guard sweep
- G1. `completeEnvelope` skips its `invocationId` check: `r3-fallback.test.ts` T0-R3-FILES-PUBLISH acceptance 2, third case (a complete envelope with only `invocationId` changed), fails. The T1-ENV2 fixture with `r3:someone-else` has no verdict, so it does not guard this check.
- G2. `completeEnvelope` accepts a decided outcome with no verdict: a T1-ENV3 test of `t0-flow.test.ts` fails.
- G3. The R2 reader reads `<stem>.json`: the retained-result tests of `r3-fallback.test.ts` fail.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/review-ids-once.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-r3-areas.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance [79]:" tests/surface/review-bench.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every base test passes on both.

## PR summary

### What
`src/review/formal-artifacts.ts` now checks an R3 result envelope against its review invocation. The card runner reads each envelope through the module reader `readCompleteEnvelope`. The recovered results and the journal events stay the same.

### Why / Intent
Issue 565, card 3 of 3, after PRs 918 and 921. The envelope check was a private method of the card runner, away from the envelope writer. A zod schema for the envelope is a later, separate change.

### How / Behaviour
`completeEnvelope` moves with its base body; only the indentation and the `private`/`function` keyword change. `readCompleteEnvelope(reviewDir, stem, invocation)` reads `<stem>.result.json` and returns what `completeEnvelope` returns for it. `repairCanonical` and `retainedFormalResult` call the reader.

### System impact
No behaviour change. No file under `.review/` changes its name, keys or bytes.
CLI/API/state compatibility: No command, option, exit code or stored record changes. `resultPath` is no longer exported.
Performance and resource lifetime: No new file under `src/`, so the bench start count does not change.
Concurrency and locking: Locks, store writes and journal appends are unchanged.

### Security
No new input, path or output.
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: the check accepts the same envelopes as before.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
Acceptance 1 in `review-ids-once.test.ts` fails on main and passes after. The base envelope tests pass unchanged.
Failure cases: The foreign, empty, inconsistent and keyless envelopes of `t0-flow.test.ts` and `r3-fallback.test.ts`.
Evidence and verification limits: The DoD result and the guard sweep are in Attempt evidence.

### Risk
Low. The body moves unchanged and the two call sites read the same file.
Failure and detection: A changed check fails the T1-ENV2, T1-ENV3 or retained-result tests.
Rollback and state recovery: Revert the commit. Envelopes written before or after read the same.

### Ownership
Card T0-R3-FILES-READ, issue 565.

### Docs
The Module map of `docs/ARCHITECTURE.md` and `changelog.d/T0-R3-FILES-READ.md`.

## Attempt evidence

Attempt 1 RED: commit 0be8acf8 holds the test file alone on main c2869136. The run `node --test --test-name-pattern "T0-R3-FILES-READ acceptance 1" tests/surface/review-ids-once.test.ts` exits 1 (complete raw TAP):

```text
TAP version 13
# Subtest: T0-R3-FILES-READ acceptance 1: src/loop/card-runner.ts holds no completeEnvelope [R5]
not ok 1 - T0-R3-FILES-READ acceptance 1: src/loop/card-runner.ts holds no completeEnvelope [R5]
  ---
  duration_ms: 3.5036
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-R3-FILES-READ\\tests\\surface\\review-ids-once.test.ts:36:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   'completeEnvelope',
    +   'completeEnvelope',
    +   'completeEnvelope'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'completeEnvelope'
    1: 'completeEnvelope'
    2: 'completeEnvelope'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-R3-FILES-READ/tests/surface/review-ids-once.test.ts:38:10)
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
# duration_ms 104.3755
```

DoD on the candidate: exit 0 in 99 s. Typecheck suite 266 of 266 pass; DoD files 337 of 337 pass; review-bench arm 2 of 2 pass.

Guard sweep: each row alone in a scratch copy of the worktree, the named file run alone (script `sweep.mjs`, TEMP and TMP owned per row).

| Row | Mutation | File | Result |
|---|---|---|---|
| G1 | `completeEnvelope` without its `invocationId` check | `r3-fallback.test.ts` | 46 of 47 pass; fails T0-R3-FILES-PUBLISH acceptance 2 "names another invocation" |
| G2 | a decided outcome accepted with no verdict | `t0-flow.test.ts` | 110 of 111 pass; fails T1-REVIEW-FINDINGS-4 (the T1-ENV3 test, `:2884`) |
| G3 | the reader reads `<stem>.json` | `r3-fallback.test.ts` | 45 of 47 pass; fails the retained-effort test and T0-REVIEW-INPUT-STEPS acceptance 3 |

| Item | Proof | Result |
|---|---|---|
| 1 | `review-ids-once.test.ts` T0-R3-FILES-READ acceptance 1 | fails on c2869136, passes on the candidate |
| 2 | DoD arm 2, no base test line changed | 337 of 337 pass |
| 3 | RED TAP above | exit 1, 0 of 1 pass |
| 4 | Guard sweep table | G1, G2, G3 each fail as named |
| 5 | diff of `card-runner.ts`: the removed method, two call lines, two import lines | reviewer-verified |
| 6 | `npm run typecheck` (`check:tree`, `layers`, `export-importers`, `module-map`) and DoD arm 3 | 266 of 266; 2 of 2 pass |
| 7 | Module map sentence on `formal-artifacts.ts` | reviewer-verified |
| 8 | `changelog.d/T0-R3-FILES-READ.md`, `changelog-fragments.test.ts` | passes |

verify-card-run-writes: the change adds, removes or reorders no store write or journal append in `CardRunner`; the moved function reads only.
