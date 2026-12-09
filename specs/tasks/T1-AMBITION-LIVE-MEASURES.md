---
id: T1-AMBITION-LIVE-MEASURES
title: "node bench/outcome/run.ts --cohort gives summary_cohort_guards, the four guard measures for each named cohort of goals by creation time"
status: merged
branch: T1-AMBITION-LIVE-MEASURES
worktree: D:\wt\AIDLC\T1-AMBITION-LIVE-MEASURES
plan_ref: plans/ambition-step.md#keep-rule
allow_paths:
  - bench/outcome/run.ts
  - bench/outcome/views/50-cohort.sql
  - bench/outcome/README.md
  - tests/surface/outcome-cohort.test.ts
  - specs/tasks/T1-AMBITION-LIVE-MEASURES.md
dod_command: npm run typecheck && node --test tests/surface/outcome-cohort.test.ts tests/surface/outcome-summary.test.ts tests/surface/outcome-first-decision.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `node bench/outcome/run.ts` shall accept `--cohort <name>=<from>..<until>` any number of times, where `<name>` matches `^[a-z][a-z0-9-]*$` and `<from>` and `<until>` are values that `IsoTimestamp` accepts.
  - R2. IF a `--cohort` value has another form, repeats a name, has `<from>` not earlier than `<until>`, or comes with `--no-usage`, THEN the run shall exit 1 with a message that names the value, before anything is written.
  - R3. WHEN one or more `--cohort` is given, the run shall write `cohorts.jsonl` (`name`, `from`, `until`) and `goals.jsonl` (`goalId`, `createdAt`, `size`), one row per file under `<state>/goals` that parses under `Goal`, and shall run `views/50-cohort.sql`.
  - R4. WHEN no `--cohort` is given, the run shall write neither table, shall not run `views/50-cohort.sql`, and shall print the output of main.
  - R5. `summary_cohort_guards` shall give one row per cohort, in name order, over the goals with `from <= createdAt < until` and the cards that have a run of one of those goals.
  - R6. The row shall hold `decided_cards` and `first_decision_pass_share`, using only review entries of the cohort's goals. `decided_cards` counts distinct cards with at least one formal pass or block, including cards whose entries are all second-pass or base-sync entries. For each such card, order the formal pass or block entries that are neither second-pass nor base-sync by timestamp `requestedAt`, `decision` with absent values last, `goalId`, then `outcome`, as `summary_review_convergence` does. The card passes when the first remaining entry passes; no remaining entry counts as not passing. The share is null when `decided_cards` is zero.
  - R7. The row shall hold `cost_usd`, `superseded_cost_usd`, `superseded_share` and `unpriced_requests` over the usage rows of the cohort's cards, with the exclusions of `summary_superseded_spend`.
  - R8. The row shall hold `families`, `priced_families`, `family_p50_usd` and `family_p90_usd` as `summary_cost_per_card` defines them, over the usage rows of the cohort's cards.
  - R9. The row shall hold `budget_cards` and `median_budget`, the median `budget` of the cohort's cards that carry one.
  - R10. `bench/outcome/README.md` shall state (a) the flag and its refusals, (b) the two tables and their columns, (c) each column of the view, (d) that cost is attributed by card, so a card with runs in two cohorts counts its whole cost in both, (e) that `budget` is read from the card file when the measurement command runs; this is a read-time budget snapshot and does not reconstruct the budget at registration.
acceptance:
  - 1. New `tests/surface/outcome-cohort.test.ts`, skipped without a DuckDB binary as the other outcome view tests. Tables written by `writeTables` plus `goals.jsonl` and `cohorts.jsonl`, two cohorts `before` and `during` that meet at one time. A goal created at that time is in `during` only, and one created a millisecond earlier in `before` only; `goals` and `cards` count them. Fails on main, which has no view. [R5]
  - 2. Same file. `decided_cards` and `first_decision_pass_share`; a card whose first decision passes, one whose first decision blocks and later passes, one with a second-pass block before a pass, one with no decision, and one card with a blocking first decision in a `before` goal and a passing first decision in a `during` goal, which counts as a block in `before` and a pass in `during`. A card with only a second-pass pass and a card with only a base-sync pass each enter `decided_cards` and count as not passing. A card with no formal pass or block does not enter `decided_cards`. An empty denominator gives a null share. [R6]
  - 3. Same file. `cost_usd`, `superseded_cost_usd`, `superseded_share` and `unpriced_requests`; a card with `superseded_by`, a usage row without `costUsd`, a reviewer-log row that `same_as_codex` leaves out, and a cohort with no usage, where `superseded_share` is null. [R7]
  - 4. Same file. `families`, `priced_families`, `family_p50_usd` and `family_p90_usd`; a card and its successor form one family, and a family with unpriced rows only is not priced. `budget_cards` and `median_budget`; three budgets and one card without a budget. A cohort without a goal gives a row of zero counts and null shares. [R8] [R9]
  - 5. Same file, one test per row, through the run entry with a fixture state directory. Each exits 1 before a table is written and names the value; `--cohort a`, `--cohort a=2026-01-01T00:00:00Z`, `--cohort A=<from>..<until>`, equal `<from>` and `<until>`, `<from>` `2026-01-01`, one name twice, `--cohort` with `--no-usage`. [R1] [R2]
  - 6. Same file. A run with `--cohort` writes `cohorts.jsonl` and `goals.jsonl`, skips a goal file that is not JSON, and prints `summary_cohort_guards`. A run without it writes neither file and prints no such view; `tests/surface/outcome-summary.test.ts` passes unchanged. [R3] [R4] [dod arm 2]
  - 7. Reviewer-verified against the diff. `bench/outcome/README.md` states R10 (a) to (e). [R10]
depends_on: []
budget: 205
tdd: true
sweep: "Main c48dc4d7. `bench/outcome/run.ts` leaves out one view file per absent table set (`GITHUB_VIEWS`, `USAGE_VIEWS`, `HISTORY_VIEWS`, lines 19 to 26); the cohort view follows that pattern, so a run without `--cohort` keeps its tables, its `--summary` document and `bench/outcome/summary.json`. `bench/outcome/ingest.ts` and its `COLUMNS` do not change. `views/10-cards.sql:65` defines a decision; `views/20-cost.sql:28` and `:41` define superseded spend and the family cost. `.aidlc/goals/` holds one `<goal id>.json` per goal (592 on 2026-12-09). CI installs DuckDB for the outcome view tests (`tests/surface/ci-shard.test.ts:24`)."
forbid: [network, credentials]
non_goals:
  - "a comparison of two cohorts or a verdict on a guard; the read of the keep rule compares the rows by the margins of its record"
  - "the owner's measure of the keep rule; later asks are listed by readers, not by this view"
  - "cost attributed by goal; usage rows carry a card, and the README states the limit"
  - "a goal file that is not JSON or fails `Goal`; it is skipped, and the row count on stderr shows the goals read"
  - "the assessments in the journal; a reader of the keep rule reads `PLAN_INVOKED` and `CARDS_PROJECTED` directly"
  - "`bench/outcome/summary.json`; it stays the record of its run"
hygiene: "Input: the state directory that `aidlc` commands write, the card registry, and the session logs the usage tables read. Result: one view. Estimate. run.ts 28 lines, 50-cohort.sql 36, README 14, test 70; total 148. Budget 150. Lessons checked (docs/LESSONS.md, 2026-12-09); 2026-11-29 T1-ARMS-REPORT-2 asks that each published count name its unit, and R5 to R9 name it."
---

# T1-AMBITION-LIVE-MEASURES

## Deliverable
`node bench/outcome/run.ts --cohort <name>=<from>..<until>` prints `summary_cohort_guards`: for each named cohort of goals by creation time, the first R3 decision pass share, the superseded spend, the cost per card family and the median card budget, with their denominators.

## Context
Plan `plans/ambition-step.md`, section Keep rule. The owner's brief: "Guard measures, by the definitions of your reliability records: the first R3 decision pass share, superseded spend, the cost per card family and the median card budget are no worse than in the current cohort." The existing views give these measures over all records. The keep rule needs them for two cohorts of goals: the current cohort before activation and the experiment cohort. A goal is enrolled by its creation time, so a time window on goal creation selects exactly the enrolled goals.

Columns of `summary_cohort_guards`, in order: `cohort`, `from`, `until`, `goals`, `cards`, `decided_cards`, `first_decision_pass_share`, `cost_usd`, `superseded_cost_usd`, `superseded_share`, `unpriced_requests`, `families`, `priced_families`, `family_p50_usd`, `family_p90_usd`, `budget_cards`, `median_budget`.

`superseded_share` is `superseded_cost_usd / cost_usd`, null when `cost_usd` is zero or null. Times are compared as timestamps, not as text.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-cohort.test.ts tests/surface/outcome-summary.test.ts tests/surface/outcome-first-decision.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 6 pass where a DuckDB binary exists; the two existing files pass unchanged.

## PR summary
### What
`node bench/outcome/run.ts --cohort before=<from>..<until> --cohort during=<from>..<until>` prints one more view, `summary_cohort_guards`. Before, the run had no cohort flag; without the flag its output does not change.

### Why / Intent
The keep rule in `plans/ambition-step.md` compares four guard measures between two cohorts of goals. The existing views give these measures over all records only. Cost by goal was not taken, because usage rows carry a card and not a goal.

### How / Behaviour
`run.ts` checks each `--cohort` value before it reads or writes anything. It then writes `cohorts.jsonl` and `goals.jsonl` and runs `views/50-cohort.sql`. The view reuses the decision order of `summary_review_convergence` and the cost rules of `views/20-cost.sql`. Read `run.ts`, then the view, then the test.

### System impact
Dev-only measurement script. No loop code, hook or state write changes.
CLI/API/state compatibility: one new repeatable option, `--cohort`, which exits 1 on a bad value or with `--no-usage`. No stored record changes.
Performance and resource lifetime: with the flag, the run reads each file under `<state>/goals` once and writes two small files to `--out`. It starts the same one DuckDB process.
Concurrency and locking: Not applicable: the script takes no lock; two runs into one `--out` replace each other's files, as before.

### Security
Permissions and trust boundaries: the script reads the state directory and writes only under `--out`, as before.
Untrusted input: the name must match `^[a-z][a-z0-9-]*---
id: T1-AMBITION-LIVE-MEASURES
title: "node bench/outcome/run.ts --cohort gives summary_cohort_guards, the four guard measures for each named cohort of goals by creation time"
status: todo
branch: T1-AMBITION-LIVE-MEASURES
worktree: D:\wt\AIDLC\T1-AMBITION-LIVE-MEASURES
plan_ref: plans/ambition-step.md#keep-rule
allow_paths:
  - bench/outcome/run.ts
  - bench/outcome/views/50-cohort.sql
  - bench/outcome/README.md
  - tests/surface/outcome-cohort.test.ts
  - specs/tasks/T1-AMBITION-LIVE-MEASURES.md
dod_command: npm run typecheck && node --test tests/surface/outcome-cohort.test.ts tests/surface/outcome-summary.test.ts tests/surface/outcome-first-decision.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `node bench/outcome/run.ts` shall accept `--cohort <name>=<from>..<until>` any number of times, where `<name>` matches `^[a-z][a-z0-9-]*$` and `<from>` and `<until>` are values that `IsoTimestamp` accepts.
  - R2. IF a `--cohort` value has another form, repeats a name, has `<from>` not earlier than `<until>`, or comes with `--no-usage`, THEN the run shall exit 1 with a message that names the value, before anything is written.
  - R3. WHEN one or more `--cohort` is given, the run shall write `cohorts.jsonl` (`name`, `from`, `until`) and `goals.jsonl` (`goalId`, `createdAt`, `size`), one row per file under `<state>/goals` that parses under `Goal`, and shall run `views/50-cohort.sql`.
  - R4. WHEN no `--cohort` is given, the run shall write neither table, shall not run `views/50-cohort.sql`, and shall print the output of main.
  - R5. `summary_cohort_guards` shall give one row per cohort, in name order, over the goals with `from <= createdAt < until` and the cards that have a run of one of those goals.
  - R6. The row shall hold `decided_cards` and `first_decision_pass_share`, using only review entries of the cohort's goals. `decided_cards` counts distinct cards with at least one formal pass or block, including cards whose entries are all second-pass or base-sync entries. For each such card, order the formal pass or block entries that are neither second-pass nor base-sync by timestamp `requestedAt`, `decision` with absent values last, `goalId`, then `outcome`, as `summary_review_convergence` does. The card passes when the first remaining entry passes; no remaining entry counts as not passing. The share is null when `decided_cards` is zero.
  - R7. The row shall hold `cost_usd`, `superseded_cost_usd`, `superseded_share` and `unpriced_requests` over the usage rows of the cohort's cards, with the exclusions of `summary_superseded_spend`.
  - R8. The row shall hold `families`, `priced_families`, `family_p50_usd` and `family_p90_usd` as `summary_cost_per_card` defines them, over the usage rows of the cohort's cards.
  - R9. The row shall hold `budget_cards` and `median_budget`, the median `budget` of the cohort's cards that carry one.
  - R10. `bench/outcome/README.md` shall state (a) the flag and its refusals, (b) the two tables and their columns, (c) each column of the view, (d) that cost is attributed by card, so a card with runs in two cohorts counts its whole cost in both, (e) that `budget` is read from the card file when the measurement command runs; this is a read-time budget snapshot and does not reconstruct the budget at registration.
acceptance:
  - 1. New `tests/surface/outcome-cohort.test.ts`, skipped without a DuckDB binary as the other outcome view tests. Tables written by `writeTables` plus `goals.jsonl` and `cohorts.jsonl`, two cohorts `before` and `during` that meet at one time. A goal created at that time is in `during` only, and one created a millisecond earlier in `before` only; `goals` and `cards` count them. Fails on main, which has no view. [R5]
  - 2. Same file. `decided_cards` and `first_decision_pass_share`; a card whose first decision passes, one whose first decision blocks and later passes, one with a second-pass block before a pass, one with no decision, and one card with a blocking first decision in a `before` goal and a passing first decision in a `during` goal, which counts as a block in `before` and a pass in `during`. A card with only a second-pass pass and a card with only a base-sync pass each enter `decided_cards` and count as not passing. A card with no formal pass or block does not enter `decided_cards`. An empty denominator gives a null share. [R6]
  - 3. Same file. `cost_usd`, `superseded_cost_usd`, `superseded_share` and `unpriced_requests`; a card with `superseded_by`, a usage row without `costUsd`, a reviewer-log row that `same_as_codex` leaves out, and a cohort with no usage, where `superseded_share` is null. [R7]
  - 4. Same file. `families`, `priced_families`, `family_p50_usd` and `family_p90_usd`; a card and its successor form one family, and a family with unpriced rows only is not priced. `budget_cards` and `median_budget`; three budgets and one card without a budget. A cohort without a goal gives a row of zero counts and null shares. [R8] [R9]
  - 5. Same file, one test per row, through the run entry with a fixture state directory. Each exits 1 before a table is written and names the value; `--cohort a`, `--cohort a=2026-01-01T00:00:00Z`, `--cohort A=<from>..<until>`, equal `<from>` and `<until>`, `<from>` `2026-01-01`, one name twice, `--cohort` with `--no-usage`. [R1] [R2]
  - 6. Same file. A run with `--cohort` writes `cohorts.jsonl` and `goals.jsonl`, skips a goal file that is not JSON, and prints `summary_cohort_guards`. A run without it writes neither file and prints no such view; `tests/surface/outcome-summary.test.ts` passes unchanged. [R3] [R4] [dod arm 2]
  - 7. Reviewer-verified against the diff. `bench/outcome/README.md` states R10 (a) to (e). [R10]
depends_on: []
budget: 205
tdd: true
sweep: "Main c48dc4d7. `bench/outcome/run.ts` leaves out one view file per absent table set (`GITHUB_VIEWS`, `USAGE_VIEWS`, `HISTORY_VIEWS`, lines 19 to 26); the cohort view follows that pattern, so a run without `--cohort` keeps its tables, its `--summary` document and `bench/outcome/summary.json`. `bench/outcome/ingest.ts` and its `COLUMNS` do not change. `views/10-cards.sql:65` defines a decision; `views/20-cost.sql:28` and `:41` define superseded spend and the family cost. `.aidlc/goals/` holds one `<goal id>.json` per goal (592 on 2026-12-09). CI installs DuckDB for the outcome view tests (`tests/surface/ci-shard.test.ts:24`)."
forbid: [network, credentials]
non_goals:
  - "a comparison of two cohorts or a verdict on a guard; the read of the keep rule compares the rows by the margins of its record"
  - "the owner's measure of the keep rule; later asks are listed by readers, not by this view"
  - "cost attributed by goal; usage rows carry a card, and the README states the limit"
  - "a goal file that is not JSON or fails `Goal`; it is skipped, and the row count on stderr shows the goals read"
  - "the assessments in the journal; a reader of the keep rule reads `PLAN_INVOKED` and `CARDS_PROJECTED` directly"
  - "`bench/outcome/summary.json`; it stays the record of its run"
hygiene: "Input: the state directory that `aidlc` commands write, the card registry, and the session logs the usage tables read. Result: one view. Estimate. run.ts 28 lines, 50-cohort.sql 36, README 14, test 70; total 148. Budget 150. Lessons checked (docs/LESSONS.md, 2026-12-09); 2026-11-29 T1-ARMS-REPORT-2 asks that each published count name its unit, and R5 to R9 name it."
---

# T1-AMBITION-LIVE-MEASURES

## Deliverable
`node bench/outcome/run.ts --cohort <name>=<from>..<until>` prints `summary_cohort_guards`: for each named cohort of goals by creation time, the first R3 decision pass share, the superseded spend, the cost per card family and the median card budget, with their denominators.

## Context
Plan `plans/ambition-step.md`, section Keep rule. The owner's brief: "Guard measures, by the definitions of your reliability records: the first R3 decision pass share, superseded spend, the cost per card family and the median card budget are no worse than in the current cohort." The existing views give these measures over all records. The keep rule needs them for two cohorts of goals: the current cohort before activation and the experiment cohort. A goal is enrolled by its creation time, so a time window on goal creation selects exactly the enrolled goals.

Columns of `summary_cohort_guards`, in order: `cohort`, `from`, `until`, `goals`, `cards`, `decided_cards`, `first_decision_pass_share`, `cost_usd`, `superseded_cost_usd`, `superseded_share`, `unpriced_requests`, `families`, `priced_families`, `family_p50_usd`, `family_p90_usd`, `budget_cards`, `median_budget`.

`superseded_share` is `superseded_cost_usd / cost_usd`, null when `cost_usd` is zero or null. Times are compared as timestamps, not as text.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-cohort.test.ts tests/surface/outcome-summary.test.ts tests/surface/outcome-first-decision.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 6 pass where a DuckDB binary exists; the two existing files pass unchanged.

## PR summary
### What
`node bench/outcome/run.ts --cohort before=<from>..<until> --cohort during=<from>..<until>` prints one more view, `summary_cohort_guards`. Before, the run had no cohort flag; without the flag its output does not change.

### Why / Intent
The keep rule in `plans/ambition-step.md` compares four guard measures between two cohorts of goals. The existing views give these measures over all records only. Cost by goal was not taken, because usage rows carry a card and not a goal.

### How / Behaviour
`run.ts` checks each `--cohort` value before it reads or writes anything. It then writes `cohorts.jsonl` and `goals.jsonl` and runs `views/50-cohort.sql`. The view reuses the decision order of `summary_review_convergence` and the cost rules of `views/20-cost.sql`. Read `run.ts`, then the view, then the test.

### System impact
Dev-only measurement script. No loop code, hook or state write changes.
CLI/API/state compatibility: one new repeatable option, `--cohort`, which exits 1 on a bad value or with `--no-usage`. No stored record changes.
Performance and resource lifetime: with the flag, the run reads each file under `<state>/goals` once and writes two small files to `--out`. It starts the same one DuckDB process.
Concurrency and locking: Not applicable: the script takes no lock; two runs into one `--out` replace each other's files, as before.

### Security
Permissions and trust boundaries: the script reads the state directory and writes only under `--out`, as before.
 and both times must parse as `IsoTimestamp`. A time on a day its month lacks, such as 30 February, is written as the instant that `Date` gives. The view reads them as data from a JSONL file, not as SQL text.
Secrets and personal data: Not applicable: the new tables hold goal ids, times and sizes only.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/outcome-cohort.test.ts` checks the cohort bounds, the first decision share, the superseded spend, the card families and the median budget over hand-written tables. It also runs `run.ts` with a fixture state directory, with and without `--cohort`.
Failure cases: each refused `--cohort` form has its own test, which exits 1 before a table is written.
Evidence and verification limits: the DoD runs the typecheck and three outcome test files on Windows with DuckDB. The full suite runs in CI only.

### Risk
Low: the change adds an opt-in flag to a dev-only script.
Failure and detection: a DuckDB error in the view stops the run with exit 1 and the error on stderr.
Rollback and state recovery: revert the commit. The run leaves only files under `--out`.

### Ownership
Card T1-AMBITION-LIVE-MEASURES, goal g-20261209053524-6fba08, plan `plans/ambition-step.md`.

### Docs
`bench/outcome/README.md` states the flag, its refusals, the two tables, each column of the view and the attribution limits.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `outcome-cohort.test.ts` "acceptance 1": the goal at the meeting time is in `during` only, the goal 1 ms earlier in `before` only | pass |
| 2 | "acceptance 2": first decision share, with second-pass, base-sync, pre-review, text-order and absent-`decision` entries | pass |
| 3 | "acceptance 3": superseded spend, unpriced rows, `same_as_codex`, a zero-cost cohort and a cohort without usage | pass |
| 4 | "acceptance 4": families, priced families, p50 and p90, and the median of three budgets | pass |
| 5 | "acceptance 5", 11 tests: each refused `--cohort` form exits 1 before a table is written | pass |
| 6 | "acceptance 6": tables and view with `--cohort`, an empty state, and neither table without it; `outcome-summary.test.ts` unchanged. Repair 1: the runs get `--duckdb` with the detected binary; 16 of 16 pass with only `DUCKDB_BIN` set and no `duckdb` on PATH (15 of 16 before). Repair 2: a cohort `2026-02-30T00:00:00Z..2026-12-31T24:00:00Z` is written as instants and its row prints (DuckDB conversion error before) | pass |
| 7 | `bench/outcome/README.md`, section Cohort view and the `--cohort` bullet; reviewer checks R10 (a) to (e) | for R3 |

DoD: `npm run typecheck && node --test` of the three files, exit 0 (receipt in the attempt record).

Guard sweep (each guard loosened, `outcome-cohort.test.ts` run, guard restored):

| Guard | Loosened form | Failing test |
|---|---|---|
| name anchor `^` | dropped | acceptance 5, capital before the name |
| name first character `[a-z]` | `[a-zA-Z]` | acceptance 5, upper-case name |
| end anchor `$` | dropped | acceptance 5, line feed after until |
| `IsoTimestamp` on `<from>` / `<until>` | always true | acceptance 5, from without a time / until without a time |
| `from < until` as times | `<=` / text compare | acceptance 5, equal from and until / from 1 ms after until |
| repeated name | no check | acceptance 5, one name twice |
| with `--no-usage` | no check | acceptance 5, with --no-usage |
| goals directory absent | no `existsSync` | acceptance 6, empty state |
| goal file not JSON | catch rethrows | acceptance 6 |
| cohort view only with `--cohort` | always run | acceptance 6 |
| a time is written as given only on the same calendar day as `Date` reads it | never / always normalised | acceptance 6 (conversion error / `all` written as `.000Z`) |
| `createdAt >= from`, `< until` as timestamps | `>`, `<=`, text compare | acceptance 1 to 4 |
| `stage = 'formal'`, outcome pass or block | dropped | acceptance 2 |
| first counted entry (`counted`, `place = 1`) | dropped | acceptance 2 |
| order by `requestedAt` timestamp, `decision` absent last | descending, text, absent first | acceptance 2 |
| `NOT same_as_codex`, superseded flag | dropped, always 1 | acceptance 3 |
| `nullif(cost, 0)` | dropped | acceptance 1 to 4 (NaN) |
| family `coalesce(last_card, cardId)`, `count(cost)`, `count(budget)` | card, `count(*)`, `count(*)` | acceptance 4 |
| `coalesce(..., 0)` on each count | dropped | acceptance 2, 3, 4 |

- equivalent: lazy `(.*?)` before `..`: an `IsoTimestamp` holds no `..`, so every other split fails in both forms.
- equivalent: goals read only with `--cohort`: without it the rows reach no table or view.
- equivalent: `goal.success` filter: a failed parse has no `data`, so the read throws and the catch skips the file.
- equivalent: `nullif(decided, 0)`: a cohort has a review row only with at least one decided card.
