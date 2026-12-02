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

## PR summary

### What
Eight values in three review modules are no longer exported. Each one is read only in its own file. Behaviour does not change.

### Why / Intent
Issue 558, card 1: an export that no file imports widens the module surface for no reader. Card 2 of the issue (a syntax-tree test that each export has an importer) is not in this change.

### How / Behaviour
The leading `export ` is removed from eight declaration lines in `src/review/pre-review.ts`, `src/review/stats.ts` and `src/review/repro.ts`. No body changes. A new test loads each module and checks its namespace keys.

### System impact
The library surface does not change: `src/index.ts` does not re-export these modules, and `package.json` exports only `.`.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: no process, file access or module import is added.
Concurrency and locking: Not applicable: no lock or shared state is touched.

### Security
Permissions and trust boundaries: Not applicable: no new path can be run or reached.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: nothing new reaches logs, records or the pull request.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/review-exports.test.ts` is new. Test 1 proves that the eight names are not namespace keys. Test 2 proves that the six names other files import stay functions or strings.
Failure cases: test 1 failed on main with all eight names, and fails again when one `export` is restored.
Evidence and verification limits: the DoD exits 0 on the candidate on Windows 11 with Node 22 (Attempt evidence). The full suite and the build run in CI only.

### Risk
Low: the change removes eight keywords, and strict `tsc` finds no importer of any of the eight.
Failure and detection: a hidden importer fails `npm run typecheck` with TS2459 or fails at import with a missing export.
Rollback and state recovery: revert the commit. The change leaves no state behind.

### Ownership
Card T0-REVIEW-EXPORTS-DROP, goal g-20261202080931-a4352b, issue 558.

### Docs
Not applicable: no document names the eight exports, and the card sets `doc_sync: none`.

## Attempt evidence

Attempt 1. RED commit `689d89c2eaa26de6e233e6e934780fc593d0d594` (test only; it replaces the first RED commit `7e806af3`, compacted to keep the diff in budget, same assertions). GREEN commit `83d36e648e2fc31d720893f34d9b8ca5dd1e4908`.

RED, `node --test tests/surface/review-exports.test.ts` on main code: exit 1. Test 1 failed with `actual` equal to `pre-review.REASONS_FIRST_LINE`, `pre-review.verdictContract`, `pre-review.parseCoverage`, `pre-review.answerSection`, `stats.durationText`, `repro.REPRO_TIMEOUT_MS`, `repro.parseReproArgv`, `repro.parseReproFiles`. Test 2 passed.
```
# tests 2
# pass 1
# fail 1
```

DoD on `83d36e64`, `npm run typecheck` exit 0 (`tsc` clean, then `check:tree`):
```
# tests 176
# pass 176
# fail 0
# skipped 0
# duration_ms 9182.3404
```
`node --test tests/surface/review-exports.test.ts tests/surface/pre-review.test.ts tests/surface/stats.test.ts tests/scenarios/finding-repro.test.ts` exit 0:
```
# tests 119
# pass 119
# fail 0
# skipped 0
# duration_ms 31500.3939
```
Per file, same source (`tests/surface/review-exports.test.ts` on `83d36e64`; the other three files run separately on the GREEN source before the test was compacted, each file unchanged since main):
```
tests/surface/review-exports.test.ts   # tests 2  # pass 2  # fail 0 # skipped 0 # duration_ms 345.209
tests/surface/pre-review.test.ts       # tests 76 # pass 76 # fail 0 # skipped 0 # duration_ms 2726.554
tests/surface/stats.test.ts            # tests 31 # pass 31 # fail 0 # skipped 0 # duration_ms 9565.7402
tests/scenarios/finding-repro.test.ts  # tests 10 # pass 10 # fail 0 # skipped 0 # duration_ms 24851.1327
```

`git diff --numstat origin/main...HEAD` before this card edit (budget 60, card file excluded: 56):
```
4	4	src/review/pre-review.ts
3	3	src/review/repro.ts
1	1	src/review/stats.ts
40	0	tests/surface/review-exports.test.ts
```

| Item | Proof | Result |
| --- | --- | --- |
| 1 [R1] | `tests/surface/review-exports.test.ts` test 1 | Failed on main with all eight names; passes on `83d36e64` |
| 2 [R3] | same file, test 2 | Passes on main and on `83d36e64` |
| 3 [R2] | `pre-review.test.ts`, `stats.test.ts`, `finding-repro.test.ts`, no line changed (`git diff origin/main...HEAD -- tests` lists only the new file) | 76, 31 and 10 pass |
| 4 [R1] [R2] | `git diff -U0 origin/main...HEAD -- src`: eight `-export ...` / `+...` line pairs, each identical after the removed prefix | Eight lines, nothing else |
| 5 | `npm run typecheck` (with `check:tree`) | exit 0, 176 of 176 |

Guard sweep: the change adds no guard (no bound, comparison, regex, early return, filter, sort or dedupe); it removes eight `export` keywords. Reverse check of the removal: `export` restored on `durationText` (`src/review/stats.ts:520`), test 1 failed with `actual` `['stats.durationText']` (`# pass 1`, `# fail 1`), then the keyword was removed again.
