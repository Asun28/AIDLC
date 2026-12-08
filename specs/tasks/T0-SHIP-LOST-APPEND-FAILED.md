---
id: T0-SHIP-LOST-APPEND-FAILED
title: "A failed ship's `OPERATION_RESULT` is owed in its result write and the ledger marks the operation `failed` after that write, so a lost append or write adds no ship dispatch"
status: merged
branch: T0-SHIP-LOST-APPEND-FAILED
worktree: D:\wt\AIDLC\T0-SHIP-LOST-APPEND-FAILED
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/journal-owed.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - .claude/skills/verify-card-run-writes/references/not-covered.md
  - changelog.d/T0-SHIP-LOST-APPEND-FAILED.md
  - specs/tasks/T0-SHIP-LOST-APPEND-FAILED.md
sweep: "At cc06d961. `git grep -n \"markResult(operationId\\|type: 'OPERATION_RESULT'\\|owe(goal, 'OPERATION_RESULT'\" src/loop/card-runner.ts` in `applyShipResult`: history :3555-3556; merge-unconfirmed stop :3607-3608 (after its write); merged :3613/:3618 and effect-unknown :3627/:3630 (owed); failed :3636-3637 (before the write, the defect). DoD files: test files with a non-comment line naming `OPERATIONS.md` or `ARCHITECTURE.md` (87), files that drive `next` or a ship path with a failed outcome literal (34), files whose ship path classifies its own output and that call `next` (3: adopt-merge-stopped-goal, build-red-narration, pr-summary-ask), the verify-card-run-writes set and the card-runner.ts text readers, minus `check:tree`: 117."
dod_command: npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/core/ci-policy.test.ts tests/core/effort.test.ts tests/core/review-effort.test.ts tests/core/roles.test.ts tests/infra/base-sync.test.ts tests/infra/build-atomic.test.ts tests/infra/claims.test.ts tests/infra/dod-shell.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/exec.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship.test.ts tests/infra/init.test.ts tests/infra/ops.test.ts tests/infra/pr-summary.test.ts tests/infra/ship.test.ts tests/infra/stray-processes.test.ts tests/scenarios/base-sync-committed.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/candidate-pins.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/card-amend-command.test.ts tests/scenarios/card-amend.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/finding-identity.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/lesson-dup.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/mutants-review.test.ts tests/scenarios/narration-quote.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/review-admit-foreign.test.ts tests/scenarios/review-admit-strand.test.ts tests/scenarios/review-block.test.ts tests/scenarios/review-no-run.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failing-line.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/ship-saga-leg.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/t1-plan.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/web-card-skills.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/agent-text-audit.test.ts tests/surface/approver.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/bench.test.ts tests/surface/budget-doc.test.ts tests/surface/card-impact.test.ts tests/surface/card-phase-doc.test.ts tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts tests/surface/claude-md-reuse.test.ts tests/surface/command-lines.test.ts tests/surface/config.test.ts tests/surface/coordinator-effort.test.ts tests/surface/doc-claims.test.ts tests/surface/edge-scope.test.ts tests/surface/enum-once.test.ts tests/surface/fix-task-clear.test.ts tests/surface/frontmatter.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-name.test.ts tests/surface/hooks.test.ts tests/surface/init-base-ci.test.ts tests/surface/init-no-package.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/mutant-gen.test.ts tests/surface/mutants.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/pre-review-limit-reset.test.ts tests/surface/pre-review.test.ts tests/surface/ps-guard-read.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/review-bench-export.test.ts tests/surface/review-bench.test.ts tests/surface/reviewer-env.test.ts tests/surface/templates.test.ts tests/surface/unattended.test.ts tests/surface/verifier-binding.test.ts tests/surface/verifier.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/pr-summary-ask.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the `OPERATION_RESULT` append of a failed ship is lost, the card runner shall leave the run as the result write stored it, the event owed in `journalOwed`, and the operation `failed`.
  - R2. When a run holds the owed `OPERATION_RESULT` of R1, the next `card next` shall append it once, marked `completed: true`, and then act as it acts on that stored run without the fault.
  - R3. When the `OPERATION_RESULT` append of a failed ship is lost, the command shall still journal the refuted `ATTEMPT_FINISHED` and the promoted `ATTEMPT_STARTED` it journals without the fault.
  - R4. When a failed ship's result write, or an append the command makes before that write, is lost, the card runner shall leave the operation `issued`, so the next `card next` waits and ships nothing.
  - R5. When a failed ship meets no fault, `card next` shall journal one `OPERATION_RESULT` with the data `{ operationId, status: 'failed', outcome }` and no `completed`.
  - R6. When a ship with a failed outcome finds its run superseded or stopped, the card runner shall journal one `OPERATION_RESULT`, the history result, where main journals two.
  - R7. When a ship result is `merged`, `merge-unconfirmed` or `effect-unknown`, or a failed ship meets no fault, the card runner shall act as on main, apart from `journalOwed` and the journal position of `OPERATION_RESULT`.
  - R8. `docs/OPERATIONS.md` shall state, after the sentence starting `A merge result is appended only while`, that (a) a failed ship's result is owed in its result write; (b) it is appended after the ledger marks it `failed`.
  - R9. `docs/ARCHITECTURE.md` shall state, at the end of the bullet starting `The card runner maps outcomes to states`, that (a) a failed ship result is marked in the ledger and (b) journaled, each after its card-run write.
  - R10. `references/not-covered.md` shall state that (a) the check does not drive failed ship results of `card next`; (b) their fault rows are in `tests/scenarios/journal-owed.test.ts`.
  - R11. `changelog.d/T0-SHIP-LOST-APPEND-FAILED.md` shall hold one line that states the deliverable.
acceptance:
  - 1. journal-owed.test.ts, block `T0-SHIP-LOST-APPEND-FAILED`, the fixture below, outcome `dod-failed`, the `OPERATION_RESULT` append lost (`faulted`). The command throws the injected error; run `BUILD` with no DoD receipt; operation `failed`; the result owed with data `{ operationId, status: 'failed', outcome: 'dod-failed' }`, not journaled; one `ATTEMPT_FINISHED`, `refutedBy` `ship dod-failed`. RED on main: no owed entry, no `ATTEMPT_FINISHED`. [R1] [R3] [dod arm 2]
  - 2. Table, one test per row, the `OPERATION_RESULT` append of the first ship lost, then `card next` as the row says. The result is then journaled once with `completed: true`. (a) `dod-failed`, `merged`: `build`, one ship request; (b) tier-S card of review-block.test.ts Q6, `review-no-verdict` twice: ships the retry, stops on `review`, two requests; (c) quota hold as t0-flow.test.ts:4047, `review-no-verdict` then `merged`: `wait` until the hold passes, then ships, two requests. RED on main: (a) `close`, two requests; (b) and (c) the first result never journaled. [R2] [dod arm 2]
  - 3. A running repair eligible for promotion, built as dispute-running-attempt.test.ts:568-582, outcome `dod-failed`, the result append lost: `ATTEMPT_FINISHED` n 3 then `ATTEMPT_STARTED` n 5 `promoted: true` journaled; the result owed. RED on main: neither event. [R3] [dod arm 2]
  - 4. Table: (a) `ci-red` with the `CI_CLASSIFIED` append lost; (b) `dod-failed` with the first card-run rename after the ship path returns lost. Each: operation `issued`, no `OPERATION_RESULT`, stored run unchanged by the command; the next `card next` returns `wait` on `attached to running operation <id>`; one ship request. RED on main: operation `failed`, a second ship. [R4] [dod arm 2]
  - 5. Outcome `dod-failed`, no fault: `OPERATION_RESULT` data exactly `[{ operationId, status: 'failed', outcome: 'dod-failed' }]`; `journalOwed` holds it. RED on main: no owed entry. [R5] [dod arm 2]
  - 6. Table, outcome `dod-failed`: (a) a newer candidate recorded during the ship, as `SupersedingShipPath` in review-block.test.ts; (b) a stop saved during the ship, as review-block.test.ts:393-406. Exact `OPERATION_RESULT` data `[{ operationId, status: 'failed', outcome: 'dod-failed', superseded, stoppedMeanwhile }]`; operation error ends `while the ship was in flight`; (a) `wait` on `candidate-changed`, (b) the saved stop kept and a `stop` directive. RED on main: two results. [R6] [dod arm 2]
  - 7. Every DoD test that exists on main passes with no line changed, among them the merge rows of journal-owed.test.ts (:257-293), ship-effect-unknown.test.ts, merge-unconfirmed.test.ts and fault-points.test.ts with `KNOWN_VIOLATIONS` unchanged. [R7] [dod arm 2]
  - 8. OPERATIONS.md makes (a) and (b) of R8 in a new sentence there, and the `OPERATIONS_SENTENCES` pins pass unchanged (reviewer-verified against the diff). [R8] [dod arm 2]
  - 9. ARCHITECTURE.md makes (a) and (b) of R9 in a new sentence there, and the `ARCHITECTURE_SENTENCE` pin passes unchanged (reviewer-verified against the diff). [R9] [dod arm 2]
  - 10. not-covered.md makes (a) and (b) of R10 (reviewer-verified against the diff); templates.test.ts passes. [R10] [dod arm 2]
  - 11. The R11 fragment states the deliverable (reviewer-verified against the diff); changelog-fragments.test.ts passes. [R11] [dod arm 2]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "`applyShipResult` marks a failed ship `failed` (src/loop/card-runner.ts:3636) and appends its result (:3637) before `finish` writes it (:3535). A lost append there, a lost `CI_CLASSIFIED` (:3714) or a lost write leaves the run as stored before the ship, receipts kept, with no open operation, so the next `card next` ships the candidate again."
  same_class: "Merged and effect-unknown results are owed and marked after the write (:3613-3632, T0-JOURNAL-FAULT-EVENTS). Left as on main, appended after their write with no re-append: the history result (:3556), the merge-unconfirmed stop result (:3608), the refutation events (:3660, :3662) and `CI_RERUN` (:3745)."
non_goals:
  - "the same_class appends: a follow-up issue"
  - "a fault-point stage for a failed ship in fault-points.test.ts: not-covered.md names the gap; a follow-up issue"
  - "the recovery after R4: `aidlc ops reconcile`, as for pins H9 and H10 of the fault-point check"
hygiene: "From issue 821. Lessons (fifteen newest, 2026-12-07): compare whole `OPERATION_RESULT` data (T0-SHIP-CI-WAIT-RESULTS); wait for the DoD to exit (T0-TEMP-CHECKOUT-REPRO); edit no test file a run is loading (T0-LOCK-ORDER-HARNESS); the DoD may exceed the 540 s loop bound (fault-points alone took 500 to 1700 s here), so check `loopDod.timedOut` and keep the full output (T0-JOURNAL-PAYLOAD-GOAL). verify-card-run-writes covers `CardRunner.applyShipResult` (SKILL.md:21): fault-points, templates and agent-text-audit are in the DoD. Busy file card-runner.ts: T0-LEASE-RULES-LOOP merged at f89aa77a; queued cards touching it (T1-DOD-GATE) change sites outside `applyShipResult`. No new module or export. Estimate (added plus deleted): card-runner.ts 25, journal-owed.test.ts 112, docs 6, not-covered.md 2, changelog 1; 146."
doc_sync: docs/OPERATIONS.md, docs/ARCHITECTURE.md, .claude/skills/verify-card-run-writes/references/not-covered.md
---

# T0-SHIP-LOST-APPEND-FAILED

From issue 821.

## Deliverable
A lost append or result write of a failed ship adds no ship dispatch. The next `card next` does what the stored result directs without the fault (a CI rerun, a no-verdict retry, a quota wait), or waits on the open operation.

## Terms
A failed ship: a result `applyShipResult` marks `failed` at :3636, so not `merged`, `merge-unconfirmed` or `effect-unknown`, and its run neither superseded nor stopped during the ship.

## Design
At :3636-3637 the result is owed (`owe`) into a variable `finish` reads. Outside history, `finish` adds it to the patch's `journalOwed`, marks the operation `failed` after the write, runs the caller's step, then calls `deliverOwed` for that key.

## Fixture
As `shipWithFacts` builds its run, on `fx.runner(new DryRunShipPath(outcomes))`: PREPARE, BUILD, a success with DoD and RED receipts; the next `card next` ships. No reviewer.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/core/ci-policy.test.ts tests/core/effort.test.ts tests/core/review-effort.test.ts tests/core/roles.test.ts tests/infra/base-sync.test.ts tests/infra/build-atomic.test.ts tests/infra/claims.test.ts tests/infra/dod-shell.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/exec.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/github-ship.test.ts tests/infra/init.test.ts tests/infra/ops.test.ts tests/infra/pr-summary.test.ts tests/infra/ship.test.ts tests/infra/stray-processes.test.ts tests/scenarios/base-sync-committed.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/candidate-pins.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/card-amend-command.test.ts tests/scenarios/card-amend.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/finding-identity.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/lesson-dup.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/mutants-review.test.ts tests/scenarios/narration-quote.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/review-admit-foreign.test.ts tests/scenarios/review-admit-strand.test.ts tests/scenarios/review-block.test.ts tests/scenarios/review-no-run.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failing-line.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/ship-saga-leg.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/t1-plan.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/web-card-skills.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/agent-text-audit.test.ts tests/surface/approver.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/bench.test.ts tests/surface/budget-doc.test.ts tests/surface/card-impact.test.ts tests/surface/card-phase-doc.test.ts tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts tests/surface/claude-md-reuse.test.ts tests/surface/command-lines.test.ts tests/surface/config.test.ts tests/surface/coordinator-effort.test.ts tests/surface/doc-claims.test.ts tests/surface/edge-scope.test.ts tests/surface/enum-once.test.ts tests/surface/fix-task-clear.test.ts tests/surface/frontmatter.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-name.test.ts tests/surface/hooks.test.ts tests/surface/init-base-ci.test.ts tests/surface/init-no-package.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/mutant-gen.test.ts tests/surface/mutants.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/pre-review-limit-reset.test.ts tests/surface/pre-review.test.ts tests/surface/ps-guard-read.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/review-bench-export.test.ts tests/surface/review-bench.test.ts tests/surface/reviewer-env.test.ts tests/surface/templates.test.ts tests/surface/unattended.test.ts tests/surface/verifier-binding.test.ts tests/surface/verifier.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/pr-summary-ask.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 6 fail on main and pass after; every other DoD test passes with no line changed.

## PR summary

### What
A failed ship's `OPERATION_RESULT` is now owed in the card-run write that stores its result. The ledger marks the operation `failed` only after that write. A lost result append or result write no longer makes the next `card next` ship the candidate again.

### Why / Intent
Issue 821. `applyShipResult` marked a failed ship `failed` and appended its result before `finish` wrote the run. A lost append or write left the run as stored before the ship, with no open operation, so the next `card next` shipped again. The other `same_class` appends stay as on main; they are a follow-up issue.

### How / Behaviour
`applyShipResult` in `src/loop/card-runner.ts` owes the failed result (`owe`) in a variable that `finish` reads. Outside history, `finish` adds it to the write's `journalOwed`, marks the operation `failed` after the write, runs the caller's step, then calls `deliverOwed` for that key. A superseded or stopped run keeps one result, the history result.

### System impact
The result of a failed ship moves after the caller's events in the journal, for example after a refuting `ATTEMPT_FINISHED`. Merged, merge-unconfirmed and effect-unknown results are unchanged.
CLI/API/state compatibility: No command, option, exit code or schema changes. A run stored by main reads as before.
Performance and resource lifetime: No new file, read or process. The run holds one more owed entry after a failed ship.
Concurrency and locking: Locks and their order are unchanged. A lost write or a lost `CI_CLASSIFIED` now leaves the operation `issued`, so the next `card next` waits on it.

### Security
No new input, path or output.
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
Ten new tests in the `T0-SHIP-LOST-APPEND-FAILED` block of `journal-owed.test.ts` fail on main and pass after. They cover a lost result append, the recovery of three directives, a promoted repair, a lost `CI_CLASSIFIED` and a lost result write, the fault-free data, and the two history cases.
Failure cases: A lost `OPERATION_RESULT` append, a lost `CI_CLASSIFIED` append, and a lost card-run rename after the ship returns.
Evidence and verification limits: The DoD result is in Attempt evidence. The fault-point check does not drive failed ship results; `references/not-covered.md` names the gap.

### Risk
Low. The change is inside `applyShipResult` and reuses the owed-event path of the merged result.
Failure and detection: A lost or doubled result shows as a missing or second `OPERATION_RESULT` in the journal and in `aidlc audit verify`.
Rollback and state recovery: Revert the commit. An owed failed result in a stored run is still appended once by the next `card next`.

### Ownership
Card T0-SHIP-LOST-APPEND-FAILED, issue 821.

### Docs
`docs/OPERATIONS.md` Audit, the card-runner outcome bullet of `docs/ARCHITECTURE.md`, `references/not-covered.md` of `verify-card-run-writes`, and `changelog.d/T0-SHIP-LOST-APPEND-FAILED.md`.

## Attempt evidence

RED commit 01863b23 on base d8b68057 (test commits 60cb46c8, 78269d54 and 01863b23; the second looks up the first operation before a second ship, since the ledger lists operations in no fixed order; the third checks the first result before the directive in rows 2 (b) and (c)). A run of only the new block (`--test-name-pattern "T0-SHIP-LOST-APPEND-FAILED"`) with the base `src/loop/card-runner.ts`: 10 tests, 0 pass, 10 fail.

| Item | Proof | Result |
|---|---|---|
| 1 | `journal-owed.test.ts` acceptance 1 | RED on main (DoD receipt kept, no owed entry), pass after |
| 2 | acceptance 2 (a), (b), (c), one test per row | RED on main ((a) `close`; (b) and (c) first result never journaled), pass after |
| 3 | acceptance 3 | RED on main (neither event), pass after |
| 4 | acceptance 4 (a), (b), one test per row | RED on main (operation `failed`), pass after |
| 5 | acceptance 5 | RED on main (no owed entry), pass after |
| 6 | acceptance 6 (a), (b), one test per row | RED on main (two results), pass after |
| 7 | DoD; existing lines of `journal-owed.test.ts` unchanged (`git diff` adds lines only); `fault-points.test.ts` with `KNOWN_VIOLATIONS` unchanged | see DoD line below |
| 8 | `docs/OPERATIONS.md` sentence after `A merge result is appended only while`; `OPERATIONS_SENTENCES` pins | written, pins pass |
| 9 | `docs/ARCHITECTURE.md` end of the outcome bullet; `ARCHITECTURE_SENTENCE` pin | written, pin passes |
| 10 | `references/not-covered.md`, commands the check does not drive; `templates.test.ts` | written, pass |
| 11 | `changelog.d/T0-SHIP-LOST-APPEND-FAILED.md`; `changelog-fragments.test.ts` | pass |

Diff, added plus deleted: card-runner.ts 14, journal-owed.test.ts 204, docs 4, not-covered.md 3, changelog 1; total 226 against the estimate of 146, of which tests 204 for ten tests and their fixture.
