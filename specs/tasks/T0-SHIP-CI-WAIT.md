---
id: T0-SHIP-CI-WAIT
title: "A card run can hold a `ciWait` checkpoint, and `card next` selects WAIT in place of SHIP for one bound to the current candidate; no code creates it yet"
status: merged
branch: T0-SHIP-CI-WAIT
worktree: D:\wt\AIDLC\T0-SHIP-CI-WAIT
allow_paths:
  - src/core/types.ts
  - src/core/card-machine.ts
  - src/loop/card-runner.ts
  - src/loop/controller.ts
  - tests/core/types.test.ts
  - tests/core/card-machine.test.ts
  - tests/scenarios/ci-wait-select.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-CI-WAIT.md
  - specs/tasks/T0-SHIP-CI-WAIT.md
dod_command: npm run typecheck && node --test tests/core/types.test.ts tests/core/card-machine.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `CardRun` (`src/core/types.ts`) shall accept an optional `ciWait` with `pr` (positive integer), `candidateSha`, `candidateDigest` and `base` (non-empty strings) and `ownerGeneration` (non-negative integer), and refuse one that lacks a field or holds another value.
  - R2. When the evidence without `ciWait` selects SHIP, `selectCardState` (`src/core/card-machine.ts`) shall select WAIT for that evidence with `ciWait` set, with a reason that names the CI wait and the PR number.
  - R3. When the evidence without `ciWait` selects a state other than SHIP, `selectCardState` shall return for that evidence with `ciWait` set the decision it returns without it.
  - R4. The card runner (`src/loop/card-runner.ts`) shall give `selectCardState` the stored `ciWait.pr` as `ciWait` evidence exactly when the stored `candidateSha` and `candidateDigest` equal the sha and digest of the run's candidate.
  - R5. When `card next` selects the WAIT of R2, the card runner shall store state WAIT with `ciWait` kept and return a `wait` directive naming the PR, with no ship call, operation record, review request or pool admission.
  - R6. When a `card-result` report patch, bare or under `run`, holds `ciWait`, the controller (`src/loop/controller.ts`) shall refuse it as loop-owned evidence before any write.
  - R7. No code under `src/` shall create or replace a `ciWait` value; a save of a run keeps the stored one.
  - R8. `docs/ARCHITECTURE.md` shall state (a) the CI WAIT rung between BUILD and SHIP; (b) `ciWait` fields and candidate binding in the card-run row; (c) that a raw `card-result` patch cannot set `ciWait`; (d) that no code creates or replaces it.
  - R9. `changelog.d/T0-SHIP-CI-WAIT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/types.test.ts`, a new test: a `cardRun()` with a valid `ciWait` parses with it kept, also after a JSON round trip. One row each throws: each of the five fields missing; `pr` 0, 1.5 or `"42"`; `ownerGeneration` -1 or 1.5; an empty `candidateSha`, `candidateDigest` or `base`; `ciWait` null. RED on main. [R1] [dod arm 2]
  - 2. `tests/core/card-machine.test.ts`, a new test: `ev({ candidateReady: true, ciWait: 42 })` selects WAIT with a reason matching `/CI wait/` and `/42/`. RED on main. [R2] [dod arm 2]
  - 3. Same file, a new test: for the evidence of each other outcome (unknown operation, expired grace, terminal, stale ownership, capability blocker, DONE, running operation, CLOSE, deadline reached, review exhausted, repair exhausted, PREPARE, REVIEW_FIX, BUILD, and the final BUILD with `candidateReady` and `buildIncomplete` both false), the decision with `ciWait: 42` deep-equals the decision without it. [R3] [dod arm 2]
  - 4. `tests/scenarios/ci-wait-select.test.ts`: a card built to a ready candidate, then a `ciWait` for PR 42 bound to it stored. `card next` returns `wait` naming PR 42; the `DryRunShipPath` holds no request; the operation ledger and the review queue gain no record; the journal gains one `CARD_STATE` to WAIT and nothing else; the stored run has state WAIT and the stored `ciWait`. A second `card next` returns the same directive and appends no event. RED on main. [R4] [R5] [R7] [dod arm 2]
  - 5. Same file, one row each: a `ciWait` with another `candidateSha` or another `candidateDigest`. `card next` ships as on main: one ship request and a `close` directive. [R4] [dod arm 2]
  - 6. Same file, one row each: a `card-result` report whose data is `{ ciWait }`, `{ run: { ciWait } }` or `{ ciWait: { pr: 0 } }` throws `/raw patch/`, and the card-run file and the journal file are byte-identical before and after. RED on main. [R6] [dod arm 2]
  - 7. `git grep -n ciWait -- src` shows no expression that builds or assigns a `ciWait` value (reviewer-verified against the diff). [R7]
  - 8. Every test of the DoD files that exists on main passes with no line changed, the `ci-timeout` row (STOP) of `tests/scenarios/card-state-stored.test.ts` included. [R3] [R7] [dod arm 2]
  - 9. Doc text (reviewer-verified against the diff). `docs/ARCHITECTURE.md` makes statements (a) to (d) of R8. [R8]
  - 10. The fragment of R9 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R9] [dod arm 2]
depends_on: []
budget: 145
tdd: true
diagnosis:
  root_cause: "`CardEvidence` (src/core/card-machine.ts:13-46) derives WAIT only from an unknown or running operation (:60-73, :93), and `CardRun` (src/core/types.ts:943) holds no record of a pending CI wait, so a stored WAIT selects SHIP (:126) and runs the whole ship again (owner comment of 2026-12-01 on issue 614)."
  same_class: "The `review-quota` and `record-changed` WAITs (src/loop/card-runner.ts:3675, :3707) are meant to select SHIP next; the `merge-verify` and `operation:` WAITs are held by an UNKNOWN operation."
sweep: "git grep at main ad93bb82. `selectCardState` has one caller, `CardRunner.assess` (card-runner.ts:1219), which also serves the dry assessments at :1117 and :1297; the `act` WAIT case (:1383-1386) saves the selection. Raw patch guard: controller.ts:740, pinned by t0-flow.test.ts:2135-2137. Card-run row of ARCHITECTURE.md:210: loop-evidence-docs.test.ts, templates.test.ts:704 and :771, and journal-owed.test.ts:511-521 (the text right after `the run revision (compare-and-set for snapshot writes), `) pin it. Precedence text: ARCHITECTURE.md:153-165 changes; CLAUDE.md:51-54 and both card-loop.md copies (6493 of 6500 bytes) wait for T0-SHIP-CI-WAIT-ON. The schema is inline: public-surface.txt gains no name."
non_goals:
  - "the resume: `card next` on the WAIT of R2 calls `resumeCi` under a new fenced operation, with the deadline checked before the merge (github-ship.ts:535 merges right after green checks): card T0-SHIP-CI-WAIT-RESUME"
  - "what a stored `ownerGeneration` or `base` other than the run's does: recorded here, not compared; the owner decides it for T0-SHIP-CI-WAIT-RESUME"
  - "the ci-timeout of class unknown that creates `ciWait`, docs/OPERATIONS.md, CLAUDE.md, both card-loop.md copies and the fault-point extension: card T0-SHIP-CI-WAIT-ON, after T0-SHIP-CI-WAIT-RESUME"
  - "a stored `ciWait` that does not parse: the run read fails, as for any malformed field"
  - "the PR view after the merge, the check-run read and the merge-state read of the normal `ship`, which accept a timed-out receipt (noted by the lane of T0-SHIP-CI-RESUME): a follow-up issue"
  - "`card continue`, `card ci-reconcile` and `github.ciTimeoutMs`: unchanged"
hygiene: "Issue 614, owner comment of 2026-12-01: card 2 (the runner side) is split in three to keep each budget at 150 or less; this is the first. The comment's authority binding is read as `ownerGeneration`. The rung comes after the deadline rung, so the selection checks the deadline. verify-card-run-writes: card-runner.ts is in its coverage record (`CardRunner.next`); no write is added, dropped or reordered, so fault-points.test.ts runs unchanged. Ten newest lessons of docs/LESSONS.md checked on 2026-12-06: complete RED TAP (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL); TEMP and TMP outside the profile, in a lane scratch directory (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE); one subtest per row (T0-GRACE-STORED-GE); the rest do not apply. Estimate: src 20, tests 115, docs 6, changelog 1."
doc_sync: docs/ARCHITECTURE.md
---

# T0-SHIP-CI-WAIT

From issue 614.

## Deliverable
A `ciWait` checkpoint bound to the current candidate makes `card next` select WAIT in place of SHIP. No code creates it yet, so the loop behaves as on main.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/types.test.ts tests/core/card-machine.test.ts tests/scenarios/ci-wait-select.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new schema, selection and `ci-wait-select` tests pass; every other DoD file passes unchanged.
