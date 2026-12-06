---
id: T0-SHIP-CI-WAIT-ON
title: "A ship or resume that ends `ci-timeout` of class unknown stores a CI WAIT on its PR, appending the classification and writing the run before the operation is marked failed"
status: todo
branch: T0-SHIP-CI-WAIT-ON
worktree: D:\wt\AIDLC\T0-SHIP-CI-WAIT-ON
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/ci-wait-resume.test.ts
  - tests/scenarios/fault-points.test.ts
  - .claude/skills/verify-card-run-writes/SKILL.md
  - docs/OPERATIONS.md
  - changelog.d/T0-SHIP-CI-WAIT-ON.md
  - specs/tasks/T0-SHIP-CI-WAIT-ON.md
dod_command: npm run typecheck && node --test tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/agent-text-audit.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a ship or resume result is `ci-timeout` of CI class `unknown`, the ship path has `resumeCi`, the result names a PR, and the run holds a candidate and an `ownerGeneration`, the card runner shall store WAIT with `ciWait`.
  - R2. The `ciWait` of R1 shall hold the result's PR number, the run's candidate sha and digest, the configured base and the run's `ownerGeneration`.
  - R3. On the path of R1, the card runner shall append `CI_CLASSIFIED`, then write the run owing `OPERATION_RESULT`, then mark the operation failed and deliver that result.
  - R4. On the path of R1, the card runner shall record no rerun and return a `wait` directive that names the PR and `aidlc card next <card id>`.
  - R5. When a condition of R1 fails, the card runner shall apply the result as before this card.
  - R6. `COVERED` in `tests/scenarios/fault-points.test.ts` shall gain stage I, `card next` at SHIP whose ship ends as in R1, with its own fault-free end: CLOSE after one `ship` and one `resumeCi` call.
  - R7. The coverage record of `.claude/skills/verify-card-run-writes/SKILL.md` shall name the command of stage I and its end.
  - R8. `docs/OPERATIONS.md`, Fault-point check, shall state (a) the count of covered commands; (b) the command of stage I and its end.
  - R9. `changelog.d/T0-SHIP-CI-WAIT-ON.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/ci-wait-resume.test.ts`, the fixture of T0-SHIP-CI-WAIT-RESUME at SHIP with no `ciWait`, a ship path whose `ship` returns a scripted result; one subtest per row. Rows that store: the CI gate's pending timeout line; its unreadable timeout line; `ownerGeneration` 0. Each: WAIT, `ciWait` deep-equal to R2's values, the operation `failed`, `run.ci` unchanged, a `wait` directive naming PR 42 and `aidlc card next`. RED before this card. [R1] [R2] [R4] [dod arm 2]
  - 2. Same file, rows that do not store, over a ship path with `resumeCi` unless the row removes it: no `ownerGeneration`; no `resumeCi`; no PR number; no candidate; a `ci-timeout` of class transient; a `ci-red`. Each: the stored state, stop reason and operation status that main's `applyShipResult` gives that result, written as literals. [R5] [dod arm 2]
  - 3. Same file: ship `ci-timeout`, a fresh `CardRunner`, resume `ci-timeout`, a fresh `CardRunner`, resume `merged`. One `ship` call, two `resumeCi` calls on PR 42, `ciWait` kept until CLOSE removes it, the review ledger and `run.ci` unchanged throughout. RED before this card. [R1] [R4] [dod arm 2]
  - 4. Stage I passes: its fault-free run rests at its end; the `OPERATION_RESULT` fault point reaches it through the owed delivery; a point that loses `CI_CLASSIFIED` or the run write leaves the operation issued and matches a pin whose recovery is `aidlc ops reconcile`; no invariant violation. RED before this card. [R3] [R6] [dod arm 2]
  - 5. The PR summary quotes the failing line of the check under a scratch break that drops the `ciWait` write, reverted before the commit. [R3] [R6]
  - 6. Coverage record and doc text (reviewer-verified against the diff): R7's statement in SKILL.md, (a) and (b) of R8, and `DOC_SENTENCES` with the changed sentences. [R7] [R8] [dod arm 2]
  - 7. Every other test of the DoD files that exists before this card passes with no line changed, except: the stage letters of `fault-points.test.ts` widened to A to I; and the `ci-timeout` row of T0-SHIP-CI-WAIT-RESUME acceptance 4, whose expected state and `ciWait` may change to those of R1 and R2. The `ci-timeout` row of `card-state-stored.test.ts` (no `resumeCi`) stays. [R5] [dod arm 2]
  - 8. The fragment of R9 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R9] [dod arm 2]
depends_on: [T0-SHIP-CI-WAIT-FAULTS]
budget: 150
tdd: true
diagnosis:
  root_cause: "`applyShipResult` marks the operation failed (src/loop/card-runner.ts:3611) and stops a `ci-timeout` of class unknown with reason `ci` (:3708), so checks still pending at the gate's end lose the PR and the next move is a person's (issue 614)."
  same_class: "On main a lost append after :3611 lets the next `card next` ship again; this card orders the writes of its own path only."
sweep: "git grep at main f43aac8f. Failure path: card-runner.ts:3611-3612, then `classifyCiFailure` and `CI_CLASSIFIED` at :3686-3687, then `finish` at :3701. The owed-result order: the `effect-unknown` path at :3599-3608; `OwedEvent.type` (types.ts:878) holds `OPERATION_RESULT`. Adapter timeout lines: github-ship.ts:516 (unreadable) and :536 (pending). Fault check: `COVERED`, pins and their letter pattern (:796), `DOC_SENTENCES` read from OPERATIONS.md; coverage record pinned by agent-text-audit.test.ts:41."
non_goals:
  - "the operator text in docs/OPERATIONS.md, docs/ARCHITECTURE.md and CLAUDE.md: card T0-SHIP-CI-WAIT-DOCS"
  - "the replay after a lost append on other failure outcomes: a follow-up issue"
  - "the PR view after the merge, the check-run read and the merge-state read, which accept a timed-out receipt: unchanged, a follow-up issue"
hygiene: "Owner comment of 2026-12-01 and decisions A and B of 2026-12-06 on issue 614. R3 needs no new owed event type. verify-card-run-writes: card-runner.ts is in its coverage record; R3 orders the writes of R1's path and stage I drives them; the Sync commit moves at CLOSE to the merge commit (card-loop.md, SHIP). An invariant violation stops the card for the skill's Findings, never a pin. Ten newest lessons of docs/LESSONS.md checked on 2026-12-06: complete RED TAP (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL); TEMP and TMP outside the profile in a lane scratch directory (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE); one subtest per row (T0-GRACE-STORED-GE); the rest do not apply. Estimate (added plus deleted, a changed line counted twice): card-runner.ts 28, ci-wait-resume.test.ts 52 (rows 1 and 2 36, row 3 14, row 4 2), fault-points.test.ts 58 (stage and end 30, two pins 24, letters 2, sentences 2), SKILL.md 3, OPERATIONS.md 2, changelog 1; 144."
doc_sync: docs/OPERATIONS.md, .claude/skills/verify-card-run-writes/SKILL.md
---

# T0-SHIP-CI-WAIT-ON

From issue 614. Order: T0-SHIP-CI-WAIT and T0-SHIP-CI-MERGE-BY, T0-SHIP-CI-WAIT-GUARDS, -RESUME, -RESULTS, -FAULTS, this card, then -DOCS.

## Deliverable
A ship whose checks are still pending when the CI gate ends keeps its PR as a CI WAIT, and the next `card next` resumes it. This card makes the CI WAIT reachable.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/agent-text-audit.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new store, trace and stage I tests pass; the allowed changed rows pass; every other DoD test passes unchanged.
