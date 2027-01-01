---
id: T0-R3-UPGRADE-CHECK
title: Flag new misses and false blocks in saved formal comparisons before an R3 upgrade (issue 1649)
status: todo
branch: T0-R3-UPGRADE-CHECK
worktree: D:\wt\AIDLC\T0-R3-UPGRADE-CHECK
allow_paths:
  - bench/reviewer-check.ts
  - tests/surface/review-bench.test.ts
  - evals/review/README.md
  - changelog.d/T0-R3-UPGRADE-CHECK.md
  - specs/tasks/T0-R3-UPGRADE-CHECK.md
dod_command: npm run typecheck && node --test tests/core/trial-compare.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-export.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Given two saved formal bench reports, the offline check shall call compareBenchReports and retain its verdict and reason without parsing the reason.
  - R2. For accepted reports, stdout JSON shall include verdict, reason, screen, causes, report SHA-256s, summaries and separate sorted ID lists for increased misses and false blocks.
  - R3. Worse, inconclusive, null metrics, unequal trial counts, non-formal stages, unconfirmed cases, nonempty leftCheckouts or different rules or policy hashes shall cause hold.
  - R4. Unless both checkouts are clean at the same known commit and inputs.cases covers every scored ID exactly once with matching lower-case 64-digit SHA-256 hex values and no extras, the check shall hold.
  - R5. Any increased miss or false-block count per ID across all trials shall cause hold regardless of other gains.
  - R6. Lower median recall or higher median false-block rate shall cause hold with all applicable causes listed.
  - R7. The command shall exit 1 with stderr diagnostics for wrong arity, unreadable files or rejected reports, 2 for hold and 0 otherwise (inspect).
  - R8. `evals/review/README.md` shall state (a) the invocation, (b) all exit meanings, (c) the remaining manual checks and (d) the ban on promotion from a comparison alone.
  - R9. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. tests/surface/review-bench.test.ts :: `recall wins but separate and touching false-block ranges both hold` [R1] [R2] [R5] [R6] [dod arm 2]
  - 2. tests/surface/review-bench.test.ts :: `offsetting swaps and lower median recall hold` [R2] [R5] [R6] [dod arm 2]
  - 3. tests/surface/review-bench.test.ts :: `missing rates, incomplete trials and mismatched inputs hold` [R3] [R4] [dod arm 2]
  - 4. tests/surface/review-bench.test.ts :: `reordered and improved pairs reach inspect, invalid files fail` [R1] [R2] [R7] [dod arm 2]
  - 5. Reviewer-verified against the diff, all four statements in the README and in `CASES_README`, a one-line fragment and unchanged compare assertions. [R8] [R9]
  - 6. Typecheck including check:tree passes. [R1] [dod arm 1]
depends_on: [T0-R3-REVIEWER-RECORD]
budget: 120
tdd: true
forbid:
  - network
  - credentials
  - paid model calls
  - changes to the existing CLI, shared comparison or production review
non_goals:
  - Automatic approval or report edits
  - Prompt, command, effort, routing, severity, cost and label checks remain manual
  - Concurrent input replacement
---

# T0-R3-UPGRADE-CHECK

## Deliverable

`node bench/reviewer-check.ts before.json after.json` screens immutable reports from `aidlc review bench run --stage formal --trials 3 --json`. Use synthetic fixtures. Raise recall from 70% to 75% and false blocks from [0,1,2] to [2,4,5] per ten clean cases. Expect better and hold.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. The card starts no comparison and no model call, and it approves no upgrade.

- Decision D20 of 2027-01-01 moves the text of R8 from docs/OPERATIONS.md to evals/review/README.md, which already describes the cases, the trials and `aidlc review bench compare`. The reviewer bench stays outside the loop (docs/OPERATIONS.md, Reviewer bench), so no rule asks for the guide. Each sentence of the guide stays true. This card can then run beside the cards that change the guide.
- The order of issue 1661 stays: T0-R3-REVIEWER-RECORD merges first.
- PR text: `Closes #1661`.
