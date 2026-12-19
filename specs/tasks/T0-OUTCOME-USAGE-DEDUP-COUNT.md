---
id: T0-OUTCOME-USAGE-DEDUP-COUNT
title: "`bench/outcome` marks at most n reviewer logs of a card and token count as `same_as_codex` when n Codex rows match them (issue 1207)"
status: todo
branch: T0-OUTCOME-USAGE-DEDUP-COUNT
worktree: D:\wt\AIDLC\T0-OUTCOME-USAGE-DEDUP-COUNT
allow_paths:
  - bench/outcome/views/20-cost.sql
  - bench/outcome/README.md
  - tests/surface/outcome-usage.test.ts
  - changelog.d/T0-OUTCOME-USAGE-DEDUP-COUNT.md
  - specs/tasks/T0-OUTCOME-USAGE-DEDUP-COUNT.md
dod_command: npm run typecheck && node --test tests/surface/outcome-usage.test.ts tests/surface/outcome-cohort.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN n `codex` rows of a card have `inputTokens` + `outputTokens` equal to T, `usage` shall set `same_as_codex` on min(n, k) of the k `review-log` rows of that card with `totalTokens` T, and on no other row.
  - R2. `usage` shall choose the R1 logs in the order `goalId`, `invocation`, `model`, `stage`, so the row order of `usage.jsonl` changes no summary view row.
  - R3. `usage` shall return each `usage_rows` row once, with the columns, column order and types it has on abc7afb2.
  - R4. The README and the SQL comment on `same_as_codex` shall state (a) that the match is a heuristic; (b) that n `codex` rows mark at most n logs of their card and count; (c) the R2 order.
  - R5. `changelog.d/T0-OUTCOME-USAGE-DEDUP-COUNT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/outcome-usage.test.ts`, new test `T0-OUTCOME-USAGE-DEDUP-COUNT acceptance 1`, skipped without DuckDB as the other view tests are. It runs 20-cost.sql over a hand-written `usage.jsonl`. Logs r1 and r2 of T0-A count 100 tokens; a1 of T0-B counts 100 and a2 of T0-A 99. A Claude Code row of T0-A has 70 input and 30 output. With 0, 1 and 2 Codex rows of T0-A at 70 and 30, the marked logs are none, r1, and r1 and r2, in the written order and reversed. RED on abc7afb2, exit 1: one Codex row marks r1 and r2. [R1] [R2] [dod arm 2]
  - 2. Same test, each case and order. `summary_unattributed` gives `review_log_same_as_codex` n requests and 100n tokens, and `unpriced` 4 logs and 399 tokens. `summary_usage_by_model_stage` gives the Claude Code row, n Codex rows of 100n tokens, and 4 - n unpriced logs of 399 - 100n tokens. At n = 1 one duplicate and one retained unpriced log of 100 tokens stand beside the session. [R1] [dod arm 2]
  - 3. Every existing test of the DoD files passes with no line changed. T1-OUTCOME-USAGE acceptance 8 keeps its two one-to-one matches across the model labels `gpt-5.6-sol` and `model-b`, and its unmatched 999-token log. [R1] [R3] [dod arm 2]
  - 4. The attempt evidence holds the DoD TAP with DuckDB present: item 1 runs, and `skipped 0`. [dod arm 2]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone, and item 1 or T1-OUTCOME-USAGE acceptance 8 fails. B1 bound `sessions > 0`, as the EXISTS was. B2 `log_rank < sessions`. B3 `log_rank <= sessions + 1`. O1 no ORDER BY. O2 `invocation DESC`. O4 no `invocation` key. P1 no `cardId` and P2 no `totalTokens` in the partition. S1 no card, S2 no token and S3 no `codex` predicate in the count. S4 cached tokens in the match. Reviewer rows: B4 (no `source` check on the marked row) and P3 (no `source` in the partition) pass, since only `review-log` rows carry `totalTokens` (bench/outcome/usage.ts:168). O3 (no `goalId` key) passes, since every fixture log is in goal g-a. [R1] [R2]
  - 6. Reviewer-verified against the diff: the README sentence at :108 and the SQL comment meet R4. The select list keeps R3: `* EXCLUDE` drops the two helper columns, and `same_as_codex` stays last. The fragment meets R5, and `tests/surface/changelog-fragments.test.ts` passes. [R3] [R4] [R5] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 35
tdd: true
diagnosis:
  root_cause: "`usage` marks a log with an unbounded EXISTS (bench/outcome/views/20-cost.sql:10 on abc7afb2), so one Codex row marks every log of its card and token count."
  same_class: "`git grep -n same_as_codex abc7afb2 -- bench/`: only 20-cost.sql:10 sets it. Five views of 20-cost.sql and 50-cohort.sql:29 and :32 read it. No other view matches logs to sessions."
sweep: "Base abc7afb2, lines read with `git grep -n`. The issue reviewed eb96133a. `git diff --stat eb96133a abc7afb2 -- bench/outcome tests/surface/outcome-usage.test.ts` is empty, so its cited lines hold. README :104 (a log without a matching Codex row is kept) stays true. bench/outcome/summary.json:535 is a frozen reading and stays. The four todo cards that list these paths (T1-ARMS-REPORT, T1-OUTCOME-GITHUB, T1-OUTCOME-LABELS, T1-OUTCOME-USAGE) are superseded. CI installs DuckDB 1.5.6 (.github/workflows/ci.yml:40)."
forbid:
  - network
  - credentials
  - "a change to bench/outcome/usage.ts, run.ts, ingest.ts, prices.json or summary.json"
  - "a test that reads real transcript, usage or billing data"
non_goals:
  - "a new identity field, such as a session id in the reviewer log, or a match by time, model or goal"
  - "a price for a reviewer-log row, or a rewrite of stored usage rows or of bench/outcome/summary.json"
  - "a change to the token match: it still compares uncached input plus output with `totalTokens`, so cached tokens stay out of it"
hygiene: "Prototype on abc7afb2: 28 changed lines outside the card file (20-cost.sql 5, outcome-usage.test.ts 20, README 2, fragment 1). Budget 35 is 125% of 28. Windows, Node 22.23.1, DuckDB 1.5.6. The DoD needs DuckDB (`DUCKDB_BIN`, else `duckdb` on PATH); without it the view tests skip, and a skipped run is no DoD receipt. DoD on the prototype: exit 0, check:tree 470 of 470, DoD tests 37 of 37, skipped 0. Every tests/surface/outcome-*.test.ts file: 160 of 160, skipped 0. Mutants: 12 of 15 failed item 1 or acceptance 8; B4, P3 and O3 passed, as item 5 states. On the local records of 2026-12-19 (101988 usage rows, 1692 logs) no card and count holds two logs. There the old and the new view mark the same 212 logs. Lessons checked: T0-CARD-SIZE-PATHS (lines read with git grep -n on the base); T1-RUNNER-SPLIT-ATTEMPT (every outcome test file run once); T0-EVAL-TRANSCRIPT-FIXTURES (the test reads view rows, not text)."
doc_sync: "bench/outcome/README.md:108, in this card's diff (R4). No file under docs/ names `same_as_codex`. changelog.d/T0-OUTCOME-USAGE-DEDUP-COUNT.md."
---

# T0-OUTCOME-USAGE-DEDUP-COUNT

Issue: 1207

## Deliverable
`node bench/outcome/run.ts` counts each Codex session as the duplicate of at most one reviewer log. A log beyond the number of matching sessions stays in the cost views as an unpriced request.

## Design
The match key stays the card and the token count. Each Codex row has one count, so the Codex rows of a key bound the marked logs of that key exactly. The view numbers the logs of each key by `goalId`, `invocation`, `model` and `stage`, nulls last. It marks the logs numbered up to the Codex row count of the key. Two logs equal in all four keys may exchange the mark. They differ at most in `durationMs`, which no view reads, so every summary view row stays the same.

The count keeps the predicate of abc7afb2 word for word. `SELECT * EXCLUDE` drops the two helper columns, so `usage` keeps its columns and their order.

## Shared hunks
The card of issue 1208 (triage id T0-OUTCOME-EMPTY-RATES) runs after this one and shares bench/outcome/README.md. This card changes only README line :108, the `same_as_codex` sentence. It leaves :64 and :174 to that card. It changes no line of 10-cards.sql, 30-github.sql, outcome-summary.test.ts or outcome-github.test.ts.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`, and this card counts its whole PR. The prototype has 28 lines outside the card file. The card is registered on main first, so the PR changes the card file by run records only. Run records and any R3 repair share the other 71 lines; recent card PRs wrote 38 to 73. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-usage.test.ts tests/surface/outcome-cohort.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass with DuckDB present and `skipped 0` (item 4), and so does the fragment test of item 6.

## PR summary
### What
`bench/outcome` marks at most n reviewer logs as `same_as_codex` when n Codex rows match their card and token count. Each further log stays in the cost views as an unpriced request.
### Why / Intent
Issue 1207: one Codex session marked every log of its card and count, so the views dropped real reviewer requests. A session id in the log was not taken: it is a non-goal.
### How / Behaviour
The `usage` view numbers the logs of each card and count by `goalId`, `invocation`, `model` and `stage`. It marks the logs numbered up to the Codex row count of that key.
### System impact
Only `bench/outcome/views/20-cost.sql` changes; `usage` keeps its columns and their order.
CLI/API/state compatibility: Not applicable: no command, option, exit code, key or stored record changes.
Performance and resource lifetime: one window function per DuckDB run; no new process or file.
Concurrency and locking: Not applicable: the views are read-only.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: the test uses hand-written rows, no real usage data.
Dependency changes: none.
### Tests and review
`outcome-usage.test.ts` adds acceptance 1: 0, 1 and 2 Codex rows mark none, r1, and r1 and r2, in both input orders.
Failure cases: a log of another card, a log of another count and a Claude Code row of the same count.
Evidence and verification limits: DoD exit 0 with DuckDB 1.5.6 on Windows, skipped 0. R3 reviews the candidate; CI runs the full suite.
### Risk
Low. The view marks fewer logs only where several logs share a card and count.
Failure and detection: a wrong mark shows in `summary_unattributed` as the `review_log_same_as_codex` count.
Rollback and state recovery: revert the commit; the views hold no state.
### Ownership
Card T0-OUTCOME-USAGE-DEDUP-COUNT, goal g-20261219113834-861ac9, issue 1207.
### Docs
`bench/outcome/README.md` line 108 and the SQL comment state the heuristic, the bound and the order. A changelog fragment states the change.

## Attempt evidence
RED on aedc5f78: acceptance 1 at n = 1 marks `[['r1'], ['r2']]`, expected `[['r1']]`.

| Item | Proof | Result |
|---|---|---|
| 1, 2 | outcome-usage.test.ts `T0-OUTCOME-USAGE-DEDUP-COUNT acceptance 1` | pass |
| 3 | DoD files, 37 tests, no existing line changed | pass |
| 4 | DoD TAP: pass 37, skipped 0, DuckDB 1.5.6 | pass |
| 5 | Mutant sweep below | pass |
| 6 | README :108, SQL comment, fragment test | for R3 |
| 7 | `npm run typecheck` exit 0 | pass |

Guard sweep, each mutant alone against acceptance 1 and T1-OUTCOME-USAGE acceptance 8 (control passes both):
- B1, B2, B3, O1, O2, O4, P1, P2, S1, S2, S3 fail acceptance 1; B2, B3, S2 and S4 fail acceptance 8.
- B4 and P3 pass, equivalent: only `review-log` rows carry `totalTokens` (bench/outcome/usage.ts:168). O3 passes, not caught: every fixture log is in goal g-a (item 5).
