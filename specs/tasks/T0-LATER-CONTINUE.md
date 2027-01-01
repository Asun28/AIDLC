---
id: T0-LATER-CONTINUE
title: "Record the evidence for CONTINUE against its original cohort"
status: merged
branch: T0-LATER-CONTINUE
worktree: D:\wt\AIDLC\T0-LATER-CONTINUE
allow_paths:
  - docs/reliability/later-continue.md
  - specs/tasks/T0-LATER-CONTINUE.md
dod_command: npm run typecheck && node --test tests/surface/prose.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The record shall select the first 30 distinct runs with a review or ci stop after PR 412 ordered by first eligible stop even if later lifted.
  - R2. The record shall report continued runs, distinct replaced cards, amended runs, their denominators and overlaps beside 93/324 without a new pass mark.
  - R3. If evidence is incomplete the report shall name missing inputs and bound the result or leave it open without changing the register.
acceptance:
  - 1. Check journal order and deduplication across repeated stops, excluding quota and other stops (reviewer-verified against the diff) [R1]
  - 2. Match continuation and amendment acts with registry links and distinguish unavailable totals from zero (reviewer-verified against the diff) [R2]
  - 3. A missing input produces no fabricated decision or zero (reviewer-verified against the diff) [R3]
depends_on: ["T0-LATER-REGISTER"]
budget: 85
forbid:
  - Paid experiments or new model measurements
  - Publishing raw local records or credentials
non_goals:
  - Changing the product rule under observation
tdd: false
---

# T0-LATER-CONTINUE

## Deliverable
Record the evidence for CONTINUE against its original cohort.

Refs #1680. Priority P1. Limit 85 added plus deleted lines outside this card, including tests and docs.
Use plans/card-continuation.md lines 187–193. Current stop snapshots alone are insufficient. Source plans/card-continuation.md#L187-L193. Use existing records only. Include anonymised membership, exclusions and the evidence reference for each count.

## Acceptance
Run the DoD above on the candidate. Expect exit 0. Record missing evidence as unknown.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1712.

- Decided for the run: the sources are the goal, run and journal records of this PC, the cards, the pull requests and the plans. The pull request holds counts and anonymous ids only.
- A result that recommends to turn a rule off goes to the owner. The card changes no rule.
