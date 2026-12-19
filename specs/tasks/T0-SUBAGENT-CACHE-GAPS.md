---
id: T0-SUBAGENT-CACHE-GAPS
title: "`bench/outcome` adds the view `summary_subagent_cache_gaps`: Claude Code subagent requests and their cache-read, cache-write and one-hour write tokens per model and gap band, the gap being the seconds since the request before it of the same session, agent and model (issue 1144)"
status: merged
branch: T0-SUBAGENT-CACHE-GAPS
worktree: D:\wt\AIDLC\T0-SUBAGENT-CACHE-GAPS
allow_paths:
  - bench/outcome/views/20-cost.sql
  - bench/outcome/README.md
  - tests/surface/outcome-usage.test.ts
  - tests/surface/outcome-github.test.ts
  - changelog.d/T0-SUBAGENT-CACHE-GAPS.md
  - specs/tasks/T0-SUBAGENT-CACHE-GAPS.md
dod_command: npm run typecheck && node --test tests/surface/outcome-usage.test.ts tests/surface/outcome-github.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `bench/outcome/views/20-cost.sql` shall define the view `summary_subagent_cache_gaps` over the `usage` rows with `source` `claude-code` and an `agentId`, and over no other row.
  - R2. IF a row has no `sessionId`, or its `ts` is not a valid time that ends in `Z` or a numeric offset, THEN the view shall place it in the band `unorderable`.
  - R3. The gap of every other row shall be the seconds from the `ts` of the latest earlier such row with the same `sessionId`, `agentId` and `model` to its own `ts`, both read as instants with their offsets.
  - R4. The view shall place a row with no earlier such row in `first`, a gap below 300 in `<300`, a gap from 300 to below 3600 in `300-<3600`, and a gap of 3600 or more in `>=3600`.
  - R5. The view shall give one row per `model` and band that holds a request, ordered by `model` and then `first`, `<300`, `300-<3600`, `>=3600`, `unorderable`, with the columns `model`, `gap_band`, `requests`, `cacheReadTokens`, `cacheWriteTokens` and `cacheWrite1hTokens`, in that order and no other.
  - R6. `requests` shall count the rows of the group, and each token column shall sum that column of `usage`, so a one-hour write token counts once, as a part of `cacheWriteTokens`.
  - R7. WHEN `run.ts` runs with `--no-usage`, it shall print no `summary_subagent_cache_gaps`. The existing views, `usage.ts`, `run.ts`, `prices.json`, `bench/outcome/summary.json`, both Claude settings files and the review defaults shall stay as on main.
  - R8. The Cost views section of `bench/outcome/README.md` shall state (a) the view, its keys, its columns and that the gap is in seconds; (b) the gap and the five bands of R2 to R4; (c) that `cacheWrite1hTokens` is a part of `cacheWriteTokens`; (d) that the view outputs no session id, agent id, time or path; (e) that a gap does not prove a cache eviction, a reuse of the prefix, an R3 wait or a recoverable quota hold; and (f) that `usage.ts` reads a missing one-hour count as 0, so a 0 alone does not show the cache lifetime. Its sentence on the views that leave `same_as_codex` rows out shall count six views, as the comment at `20-cost.sql:9` shall.
  - R9. `changelog.d/T0-SUBAGENT-CACHE-GAPS.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/outcome-usage.test.ts`, new assertions in the existing test `T1-OUTCOME-USAGE acceptance 8, 10 and 11`, after its line 320, under a comment `T0-SUBAGENT-CACHE-GAPS acceptance 1`, skipped without DuckDB with that test. A second run adds a Claude directory of subagent requests on 2026-01-06. Agent g1 of session s9, its lines out of time order, asks at 00:00:00, 00:04:59, 00:09:59 (written `02:09:59.000+02:00`), 01:09:58 and 02:09:58, gaps of 299, 300, 3599 and 3600 s. It also asks on `claude-sonnet-5-5` at 00:05:09, once with `ts` `not-a-time` and once at `00:20:00.000` with no offset. Agent g2 of s9 asks at 00:01:40, agent g1 of session s8 at 00:02:00, and agent g3 has no `sessionId`. Request a1 and the main-thread and Codex rows of the first directory run too. The view gives, as `requests`, `cacheReadTokens`, `cacheWriteTokens`, `cacheWrite1hTokens`: (opus, `first`) 4, 1627, 10270, 20; (opus, `<300`) 1, 4, 40, 0; (opus, `300-<3600`) 2, 24, 240, 80; (opus, `>=3600`) 1, 32, 320, 320; (opus, `unorderable`) 3, 896, 8960, 2560; (sonnet, `first`) 1, 64, 640, 0. Its four sums equal those of the rows with an `agentId` in the `usage.jsonl` of that run. RED on b9357179, exit 1: deepStrictEqual gets `[]` for the view. [R1] [R2] [R3] [R4] [R5] [R6] [dod arm 2]
  - 2. `tests/surface/outcome-github.test.ts`: `COST_VIEWS` (:533) gains `summary_subagent_cache_gaps`. T1-OUTCOME-GITHUB-2 acceptance 12 then expects the view in its run with neither flag and in neither `--no-usage` run. RED on b9357179, exit 1: the message `the views of the four files`, and the actual list lacks the view. [R1] [R7] [dod arm 2]
  - 3. The existing assertions pass unchanged: the `--no-usage` view list of outcome-usage.test.ts (:324), the two `--no-usage` runs of outcome-github acceptance 12, and every view assertion of acceptance 8. The only existing test line that changes is `COST_VIEWS`. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R7] [dod arm 2]
  - 4. The attempt evidence holds the TAP of the DoD run with DuckDB present, the tests of items 1 and 2 run and `skipped 0`. It also holds one run of every `tests/surface/outcome-*.test.ts` file with DuckDB present, `fail 0` and `skipped 0`. [R1] [R7]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone, and item 1 fails. G1 main-thread rows kept. G3 to G5 no `model`, `agentId` or `sessionId` in the partition. G6 no offset check. G7 no `sessionId` check. G8 `ts` cast to TIMESTAMP, offset dropped. G9 file order. B1 to B4 each band boundary moved by one second or `<` made `<=`. S1 one-hour writes added to `cacheWriteTokens` again. O1 bands in text order. O2 no `model` order. O3 and O4 each order key reversed. O5 no ORDER BY. Reviewer row: G2, no `source` filter, passes, since no other source carries an `agentId`; the reviewer checks the filter in the SQL text. [R1] [R2] [R3] [R4] [R5] [R6]
  - 6. Reviewer-verified against the diff: the README makes statements (a) to (f) of R8 and counts six views, the SQL comment counts six, and the fragment states the deliverable in one line. `tests/surface/changelog-fragments.test.ts` passes. [R8] [R9] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on:
  - T0-SECOND-PASS-FOLLOWUP
  - T0-REVERT-RATE-14D
budget: 55
tdd: true
sweep: "Base: origin/main 06d260d4. The prototype ran on b9357179; no path of this card changed between them, and the prototype patch applies on d69ae659. Lines read with `git grep -n` on the base. The issue reviewed 34684061; its lines hold: `summary_cache_share` (bench/outcome/views/20-cost.sql:32-37) averages per source and model, and the Claude usage fields are read at bench/outcome/usage.ts:86-118. `agentId` comes from the file name `agent-<id>.jsonl` (:92), and a missing `ephemeral_1h_input_tokens` gives 0 (:117). DuckDB reads a time without an offset in the local time zone (Pacific/Auckland on the prototype machine), so R2 makes it `unorderable`. run.ts prints every `summary_*` view (:131) and leaves 20-cost.sql out under `--no-usage` (:127), so run.ts does not change. Exact view lists: outcome-usage.test.ts:324 (`--no-usage`, unchanged) and outcome-github.test.ts:533 (`COST_VIEWS`, item 2); outcome-summary.test.ts reads the committed summary.json, which this card does not regenerate. Overlap: T0-SECOND-PASS-FOLLOWUP (todo) holds bench/outcome/README.md and outcome-github.test.ts and edits its line 556. T0-REVERT-RATE-14D (todo, which depends on it) holds both files and edits `GITHUB_VIEWS` at :532, next to `COST_VIEWS`. This card depends on both. T0-REPAIR-FORMS-RETIRE, T0-BOUNDS-RULING-TIME and T0-GLOB-PREFIX-OVERLAP hold no path of this card."
forbid:
  - network
  - credentials
  - "a change under src/, or to bench/outcome/usage.ts, run.ts, ingest.ts, prices.json or summary.json"
  - "a test that reads real transcript, usage or billing data: every log is a fixture in a temporary directory"
non_goals:
  - "a live comparison of cache lifetimes, or any change to the Claude settings files, prices, the stored usage format or the review defaults: the issue asks for a separate experiment"
  - "Codex and main-thread rows, and a breakdown per session, agent, card or stage"
  - "a cost column: list prices stay in `summary_usage_by_model_stage`"
  - "an order among requests with the same instant: their gap is 0, so each is `<300`"
hygiene: "Issue 1144, fix cap 135 changed lines (SQL 40, fixtures and tests 69, docs and changelog 26). No code defect, so no diagnosis. Design choices taken from the issue: the view name and file, Claude Code rows with an `agentId`, the partition keys, timestamp order with offsets, the bands at 300 and 3,600 s, `first` and unorderable rows kept apart, and one-hour writes inside total writes. Choices made here: (1) the band `300-<3600` uses an ASCII hyphen where the issue writes an en dash, since every file of bench/outcome is ASCII; (2) a `ts` without `Z` or an offset is `unorderable` (R2); (3) the column names `gap_band` and `requests`, since each Claude Code row is one request. Prototype on b9357179: 44 changed lines outside the card file (20-cost.sql 16, outcome-usage.test.ts 22, outcome-github.test.ts 2, README 3, fragment 1). Budget 55 is 125% of 44, rounded up. RED, Windows, Node 22.23.1, DuckDB 1.5.6: `node --test --test-name-pattern \"T1-OUTCOME-USAGE acceptance 8\" tests/surface/outcome-usage.test.ts` exits 1, fail 1, skipped 0; deepStrictEqual gets `[]`. `node --test --test-name-pattern \"T1-OUTCOME-GITHUB-2 acceptance 12\" tests/surface/outcome-github.test.ts` exits 1, fail 1; `the views of the four files` lacks the view. On the prototype the DoD passed, exit 0 (check:tree 470 of 470, DoD tests 30 of 30, skipped 0), and every tests/surface/outcome-*.test.ts file gave 154 tests, 0 fail, 0 skipped. `aidlc cards impact` lists no test file, since the tests read the views by a joined path. Each mutant of item 5 failed item 1, and G2 passed as stated. The DoD needs DuckDB (`DUCKDB_BIN`, else `duckdb` on PATH); without it the view tests skip, and a skipped run is no DoD receipt. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T1-RUNNER-SPLIT-ATTEMPT (run every outcome test file, item 4). Older: T0-OUTCOME-VIEW-LIST (a new view breaks exact view lists: items 2 and 4); T0-OUTCOME-WEEKLY (each ORDER BY key removed and reversed: O1 to O5); T1-OUTCOME-SUMMARY (G2 is a reviewer row); T0-EVALS-EXIT-LOAD (mutants in a copy with a node_modules junction)."
doc_sync: "bench/outcome/README.md, Cost views section, is in this card's diff (R8). changelog.d/T0-SUBAGENT-CACHE-GAPS.md. No file under docs/ lists the cost views; docs/reliability/ holds frozen readings and stays."
---

# T0-SUBAGENT-CACHE-GAPS

Issue: 1144

## Deliverable
`node bench/outcome/run.ts` prints the view `summary_subagent_cache_gaps`. It gives, per model and gap band, the Claude Code subagent requests and their summed cache-read, cache-write and one-hour write tokens. For example:

```json
{"view":"summary_subagent_cache_gaps","rows":[{"model":"claude-opus-5-5","gap_band":"300-<3600","requests":2,"cacheReadTokens":24,"cacheWriteTokens":240,"cacheWrite1hTokens":80}]}
```

The same rows go into the `views` of a `--summary` file. A run with `--no-usage` prints no such line.

## Context
Claude Code gives the main conversation and other requests separate cache lifetimes, and a longer lifetime can cost more to write. `summary_cache_share` averages every request per source and model, so it cannot show how many writes follow a gap where a longer lifetime might matter. The new view reads the `usage` rows of subagents only. It orders the requests of each session, agent and model by instant and measures each gap in seconds. A row that cannot be ordered stays in its own band. The view outputs only model, band, counts and token sums. A gap is a lead, not a proof of eviction or of the lifetime used.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-usage.test.ts tests/surface/outcome-github.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass with DuckDB present; on b9357179 they fail as each states. Item 3 holds every existing test of the DoD files.

## PR summary

### What
`bench/outcome/run.ts` prints a new view, `summary_subagent_cache_gaps`. It counts Claude Code subagent requests and cache tokens per model and gap band.

### Why / Intent
Issue 1144 asks how many subagent cache writes follow a long gap. `summary_cache_share` averages all requests and cannot show this.

### How / Behaviour
The view orders the requests of each session, agent and model by instant, with offsets. Requests at one instant each have the gap 0. It puts each request in `first`, `<300`, `300-<3600`, `>=3600` or `unorderable`.

### System impact
Only `bench/outcome/views/20-cost.sql` gains a view. A run with `--no-usage` prints no such line. No code under `src/` changes.

### Security
The view outputs no session id, agent id, time or path. The tests read only fixture files in a temporary directory.

### Tests and review
`outcome-usage.test.ts` checks every band, the order and the token sums. `outcome-github.test.ts` expects the view in the view list. A mutant sweep of the SQL is in the attempt evidence.

### Risk
Low. The change adds one read-only view and changes no existing view.

### Ownership
The bench/outcome maintainers own the view.

### Docs
The Cost views section of `bench/outcome/README.md` describes the view and its limits. A changelog fragment states the deliverable.

## Attempt evidence

RED on 28411496 (tests only, base b31b2b04): acceptance 8 test exit 1, fail 1, skipped 0, deepStrictEqual gets `[]`; GITHUB-2 acceptance 12 exit 1, fail 1, message `the views of the four files`. Line numbers checked on the base: outcome-usage.test.ts:320 and :324 and outcome-github.test.ts:533 hold as cited. Windows, DuckDB present.

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/outcome-usage.test.ts`, test `T1-OUTCOME-USAGE acceptance 8, 10 and 11`, with the R3 decision 1 peer run | pass, skipped 0 |
| 2 | `node --test tests/surface/outcome-github.test.ts`, test `T1-OUTCOME-GITHUB-2 acceptance 12` | pass, skipped 0 |
| 3 | `git diff origin/main...HEAD -U0 -- tests/`: one changed existing line (`COST_VIEWS`), the rest added | reviewer row |
| 4 | DoD: exit 0, tests 34, pass 34, fail 0, skipped 0. `node --test tests/surface/outcome-*.test.ts`: tests 159, pass 159, fail 0, skipped 0 | pass |
| 5 | Mutant sweep, each alone against item 1: G1, G3 to G9, B1 to B4, S1, O1 to O5, the repair guards P1 (no equal-instant check) and P2 (no instant in the peer partition), and H1 (offset minutes required) and H2 (no time before the offset) each exit 1, fail 1, skipped 0. G2 exit 0, as stated (reviewer row) | pass |
| 6 | README statements (a) to (f) and "six views"; SQL comment "six views"; one-line fragment; `changelog-fragments.test.ts` passes in the DoD | reviewer row |
| 7 | `npm run typecheck` (tsc and check:tree) in the DoD, exit 0 | pass |

Changed lines outside the card file: 51 of budget 55 (20-cost.sql 16, outcome-usage.test.ts 29, outcome-github.test.ts 2, README 3, fragment 1).

R3 decision 1 (block, P1): two requests at one instant got different gaps, against the non-goal that each is `<300`. Repair: a request that shares its instant with another of its session, agent and model has the gap 0. RED on 4b06b7eb: a third run with peers q1 to q5 fails on the old SQL (`first` 2, `300-<3600` 1). After the repair it passes. The peer run also reads request a1 of the first directory, so its expected list holds a1 as `first`.

R3 decision 2 (block, P1): the offset check refused an hour-only offset such as `+02`, which R2 allows. Repair: the check accepts `Z`, `+HH`, `+HHMM` and `+HH:MM` after a time of day. A date with no time stays `unorderable`. RED on 0f4efe8a: q6 (`04:10:00+02`) fell in `unorderable`; after the repair it is `>=3600`, and q7 (`2026-01-06`) is `unorderable`.
