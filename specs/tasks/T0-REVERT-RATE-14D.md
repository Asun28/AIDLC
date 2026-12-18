---
id: T0-REVERT-RATE-14D
title: "`bench/outcome/run.ts` adds the view `summary_reverts_14d` in `views/35-reverts.sql`: per UTC merge week, the base pull requests of `card_merge` whose 14-day window closed by the run time, the pending ones, the mature ones without a merge sha, the mature ones reverted 0 to 336 h after the merge, and the revert rate, withheld after a failed pull request or revert log read (issue 1133)"
status: merged
branch: T0-REVERT-RATE-14D
worktree: D:\wt\AIDLC\T0-REVERT-RATE-14D
allow_paths:
  - bench/outcome/views/35-reverts.sql
  - bench/outcome/run.ts
  - bench/outcome/README.md
  - tests/surface/outcome-github.test.ts
  - changelog.d/T0-REVERT-RATE-14D.md
  - specs/tasks/T0-REVERT-RATE-14D.md
dod_command: npm run typecheck && node --test tests/surface/outcome-github.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `run.ts` runs without `--no-github`, it shall write `revert_window.jsonl` in `--out` before DuckDB starts. The file holds one row, `cutoff` then `base`. `cutoff` is the `ranAt` of the run, which `--summary` writes. `base` is the `base` of the `aidlc.config.json` that the GitHub tables read.
  - R2. The stderr row counts and the `tables` of a `--summary` file shall not name `revert_window`. WHEN `run.ts` runs with `--no-github`, it shall write no `revert_window.jsonl` and shall not run `views/35-reverts.sql`.
  - R3. `bench/outcome/views/35-reverts.sql` shall define the view `revert_window` over `revert_window.jsonl` with the explicit columns `cutoff` and `base`, and the view `summary_reverts_14d`. `run.ts` shall pass the cutoff and the base to DuckDB through that file only, never in SQL text.
  - R4. `summary_reverts_14d` shall count each pull request once that `card_merge` names and whose `prs.baseRef` equals `base`, whatever the number of cards that name it. It shall give one row per UTC week of `mergedAt` that holds such a pull request, `week` the Monday as `summary_escaped` gives it, ordered by `week`.
  - R5. A pull request shall be mature WHEN its `mergedAt` plus 336 h is at or before `cutoff`, and pending otherwise. A mature pull request without a `mergeCommitSha` is unknown. A mature one with a `mergeCommitSha` is reverted WHEN a `reverts` row names that sha with a `date` 0 to 336 h after `mergedAt`, both ends included, however many rows do.
  - R6. Each row shall hold, in this order and no other column, `week`, `mature_prs`, `pending_prs`, `unknown_prs` (mature and unknown), `reverted_prs` (mature and reverted), `reads_complete` and `revert_rate`.
  - R7. `reads_complete` shall be false WHEN `github_errors` holds a row of the pull request read or of the revert log read. These rows have the `command` `gh api`, a `gh api` command whose endpoint holds `/pulls?`, a `git rev-parse` command, or a `git log` command that holds ` --first-parent `. A row of any other command shall leave it true.
  - R8. `revert_rate` shall be `reverted_prs` / (`mature_prs` - `unknown_prs`). IF that denominator is 0 or `reads_complete` is false, THEN `revert_rate` shall be null.
  - R9. `views/30-github.sql` with `summary_escaped` and `accepted_changes`, every other existing view, `github.ts`, `ingest.ts`, `bench/outcome/summary.json`, `bench/outcome/escaped.json` and the files under docs/reliability/ shall stay as on main. No new `gh` or git call shall be made.
  - R10. `bench/outcome/README.md` shall state (a) in the `--no-github` bullet, `revert_window.jsonl` and `views/35-reverts.sql`; (b) in a new section `Revert rate (views/35-reverts.sql)` after the GitHub views, R1, the no-count rule of R2, and R4 to R8; (c) in that section, that a revert whose message has no `This reverts commit` line is not observed, so the rate is a lower bound.
  - R11. `changelog.d/T0-REVERT-RATE-14D.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/outcome-github.test.ts`, new test `T0-REVERT-RATE-14D acceptance 1`, skipped without a DuckDB binary as the other view tests are. A new helper `reverts14d` writes the tables with `writeTables` and `revert_window.jsonl` in a temporary directory. It runs `10-cards.sql`, `30-github.sql` and `35-reverts.sql` with the session zone Asia/Tokyo and returns the view rows. Fixture `JANUARY`: pull requests 1 and 2 merged 2026-01-04 at 10:00Z and 23:00Z (a Monday in Tokyo), pull request 3 on 2026-01-18, cards T1-A and T1-B both naming 1, and two revert commits of the merge sha of 1, on January 7 and 8. Cutoff 2026-01-20T00:00:00.000Z, base `main`. The rows are `2025-12-29` (2, 0, 0, 1, true, 0.5) and `2026-01-12` (0, 1, 0, 0, true, null), with the keys in the order of R6. RED on efd4ddd5, exit 1: ENOENT for `bench/outcome/views/35-reverts.sql`. [R4] [R5] [R6] [R8] [dod arm 2]
  - 2. Same file, new test `T0-REVERT-RATE-14D acceptance 2`, skipped as item 1. Cutoff 2026-02-01T00:00:00.000Z. Pull request 15 merged 2026-01-01 without a merge sha. Pull requests 10 to 14 merged 2026-01-05T00:00:00Z: 10 reverted at exactly +336 h, 11 at +336 h and 1 s, 12 without a merge sha, 13 into `release` and reverted a day later, 14 with a revert dated 1 s before the merge. Pull request 16 merged 2026-01-18T00:00:00Z, exactly 336 h before the cutoff. Pull request 17 merged 1 s later and was reverted on 2026-01-20. Pull request 18 merged 2026-01-19 without a merge sha. The rows are `2025-12-29` (1, 0, 1, 0, true, null), `2026-01-05` (4, 0, 1, 1, true, 1/3), `2026-01-12` (1, 1, 0, 0, true, 0) and `2026-01-19` (0, 1, 0, 0, true, null). RED on efd4ddd5, exit 1: ENOENT as item 1. [R4] [R5] [R8] [dod arm 2]
  - 3. Same file, new test `T0-REVERT-RATE-14D acceptance 3`, skipped as item 1. `JANUARY` with one `github_errors` row, one command per run. The pull request read of `gh api --paginate --slurp`, the bare `gh api`, `git rev-parse --verify --end-of-options main^{commit}` and the first-parent `git log` each give the rows of item 1 with `reads_complete` false and `revert_rate` null. A check-runs call, `git rev-list`, `git show`, a branch-commit `git log` and the bare `git log` each give the rows of item 1 unchanged. RED on efd4ddd5, exit 1: ENOENT as item 1. [R7] [R8] [dod arm 2]
  - 4. Same file, new test `T0-REVERT-RATE-14D acceptance 4`, skipped as item 1. `run.ts` runs over the existing four-card fixture with `--summary`. It exits 0. `revert_window.jsonl` is the one line `{"cutoff":<ranAt of the summary>,"base":"main"}`. The `tables` of the summary have no `revert_window` key, and stderr does not name it. With `--no-github` and a DuckDB binary that does not exist, the run exits 2 and writes no `revert_window.jsonl`. RED on efd4ddd5, exit 1: ENOENT reading `revert_window.jsonl`. [R1] [R2] [dod arm 2]
  - 5. `GITHUB_VIEWS` (tests/surface/outcome-github.test.ts:532) gains `summary_reverts_14d`. `T1-OUTCOME-GITHUB-2 acceptance 12` then expects the view in its two runs with GitHub and not in its `--no-github` run. RED on efd4ddd5, exit 1: the message `the views of 10-cards.sql and 30-github.sql, none of 20-cost.sql`, and the actual list lacks `summary_reverts_14d`. [R2] [R3] [dod arm 2]
  - 6. The existing tests pass unchanged. `T1-OUTCOME-ESCAPED acceptance 2` and `R8` run `30-github.sql` with no `revert_window.jsonl`, and `summary_escaped` keeps their rows. The only existing test line that changes is `GITHUB_VIEWS`. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/` and with an empty `git diff origin/main...HEAD -- bench/outcome/views/30-github.sql bench/outcome/github.ts bench/outcome/ingest.ts`. [R9] [dod arm 2]
  - 7. The attempt evidence holds the TAP of the DoD run with DuckDB present, items 1 to 5 run and `skipped 0`. It also holds one run of every `tests/surface/outcome-*.test.ts` file with DuckDB present, `fail 0` and `skipped 0`. [R3] [R9]
  - 8. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named item fails. M1 no DISTINCT: items 1 and 3. M2 an upper bound of 337 h: item 2. M3 no lower bound: item 2. M4 mature by `<` the cutoff: item 2. M5 no base filter: item 2. M6 unknown pull requests in the denominator: item 2. M7 reverted counted when pending: item 2. M8 unknown counted when pending: item 2. M9 the week in the session zone: items 1 and 3. M10 `reads_complete` always true: item 3. M11 to M13 the pulls, bare `gh api` or `git rev-parse` match dropped: item 3. M14 any `git log`: item 3. M15 any `gh api`: item 3. M16 the rate not withheld: item 3. M17 the window written with `--no-github`: item 4. M18 `35-reverts.sql` run with `--no-github`: item 5. M19 the window by `daysAfter`: item 2. M20 a cutoff read after `ranAt`: item 4. M21 the window counted as a table: item 4. O1 no ORDER BY and O2 `week DESC`: items 1 to 3. [R1] [R2] [R4] [R5] [R7] [R8]
  - 9. Reviewer-verified against the diff: `run.ts` puts no base, time or other value into SQL text (R3); the README makes statements (a) to (c) of R10; and the fragment states the deliverable in one line. `tests/surface/changelog-fragments.test.ts` passes. [R3] [R10] [R11] [dod arm 2]
  - 10. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-SECOND-PASS-FOLLOWUP
budget: 130
tdd: true
sweep: "Base: origin/main efd4ddd5. The prototype ran on efd4ddd5. Lines read with `git grep -n` on the base. The issue reviewed 34684061; its lines moved by at most one. `summary_escaped` (bench/outcome/views/30-github.sql:113-125) counts a revert in the week of the revert, and `notReverted` (:54) reads `daysAfter <= 14` with no maturity rule, as bench/outcome/README.md:169 states. The gap reproduced on the base over the issue fixture: `summary_escaped` gives (merged, reverts) of (2, 0), (0, 1) and (1, 0), `accepted_changes` gives `notReverted` true for the pull request two days old, and no view gives a rate. `ranAt` is set once at bench/outcome/run.ts:37. The revert reader is bench/outcome/github.ts:180-203, and the matching line is :190. Why a new view file: DuckDB binds a view at CREATE, and a `read_json` of an absent file fails it. A `revert_window` view in 30-github.sql would fail every GitHub view, `summary_escaped` included, wherever the file is absent, as in T1-OUTCOME-ESCAPED acceptance 2 and R8 (tests/surface/outcome-github.test.ts:560, :619). Adding `revert_window` to `GITHUB_COLUMNS` instead would fail T1-OUTCOME-SUMMARY acceptance 1 (tests/surface/outcome-summary.test.ts:71), which compares the frozen summary.json tables with those keys. `aidlc cards impact` lists tests/surface/outcome-baseline, outcome-github, outcome-history, outcome-ingest and outcome-summary for these paths, and no open card. Prototype: the DoD passed, exit 0 (check:tree 470 of 470; DoD tests 24 of 24, skipped 0), and M1 to M21, O1 and O2 each failed their named item. Every tests/surface/outcome-*.test.ts passed in the prototype with DuckDB 1.5.6: 158 of 158, skipped 0. Overlap: bench/outcome/README.md and tests/surface/outcome-github.test.ts are in the allow_paths of the draft T0-SECOND-PASS-FOLLOWUP (issue 1143), which changes the view list at :556; this card depends on it. T0-SHIP-MERGE-QUEUE, T0-BENCH-COMPARE-INPUTS, T0-ORCH-AGREE-METRICS, T0-REPAIR-FORMS-RETIRE and T0-BOUNDS-RULING-TIME (issue 1132, drafted with this card) hold no path of this card."
forbid:
  - network
  - credentials
  - "a change under src/"
  - "a change to bench/outcome/views/30-github.sql, github.ts, ingest.ts, summary.json or escaped.json, or to a file under docs/reliability/"
  - "a new gh or git call"
  - "a change to an existing line of a test file other than `GITHUB_VIEWS`"
  - "a test that reads the real clock, a real goal or real GitHub data: the view tests use fixed ISO timestamps and item 4 compares with the ranAt of its own run"
non_goals:
  - "a revert made without a `This reverts commit` line, a new revert detector or a GitHub call"
  - "a release gate or a threshold on the rate"
  - "a change to `notReverted`, `accepted_changes` or `summary_escaped`"
  - "a rate per card, a rate for pull requests no card names, or a rate over pending pull requests"
  - "a flag when the pull request read fails so completely that no pull request is left: the view then has no row"
hygiene: "Issue 1133, fix cap 130 changed lines (55 implementation, 61 tests and fixtures, 14 docs and changelog). Design choices taken from the issue: the view name, `ranAt` as the fixed UTC cutoff, the base passed as data, one count per base pull request of `card_merge`, UTC merge weeks, 0 to 336 h on `mergedAt` and the revert `date`, and a rate over mature known pull requests. Choices made here: (1) the view is in a new file `views/35-reverts.sql`, not in `30-github.sql` as the issue proposes, for the reason in the sweep; (2) `revert_window.jsonl` is counted with no table, so summary.json keeps its key set; (3) the column names `mature_prs`, `pending_prs`, `unknown_prs`, `reverted_prs`, `reads_complete` and `revert_rate`; (4) unknown means mature without a merge sha, and a pending pull request without one is pending; (5) `reads_complete` matches the `command` text of `github_errors` for the two reads of R7, and an ancestry or date failure, which only `daysAfter` uses, leaves it true. Prototype on efd4ddd5: 109 changed lines outside the card file (35-reverts.sql 22, run.ts 9, README 11, outcome-github.test.ts 66, the fragment 1). Budget 130 is the issue's fix cap. 125% of 109 would be 137; the orchestrator lowered the budget to the cap at registration. RED, Windows, Node 22.23.1, DuckDB 1.5.6: `node --test --test-name-pattern \"T0-REVERT-RATE-14D|T1-OUTCOME-GITHUB-2 acceptance 12\" tests/surface/outcome-github.test.ts` exits 1, tests 5, fail 5, skipped 0, as items 1 to 5 state. The DoD needs DuckDB (`DUCKDB_BIN`, else `duckdb` on PATH); without it items 1 to 5 skip and the DoD passes without them. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with `git grep -n` on the base); T1-RUNNER-SPLIT-ATTEMPT (run every test file that `cards impact` lists: item 7). Older: T0-OUTCOME-VIEW-LIST (a new view breaks the exact view lists; every outcome-*.test.ts with DuckDB, skipped 0: items 5 and 7); T1-OUTCOME-ESCAPED (each guard of a SQL filter its own failing test, a strict inequality against an equal value included: items 2 and 8); T0-OUTCOME-WEEKLY (sweep each ORDER BY key: item 8); T1-OUTCOME-LABELS-2 (a missing input is unknown, not zero: R5, R8)."
doc_sync: "bench/outcome/README.md, the `--no-github` bullet and a new section `Revert rate (views/35-reverts.sql)`, is in this card's diff (R10). changelog.d/T0-REVERT-RATE-14D.md. No file under docs/ describes the outcome views: docs/reliability/baseline.md holds frozen readings of summary.json and stays."
---

# T0-REVERT-RATE-14D

Issue: 1133

## Deliverable
The owner can see whether shipping more changes also raises the share that gets reverted. `node bench/outcome/run.ts` prints the view `summary_reverts_14d`: per UTC merge week, the base pull requests whose 14-day window closed by the run time, and the share of them reverted in that window. For the issue fixture read at 2026-01-20:

```json
{"view":"summary_reverts_14d","rows":[{"week":"2025-12-29","mature_prs":2,"pending_prs":0,"unknown_prs":0,"reverted_prs":1,"reads_complete":true,"revert_rate":0.5},{"week":"2026-01-12","mature_prs":0,"pending_prs":1,"unknown_prs":0,"reverted_prs":0,"reads_complete":true,"revert_rate":null}]}
```

## Context
Weekly revert counts cannot give a rate. `summary_escaped` counts a revert in the week of the revert, so a week can hold reverts and no merges. `notReverted` is true for a merge younger than 14 days, whose window is still open. The new view counts each base pull request of `card_merge` once, in the week of its merge. Only pull requests whose 336 h window closed by the run time enter the rate, and a revert counts when its commit date is 0 to 336 h after the merge. `run.ts` writes the run time and the base to `revert_window.jsonl`, so the view reads them as data and the tests set them. A failed pull request or revert log read withholds the rate, since the missing rows could change it.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-github.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 pass with DuckDB present; on efd4ddd5 they fail as each states. Item 6 holds every existing test of the DoD files.

## Attempt evidence
- Base: origin/main f3c36058, which holds T0-SECOND-PASS-FOLLOWUP (PR 1180). Rechecked there: `GITHUB_VIEWS` is still tests/surface/outcome-github.test.ts:532, and the acceptance 12 message `the views of 10-cards.sql and 30-github.sql, none of 20-cost.sql` is :541.
- RED on f3c36058 with the new tests and the `GITHUB_VIEWS` line only: `node --test --test-name-pattern "T0-REVERT-RATE-14D|T1-OUTCOME-GITHUB-2 acceptance 12" tests/surface/outcome-github.test.ts` exits 1, tests 5, fail 5, skipped 0. Items 1 to 3 fail on ENOENT for `bench/outcome/views/35-reverts.sql`, item 4 on ENOENT for `revert_window.jsonl`, item 5 on the acceptance 12 message with `summary_reverts_14d` missing.
- DoD, Windows, Node 22, DuckDB on PATH: `npm run typecheck && node --test tests/surface/outcome-github.test.ts tests/surface/changelog-fragments.test.ts` exits 0. check:tree tests 470, pass 470, skipped 0. DoD tests 24, pass 24, fail 0, skipped 0.
- Every `tests/surface/outcome-*.test.ts` with DuckDB present: tests 159, pass 159, fail 0, skipped 0.
- Diff outside the card file: 111 changed lines (35-reverts.sql 22, run.ts 9, README 12, outcome-github.test.ts 66, the fragment 1), budget 130.

Guard sweep (acceptance 8). Each mutant ran alone against its named items, and the file was restored after it.

| Mutant | Loosened form | Item that failed |
|---|---|---|
| M1 | no DISTINCT | 1, 3 |
| M2 | upper bound 337 h | 2 |
| M3 | no lower bound | 2 |
| M4 | mature by `<` the cutoff | 2 |
| M5 | no base filter | 2 |
| M6 | unknown in the denominator | 2 |
| M7 | reverted counted when pending | 2 |
| M8 | unknown counted when pending | 2 |
| M9 | week in the session zone | 1, 3 |
| M10 | `reads_complete` always true | 3 |
| M11 to M13 | the `/pulls?`, bare `gh api` or `git rev-parse` match dropped | 3 |
| M14 | any `git log` | 3 |
| M15 | any `gh api` | 3 |
| M16 | rate not withheld | 3 |
| M17 | window written with `--no-github` | 4 |
| M18 | `35-reverts.sql` run with `--no-github` | 5 |
| M19 | window by `daysAfter` | 2 |
| M20 | cutoff read after `ranAt` | 4 |
| M21 | window counted on the stderr line; window counted in the summary `tables` (two mutants) | 4, 4 |
| O1 | no ORDER BY | 1, 3; 2 in 5 of 6 runs |
| O2 | `week DESC` | 1, 2, 3 |

O1 note: without ORDER BY, DuckDB returns the groups in an order that changes between runs. Items 1 and 3 failed in the sweep run. Item 2 passed once in the sweep and failed in 5 of 6 repeat runs. No test can require a failure in every run, since the order without ORDER BY is not fixed.
