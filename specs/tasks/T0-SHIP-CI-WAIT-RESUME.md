---
id: T0-SHIP-CI-WAIT-RESUME
title: "`card next` on a CI WAIT that passes its stops calls `resumeCi` on the retained PR through `ship`'s checks, under a new fenced merge operation, with no review pool step or review decision"
status: merged
branch: T0-SHIP-CI-WAIT-RESUME
worktree: D:\wt\AIDLC\T0-SHIP-CI-WAIT-RESUME
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/ci-wait-resume.test.ts
  - tests/scenarios/ci-wait-guards.test.ts
  - changelog.d/T0-SHIP-CI-WAIT-RESUME.md
  - specs/tasks/T0-SHIP-CI-WAIT-RESUME.md
dod_command: npm run typecheck && node --test tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/review-block.test.ts tests/scenarios/run-driver.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `card next` selects a CI WAIT that no stop of card T0-SHIP-CI-WAIT-GUARDS applies to, the card runner shall pass the checks `ship` makes before its ship path call, each refusal with `ship`'s outcome.
  - R2. The card runner shall record a resume's `merge` intent with effects `ci` and `merge` under the lease fence, or reuse an unissued one of the same card, target, candidate digest and owner generation, as `ship` does.
  - R3. When the checks of R1 pass, the card runner shall call `resumeCi` once, with `ciWait.pr` and a request naming the card id, the configured base, the run's mode and candidate sha, and the run deadline as `mergeBy`.
  - R4. A resume shall make no review request, pool admission, settlement or cancellation, and record no review invocation or decision.
  - R5. When `resumeCi` returns `review-blocked` or `review-no-verdict`, the card runner shall mark the operation failed and store STOP with reason `review` naming the outcome, keeping `ciWait`.
  - R6. The card runner shall apply any other `resumeCi` result as `applyShipResult` applies a ship result, apart from R4.
  - R7. The card runner shall remove `ciWait` in the write that stores CLOSE after a resume and keep it on every other resume result.
  - R8. When `resumeCi` throws, the card runner shall settle the operation as for a `ship` that throws and rethrow, with no pool step.
  - R9. A resume shall leave the operation of the earlier ship with its status and result.
  - R10. `changelog.d/T0-SHIP-CI-WAIT-RESUME.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/ci-wait-resume.test.ts`: a card built to a ready candidate with an R3 pass, the `failed` merge operation of an earlier ship, a bound `ciWait` for PR 42, and a ship path that records `ship` and `resumeCi` calls and returns a scripted result. One subtest per row; each asserts the review ledger and the review queue records deep-equal to those before the call. RED before this card. [R4] [dod arm 2]
  - 2. `merged`: one `resumeCi` call with PR 42 and the request of R3; no `ship` call; directive `close`; no stored `ciWait`; one new `merge` operation with effects `ci` and `merge`; the earlier operation unchanged. [R2] [R3] [R6] [R7] [R9]
  - 3. The verdict file replaced by a block for the candidate, giving `review-blocked`; then, a separate row, removed, giving `review-no-verdict`. Each: STOP `review` naming the outcome, the operation `failed`, `ciWait` kept. [R5]
  - 4. `ci-timeout`: the state, stop reason and operation status that the same result gives through `ship` on a twin fixture without `ciWait`; `ciWait` kept. [R6] [R7]
  - 5. A `leases` whose `fence` throws `FencedError` once, after the assessment: STOP `ownership` stored, no new operation, no call. [R1] [R2]
  - 6. An unissued `merge` intent of the same card, target, digest and generation seeded: one call, under that intent, with no second intent. [R2]
  - 7. A `resumeCi` that throws: the error rethrown, the new operation UNKNOWN with its result owed, `ciWait` kept. [R8]
  - 8. `tests/scenarios/ci-wait-guards.test.ts`: the three wait rows of T0-SHIP-CI-WAIT-GUARDS acceptance 4 now expect one `resumeCi` call, from a ship path whose `resumeCi` merges, and directive `close`. Only those rows change. [R1] [R3] [dod arm 2]
  - 9. The `allowShip` boundary and the drift re-read are the calls `ship` makes, before `markIssued` (reviewer-verified against the diff); `run-driver.test.ts` and `review-block.test.ts` pass unchanged. [R1] [dod arm 2]
  - 10. Every other test of the DoD files that exists before this card passes with no line changed. [R6] [dod arm 2]
  - 11. The fragment of R10 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R10] [dod arm 2]
depends_on: [T0-SHIP-CI-WAIT-GUARDS, T0-SHIP-CI-MERGE-BY]
budget: 150
tdd: true
diagnosis:
  root_cause: "`GitHubShipPath.resumeCi` (src/delivery/github-ship.ts:332, card T0-SHIP-CI-RESUME) has no caller, so a CI WAIT can only wait (issue 614)."
  same_class: "None: `ship` is the one other caller of a ship path effect."
sweep: "git grep at main f43aac8f. `ship`: card-runner.ts:1831-2007; allowShip at :1855; fence and intent at :1872-1888, intent reuse at :1879; queue at :1905-1942; drift re-read at :1946-1996; call at :2001; `settleThrownShip` at :2015 takes the queue key. `applyShipResult` at :3404: review recording at :3455-3487, queue settlement at :3488-3501, `finish` at :3512, merged at :3540. Pool steps are pinned by review-block.test.ts:585 and :729, the boundary by run-driver.test.ts:175, the throw by ship-throw.test.ts."
non_goals:
  - "`ciWait` on results other than CLOSE, the parity proof of the other outcomes and the ARCHITECTURE text of the resume: card T0-SHIP-CI-WAIT-RESULTS"
  - "the `ci-timeout` that stores a CI wait: card T0-SHIP-CI-WAIT-ON; here it stops as for a ship"
  - "fault stages for the resume: card T0-SHIP-CI-WAIT-FAULTS"
  - "the PR view after the merge, the check-run read and the merge-state read, which accept a timed-out receipt: unchanged, a follow-up issue"
hygiene: "Owner comment of 2026-12-01 and decisions A and B of 2026-12-06 on issue 614: the resume spends no review admission or decision and leaves review counters unchanged; it checks the live lease fence, the standing review and the card deadline before the merge, under a new fenced operation. It runs inside `ship`, so the checks are one code path. A verdict that changed under a standing pass stops the card for a person (R5). verify-card-run-writes: card-runner.ts is in its coverage record; no run reaches the path until T0-SHIP-CI-WAIT-ON creates a `ciWait`, and T0-SHIP-CI-WAIT-FAULTS adds its stage before that, so fault-points.test.ts runs unchanged here. Ten newest lessons of docs/LESSONS.md checked on 2026-12-06: complete RED TAP (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL); TEMP and TMP outside the profile in a lane scratch directory (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE); one subtest per row (T0-GRACE-STORED-GE); the rest do not apply. Estimate (added plus deleted, a changed line counted twice): card-runner.ts 42, ci-wait-resume.test.ts 94 (fixture 22, row 2 16, rows 3 14, row 4 8, rows 5 to 7 34), ci-wait-guards.test.ts 6, changelog 1; 143."
---

# T0-SHIP-CI-WAIT-RESUME

From issue 614. Order: T0-SHIP-CI-WAIT and T0-SHIP-CI-MERGE-BY, T0-SHIP-CI-WAIT-GUARDS, this card, then T0-SHIP-CI-WAIT-RESULTS, -FAULTS, -ON, -DOCS.

## Deliverable
`card next` resumes a CI WAIT on its retained PR under the checks and the fence of a ship, spends no review, and merges only before the card deadline. No code stores a CI wait yet, so the loop behaves as on main.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/review-block.test.ts tests/scenarios/run-driver.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new resume rows and the changed guard rows pass; every other DoD test passes unchanged.

## PR summary

### What
`card next` on a CI wait now resumes the retained PR. It calls `resumeCi` on that PR and merges it when its checks pass.
Before, `card next` returned a wait on PR 42 and called nothing. After, it calls `resumeCi` once and returns `close` on a merge.

### Why / Intent
Issue 614: `GitHubShipPath.resumeCi` had no caller, so a CI wait could only wait. The owner decided that a resume spends no review and runs inside `ship`. A separate resume function was not chosen, because it would copy the checks of `ship`.

### How / Behaviour
`act` sends a CI WAIT that no stop of `assess` replaced to `ship` with the PR number. `ship` runs its usual checks, fence and merge intent, with effects `ci` and `merge` only. It skips the review queue request and admission, and calls `resumeCi` with the run deadline as `mergeBy`. `applyShipResult` records no review decision and settles no pool request for a resume. It stops the card with reason `review` on `review-blocked` or `review-no-verdict`, and removes `ciWait` when it stores CLOSE. A write that changes the stored state during a resume journals its `CARD_STATE`, as during a ship.

### System impact
CLI/API/state compatibility: no command, option or configuration key changes. `applyShipResult` gains an optional last parameter. A run record with a bound `ciWait` now reaches `resumeCi`; no code stores one yet, so runs on main behave as before.
Performance and resource lifetime: a resume makes the same ship path calls as the CI part of a ship. It starts no other process.
Concurrency and locking: the resume takes the card lease lock for its fence and intent, as a ship does. A fenced owner stores STOP `ownership` and calls nothing.

### Security
Permissions and trust boundaries: Not applicable: the resume uses the ship path the run already uses, with the same account guard.
Untrusted input: the PR number comes from the stored `ciWait`, which the run record schema parses. The ship path encodes its own output.
Secrets and personal data: Not applicable: no new text reaches logs or records apart from the stop detail, which names the PR and the outcome.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/ci-wait-resume.test.ts` drives a card with an R3 pass, a failed earlier merge operation and a CI wait on PR 42. Each row checks that the review ledger and the review queue records do not change.
Failure cases: a review block or a missing verdict, a CI timeout, a fenced owner, a reused intent and a `resumeCi` that throws each have a row.
Evidence and verification limits: the DoD result and the guard sweep are in the card. CI runs the full suite and the build.

### Risk
Medium: the change adds a merge path. It runs only for a stored `ciWait`, and no code stores one yet.
Failure and detection: a wrong resume shows as a STOP with its reason, or as a merge operation that is `failed` or `UNKNOWN` in `aidlc ops`.
Rollback and state recovery: revert the commit. A run with a `ciWait` then waits again, as before.

### Ownership
Card T0-SHIP-CI-WAIT-RESUME, issue 614.

### Docs
`changelog.d/T0-SHIP-CI-WAIT-RESUME.md`. The ARCHITECTURE text of the resume belongs to card T0-SHIP-CI-WAIT-RESULTS.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22.23.1. Effort: medium, as the directive gave (lane effort high). Card base: origin/main fee5908f (after PRs 829, 836 and 837).

Sites named by the card `sweep`, checked on fee5908f: `ship` moved from `card-runner.ts:1831-2007` to `:1848-2024`; `allowShip` from `:1855` to `:1872`; fence and intent from `:1872-1888` to `:1889-1905`, intent reuse at `:1896`; queue from `:1905-1942` to `:1922-1959`; drift re-read from `:1946-1996` to `:1963-2013`; call from `:2001` to `:2018`; `settleThrownShip` from `:2015` to `:2032`. `applyShipResult` moved from `:3404` to `:3421`: review recording at `:3472-3504`, queue settlement at `:3508-3518`, `finish` at `:3529`, merged at `:3557`. T0-SHIP-CI-WAIT-GUARDS moved its stops into `assess` (`ciWaitStop`, `:1223`), so the resume starts in the `act` WAIT case only for a CI WAIT no stop replaced. `GitHubShipPath.resumeCi` is at `github-ship.ts:334`; `ShipRequest.mergeBy` is unchanged. No requirement changed meaning.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/ci-wait-resume.test.ts`: fixture `withResume` (build, an earlier ship that records an R3 pass and a `failed` merge operation, then `ciWait` PR 42), a ship path that records `ship` and `resumeCi` calls; `cardNext` asserts the stored review ledger and the review queue files deep-equal those before each resume call. One subtest per row. RED on base (TAP below) | pass |
| 2 | "acceptance 2: merged": directive `close`, calls `[['resumeCi', {cardId, base 'main', mode 'remote', candidateSha, mergeBy: run deadline}, 42]]`, stored `ciWait` undefined, the call's `CARD_STATE` events `[['BUILD', 'CLOSE']]` (guard sweep G2), one new operation `merge` with effects `['ci', 'merge']` and status `succeeded`, earlier operation deep-equal | pass |
| 3 | "acceptance 3: review-blocked with the verdict file a block" and "acceptance 3: review-no-verdict with the verdict file removed": stop reason `review`, detail names the outcome, stored STOP, `ciWait` kept, new operation `failed` | pass |
| 4 | "acceptance 4: ci-timeout": twin without `ciWait` through `ship` gives `[STOP, ci, [failed]]`; the resume gives the same, with `ciWait` kept and one `resumeCi` call | pass |
| 5 | "acceptance 5": `fence` throws `FencedError` on its first call (the ship's fence; `assess` makes none): stored STOP `ownership`, no new operation, no call | pass |
| 6 | "acceptance 6": a seeded `intended` merge intent is the only new operation and ends `succeeded`; one `resumeCi` call | pass |
| 7 | "acceptance 7": the thrown error is rethrown (same object), the new operation `UNKNOWN`, its `OPERATION_RESULT` (`UNKNOWN`, `ship-threw`) journaled through the owed entry, `ciWait` kept | pass |
| 8 | `tests/scenarios/ci-wait-guards.test.ts`: the three acceptance 4 wait rows now assert `[directive kind, calls]` deep-equal `['close', ['resumeCi 42']]`; the helper's `resumeCi` records the call and merges through `DryRunShipPath`. No other row changed. RED on base | pass |
| 9 | Diff: a resume runs every line of `ship` up to `markIssued`, `allowShip` and `shipDrift` included; only the queue section (`if (key !== undefined)`) and the queue cancels are skipped. `run-driver.test.ts` and `review-block.test.ts` pass unchanged in the DoD run | reviewer, pass |
| 10 | DoD run below: every DoD file passes; `git diff fee5908f -- tests/` changes no existing line outside the acceptance 4 wait rows and the helper of `ci-wait-guards.test.ts` | pass |
| 11 | `changelog.d/T0-SHIP-CI-WAIT-RESUME.md`; `tests/surface/changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |

Budget (added plus deleted outside the card file, `git diff --numstat fee5908f`): `card-runner.ts` 41, `ci-wait-resume.test.ts` 98, `ci-wait-guards.test.ts` 9, changelog 1: 149 of 150. The queue section of `ship` is wrapped in `if (key !== undefined) {` without a new indent, since an indent of its 36 lines would count 72 more.

verify-card-run-writes: `CardRunner.next`, `CardRunner.ship` and `CardRunner.applyShipResult` are covered. A resume adds no write of its own: it runs the writes of `ship` and `applyShipResult` under `storedState`, so each change of the stored state carries its `CARD_STATE` (acceptance 2 checks `[['BUILD', 'CLOSE']]`). No drive of `tests/scenarios/fault-points.test.ts` reaches a resume, since no code stores a `ciWait` yet (card hygiene: T0-SHIP-CI-WAIT-FAULTS adds that stage). The file passes unchanged in the DoD run.

### Guard sweep

Each mutant is one pattern edit whose anchor occurs exactly once (checked before the edit). `ci-wait-resume.test.ts` and `ci-wait-guards.test.ts` ran against each mutant, and the source was restored from the bytes read before the edit. Script: `D:\tmp\aidlc-resume\sweep\run.mjs`, outside the worktree. G2 survived its first run; acceptance 2 then gained the `CARD_STATE` assertion, and G2 was run again and caught.

```
G1 no resume in the WAIT case: KILLED by guards acc 4 rows 8, 9, 10 and resume rows 13 to 19
G1b every WAIT goes to ship: KILLED by guards 12 R3 decision 2: the WAIT of a running operation ... stays WAIT
G2 storedState without the CI WAIT clause: first run SURVIVED; with the CARD_STATE assertion KILLED by 13 acc 2 merged
G3 resume intent with the five ship effects: KILLED by 13 acc 2 merged
G4 resume makes the review request and admission: KILLED by 13 acc 2, 14 and 15 acc 3 (queue records changed)
G7 resume records the review decision: KILLED by 14 acc 3 review-blocked, 15 acc 3 review-no-verdict
G8 resume settles the pool request: KILLED by guards acc 4 rows 8, 9, 10 and resume rows
G9 CLOSE keeps ciWait: KILLED by 13 acc 2 merged
G10a every failed resume result stops for review: KILLED by 16 acc 4 ci-timeout
G10b only review-blocked stops for review: KILLED by 15 acc 3 review-no-verdict
G10c review stop without the resume check (ran against finding-identity.test.ts and pre-existing.test.ts): KILLED by finding-identity 2, 3, 4, 6 and pre-existing 10
G11 resume calls ship: KILLED by guards acc 4 rows 8, 9, 10 and resume rows
```

Guards with no killing row:
- G6, the `key !== undefined` test before each `queue.cancel` (settle of a throw, failed re-read, drift): `equivalent:` `ReviewQueue.cancel` with an absent key finds no request and writes nothing (`review-queue.ts:323-326`), so the queue records and the drift narration are the same; G6 (the throw path) ran and survived with the acceptance 7 queue check green. The tests stay because `cancel` takes a `string`.
- `resume !== undefined` in the CLOSE patch that removes `ciWait`: dropped, a plain ship that merges would remove a `ciWait` bound to another candidate. No DoD row reads `ciWait` after such a ship (`ci-wait-select.test.ts` acceptance 5 checks the request and `close` only), and that file is outside `allow_paths`. Not caught.
- `mergeVerified` in the same patch: dropped, an unverified resume merge (stored WAIT) would remove `ciWait`. The fixture ship path is `dry-run`, which always verifies; `ciWait` on results other than CLOSE is card T0-SHIP-CI-WAIT-RESULTS. Not caught.
- The `allowShip` boundary and `shipDrift` run for a resume because they come before `markIssued` in `ship`; no resume row drives them (acceptance 9, reviewer-verified).

### RED

Commit 62530c8a (tests only; the run used `src/loop/card-runner.ts` of fee5908f, so the base sources). Command: `node --test tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts`, exit 1, tests 19, pass 9, fail 10. The nine passing rows are the unchanged rows of `ci-wait-guards.test.ts`. Each failure is the wait that main returns in place of the resume. Complete TAP:

```
TAP version 13
# Subtest: acceptance 2: card next stops for ci when the checkpoint owner generation is one higher than the run, keeping the checkpoint [R2] [R3] [R5]
ok 1 - acceptance 2: card next stops for ci when the checkpoint owner generation is one higher than the run, keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 9461.578
  type: 'test'
  ...
# Subtest: acceptance 2: card next stops for ci when the run has no ownerGeneration, keeping the checkpoint [R2] [R3] [R5]
ok 2 - acceptance 2: card next stops for ci when the run has no ownerGeneration, keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 9670.718
  type: 'test'
  ...
# Subtest: acceptance 2: card next stops for ci when the checkpoint base is dev against main, keeping the checkpoint [R2] [R3] [R5]
ok 3 - acceptance 2: card next stops for ci when the checkpoint base is dev against main, keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 9207.4024
  type: 'test'
  ...
# Subtest: acceptance 2: card next stops for ci when the checkpoint base is origin/origin/main against main, keeping the checkpoint [R2] [R3] [R5]
ok 4 - acceptance 2: card next stops for ci when the checkpoint base is origin/origin/main against main, keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 9153.7758
  type: 'test'
  ...
# Subtest: acceptance 2: card next stops for ci when the owner generation and the base both differ (the generation wins), keeping the checkpoint [R2] [R3] [R5]
ok 5 - acceptance 2: card next stops for ci when the owner generation and the base both differ (the generation wins), keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 8659.2687
  type: 'test'
  ...
# Subtest: acceptance 2: card next stops for ci when the checkpoint base is dev/origin/main against dev/main, keeping the checkpoint [R2] [R3] [R5]
ok 6 - acceptance 2: card next stops for ci when the checkpoint base is dev/origin/main against dev/main, keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 9067.1848
  type: 'test'
  ...
# Subtest: acceptance 2: card next stops for ci when the base differs and the ship path has no resumeCi (the base wins), keeping the checkpoint [R2] [R3] [R5]
ok 7 - acceptance 2: card next stops for ci when the base differs and the ship path has no resumeCi (the base wins), keeping the checkpoint [R2] [R3] [R5]
  ---
  duration_ms: 8722.3085
  type: 'test'
  ...
# Subtest: acceptance 4: card next resumes PR 42 for checkpoint base origin/main against configured main (T0-SHIP-CI-WAIT-RESUME acceptance 8) [R3] [R6]
not ok 8 - acceptance 4: card next resumes PR 42 for checkpoint base origin/main against configured main (T0-SHIP-CI-WAIT-RESUME acceptance 8) [R3] [R6]
  ---
  duration_ms: 9403.6622
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESUME\\tests\\scenarios\\ci-wait-guards.test.ts:81:3'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    + actual - expected
    
      [
    +   'wait',
    +   []
    -   'close',
    -   [
    -     'resumeCi 42'
    -   ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'close'
    1:
      0: 'resumeCi 42'
  actual:
    0: 'wait'
    1:
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-guards.test.ts:84:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-guards.test.ts:40:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-guards.test.ts:82:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 4: card next resumes PR 42 for checkpoint base main against configured origin/main (T0-SHIP-CI-WAIT-RESUME acceptance 8) [R3] [R6]
not ok 9 - acceptance 4: card next resumes PR 42 for checkpoint base main against configured origin/main (T0-SHIP-CI-WAIT-RESUME acceptance 8) [R3] [R6]
  ---
  duration_ms: 9366.3653
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESUME\\tests\\scenarios\\ci-wait-guards.test.ts:81:3'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    + actual - expected
    
      [
    +   'wait',
    +   []
    -   'close',
    -   [
    -     'resumeCi 42'
    -   ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'close'
    1:
      0: 'resumeCi 42'
  actual:
    0: 'wait'
    1:
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-guards.test.ts:84:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-guards.test.ts:40:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-guards.test.ts:82:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 4: card next resumes PR 42 for an equal checkpoint (T0-SHIP-CI-WAIT-RESUME acceptance 8) [R3] [R6]
not ok 10 - acceptance 4: card next resumes PR 42 for an equal checkpoint (T0-SHIP-CI-WAIT-RESUME acceptance 8) [R3] [R6]
  ---
  duration_ms: 9598.465
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESUME\\tests\\scenarios\\ci-wait-guards.test.ts:81:3'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    + actual - expected
    
      [
    +   'wait',
    +   []
    -   'close',
    -   [
    -     'resumeCi 42'
    -   ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'close'
    1:
      0: 'resumeCi 42'
  actual:
    0: 'wait'
    1:
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-guards.test.ts:84:14
    withWait (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-guards.test.ts:40:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-guards.test.ts:82:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: R3 decision 1 F1: the owner revalidating an ownership stop stores the ci stop with one CARD_STATE, to STOP [R3] [R5]
ok 11 - R3 decision 1 F1: the owner revalidating an ownership stop stores the ci stop with one CARD_STATE, to STOP [R3] [R5]
  ---
  duration_ms: 9413.5787
  type: 'test'
  ...
# Subtest: R3 decision 2: the WAIT of a running operation, with a checkpoint one owner generation higher, stays WAIT [R6]
ok 12 - R3 decision 2: the WAIT of a running operation, with a checkpoint one owner generation higher, stays WAIT [R6]
  ---
  duration_ms: 10761.1793
  type: 'test'
  ...
# Subtest: acceptance 2: merged: one resumeCi call on PR 42, directive close, no ciWait, one new ci and merge operation [R2] [R3] [R4] [R6] [R7] [R9]
not ok 13 - acceptance 2: merged: one resumeCi call on PR 42, directive close, no ciWait, one new ci and merge operation [R2] [R3] [R4] [R6] [R7] [R9]
  ---
  duration_ms: 16806.7822
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESUME\\tests\\scenarios\\ci-wait-resume.test.ts:56:1'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    + actual - expected
    
      [
    +   'wait',
    +   [],
    +   {
    +     base: 'main',
    +     candidateDigest: 'sha-t1-a',
    +     candidateSha: 'sha-t1-a',
    +     ownerGeneration: 0,
    +     pr: 42
    +   }
    -   'close',
    -   [
    -     [
    -       'resumeCi',
    -       {
    -         base: 'main',
    -         candidateSha: 'sha-t1-a',
    -         cardId: 'T1-A',
    -         mergeBy: '2026-09-11T03:00:00.000Z',
    -         mode: 'remote'
    -       },
    -       42
    -     ]
    -   ],
    -   undefined
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'close'
    1:
      0:
        0: 'resumeCi'
        1:
          cardId: 'T1-A'
          base: 'main'
          mode: 'remote'
          candidateSha: 'sha-t1-a'
          mergeBy: '2026-09-11T03:00:00.000Z'
        2: 42
  actual:
    0: 'wait'
    1:
    2:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:58:10
    withResume (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:56:154)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 3: review-blocked with the verdict file a block: STOP review naming it, the operation failed, ciWait kept [R4] [R5]
not ok 14 - acceptance 3: review-blocked with the verdict file a block: STOP review naming it, the operation failed, ciWait kept [R4] [R5]
  ---
  duration_ms: 16636.1854
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESUME\\tests\\scenarios\\ci-wait-resume.test.ts:63:3'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    + actual - expected
    
      [
    +   undefined,
    +   undefined,
    +   'WAIT',
    -   'review',
    -   true,
    -   'STOP',
        {
          base: 'main',
          candidateDigest: 'sha-t1-a',
          candidateSha: 'sha-t1-a',
          ownerGeneration: 0,
          pr: 42
        },
    +   []
    -   [
    -     'failed'
    -   ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'review'
    1: true
    2: 'STOP'
    3:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
    4:
      0: 'failed'
  actual:
    2: 'WAIT'
    3:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
    4:
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:67:12
    withResume (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:63:167)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: acceptance 3: review-no-verdict with the verdict file removed: STOP review naming it, the operation failed, ciWait kept [R4] [R5]
not ok 15 - acceptance 3: review-no-verdict with the verdict file removed: STOP review naming it, the operation failed, ciWait kept [R4] [R5]
  ---
  duration_ms: 16528.6218
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESUME\\tests\\scenarios\\ci-wait-resume.test.ts:63:3'
  failureType: 'testCodeFailure'
  error: |-
    CI wait on PR 42: the checks of the current candidate are pending
    + actual - expected
    
      [
    +   undefined,
    +   undefined,
    +   'WAIT',
    -   'review',
    -   true,
    -   'STOP',
        {
          base: 'main',
          candidateDigest: 'sha-t1-a',
          candidateSha: 'sha-t1-a',
          ownerGeneration: 0,
          pr: 42
        },
    +   []
    -   [
    -     'failed'
    -   ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'review'
    1: true
    2: 'STOP'
    3:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
    4:
      0: 'failed'
  actual:
    2: 'WAIT'
    3:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
    4:
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:67:12
    withResume (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:63:167)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 4: ci-timeout gives the state, stop reason and operation status of a ship, with ciWait kept [R4] [R6] [R7]
not ok 16 - acceptance 4: ci-timeout gives the state, stop reason and operation status of a ship, with ciWait kept [R4] [R6] [R7]
  ---
  duration_ms: 36087.1943
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESUME\\tests\\scenarios\\ci-wait-resume.test.ts:71:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    ... Skipped lines
    
      [
        [
          [
            'ship'
          ],
    ...
        ],
    +   [],
    +   'WAIT',
    +   undefined,
    +   [],
    -   [
    -     'resumeCi'
    -   ],
    -   'STOP',
    -   'ci',
    -   [
    -     'failed'
    -   ],
        {
          base: 'main',
          candidateDigest: 'sha-t1-a',
          candidateSha: 'sha-t1-a',
          ownerGeneration: 0,
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0:
        0: 'ship'
      1: 'STOP'
      2: 'ci'
      3:
        0: 'failed'
    1:
      0: 'resumeCi'
    2: 'STOP'
    3: 'ci'
    4: <Circular>
    5:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
  actual:
    0:
      0:
        0: 'ship'
      1: 'STOP'
      2: 'ci'
      3:
        0: 'failed'
    1:
    2: 'WAIT'
    4:
    5:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:75:66
    withResume (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:75:3)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 5: a fence that throws FencedError once stores STOP ownership, with no new operation and no call [R1] [R2] [R4]
not ok 17 - acceptance 5: a fence that throws FencedError once stores STOP ownership, with no new operation and no call [R1] [R2] [R4]
  ---
  duration_ms: 15296.262
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESUME\\tests\\scenarios\\ci-wait-resume.test.ts:78:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   'WAIT',
    +   undefined,
    -   'STOP',
    -   'ownership',
        [],
        [],
    +   true
    -   false
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'STOP'
    1: 'ownership'
    2:
    3:
    4: false
  actual:
    0: 'WAIT'
    2:
    3:
    4: true
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:83:10
    withResume (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:78:138)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 6: an unissued merge intent of the same card, target, digest and generation is reused, with no second intent [R2] [R4]
not ok 18 - acceptance 6: an unissued merge intent of the same card, target, digest and generation is reused, with no second intent [R2] [R4]
  ---
  duration_ms: 15918.9286
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESUME\\tests\\scenarios\\ci-wait-resume.test.ts:86:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   [],
        [
    -     'resumeCi'
    -   ],
    -   [
          [
            'op-20260911000000-f04c06e7',
    +       'intended'
    -       'succeeded'
          ]
        ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0: 'resumeCi'
    1:
      0:
        0: 'op-20260911000000-f04c06e7'
        1: 'succeeded'
  actual:
    0:
    1:
      0:
        0: 'op-20260911000000-f04c06e7'
        1: 'intended'
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:89:10
    withResume (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:86:145)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 7: a resumeCi that throws is rethrown, its operation UNKNOWN with the result journaled, ciWait kept [R4] [R8]
not ok 19 - acceptance 7: a resumeCi that throws is rethrown, its operation UNKNOWN with the result journaled, ciWait kept [R4] [R8]
  ---
  duration_ms: 16305.01
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-RESUME\\tests\\scenarios\\ci-wait-resume.test.ts:92:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
    +   undefined,
    +   undefined,
    +   [],
    -   Error: resume threw
    -       at file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:93:18
    -       at withResume (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:38:5)
    -       at TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:92:136)
    -       at Test.runInAsyncScope (node:async_hooks:214:14)
    -       at Test.run (node:internal/test_runner/test:1047:25)
    -       at Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    -       at Test.postRun (node:internal/test_runner/test:1173:19)
    -       at Test.run (node:internal/test_runner/test:1101:12)
    -       at async Test.processPendingSubtests (node:internal/test_runner/test:744:7),
    -   'UNKNOWN',
    -   [
    -     [
    -       'UNKNOWN',
    -       'ship-threw'
    -     ]
    -   ],
        {
          base: 'main',
          candidateDigest: 'sha-t1-a',
          candidateSha: 'sha-t1-a',
          ownerGeneration: 0,
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
    error: 'resume threw'
    stack: |-
      file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:93:18
      withResume (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:38:5)
      TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:92:136)
      Test.runInAsyncScope (node:async_hooks:214:14)
      Test.run (node:internal/test_runner/test:1047:25)
      Test.processPendingSubtests (node:internal/test_runner/test:744:18)
      Test.postRun (node:internal/test_runner/test:1173:19)
      Test.run (node:internal/test_runner/test:1101:12)
      async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
    1: 'UNKNOWN'
    2:
      0:
        0: 'UNKNOWN'
        1: 'ship-threw'
    3:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
  actual:
    2:
    3:
      pr: 42
      candidateSha: 'sha-t1-a'
      candidateDigest: 'sha-t1-a'
      base: 'main'
      ownerGeneration: 0
  operator: 'deepStrictEqual'
  stack: |-
    file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:96:10
    withResume (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:38:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-RESUME/tests/scenarios/ci-wait-resume.test.ts:92:136)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..19
# tests 19
# suites 0
# pass 9
# fail 10
# cancelled 0
# skipped 0
# todo 0
# duration_ms 134158.5119
```

### DoD run

Started on commit f98c85dd; commit 6a16ebe2 (the card file alone) landed during the run, so the end line names it. Windows 11, Node 22.23.1, run in the background with no shell timeout. The typecheck passed (check:tree 215 tests), then:

```
# tests 301
# suites 6
# pass 301
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1667037.1091
DOD-EXIT 0 seconds 1693 end 2026-12-06T17:07:14Z head 6a16ebe2
```
