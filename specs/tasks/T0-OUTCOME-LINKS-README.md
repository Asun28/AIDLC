---
id: T0-OUTCOME-LINKS-README
title: "The outcome README describes the view outcome_links and gives a command that prints it"
status: merged
branch: T0-OUTCOME-LINKS-README
worktree: D:\wt\AIDLC\T0-OUTCOME-LINKS-README
allow_paths:
  - bench/outcome/README.md
  - tests/surface/outcome-github.test.ts
  - changelog.d/T0-OUTCOME-LINKS-README.md
  - specs/tasks/T0-OUTCOME-LINKS-README.md
dod_command: npm run typecheck && node --test tests/surface/outcome-github.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The section of `bench/outcome/README.md` on `views/30-github.sql` shall have an entry for the view `outcome_links` that says what one row is, what each of its eight columns holds and what each of its five `ambiguity` values means.
  - R2. The entry shall give one DuckDB command that, run in the `--out` directory of a run without `--no-github`, prints the rows of `outcome_links` as JSON.
  - R3. The entry shall say that a link is no defect and no review verdict, and that `unmatched` can also mean a pull request that could not be read.
acceptance:
  - 1. tests/surface/outcome-github.test.ts :: T0-OUTCOME-LINKS-README acceptance 1 - the entry names the eight columns and each `ambiguity` value that the SQL file can give [R1] [dod arm 2]
  - 2. tests/surface/outcome-github.test.ts :: T0-OUTCOME-LINKS-README acceptance 2 - the command, read from the README and run over the tables of a fixture, prints the same rows as the view and exactly the eight columns; it is skipped without a DuckDB binary, as the other view tests are [R2] [dod arm 2]
  - 3. Reviewer-verified against the diff and the comment of the view in `views/30-github.sql`: each statement of the entry is true. [R1] [R3]
  - 4. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the fragment states the deliverable in one line. [R1] [dod arm 2]
depends_on: [T0-ESCAPE-PAIRS]
budget: 60
tdd: true
forbid:
  - a change under bench/outcome other than the README
  - network access
non_goals:
  - "`run.ts` still prints only the views whose name starts with `summary_`."
  - The helper views that no entry names, such as `cohort_goals` and `goal_card_sums`, stay without one.
  - No text of a card or of a commit is exported, and no committed result file is made again.
---

# T0-OUTCOME-LINKS-README

## Deliverable
A reader of `bench/outcome/README.md` can find the view `outcome_links`, understand a row and print the rows. The view came with T0-ESCAPE-PAIRS (PR 1770) for triage by hand. On main 895649c6 the README does not name it, and `run.ts` does not print it, so only the SQL file shows that it exists.

Terms: a source is a diagnosis card or a revert commit. A target is a merged pull request that the source names and that merged before it. The `--out` directory is where `run.ts` writes its tables.

## Decisions
Decision D12 of 2027-01-01, under the owner's delegation of 2027-01-01T01:33Z. The gap was found in the run of T0-ESCAPE-PAIRS and has no issue.

- The README gives a command, and `run.ts` gets no new flag. The DuckDB CLI reads the two SQL files with `.read`, as tried with v1.5.6, the version that CI installs.
- The command names the checkout as `<checkout>`, because it runs in the `--out` directory. The test puts the path of its own checkout there.
- The test takes the `ambiguity` values from the SQL file, so a new value without a description fails. It compares names and rows, not sentences.
- The tests stand in `outcome-github.test.ts`, which already has the fixture of this view.
