---
id: T0-GRACE-STORED-GE
title: "The card runner and the release runner end the reconciliation grace at the goal's stored `graceMs`, and a call at or after that end stops"
status: todo
branch: T0-GRACE-STORED-GE
worktree: D:\wt\AIDLC\T0-GRACE-STORED-GE
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/release-runner.ts
  - tests/scenarios/grace-stored.test.ts
  - tests/scenarios/release-reissue.test.ts
  - tests/surface/grace-once.test.ts
  - changelog.d/T0-GRACE-STORED-GE.md
  - README.md
  - docs/OPERATIONS.md
  - specs/tasks/T0-GRACE-STORED-GE.md
dod_command: npm run typecheck && node --test tests/scenarios/grace-stored.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-lease.test.ts tests/surface/grace-once.test.ts tests/core/card-machine.test.ts tests/core/deadlines.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a card run has an operation of unresolved outcome, the card runner shall end its reconciliation grace at the card deadline plus the goal's `deadlines.graceMs`.
  - R2. WHEN a release attempt has an operation of unknown outcome, the release runner shall end its reconciliation grace at the attempt deadline plus the goal's `deadlines.graceMs`.
  - R3. WHEN a release attempt with an operation of unknown outcome is advanced at or after the end of its reconciliation grace, the release runner shall save the attempt as STOP for time.
  - R4. WHEN a release attempt with an operation of unknown outcome is advanced before the end of its reconciliation grace, the release runner shall return a wait whose `until` is that end.
  - R5. `src/loop/release-runner.ts` shall compute the release grace with `checkAdmission` of `src/core/deadlines.ts` and shall hold no `5 * 60 * 1000`.
  - R6. `changelog.d/T0-GRACE-STORED-GE.md` shall hold one line that states the deliverable.
  - R7. `README.md` and `docs/OPERATIONS.md` shall state (a) the reconciliation grace is the goal's `deadlines.graceMs`, default 5 minutes, (b) a card with an unresolved operation stops for time from the grace end, (c) a release attempt stops so only for an `intended` or `UNKNOWN` operation.
acceptance:
  - 1. `tests/scenarios/grace-stored.test.ts`, new. A goal whose `deadlines.graceMs` is 60000 has a card run with one `UNKNOWN` operation. At the card deadline plus 59999 ms, `card next` waits. At the card deadline plus 60000 ms, it stops for time and lists the operation. The STOP row fails on main, where the default grace applies. [R1] [dod arm 2]
  - 2. `tests/scenarios/release-reissue.test.ts`, new test, on the `interruptedStagingDeploy` fixture with goal `graceMs` 60000. Before the end, the wait has `until` equal to the attempt deadline plus 60000 ms. At that end, `release next` saves STOP for time. Both rows fail on main. [R2] [R3] [R4] [dod arm 2]
  - 3. Same file, new test, default grace. At exactly the attempt deadline plus 300000 ms, `release next` saves STOP for time. With goal `graceMs` 0, at the attempt deadline, it saves STOP for time. Both rows fail on main, where `>` waits. [R3] [dod arm 2]
  - 4. The existing tests of `release-reissue.test.ts` and `release-lease.test.ts` (the default wait at :101, the STOPs at :127 and :203) pass with no line changed. [R3] [R4] [dod arm 2]
  - 5. `tests/surface/grace-once.test.ts` test 1 is changed to pin R5: the file holds `checkAdmission(attempt.deadline` with `goal.deadlines.graceMs` and no `5 * 60 * 1000`. Its other tests are unchanged. The old pin named `RECONCILE_GRACE_MS` at the release site, which R2 replaces. [R5] [dod arm 2]
  - 6. RED receipt: items 1, 2 and 3 on the base, with the new tests and the source unchanged. [R1] [R2] [R3] [R4]
  - 7. Guard sweep in the attempt evidence, each row run alone and restored by copy: drop `graceMs` from the card evidence (item 1 fails); pass `RECONCILE_GRACE_MS` in place of the goal's `graceMs` in the release runner (item 2 fails); compare with `phase === 'expired'` replaced by the old `>` test (item 3 fails). [R1] [R2] [R3] [dod arm 2]
  - 8. `changelog.d/T0-GRACE-STORED-GE.md` passes `tests/surface/changelog-fragments.test.ts`. [R6] [dod arm 2]
  - 9. `README.md` row "Reconciliation grace" and `docs/OPERATIONS.md` section "Deadline extensions" state R7 (a), (b) and (c). They claim no stop for a DONE release attempt or for one with a known `issued` or `running` operation, which waits as on main (reviewer-verified against the diff). [R7]
  - 10. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 150
tdd: true
sweep: "Main 3cee0ac8. `git grep -n -E 'graceMs|RECONCILE_GRACE_MS' -- src tests docs README.md`. Stored grace: `src/core/types.ts:709` (`Deadlines.graceMs`, default `RECONCILE_GRACE_MS`, :1347). Readers: `src/loop/controller.ts:274` and :283 pass `goal.deadlines.graceMs` to `checkAdmission` (goal level, honoured). `src/loop/card-runner.ts:1189-1191` builds `CardEvidence` with no `graceMs`, so `selectCardState` (`src/core/card-machine.ts:17`, :57) falls back to the default; the goal is in scope (`assess(goal, ...)` at :1091). `src/loop/release-runner.ts:486-489` `unknownOutcome(attempt, ops, now)` computes `addMs(attempt.deadline, RECONCILE_GRACE_MS)` and stops on `>`; its callers :329 (`step`) and :509 (`settleStep`) both hold `goal`. `src/core/deadlines.ts:65-70` `checkAdmission` expires at `now >= graceEndsAt`. Other card-runner `checkAdmission` calls (:744, :1341, :1626, :1706, :1794, :3729, :3757) read only `phase === 'open'`, which the grace does not change. `card-runner.ts:2118`, :2123 and :2883 add `RECONCILE_GRACE_MS` to a review round timeout: another meaning, out of scope. No CLI option sets `graceMs`; a non-default value comes from a stored record. Tests: `release-reissue.test.ts:101` asserts the default `until`; :127-131 and `release-lease.test.ts:203-209` stop past the default grace; `grace-once.test.ts:11-14` pins the release text that R5 replaces. Release scope: `step` returns `done` for a DONE attempt (:305) and waits on known `issued` or `running` operations (:325-326) before `unknownOutcome` sees `intended` or `UNKNOWN` ones (:328-329); the card evidence counts `issued`, `running` and `UNKNOWN` (card-runner.ts:1165). The doc comment at release-runner.ts:482-483 says 'plus 5 minutes'. Docs: `README.md:98` (5 min), `docs/OPERATIONS.md:131` (goal level, already 'at or after'), :382-386 (Deadline extensions). Overlaps: section Order lists every active card that shares a path."
forbid: [network, credentials]
non_goals:
  - "`aidlc goal extend` moving a release attempt deadline (issue 540 part c): card T0-RELEASE-DEADLINE-EXTEND"
  - "a CLI option or config key that sets `graceMs`"
  - "the review-round expiry at `src/loop/card-runner.ts:2118` and :2883, which adds `RECONCILE_GRACE_MS` to a reviewer timeout"
  - "the goal-level grace in `src/loop/controller.ts`, already read from the stored record"
  - "a change of `RECONCILE_GRACE_MS` or of the `Deadlines` schema default"
hygiene: "Pass `goal` into `unknownOutcome`; take `until` from `checkAdmission(...).graceEndsAt` and stop on `phase === 'expired'`. Drop the `RECONCILE_GRACE_MS` import from `release-runner.ts` if nothing else reads it (`noUnusedLocals`). Restore a guard-sweep edit by copy from a backup: the PreToolUse hook refuses `git checkout --`."
doc_sync: "README.md Limits row, docs/OPERATIONS.md Deadline extensions"
---

# T0-GRACE-STORED-GE

## Deliverable
Issue 540 parts (a) and (b): the card runner and the release runner end the reconciliation grace at the goal's stored `deadlines.graceMs`, and a release call at or after that end stops for time.

## Why
Issue 540, owner ruling of 2026-12-05 on the Codex recommendation. The controller reads the stored `graceMs` (`src/loop/controller.ts:274`). The card runner and the release runner use the 5-minute default. The release runner also waits at the exact grace end, where `checkAdmission` and the goal already stop. One stored value and one comparator now decide all three.

## Order
This card runs serially, never in a parallel lane beside a card that shares a path. This card merges before T0-RELEASE-DEADLINE-EXTEND, which depends on it. Active cards (status `todo`, no `superseded_by`) at main 54304c2d that change the same files:
- `src/loop/release-runner.ts`: T0-SMALL-ISSUES-542-564.
- `src/loop/card-runner.ts`: T0-REVIEW-EVIDENCE-IDS.
- `src/loop/card-runner.ts` and `docs/OPERATIONS.md`: T1-DOD-GATE, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-REVIEW-POLICY-PIN, T1-SHIP-PUBLISH-WIRE, T1-SHIP-SCAN.
- `README.md` and `docs/OPERATIONS.md`: T1-INIT-HOOK-LOCAL-DOCS.
- `docs/OPERATIONS.md`: T0-LOCK-DUMMY-READ-DROP, T0-RELEASE-DEADLINE-EXTEND, T1-INIT-PROFILE, T1-ORCH-LANES, T1-ORCH-SKILL, T1-R3-PANEL-ON, T1-SHIP-PUBLISH.

## Budget
Added plus deleted lines of the lane, this file's added sections included. The ceiling is 150.

| Part | Lines | Basis |
|---|---|---|
| `src/loop/release-runner.ts`: `unknownOutcome` signature, callers :329 and :509, grace computation, comparator, the `RECONCILE_GRACE_MS` import at :15 and a new `checkAdmission` import, as removed plus added lines | 13 | one line each, counted twice where a line is replaced |
| `src/loop/release-runner.ts:482-483`: the "plus 5 minutes" comment | 2 | two replaced lines counted once each, rewritten in place |
| `src/loop/card-runner.ts:1189`: one evidence field | 1 | one added line |
| `tests/scenarios/grace-stored.test.ts` | 20 | the `recordIntent` and `markResult` pattern of `tests/scenarios/card-contract-gate.test.ts:82-84`, one test, two rows |
| `tests/scenarios/release-reissue.test.ts`: one table test, four rows (items 2 and 3) | 16 | the `interruptedStagingDeploy` fixture at :49, one row a line |
| `tests/surface/grace-once.test.ts` test 1 | 4 | two replaced assertion lines |
| Changelog line, `README.md` row, `docs/OPERATIONS.md` sentence | 4 | one line each, the README row replaced |
| `## PR summary` | 40 | T0-GRACE-CONST used 42; the Not applicable lines stay one line each |
| `## Attempt evidence`: RED summary, one DoD summary, guard-sweep table | 36 | five-line TAP summaries; per-file runs only for a failing file |
| Total | 136 | |

## Acceptance
```powershell
npm run typecheck && node --test tests/scenarios/grace-stored.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-lease.test.ts tests/surface/grace-once.test.ts tests/core/card-machine.test.ts tests/core/deadlines.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 fail on main and pass after; the existing release tests pass with no line changed.
