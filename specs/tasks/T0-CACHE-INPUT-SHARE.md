---
id: T0-CACHE-INPUT-SHARE
title: "A new view `summary_cache_by_stage` shows how much input came from the prompt cache, without duplicated sessions (issue 1815)"
status: todo
branch: T0-CACHE-INPUT-SHARE
worktree: D:\wt\AIDLC\T0-CACHE-INPUT-SHARE
allow_paths: [bench/outcome/views/20-cost.sql, bench/outcome/README.md, tests/surface/outcome-usage.test.ts, tests/surface/outcome-github.test.ts, changelog.d/T0-CACHE-INPUT-SHARE.md, specs/tasks/T0-CACHE-INPUT-SHARE.md]
dod_command: npm run typecheck && node --test tests/surface/outcome-usage.test.ts tests/surface/outcome-github.test.ts tests/surface/outcome-summary.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `bench/outcome/run.ts` shall print the view `summary_cache_by_stage` over the `codex` and `claude-code` rows, one row per source, model and stage, unknown and `unattributed` groups included, with the unit, the observations, the valid, excluded and cache-reading rows, the read, input and write tokens, the list-price cost and both shares.
  - R2. The view shall exclude from every sum each Codex file without a sessionId, each Codex file whose trimmed sessionId another Codex file of the whole table has, and each row with an absent, negative or contradicting count or no input.
  - R3. Both shares shall use the same valid rows, the sums of tokens and not a mean of rows, and shall be null for a group without a valid row. The input is inputTokens + cacheReadTokens for Codex, and also + cacheWriteTokens for Claude Code.
  - R4. bench/outcome/README.md shall state how to compare two windows, that the second share is no hit rate, and that neither share alone supports a claim of a saving.
  - R5. The existing views, tables, prices and attribution and bench/outcome/summary.json shall stay unchanged.
acceptance:
  - 1. tests/surface/outcome-usage.test.ts :: `T1-OUTCOME-USAGE acceptance 8, 10 and 11` - through run.ts, the two Codex sessions of the fixture give 900 of 1400 tokens, and `summary_cache_share` keeps its value. The same test keeps `--no-usage` without cost views. RED with the tests alone. [R1] [R3] [R5] [dod arm 2]
  - 2. tests/surface/outcome-usage.test.ts :: `T0-CACHE-INPUT-SHARE acceptance 2` - the example of the issue (3 observations, 2 excluded, 1 valid, 100 of 400), one id in two models, absent and blank ids, each contradicting count, the Claude Code rows (100,300,100) and (200,0,0) as 300/700 and 1/2, the reversed order and an empty table. RED with the tests alone. [R1] [R2] [R3] [dod arm 2]
  - 3. tests/surface/outcome-github.test.ts :: `COST_VIEWS` holds the new view, and the list of all views passes. [R1] [dod arm 2]
  - 4. Attempt evidence - the DoD output shows `# skipped 0` for the three outcome files, so DuckDB ran. A skip counts as not verified. [R1] [R2] [R3]
  - 5. Attempt evidence - wrong versions of the view, each alone, and the test that fails - ids counted per model, ids not trimmed, no check of a repeated id, of a blank id, of the Codex writes, of the 1-hour writes, of a negative count or of an empty input, the Codex writes added to the input, the cost over all rows. [R2] [R3]
  - 6. Reviewer-verified against the diff - the README holds the sentences of R4, and no line of an existing view changes. [R4] [R5]
depends_on: []
budget: 120
tdd: true
sweep: "On c2e5ce90 `git grep summary_cache_share` outside specs/, intent/ and changelog.d/ finds the view file, its README, bench/outcome/summary.json (a stored run, unchanged) and the tests outcome-usage, outcome-github (`COST_VIEWS`, the one list of all views) and outcome-summary (reads the stored run alone). run.ts prints each view named summary_* without a list."
forbid: [a change of an existing view or of an existing assertion other than the list `COST_VIEWS`, a paid call or an upload of a log]
non_goals: ["A hit rate per request of Codex, a collector, and a claim of a saving (issues 1816 and 1817)."]
---

# T0-CACHE-INPUT-SHARE
Decision D44. Implementation approved by the owner in the session of 2027-01-01T20:26Z. PR text: `Closes #1815`. Draft: `tests.patch` and `source.patch` in `_local/orch-2027-01-01/cards-D44/T0-CACHE-INPUT-SHARE/`.
- **`cost_usd` in place of a weighted input with fixed weights** (comment of 2027-01-01T20:37Z). A cache read costs 0.05 of fresh input for claude-opus-5-6 and gpt-6.3-astra and 0.1 for gpt-6-astra (bench/outcome/prices.json), so one fixed weight is wrong by a factor of 2. `costUsd` of each row uses the price of its model.
- **One column `excluded`.** The issue asks for total minus valid. The cap of 120 lines counts this card.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T1-OUTCOME-USAGE acceptance 8, 10 and 11` | RED on 7a3c7a74, then pass: 900 of 1400, `summary_cache_share` unchanged |
| 2 | `T0-CACHE-INPUT-SHARE acceptance 2` | RED on 7a3c7a74, and on 4523987f for the repair (ids with other white space, absent Codex writes, absent or negative output), then pass |
| 3 | `COST_VIEWS`, `T1-OUTCOME-GITHUB-2 acceptance 12` | RED on 7a3c7a74, then pass |
| 4 | `# skipped` of the DoD output | 0 in the tree checks and in the four test files, DuckDB ran |
| 5 | 49 wrong versions of the view, each alone, the ten of item 5 included; also each other bound, filter and sort key | each fails acceptance 2; the unchanged copy passes |
| 6 | `git diff origin/main -- bench/outcome` | the R4 sentences are in README.md; 20-cost.sql only gains lines |
