---
id: T0-COHORT-GOAL-ERRORS
title: "`bench/outcome/run.ts --cohort` writes an `ingest_errors` row of source `cohort-goal` for each goal file it cannot read, parse or validate and for an absent or unlistable goals directory, and prints `summary_cohort_input` with the goal rows, the read errors and a warning (issue 1131)"
status: todo
branch: T0-COHORT-GOAL-ERRORS
worktree: D:\wt\AIDLC\T0-COHORT-GOAL-ERRORS
allow_paths:
  - bench/outcome/run.ts
  - bench/outcome/views/50-cohort.sql
  - bench/outcome/README.md
  - tests/surface/outcome-cohort.test.ts
  - changelog.d/T0-COHORT-GOAL-ERRORS.md
  - specs/tasks/T0-COHORT-GOAL-ERRORS.md
dod_command: npm run typecheck && node --test tests/surface/outcome-cohort.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `run.ts` runs with at least one `--cohort`, it shall read only the files that `listJsonFiles` gives for `<state>/goals`, so it reads no lock and no temporary file there.
  - R2. WHEN `--cohort` is given and a goal file of R1 cannot be read, is not JSON or fails `Goal`, `run.ts` shall write no `goals.jsonl` row for it and one `ingest_errors` row for it.
  - R3. The row of R2 shall have `source` `cohort-goal`, `path` the file, `line` null and `problem` the `StoreError` code that `readJson` throws: `READ_FAILED`, `MALFORMED_JSON` or `SCHEMA_VIOLATION`.
  - R4. WHEN `--cohort` is given and `<state>/goals` is absent, `run.ts` shall write one `cohort-goal` row with `path` the directory and `problem` `missing directory`. WHEN the path exists and cannot be listed, that row's `problem` shall be `READ_FAILED`.
  - R5. An existing goals directory with no `.json` file shall give no `cohort-goal` row. In each case of R2 and R4, `run.ts` shall go on and exit as it does for a run with no goal file.
  - R6. `bench/outcome/views/50-cohort.sql` shall define `summary_cohort_input`, one row with `goal_rows` (the rows of `goals`), `read_errors` (the `ingest_errors` rows of source `cohort-goal`) and `warning`, and no other column.
  - R7. `warning` shall be null when `read_errors` is 0, and otherwise the text `cohort membership is unknown for goal records that could not be read`. The view shall output no path and no goal id.
  - R8. WHEN `run.ts` runs without `--cohort`, it shall read no goal file, write no `cohort-goal` row and print no `summary_cohort_input`.
  - R9. `summary_cohort_guards`, its columns and values, the other views, `bench/outcome/summary.json` and the files under `docs/reliability/` shall stay as on main.
  - R10. `bench/outcome/README.md` shall state (a) in the `--cohort` bullet, that only the `.json` files the goal store lists are read and that each other one, and an absent or unlistable goals directory, is one `cohort-goal` row; (b) in the `ingest_errors` table row, the source `cohort-goal` and its four problems; (c) in the Cohort view section, the columns of `summary_cohort_input`, the warning text, that no cohort holds a goal that could not be read, that an absent directory gives 1 read error and an empty one 0, that the view names no path, and that a file removed before the read is not seen.
  - R11. `changelog.d/T0-COHORT-GOAL-ERRORS.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/outcome-cohort.test.ts`, new test `T0-COHORT-GOAL-ERRORS acceptance 1`, skipped without a DuckDB binary as the other view tests are. A new helper builds a state directory in a temporary directory with the card run of g-a and the given goal entries. `run.ts` runs through `runOutcome` with `--cohort all=2026-01-01T00:00:00Z..2027-01-01T00:00:00Z` and `--state` that directory. goals/g-a.json is a valid goal created 2026-06-01. goals/g-b.json is, in three rows, the text `{"id": ` (not JSON), `{"id":"g-b"}` (not a Goal) and a directory (a read failure). Each row exits 0. `summary_cohort_input` is `[{ goal_rows: 1, read_errors: 1, warning: <R7 text> }]`, `summary_cohort_guards` gives `all` goals 1 and cards 1, and the `cohort-goal` rows are `[['goals/g-b.json', null, MALFORMED_JSON | SCHEMA_VIOLATION | READ_FAILED]]`. RED on 0a248a92, exit 1: deepStrictEqual gets exit 0 and goals 1 and cards 1, as the issue states, but `undefined` for the view and `[]` for the rows. [R1] [R2] [R3] [R5] [R6] [R7] [dod arm 2]
  - 2. Same file, new test `T0-COHORT-GOAL-ERRORS acceptance 2`, skipped as item 1, the card run of g-a in each row. No goals directory: `[{ 0, 1, <R7 text> }]`, goals 0 and cards 0, one row `['goals', null, 'missing directory']`. An empty goals directory: `[{ 0, 0, null }]`, goals 0 and cards 0, no row. g-a.json with g-a.json.lock, g-a.json.tmp-123-0123abcd and intake.lock: `[{ 1, 0, null }]`, goals 1 and cards 1, no row. The same with only the cohort `jan=2026-01-01T00:00:00Z..2026-02-01T00:00:00Z`: `[{ 1, 0, null }]`, goals 0 and cards 0. goals as a regular file: `[{ 0, 1, <R7 text> }]`, goals 0 and cards 0, one row `['goals', null, 'READ_FAILED']`. Each row exits 0. RED on 0a248a92, exit 1: the first row gets `undefined` for the view and `[]` for the rows. On the base a goals path that is a regular file exits 1 with `ENOTDIR`. [R1] [R4] [R5] [R6] [R7] [dod arm 2]
  - 3. Same file, new test `T0-COHORT-GOAL-ERRORS acceptance 3`, skipped as item 1. Without `--cohort`, a state with g-a.json and g-b.json holding `{` exits 0, prints neither `summary_cohort_input` nor `summary_cohort_guards`, and writes no `cohort-goal` row. It passes on the base and guards R8. [R8] [dod arm 2]
  - 4. The existing tests of the file pass unchanged: T1-AMBITION-LIVE-MEASURES acceptance 1 to 6, T0-OUTCOME-COHORT-CREATED-AT acceptance 1 and T0-COHORT-USAGE-COVERAGE acceptance 1. The `bad.json` of the acceptance 6 fixture now gives one `MALFORMED_JSON` row, and no assertion reads it. No existing line of the test file changes. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R9] [dod arm 2]
  - 5. The attempt evidence holds the TAP of the DoD run with DuckDB present, items 1 to 3 run and `skipped 0`. It also holds one run of every `tests/surface/outcome-*.test.ts` file with DuckDB present, `fail 0` and `skipped 0`. [R6] [R9]
  - 6. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named item fails. M1 every entry of the goals directory read: item 2. M2 the problem without the `StoreError` code: items 1 and 2. M3 no row for an absent directory: item 2. M4 no row for a directory that cannot be listed: item 2. M5 goal files read without `--cohort`: item 3. M6 the view counts every `ingest_errors` row: items 1 and 2. M7 a warning when `read_errors` is 0: item 2. M8 `goal_rows` counted from `cohort_goals`: item 2. M9 a looser goal schema (`Goal.partial()`): item 1. [R1] [R3] [R4] [R6] [R7] [R8]
  - 7. Reviewer-verified against the diff: the README makes statements (a) to (c) of R10, and the fragment states the deliverable in one line. `tests/surface/changelog-fragments.test.ts` passes. [R10] [R11] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 97
tdd: true
diagnosis:
  root_cause: "The `--cohort` goal reader (bench/outcome/run.ts:71-80) lists every entry of `<state>/goals` (:73) and returns no row, and no error row, for a read, JSON or `Goal` failure (:75-78). An absent directory gives no entry (:73). A path that is not a directory throws ENOTDIR from `readdirSync`, and the run exits 1. `cohort_goals` (bench/outcome/views/50-cohort.sql:8-9) joins only the rows written, and no view counts what was skipped. A goal that could not be read has no `createdAt`, so its cohort is unknown, and the guards report a smaller cohort with exit 0."
  same_class: "Every other reader of the outcome tables writes an error row: `ingestState` for card files, card runs, journal lines and an absent source directory (bench/outcome/ingest.ts:81-83, :89, :100-101, :115), and the usage readers (bench/outcome/usage.ts:28, :43, :52). The goal store lists the same `.json` files (src/state/store.ts:386, src/state/goal-store.ts:85) and reads each with `readJson` (src/state/store.ts:141); the fix reuses both. Usage gaps of valid cohort cards were T0-COHORT-USAGE-COVERAGE (issue 1138, merged)."
sweep: "Base: origin/main 0a248a92. The prototype ran on 0a248a92. Lines read with `git grep -n` on the base. The issue reviewed 34684061; the reader is at run.ts:71-80 on both. run.ts runs 50-cohort.sql only with `--cohort` (:116), so the new view appears only then. The exact view lists of tests/surface/outcome-usage.test.ts:322, outcome-github.test.ts:533 (`COST_VIEWS`) and outcome-summary.test.ts run no `--cohort` and do not change. `ingest_errors` gains rows only with `--cohort`; a `--summary` file counts them under `tables`, and bench/outcome/summary.json is not regenerated. Prototype: the DoD passed, exit 0 (check:tree 470 of 470; DoD tests 25 of 25, skipped 0), and M1 to M9 each failed their named item. `aidlc cards impact` lists no test file that imports run.ts or the view, since the tests read them by a joined path; it names run.ts in tests/surface/outcome-baseline, outcome-github, outcome-history, outcome-ingest and outcome-summary. Every tests/surface/outcome-*.test.ts with the fragment test passed in the prototype with DuckDB 1.5.6: 157 of 157, skipped 0. No open card holds a path of this card: T0-RELEASE-TERMINAL-REPLAY, T0-SHIP-MERGE-QUEUE, T0-PACKAGE-CONFIG-STOP, T0-INSTALL-SMOKE-INIT, the drafts T0-ORCH-LANE-CAP and T0-ORCH-AGREE-METRICS, and T0-BENCH-COMPARE-INPUTS (issue 1134), drafted with this card."
forbid:
  - network
  - credentials
  - "a change under src/"
  - "a change to an existing line of a test file"
  - "a change to bench/outcome/summary.json, bench/outcome/ingest.ts or a file under docs/reliability/"
  - "a test that reads real goal, usage or billing data: every state directory is built in a temporary directory"
non_goals:
  - "a file deleted before the read, a reconstructed observation, an extended experiment or a keep or retire decision: the view flags uncertainty for the owner"
  - "a change to `summary_cohort_guards` or the frozen `current` row of docs/reliability/rule-retirement.md"
  - "a path, a goal id or the error text in `summary_cohort_input`: the paths stay in `ingest_errors.jsonl`"
  - "an error row for a goal directory read without `--cohort`"
hygiene: "Issue 1131, fix cap 105 changed lines (36 implementation, 55 tests and fixtures, 14 docs and changelog). Design choices made here: (1) `problem` is the `StoreError` code of `readJson`, or `missing directory` as `ingestState` writes it; (2) the column names `goal_rows`, `read_errors` and `warning`, and the warning text; (3) a goals path that is a regular file now gives a `READ_FAILED` row and exit 0 where main exits 1; (4) only `.json` files are read, as the goal store lists them. Prototype on 0a248a92: 77 changed lines outside the card file (run.ts 23, 50-cohort.sql 7, README 6, outcome-cohort.test.ts 40, the fragment 1). Budget 97 is 125% of 77, rounded up. RED, Windows, Node 22.23.1, DuckDB 1.5.6: `node --test --test-name-pattern T0-COHORT-GOAL-ERRORS tests/surface/outcome-cohort.test.ts` exits 1, tests 3, fail 2, as items 1 and 2 state; item 3 passes. The DoD needs DuckDB (`DUCKDB_BIN`, else `duckdb` on PATH); without it items 1 to 3 skip and the DoD passes without them. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with `git grep -n` on the base); T0-EVALS-EXIT-LOAD (mutants run alone, in a copy with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test `cards impact` lists). Older: T0-OUTCOME-VIEW-LIST (every outcome-*.test.ts with DuckDB, skipped 0: item 5); T1-OUTCOME-INGEST (what an absent input directory becomes: R4, R5); T1-OUTCOME-ESCAPED and T1-OUTCOME-SUMMARY (each guard its own failing test: item 6)."
doc_sync: "bench/outcome/README.md, the `--cohort` bullet, the `ingest_errors` table row and the Cohort view section, is in this card's diff (R10). changelog.d/T0-COHORT-GOAL-ERRORS.md. No file under docs/ describes the cohort reader: docs/reliability/rule-retirement.md holds the keep rule and a frozen reading, and both stay."
---

# T0-COHORT-GOAL-ERRORS

Issue: 1131

## Deliverable
The owner can tell an empty cohort from one whose goal records could not be read. With `--cohort`, `run.ts` writes one `ingest_errors` row of source `cohort-goal` for each unreadable, malformed or invalid goal file, and for an absent or unlistable goals directory. It reads no lock or temporary file. `summary_cohort_input` prints, for example:

```json
{"view":"summary_cohort_input","rows":[{"goal_rows":1,"read_errors":1,"warning":"cohort membership is unknown for goal records that could not be read"}]}
```

## Context
The keep rule of docs/reliability/rule-retirement.md reports a missing observation as unknown. The cohort reader skips a goal file it cannot read, parse or validate, with no error row. A malformed `g-b.json` beside a valid goal gives exit 0 and one goal, and nothing names the skipped file. An unread goal has no `createdAt`, so its cohort cannot be inferred, and the view gives it none. The fix reuses the goal store's own listing and reader, so a lock or temporary file is not read and each failure has a store error code. The new view gives global counts and a fixed warning, and keeps paths in `ingest_errors.jsonl`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-cohort.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass with DuckDB present; on 0a248a92 items 1 and 2 fail as they state. Item 4 holds every existing test of the DoD files.

## PR summary

### What
`bench/outcome/run.ts --cohort` now records each goal file it cannot read, parse or validate. It writes one `ingest_errors` row of source `cohort-goal` for each such file, and one for an absent or unlistable goals directory. A new view `summary_cohort_input` prints the goal rows, the read errors and a warning. Before: a malformed `g-b.json` beside a valid goal gave exit 0 and one goal, and nothing named it. After: the same run prints `{"view":"summary_cohort_input","rows":[{"goal_rows":1,"read_errors":1,"warning":"cohort membership is unknown for goal records that could not be read"}]}`.

### Why / Intent
Issue 1131. The keep rule of `docs/reliability/rule-retirement.md` needs an unknown observation reported as unknown. An unread goal has no `createdAt`, so the owner could not tell a small cohort from an unread one. The view gives counts and a fixed warning only. The paths stay in `ingest_errors.jsonl`.

### How / Behaviour
The reader now uses the goal store's own `listJsonFiles` and `readJson`. So it reads only `.json` files and gets a store error code for each failure. The row `problem` is `READ_FAILED`, `MALFORMED_JSON`, `SCHEMA_VIOLATION` or `missing directory`. Read in this order: `bench/outcome/run.ts`, `bench/outcome/views/50-cohort.sql`, `tests/surface/outcome-cohort.test.ts`, `bench/outcome/README.md`.

### System impact
Only `--cohort` runs change. Runs without `--cohort` read no goal file and print no cohort view.
CLI/API/state compatibility: A goals path that is a regular file now gives a `READ_FAILED` row and exit 0. Before, the run exited 1 with `ENOTDIR`. No stored record changes.
Performance and resource lifetime: The run reads the same goal files as before, minus lock and temporary files. It starts no new process.
Concurrency and locking: The reader takes no lock, as before. A goal file removed between the listing and the read is not seen and gives no row.

### Security
Permissions and trust boundaries: Not applicable: the script reads the state directory it read before and writes only its output directory.
Untrusted input: Goal file text is parsed with `JSON.parse` and checked with the `Goal` schema. The view outputs no path, goal id or error text.
Secrets and personal data: Not applicable: no secret is read; the error rows hold file paths only.
Dependency changes: Not applicable: no package changes.

### Tests and review
Three new tests in `tests/surface/outcome-cohort.test.ts` run `run.ts` on state directories built in temporary directories. They cover malformed, invalid and unreadable goal files, absent, empty and unlistable goals directories, lock and temporary files, and a run without `--cohort`. A fourth test makes `goals` a link to itself, so stat fails with a code other than ENOENT; it gives `READ_FAILED`, not `missing directory`.
Failure cases: Each of ten mutants fails its named test, as the Attempt evidence lists.
Evidence and verification limits: The DoD ran on Windows with Node 22 and DuckDB present, `skipped 0`. The full suite and the build run in CI only.

### Risk
Low. The change is in a bench script and one view, and the existing view tests pass unchanged.
Failure and detection: A wrong row would show as a wrong `read_errors` count in `summary_cohort_input`.
Rollback and state recovery: Revert the commit. The script writes only its output directory, which the next run replaces.

### Ownership
Card T0-COHORT-GOAL-ERRORS, goal g-20261218200330-c230fb, issue 1131.

### Docs
`bench/outcome/README.md`: the `--cohort` bullet, the `ingest_errors` table row and the Cohort view section. `changelog.d/T0-COHORT-GOAL-ERRORS.md`.

## Attempt evidence

Base efe80d79 (origin/main). RED commit 515c4c6b: items 1 and 2 fail on `undefined` for the view and `[]` for the rows; item 3 passes; exit 1, tests 3, fail 2, skipped 0.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-COHORT-GOAL-ERRORS acceptance 1` in the DoD | pass |
| 2 | `T0-COHORT-GOAL-ERRORS acceptance 2` and the second item 2 test (a goals link to itself) in the DoD | pass |
| 3 | `T0-COHORT-GOAL-ERRORS acceptance 3` in the DoD | pass |
| 4 | the existing tests of the DoD files; `git diff origin/main...HEAD -U0 -- tests/` adds lines only | pass |
| 5 | DoD TAP, skipped 0; `node --test tests/surface/outcome-*.test.ts tests/surface/changelog-fragments.test.ts` with DuckDB | exit 0, tests 158, pass 158, fail 0, skipped 0 (on the repair) |
| 6 | mutant sweep below | each named item fails |
| 7 | README statements (a) to (c) and the fragment; `changelog-fragments.test.ts` in the DoD | pass |
| 8 | `npm run typecheck` in the DoD | pass |

R3 decision 2 (second pass on 4aaaa6d9) blocked: `existsSync` also returns false when stat fails for another reason, so such a goals path was `missing directory`, not `READ_FAILED` (R4). Repair: `statSync` with `throwIfNoEntry: false` gives `missing directory` only when there is no entry, and any other stat or listing failure gives `READ_FAILED`. Regression RED at 3b5bfa93: the new item 2 test got `missing directory`.

Mutant sweep on the repair (each alone, `node --test --test-name-pattern T0-COHORT-GOAL-ERRORS tests/surface/outcome-cohort.test.ts`, source restored after each):

| Mutant | Loosened form | Failed items |
|---|---|---|
| M1 | `readdirSync(goalsDir)` in place of `listJsonFiles` | 2 |
| M2 | `err.message` in place of `err.code` | 1 (the directory rows no longer read a `StoreError` code, so item 2 no longer applies) |
| M3 | `[]` for an absent directory | 2 |
| M4 | `[]` for a directory that cannot be listed | 2, 2 (link) |
| M10 | `missing directory` for a stat or listing failure, the form R3 decision 2 found | 2, 2 (link) |
| M5 | `goalFiles()` without the `--cohort` condition | 3 |
| M6 | view over every `ingest_errors` row | 1, 2, 2 (link) |
| M7 | warning when `count(*) >= 0` | 2 |
| M8 | `goal_rows` from `cohort_goals` | 2 |
| M9 | `Goal.partial()` | 1 |

Other guard: `goal ? row : []` after `readJson`, which returns undefined for a file removed after the listing. No test input reaches it without a race between the listing and the read (R10 (c), non-goal).
