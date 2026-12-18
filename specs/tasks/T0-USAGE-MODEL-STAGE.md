---
id: T0-USAGE-MODEL-STAGE
title: "`bench/outcome` adds the view `summary_usage_by_model_stage`: rows, tokens by kind, one-hour cache writes, list-price cost and unpriced rows per source, model and stage, unattributed rows included (issue 1137)"
status: merged
branch: T0-USAGE-MODEL-STAGE
worktree: D:\wt\AIDLC\T0-USAGE-MODEL-STAGE
allow_paths:
  - bench/outcome/views/20-cost.sql
  - bench/outcome/README.md
  - tests/surface/outcome-usage.test.ts
  - tests/surface/outcome-github.test.ts
  - changelog.d/T0-USAGE-MODEL-STAGE.md
  - specs/tasks/T0-USAGE-MODEL-STAGE.md
dod_command: npm run typecheck && node --test tests/surface/outcome-usage.test.ts tests/surface/outcome-github.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `bench/outcome/views/20-cost.sql` shall define the view `summary_usage_by_model_stage`. It reads `usage` directly and leaves out the rows with `same_as_codex`. It holds one row per (`source`, `model`, `stage`), rows with `stage` `unattributed` included, ordered by `source`, `model` and `stage`.
  - R2. Each row of `summary_usage_by_model_stage` shall hold, in this order and no other column, `source`, `model`, `stage`, `rows` (the row count), `tokens`, `inputTokens`, `outputTokens`, `cacheReadTokens`, `cacheWriteTokens` and `cacheWrite1hTokens` (each the sum of that column), `cost_usd` (the sum of `costUsd`) and `unpriced_rows` (the rows with no `costUsd`).
  - R3. IF no row of a group carries a token count or a `costUsd`, THEN that sum shall be null; a count that the rows carry as 0 shall be 0.
  - R4. The `tokens` of a row shall count each `cacheWrite1hTokens` token once, as a part of `cacheWriteTokens`.
  - R5. WHEN `run.ts` runs with `--no-usage`, it shall print no `summary_usage_by_model_stage`. The existing views, `usage.ts`, `prices.json`, `run.ts`, `bench/outcome/summary.json` and the files under `docs/reliability/` shall stay as on main.
  - R6. The Cost views section of `bench/outcome/README.md` shall state (a) the view, its keys and its columns; (b) that a token count is null when no row of the group carries it and 0 when the rows carry 0; (c) that `cacheWrite1hTokens` is a part of `cacheWriteTokens` and is not added to `tokens` again; (d) that a `codex` row is a whole session with its final totals, not one request; and (e) that the view outputs no session id, card id or path. Its sentence on the views that leave `same_as_codex` rows out shall count five views.
  - R7. `changelog.d/T0-USAGE-MODEL-STAGE.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/outcome-usage.test.ts`, new assertions in the existing test `T1-OUTCOME-USAGE acceptance 8, 10 and 11`, after its `summary_unattributed` assertion, under a comment `T0-USAGE-MODEL-STAGE acceptance 1`. They run over the existing fixture and are skipped without a DuckDB binary with that test. The view gives six rows, in this order, with `cost_usd` rounded to 9 decimals. Each row lists `rows`, `tokens`, input, output, cache read, cache write, one-hour write, `cost_usd`, `unpriced_rows`. (claude-code, claude-opus-5-5, coordinate): 2, 715, 300, 15, 300, 100, 40, 0.00218, 0. (claude-code, claude-opus-5-5, implement): 1, 840, 200, 40, 600, 0, 0, 0.00172, 0. (claude-code, claude-opus-5-5, unattributed): 1, 105, 20, 5, 60, 20, 0, 0.000292, 0. (claude-code, model-zero, coordinate): 1, 0, 0, 0, 0, 0, 0, null, 1. (codex, gpt-5.6-sol, review): 2, 1504, 500, 80, 900, 24, null, 0.00408, 0. (review-log, model-b, review): 1, 999, null, null, null, null, null, null, 1. The sums of `rows` and `tokens` are 8 and 4163: the ten rows less the two `same_as_codex` logs, 4743 less 580 tokens. RED on 0b76e9d3, exit 1: deepStrictEqual gets `undefined` for the view. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. `tests/surface/outcome-github.test.ts`: `COST_VIEWS` (:533) gains `summary_usage_by_model_stage`. T1-OUTCOME-GITHUB-2 acceptance 12 then expects the view in its run with neither flag and in neither `--no-usage` run. RED on 0b76e9d3, exit 1: the message `the views of the four files`, and the actual list lacks `summary_usage_by_model_stage`. [R1] [R5] [dod arm 2]
  - 3. The existing assertions pass unchanged: the `--no-usage` view list of outcome-usage.test.ts (:320), the two `--no-usage` runs of outcome-github acceptance 12, and the assertions on `summary_cost_by_stage`, `summary_superseded_spend`, `summary_cache_share`, `summary_cost_per_card` and `summary_unattributed`. The only existing test line that changes is `COST_VIEWS`. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R5] [dod arm 2]
  - 4. The attempt evidence holds the TAP of the DoD run with DuckDB present, the tests of items 1 and 2 run and `skipped 0`. It also holds one run of every `tests/surface/outcome-*.test.ts` file with DuckDB present, `fail 0` and `skipped 0`. [R1] [R5]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone, and item 1 fails. M1 keeps the `same_as_codex` rows. M2 gives a missing input count as 0 (`coalesce`). M3 adds `cacheWrite1hTokens` to `tokens` again. M4 leaves the `unattributed` rows out. M5 gives `cost_usd` 0 for a group with no price. M6 gives a missing one-hour count as 0. O1 and O2 drop `source` or `model` from the ORDER BY. O3 to O5 reverse one key each. O6 drops the ORDER BY. Reviewer row: dropping `stage` from the ORDER BY failed item 1 in 2 of 3 runs, since DuckDB returns groups in hash order. The reviewer checks that key in the SQL text. [R1] [R3] [R4]
  - 6. Reviewer-verified against the diff: the README makes statements (a) to (e) of R6 and counts five views, and the fragment states the deliverable in one line. `tests/surface/changelog-fragments.test.ts` passes. [R6] [R7] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-COHORT-USAGE-COVERAGE
budget: 32
tdd: true
sweep: "Base: origin/main 2e71186d. The prototype ran on 0b76e9d3, and the commits between change no path of this card. Lines read with `git grep -n` on the base. The gap on the base: `summary_cost_by_stage` (bench/outcome/views/20-cost.sql:20-25) groups by card group and stage, and a card in both groups counts twice. `summary_cache_share` (:34-37) groups by source and model, with no stage. `summary_unattributed` (:52-59) gives one global `unattributed` row, with no source or model. No view outputs `cacheWrite1hTokens`. In the fixture, no view gives the 105 tokens and $0.000292 of the unattributed Opus row by model. Readers of the view list: run.ts prints every `summary_*` view; exact lists are in tests/surface/outcome-usage.test.ts:320 (`--no-usage`, unchanged), tests/surface/outcome-github.test.ts:533 (`COST_VIEWS`, item 2) and tests/surface/outcome-summary.test.ts:73-76. The last reads the committed bench/outcome/summary.json, which this card does not regenerate, so it passes unchanged. Prototype: the DoD passed, exit 0 (check:tree 470 of 470, card tests 30 of 30, skipped 0), every tests/surface/outcome-*.test.ts passed 149 of 149 with skipped 0, and M1 to M6 and O1 to O6 each failed item 1. `aidlc cards impact` lists no test file for these paths, since the tests read the views by a joined path, and lists only T0-COHORT-USAGE-COVERAGE (issue 1138) on bench/outcome/README.md; this card depends on it. The open cards T0-EVAL-PARTIAL-TRIAL, T0-EVAL-SUITE-QUOTA, T0-ORCH-BRIEF, T0-ARC-REPAIR-CARDS, T0-CI-RERUN-ATTEMPT, T0-HEALTH-SAMPLE-WINDOW, T0-RELEASE-TERMINAL-REPLAY, T0-SHIP-MERGE-QUEUE and T0-INIT-CI-DEPENDENCY hold no path of this card."
forbid:
  - network
  - credentials
  - "a change under src/"
  - "a change to bench/outcome/usage.ts, run.ts, ingest.ts, prices.json or summary.json, or to a file under docs/reliability/"
  - "a change to an existing view definition of bench/outcome/views/"
  - "a change to an existing line of a test file other than `COST_VIEWS` of tests/surface/outcome-github.test.ts"
non_goals:
  - "the existing views: the overlapping card groups of `summary_cost_by_stage`, `summary_cache_share` and the global row of `summary_unattributed` stay as they are"
  - "pricing, attribution rules and the usage readers"
  - "the frozen values: the 51.08% token share and the $1,479.04 cohort cost of docs/reliability/rule-retirement.md:81-82, docs/reliability/baseline.md and bench/outcome/summary.json are not regenerated"
  - "subscription quota: `cost_usd` stays a list-price estimate"
  - "a breakdown per card, goal or session, and splitting a Codex session into requests"
hygiene: "Issue 1137, fix cap 95 changed lines (SQL 20, fixtures and tests 54, docs and changelog 21). Design choices taken from the issue: the view name and file, `usage` read directly without `same_as_codex`, the three keys with `unattributed` included, the columns and their order, and the ORDER BY. Choices made here: the row count is named `rows` and the unpriced count `unpriced_rows`, not `requests`, because a Codex row is a whole session; the cost is named `cost_usd` as in the other cost views; the token columns keep the names of `usage`. Prototype on 0b76e9d3: 25 changed lines outside the card file (20-cost.sql 10, outcome-usage.test.ts 9, outcome-github.test.ts 2, README 3, fragment 1). Budget 32 is 125% of 25, rounded up. RED, Windows, Node 22.23.1, DuckDB 1.5.6: `node --test --test-name-pattern \"T1-OUTCOME-USAGE acceptance 8\" tests/surface/outcome-usage.test.ts` exits 1, fail 1, skipped 0; deepStrictEqual gets `undefined` for the view. `node --test --test-name-pattern \"T1-OUTCOME-GITHUB-2 acceptance 12\" tests/surface/outcome-github.test.ts` exits 1, fail 1; `the views of the four files` lacks `summary_usage_by_model_stage`. The DoD needs DuckDB (`DUCKDB_BIN`, else `duckdb` on PATH); without it the view tests skip and the DoD passes without them. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test that `cards impact` lists). Older: T0-OUTCOME-VIEW-LIST (a new view breaks exact view lists; run every outcome-*.test.ts with DuckDB, skipped 0: items 2 and 4); T0-OUTCOME-WEEKLY (sweep each ORDER BY key by removal and by reversal: item 5); T1-OUTCOME-LABELS-2 (a missing counter is not zero: R3); T1-OUTCOME-SUMMARY (a guard with no test is a reviewer row: item 5)."
doc_sync: "bench/outcome/README.md, Cost views section, is in this card's diff (R6). changelog.d/T0-USAGE-MODEL-STAGE.md. No file under docs/ lists the cost views: docs/reliability/rule-retirement.md:81-82 and docs/reliability/baseline.md:11-13 are frozen readings and stay."
---

# T0-USAGE-MODEL-STAGE

Issue: 1137

## Deliverable
`node bench/outcome/run.ts` prints the view `summary_usage_by_model_stage`. It gives rows, tokens by kind, one-hour cache writes, list-price cost and unpriced rows per source, model and stage, with the unattributed rows in their own groups.

## Context
To choose where to test a cheaper model, the owner needs spend per model and stage. The cost views do not give it. `summary_cost_by_stage` groups by merged or superseded cards, and these groups overlap. `summary_cache_share` has no stage. `summary_unattributed` gives one row for every unattributed request, so it hides which sources and models make it up. The recorded 51.08% is a token share over the whole extract, and the $1,479.04 subtotal is one cohort; neither measures subscription quota. The new view reads `usage` once and groups it by source, model and stage. A sum stays null where no row carries the count, so a missing count stays apart from an observed zero.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-usage.test.ts tests/surface/outcome-github.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass with DuckDB present; on 0b76e9d3 they fail as each states. Item 3 holds every existing test of the DoD files.

## PR summary

### What
`bench/outcome` adds the view `summary_usage_by_model_stage`. It gives rows, tokens by kind, one-hour cache writes, list-price cost and unpriced rows per source, model and stage.

### Why / Intent
The owner needs spend per model and stage to choose where to test a cheaper model. No existing cost view gives it (issue 1137).

### How / Behaviour
The view reads `usage` once and leaves out the rows with `same_as_codex`. It groups by source, model and stage, unattributed rows included. A sum is null when no row of the group carries the count.

### System impact
`run.ts` prints one more `summary_*` view. A run with `--no-usage` prints no new view. The existing views stay as on main.

### Security
The view outputs no session id, card id or path. The tests read only fixtures.

### Tests and review
`outcome-usage.test.ts` checks the six rows of the fixture. `outcome-github.test.ts` adds the view to its cost view list. Twelve SQL mutants each fail the new assertions.

### Risk
Low. The change adds one view and touches no source under `src/`.

### Ownership
Benchmark outcome tooling, `bench/outcome/`.

### Docs
The Cost views section of `bench/outcome/README.md` states the view, its null rule, the one-hour write rule and the Codex row meaning. `changelog.d/T0-USAGE-MODEL-STAGE.md` records the change.

## Attempt evidence

RED on 917f89fd (Windows, Node 22, DuckDB on PATH): `node --test --test-name-pattern "T1-OUTCOME-USAGE acceptance 8" tests/surface/outcome-usage.test.ts` fail 1, skipped 0, actual `undefined`. `node --test --test-name-pattern "T1-OUTCOME-GITHUB-2 acceptance 12" tests/surface/outcome-github.test.ts` fail 1, message `the views of the four files`.

| Item | Proof | Result |
|---|---|---|
| 1 | DoD, test `T1-OUTCOME-USAGE acceptance 8, 10 and 11` with DuckDB | pass, skipped 0 |
| 2 | DoD, test `T1-OUTCOME-GITHUB-2 acceptance 12` with DuckDB | pass, skipped 0 |
| 3 | `git diff origin/main...HEAD -U0 -- tests/`: one changed line (`COST_VIEWS`), four added lines | reviewer row |
| 4 | DoD TAP below; `node --test tests/surface/outcome-*.test.ts` | DoD exit 0, tests 30, pass 30, fail 0, skipped 0; outcome-*.test.ts exit 0, tests 150, pass 150, fail 0, skipped 0 |
| 5 | Mutants in `git archive` copies, each alone, item 1 test only | M1 to M6 and O1 to O6 each exit 1, fail 1, skipped 0; each diff names the mutated column or key; `stage` in the ORDER BY is a reviewer row |
| 6 | README diff: statements (a) to (e) in the new bullet, "The five views below other than `summary_unattributed`"; `changelog-fragments.test.ts` in the DoD | pass |
| 7 | `npm run typecheck` in the DoD | clean, DoD exit 0 |

Guard sweep: `WHERE NOT same_as_codex` (M1), no `coalesce` on each sum (M2, M5, M6), `tokens` not adding `cacheWrite1hTokens` (M3), `unattributed` kept (M4), ORDER BY keys (O1 to O6). The README sentence and the SQL comment now count five views that leave `same_as_codex` rows out.
