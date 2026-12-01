---
id: T0-OUTCOME-VIEW-LIST
title: "The view lists of the GitHub and usage outcome tests hold summary_review_by_week, which run.ts prints since T0-OUTCOME-WEEKLY"
status: merged
branch: T0-OUTCOME-VIEW-LIST
worktree: D:\wt\AIDLC\T0-OUTCOME-VIEW-LIST
allow_paths:
  - tests/surface/outcome-github.test.ts
  - tests/surface/outcome-usage.test.ts
  - specs/tasks/T0-OUTCOME-VIEW-LIST.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/outcome-github.test.ts tests/surface/outcome-usage.test.ts tests/surface/outcome-ingest.test.ts tests/surface/outcome-summary.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The exact lists of printed card views at `tests/surface/outcome-github.test.ts:481` (the `--no-github` run of "acceptance 6, 9 and 10"), `:531` (`CARD_VIEWS`, read at `:541`, `:547`, `:555`) and `tests/surface/outcome-usage.test.ts:319` (the `--no-usage` run) shall hold `summary_review_by_week` after `summary_lead_time` and before `summary_review_convergence`, the order `bench/outcome/run.ts:79` prints (`ORDER BY view_name`), as `tests/surface/outcome-ingest.test.ts:162` and `tests/surface/outcome-summary.test.ts:102` do.
  - R2. The change shall touch nothing else: `bench/outcome/` stays as on main, since the view is intended (T0-OUTCOME-WEEKLY R2 and acceptance 3, `bench/outcome/README.md:63`), and no assertion of the two files is removed, skipped or loosened.
acceptance:
  - 1. `outcome-github.test.ts`, with DuckDB on PATH: "T1-OUTCOME-GITHUB acceptance 6, 9 and 10" (`:423`) and "T1-OUTCOME-GITHUB-2 acceptance 12" (`:535`) pass, the second through all three of its view assertions. RED on main: each fails on an actual list with the extra `summary_review_by_week` (`:481`, `:541`). [R1] [dod arm 3]
  - 2. `outcome-usage.test.ts`, with DuckDB on PATH: "T1-OUTCOME-USAGE acceptance 8, 10 and 11" (`:253`) passes. RED on main: it fails at `:319` the same way. [R1] [dod arm 3]
  - 3. `git diff origin/main...HEAD --stat` lists only the two test files and this card; in `git diff origin/main...HEAD -U0 --word-diff -- tests` each of the three changed lines adds `'summary_review_by_week', ` and nothing else (reviewer-verified). [R2]
  - 4. The DoD run in the attempt evidence was made with `duckdb --version` recorded and each of the four test files, run alone, prints `# skipped 0`; `outcome-ingest.test.ts` and `outcome-summary.test.ts` pass with no line changed. [R1] [R2] [dod arm 3]
  - 5. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 80
tdd: true
diagnosis:
  root_cause: "T0-OUTCOME-WEEKLY (PR 727, merge 42677992) added the view `summary_review_by_week` (`bench/outcome/views/10-cards.sql:39`); `run.ts:79` prints every `summary_` view, so a run with `--no-github --no-usage` prints five card views. Three exact lists in tests still hold four (R1). That card's sweep named only `outcome-ingest.test.ts` and `outcome-summary.test.ts`, its DoD ran neither of the two files here, and CI skips their DuckDB tests: no workflow installs DuckDB or sets `DUCKDB_BIN` (`outcome-github.test.ts:420`, `outcome-usage.test.ts:251`), and CI run 46682475242 on a8f0f9bb skipped all three tests with `no duckdb binary`."
  same_class: "`git grep -n \"summary_\" -- tests` at 11244e99 matches only `tests/surface/outcome-*`. Lists of view names: `outcome-ingest.test.ts:162` and `outcome-summary.test.ts:102`, `:116` already hold the view; `outcome-github.test.ts:532-533` match `30-github.sql` and `20-cost.sql`; `outcome-summary.test.ts:73-76` lists the views of the committed `bench/outcome/summary.json`, which has no `summary_review_by_week` and passes until that file is regenerated, when the list must gain it. `outcome-baseline.test.ts:100-108` names JSON paths of that file; `outcome-first-decision.test.ts` and `outcome-weekly.test.ts` query one view each."
sweep: "Main 11244e99, DuckDB v1.5.6, Node 22.23.1: `node --test tests/surface/outcome-github.test.ts tests/surface/outcome-usage.test.ts` gives 26 tests, 23 pass, 3 fail (tests 9, 12, 26), each on the extra `summary_review_by_week`. `git grep -n -i duckdb -- .github`: no match."
forbid: [network, "a change under bench/"]
non_goals:
  - "CI running the DuckDB tests: CI lacks a DuckDB binary (no workflow step installs it or sets `DUCKDB_BIN`), so every DuckDB test skips there; a follow-up issue"
  - "a regenerated `bench/outcome/summary.json` and the list at `outcome-summary.test.ts:73-76`"
  - "one shared constant of the card views for the test files"
hygiene: "Budget 80 counts this card file too: 48 lines at drafting, 6 changed test lines, the rest for attempt evidence. RED receipt: the three tests at the base, exit 1 (`<base sha>:1`); the base is the RED, so no test-only commit precedes the fix. The DoD needs DuckDB on PATH, else these tests skip and the DoD passes without them. DoD on main 11244e99, DuckDB on PATH: 295 s wall, exit 1 at arm 3 (39 tests, 36 pass, 3 fail, 0 skipped), the three RED tests above."
doc_sync: none
---

# T0-OUTCOME-VIEW-LIST

## Deliverable
`node --test tests/surface/outcome-github.test.ts tests/surface/outcome-usage.test.ts` passes again with DuckDB on PATH: three expected lists of printed card views gain `summary_review_by_week`, the view T0-OUTCOME-WEEKLY added.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/outcome-github.test.ts tests/surface/outcome-usage.test.ts tests/surface/outcome-ingest.test.ts tests/surface/outcome-summary.test.ts
```
- Expected exit code: 0

## PR summary
### What
Three expected lists of printed card views in two outcome tests now hold `summary_review_by_week`.
### Why / Intent
T0-OUTCOME-WEEKLY added that view, so `run.ts` prints five card views. With DuckDB on PATH, three tests failed on the old four-view lists.
### How / Behaviour
Each list gains the view between `summary_lead_time` and `summary_review_convergence`. This is the name order that `run.ts` prints.
### System impact
Only test expectations change. `bench/outcome/` and all product code stay as on main.
### Security
No change to secrets, permissions, network access or input handling.
### Tests and review
With DuckDB v1.5.6 on PATH, the three tests fail on the base and pass after the change, with 0 skipped. R3 reviews the candidate.
### Risk
Low. CI has no DuckDB binary and skips these tests, so a local run with DuckDB is the only proof.
### Ownership
The outcome benchmark tests, owned by the aidlc maintainers.
### Docs
No docs change. The view is already documented in `bench/outcome/README.md`.

## Attempt evidence
Attempt 1. RED at base b0e4c5c1 (unchanged tree), GREEN on the working tree with the fix, each file run alone, `duckdb --version`: `v1.5.6 (Variegata) 069cc9f9b5`.

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/outcome-github.test.ts` | RED: tests 9, 12 fail on the extra `summary_review_by_week`; GREEN 16/16 |
| 2 | `node --test tests/surface/outcome-usage.test.ts` | RED: test 10 fails the same way; GREEN 10/10 |
| 3 | `git diff --numstat` and `-U0 --word-diff -- tests` | 2 test files, 3 lines each `{+'summary_review_by_week',+}` only |
| 4 | each of the four files alone | `# skipped 0` in all four; ingest and summary unchanged, pass |
| 5 | `npm run typecheck`, `npm run check:tree` | exit 0, exit 0 |
| Guard sweep | none: the change adds no guard, only three expected list literals | n/a |

```
RED outcome-github exit 1: # tests 16 # pass 14 # fail 2 # skipped 0 # duration_ms 212845.3819
RED outcome-usage exit 1: # tests 10 # pass 9 # fail 1 # skipped 0 # duration_ms 8013.4952
GREEN typecheck exit=0; check:tree exit=0
GREEN outcome-github exit=0: # tests 16 # pass 16 # fail 0 # skipped 0 # duration_ms 215277.4942
GREEN outcome-usage exit=0: # tests 10 # pass 10 # fail 0 # skipped 0 # duration_ms 3565.4741
GREEN outcome-ingest exit=0: # tests 10 # pass 10 # fail 0 # skipped 0 # duration_ms 4531.5871
GREEN outcome-summary exit=0: # tests 3 # pass 3 # fail 0 # skipped 0 # duration_ms 3852.881
$ git diff --numstat -- tests
2	2	tests/surface/outcome-github.test.ts
1	1	tests/surface/outcome-usage.test.ts
```
