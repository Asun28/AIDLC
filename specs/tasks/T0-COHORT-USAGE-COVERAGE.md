---
id: T0-COHORT-USAGE-COVERAGE
title: "`summary_cohort_guards` counts the cohort's cards with a usage row and those with a priced usage row, so cohort cards without usage stay visible (issue 1138)"
status: merged
branch: T0-COHORT-USAGE-COVERAGE
worktree: D:\wt\AIDLC\T0-COHORT-USAGE-COVERAGE
allow_paths:
  - bench/outcome/views/50-cohort.sql
  - bench/outcome/README.md
  - tests/surface/outcome-cohort.test.ts
  - changelog.d/T0-COHORT-USAGE-COVERAGE.md
  - specs/tasks/T0-COHORT-USAGE-COVERAGE.md
dod_command: npm run typecheck && node --test tests/surface/outcome-cohort.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `summary_cohort_guards` shall return the column `cards_with_usage` directly after `cards`. Its value is the number of distinct cohort card ids with at least one `usage` row that `same_as_codex` does not leave out, counted per card before card families collapse, and 0 for a cohort with no such row.
  - R2. `summary_cohort_guards` shall return the column `cards_with_priced_usage` directly after `cards_with_usage`. Its value is the number of the cards of R1 with at least one such row whose `costUsd` is not null, a cost of 0 included, and 0 for a cohort with no such row.
  - R3. `summary_cohort_guards` shall keep every other column, its value and the row order as on main.
  - R4. The Cohort view section of `bench/outcome/README.md` shall state (a) the two columns of R1 and R2; (b) that `cards - cards_with_usage` gives the cards with no usage row and `cards_with_usage - cards_with_priced_usage` the cards with only unpriced rows; (c) that a cohort selects goals by `createdAt` and takes the usage rows of its cards by `cardId`; (d) that a priced row does not show that a card's usage is complete; (e) that rows with no card stay unallocated; and (f) that the frozen `current` row of `docs/reliability/rule-retirement.md` stays as recorded.
  - R5. `changelog.d/T0-COHORT-USAGE-COVERAGE.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/outcome-cohort.test.ts`, new test `T0-COHORT-USAGE-COVERAGE acceptance 1`, over the existing `guards` fixture, skipped without a DuckDB binary as the other view tests are. The columns `(cohort, cards, cards_with_usage, cards_with_priced_usage)` are `before 7 1 1`, `during 5 4 3` and `empty 0 0 0`. The fixture holds each case of R1 and R2. T1-FIRST has one row at $0 (`before`). T1-NEW has four rows, one of them a `same_as_codex` log. T1-UNP has only an unpriced row. T1-OLD is in the family of T1-NEW. T1-OUT has usage and no run in a cohort. RED on 0b76e9d3, exit 1: deepStrictEqual gets `cards_with_usage: undefined` and `cards_with_priced_usage: undefined` where `before` expects 1 and 1. [R1] [R2] [dod arm 2]
  - 2. The existing tests of the file pass unchanged, among them T1-AMBITION-LIVE-MEASURES acceptance 1 to 4 (goals, cards, review share, cost, superseded spend, unpriced rows, families, p50, p90, budget) and 6. No existing line of the test file changes. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R3] [dod arm 2]
  - 3. The attempt evidence holds the TAP of the DoD run with DuckDB present, the test of item 1 run and `skipped 0`. It also holds one run of every `tests/surface/outcome-*.test.ts` file with DuckDB present, `fail 0` and `skipped 0`. [R1] [R2] [R3]
  - 4. Mutant sweep in the attempt evidence. Each mutant runs alone, and item 1 fails. M1 counts rows in place of distinct cards. M2 drops the `costUsd` filter of the priced count. M3 counts a card as priced only when `costUsd > 0`. M4 reads the two columns from the family counts of the `cost` CTE. M5 drops the `coalesce` to 0, so `empty` gives null. Reviewer row: dropping `NOT u.same_as_codex` from the new count changes no result. A `same_as_codex` row always has a Codex row of the same card (bench/outcome/views/20-cost.sql:10), and a `review-log` row has no `costUsd`. The filter stays because the issue asks for the rule of the cost aggregation. [R1] [R2]
  - 5. Reviewer-verified against the diff: the README makes statements (a) to (f) of R4, and the fragment states the deliverable in one line. `tests/surface/changelog-fragments.test.ts` passes. [R4] [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 23
tdd: true
diagnosis:
  root_cause: "`summary_cohort_guards` (bench/outcome/views/50-cohort.sql:18-39) joins `usage` to `cohort_cards` only inside the `family` CTE (:25-29) and reports families and unpriced rows (:30). A cohort card with no usage row adds no family and no row, so no cost column shows it. In the fixture (tests/surface/outcome-cohort.test.ts:25-31), `before` has 7 cards and one usage row at $0. The view gives cost_usd 0, unpriced_requests 0 and families 1, and six cards without usage are not visible."
  same_class: "`summary_cost_per_card` (bench/outcome/views/20-cost.sql:41) and `summary_superseded_spend` (:28) count over usage rows and have no card population to compare against. The cohort view is the only one with such a population (`cards`, 50-cohort.sql:33). `families` (:30) collapses successors, so it cannot give a card count. Issue 1131 covers goal records that cannot be read; this card covers valid goal and card records."
sweep: "Base: origin/main 2e71186d. The prototype ran on 0b76e9d3, and the commits between change no path of this card. Lines read with `git grep -n` on the base. Readers of `summary_cohort_guards`: run.ts prints it with `--cohort` and writes it with `--summary`. tests/surface/outcome-cohort.test.ts selects its columns by name. docs/reliability/rule-retirement.md:81 holds a frozen row that predates the new columns. Prototype: the DoD passed, exit 0 (check:tree 470 of 470, card tests 22 of 22, skipped 0), every tests/surface/outcome-*.test.ts passed 150 of 150 with skipped 0, and M1 to M5 each failed item 1. `aidlc cards impact` lists no test file for these paths, since the tests read the views by a joined path, and lists only T0-USAGE-MODEL-STAGE (issue 1137), drafted with this card: it also changes bench/outcome/README.md (the Cost views section) and depends on this card. The open cards T0-EVAL-PARTIAL-TRIAL, T0-EVAL-SUITE-QUOTA, T0-ORCH-BRIEF, T0-ARC-REPAIR-CARDS, T0-CI-RERUN-ATTEMPT, T0-HEALTH-SAMPLE-WINDOW, T0-RELEASE-TERMINAL-REPLAY, T0-SHIP-MERGE-QUEUE and T0-INIT-CI-DEPENDENCY hold no path of this card. A card for issue 1131 may later change run.ts or this view."
forbid:
  - network
  - credentials
  - "a change under src/"
  - "a change to an existing line of a test file"
  - "a change to bench/outcome/summary.json or to a file under docs/reliability/"
non_goals:
  - "goal records that cannot be read: issue 1131"
  - "the existing columns: family counts, cost, superseded spend, unpriced rows, p50, p90 and budget keep their values (R3)"
  - "a share column or an allocation of unattributed usage to a cohort: the view gives counts, and the README says how to derive the gap"
  - "the frozen `current` row of docs/reliability/rule-retirement.md:81 and bench/outcome/summary.json: neither is regenerated"
hygiene: "Issue 1138, fix cap 65 changed lines (SQL 12, tests 30, docs and changelog 23). Design choices taken from the issue: the two column names, distinct cards before families collapse, and `same_as_codex` left out. Choice made here: the two columns sit directly after `cards`; the issue names the triple `(cards, cards_with_usage, cards_with_priced_usage)` and no position. Prototype on 0b76e9d3: 18 changed lines outside the card file (50-cohort.sql 7, outcome-cohort.test.ts 7, README 3, fragment 1). Budget 23 is 125% of 18, rounded up. RED, Windows, Node 22.23.1, DuckDB 1.5.6: `node --test --test-name-pattern T0-COHORT-USAGE-COVERAGE tests/surface/outcome-cohort.test.ts` exits 1, tests 1, fail 1, skipped 0; deepStrictEqual gets `cards_with_usage: undefined` where 1 is expected. The DoD needs DuckDB (`DUCKDB_BIN`, else `duckdb` on PATH); without it the view tests skip and the DoD passes without them. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test that `cards impact` lists). Older: T0-OUTCOME-VIEW-LIST (run every outcome-*.test.ts with DuckDB, skipped 0: item 3); T1-OUTCOME-ESCAPED (each guard its own failing test: item 4); T1-OUTCOME-SUMMARY (a guard with no test is a reviewer row: item 4)."
doc_sync: "bench/outcome/README.md, Cohort view section, is in this card's diff (R4). changelog.d/T0-COHORT-USAGE-COVERAGE.md. No file under docs/ lists the columns of the view: docs/reliability/rule-retirement.md:81 is a frozen reading and stays."
---

# T0-COHORT-USAGE-COVERAGE

Issue: 1138

## Deliverable
`summary_cohort_guards` adds `cards_with_usage` and `cards_with_priced_usage` after `cards`. A cohort's cards with no usage row, or with only unpriced rows, become visible next to its cost.

## Context
The experiment rule of docs/reliability/rule-retirement.md, part (c) and (e), reports a missing record as unknown and says unknown usage is not zero cost. The cohort view reports cost per family and unpriced rows only. In the test fixture, `before` holds 7 cards, and only one of them has usage, priced at $0. The view gives $0 with 0 unpriced rows, and nothing shows the six cards without usage. The fix counts distinct cohort cards with a surviving usage row, then those with a priced row, before successor families collapse. The README says how to read the gap from the three counts.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-cohort.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes with DuckDB present; on 0b76e9d3 it fails as stated. Item 2 holds every existing test of the DoD files.
