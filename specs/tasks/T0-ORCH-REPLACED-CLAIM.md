---
id: T0-ORCH-REPLACED-CLAIM
title: "Count a card that was claimed again as one lane (issue 1790)"
status: merged
branch: T0-ORCH-REPLACED-CLAIM
worktree: D:\wt\AIDLC\T0-ORCH-REPLACED-CLAIM
allow_paths:
  - src/core/orch.ts
  - tests/core/orch-groups.test.ts
  - changelog.d/T0-ORCH-REPLACED-CLAIM.md
  - specs/tasks/T0-ORCH-REPLACED-CLAIM.md
dod_command: npm run typecheck && node --test tests/core/orch.test.ts tests/core/orch-groups.test.ts tests/core/orch-select.test.ts tests/core/glob-prefix-overlap.test.ts tests/surface/orch-cli.test.ts tests/infra/orch-ledger-life.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `liveClaims` shall leave out a claim with a bound member when a later claim of the ledger, with or without an end, names each of its running members.
  - R2. `liveClaims` shall keep a claim with a running member that no later claim names, and shall treat a claim with no bound member as on main.
  - R3. With the claims of R1 and R2, `selectOrch` shall give the running lanes of rows P1 to P7 of the table.
acceptance:
  - 1. tests/core/orch-groups.test.ts :: T0-ORCH-REPLACED-CLAIM rows P1 to P7, with the live claims and the running lanes of each row [R1] [R2] [R3] [dod arm 2]
  - 2. tests/core/orch-groups.test.ts :: rows C1 to C6 pass with no line changed [R2] [dod arm 2]
  - 3. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 4. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff - the fragment states the change in one line. [R1] [dod arm 2]
depends_on: []
budget: 40
tdd: true
diagnosis:
  root_cause: "`liveClaims` in src/core/orch.ts reads each claim alone. A claim whose goal ended has no end mark, so it is live again when that goal is admitted again, beside the newer claim of the same card."
  same_class: "The commands `bind`, `release` and `agree` already act on the latest claim alone (`latestClaim` in src/state/orch-ledger.ts)."
forbid:
  - a change of the ledger record or of a stored claim
non_goals:
  - The prompt and the metrics of `aidlc orch agree`, which are T0-ORCH-AGREE-OWN-GOAL.
  - A command that ends an earlier claim.
---

# T0-ORCH-REPLACED-CLAIM

## Deliverable
A continued card takes one lane in `aidlc orch`. Today it takes two when its item was claimed again while its goal was stopped, so one free lane is missing. `aidlc orch release` refuses the earlier claim, so no release corrects the count.

## Rows
A and B are cards. Each claim is listed in ledger order.

| Row | Claims | Open goals | Live | Running |
|---|---|---|---|---|
| P1 | A on g-1 | g-1 | the claim | 1 |
| P2 | A on g-1; A on g-1 | g-1 | the second | 1 |
| P3 | A on g-1; A not bound | g-1 | the second | 2 |
| P4 | A on g-1; A with an end | g-1 | none | 1 |
| P5 | A on g-1, which has no record; A with an end | none | none | 0 |
| P6 | A on g-1 and B on g-2; A on g-1 | g-1, g-2 | both | 2 |
| P7 | A on g-1 and B on g-2; A on g-1 | g-1 | the second | 1 |

In P3 the goal and the new claim count apart until `bind`, as on main. In P4 the open goal is the lane.

## Decisions
Decision D20 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Issue 1790.

- The guide needs no line. docs/OPERATIONS.md says that a bound claim ends when every bound goal is terminal, and that the commands act on the latest claim. The change makes the count agree with that text.
- RED: row P2 fails on main with two live claims.
- A tried draft has 23 added and 4 removed lines, and the orch tests pass with it: `_local/orch-2027-01-01/cards-D20/draft-T0-ORCH-REPLACED-CLAIM.patch`. Nobody reviewed it.
