---
id: T0-OUTCOME-EMPTY-RATES
title: "`bench/outcome` gives null successor and PR success rates when no card has run, so `run.ts` on an empty state writes its summary (issue 1208)"
status: todo
branch: T0-OUTCOME-EMPTY-RATES
worktree: D:\wt\AIDLC\T0-OUTCOME-EMPTY-RATES
allow_paths:
  - bench/outcome/views/10-cards.sql
  - bench/outcome/views/30-github.sql
  - bench/outcome/README.md
  - tests/surface/outcome-github.test.ts
  - tests/surface/outcome-summary.test.ts
  - changelog.d/T0-OUTCOME-EMPTY-RATES.md
  - specs/tasks/T0-OUTCOME-EMPTY-RATES.md
dod_command: npm run typecheck && node --test tests/surface/outcome-github.test.ts tests/surface/outcome-summary.test.ts tests/surface/outcome-ingest.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `card_attempts` has no row, `summary_successor_rate` shall give one row with `successor_rate` null and its three counts 0.
  - R2. WHEN `card_attempts` has no row, `summary_pr_success` shall give one row with `pr_success_rate` and `pr_success_rate_strict` null and its nine counts 0.
  - R3. WHEN the state holds no card run, `run.ts --summary` shall exit 0 and write the summary file as valid JSON, with `--no-github` and with the GitHub views run.
  - R4. WHEN `card_attempts` has rows, the three rates shall keep their values on 57ad42e3, a rate of 0 included.
  - R5. WHEN a summary view query fails after other views have printed, `run.ts` shall exit 1 and leave an existing `--summary` file as it was.
  - R6. The README entries of `summary_successor_rate` and `summary_pr_success` shall state (a) that `successor_rate` is null, not 0, when `card_attempts` is 0; (b) the same of `pr_success_rate` and `pr_success_rate_strict`.
  - R7. `changelog.d/T0-OUTCOME-EMPTY-RATES.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/outcome-github.test.ts`, new test `T0-OUTCOME-EMPTY-RATES acceptance 1`, over an empty state and registry. run.ts exits 0 with `--no-github`, and with the stand-in gh, which still answers with the fixture's pull requests. Each summary file parses. Both give the R1 row, and the second gives the R2 row. RED on 57ad42e3: exit 1, `JSON.parse` rejects `NaN`. [R1] [R2] [R3] [dod arm 2]
  - 2. Rates over rows keep their values. T1-OUTCOME-INGEST acceptance 5 gives 0.5. The T1-OUTCOME-GITHUB and T1-OUTCOME-GITHUB-2 tests give 0.25 and 0. A new line of T1-OUTCOME-SUMMARY acceptance 2 gives one card attempt `successor_rate` 0. [R4] [dod arm 2]
  - 3. T1-OUTCOME-SUMMARY acceptance 2 keeps its failed-query check with a new failure. A formal entry has `requestedAt` `2026-13-01T00:00:00Z`, which the `CardRun` schema accepts. `summary_review_convergence` casts it, and DuckDB fails. The run exits 1, its stderr names that view, two views have printed, and the existing file is unchanged. [R5] [dod arm 2]
  - 4. Every other test of the DoD files passes with no line changed. The attempt evidence holds the DoD TAP with DuckDB present and `skipped 0`. [R4] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone, and the named test fails. E1, E2 and E3 put back the bare `count(*)` of one rate: item 1. Z1, Z2 and Z3 add `nullif(..., 0)` to the numerator of one rate: item 2 (T1-OUTCOME-SUMMARY acceptance 2, T1-OUTCOME-GITHUB-2 acceptance 14 and 13). C1 and C2 wrap `successor_rate` and `pr_success_rate_strict` in `coalesce(..., 0)`: item 1. W1, a scratch change of run.ts, writes the summary after each view: item 3. [R1] [R2] [R4] [R5]
  - 6. Reviewer-verified against the diff: README :64 and :174 meet R6, and the fragment meets R7. [R6] [R7] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OUTCOME-USAGE-DEDUP-COUNT]
budget: 50
tdd: true
diagnosis:
  root_cause: "Each of the three rates divides by a bare `count(*)` (10-cards.sql:32, 30-github.sql:66 and :67 on 57ad42e3). DuckDB 1.5.6 gives 0 / 0 as NaN, its `-json` output prints `NaN`, and `JSON.parse` in duckdb.ts:42 rejects it."
  same_class: "`git grep -n ' / ' 57ad42e3 -- bench/outcome/views/`: no other division has a bare count of an ungrouped table as divisor. 10-cards.sql:53 divides within a GROUP BY, so each group holds a row. 40-history.sql:13 divides a group's count by the sum of all group counts, which is at least 1. 10-cards.sql:93 and :101 and 30-github.sql:77 divide by 3600. Every other division uses `nullif`."
sweep: "Base 57ad42e3, lines read with `git grep -n`. The issue reviewed eb96133a. `git diff --stat eb96133a 57ad42e3 -- bench/outcome tests/surface/outcome-summary.test.ts tests/surface/outcome-github.test.ts` is empty, so its cited lines hold. No file under docs/ and not the top README.md states either formula. docs/reliability/baseline.md:32-34 and bench/outcome/summary.json are frozen readings and stay. T1-OUTCOME-SUMMARY.md:45, a merged card, expected this change; it stays. CI installs DuckDB 1.5.6 (.github/workflows/ci.yml:43)."
forbid:
  - network
  - "a change to bench/outcome/duckdb.ts, run.ts or summary.json, or to docs/reliability/baseline.md"
non_goals:
  - "a new summary format, field or view, or a regenerated bench/outcome/summary.json or baseline"
  - "a JSON parse that accepts `NaN`: `queryDuckdb` stays strict, so a NaN of any view still fails the run with exit 1"
  - "a `try_cast` in `summary_review_convergence`: a `requestedAt` that DuckDB cannot read still fails the run, and item 3 uses that failure"
hygiene: "Prototype on 57ad42e3: 39 changed lines outside the card file (10-cards.sql 2, 30-github.sql 4, README 4, outcome-github.test.ts 17, outcome-summary.test.ts 11, fragment 1). Budget 50 is 128% of 39. Windows, Node 22.23.1, DuckDB 1.5.6. The DoD needs DuckDB (`DUCKDB_BIN`, else `duckdb` on PATH); without it the view tests skip, and a skipped run is no DoD receipt. RED with the base SQL: item 1 exits 1 on `NaN`, item 3 passes. DoD on the prototype: exit 0, check:tree 470 of 470, DoD tests 38 of 38, skipped 0. Every tests/surface/outcome-*.test.ts file: 160 of 160, skipped 0. Mutants: 9 of 9 failed at the named test. Lessons checked: T0-CARD-SIZE-PATHS (lines read with git grep -n on the base); T1-RUNNER-SPLIT-ATTEMPT (every outcome test file run once); T0-EVAL-TRANSCRIPT-FIXTURES (the tests parse the summary file, not its text)."
doc_sync: "bench/outcome/README.md:64 and :174, in this card's diff (R6). No file under docs/ states either formula. changelog.d/T0-OUTCOME-EMPTY-RATES.md."
---

# T0-OUTCOME-EMPTY-RATES

Issue: 1208

## Deliverable
`node bench/outcome/run.ts` on a state with no card run exits 0 and writes its summary, with null rates and zero counts. A rate over at least one card attempt keeps its value, 0 included.

## Design
Each of the three denominators becomes `nullif(count(*), 0)`, so an empty sample gives null and not NaN. A null rate means no sample; 0 still means a measured rate of 0. The JSON parse stays strict, so a NaN from any other view still fails the run.

T1-OUTCOME-SUMMARY acceptance 2 used the empty state as its failing query. It now uses a `requestedAt` that neither `Date` nor DuckDB reads. The `CardRun` schema checks only the form of a timestamp, so the record loads. `summary_review_convergence` casts it strictly and fails, and `summary_review_by_week` uses `try_cast` and prints no row.

## Shared hunks
T0-OUTCOME-USAGE-DEDUP-COUNT (issue 1207) runs first and shares bench/outcome/README.md. It changes only README line :108, the `same_as_codex` sentence. This card changes only README lines :64 and :174. It changes no line of 20-cost.sql or outcome-usage.test.ts. A three-way merge of the two prototypes on 57ad42e3 applies with no conflict.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`, and this card counts its whole PR. The prototype has 39 lines outside the card file. The card is registered on main first, so the PR changes the card file by run records only. Run records and any R3 repair share the other 60 lines; recent card PRs wrote 38 to 73. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-github.test.ts tests/surface/outcome-summary.test.ts tests/surface/outcome-ingest.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass with DuckDB present and `skipped 0`, and so does the fragment test of item 6.

## PR summary
### What
`bench/outcome` gives null `successor_rate`, `pr_success_rate` and `pr_success_rate_strict` when no card has run. `run.ts` on an empty state now exits 0 and writes its summary.
### Why / Intent
Issue 1208: each rate divided 0 by 0, DuckDB printed `NaN`, and the strict JSON parse failed the run with exit 1.
### How / Behaviour
Each of the three denominators is `nullif(count(*), 0)`. A null rate means no sample; 0 still means a measured rate of 0. The JSON parse stays strict.
### System impact
Only `bench/outcome/views/10-cards.sql` and `30-github.sql` change; no view gains or loses a column.
CLI/API/state compatibility: a rate over no card attempt is null, where the run failed before. No other value changes.
Performance and resource lifetime: Not applicable: three divisions change; no new process or file.
Concurrency and locking: Not applicable: the views are read-only.
### Security
Permissions and trust boundaries: Not applicable: no new path. Untrusted input: Not applicable: no new input.
Secrets and personal data: the tests use hand-written records. Dependency changes: none.
### Tests and review
`outcome-github.test.ts` adds acceptance 1: an empty state, with and without the stand-in gh, gives null rates and zero counts.
T1-OUTCOME-SUMMARY acceptance 2 now fails a run with a month-13 `requestedAt`, and checks a measured `successor_rate` of 0.
Evidence and verification limits: DoD exit 0 with DuckDB 1.5.6 on Windows, skipped 0. R3 reviews the candidate; CI runs the full suite.
### Risk
Low. A reader that expected a number for an empty sample now gets null.
Failure and detection: a NaN from any other view still fails the run with exit 1.
Rollback and state recovery: revert the commit; the views hold no state.
### Ownership
Card T0-OUTCOME-EMPTY-RATES, goal g-20261219124459-ea9095, issue 1208.
### Docs
`bench/outcome/README.md` lines 64 and 174 state the null rates. A changelog fragment states the change.

## Attempt evidence
RED on 2533a483: acceptance 1 exits 1, `JSON.parse` rejects `"successor_rate":NaN`; item 3 passes on the base SQL.

| Item | Proof | Result |
|---|---|---|
| 1 | outcome-github.test.ts `T0-OUTCOME-EMPTY-RATES acceptance 1` | pass |
| 2 | T1-OUTCOME-INGEST 5, T1-OUTCOME-GITHUB and -2 tests, T1-OUTCOME-SUMMARY 2 (rate 0) | pass |
| 3 | T1-OUTCOME-SUMMARY acceptance 2, failed run part | pass |
| 4 | DoD TAP: pass 38, skipped 0, DuckDB 1.5.6 | pass |
| 5 | Mutant sweep: E1-E3, C1, C2 fail item 1; Z1 fails T1-OUTCOME-SUMMARY 2; Z2, Z3 fail T1-OUTCOME-GITHUB-2 14, 13; W1 fails item 3 | 9 of 9 killed |
| 6 | README :64 and :174, fragment test | for R3 |
| 7 | `npm run typecheck` exit 0, check:tree 470 of 470 | pass |
