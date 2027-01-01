---
id: T0-LATER-TREE
title: "Record the evidence for TREE against its original cohort"
status: merged
branch: T0-LATER-TREE
worktree: D:\wt\AIDLC\T0-LATER-TREE
allow_paths:
  - docs/reliability/later-tree.md
  - specs/tasks/T0-LATER-TREE.md
dod_command: npm run typecheck && node --test tests/surface/prose.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The record shall select the first 100 distinct post-#750 runs by start whose reviewed candidate contains the change and identify unfinished runs.
  - R2. After completion the record shall count runs with post-pass CI failure on the frozen twenty paths once per run and report R3 and CI reach separately.
  - R3. The record shall flag more than one affected run for owner decision with bounds on ambiguous failures.
  - R4. If evidence is incomplete the report shall name missing inputs and bound the result or leave it open without changing the register.
acceptance:
  - 1. Check candidate ancestry and membership before reading outcomes (reviewer-verified against the diff) [R1]
  - 2. Trace every counted failure to a passing R3 candidate and one of the original twenty file names (reviewer-verified against the diff) [R2]
  - 3. Distinguish one failure from two and leave uncertain comparisons open (reviewer-verified against the diff) [R3]
  - 4. A missing input produces no fabricated decision or zero (reviewer-verified against the diff) [R4]
depends_on: ["T0-LATER-REGISTER"]
budget: 85
forbid:
  - Paid experiments or new model measurements
  - Publishing raw local records or credentials
non_goals:
  - Changing the product rule under observation
tdd: false
---

# T0-LATER-TREE

## Deliverable
Record the evidence for TREE against its original cohort.

Refs #1680. Priority P0. Limit 85 added plus deleted lines outside this card, including tests and docs.
Use specs/tasks/T0-TYPECHECK-TREE.md lines 79 and 103. Do not use the live list length or count reruns twice. Source plans/lesson-classes.md#L75-L80. Use existing records only. Include anonymised membership, exclusions and the evidence reference for each count.

## Acceptance
Run the DoD above on the candidate. Expect exit 0. Record missing evidence as unknown.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1714.

- Decided for the run: the sources are the goal, run and journal records of this PC, the cards, the pull requests and the plans. The pull request holds counts and anonymous ids only.
- A result that recommends to turn a rule off goes to the owner. The card changes no rule.
