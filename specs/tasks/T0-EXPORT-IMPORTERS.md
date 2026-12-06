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

## PR summary

### What
A new test fails when an exported value of a `src/` module has no importer outside `tests/`. The test covers each module that `src/index.ts` does not re-export. Six exported values had no importer, and they lose `export`.

### Why / Intent
`noUnusedLocals` does not report an exported name, so an export left by replaced code stays. Issue 558 card 1 removed eight such names by hand; this card adds the check. A namespace import or `import()` clears every name of its target; whether it should clear only the names it reads is an open owner question.

### How / Behaviour
The test reads each script file under `src/`, `bin/`, `scripts/`, `bench/` and `tests/` with the TypeScript parser. `exportedValues` lists the exported values of a module; a default export is named `default`. `importsOf` lists the names that each import form clears; a default import clears `default`. Only a `.ts` file under `tests/` counts as a test importer. `check` reports each exported value that no non-test file imports, unless it is an entry root or on the test-only list. It also checks each list entry on its own and reports it when it is not exported, has a non-test importer, has no test importer or has an empty reason.
Read in this order: `tests/surface/export-importers.test.ts`, the four `src/` files, `package.json`, `tests/surface/check-tree.test.ts`.

### System impact
Six module constants and one function are no longer exported. No file outside its own module used them.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes, and `src/index.ts` re-exports none of the four modules.
Performance and resource lifetime: `npm run check:tree` runs one more test file; it reads and parses 515 script files, in about 1.4 s on the build host.
Concurrency and locking: Not applicable: the test only reads files.

### Security
Permissions and trust boundaries: Not applicable: test-only code that reads repository files.
Untrusted input: Not applicable: the test reads only the files of this repository.
Secrets and personal data: Not applicable: the report names only module paths and export names.
Dependency changes: Not applicable: the test uses the `typescript` package already in `devDependencies`.

### Tests and review
`tests/surface/export-importers.test.ts` checks the tree (items 1 and 5) and runs fixture texts for each export form, importer form and list check (items 2 to 4).
Failure cases: an unimported value of each declaration form, an export named `*`, anonymous and expression default exports, a module path with a space, a test-only importer, a `.js` test importer, a self import, a bare or non-literal specifier, `require`, a side-effect import, each of the four list faults and a blank entry followed by a valid duplicate.
Evidence and verification limits: the DoD ran on Windows 11 with Node 22 (see Attempt evidence). The full suite and the build run in CI only.

### Risk
Low: the source change only removes six `export` keywords, and the typecheck proves no importer used them.
Failure and detection: a later card that adds an export with no importer fails `npm run typecheck`, which runs `check:tree`, and the failure names the module and the export.
Rollback and state recovery: revert the commit. No state is written.

### Ownership
Card T0-EXPORT-IMPORTERS, goal g-20261206145857-df7062, issue 558 (card 2 of two).

### Docs
Not applicable: no command, file layout or loop behaviour changes; the changelog fragment records the change.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22.23.1, BUILD base origin/main 73a9e5ca (the card's sweep names 7b26efc5). Effort: medium, as the directive gave. TEMP and TMP: a lane directory outside the user profile.

Attempt 2 repairs R3 decision 1 (four findings) in the test file only, at ca1a0409: a default function, class or expression export is the exported value `default`, and a default import clears it (F1); only a `.ts` file under `tests/` is a test importer (F2); each list entry is checked on its own, so a duplicate does not hide a blank reason (F3); module and name stay a pair, so a module path with a space resolves (F4). The budget stays at 130.

Attempt 3 repairs R3 decision 2 (one finding) in the test file only, at 2430d41a: a symbol, not the name `*`, marks a form that clears every name, so `import { '*' as used }` of a module with `export { used as "*" }` clears only that name. The budget stays at 130.

Tables recomputed on 73a9e5ca: with an empty test-only list, the checker over the tree reported 57 names. They are exactly the 51 names of the card's Test-only table and the 6 names of its No importer table, so the tables still hold.

| Item | Proof | Result |
|---|---|---|
| 1 | `export-importers.test.ts` `acceptance 1`: `[]` after the change; the RED receipt below shows the six names of the No importer table on the base | pass |
| 2 | Same file, `acceptance 2`: `const`, destructured `let`, `function`, `class`, `enum` and `export { x, y as z }` are reported, and an anonymous default function, an anonymous default class and `export default v` are reported as `default`; a module path with a space is cleared by its importer; `export =`, a type alias, an interface, `export type { }`, `type` elements, `export { } from`, `src/index.ts`, a module it re-exports, a `src/` `.js` file and a `bin/` file are not | pass |
| 3 | Same file, `acceptance 3`: named, `import type`, `type` element and `export { } from` clear their names; namespace, `export *`, `export * as` and `import()` clear all from each of `src/`, `bin/`, `scripts/` and `bench/`; a default import and `{ default as f }` clear a named default class and function; `{ '*' as used }` clears only the export named `*`; the same forms from `tests/` clear none; a side-effect, default import of a module with no default, wrong-relative, bare, template or `require` specifier and a self import clear none | pass |
| 4 | Same file, `acceptance 4`: not exported (missing name, `bin/` module, re-exported module), imported outside tests, no test importer (also when only `tests/check.js` imports it) and a blank reason followed by a valid duplicate are each reported | pass |
| 5 | Same file, `acceptance 5`: the report with `{}` roots equals the report with the roots plus the six root lines; passes on the base (RED receipt) and after | pass |
| 6 | DoD run below; `git diff 73a9e5ca -- tests/` adds the new file and one list line of `check-tree.test.ts` and changes no other line | pass |
| 7 | `npm run typecheck` exits 0 in the DoD run; `check:tree` now names `tests/surface/export-importers.test.ts` and `check-tree.test.ts` lists it; `layers.test.ts` passes in it | pass |
| 8 | `changelog.d/T0-EXPORT-IMPORTERS.md`, one line; `changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |
| 9 | RED receipt below: item 1 fails with the six names, items 2 to 5 pass | pass |
| 10 | Diff: each of the six declaration lines loses only `export `; `TEST_ONLY` holds the 51 names in 12 module groups, each with a reason | reviewer |

Budget (added plus deleted outside the card file, `git diff --numstat 73a9e5ca`): test 114, four `src/` files 12, `package.json` 2, `check-tree.test.ts` 1, changelog 1: 130 of 130.

### Guard sweep

Script `D:\tmp\aidlc-exports\sweep.mjs` (outside the tree): each mutant replaces an anchor that occurs exactly once in the test file, writes a scratch copy next to it, runs that copy alone and removes it.

| Guard | Loosened form | Failing tests |
|---|---|---|
| G1 relative specifiers only | `true` | 3 |
| G2 a self import clears nothing | `if (map)` | 3 |
| G3 `tests/` importers kept apart | every importer clears | 1, 3, 4, 5 |
| G4 `export { }` with no `from` only | `from` allowed | 2 |
| G5 `export type { }` skipped | not skipped | 2 |
| G6 `type` elements skipped | not skipped | 2 |
| G7 a variable needs `export` | any top-level variable | 1, 2, 3 |
| G8 a declaration needs `export` | any top-level declaration | 1 |
| G9 omitted array elements skipped | not skipped | 2 |
| G10 scope is `src/` | any `.ts` file | 1 |
| G11 scope is `.ts` | any `src/` file | 2 |
| G12 `src/index.ts` out of scope | in scope | 2 |
| G13 re-exported modules out of scope | in scope | 4 |
| G14 the clear-all mark clears every name | mark ignored | 1, 3, 4 |
| G15 entry roots not reported | reported | 1, 5 |
| G16 listed names not reported | reported | 1, 4 |
| G17 to G20 the four list checks | each check off; reason `!g.reason` for G20 | 4 each |
| G21 report sorted | unsorted | 2, 4, 5 |
| G22 only an `import()` call clears | any call with a relative literal | 3 (the `require` row) |
| G23 namespace import clears all | clears none | 1, 3, 4 |
| G24 a side-effect import clears none | clears all | 3 |
| G25 `export *` clears all | clears none | 3, 4 |
| G26 `tree` reads script files only | every file | none: equivalent on the tree. The 19 other files under the five directories (JSON, JSON Lines, SQL, one text and one Markdown file) parse to no import form with a relative literal that reaches a module in scope, so the report does not change. |
| G27 a re-export of `src/index.ts` needs `from` | `from` not checked | 2 |
| G28 a test importer is a `.ts` file | any file under `tests/` | 4 |
| G29 a default declaration is named `default` | its local name, else `default` | 3 |
| G30 `export default <expression>` is `default` | line removed | 2 |
| G31 `export =` is not a default export | counted | 2 |
| G32 a default import clears `default` | clears none | 3 |
| G33 each list entry is checked on its own | the last of equal entries kept | 4 |
| G34 the clear-all mark is not an export name | the string `*` | 3 |

F4 replaced the space-split key with a pair, so it adds no guard; `acceptance 2` holds the `src/my m.ts` row that the split key failed.

### DoD

The card's `dod_command` at 2430d41a with this card text, run in the background: exit 0 in 458 s on a loaded host. Attempts 1 (104d30ae, 225 s) and 2 (ca1a0409, 194 s) gave the same counts. The `npm run typecheck` arm runs `check:tree` (219 tests, all pass, `export-importers.test.ts` and `layers.test.ts` among them). The card's files: tests 631, pass 630, fail 0, skipped 1 (`stray-processes.test.ts` row "elsewhere", a POSIX-only platform skip of an unchanged test).

```text
# tests 219
# suites 34
# pass 219
# fail 0
# cancelled 0
# skipped 0
# todo 0
        ok 2 - elsewhere: ps and the root resolved against the process directory # SKIP POSIX only: the listing of this row is the ps one
# tests 631
# suites 10
# pass 630
# fail 0
# cancelled 0
# skipped 1
# todo 0
exit=0 seconds=458
```

### RED receipt

Test at 2430d41a (its final state) with the four `src/` files of the base 73a9e5ca. Command: `node --test tests/surface/export-importers.test.ts`, exit 1. Complete TAP:

```text
TAP version 13
# Subtest: acceptance 1: no exported value of a module in scope is left without an importer [R4] [R5]
not ok 1 - acceptance 1: no exported value of a module in scope is left without an importer [R4] [R5]
  ---
  duration_ms: 1536.4852
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-EXPORT-IMPORTERS\\tests\\surface\\export-importers.test.ts:85:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   'no importer: src/core/trial-compare.ts MIN_TRIALS',
    +   'no importer: src/delivery/web-devtools-checks.ts LAUNCH_ALIASES',
    +   'no importer: src/delivery/web-devtools-checks.ts LIFECYCLE_TOOLS',
    +   'no importer: src/probes/processes.ts PROCESS_LIST_MAX_BUFFER',
    +   'no importer: src/probes/processes.ts STRAY_MAX_ENTRIES',
    +   'no importer: src/state/claims.ts planningArtifactsOf'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'no importer: src/core/trial-compare.ts MIN_TRIALS'
    1: 'no importer: src/delivery/web-devtools-checks.ts LAUNCH_ALIASES'
    2: 'no importer: src/delivery/web-devtools-checks.ts LIFECYCLE_TOOLS'
    3: 'no importer: src/probes/processes.ts PROCESS_LIST_MAX_BUFFER'
    4: 'no importer: src/probes/processes.ts STRAY_MAX_ENTRIES'
    5: 'no importer: src/state/claims.ts planningArtifactsOf'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-EXPORT-IMPORTERS/tests/surface/export-importers.test.ts:86:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 2: an exported value with no importer is reported, and a type export is not [R1]
ok 2 - acceptance 2: an exported value with no importer is reported, and a type export is not [R1]
  ---
  duration_ms: 1.6868
  type: 'test'
  ...
# Subtest: acceptance 3: each importer form clears the names it covers from src, bin, scripts and bench; a test file clears none [R1]
ok 3 - acceptance 3: each importer form clears the names it covers from src, bin, scripts and bench; a test file clears none [R1]
  ---
  duration_ms: 2.9852
  type: 'test'
  ...
# Subtest: acceptance 4: a list entry is reported when it is not exported, a non-test file imports it, no test imports it or its reason is empty [R3]
ok 4 - acceptance 4: a list entry is reported when it is not exported, a non-test file imports it, no test imports it or its reason is empty [R3]
  ---
  duration_ms: 0.3818
  type: 'test'
  ...
# Subtest: acceptance 5: over the tree, no entry roots add exactly the six roots to the report [R2]
ok 5 - acceptance 5: over the tree, no entry roots add exactly the six roots to the report [R2]
  ---
  duration_ms: 3035.6753
  type: 'test'
  ...
1..5
# tests 5
# suites 0
# pass 4
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 5000.8018
```
