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

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22, base origin/main cf8341f7. Effort: medium, as the directive gave. `duckdb --version` gives `v1.5.6 (Variegata) 069cc9f9b5`, on PATH.

| Item | Proof | Result |
|---|---|---|
| 1 | "T1-OUTCOME-SUMMARY acceptance 2" in the DoD run with DuckDB on PATH: `ok 2`. RED on the base cf8341f7: `not ok 2` at `outcome-summary.test.ts:100:10`, with the five history tables `rulings`, `ruling_set`, `repeat_blocks`, `finding_fixes` and `history_errors` | pass |
| 2 | Acceptance 1 and 3: `ok 1` and `ok 3` in the DoD run with DuckDB. Without DuckDB (PATH with no DuckDB directory): `ok 1`, `ok 2 # SKIP no duckdb binary`, `ok 3`, `# pass 2`, `# fail 0`, `# skipped 1` | pass |
| 3 | `git diff cf8341f7 -- tests/surface/outcome-summary.test.ts`: 2 lines changed, the doc comment of `runOutcome` and its `spawnSync` argument list, each adding `--no-history` | reviewer |
| 4 | This section: the `duckdb --version` line above, the DoD lines below with `# skipped 0`, and the complete RED TAP output below | pass |
| 5 | `npm run typecheck` (tsc, then `npm run check:tree`): exit 0, `# tests 204`, `# pass 204`, `# fail 0` | pass |

Budget: 4 changed lines in the test file (2 added, 2 deleted) and this card file.

DoD (the card's `dod_command`, exit 0, DuckDB on PATH). Summary lines; the first block is the `check:tree` run of the typecheck, the second the card's test file:

```text
ok 1 - T1-OUTCOME-SUMMARY acceptance 1: bench/outcome/summary.json holds the commit, the run time, the row count of every table and every summary view of one full run
ok 2 - T1-OUTCOME-SUMMARY acceptance 2: run.ts --summary writes the document after every view has run, and a view that fails after others printed leaves an existing summary as it was
ok 3 - T1-OUTCOME-SUMMARY acceptance 3: a DuckDB binary that cannot be started leaves an existing summary as it was, and either refusal writes neither a summary nor a table
# tests 204
# pass 204
# fail 0
# skipped 0
# tests 3
# pass 3
# fail 0
# skipped 0
```

### Guard sweep

| Guard | Loosened form | Test that failed |
|---|---|---|
| `--no-history` in the `runOutcome` spawn | removed (the base) | "T1-OUTCOME-SUMMARY acceptance 2" at `:100`, the RED below |

### RED

Base cf8341f7, the test file unchanged, DuckDB v1.5.6 on PATH, TEMP and TMP set to `D:\tmp\aidlc-red`. Command `node --test tests/surface/outcome-summary.test.ts`, exit 1, complete output:

```text
TAP version 13
# Subtest: T1-OUTCOME-SUMMARY acceptance 1: bench/outcome/summary.json holds the commit, the run time, the row count of every table and every summary view of one full run
ok 1 - T1-OUTCOME-SUMMARY acceptance 1: bench/outcome/summary.json holds the commit, the run time, the row count of every table and every summary view of one full run
  ---
  duration_ms: 6.0687
  type: 'test'
  ...
# Subtest: T1-OUTCOME-SUMMARY acceptance 2: run.ts --summary writes the document after every view has run, and a view that fails after others printed leaves an existing summary as it was
not ok 2 - T1-OUTCOME-SUMMARY acceptance 2: run.ts --summary writes the document after every view has run, and a view that fails after others printed leaves an existing summary as it was
  ---
  duration_ms: 1974.8709
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-OUTCOME-SUMMARY-NO-HISTORY\\tests\\surface\\outcome-summary.test.ts:90:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    ... Skipped lines
    
      [
        [
          'cards',
          1
        ],
    ...
        ],
    +   [
    +     'rulings',
    +     33
    +   ],
    +   [
    +     'ruling_set',
    +     33
    +   ],
    +   [
    +     'repeat_blocks',
    +     0
    +   ],
    +   [
    +     'finding_fixes',
    +     0
    +   ],
    +   [
    +     'history_errors',
    +     0
    +   ]
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0: 'cards'
      1: 1
    1:
      0: 'card_runs'
      1: 1
    2:
      0: 'review_decisions'
      1: 0
    3:
      0: 'findings'
      1: 0
    4:
      0: 'state_spans'
      1: 0
    5:
      0: 'attempts'
      1: 0
    6:
      0: 'ingest_errors'
      1: 0
  actual:
    0:
      0: 'cards'
      1: 1
    1:
      0: 'card_runs'
      1: 1
    2:
      0: 'review_decisions'
      1: 0
    3:
      0: 'findings'
      1: 0
    4:
      0: 'state_spans'
      1: 0
    5:
      0: 'attempts'
      1: 0
    6:
      0: 'ingest_errors'
      1: 0
    7:
      0: 'rulings'
      1: 33
    8:
      0: 'ruling_set'
      1: 33
    9:
      0: 'repeat_blocks'
      1: 0
    10:
      0: 'finding_fixes'
      1: 0
    11:
      0: 'history_errors'
      1: 0
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-OUTCOME-SUMMARY-NO-HISTORY/tests/surface/outcome-summary.test.ts:100:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: T1-OUTCOME-SUMMARY acceptance 3: a DuckDB binary that cannot be started leaves an existing summary as it was, and either refusal writes neither a summary nor a table
ok 3 - T1-OUTCOME-SUMMARY acceptance 3: a DuckDB binary that cannot be started leaves an existing summary as it was, and either refusal writes neither a summary nor a table
  ---
  duration_ms: 2925.6961
  type: 'test'
  ...
1..3
# tests 3
# suites 0
# pass 2
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 5625.8598
```

## PR summary

### What
The outcome-summary test now starts `bench/outcome/run.ts` with `--no-history`. Its acceptance 2 passes again when a DuckDB binary is on PATH.

### Why / Intent
T1-OUTCOME-HISTORY (PR 806) turned the history stage of `run.ts` on by default. The test then got five history tables and failed at line 100. Issue 802 reports it. The ingest, usage and GitHub tests already pass `--no-history`, so this test follows them.

### How / Behaviour
`runOutcome` adds `--no-history` after `--no-usage` and `--no-github`. Its doc comment names the new flag. No assertion changes.

### System impact
Only the test changes. No command, option, exit code, configuration key or stored record changes.
CLI/API/state compatibility: Not applicable: no product code changes.
Performance and resource lifetime: the test no longer runs the history stage, which reads the git history of its checkout.
Concurrency and locking: Not applicable: no lock or shared state changes.

### Security
The change adds one fixed flag to a test spawn.
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input.
Secrets and personal data: none reach logs or records. The RED was run with TEMP and TMP outside the user profile.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/outcome-summary.test.ts` changes in its spawn arguments only.
Failure cases: at the base, acceptance 2 fails at line 100 on the history tables; the card holds that complete RED output.
Evidence and verification limits: the DoD passes with DuckDB v1.5.6 on Windows 11, 3 pass and 0 skipped. CI has no DuckDB binary, so it skips acceptance 2 (issue 734).

### Risk
Low. The change adds one flag to a test.
Failure and detection: a wrong flag makes `run.ts` exit 2, and acceptance 2 and 3 fail on the status.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-OUTCOME-SUMMARY-NO-HISTORY, goal g-20261206043311-6a50cc, issue 802.

### Docs
Not applicable: the change touches a test only, and the card sets `doc_sync: none`.
