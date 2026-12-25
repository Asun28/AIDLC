---
id: T0-REPAIR-BLOCKING-BLOCK
title: "A review that blocks the merge is not published as a pass after an advisory ship block under the same reviewer name (issue 1616)"
status: todo
branch: T0-REPAIR-BLOCKING-BLOCK
worktree: D:\wt\AIDLC\T0-REPAIR-BLOCKING-BLOCK
allow_paths:
  - src/loop/card-formal-gate.ts
  - tests/scenarios/r3-fallback.test.ts
  - changelog.d/T0-REPAIR-BLOCKING-BLOCK.md
  - specs/tasks/T0-REPAIR-BLOCKING-BLOCK.md
dod_command: npm run typecheck && node --test tests/scenarios/r3-fallback.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/t0-flow.test.ts tests/surface/card-runner-family.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc card next` takes an R3 decision in place of a ship result as the source of the published verdict document, it shall write the document only if the record of that R3 decision has `mergeBlocking` false. With `true`, or without the field, it shall write no document.
  - R2. WHEN the R3 decision is itself the last decision, the repair shall stay as on 10f8dcc0.
  - R3. `changelog.d/T0-REPAIR-BLOCKING-BLOCK.md` shall state R1.
acceptance:
  - "1. tests/scenarios/r3-fallback.test.ts :: `T0-REPAIR-BLOCKING-BLOCK acceptance 1`: four cards. Before an advisory ship block, an R3 block with `mergeBlocking` true, one without the field and one with false: only the last is published. An R3 pass without the field that is itself the last decision is published. [R1] [R2] [dod arm 2]"
  - "2. The other tests of the DoD files pass unchanged. [R2] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails acceptance 1: the line left out; a record without the field passes; every decision in place of a ship result refused; the check also on the last decision itself. [R1] [R2]"
  - "4. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R3. [R3] [dod arm 2]"
depends_on: [T0-SMALL-ISSUES-1608-1614]
budget: 45
tdd: true
sweep: "`repairCanonical` has two callers in `formalReviewGate`. Each checks the last decision: a pass, or a block that `invocationBlocking` calls advisory. Neither checks an R3 decision that `repairCanonical` takes in its place. `publishRuled` writes only a pass by ruling. No other code writes the document from an earlier decision."
forbid:
  - "a use of `invocationBlocking` for the R3 decision: without the field it reads `lastVerdict`, which is then the verdict of the ship"
  - "a change of an existing test"
non_goals:
  - "the order of an R3 run and a ship in flight"
diagnosis:
  root_cause: "T0-SMALL-ISSUES-1608-1614 compares only `outcome`, and `block` stands for a block that stops the merge and for an advisory one. `publishCanonical` then writes each block as a pass with advisory notes."
  repro: "Acceptance 1, first card, on 10f8dcc0: the document is written."
  same_class: "The sweep."
doc_sync: "none: docs/ARCHITECTURE.md and docs/OPERATIONS.md do not say which decision a repair takes."
---

# T0-REPAIR-BLOCKING-BLOCK

## Deliverable
Issue 1616. The published document never turns a review that stops the merge into a pass.

## When it can happen
Only where the top-level `reviewer` has the name of a formal reviewer, and an R3 run records a blocking decision while a ship is in flight whose own verdict is an advisory block. This repository uses different names.

## RED
On 10f8dcc0 acceptance 1 fails at its first card: the blocking R3 decision is published.

## Contract change
R1 of T0-SMALL-ISSUES-1608-1614 asks for a repair whenever the two outcomes are equal. This card narrows it.

## Order
T0-HOOK-GUARD-FILES and T0-CLI-JSON-ERRORS share no file with it.

## PR text
Closes #1616

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | tests/scenarios/r3-fallback.test.ts, four tests named `T0-REPAIR-BLOCKING-BLOCK acceptance 1: ...`, one for each card, so that each shows its own RED | On bfef45df (the tests alone): the block with `mergeBlocking` true and the block without the field fail, actual `r3:later`; the other two pass. With the source line: all four pass. |
| 2 | The DoD command; no existing test is changed | Exit 0, 392 tests pass, 0 fail |
| 3 | Mutants of `if (decided !== latest && decided.mergeBlocking !== false) return;`, each alone against acceptance 1: the line left out; `decided.mergeBlocking` in place of `!== false`; `decided !== latest` alone; `decided.mergeBlocking !== false` alone | Control passes, 4 of 4 fail acceptance 1 |
| 4 | tests/surface/changelog-fragments.test.ts; `changelog.d/T0-REPAIR-BLOCKING-BLOCK.md` | Pass; the text states R1 |
