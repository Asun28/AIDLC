---
id: T0-GH-WAIT-CLOCK
title: "Compute the first safe UTC retry instant (#1690)"
status: merged
branch: T0-GH-WAIT-CLOCK
worktree: D:\wt\AIDLC\T0-GH-WAIT-CLOCK
allow_paths:
  - src/core/limit-reset.ts
  - tests/core/github-wait.test.ts
  - tests/surface/export-importers.test.ts
  - changelog.d/T0-GH-WAIT-CLOCK.md
  - specs/tasks/T0-GH-WAIT-CLOCK.md
dod_command: npm run typecheck && node --test tests/core/github-wait.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN an eligible limit arrives, take the latest applicable Retry-After and reset, also respecting reset minus server Date. Use a 60 second exponential fallback for missing timing and a floor on repeats, then add one second. Limit to three retries.
  - R2. Ignore reset with positive remaining on secondary. Never shorten a valid delay to meet the deadline or extend admission.
acceptance:
  - 1. tests/core/github-wait.test.ts :: Use a fixed clock. Reset 1798543472 at 11:16:32Z on 2026-12-29 gives 11:24:33Z. Cover skew, both hints, bad, stale, zero and huge values, 61/121/241 seconds and exhaustion. [R1] [dod arm 2]
  - 2. tests/core/github-wait.test.ts :: A secondary response with positive remaining ignores the ordinary reset. Both valid lower bounds must be honoured. A deadline before until does not move either timestamp. [R2] [dod arm 2]
  - 3. Clean typecheck and one card-specific changelog fragment. [R1] [R2] [dod arm 1] [dod arm 2]
depends_on: [T0-GH-ACCOUNT-LIMIT]
budget: 120
tdd: true
sweep: "The eight-minute observation gives no exact reset time. A fixed delay can retry early or late."
forbid: ["Paid calls", "Live writes in tests", "Weaker existing assertions", "Exceeding 120 changed lines"]
non_goals: ["Reviving past terminal stops", "Extending the card deadline"]
diagnosis:
  root_cause: "The eight-minute observation gives no exact reset time. A fixed delay can retry early or late."
doc_sync: "No operations text change in this slice and changelog.d/T0-GH-WAIT-CLOCK.md"
---

# T0-GH-WAIT-CLOCK

## Deliverable

Compute the first safe UTC retry instant. Related to #1690.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1694.

- The function stands in src/core/limit-reset.ts, which already holds the delay to a reset time. A new file would need docs/ARCHITECTURE.md.
- `export-importers.test.ts` gets one row in `TEST_ONLY` for the function, because no code calls it yet. The card that calls it removes the row.
