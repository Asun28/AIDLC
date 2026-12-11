---
id: T0-REVIEW-EXPORTS-DROP
title: "Eight values of the review modules that nothing imports lose their `export` keyword"
status: merged
branch: T0-REVIEW-EXPORTS-DROP
worktree: D:\wt\AIDLC\T0-REVIEW-EXPORTS-DROP
allow_paths:
  - src/review/pre-review.ts
  - src/review/stats.ts
  - src/review/repro.ts
  - tests/surface/review-exports.test.ts
  - specs/tasks/T0-REVIEW-EXPORTS-DROP.md
dod_command: npm run typecheck && node --test tests/surface/review-exports.test.ts tests/surface/pre-review.test.ts tests/surface/stats.test.ts tests/scenarios/finding-repro.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The module namespaces of `src/review/pre-review.ts`, `src/review/stats.ts` and `src/review/repro.ts` shall not hold the eight names of the Names section.
  - R2. Each of the eight declarations shall stay in its own file with its body unchanged.
  - R3. The three modules shall keep every export other than the eight names.
acceptance:
  - 1. `tests/surface/review-exports.test.ts`, new. It loads each of the three modules with `import()` and collects the names of the Names section that are keys of the module namespace. The list is empty. On main the test fails with all eight names. [R1] [dod arm 2]
  - 2. Same file. The names other files import stay functions or strings of the namespace: `buildReviewPrompt`, `VERDICT_CONTRACT`, `summarizeReviews`, `formatReviewStats`, `runRepro` and `REPRO_REQUEST`. Passes on main and after. [R3] [dod arm 2]
  - 3. `tests/surface/pre-review.test.ts` (the contract line at line 705), `tests/surface/stats.test.ts` (the duration text at line 265) and `tests/scenarios/finding-repro.test.ts` (the `--files` refusal at line 301) pass with no line changed. [R2] [dod arm 2]
  - 4. The diff of the three modules removes the leading `export ` from the eight declaration lines and changes nothing else (reviewer-verified against the diff). [R1] [R2]
  - 5. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. Each of the eight is read in its own file, so `noUnusedLocals` reports none. [dod arm 1]
depends_on: []
budget: 60
tdd: true
sweep: "Main fa5654eb. `git grep -n -w <name> -- src tests bench bin scripts templates docs README.md .claude` for each name finds only its declaration and its readers in its own file. `src/index.ts:7-59` re-exports 53 modules with `export *`, none under `src/review/`. No other file under `src/`, `bin/`, `scripts/` or `bench/` has `export *` or `export { } from`. `package.json` `exports` names only `.`. Namespace imports of the three modules: `tests/surface/pre-review.test.ts:11` and :1408, `tests/surface/stats.test.ts:10`, `tests/scenarios/finding-repro.test.ts:16` and `tests/surface/path-match-core.test.ts:7`. None reads one of the eight names or lists the keys. Issue 558 cited parseCoverage :557, answerSection :1053 and durationText :502 at fc3b8684; they are now :533, :1034 and :520."
forbid: [network, credentials]
non_goals:
  - "card 2 of issue 558: a syntax-tree test that each exported value has an importer"
  - "exports with no importer other than these eight"
  - "a changelog fragment: `src/index.ts` does not re-export the three modules and `package.json` exports only `.`, so the library surface does not change"
doc_sync: none
---

# T0-REVIEW-EXPORTS-DROP

## Deliverable
Issue 558, card 1 (index 532): eight values that only their own file reads are no longer exported. No behaviour changes.

## Names
| File | Line | Name | Read at |
|---|---|---|---|
| `src/review/pre-review.ts` | 329 | `REASONS_FIRST_LINE` | 415 |
| `src/review/pre-review.ts` | 332 | `verdictContract` | 415 |
| `src/review/pre-review.ts` | 533 | `parseCoverage` | 521 |
| `src/review/pre-review.ts` | 1034 | `answerSection` | 1058 |
| `src/review/stats.ts` | 520 | `durationText` | 537, 544, 574 |
| `src/review/repro.ts` | 25 | `REPRO_TIMEOUT_MS` | 217 |
| `src/review/repro.ts` | 54 | `parseReproArgv` | 202 |
| `src/review/repro.ts` | 69 | `parseReproFiles` | 203 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/review-exports.test.ts tests/surface/pre-review.test.ts tests/surface/stats.test.ts tests/scenarios/finding-repro.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on main with the eight names and passes after; items 2 and 3 pass on main and after.
