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
