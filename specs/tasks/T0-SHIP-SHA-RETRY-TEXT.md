---
id: T0-SHIP-SHA-RETRY-TEXT
title: "The texts on `candidateSha` say when the runner allows one more ship (issue 1767)"
status: merged
branch: T0-SHIP-SHA-RETRY-TEXT
worktree: D:\wt\AIDLC\T0-SHIP-SHA-RETRY-TEXT
allow_paths:
  - src/delivery/ship.ts
  - docs/ARCHITECTURE.md
  - specs/tasks/T0-SHIP-SHA-RETRY-TEXT.md
sweep: "`one more ship` is in two places on a9d7ecd8: the comment on `candidateSha` in src/delivery/ship.ts L71 and the GitHubShipPath entry of docs/ARCHITECTURE.md L242."
dod_command: npm run typecheck && node --test tests/infra/ship.test.ts tests/infra/pr-summary.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Both texts shall say that the runner allows one more ship only when its review decision is `retry-review`, and stops with reason `review` on every other decision.
  - R2. Both texts shall name the case of an optional verdict - a pass that matches the requested SHA but not HEAD can stop at once while the retry is unused.
acceptance:
  - 1. Reviewer-verified against the diff and the `review-no-verdict` case of `src/loop/card-ship-result.ts` - both texts are true and say the same. [R1] [R2]
  - 2. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 3. The ship tests pass with no line changed. [R1] [dod arm 2]
depends_on: [T0-SHIP-REQUEST-SHA]
budget: 20
tdd: false
forbid:
  - a change of code
non_goals:
  - The behaviour of the retry.
---

# T0-SHIP-SHA-RETRY-TEXT

## Deliverable
A reader of the comment or of the guide knows when a refused SHA gets a second ship. Today both say "while the retry is unused", and the runner also looks at its review decision.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Text only, so there is no changelog fragment. PR text: `Closes #1767`.
