---
id: T0-R3-UPGRADE-INPUTS
title: Hold saved formal comparisons with worse medians or inputs that do not match (issue 1661, second part)
status: merged
branch: T0-R3-UPGRADE-INPUTS
worktree: D:\wt\AIDLC\T0-R3-UPGRADE-INPUTS
allow_paths:
  - bench/reviewer-check.ts
  - tests/surface/review-bench.test.ts
  - evals/review/README.md
  - changelog.d/T0-R3-UPGRADE-INPUTS.md
  - specs/tasks/T0-R3-UPGRADE-INPUTS.md
dod_command: npm run typecheck && node --test tests/core/trial-compare.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-export.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Null metrics, non-formal stages, unconfirmed cases, nonempty leftCheckouts or different rules or policy hashes shall cause hold.
  - R2. Unless both checkouts are clean at the same known commit and inputs.cases covers every scored ID exactly once with matching lower-case 64-digit SHA-256 hex values and no extras, the check shall hold.
  - R3. Lower median recall or higher median false-block rate shall cause hold with all applicable causes listed.
  - R4. If a file is not valid UTF-8, then the command shall exit 1 and name the file on stderr.
  - R5. `evals/review/README.md` shall name as remaining manual checks only those that the command does not do, and shall keep the invocation, the exit meanings and the ban on promotion from a comparison alone.
  - R6. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. tests/surface/review-bench.test.ts :: `recall wins but separate and touching false-block ranges both hold` also expects the cause of the higher median false-block rate [R3] [dod arm 2]
  - 2. tests/surface/review-bench.test.ts :: `offsetting swaps, incomplete trials and a worse verdict hold` has a row for a lower median recall and one for a higher median false-block rate, each with no ID worse [R3] [dod arm 2]
  - 3. tests/surface/review-bench.test.ts :: `missing rates and mismatched inputs hold` [R1] [R2] [dod arm 2]
  - 4. tests/surface/review-bench.test.ts :: `reordered and improved pairs reach inspect, invalid files fail` has a file that is not valid UTF-8, and equal medians that differ by float rounding reach inspect [R3] [R4] [dod arm 2]
  - 5. Reviewer-verified against the diff, the statements in the README and in `CASES_README`, a one-line fragment, unchanged compare assertions and no removed row of T0-R3-UPGRADE-CHECK. [R5] [R6]
  - 6. Typecheck including check:tree passes. [R1] [dod arm 1]
depends_on: [T0-R3-UPGRADE-CHECK]
budget: 95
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

# T0-R3-UPGRADE-INPUTS

## Deliverable

`node bench/reviewer-check.ts before.json after.json` of T0-R3-UPGRADE-CHECK also holds when a median is worse, when a metric is missing or when the two reports do not come from comparable runs. Use synthetic fixtures. A report without `inputs` is accepted by the shared comparison and must hold here.

## Decisions

- Decision D31 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z, splits this card from T0-R3-UPGRADE-CHECK. R1, R2 and R3 are the rest of R3, R4 and R6 of issue 1661. The card starts no comparison and no model call, and it approves no upgrade.
- Two identical reports reach inspect. Cases that the run skipped as unconfirmed are not scored and cause no hold. A known commit has 40 lower-case hex digits. Medians closer than 1e-9 are equal.
- PR text: `Closes #1661`.
