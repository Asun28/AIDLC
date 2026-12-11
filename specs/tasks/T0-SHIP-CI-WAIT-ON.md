---
id: T0-SHIP-CI-WAIT-ON
title: "A ship or resume that ends `ci-timeout` of class unknown stores a CI WAIT on its PR in the failed-result write"
status: merged
branch: T0-SHIP-CI-WAIT-ON
worktree: D:\wt\AIDLC\T0-SHIP-CI-WAIT-ON
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/ci-wait-resume.test.ts
  - tests/scenarios/fault-points.test.ts
  - tests/infra/github-ship.test.ts
  - .claude/skills/verify-card-run-writes/SKILL.md
  - .claude/skills/verify-card-run-writes/references/not-covered.md
  - docs/OPERATIONS.md
  - changelog.d/T0-SHIP-CI-WAIT-ON.md
  - specs/tasks/T0-SHIP-CI-WAIT-ON.md
dod_command: npm run typecheck && node --test tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/infra/github-ship.test.ts tests/surface/agent-text-audit.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a ship or resume result is `ci-timeout` of CI class `unknown`, the ship path has `resumeCi`, the result names a PR, and the run holds a candidate and an `ownerGeneration`, the card runner shall store WAIT with `ciWait`.
  - R2. The `ciWait` of R1 shall hold the result's PR number, the run's candidate sha and digest, the configured base and the run's `ownerGeneration`.
  - R3. On the path of R1, the card runner shall keep the failed-result order of main: append `CI_CLASSIFIED`, then make the one card-run write that stores R1's WAIT and owes `OPERATION_RESULT`, then mark the operation failed and deliver that result.
  - R4. On the path of R1, the card runner shall record no rerun and return a `wait` directive that names the PR and `aidlc card next <card id>`.
  - R5. When a condition of R1 fails, the card runner shall apply the result as main does.
  - R6. `COVERED` in `tests/scenarios/fault-points.test.ts` shall gain stage I, `card next` at SHIP whose ship ends as in R1, with its own fault-free end: CLOSE after one `ship` and one `resumeCi` call.
  - R7. The coverage record of `.claude/skills/verify-card-run-writes/SKILL.md` shall name the command of stage I and its end.
  - R8. `docs/OPERATIONS.md`, Fault-point check, shall state (a) nine covered commands; (b) the command of stage I and its end; (c) that only stages G and H seed the `ciWait`, and stage I stores it through R1.
  - R9. `changelog.d/T0-SHIP-CI-WAIT-ON.md` shall hold one line that states the deliverable.
  - R10. `references/not-covered.md` shall state that the check drives one failed ship result of `card next`, R1's `ci-timeout` in stage I, and no other.
acceptance:
  - 1. `tests/scenarios/ci-wait-resume.test.ts`, the fixture of T0-SHIP-CI-WAIT-RESUME at SHIP with no `ciWait`, a ship path whose `ship` returns a scripted result; one subtest per row. Rows that store: the CI gate's pending timeout line; its unreadable timeout line; `ownerGeneration` 0. Each: WAIT, `ciWait` deep-equal to R2's values, the operation `failed`, `run.ci` unchanged, one `OPERATION_RESULT` with the data `{ operationId, status: 'failed', outcome: 'ci-timeout' }`, a `wait` directive naming PR 42 and `aidlc card next`. RED before this card. [R1] [R2] [R4] [dod arm 2]
  - 2. Same file, rows that do not store, over a ship path with `resumeCi` unless the row removes it: no `ownerGeneration`; no `resumeCi`; no PR number; no candidate; a `ci-timeout` of class transient; a `ci-red`. Each: the stored state, stop reason and operation status that `applyShipResult` at f5d30e7c gives that result, written as literals. [R5] [dod arm 2]
  - 3. Same file: ship `ci-timeout`, a fresh `CardRunner`, resume `ci-timeout`, a fresh `CardRunner`, resume `merged`. One `ship` call, two `resumeCi` calls on PR 42, `ciWait` kept until CLOSE removes it, the review ledger and `run.ci` unchanged throughout. Each operation is read before the next call. RED before this card. [R1] [R4] [dod arm 2]
  - 4. Stage I passes. Its fault-free run rests at its end. A lost `OPERATION_RESULT` or `CARD_STATE` append reaches that end through the owed delivery. A lost `OPERATION_ISSUED` append, a lost `CI_CLASSIFIED` append or a lost WAIT write leaves the operation `issued`; each matches a pin whose recovery is `aidlc ops reconcile`. No other pin is added. RED before this card. [R3] [R6] [dod arm 2]
  - 5. The PR summary quotes the failing line of the check under a scratch break that drops the `ciWait` write, reverted before the commit. [R3] [R6]
  - 6. Coverage record and doc text (reviewer-verified against the diff): R7's statement in SKILL.md, (a) to (c) of R8, and `DOC_SENTENCES` with the changed sentences. [R7] [R8] [dod arm 2]
  - 7. Every other test of the DoD files that exists before this card passes with no line changed, except: the `Stage` type and the pin pattern of `fault-points.test.ts` widened to A to I; and the `ci-timeout` row of T0-SHIP-CI-WAIT-RESUME acceptance 4, whose expected state and `ciWait` may change to those of R1 and R2. In `tests/infra/github-ship.test.ts` only: the `shipThroughConfig` helper may also return the stored run's `ciWait` and the values R2 binds (candidate sha and digest, configured base, `ownerGeneration`), adding no other field and changing no returned field; in test R8 the `absent` result's `kind` and `stopReason` assertions change to R1's WAIT, and `absent.ciWait` deep-equals R2's object for PR 42; `absent.merges` 0, the `present` and `strict` parts of R8 and every other test in that file stay. The `ci-timeout` row of `card-state-stored.test.ts` (no `resumeCi`) and every row of `journal-owed.test.ts` stay. [R1] [R2] [R5] [dod arm 2]
  - 8. The fragment of R9 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R9] [dod arm 2]
  - 9. not-covered.md makes R10's statement and keeps the fault rows of the other failed ship results in `tests/scenarios/journal-owed.test.ts` (reviewer-verified against the diff); `tests/surface/templates.test.ts` passes. [R10] [dod arm 2]
depends_on: [T0-SHIP-CI-WAIT-FAULTS, T0-SHIP-LOST-APPEND-FAILED]
budget: 150
tdd: true
diagnosis:
  root_cause: "`applyShipResult` classifies a `ci-timeout` as `unknown` and appends `CI_CLASSIFIED` (src/loop/card-runner.ts:3715-3716). `canRerun` denies a rerun for that class (ci-policy.ts:381-388), so `finish` stores STOP with reason `ci` (card-runner.ts:3737). Checks still pending at the gate's end lose the PR, and the next move is a person's (issue 614)."
  same_class: "PR 915 (T0-SHIP-LOST-APPEND-FAILED) owes a failed ship's `OPERATION_RESULT` in the `finish` write and marks the operation failed after it (:3547-3553, :3639). A lost `CI_CLASSIFIED` or result write now leaves the operation `issued`. R1's path reuses that order and adds no write. The appends of `applyShipResult` that are still not owed (history result, merge-unconfirmed result, refutation events, `CI_RERUN`) are issue 916 item 1; R1's path makes none of them."
sweep: "git grep at main f5d30e7c. Failed path: `failed = this.owe(...)` at card-runner.ts:3639; `finish` adds it to `journalOwed` (:3547), then `markResult` failed, the caller's step and `deliverOwed` (:3549-3553); `classifyCiFailure` and `CI_CLASSIFIED` at :3715-3716; the rerun decision in `finish` at :3730-3746. Resume: `endsWait` keeps `ciWait` on a `ci-timeout` (:3546). Adapter timeout lines: github-ship.ts:615-616 (unreadable) and :636-637 (pending). CI WAIT selection: card-machine.ts:135; `ciWait` schema types.ts:1012. Fault check: `Stage` (:46), `ciWaitAt` (:103), `COVERED` (:156), `KNOWN_VIOLATIONS` (:644) with H9 and H10, `endOf` (:800), pin pattern (:835), `DOC_SENTENCES` (:772) read from OPERATIONS.md; coverage record pinned by agent-text-audit.test.ts:16-30."
non_goals:
  - "the operator text in docs/OPERATIONS.md, docs/ARCHITECTURE.md and CLAUDE.md: card T0-SHIP-CI-WAIT-DOCS"
  - "issue 916 item 1, the appends of `applyShipResult` that are not owed: unchanged; R1's path makes none of them"
  - "issue 916 item 2, a fault-point stage for the other failed ship results: stage I drives only R1's path; the rest stays with issue 916"
hygiene: "Owner comment of 2026-12-01 and decisions A and B of 2026-12-06 on issue 614. Order ruling of 2026-12-07 (Fable 5.2, owner's delegation of 2026-11-24): T0-SHIP-LOST-APPEND-FAILED first (merged, PR 915), then this card after this edit. R3 adds no write and no owed event type; it keeps PR 915's order on R1's path. verify-card-run-writes: card-runner.ts is in its coverage record; the Sync commit is 241b1492 and moves at CLOSE to the merge commit (card-loop.md, SHIP). An invariant violation stops the card for the skill's Findings, never a pin. Lessons checked on 2026-12-08: read each operation before the next ship, as the ledger lists them in no fixed order (T0-SHIP-LOST-APPEND-FAILED); compare whole `OPERATION_RESULT` data (T0-SHIP-CI-WAIT-RESULTS); complete RED TAP (T0-SWEEP3-METHODS); TEMP and TMP outside the profile in a lane scratch directory (T0-SHIP-SKIPRED-DECLARED); one subtest per row (T0-GRACE-STORED-GE). No new file under src/ (bench startFsCalls ceiling, issue 889). Estimate (added plus deleted, a changed line counted twice): card-runner.ts 14, ci-wait-resume.test.ts 54 (rows 1 and 2 38, row 3 14, row 4 2), fault-points.test.ts 62 (stage and end 30, three pins 22, `Stage` and pattern 4, three `DOC_SENTENCES` lines 6), SKILL.md 3, OPERATIONS.md 2 (the paragraph is one line, OPERATIONS.md:793), not-covered.md 3, changelog 1; 139."
doc_sync: docs/OPERATIONS.md, .claude/skills/verify-card-run-writes/SKILL.md, .claude/skills/verify-card-run-writes/references/not-covered.md
---

# T0-SHIP-CI-WAIT-ON

From issue 614. Order: T0-SHIP-CI-WAIT and T0-SHIP-CI-MERGE-BY, T0-SHIP-CI-WAIT-GUARDS, -RESUME, -RESULTS, -FAULTS, T0-SHIP-LOST-APPEND-FAILED, this card, then -DOCS.

## Deliverable
A ship whose checks are still pending when the CI gate ends keeps its PR as a CI WAIT, and the next `card next` resumes it. This card makes the CI WAIT reachable.

## Design
In the `ci-red`/`ci-timeout` case of `applyShipResult`, after `CI_CLASSIFIED`, R1's path calls `finish` with a patch of WAIT and `ciWait`. `finish` already owes the failed `OPERATION_RESULT` in that write and marks the operation failed after it (PR 915). The rerun decision is not reached on R1's path.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/agent-text-audit.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new store, trace and stage I tests pass; the allowed changed rows pass; every other DoD test passes unchanged.

## Amendments
- 2026-12-09, source CI of PR 926 (STOP/ci), author the orch session lead under the owner's delegation of 2026-11-24, with a fresh Codex agree. `tests/infra/github-ship.test.ts` joined allow_paths and the DoD, and acceptance 7 gained its exception for test R8. Why: R8's absent required check ends `ci-timeout` of class `unknown` on PR 42 with `resumeCi`, a candidate and an `ownerGeneration`, so R1 makes it a CI WAIT; the old STOP/ci expectation is the behaviour this card replaces, and the card's sweep missed the row. The WAIT is bounded: resume passes `mergeBy: armed.deadline` (card-runner.ts:2046), the gate stops polling at that bound (github-ship.ts:636), and the next assessment selects STOP/time (card-machine.ts:108).
