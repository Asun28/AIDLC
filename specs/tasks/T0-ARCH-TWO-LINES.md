---
id: T0-ARCH-TWO-LINES
title: "docs/ARCHITECTURE.md names each part of bench/ and each result of a ship review without a verdict"
status: todo
branch: T0-ARCH-TWO-LINES
worktree: D:\wt\AIDLC\T0-ARCH-TWO-LINES
allow_paths:
  - docs/ARCHITECTURE.md
  - specs/tasks/T0-ARCH-TWO-LINES.md
dod_command: npm run typecheck && node --test tests/surface/module-map.test.ts tests/surface/layers.test.ts tests/surface/bench.test.ts tests/surface/command-lines.test.ts tests/infra/ship.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The module map shall name `bench/reviewer.json`, `bench/reviewer-check.ts` and `bench/outcome/`, each with its use in one clause.
  - R2. The outcome map of the card runner shall give for `review-no-verdict` the three results of src/loop/card-ship-result.ts - a stop on a resumed CI wait, a wait on a quota or rate limit, and one retry before the stop.
  - R3. Each other line of docs/ARCHITECTURE.md shall stay unchanged.
acceptance:
  - 1. Reviewer-verified against the diff - one new line after the `bench/` line of the module map names the three parts. The `bench/` line itself stays, because tests/surface/bench.test.ts holds it as exact text. [R1] [R3]
  - 2. Reviewer-verified against src/loop/card-ship-result.ts - the `resume` check before the switch gives the stop on a resumed CI wait, and the case `review-no-verdict` gives the wait, the retry and the stop. [R2]
  - 3. The tests that read docs/ARCHITECTURE.md in the DoD pass without a change. [R3] [dod arm 2]
  - 4. Typecheck and tree checks pass. [R3] [dod arm 1]
depends_on: [T0-ORCH-UNATTENDED]
budget: 20
tdd: false
diagnosis:
  root_cause: "T0-R3-REVIEWER-RECORD and the outcome cards added files below bench/, and a quota hold became a wait, without a change of these two lines."
  same_class: "The map of src/ is complete: tests/surface/module-map.test.ts checks each file. No test checks bench/ or the outcome map."
forbid:
  - a change below src/, tests/, bench/ or templates/
  - a change of another file below docs/
non_goals:
  - A test that compares the outcome map with the code.
  - A description of each file below bench/outcome/. bench/outcome/README.md has it.
  - docs/OPERATIONS.md, which describes both subjects already.
---

# T0-ARCH-TWO-LINES

## Deliverable
A reader of the architecture finds where the record of the R3 reviewer and the outcome tables are, and sees that a quota hold of a ship review is a wait and not a retry.

## Decisions
Decision D42 of 2027-01-01, under the owner's delegation of 2027-01-01T19:25Z. No issue. Source: two follow-ups of 2027-01-01 (T0-SHIP-SHA-RETRY-TEXT and T0-R3-REVIEWER-RECORD).

- It waits for T0-ORCH-UNATTENDED, because both change docs/ARCHITECTURE.md. It is done before T0-DEPLOY-ACTIVE-GOAL, which changes that file too.
- No changelog fragment: the behaviour does not change.
