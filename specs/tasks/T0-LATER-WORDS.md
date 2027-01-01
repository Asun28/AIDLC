---
id: T0-LATER-WORDS
title: "Correct one sentence each in two later-check records (issues 1787 and 1789)"
status: merged
branch: T0-LATER-WORDS
worktree: D:\wt\AIDLC\T0-LATER-WORDS
allow_paths:
  - docs/reliability/later-r8.md
  - docs/reliability/later-continue.md
  - specs/tasks/T0-LATER-WORDS.md
dod_command: npm run typecheck && node --test tests/surface/prose.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Section 5 of `docs/reliability/later-r8.md` shall say that the 16 baseline runs are those whose first pass came at decision 3.
  - R2. Section 2 of `docs/reliability/later-continue.md` shall give different populations, and not different units, as the reason why the two shares are not compared.
acceptance:
  - 1. Reviewer-verified against the diff - the sentence reads "The baseline had 16 runs whose first pass came at decision 3: 7 got a second pass and 3 of those blocked late." [R1]
  - 2. Reviewer-verified against the diff - the sentence reads "The two shares cover different populations, so this record does not compare them." [R2]
  - 3. Reviewer-verified against the diff - no number and no other sentence of the two records changes. [R1] [R2]
  - 4. Typecheck and tree checks pass. [R1] [dod arm 1]
depends_on: ["T0-LATER-R8", "T0-LATER-CONTINUE"]
budget: 10
tdd: false
non_goals:
  - A new count, a result or a recommendation.
---

# T0-LATER-WORDS

## Deliverable
Two sentences that the formal reviews of T0-LATER-R8 and T0-LATER-CONTINUE named as unclear say what the records show.

## Decisions
Decision D24 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z.

- Checked for R1 on the run records of this PC: 110 baseline runs, 16 with the first pass at decision 3, 7 of these with a second pass, 3 of those with a block at decision 4 or later.
- Checked for R2: both denominators count distinct cards. The baseline view has one row per card with a run, and the cohort has 30 runs of 30 cards. The baseline holds every such card, the cohort only stopped runs.
- PR text: `Closes #1787` and `Closes #1789`.
