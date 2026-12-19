---
id: T0-PROVIDER-CACHE-USAGE
title: "The `claude-api` and `claude-code` providers return the prompt-cache reads and writes of a completion as `usage.cacheReadTokens` and `usage.cacheWriteTokens` (issue 1200)"
status: merged
branch: T0-PROVIDER-CACHE-USAGE
worktree: D:\wt\AIDLC\T0-PROVIDER-CACHE-USAGE
allow_paths:
  - src/providers/types.ts
  - src/providers/claude-api.ts
  - src/providers/claude-code.ts
  - tests/surface/providers.test.ts
  - tests/surface/public-surface.txt
  - docs/OPERATIONS.md
  - changelog.d/T0-PROVIDER-CACHE-USAGE.md
  - specs/tasks/T0-PROVIDER-CACHE-USAGE.md
dod_command: npm run typecheck && node --test tests/surface/providers.test.ts tests/surface/claude-api-deadline.test.ts tests/surface/claude-api-retry-delay.test.ts tests/surface/evals.test.ts tests/surface/eval-transcripts.test.ts tests/surface/removed-surface.test.ts tests/infra/exec-cmd-argv.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the usage a provider reads holds `cache_read_input_tokens` or `cache_creation_input_tokens` as a nonnegative safe integer, the provider shall return it as `usage.cacheReadTokens` or `usage.cacheWriteTokens`.
  - R2. WHEN a cache counter is absent, null or not a nonnegative safe integer, the provider shall leave its key out of `usage`, whatever the other counter holds.
  - R3. The providers shall return `inputTokens`, `outputTokens`, `costUsd` and every other result field as they did before this card.
  - R4. A `docs/OPERATIONS.md` paragraph after the `claude-code` mode paragraph shall state (a) each counter and its source field; (b) the sources: the API usage and the `claude-code` final result in either output format; (c) this card.
  - R5. The same paragraph shall state (a) a counter kept only as a nonnegative safe integer, 0 included; (b) an absent, null or invalid counter left out alone; (c) `inputTokens`, `outputTokens` and `costUsd` unchanged, no counter summed or priced.
  - R6. `changelog.d/T0-PROVIDER-CACHE-USAGE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/providers.test.ts`, test `T0-PROVIDER-CACHE-USAGE acceptance 1`. Seven usage rows (the issue's 1200 and 300, zeros, none, a null read, a -1 write, 1.5 and `'300'`, 2^53 and `true`) go through the fake SDK client and scripted `json` and `stream-json` runs. Each `usage` deep-equals input 10, output 5, `claude-code` cost 0.02 and the kept counters only. RED on 85278e07: no `cacheWriteTokens`. [R1] [R2] [R3] [dod arm 2]
  - 2. Every existing test of the DoD files passes with no line changed, `T1-EVAL-TRANSCRIPT-2 acceptance 1` among them. [R3] [dod arm 2]
  - 3. Mutant sweep in the attempt evidence: each mutant of `hygiene`, applied alone, fails item 1. [R1] [R2] [R3]
  - 4. Reviewer-verified against the diff: the paragraph meets R4 and R5, and the fragment meets R6. [R4] [R5] [R6] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included, so `public-surface.test.ts` passes with `cacheUsage` listed. [dod arm 1]
depends_on: [T0-CLAUDE-TRUNCATED-COMPLETION]
budget: 50
tdd: true
sweep: "`git grep -n -E \"usage|cache_read|cache_creation\" 85278e07 -- src/providers src/evals src/loop/run-driver.ts`: only the three provider files map usage; `runEval` and the run driver never read it. `aidlc cards impact --worktree`: the test files that import a card path are in the DoD; `public-surface.test.ts` runs in `check:tree`."
forbid: [network, credentials, "a paid model call", "a request flag or `cache_control` change"]
non_goals:
  - "the one-hour part of a cache write (`cache_creation.ephemeral_1h_input_tokens`)"
  - "the usage of intermediate `stream-json` events: the final result alone is read"
  - "a journal field, an eval report field, CLI output or a price"
  - "a check of `inputTokens`, `outputTokens` or `costUsd`: they pass through as before"
  - "`mock.ts`, which reports no usage"
hygiene: "Prototype at 85278e07: 44 lines (src 17, tests 24, docs 2, fragment 1). Mutants: M1 negative kept; M2 `typeof` for `isSafeInteger`; M3 `isInteger`; M4 `> 0`; M5 `Number()` coercion; M6 counters dependent; M7 keys swapped; M8 null as 0; M9 main's API mapping; M10 API reads summed into input; M11 no `claude-code` counters; M12 `claude-code` writes summed into input; M13 none in `stream-json`; M14 none in `json`."
doc_sync: "docs/OPERATIONS.md, Evals: a paragraph between the `claude-code` mode paragraph and the T0-CLAUDE-API-DEADLINE one. docs/ARCHITECTURE.md line 28 stays true."
---

# T0-PROVIDER-CACHE-USAGE

Issue: 1200

## Deliverable
Both Claude providers return the prompt-cache reads and writes of a completion as `usage.cacheReadTokens` and `usage.cacheWriteTokens`.

## Design
`cacheUsage(usage)` in `src/providers/types.ts` keeps each counter that is a nonnegative safe integer. Both providers spread its result into `usage`. The `claude-code` payload is the same object in both output formats, so one call covers both. The helper is a library export, so `public-surface.txt` lists it.

## Shared hunks
T0-CLAUDE-TRUNCATED-COMPLETION runs first. This card changes, in the files both cards change:
- claude-api.ts: the `./types.ts` import line and the `cacheReadTokens` line of the `usage` object.
- providers.test.ts: one test after the `T1-EVAL-TRANSCRIPT-2` stream tests.
- OPERATIONS.md: one paragraph after the `claude-code` mode paragraph, before the T0-CLAUDE-API-DEADLINE one.

A three-way merge with that card's prototype is clean, and its tests pass with this card's (draft evidence). Its usage comparison holds: neither message carries a cache counter.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. This card counts its whole PR. The prototype has 44 lines outside the card file. The card is registered on main before the lane starts, so the PR changes this file by its run records only. The card PR, run records included, stays within the cap. The run records and any R3 repair share the other 55 lines. IF the card PR, every file included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
- Command: the `dod_command`, run from the card worktree root.
- Expected exit code: 0
- Assertion: items 1, 2 and 5 pass.

## Draft evidence
In `_local/orch-2026-12-19/issue-1200/`: RED, 1 of 1 fails (`red.txt`). M1 to M14 each fail item 1 (`mutants.txt`). Merge with the T0-CLAUDE-TRUNCATED-COMPLETION prototype: clean, 140 tests pass (`merge.txt`). DoD exit 0: `check:tree` 470 tests, the DoD files 187 (`dod.txt`). The tests that read the Evals section pass (`wider.txt`).
