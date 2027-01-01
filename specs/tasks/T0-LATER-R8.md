---
id: T0-LATER-R8
title: "Record the evidence for R8 against its original cohort"
status: merged
branch: T0-LATER-R8
worktree: D:\wt\AIDLC\T0-LATER-R8
allow_paths:
  - docs/reliability/later-r8.md
  - specs/tasks/T0-LATER-R8.md
dod_command: npm run typecheck && node --test tests/surface/prose.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. After PR 260 the record shall identify the next 15 R8 cards by first numbered formal decision, including stopped cards, and enumerate runs separately.
  - R2. The record shall reconcile substantive decisions and numbered blocks with the 267 and 10 counts over 110 runs before comparing like records.
  - R3. For D decisions and L distinct runs blocked at decision four or later among N runs the record shall recommend retention only if 110D < 267N and 110L < 10N.
  - R4. If evidence is incomplete the report shall name missing inputs and bound the result or leave it open without changing the register.
acceptance:
  - 1. Check first decision IDs and ordering, no merge filter, and distinct goal and card keys (reviewer-verified against the diff) [R1]
  - 2. Show pass at one separately against 48/110 and flag any unreconciled counter or window (reviewer-verified against the diff) [R2]
  - 3. At N=15, 36 and 1 qualify, 37 and 1 or 36 and 2 do not (reviewer-verified against the diff) [R3]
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

# T0-LATER-R8

## Deliverable
Record the evidence for R8 against its original cohort.

Refs #1680. Priority P0. Limit 85 added plus deleted lines outside this card, including tests and docs.
See specs/review-convergence.md lines 40–48 and src/review/stats.ts. Exclude synthetic rulings and non-decisions. If multiple runs change membership, report both interpretations before deciding. Source plans/review-convergence.md#L47. Use existing records only. Include anonymised membership, exclusions and the evidence reference for each count.

## Acceptance
Run the DoD above on the candidate. Expect exit 0. Record missing evidence as unknown.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1708.

- Decided for the run: the sources are the goal, run and journal records of this PC, the cards, the pull requests and the plans. The pull request holds counts and anonymous ids only.
- A result that recommends to turn a rule off goes to the owner. The card changes no rule.
