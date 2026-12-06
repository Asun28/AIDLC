---
id: T0-OUTCOME-WEEKLY
title: "The outcome bench reports the reviewed card runs of each week: first-entry pass share, formal entries per run, second passes and their blocks, and the runs with an amendment or a continuation"
status: merged
branch: T0-OUTCOME-WEEKLY
worktree: D:\wt\AIDLC\T0-OUTCOME-WEEKLY
allow_paths:
  - bench/outcome/ingest.ts
  - bench/outcome/views/10-cards.sql
  - bench/outcome/README.md
  - tests/surface/outcome-ingest.test.ts
  - tests/surface/outcome-summary.test.ts
  - tests/surface/outcome-weekly.test.ts
  - changelog.d/T0-OUTCOME-WEEKLY.md
  - specs/tasks/T0-OUTCOME-WEEKLY.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/outcome-weekly.test.ts tests/surface/outcome-ingest.test.ts tests/surface/outcome-summary.test.ts tests/surface/outcome-first-decision.test.ts tests/surface/outcome-duckdb.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `card_runs` table of `bench/outcome/ingest.ts` shall gain, after `updatedAt`, the columns `amendments` and `continuations`, the number of entries of the card run's `amendments` and `continuations` arrays, 0 for a record without the array.
  - R2. `bench/outcome/views/10-cards.sql` shall define the view `summary_review_by_week` with one row per week that holds a run, ordered by `week`, where an entry is a `review_decisions` row with stage `formal`, outcome `pass` or `block` and a `requestedAt` that reads as a timestamp, a run is one `goalId` and `cardId` with at least one entry, and the first entry of a run is the first in the order `requestedAt` (as a timestamp), `decision` (absent last), `outcome`.
  - R3. Each row of the view shall hold `week` (the Monday, in UTC, of the run's first entry, as `YYYY-MM-DD`), `reviewed_runs` (the runs whose first entry falls in that week), `first_pass_share` (the share of those runs whose first entry has outcome `pass`), `decisions_per_run` (the entries of those runs, in whatever week they were requested, divided by `reviewed_runs`), `second_passes` and `second_pass_blocks` (the entries of those runs with `secondPass` true, and those among them with outcome `block`), and `amended_runs` and `continued_runs` (the runs whose `card_runs` row has `amendments` above 0, and `continuations` above 0).
  - R4. The view `summary_review_convergence`, its columns and its rows shall stay as on main.
  - R5. `bench/outcome/README.md` shall state, in the row of `card_runs` and in a list item for the view placed directly before the item of `summary_review_convergence`, (a) the two new columns and that an absent array counts 0, (b) the definitions of entry, run and first entry of R2, (c) each column of R3, (d) that a run is counted in the week of its first entry and that its later entries count there too, (e) that the view counts card runs where `summary_review_convergence` counts cards, and that the convergence view leaves out second passes and base-sync decisions only where it places a card's decisions and not in each of its columns, and (f) that a run's numbers are those of the records at the time of the bench run, so the row of a recent week can change in a later run.
  - R6. `changelog.d/T0-OUTCOME-WEEKLY.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/surface/outcome-ingest.test.ts`: a card run with two amendments and one continuation gives `amendments` 2 and `continuations` 1, a run without the arrays gives 0 and 0, and the expected rows and the expected view names of the existing tests gain the two columns and `summary_review_by_week`. RED on main. [R1] [R2] [dod arm 3]
  - 2. `tests/surface/outcome-weekly.test.ts`, new file, runs `10-cards.sql` through the DuckDB binary on tables it writes, one test per case. (a) Two runs of one card in two goals are two `reviewed_runs`. (b) A run with three entries and two amendments counts 1 in `amended_runs` and 3 in the entries of `decisions_per_run`. (c) A run whose only entry is a second pass is a reviewed run, and that entry is its first. (d) A `pending`, a `no-verdict` and a `quota-hold` row count nowhere, and a run with only such rows is in no row of the view. (e) Entries at `2026-11-29T23:59:59Z` and `2026-11-30T00:00:00Z` give the weeks `2026-11-23` and `2026-11-30`; `2026-12-31T12:00:00Z` and `2027-01-01T12:00:00Z` give `2026-12-28`; `2026-11-30T09:00:00+13:00` gives `2026-11-23`. (f) A run with a first entry in one week and a block in the next counts both entries in the first week and is in no later row. (g) Tables with no formal entry give a view with no row. (h) One fixture with a blocked second pass and a continued run asserts all eight columns of its row. (i) A row whose `requestedAt` is no timestamp is no entry. (j) Two entries of one run with equal `requestedAt` are placed by `decision` and then by `outcome`. (k) The cases of (e) give the same weeks in a DuckDB session whose time zone is set to `Pacific/Auckland`. RED on main, where the view does not exist. [R2] [R3] [dod arm 3]
  - 3. `tests/surface/outcome-summary.test.ts`: the lists of printed views of a run with `--no-usage --no-github` hold `summary_review_by_week` directly before `summary_review_convergence`, also in the run on a state with no card run, which prints it with no row before `summary_successor_rate` fails. `tests/surface/outcome-first-decision.test.ts` passes with no line changed. [R2] [R4] [dod arm 3]
  - 4. The DoD run recorded in the attempt evidence was made with a DuckDB binary on PATH: its counts show no skipped test in `outcome-weekly.test.ts`, `outcome-first-decision.test.ts` and `outcome-summary.test.ts`. [R2] [R3] [R4]
  - 5. `bench/outcome/README.md` holds the six statements of R5 (reviewer-verified against the diff), and the changelog fragment holds its one line. [R5] [R6] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 170
tdd: true
sweep: "Main at 94c90d9e. `card_runs` has eleven columns (`bench/outcome/ingest.ts:21`) and its view lists them explicitly (`bench/outcome/views/10-cards.sql:4`), so the two columns are added in both places. `summary_review_convergence` (`10-cards.sql:41-63`) counts cards over all time and places decisions without second passes and base-sync decisions; `first_decision_pass_share` is the only pass share the bench has, and it has no time window. The names of the summary views are pinned at `tests/surface/outcome-ingest.test.ts:159` and `tests/surface/outcome-summary.test.ts:102` and `:116`; the list at `outcome-summary.test.ts:74-75` is that of the committed `bench/outcome/summary.json`, which this card does not regenerate. The DuckDB tests skip when no binary is found (`tests/surface/outcome-first-decision.test.ts:16-17`). Card T1-OUTCOME-HISTORY (todo) also lists `bench/outcome/ingest.ts`, `bench/outcome/README.md` and `tests/surface/outcome-ingest.test.ts`; the second of the two to ship syncs its base."
forbid: [network]
non_goals:
  - "a new run of `bench/outcome/summary.json`, `escaped.json` or `docs/reliability/baseline.md`"
  - "a change of an existing view or table other than the two columns added to `card_runs`"
  - "a cause for a week's numbers, a reconstruction of what the records held in an earlier week, or validation of a card-run file beyond what `ingestState` does today"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex. Review rule: `REVIEW.md`, Report scripts. Input-producing commands: the `aidlc` commands that write `<state>/cards/<goal>/<card>.json` (`card next`, `card attempt`, `review r3`, `card amend`, `card continue`); published result: the rows of `summary_review_by_week` on stdout and in the `--summary` file. Reason: on 2026-11-30 the owner asked for the numbers of the last one to two weeks and no command gave them; a script written for the session found 57% first-entry passes over the 101 runs of the last 7 days against 37% over the 167 runs older than 28 days. ai-sdlc reports its usage and throughput by window (`cli-usage by-role --since 7d` in `docs/operations/hierarchy-results-2026-11.md` at 01dae642). Aggregate the entries per run before joining `card_runs`, so no join multiplies a run by its entries."
doc_sync: none
---

# T0-OUTCOME-WEEKLY

## Deliverable
`node bench/outcome/run.ts` prints one more summary view, `summary_review_by_week`: for the card runs first reviewed in each week, how many there were, how many passed their first formal entry, how many formal entries a run took, how many second passes ran and blocked, and how many runs needed an owner amendment or continuation.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/outcome-weekly.test.ts tests/surface/outcome-ingest.test.ts tests/surface/outcome-summary.test.ts tests/surface/outcome-first-decision.test.ts tests/surface/outcome-duckdb.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
The outcome bench prints a new view, `summary_review_by_week`. The `card_runs` table gains the columns `amendments` and `continuations`.

### Why / Intent
On 2026-11-30 the owner asked for the review numbers of the last one to two weeks. No command gave them.

### How / Behaviour
The view groups formal pass and block entries per card run. It counts each run in the UTC Monday week of its first entry. It joins `card_runs` after it aggregates the entries.

### System impact
Only the dev-only bench in `bench/outcome/` changes. The loop, the CLI and the state files do not change.

### Security
The bench reads files only. The change adds no input, no network call and no secret.

### Tests and review
A new test file runs the view through DuckDB with eleven cases. The ingest and summary tests gain the new columns and the view name. R3 decision 2 blocked on four weak tests, and the repair makes them stronger.

### Risk
Low. The view is new, and `summary_review_convergence` is unchanged.

### Ownership
The aidlc maintainers own `bench/outcome/`.

### Docs
`bench/outcome/README.md` describes the two columns and the view. A changelog fragment records the change.

## Attempt evidence

Attempt 1. RED commit aa475f05 (tests only, on base 30a840b6). DuckDB on PATH: `duckdb --version` gives `v1.5.6 (Variegata) 069cc9f9b5`.

RED run, `node --test tests/surface/outcome-weekly.test.ts tests/surface/outcome-ingest.test.ts tests/surface/outcome-summary.test.ts` at aa475f05, exit 1:
```
# tests 24
# suites 0
# pass 10
# fail 14
# cancelled 0
# skipped 0
# todo 0
```
Failure reasons: each weekly test `Catalog Error: Table with name summary_review_by_week does not exist!`; ingest acceptance 1 lacks `amendments` and `continuations`; ingest acceptance 5 and summary acceptance 2 lack `summary_review_by_week` in the printed views.

DoD run (`dod_command`), exit 0. TAP summary of `npm run check:tree`, then of the six named test files:
```
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3700.1866
# tests 34
# suites 0
# pass 34
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 5694.6269
```

The same files run one at a time:
```
== tests/surface/outcome-weekly.test.ts
# tests 11
# pass 11
# fail 0
# skipped 0
# duration_ms 1394.754
== tests/surface/outcome-ingest.test.ts
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 4260.357
== tests/surface/outcome-summary.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 3732.8371
== tests/surface/outcome-first-decision.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 1806.1244
== tests/surface/outcome-duckdb.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 455.7978
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1163.6377
```

`git diff --numstat origin/main` without this card file (net 156 lines, budget 170):
```
2	1	bench/outcome/README.md
2	2	bench/outcome/ingest.ts
25	1	bench/outcome/views/10-cards.sql
1	0	changelog.d/T0-OUTCOME-WEEKLY.md
7	4	tests/surface/outcome-ingest.test.ts
4	3	tests/surface/outcome-summary.test.ts
104	0	tests/surface/outcome-weekly.test.ts
```

| Item | Proof | Result |
|---|---|---|
| 1 | `outcome-ingest.test.ts` acceptance 1 (g-b run: 2 amendments, 1 continuation; others 0 and 0) and acceptance 5 (view list) | pass; RED at aa475f05 |
| 2 | `outcome-weekly.test.ts` tests 2a to 2k, one per case (2h and 2j extended in attempt 2) | 11 pass, 0 skipped; RED at aa475f05 |
| 3 | `outcome-summary.test.ts` acceptance 2 (both view lists, empty `summary_review_by_week` rows on the state with no card run); `outcome-first-decision.test.ts` unchanged | 3 pass and 3 pass, 0 skipped |
| 4 | DoD run above with DuckDB v1.5.6 on PATH | `# skipped 0` in each file |
| 5 | `bench/outcome/README.md` `card_runs` row and `summary_review_by_week` item before `summary_review_convergence`; `changelog.d/T0-OUTCOME-WEEKLY.md`; `changelog-fragments.test.ts` | reviewer-verified; 4 pass |
| 6 | `npm run typecheck`, `npm run check:tree` | exit 0; 102 pass |

Guard sweep (each guard loosened alone, its test file run, then restored; `git status` clean after):

| Guard | Loosened form | Failing test |
|---|---|---|
| `stage = 'formal'` | removed | weekly 2g |
| `outcome IN ('pass', 'block')` | removed | weekly 2d |
| `try_cast(requestedAt AS TIMESTAMPTZ) IS NOT NULL` | removed | weekly 2i |
| `decision NULLS LAST` | `NULLS FIRST` | weekly 2j |
| `decision` order key | removed | weekly 2j |
| `outcome` order key | `outcome DESC` | weekly 2j |
| `secondPass IS TRUE` | `IS NOT FALSE` | weekly 2a, 2b, 2d, 2f, 2h, 2i |
| `second AND outcome = 'block'` | `second` | weekly 2c |
| `place = 1` in `first_passed` | removed | weekly 2b, 2h, 2j |
| `timezone('UTC', ...)` | session-time cast `::TIMESTAMP` | weekly 2e, 2f, 2k |
| `min(...)` for the first entry time | `max(...)` | weekly 2f |
| `c.amendments > 0` | `>= 0` | weekly 2a, 2h |
| `c.continuations > 0` | `>= 0` | weekly 2a, 2b, 2h |
| join on `goalId` and `cardId` | `cardId` only | weekly 2a |
| `ORDER BY week` | `ORDER BY week DESC` | weekly 2e, 2j, 2k |
| `amendments: run.amendments.length` | `0` | ingest acceptance 1 |
| `continuations: run.continuations.length` | `0` | ingest acceptance 1 |

### Attempt 2: repair of R3 decision 2 (F1 to F4)

Decision 1 passed; the second R3 pass (decision 2) blocked with four test-strength findings. The repair changes only `tests/surface/outcome-weekly.test.ts`; the view is unchanged.

| Finding | Repair | Test |
|---|---|---|
| F1 timestamp-order-unpinned | run `T1-TS`: a pass at `2026-12-15T10:00:00+13:00` (earlier instant, later string) and a block at `2026-12-15T00:00:00Z`; first_pass_share 1 in week `2026-12-14` | weekly 2j |
| F2 outcome-tiebreak-unpinned | `byWeek` writes `review_decisions.jsonl` in reverse sorted order, so a tied pass comes before its block in the file and only the view's `outcome` key places the block first | weekly 2j (and every weekly case reads the reversed file) |
| F3 second-pass-false-untested | run `T1-B` holds a pass and a block with `secondPass` false; second_passes stays 1 and second_pass_blocks 1 | weekly 2h |
| F4 fractional-average-untested | the same fixture has 5 entries over 2 runs; decisions_per_run 2.5 | weekly 2h |

Input forms the repair hunks handle: `secondPass` true, false and absent (2h, 2c, the others); `requestedAt` with `Z` and with an offset inside one run (2j); tied `requestedAt` with file order opposite to the view order (2j).

Added mutants (same method as the sweep above):

| Guard | Loosened form | Failing test |
|---|---|---|
| `try_cast(requestedAt AS TIMESTAMPTZ)` order key | `requestedAt` (string order) | weekly 2j |
| `outcome` order key | removed | weekly 2j |
| `secondPass IS TRUE` | `IS NOT NULL` | weekly 2h |
| `sum(entries) / count(*)` | `//` (integer division) | weekly 2a, 2b, 2c, 2d, 2f, 2h, 2i (2h: 2 against 2.5) |

Every mutant of the first sweep, run again on this candidate, still fails its test (raw output: `sweep2.txt` in the lane's scratch folder).

DoD run (`dod_command`) on the repair, exit 0. TAP summary of `npm run check:tree`, then of the six named test files:
```
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2752.1401
# tests 34
# suites 0
# pass 34
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 5227.1095
```

The same files run one at a time:
```
== tests/surface/outcome-weekly.test.ts
# tests 11
# pass 11
# fail 0
# skipped 0
# duration_ms 1525.9736
== tests/surface/outcome-ingest.test.ts
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 4304.2832
== tests/surface/outcome-summary.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 3419.9138
== tests/surface/outcome-first-decision.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 1698.6607
== tests/surface/outcome-duckdb.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 306.9943
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1120.7927
```

`git diff --numstat origin/main` without this card file (net 162 lines, budget 170):
```
2	1	bench/outcome/README.md
2	2	bench/outcome/ingest.ts
25	1	bench/outcome/views/10-cards.sql
1	0	changelog.d/T0-OUTCOME-WEEKLY.md
7	4	tests/surface/outcome-ingest.test.ts
4	3	tests/surface/outcome-summary.test.ts
110	0	tests/surface/outcome-weekly.test.ts
```
