---
id: T0-DRY-RUN-REVIEW-GATE
title: "On the `dry-run` ship path, a remote card stops for `capability` when `gateRequired` is true and no reviewer command is set (issue 1500)"
status: todo
branch: T0-DRY-RUN-REVIEW-GATE
worktree: D:\wt\AIDLC\T0-DRY-RUN-REVIEW-GATE
allow_paths:
  - src/loop/card-assess.ts
  - tests/scenarios/dry-run-review-gate.test.ts
  - tests/scenarios/r3-fallback.test.ts
  - tests/scenarios/t0-flow.test.ts
  - README.md
  - changelog.d/T0-DRY-RUN-REVIEW-GATE.md
  - specs/tasks/T0-DRY-RUN-REVIEW-GATE.md
dod_command: npm run typecheck && node --test tests/scenarios/dry-run-review-gate.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-POLICY-PIN R3 decisions 1-2|T1-REVIEW-INPUTS R3 decision 1 .F6, F7." tests/scenarios/r3-fallback.test.ts tests/scenarios/t0-flow.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a remote run without a verified merge is on the `dry-run` ship path, `gateRequired` is true and `formalReview.command` is empty, THEN `assess` shall give `selectCardState` a capability blocker that names both settings and `aidlc.config.json`.
  - R2. WHEN that blocker is the first rule of `selectCardState` that applies, `aidlc card next` shall return the `capability` stop and, in that call, record no operation, review request, worktree or attempt.
  - R3. The blocker shall not apply to a run with a verified merge, to a local run, with `gateRequired` false, with a reviewer command, or on the `scaffold` and `github` ship paths.
  - R4. `README.md` shall state that a remote card on the `dry-run` path stops before its merge when `gateRequired` is `true` and `formalReview.command` is empty.
  - R5. `changelog.d/T0-DRY-RUN-REVIEW-GATE.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/scenarios/dry-run-review-gate.test.ts :: `T0-DRY-RUN-REVIEW-GATE acceptance 1` (a new run; a run that is ready to ship, whose worktree and attempts stay as they are) [R1] [R2] [dod arm 2]"
  - "2. tests/scenarios/dry-run-review-gate.test.ts :: `T0-DRY-RUN-REVIEW-GATE acceptance 2` (each other setting of R3; the default gate ends as DONE) [R3] [dod arm 2]"
  - "3. tests/scenarios/dry-run-review-gate.test.ts :: `T0-DRY-RUN-REVIEW-GATE acceptance 3` (a verified merge goes on to `close`) [R3] [dod arm 2]"
  - "4. Two existing tests use the refused configuration by accident, so one setting of each fixture changes and every assertion stays. `T1-REVIEW-POLICY-PIN R3 decisions 1-2` (tests/scenarios/r3-fallback.test.ts) gets `gateRequired: false`. `T1-REVIEW-INPUTS R3 decision 1 (F6, F7)` (tests/scenarios/t0-flow.test.ts) gets `mode: 'local'`. The DoD runs these two tests by name; CI runs both files whole. [R1] [dod arm 3]"
  - "5. Attempt evidence: each defect alone fails its test of 4 before and after the change of its fixture. First test: the hand-off, or its event, recorded before the merge base read; a second read. Second test: the policy hash missing from the ledger or the event; the hash of the document ignored; a tagged-only block counted as a block, always or only under a required gate; the notes missing from the stop or the event; the DoD receipt cleared, or kept as the receipt of a block; no ship-path decision recorded. [R1]"
  - "6. Attempt evidence: each mutant alone fails a test of 1 to 3: no blocker; `gateRequired`, the command, the mode, the verified merge or the ship path not read; the detail without the setting to change. [R1] [R2] [R3]"
  - "7. reviewer-verified against the diff: the texts of R4 and R5. [R4] [R5]"
depends_on: []
budget: 79
tdd: true
sweep: "`git grep -l gateRequired -- tests` on 5818f0ef: 59 test files; on the changed code only the two tests of acceptance 4 fail without their fixture change. The default is false. The configuration files that set it true, `aidlc.config.json` and `templates/profiles/claude-github.json`, select the `github` path and set a reviewer command."
forbid:
  - network
  - "a change to an existing test other than the two fixture settings of acceptance 4; the shared fixture `policyPin` stays"
non_goals:
  - "a local card: with the same settings on the `dry-run` path it still ends as DONE with no review decision, as before; the `scaffold` blocker also covers remote runs only"
  - "a stored `capability` stop: this card does not lift it, so it stays on the run after the correction, as on the `scaffold` path"
  - "the text of this change in `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md`: T0-REVIEW-FIXES-DOCS adds it"
diagnosis:
  root_cause: "`formalReviewGate` returns at once when `formalReview.command` is empty, and the capability blocker of `assess` covered the `scaffold` path only, so the simulated merge closed the card with no review."
  same_class: "the `scaffold` path has its own blocker; the `github` path with `gateRequired: true` refuses a ship with no verdict for the head."
---

# T0-DRY-RUN-REVIEW-GATE

Issue: 1500

## Deliverable
On the `dry-run` path, `aidlc card next` stops a remote card before its merge when a review is required and no reviewer command is set. A local card is not covered. The stop says `gateRequired is true and formalReview.command is empty, so the dry-run ship path would record card <id> as merged with no review; set formalReview.command in aidlc.config.json`.

## RED
On 5818f0ef both rows of acceptance 1 fail: the new run gets `prepare`, and the run that is ready to ship gets `close` after its simulated merge. Acceptance 2 and 3 pass there; they guard R3.

## Order
T0-ENDED-SHIP-WAITS changes `src/loop/card-assess.ts` at another place, so the two cards do not run at the same time. Either order works. This card shares no file with T0-ORCH-CLAIM-CONFLICT, T0-STORE-SHORT-WRITE and T0-JOURNAL-SHORT-APPEND, so it can run beside them.

`T0-REVIEW-FIXES-DOCS` records this change in `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` after this card has merged.

## Attempt evidence
RED on 0f29ddbb (the new test file on main c16f2b20): `node --test tests/scenarios/dry-run-review-gate.test.ts` exits 1. Both rows of acceptance 1 fail: the new run gets `prepare`, the run that is ready to ship gets `close`. Acceptance 2 and 3 pass.

| Item | Proof | Result |
|---|---|---|
| 1 | DoD arm 2, `acceptance 1`, two tests | both pass |
| 2 | DoD arm 2, `acceptance 2` | pass |
| 3 | DoD arm 2, `acceptance 3` | pass |
| 4 | DoD arm 3, the two tests by name | both ran and passed: `ok 1 - T1-REVIEW-POLICY-PIN R3 decisions 1-2`, `ok 2 - T1-REVIEW-INPUTS R3 decision 1 (F6, F7)`; tests 2, pass 2, fail 0 |
| 5 | each defect of the table below alone, on copies of main c16f2b20 (before) and of the candidate (after) | 14 of 14 fail before, 14 of 14 fail after; with no defect both tests pass |
| 6 | each mutant of the table below alone, `node --test tests/scenarios/dry-run-review-gate.test.ts` | 7 of 7 fail; with no mutant all pass |
| 7 | the diff of `README.md` and `changelog.d/T0-DRY-RUN-REVIEW-GATE.md` | for the reviewer |

| Defect of item 5 | Before | After |
|---|---|---|
| A1 the merge base is read after the hand-off and its event | fails | fails |
| A2 the hand-off alone is recorded before the read | fails | fails |
| A3 the event alone is recorded before the read | fails | fails |
| A4 the binding reads the merge base a second time | fails | fails |
| B1 the policy hash is not in the ledger | fails | fails |
| B2 the hash the document names is ignored | fails | fails |
| B3 the policy hash is not in the event | fails | fails |
| B4 a tagged-only block counts as a block | fails | fails |
| B5 a tagged-only block counts as a block under a required gate only | fails | fails |
| B6 the notes are missing from the stop | fails | fails |
| B7 the DoD receipt is cleared | fails | fails |
| B8 the notes are missing from the event | fails | fails |
| B9 the DoD receipt is kept as the receipt of a block | fails | fails |
| B10 no ship-path decision is recorded | fails | fails |

| Mutant of item 6 | Test that fails |
|---|---|
| M1 no blocker | acceptance 1, both rows |
| M2 `gateRequired` is not read | acceptance 2 and 3 |
| M3 `formalReview.command` is not read | acceptance 2 |
| M4 the mode is not read | acceptance 2 |
| M5 the verified merge is not read | acceptance 3 |
| M6 the ship path is not read | acceptance 2 |
| M7 the detail names no setting to change | acceptance 1, both rows |
