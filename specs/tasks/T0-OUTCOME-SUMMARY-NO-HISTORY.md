---
id: T0-OUTCOME-SUMMARY-NO-HISTORY
title: "The run.ts spawns of the outcome-summary test pass --no-history, so its acceptance 2 passes with a DuckDB binary after T1-OUTCOME-HISTORY"
status: merged
branch: T0-OUTCOME-SUMMARY-NO-HISTORY
worktree: D:\wt\AIDLC\T0-OUTCOME-SUMMARY-NO-HISTORY
allow_paths:
  - tests/surface/outcome-summary.test.ts
  - specs/tasks/T0-OUTCOME-SUMMARY-NO-HISTORY.md
dod_command: npm run typecheck && node --test tests/surface/outcome-summary.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each `bench/outcome/run.ts` spawn of `runOutcome` in `tests/surface/outcome-summary.test.ts` shall pass `--no-history` after `--no-github`, so the test reads no git history of its checkout.
  - R2. The doc comment of `runOutcome` shall state (a) that the spawn passes `--no-history` with `--no-usage` and `--no-github`.
  - R3. The change shall leave every assertion and every other line of the test file as on the base.
acceptance:
  - 1. With a DuckDB binary on PATH, "T1-OUTCOME-SUMMARY acceptance 2" passes: seven ingest tables (`:100`), five card views (`:102`), four views in the failing run (`:116`). RED at the base: it fails at `:100` on the five history tables. [R1] [dod arm 2]
  - 2. Acceptance 1 and 3 of the same file pass, with and without a DuckDB binary. [R1] [R3] [dod arm 2]
  - 3. The test file differs from the base only in the spawn arguments and the doc comment of `runOutcome` (reviewer-verified against the diff). [R2] [R3]
  - 4. The attempt evidence records `duckdb --version`, the DoD output with `# skipped 0`, and the complete RED TAP output of the base run. [R1] [dod arm 2]
  - 5. The typecheck, with `npm run check:tree`, is clean. [R1] [dod arm 1]
depends_on: [T1-OUTCOME-HISTORY]
budget: 160
tdd: true
diagnosis:
  root_cause: "T1-OUTCOME-HISTORY turns the history stage of `run.ts` on by default. `runOutcome` (`outcome-summary.test.ts:47-50` at fef87a92) passes `--no-usage --no-github` only, so acceptance 2 gets five history tables and three history views."
  same_class: "T1-OUTCOME-HISTORY (PR 806, c5d6cfa3) adds `--no-history` to the `run.ts` spawns of outcome-ingest and outcome-usage and to the default spawn of outcome-github. Its intended exceptions: the outcome-github run with every stage on (T1-OUTCOME-GITHUB-2 acceptance 12) and the spawns of outcome-history. No other test spawns `run.ts`."
sweep: "Before T1-OUTCOME-HISTORY (fef87a92), `run.ts` refused `--no-history` and the file passed. Main c77bfc4f, DuckDB v1.5.6: outcome-summary.test.ts gives 2 pass, 1 fail, 0 skipped (acceptance 2 at `:100`). The file is unchanged since fef87a92, so the cited lines hold."
forbid: [network, "a change under bench/"]
non_goals:
  - "CI running the DuckDB tests (issue 734): without DuckDB, acceptance 2 skips and the DoD passes without it."
  - "a regenerated `bench/outcome/summary.json` and its table list (`:71`) and view list (`:73-76`); the committed file holds no history table, so acceptance 1 passes."
  - "a summary test with the history stage on; T1-OUTCOME-HISTORY acceptance 6 and 10 cover that stage."
hygiene: "Checked against the ten newest lessons of docs/LESSONS.md (T1-ORCH-SELECT to T0-DONE-GOAL-TERMINAL). Applied: the complete RED TAP output (T0-LABELS-GPT-62-SOL, T0-SWEEP3-METHODS), TEMP and TMP outside the user profile for that run (T0-SHIP-SKIPRED-DECLARED), main's literal expected lists (T0-DONE-GOAL-TERMINAL); and T0-OUTCOME-VIEW-LIST: DuckDB on PATH, `# skipped 0`. The base is the RED. Budget: 4 test lines, this card, and the RED receipt."
doc_sync: none
---

# T0-OUTCOME-SUMMARY-NO-HISTORY

## Deliverable
`node --test tests/surface/outcome-summary.test.ts` passes with DuckDB on PATH after T1-OUTCOME-HISTORY merges. `runOutcome` passes `--no-history`, as the ingest, usage and GitHub tests do.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-summary.test.ts
```
- Expected exit code: 0
- Assertion: with DuckDB on PATH, 3 tests pass and `# skipped 0`. Without DuckDB, acceptance 2 skips with `no duckdb binary`, so the evidence run needs the binary.
