---
id: T0-EXPORT-IMPORTERS
title: "A syntax-tree test requires an importer for each exported value of a `src/` module that `src/index.ts` does not re-export; six values with none lose `export`"
status: merged
branch: T0-EXPORT-IMPORTERS
worktree: D:\wt\AIDLC\T0-EXPORT-IMPORTERS
allow_paths:
  - tests/surface/export-importers.test.ts
  - src/core/trial-compare.ts
  - src/delivery/web-devtools-checks.ts
  - src/probes/processes.ts
  - src/state/claims.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - changelog.d/T0-EXPORT-IMPORTERS.md
  - specs/tasks/T0-EXPORT-IMPORTERS.md
dod_command: npm run typecheck && node --test tests/surface/export-importers.test.ts tests/core/trial-compare.test.ts tests/surface/review-bench.test.ts tests/infra/web-devtools-checks.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/stray-processes.test.ts tests/infra/env-name.test.ts tests/infra/claims.test.ts tests/surface/hook-lazy.test.ts tests/surface/ci-shard.test.ts tests/surface/tsconfig-gate.test.ts tests/surface/release-version.test.ts tests/surface/small-issues-463-428-zod.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For each module in scope, the checker shall report each exported value that has no importer, is not an entry root and is not on the test-only list.
  - R2. The entry roots shall be the six names of the Entry roots table.
  - R3. The checker shall report each test-only list entry that is not an exported value of a module in scope, that has an importer, that no test file imports, or whose reason is empty.
  - R4. Each declaration of the No importer table shall stay unchanged in its own file except for the removal of its leading `export` keyword.
  - R5. The checker shall return no report for the tree.
  - R6. `package.json` `check:tree` shall run `tests/surface/export-importers.test.ts`.
  - R7. `changelog.d/T0-EXPORT-IMPORTERS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/export-importers.test.ts`, new, test `acceptance 1`. The checker over the tree returns `[]`. On the base it returns the six names of the No importer table. [R4] [R5] [dod arm 2]
  - 2. Same file, test `acceptance 2`, on fixture texts. The checker reports an exported `const`, `function`, `class`, `enum` and `export { x }` that nothing imports. It reports none for a type alias, an interface or `export type { T }`. [R1] [dod arm 2]
  - 3. Same file, test `acceptance 3`, on fixture texts. Each importer form of the Terms section clears the names it covers, from `src/`, `bin/`, `scripts/` and `bench/`. A test file clears none. An unlisted export that only a test file imports is reported. [R1] [dod arm 2]
  - 4. Same file, test `acceptance 4`, on fixture texts. A list entry is reported when its name is not exported, when a non-test file imports it, when no test file imports it and when its reason is empty. [R3] [dod arm 2]
  - 5. Same file, test `acceptance 5`. Over the tree, the report with an empty root list holds the report with the roots plus exactly the six roots. Passes on the base and after. [R2] [dod arm 2]
  - 6. The base tests of the DoD files pass with no line changed. [R4] [dod arm 2]
  - 7. `npm run typecheck` exits 0, with `tests/surface/check-tree.test.ts` (its list gains the new file) and `tests/surface/layers.test.ts`. [R6] [dod arm 1]
  - 8. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R7] [dod arm 2]
  - 9. RED receipt: the complete raw TAP of the new file on the base. Item 1 fails with the six names; items 2 to 5 pass. [R5]
  - 10. Reviewer-verified against the diff. The six declaration lines lose only `export `. The test-only list holds the test-only exports of the BUILD base, keyed by module, with a reason per group that says what the tests do with its names. [R3] [R4]
depends_on: []
budget: 130
tdd: true
sweep: "Main 7b26efc5, a scratch TypeScript-parser scan outside the tree. `src/index.ts` re-exports 53 modules with `export *` and nothing else; 39 other modules export values. Their exported values: 6 with no importer, 51 test-only, the 6 entry roots, and 51 cleared only by the namespace import at `src/hooks/index.ts:45` or the `import()` calls of `src/cli/main.ts` (:327, :1615, :1625, :1657, :1681, :2033, :2058). `git grep -nw` of each of the six over src, tests, bench, bin, scripts, templates, docs and .claude finds only its own file. No `src/` file has a default export."
forbid: [network, credentials]
non_goals:
  - "Question for the owner: whether a namespace import or an `import()` should clear only the names it reads. This card clears every export of its target, which leaves 51 names of six modules unchecked"
  - "`require()` and `typeof import()` as importer forms: the four `claims.ts` names they reach are entry roots"
  - "dropping or moving a test-only export, the modules that `src/index.ts` re-exports, and type-only exports"
diagnosis:
  root_cause: "`noUnusedLocals` does not report an exported name, and the existing guards are hand-written name lists, so an export left by replaced code stays."
  same_class: "T0-REVIEW-EXPORTS-DROP removed eight such names in `src/review/`; the scan finds six more."
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, T0-SHIP-CI-RESUME to T0-GATE-LINE-SHIP. No test reads the six declaration lines as text. The DoD runs each test file with a run-time import of a changed module and selected readers of package.json (`check-tree.test.ts`, run by typecheck, pins the changed script); the type-only importers (`web-devtools-allow-url`, `-guard`, `-run`, `web-devtools-cli`) are compiled by `npm run typecheck` (T0-GATE-LINE-CORE). Reader fixture per form (T0-CONVENTION-CHECKS); read back generated regexes (T0-REVIEW-EVIDENCE-IDS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-BUDGET-COUNT-RULE). A card that adds or removes an export changes the result: recompute the tables on the BUILD base. Overlap: package.json and check-tree.test.ts with T0-TEMP-CHECKOUT-EVALS and T0-WORKTREE-PATH-ONE; T0-TEMP-CHECKOUT-BENCH changes `src/review/bench.ts`. No verify-card-run-writes file changes. Issue 558, audit index 532; card 2 of two."
---

# T0-EXPORT-IMPORTERS

From issue 558 (audit index 532), card 2. Card 1, T0-REVIEW-EXPORTS-DROP, is merged.

## Deliverable
A test fails when an exported value of an unlisted `src/` module has no importer; six such values lose `export`.

## Terms
- Module in scope: a `.ts` file under `src/`, other than `src/index.ts` and the modules it re-exports.
- Exported value: a top-level `export` of a `function`, `class`, `enum` or variable, or a name of `export { }` with no `from` and no `type`.
- Importer: a file under `src/`, `bin/`, `scripts/` or `bench/`, other than the module, whose literal relative specifier resolves to the module. A named `import` or `export { } from` clears the names it lists, `type` names included. A namespace import, `export * from` or `import('<literal>')` clears every name.
- Test file: a `.ts` file under `tests/`, read with the same forms.

## Entry roots
| Module | Names | Loaded by |
|---|---|---|
| `src/cli/main.ts` | `main` | `bin/aidlc.js:20` |
| `src/hooks/entry.ts` | `main` | `bin/aidlc-hook.js:37` |
| `src/state/claims.ts` | `planningClaims`, `uncommittedPlanningFiles`, `quotePath`, `quoteId` | `require` in `src/hooks/lazy.ts:47`, read at `src/hooks/index.ts:830-840` |

## No importer
| Module | Names |
|---|---|
| `src/core/trial-compare.ts` | `MIN_TRIALS` |
| `src/delivery/web-devtools-checks.ts` | `LAUNCH_ALIASES`, `LIFECYCLE_TOOLS` |
| `src/probes/processes.ts` | `PROCESS_LIST_MAX_BUFFER`, `STRAY_MAX_ENTRIES` |
| `src/state/claims.ts` | `planningArtifactsOf` |

## Test-only (at 7b26efc5)
| Module | Names |
|---|---|
| `src/artifacts/lessons.ts` | `LESSON_KINDS`, `LESSON_LINE`, `LESSON_TEXT`, `lessonProblem`, `RETIRED_LINE`, `lessonRetirements`, `retiredPath`, `appendRetirement`, `REVIEW_LESSONS_MAX_BYTES`, `lessonTerms` |
| `src/cli/main.ts` | `resolvePathArg`, `adoptMergeReport`, `watchLoop`, `providerFor`, `runProviderFor`, `preReviewSummaryText`, `findingLine`, `Goal` |
| `src/core/review-effort.ts` | `selectReviewEffort`, `countDiffLines` |
| `src/delivery/web-devtools-checks.ts` | `LAUNCH_OPTIONS` |
| `src/hooks/entry.ts` | `hookNamesFor` |
| `src/loop/context-pack.ts` | `contextPack` |
| `src/probes/processes.ts` | `PROCESS_LIST_TIMEOUT_MS`, `STRAY_AGE_MS`, `STRAY_CPU_RATIO`, `strayEntries` |
| `src/probes/toolchain.ts` | `TOOLCHAIN_PROBE_TIMEOUT_MS` |
| `src/review/bench.ts` | `checkoutLines` |
| `src/review/pre-review.ts` | `SURVIVING_MUTANTS_MAX_BYTES`, `ruleFilesIn`, `ADVISORY_TAG`, `preExistingAdvisory`, `renderPriorFindings`, `VERDICT_CONTRACT`, `COVERAGE_CONTRACT`, `VERDICT_SCHEMA`, `expandCommand`, `PERSPECTIVES`, `readVerdict`, `citedReason`, `enforceCitations`, `classifyPreReview`, `finalizeReview`, `reviewerEnv`, `validatePerspectives`, `joinCoverage`, `aggregateVerdicts` |
| `src/state/bounds.ts` | `BOUNDS` |
| `src/state/claims.ts` | `checkoutRelative`, `formatWorkingTree` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/export-importers.test.ts tests/core/trial-compare.test.ts tests/surface/review-bench.test.ts tests/infra/web-devtools-checks.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/stray-processes.test.ts tests/infra/env-name.test.ts tests/infra/claims.test.ts tests/surface/hook-lazy.test.ts tests/surface/ci-shard.test.ts tests/surface/tsconfig-gate.test.ts tests/surface/release-version.test.ts tests/surface/small-issues-463-428-zod.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; items 2 to 5 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `export-importers.test.ts`: checker, roots and tests | 82 |
| Same file: test-only list | 20 |
| Four `src/` files, six `export` keywords | 12 |
| `check-tree.test.ts`, `package.json` | 3 |
| Changelog fragment | 1 |
| Margin | 12 |
