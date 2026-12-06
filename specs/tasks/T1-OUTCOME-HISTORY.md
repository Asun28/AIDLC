---
id: T1-OUTCOME-HISTORY
title: "The outcome bench builds the ruling set from git history, classifies each repeat R3 finding by whether its cited code predates decision 1, marks each finding followed by a change to its file, and reports the three"
status: merged
branch: T1-OUTCOME-HISTORY
worktree: D:\wt\AIDLC\T1-OUTCOME-HISTORY
plan_ref: plans/reliability-baseline.md#order-of-work
allow_paths:
  - bench/outcome/history.ts
  - bench/outcome/views/40-history.sql
  - bench/outcome/run.ts
  - bench/outcome/ingest.ts
  - bench/outcome/README.md
  - tests/surface/outcome-history.test.ts
  - tests/surface/outcome-ingest.test.ts
  - tests/surface/outcome-usage.test.ts
  - tests/surface/outcome-github.test.ts
  - specs/tasks/T1-OUTCOME-HISTORY.md
dod_command: npm run typecheck && node --test tests/surface/outcome-history.test.ts tests/surface/outcome-ingest.test.ts tests/surface/outcome-usage.test.ts tests/surface/outcome-github.test.ts
dod_exit: 0
requirements:
  - R1. `rulings(runner, base)` in `bench/outcome/history.ts` shall return one row per first-parent commit on the base whose message holds `user's ruling` or `user ruling` in any letter case, with `sha`, `date`, `subject`, `cards` (the card ids in the subject, in order), `successor` and `predecessor` (when the subject reads `<A> replaces <B>` with two card ids, else null) and `on` (the subject text after the first `ruling on ` that starts a word, in any letter case, else null).
  - R2. `rulingSet(rulings, tables)` shall return one row per ruling with the ruling's fields plus, for its `predecessor` (else its first card): the stop reason and detail of its last run, the `candidateSha`, `outcome` and `decision` of that run's last formal entry, the findings of that run that have no `resolvedAt` (`id`, `class`, `file`, `reason`; the tables hold no time for an entry, so a finding resolved after the last formal entry is not listed), and `successorMerged`; a ruling whose card has no run keeps null in those fields.
  - R3. `repeatBlocks(runner, tables)` shall return one row per formal finding raised at round 2 or later with `goalId`, `cardId`, `id`, `file`, `line` (from the first `@ <path>:<line>` of its reason when `<path>` is the finding's `file`, else null; the line of a later citation or of another file is never used; the finding's `file` and the cited path are each normalized to a repository-relative path with `.` and `..` segments resolved before any comparison and any git call, and a path that leaves the repository is `unknown` with no git call), `outsideDelta` and `predates`, where `first` is the `candidateSha` of the run's earliest formal entry with outcome `pass` or `block` and `at` the finding's `candidateSha`; earliest here, and next in R5, are by the order in which the run stores its entries, and the entry of a finding is the entry of its stage that records the finding's decision (or round and cycle), the last stored when several do; when no entry of that stage records it, as in records written before entries held a decision, it is the one `block` entry of that stage with the finding's `candidateSha`, and there is none (`unknown`) when no such entry or more than one exists; it is never the first of several entries that have that `candidateSha`.
  - R4. The `predates` value shall be `unknown` when the file, `first` or `at` is missing or either commit is not in the repository; with a line, `true` when the commit `git blame -L <line>,<line> <at> -- <file>` names is `first` or an ancestor of it and `false` otherwise (`unknown` with no error row for a line past the end of the file at `at`, found by counting its lines before the blame; a blame that fails is R6's); with no line, `true` when `git diff --quiet <first> <at> -- <file>` exits 0 and `file-changed` when it exits 1.
  - R5. `findingFixes(runner, tables)` shall return one row per finding that has a `file` and a `candidateSha`, with `changedAfter`: `true` when the file differs between that commit and the `candidateSha` of the next entry of the same run and stage with outcome `pass` or `block` and another `candidateSha`, `false` when it does not differ, and `unknown` when there is no such entry or a commit is not in the repository.
  - R6. A git command that fails in a way R4 and R5 do not name shall add one `history_errors` row with `command`, `exit` and the first line of its stderr, and the row it was computing takes `unknown`; the base is passed to git after `--end-of-options`, a base that is not a revision of the repository gives one `history_errors` row and no other git call by any function of the run (the finding rows are still written, each value `unknown`), and a `candidateSha` that is not 40 hex characters is `unknown` with no git call; hex letters are accepted in either case and compared in lower case; every git call passes the options that fix what it prints and decides against the git configuration of the repository and the user (no colour, the basic pattern type for the line count, no ignored revisions in a blame, no signature lines in a log), so no result changes with that configuration; and every git call runs with lazy fetching disabled, so a missing object is an error row and never a fetch.
  - R7. `run.ts` shall take `--no-history` and write `rulings.jsonl`, `ruling_set.jsonl`, `repeat_blocks.jsonl`, `finding_fixes.jsonl` and `history_errors.jsonl` beside the other tables through `writeTables` with the read-only directories `run.ts` already passes, their columns declared in `bench/outcome/ingest.ts` beside the existing ones; the `run.ts` spawns of `tests/surface/outcome-ingest.test.ts`, `tests/surface/outcome-usage.test.ts` and `tests/surface/outcome-github.test.ts` pass `--no-history`, so those tests read no history of the checkout they run in, and the `run.ts` spawns of `tests/surface/outcome-history.test.ts` pass `--no-usage` and `--no-github`; the one exception is the run of `tests/surface/outcome-github.test.ts` with neither `--no-usage` nor `--no-github` (T1-OUTCOME-GITHUB-2 acceptance 12), which starts in a fixture repository, passes no `--no-history` and is the one run with every stage on.
  - R8. `views/40-history.sql` shall define `summary_repeat_blocks` (the count and share of each `predates` value, and the count where `predates` is `true` and `outsideDelta` is not true or the reverse), `summary_true_defects` (per stage and perspective: findings raised, disputed, re-raised, and those on a card with a `mergeVerified` run that have `resolvedAt` and `changedAfter` `true`) and `summary_rulings` (rulings per calendar month, rulings per `on` value, card attempts per ruling, and the share of cards with `superseded_by` that are the `predecessor` of a ruling); in each view a null `on`, `stage`, `perspective`, `predates` or month is a group of its own, a null `predecessor` matches no card, a null count or flag is not counted, and a share whose denominator is 0 is null; card attempts per ruling is the number of rows of `card_attempts` divided by the number of rulings, one figure.
  - R9. `bench/outcome/README.md` shall state the ruling match, the `predates` rule with its four values, the true-defect proxy and that it cannot show whether a test or another reviewer would have caught the same defect.
acceptance:
  - 1. `tests/surface/outcome-history.test.ts`, in a real temporary git repository: `rulings` returns a commit titled `card: T1-A-2 replaces T1-A by the user's ruling on R3 decision 4` with `successor` `T1-A-2`, `predecessor` `T1-A` and `on` `R3 decision 4`; a commit whose body holds `USER RULING` with one card id and null `successor`; and not a commit that holds only `ruling`, nor one reached only through a merged side branch. [R1] [dod arm 2]
  - 2. Same file: `rulingSet` joins the first ruling to the last run of `T1-A` with its stop detail, the last formal entry, the one finding still open at it and `successorMerged` true, and gives null fields for a ruling whose card has no run. [R2] [dod arm 2]
  - 3. Same file, same repository: for a finding raised at round 2, `predates` is `true` when the cited line was last changed before the first reviewed commit, `false` when the repair changed it, `unknown` for a line past the end of the file, for a `candidateSha` that is not in the repository and for a finding with no `file`; with no line it is `true` for a file the repair did not touch and `file-changed` for one it did. A round 1 finding gives no row. [R3] [R4] [dod arm 2]
  - 4. Same file: `findingFixes` gives `true` for a finding whose file the next reviewed commit changed, `false` for one it left alone, and `unknown` for a finding of the last reviewed commit and for an entry that repeats the same `candidateSha`. [R5] [dod arm 2]
  - 5. Same file: a runner that exits 128 with `fatal: boom` on the blame of an existing line gives one `history_errors` row holding `fatal: boom` and `predates` `unknown` for that finding, with the other findings still classified. [R6] [dod arm 2]
  - 6. Same file, when a DuckDB binary is found, else skipped with the reason `no duckdb binary`: `run.ts` over the fixture prints `summary_repeat_blocks`, `summary_true_defects` and `summary_rulings` with hand-computed values, and `--no-history` writes none of the five files and exits 0. [R7] [R8] [dod arm 2]
  - 7. The README states R1 to R8 (reviewer-verified against the diff). [R9]
  - 8. `tests/surface/outcome-ingest.test.ts`, `tests/surface/outcome-usage.test.ts` and `tests/surface/outcome-github.test.ts` pass unchanged apart from `--no-history` in their `run.ts` spawns and the assertions of item 10, with and without a DuckDB binary. [R7] [dod arm 2]
  - 10. `tests/surface/outcome-github.test.ts`: its run with neither `--no-usage` nor `--no-github` passes no `--no-history`, exits 0 and writes the five history files beside the usage and GitHub files. [R7] [dod arm 2]
  - 11. Same file: with a base that is not a revision and tables that hold findings, the tables of the run hold one `history_errors` row and the runner was called once; for entries with the commits A, B, A in that order, a finding raised at the third has `changedAfter` `unknown`; a reason `x @ a.ts: see @ b.ts:1` with `file` `a.ts` gives a null `line`; a `candidateSha` in upper case and one in mixed case are classified as the same commit in lower case is, in `repeatBlocks` and in `findingFixes`; a finding whose stage has no entry with a decision is classified from the one `block` entry with its `candidateSha`, and is `unknown` when two `block` entries have it; a subject holding `overruling on x` gives a null `on`. [R1] [R3] [R5] [R6] [dod arm 2]
  - 12. Same file, in the real temporary git repository: with `grep.patternType` `fixed`, with `color.grep` `always`, with `color.ui` `always`, with `log.showSignature` `true` and with a `blame.ignoreRevsFile` that names the commit of the cited line, each set in the configuration of that repository, the rulings and the `predates` value of a finding on an existing line are what they are without the setting, with no `history_errors` row; the `log.showSignature` row holds unsigned commits only and is a regression check, not a proof of that option (non-goal). [R6] [dod arm 2]
  - 13. Same file: a finding whose `file` is `bench/../README.md` and that cites line 1 has the `predates` value of the same finding with `file` `README.md`; a `file` of `../x` is `unknown` with no git call; every git call of a run is made with lazy fetching disabled, asserted on the calls the runner received. [R3] [R6] [dod arm 2]
  - 9. Same file as item 1: a base of `--output=x` writes no file and gives one `history_errors` row, and a finding whose `candidateSha` is `--output=x` is `unknown` with no git call. [R6] [dod arm 2]
depends_on: [T1-OUTCOME-INGEST, T1-OUTCOME-GITHUB-2]
budget: 850
sweep: "New files, plus `bench/outcome/run.ts` and the README. `git log -i --grep=\"user's ruling\"` on main at 8156bf5 returns 23 commits, the recent ones titled `card: <A> replaces <B> by the user's ruling on <what>`. `ReviewFinding` (src/core/types.ts:503) holds `file`, `candidateSha`, `round`, `outsideDelta` and `resolvedAt`; the cited line is in `reason` as `@ file:line`. Git runs through the injectable runner, as `src/probes/git.ts` does. Amended on 2026-11-11 before the card started, from T1-OUTCOME-USAGE and T1-OUTCOME-GITHUB: the card runs after both successors merge, so the three stages disable each other in their test spawns; an option-shaped base or commit id was a decision 1 block on T1-OUTCOME-GITHUB, so R6 and acceptance 9 state it here; budget 700, since the three earlier cards came to 660, 760 and 1050 changed lines against plans of 450. Amended again after PR 257: `ingest.ts` is in scope for the column declarations, as it was for the two earlier stages, and R8 states what a missing value does in the views (lesson of T1-OUTCOME-GITHUB-2). Amended from R3 decision 1, which blocked 3817ea0f on four classes: invalid-base-continues-git, finding-entry-sha-alias, citation-line-file-mismatch and uppercase-sha-rejected; R3, R5, R6 and acceptance 11 state each. R3 decision 3 blocked 82b78013 on four findings; by the user's ruling of 2026-11-11 two are repaired (git-path-output-mismatch and lazy-fetch-network: R3, R6 and acceptance 13) and two are non-goals (git-blame-config-leak for a missing ignore file, and unsigned-signature-regression-test)."
forbid: [any change under src/ templates/ or .claude/, a git command that writes (checkout, reset, update-ref, gc, fetch), a dependency added to package.json, a network call]
non_goals: [rulings recorded only in chat or in a card body (not found; the README says so), a line cited as a range (the first line is used), pre-review findings in `repeat_blocks` (formal only), deciding whether a finding was a true defect (the proxy only; the labels are T1-OUTCOME-BASELINE), a `blame.ignoreRevsFile` that names a missing file (the blame fails and the row is `unknown` with an error row; left by the user's ruling of 2026-11-11), a `log.showSignature` test with a signed commit (it needs a signing key in the fixture; same ruling)]
hygiene: "Old candidate commits may be gone from the repository. `unknown` is a result, not a failure, and the views report its count."
doc_sync: bench/outcome/README.md
---

# T1-OUTCOME-HISTORY

## Deliverable
The ruling set, the repeat-block classification against decision 1, the findings followed by a fix, and their three views.

## Why
The stated cause of most replaced cards is R3 raising a new finding at each decision on code that was already there at decision 1. `outsideDelta` records that per file from the review side; `git blame` checks it per line from the repository side. The ruling set is the labelled data any later change to the gate is replayed against.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-history.test.ts tests/surface/outcome-ingest.test.ts tests/surface/outcome-usage.test.ts tests/surface/outcome-github.test.ts
```
- Expected exit code: 0
- Assertion: every acceptance test above passes; item 6 is skipped only where no DuckDB binary is found.

## Attempt evidence

Attempt 1. RED commit d2f58ca9 (a seam with the final signatures and empty results): 7 tests, 0 pass, 7 fail, each on its assertion. After RED the ids of the three findings of the second fixture run changed from G1 to G3 to F1 to F3, since `CardRun` accepts only `F<digits>`, and acceptance 9 got one more entry (mutant R6c).

Attempt 2 repairs the four findings of R3 decision 1 on 3817ea0f. RED commit 610a6856: 11 tests, 6 pass, 4 fail (the four of item 11, each on its assertion), 1 skipped. The fixture then got `cycle: 0` on its pre findings and acceptance 9 a `decision` on its entries, since the raising entry is now found by them.

Attempt 3 applies the ruling on entries stored without a decision and the word start of `ruling on `. RED commit 555a8559: 13 tests, 10 pass, 2 fail (`acceptance 11, no decision` and `acceptance 11, on`, each on its assertion), 1 skipped.

Attempt 4 repairs F5 of R3 decision 2 (git-grep-config-leak) for every git call. RED commit 0885dbe5: 18 tests, 13 pass, 4 fail, 1 skipped; `grep.patternType`, `color.grep`, `color.ui` and `blame.ignoreRevsFile` fail on the assertion, and `log.showSignature` passes at once, since no fixture commit is signed: it is a regression check only and does not prove `--no-show-signature` (F6, a non-goal by the owner's ruling).

Attempt 5 repairs F9 and F7 of R3 decision 3. RED commit 6a53fbb7: `acceptance 13` fails on its assertion (`b/../a.ts` gave `file-changed`, `../x` gave two error rows, no call carried the variable). F9 git-path-output-mismatch: `repoPath` normalises the finding's `file` and the cited path alike, and `grep`, `blame` and `diff` get that path; a path outside the repository is `unknown` with no call. F7 lazy-fetch-network: `gitOn`, the one wrapper, sets `GIT_NO_LAZY_FETCH=1` in the environment of every call (the runner's options carry one). F8, a `blame.ignoreRevsFile` naming a missing file, is a non-goal by the same ruling and is left as an error row and `unknown`.

DoD (attempt 5): `npm run typecheck` exit 0; the four test files exit 0 with `DUCKDB_BIN` (51 tests, 51 pass) and exit 0 without it (51 tests, 43 pass, 8 skipped `no duckdb binary`).

Attempt 6 (goal g-20261206023751-36681f, after a takeover of the expired lease of the earlier session). The branch was 1142 commits behind main. Merge 4c8be4ae takes origin/main at b761f894. Two files had conflicts. `run.ts` keeps main's `--summary`, `queryDuckdb` and `assertWritable`, and adds the history stage before the `--summary` check. The README keeps main's sections and adds `--no-history` to the intro, the command line, the flag list and the test paragraphs. No behaviour of `history.ts` or `40-history.sql` changed. Main's tree check T0-TEST-TEMP-SWEEP refused the test's own `mkdtempSync`. Commit ad4c5b33 takes the temporary directories from `tmpDir` in `tests/infra/helpers.ts` instead. No assertion changed.

RED (attempt 6), the merge commit 4c8be4ae, `TEMP` and `TMP` set to `D:\tmp\aidlc-red`, command `node --test --test-name-pattern "T0-TEST-TEMP-SWEEP acceptance 1" tests/surface/test-temp.test.ts`, exit 1, complete output:

```
TAP version 13
# Subtest: T0-TEST-TEMP-SWEEP acceptance 1: no mkdtemp call of tests/ lies outside a helper that registers its removal [R1] [R2]
not ok 1 - T0-TEST-TEMP-SWEEP acceptance 1: no mkdtemp call of tests/ lies outside a helper that registers its removal [R1] [R2]
  ---
  duration_ms: 1372.4373
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-OUTCOME-HISTORY\\tests\\surface\\test-temp.test.ts:84:1'
  failureType: 'testCodeFailure'
  error: |-
    2 sites outside the four helpers:
    tests/surface/outcome-history.test.ts:5 [module scope] reference of mkdtempSync
    tests/surface/outcome-history.test.ts:19 [tempDir] call of mkdtempSync
    + actual - expected
    
    + [
    +   'tests/surface/outcome-history.test.ts:5 [module scope] reference of mkdtempSync',
    +   'tests/surface/outcome-history.test.ts:19 [tempDir] call of mkdtempSync'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'tests/surface/outcome-history.test.ts:5 [module scope] reference of mkdtempSync'
    1: 'tests/surface/outcome-history.test.ts:19 [tempDir] call of mkdtempSync'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/tests/surface/test-temp.test.ts:86:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..1
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1983.8597
```

Guard sweep (attempt 6): the attempt adds no guard. The merge resolution keeps both sides of each conflict, and the history stage runs before the `--summary` check, as the table write did on the branch.

DoD (attempt 6, ad4c5b33): `npm run typecheck` exit 0; the four test files exit 0 with DuckDB on PATH (55 tests, 55 pass) and exit 0 without it (55 tests, 45 pass, 10 skipped `no duckdb binary`). The four extra tests since attempt 5 come from main.

Not covered by the card (issue 802): `tests/surface/outcome-summary.test.ts`, merged after the card was written, starts `run.ts` with `--no-usage --no-github` and no `--no-history`. With a DuckDB binary, its acceptance 2 now fails, since the summary holds the five history tables and the printed views hold the three history views. CI finds no DuckDB binary and skips it. The test is outside `allow_paths`, so this card leaves it as it is.

Attempt 7 repairs the three findings of R3 decision 1 on f88c8f81 (goal g-20261206023751-36681f).
- F1 ambiguous-finding-entry: `raisingEntry` in `history.ts` holds the entry rule of R3, and `repeatBlocks` and `findingFixes` both call it. `repeatBlocks` gives `unknown` with no git call when a finding has no raising entry. Sweep: `rulingSet` reads the last formal entry, not a raising entry, so R2 is unchanged.
- F2 escaped-citation-classified: the first cited path goes through `repoPath` as the `file` does. A path that leaves the repository or is absolute gives `unknown` with no git call. Sweep: `findingFixes` reads no citation.
- F3 uncaught-git-runner-error: `gitOn`, the one wrapper of every git call, catches a runner that throws. The call becomes one `history_errors` row with a null `exit` and the first line of the message. Sweep: `baseCommit`, `rulingsOf`, `holds`, `sameFile`, the `grep`, `blame` and `merge-base` calls all go through `gitOn`, and the test covers a base with a NUL.

Input forms and failure paths of the repair hunks, each with its test (`outcome-history.test.ts`):
- A finding with an entry of its decision: `acceptance 3`, `acceptance 11, case`. With no decision and one `block` entry of its commit: `acceptance 11, no decision in repeatBlocks` (`one`). With two such entries, with none, and with recorded decisions that miss its round: the same test (`two`, `recorded`).
- A first cited path that is `../x:1`, `../a.ts` with no line, or `/a.ts:1` before a valid citation: `acceptance 13, citation`. A cited path inside the repository: `acceptance 11, citation`, `acceptance 13`.
- A runner that throws on a `diff` in `repeatBlocks` and in `findingFixes`, and on the `rev-parse` of a base: `acceptance 5, thrown`. A runner that returns exit 128: `acceptance 5`.

RED (attempt 7), commit 13d7f7b2, `TEMP` and `TMP` set to `D:	mpaidlc-red`, command `node --test --test-name-pattern "no decision in repeatBlocks|acceptance 13, citation|acceptance 5, thrown" tests/surface/outcome-history.test.ts`, exit 1, complete output:

```
TAP version 13
# Subtest: T1-OUTCOME-HISTORY acceptance 11, no decision in repeatBlocks: a finding is classified from the one block entry with its candidateSha, and is unknown with no git call when two block entries have it or when no entry records it [R3]
not ok 1 - T1-OUTCOME-HISTORY acceptance 11, no decision in repeatBlocks: a finding is classified from the one block entry with its candidateSha, and is unknown with no git call when two block entries have it or when no entry records it [R3]
  ---
  duration_ms: 4518.3229
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-OUTCOME-HISTORY\\tests\\surface\\outcome-history.test.ts:272:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        [
          [
            'F1',
    +       'true'
    -       'unknown'
          ],
          [
            'F2',
    +       'true'
    -       'unknown'
          ]
        ],
    +   [
    +     'git rev-parse --verify --quiet --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8^{commit}',
    +     'git --literal-pathspecs grep -a -c -z --basic-regexp --no-color --no-recurse-submodules -e $ 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 -- a.ts',
    +     'git blame --porcelain --ignore-revs-file= --no-textconv --diff-algorithm=myers --indent-heuristic -L 1,1 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 -- a.ts',
    +     'git merge-base --is-ancestor 23ad5ab06a362f9d6ec3292bb0003b7b305cf5a4 24199bbbf12a73d215f90ec0ecd540686d9cd8d8',
    +     'git rev-parse --verify --quiet --end-of-options 03e1a44e07ca4e92687807756b146bc23029db95^{commit}',
    +     'git --literal-pathspecs grep -a -c -z --basic-regexp --no-color --no-recurse-submodules -e $ 03e1a44e07ca4e92687807756b146bc23029db95 -- a.ts',
    +     'git blame --porcelain --ignore-revs-file= --no-textconv --diff-algorithm=myers --indent-heuristic -L 1,1 03e1a44e07ca4e92687807756b146bc23029db95 -- a.ts'
    +   ]
    -   []
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0:
        0: 'F1'
        1: 'unknown'
      1:
        0: 'F2'
        1: 'unknown'
    1:
  actual:
    0:
      0:
        0: 'F1'
        1: 'true'
      1:
        0: 'F2'
        1: 'true'
    1:
      0: 'git rev-parse --verify --quiet --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8^{commit}'
      1: 'git --literal-pathspecs grep -a -c -z --basic-regexp --no-color --no-recurse-submodules -e $ 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 -- a.ts'
      2: 'git blame --porcelain --ignore-revs-file= --no-textconv --diff-algorithm=myers --indent-heuristic -L 1,1 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 -- a.ts'
      3: 'git merge-base --is-ancestor 23ad5ab06a362f9d6ec3292bb0003b7b305cf5a4 24199bbbf12a73d215f90ec0ecd540686d9cd8d8'
      4: 'git rev-parse --verify --quiet --end-of-options 03e1a44e07ca4e92687807756b146bc23029db95^{commit}'
      5: 'git --literal-pathspecs grep -a -c -z --basic-regexp --no-color --no-recurse-submodules -e $ 03e1a44e07ca4e92687807756b146bc23029db95 -- a.ts'
      6: 'git blame --porcelain --ignore-revs-file= --no-textconv --diff-algorithm=myers --indent-heuristic -L 1,1 03e1a44e07ca4e92687807756b146bc23029db95 -- a.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/tests/surface/outcome-history.test.ts:283:12)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T1-OUTCOME-HISTORY acceptance 13, citation: a first citation whose path leaves the repository or is absolute is unknown with no git call, whatever the file [R3]
not ok 2 - T1-OUTCOME-HISTORY acceptance 13, citation: a first citation whose path leaves the repository or is absolute is unknown with no git call, whatever the file [R3]
  ---
  duration_ms: 133.6977
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-OUTCOME-HISTORY\\tests\\surface\\outcome-history.test.ts:287:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    ... Skipped lines
    
      [
        [
          [
            'F1',
    +       'file-changed'
    -       'unknown'
          ],
          [
            'F2',
    +       'file-changed'
    -       'unknown'
          ],
          [
            'F3',
    +       'file-changed'
    -       'unknown'
          ]
        ],
        [
          [
            'F1',
    ...
        [],
    +   [
    +     'git rev-parse --verify --quiet --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8^{commit}',
    +     'git rev-parse --verify --quiet --end-of-options 5dd68f9af4c0df4a39476af0fa3091c9a83b972a^{commit}',
    +     'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 5dd68f9af4c0df4a39476af0fa3091c9a83b972a -- a.ts'
    +   ]
    -   []
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0:
        0: 'F1'
        1: 'unknown'
      1:
        0: 'F2'
        1: 'unknown'
      2:
        0: 'F3'
        1: 'unknown'
    1:
      0:
        0: 'F1'
        1: ~
      1:
        0: 'F2'
        1: ~
      2:
        0: 'F3'
        1: ~
    2:
    3:
  actual:
    0:
      0:
        0: 'F1'
        1: 'file-changed'
      1:
        0: 'F2'
        1: 'file-changed'
      2:
        0: 'F3'
        1: 'file-changed'
    1:
      0:
        0: 'F1'
        1: ~
      1:
        0: 'F2'
        1: ~
      2:
        0: 'F3'
        1: ~
    2:
    3:
      0: 'git rev-parse --verify --quiet --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8^{commit}'
      1: 'git rev-parse --verify --quiet --end-of-options 5dd68f9af4c0df4a39476af0fa3091c9a83b972a^{commit}'
      2: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 5dd68f9af4c0df4a39476af0fa3091c9a83b972a -- a.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/tests/surface/outcome-history.test.ts:291:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: T1-OUTCOME-HISTORY acceptance 5, thrown: a runner that throws, as spawnSync does for a NUL in an argument, is one history_errors row with a null exit, the value unknown and the other findings still classified [R6]
not ok 3 - T1-OUTCOME-HISTORY acceptance 5, thrown: a runner that throws, as spawnSync does for a NUL in an argument, is one history_errors row with a null exit, the value unknown and the other findings still classified [R6]
  ---
  duration_ms: 78.2637
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-OUTCOME-HISTORY\\tests\\surface\\outcome-history.test.ts:294:1'
  failureType: 'testCodeFailure'
  error: "The argument 'args[10]' must be a string without null bytes. Received 'a\\x00.ts'"
  code: 'ERR_INVALID_ARG_VALUE'
  name: 'TypeError'
  stack: |-
    validateArgumentNullCheck (node:child_process:999:11)
    validateArgumentsNullCheck (node:child_process:1006:5)
    normalizeSpawnArguments (node:child_process:584:3)
    spawnSync (node:child_process:861:8)
    file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/src/probes/exec.ts:192:15
    file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/tests/surface/outcome-history.test.ts:35:72
    file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/bench/outcome/history.ts:54:15
    sameFile (file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/bench/outcome/history.ts:71:16)
    predates (file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/bench/outcome/history.ts:143:18)
    blocksOf (file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/bench/outcome/history.ts:179:143)
  ...
1..3
# tests 3
# suites 0
# pass 0
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 5128.5178
```

Guard sweep (attempt 7), each guard with its loosened form, run against `outcome-history.test.ts` and then restored:
- `raisingEntry(entries, f, at) >= 0` in `repeatBlocks`, removed: `acceptance 11, no decision in repeatBlocks` fails.
- `citedPath !== null` in `repeatBlocks`, removed: `acceptance 13, citation` fails.
- The `try`/`catch` around the runner in `gitOn`, removed: `acceptance 5, thrown` fails.
- equivalent: `at !== null` in the `block` fallback of `raisingEntry`. With a null `at`, `predates` returns `unknown` before any git call, and `findingFixes` skips the finding, so no input tells the two forms apart.

DoD (attempt 7, 2865d077): `npm run typecheck` exit 0; the four test files exit 0 with DuckDB on PATH (58 tests, 58 pass) and exit 0 without it (58 tests, 48 pass, 10 skipped `no duckdb binary`). The repros of F1 to F3 are recorded with `aidlc review repro` after this attempt.

Attempt 8 repairs the two findings of R3 decision 2 on 2725ad1c (goal g-20261206023751-36681f).
- F2 escaped-citation-classified, raised again: `CITED` read `@ C:/outside/x:1` as the path `C`. A drive letter and its colon now belong to the path when no digit follows the colon, so `repoPath` refuses the path and the finding is `unknown` with no git call. `@ C:2` stays the path `C` at line 2. Sweep: `CITED` is the one citation reader; the stored `file` already went through the drive check of `repoPath`.
- F4 diff-orderfile-config-leak: `sameFile` passes `-O/dev/null`, which clears `diff.orderFile`. Both readers call `sameFile`, so `repeatBlocks` and `findingFixes` are repaired together. Sweep of the class over every command: `grep.lineNumber`, `grep.column`, `grep.fullName` and `core.quotePath` were set one at a time on a scratch repository, and `grep -c -z` printed the same bytes; `diff.relative` changes nothing in the root of the checkout; `log` prints only `%H`, `%cI` and `%B`, which no `log.*` or `notes.*` setting changes; `rev-parse --verify` and `merge-base --is-ancestor` print or answer the same under every setting.

Input forms and failure paths of the repair hunks, each with its test (`outcome-history.test.ts`):
- A first citation `C:/outside/a.ts:1`, `C:\outside\a.ts:1`, `C:/outside/x:1` with the file `C`, and `C:x`: `acceptance 13, drive`, each `unknown` with no git call. `C:2` with the file `C`: the same test, line 2. Citations without a drive letter: `acceptance 3`, `acceptance 11, citation`, `acceptance 13, citation`.
- `diff.orderFile` naming a missing file, for `repeatBlocks` and `findingFixes`: `acceptance 12: with diff.orderFile ...`. The acceptance 12 loop now also compares `findingFixes` with its value before the setting, for all six settings.

RED (attempt 8), commit d708f838, `TEMP` and `TMP` set to `D:\tmp\aidlc-red`, command `node --test --test-name-pattern "acceptance 13, drive|acceptance 12: with diff.orderFile" tests/surface/outcome-history.test.ts`, exit 1, complete output:

```
TAP version 13
# Subtest: T1-OUTCOME-HISTORY acceptance 13, drive: a first citation with a drive letter, with a slash or a backslash, is unknown with no git call, and a one-letter path followed by a line number is that path and line [R3]
not ok 1 - T1-OUTCOME-HISTORY acceptance 13, drive: a first citation with a drive letter, with a slash or a backslash, is unknown with no git call, and a one-letter path followed by a line number is that path and line [R3]
  ---
  duration_ms: 3748.5129
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-OUTCOME-HISTORY\\tests\\surface\\outcome-history.test.ts:294:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    ... Skipped lines
    
      [
        [
          [
            'F1',
    +       'file-changed'
    -       'unknown'
          ],
          [
            'F2',
    +       'file-changed'
    -       'unknown'
          ],
          [
            'F3',
    +       'true'
    -       'unknown'
          ],
          [
            'F4',
    +       'true'
    -       'unknown'
          ]
        ],
        [
          [
            'F1',
    ...
        [],
    +   [
    +     'git rev-parse --verify --quiet --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8^{commit}',
    +     'git rev-parse --verify --quiet --end-of-options 5dd68f9af4c0df4a39476af0fa3091c9a83b972a^{commit}',
    +     'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 5dd68f9af4c0df4a39476af0fa3091c9a83b972a -- a.ts',
    +     'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 5dd68f9af4c0df4a39476af0fa3091c9a83b972a -- C'
    +   ]
    -   []
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0:
        0: 'F1'
        1: 'unknown'
      1:
        0: 'F2'
        1: 'unknown'
      2:
        0: 'F3'
        1: 'unknown'
      3:
        0: 'F4'
        1: 'unknown'
    1:
      0:
        0: 'F1'
        1: ~
      1:
        0: 'F2'
        1: ~
      2:
        0: 'F3'
        1: ~
      3:
        0: 'F4'
        1: ~
    2:
    3:
  actual:
    0:
      0:
        0: 'F1'
        1: 'file-changed'
      1:
        0: 'F2'
        1: 'file-changed'
      2:
        0: 'F3'
        1: 'true'
      3:
        0: 'F4'
        1: 'true'
    1:
      0:
        0: 'F1'
        1: ~
      1:
        0: 'F2'
        1: ~
      2:
        0: 'F3'
        1: ~
      3:
        0: 'F4'
        1: ~
    2:
    3:
      0: 'git rev-parse --verify --quiet --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8^{commit}'
      1: 'git rev-parse --verify --quiet --end-of-options 5dd68f9af4c0df4a39476af0fa3091c9a83b972a^{commit}'
      2: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 5dd68f9af4c0df4a39476af0fa3091c9a83b972a -- a.ts'
      3: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 5dd68f9af4c0df4a39476af0fa3091c9a83b972a -- C'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/tests/surface/outcome-history.test.ts:298:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T1-OUTCOME-HISTORY acceptance 12: with diff.orderFile set in the repository the rulings, every predates value and every changedAfter value are what they are without it, with no history_errors row [R6]
not ok 2 - T1-OUTCOME-HISTORY acceptance 12: with diff.orderFile set in the repository the rulings, every predates value and every changedAfter value are what they are without it, with no history_errors row [R6]
  ---
  duration_ms: 1729.5357
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-OUTCOME-HISTORY\\tests\\surface\\outcome-history.test.ts:335:3'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    ... Skipped lines
    
      [
        {
          errors: [],
          rows: [
            {
    ...
        {
    +     errors: [
    +       {
    +         command: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 5dd68f9af4c0df4a39476af0fa3091c9a83b972a -- b.ts',
    +         exit: 128,
    +         stderr: "fatal: failed to read orderfile 'D:\\tmp\\aidlc-red\\aidlc-outcome-history-E0bAGo\\missing-order': No such file or directory"
    +       }
    +     ],
    -     errors: [],
          rows: [
            {
              cardId: 'T1-A',
              file: 'a.ts',
              goalId: 'g-1',
    ...
              outsideDelta: true,
    +         predates: 'unknown'
    -         predates: 'file-changed'
            },
            {
              cardId: 'T1-A',
              file: 'a.ts',
              goalId: 'g-1',
    ...
        {
    +     errors: [
    +       {
    +         command: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 5dd68f9af4c0df4a39476af0fa3091c9a83b972a -- a.ts',
    +         exit: 128,
    +         stderr: "fatal: failed to read orderfile 'D:\\tmp\\aidlc-red\\aidlc-outcome-history-E0bAGo\\missing-order': No such file or directory"
    +       },
    +       {
    +         command: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none --end-of-options 5dd68f9af4c0df4a39476af0fa3091c9a83b972a 03e1a44e07ca4e92687807756b146bc23029db95 -- c.ts',
    +         exit: 128,
    +         stderr: "fatal: failed to read orderfile 'D:\\tmp\\aidlc-red\\aidlc-outcome-history-E0bAGo\\missing-order': No such file or directory"
    +       }
    +     ],
    -     errors: [],
          rows: [
            {
              candidateSha: '24199bbbf12a73d215f90ec0ecd540686d9cd8d8',
              cardId: 'T1-A',
    +         changedAfter: 'unknown',
    -         changedAfter: 'true',
              file: 'a.ts',
              goalId: 'g-1',
              id: 'F1'
            },
            {
    ...
              cardId: 'T1-A',
    +         changedAfter: 'unknown',
    -         changedAfter: 'true',
              file: 'c.ts',
              goalId: 'g-1',
              id: 'F5'
            },
            {
    ...
              cardId: 'T1-A-2',
    +         changedAfter: 'unknown',
    -         changedAfter: 'true',
              file: 'a.ts',
              goalId: 'g-3',
              id: 'F1'
            },
            {
    ...
              cardId: 'T1-A-2',
    +         changedAfter: 'unknown',
    -         changedAfter: 'true',
              file: 'a.ts',
              goalId: 'g-3',
              id: 'F3'
            }
          ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      rows:
        0:
          sha: 'c442797ca6a8b780ab957802dfebc5d553d534da'
          date: '2026-02-07T00:00:00.000Z'
          subject: 'card: T1-D-2 replaces T1-D by the user ruling on R3 decision 4'
          cards:
            0: 'T1-D-2'
            1: 'T1-D'
          successor: 'T1-D-2'
          predecessor: 'T1-D'
          on: 'R3 decision 4'
        1:
          sha: '9752cc283839b486497a9b3dc878c0defbb34f5d'
          date: '2026-02-06T00:00:00.000Z'
          subject: 'card: T1-B is bounded before it starts'
          cards:
            0: 'T1-B'
          successor: ~
          predecessor: ~
          on: ~
        2:
          sha: 'b6996b73616e9f8fd66d9bd73b35387cf801dcf8'
          date: '2026-01-05T00:00:00.000Z'
          subject: "card: T1-A-2 replaces T1-A by the user's ruling on R3 decision 4"
          cards:
            0: 'T1-A-2'
            1: 'T1-A'
          successor: 'T1-A-2'
          predecessor: 'T1-A'
          on: 'R3 decision 4'
      errors:
    1:
      rows:
        0:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F2'
          file: 'a.ts'
          line: 1
          outsideDelta: true
          predates: 'true'
        1:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F3'
          file: 'a.ts'
          line: 2
          outsideDelta: false
          predates: 'false'
        2:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F4'
          file: 'a.ts'
          line: 9
          outsideDelta: ~
          predates: 'unknown'
        3:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F5'
          file: 'c.ts'
          line: ~
          outsideDelta: ~
          predates: 'true'
        4:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F6'
          file: 'b.ts'
          line: ~
          outsideDelta: true
          predates: 'file-changed'
        5:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F7'
          file: 'a.ts'
          line: 1
          outsideDelta: ~
          predates: 'unknown'
        6:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F8'
          file: ~
          line: ~
          outsideDelta: ~
          predates: 'unknown'
        7:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F9'
          file: 'a.ts'
          line: 3
          outsideDelta: true
          predates: 'true'
      errors:
    2:
      rows:
        0:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F1'
          file: 'a.ts'
          candidateSha: '24199bbbf12a73d215f90ec0ecd540686d9cd8d8'
          changedAfter: 'true'
        1:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F2'
          file: 'a.ts'
          candidateSha: '5dd68f9af4c0df4a39476af0fa3091c9a83b972a'
          changedAfter: 'false'
        2:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F3'
          file: 'a.ts'
          candidateSha: '5dd68f9af4c0df4a39476af0fa3091c9a83b972a'
          changedAfter: 'false'
        3:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F4'
          file: 'a.ts'
          candidateSha: '5dd68f9af4c0df4a39476af0fa3091c9a83b972a'
          changedAfter: 'false'
        4:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F5'
          file: 'c.ts'
          candidateSha: '5dd68f9af4c0df4a39476af0fa3091c9a83b972a'
          changedAfter: 'true'
        5:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F6'
          file: 'b.ts'
          candidateSha: '5dd68f9af4c0df4a39476af0fa3091c9a83b972a'
          changedAfter: 'false'
        6:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F7'
          file: 'a.ts'
          candidateSha: 'ffffffffffffffffffffffffffffffffffffffff'
          changedAfter: 'unknown'
        7:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F9'
          file: 'a.ts'
          candidateSha: '03e1a44e07ca4e92687807756b146bc23029db95'
          changedAfter: 'unknown'
        8:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F11'
          file: 'a.ts'
          candidateSha: '24199bbbf12a73d215f90ec0ecd540686d9cd8d8'
          changedAfter: 'unknown'
        9:
          goalId: 'g-3'
          cardId: 'T1-A-2'
          id: 'F1'
          file: 'a.ts'
          candidateSha: '24199bbbf12a73d215f90ec0ecd540686d9cd8d8'
          changedAfter: 'true'
        10:
          goalId: 'g-3'
          cardId: 'T1-A-2'
          id: 'F2'
          file: 'c.ts'
          candidateSha: '24199bbbf12a73d215f90ec0ecd540686d9cd8d8'
          changedAfter: 'false'
        11:
          goalId: 'g-3'
          cardId: 'T1-A-2'
          id: 'F3'
          file: 'a.ts'
          candidateSha: '24199bbbf12a73d215f90ec0ecd540686d9cd8d8'
          changedAfter: 'true'
      errors:
  actual:
    0:
      rows:
        0:
          sha: 'c442797ca6a8b780ab957802dfebc5d553d534da'
          date: '2026-02-07T00:00:00.000Z'
          subject: 'card: T1-D-2 replaces T1-D by the user ruling on R3 decision 4'
          cards:
            0: 'T1-D-2'
            1: 'T1-D'
          successor: 'T1-D-2'
          predecessor: 'T1-D'
          on: 'R3 decision 4'
        1:
          sha: '9752cc283839b486497a9b3dc878c0defbb34f5d'
          date: '2026-02-06T00:00:00.000Z'
          subject: 'card: T1-B is bounded before it starts'
          cards:
            0: 'T1-B'
          successor: ~
          predecessor: ~
          on: ~
        2:
          sha: 'b6996b73616e9f8fd66d9bd73b35387cf801dcf8'
          date: '2026-01-05T00:00:00.000Z'
          subject: "card: T1-A-2 replaces T1-A by the user's ruling on R3 decision 4"
          cards:
            0: 'T1-A-2'
            1: 'T1-A'
          successor: 'T1-A-2'
          predecessor: 'T1-A'
          on: 'R3 decision 4'
      errors:
    1:
      rows:
        0:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F2'
          file: 'a.ts'
          line: 1
          outsideDelta: true
          predates: 'true'
        1:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F3'
          file: 'a.ts'
          line: 2
          outsideDelta: false
          predates: 'false'
        2:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F4'
          file: 'a.ts'
          line: 9
          outsideDelta: ~
          predates: 'unknown'
        3:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F5'
          file: 'c.ts'
          line: ~
          outsideDelta: ~
          predates: 'true'
        4:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F6'
          file: 'b.ts'
          line: ~
          outsideDelta: true
          predates: 'unknown'
        5:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F7'
          file: 'a.ts'
          line: 1
          outsideDelta: ~
          predates: 'unknown'
        6:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F8'
          file: ~
          line: ~
          outsideDelta: ~
          predates: 'unknown'
        7:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F9'
          file: 'a.ts'
          line: 3
          outsideDelta: true
          predates: 'true'
      errors:
        0:
          command: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 5dd68f9af4c0df4a39476af0fa3091c9a83b972a -- b.ts'
          exit: 128
          stderr: "fatal: failed to read orderfile 'D:\\tmp\\aidlc-red\\aidlc-outcome-history-E0bAGo\\missing-order': No such file or directory"
    2:
      rows:
        0:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F1'
          file: 'a.ts'
          candidateSha: '24199bbbf12a73d215f90ec0ecd540686d9cd8d8'
          changedAfter: 'unknown'
        1:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F2'
          file: 'a.ts'
          candidateSha: '5dd68f9af4c0df4a39476af0fa3091c9a83b972a'
          changedAfter: 'false'
        2:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F3'
          file: 'a.ts'
          candidateSha: '5dd68f9af4c0df4a39476af0fa3091c9a83b972a'
          changedAfter: 'false'
        3:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F4'
          file: 'a.ts'
          candidateSha: '5dd68f9af4c0df4a39476af0fa3091c9a83b972a'
          changedAfter: 'false'
        4:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F5'
          file: 'c.ts'
          candidateSha: '5dd68f9af4c0df4a39476af0fa3091c9a83b972a'
          changedAfter: 'unknown'
        5:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F6'
          file: 'b.ts'
          candidateSha: '5dd68f9af4c0df4a39476af0fa3091c9a83b972a'
          changedAfter: 'false'
        6:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F7'
          file: 'a.ts'
          candidateSha: 'ffffffffffffffffffffffffffffffffffffffff'
          changedAfter: 'unknown'
        7:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F9'
          file: 'a.ts'
          candidateSha: '03e1a44e07ca4e92687807756b146bc23029db95'
          changedAfter: 'unknown'
        8:
          goalId: 'g-1'
          cardId: 'T1-A'
          id: 'F11'
          file: 'a.ts'
          candidateSha: '24199bbbf12a73d215f90ec0ecd540686d9cd8d8'
          changedAfter: 'unknown'
        9:
          goalId: 'g-3'
          cardId: 'T1-A-2'
          id: 'F1'
          file: 'a.ts'
          candidateSha: '24199bbbf12a73d215f90ec0ecd540686d9cd8d8'
          changedAfter: 'unknown'
        10:
          goalId: 'g-3'
          cardId: 'T1-A-2'
          id: 'F2'
          file: 'c.ts'
          candidateSha: '24199bbbf12a73d215f90ec0ecd540686d9cd8d8'
          changedAfter: 'false'
        11:
          goalId: 'g-3'
          cardId: 'T1-A-2'
          id: 'F3'
          file: 'a.ts'
          candidateSha: '24199bbbf12a73d215f90ec0ecd540686d9cd8d8'
          changedAfter: 'unknown'
      errors:
        0:
          command: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 5dd68f9af4c0df4a39476af0fa3091c9a83b972a -- a.ts'
          exit: 128
          stderr: "fatal: failed to read orderfile 'D:\\tmp\\aidlc-red\\aidlc-outcome-history-E0bAGo\\missing-order': No such file or directory"
        1:
          command: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none --end-of-options 5dd68f9af4c0df4a39476af0fa3091c9a83b972a 03e1a44e07ca4e92687807756b146bc23029db95 -- c.ts'
          exit: 128
          stderr: "fatal: failed to read orderfile 'D:\\tmp\\aidlc-red\\aidlc-outcome-history-E0bAGo\\missing-order': No such file or directory"
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/tests/surface/outcome-history.test.ts:344:14)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
  ...
1..2
# tests 2
# suites 0
# pass 0
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 5935.894
```

Guard sweep (attempt 8), each guard with its loosened form, run against `outcome-history.test.ts` and then restored:
- The drive prefix `(?:[A-Za-z]:(?!\d))?` in `CITED`, removed: `acceptance 13, drive` fails.
- Its lookahead `(?!\d)`, removed: `acceptance 13, drive` fails (`C:2` loses its line).
- `-O/dev/null` in `sameFile`, removed: `acceptance 12: with diff.orderFile ...` fails.

DoD (attempt 8, cbc5bd39): `npm run typecheck` exit 0; the four test files exit 0 with DuckDB on PATH (60 tests, 60 pass) and exit 0 without it (60 tests, 50 pass, 10 skipped `no duckdb binary`). The repros of F2 (raised again) and F4 are recorded with `aidlc review repro` after this attempt.

Attempt 8 was withdrawn before R3 decided it: commit 75920407 corrected the finding ids in this evidence, and the bound candidate was still 909cf831. Attempt 9 is the same code on 75920407.

Attempt 10 repairs R3 decision 3 on 75920407 (goal g-20261206023751-36681f): two findings raised again on F2 and one new finding, F5.
- F2 escaped-citation-classified, raised again twice. `@ ./C:/outside/x:1` was read as `./C`, and a stored file `./C:/outside/x` passed `repoPath` and became `C:/x`-shaped. `CITED` now reads a drive letter and its colon wherever the letter starts the path or follows a separator, and `repoPath` refuses a drive path after it resolves the dot segments too. Sweep: `repoPath` is the one path check of the stored `file` (both readers) and of the cited path; `CITED` is the one citation reader.
- F5 backslash-fixture-escape-loss: the backslash case of `acceptance 13, drive` was `'y @ C:\outside\a.ts:1'`, whose value holds no backslash. It is now a `String.raw` literal, and the test asserts the value holds two backslashes. The code already refused that path, so this repair changes the test only.

Input forms and failure paths of the repair hunks, each with its test (`outcome-history.test.ts`):
- Citations `./C:/outside/x:1` and `.\C:\outside\x:1`, files `./C:/outside/x` and `b/../C:/outside/x`, in `repeatBlocks` and `findingFixes`: `acceptance 13, dot drive`, each `unknown` with no error row. Citations `a.ts:x:1`, `C: see` and `C:` at the end: the same test, each a path with no line.
- `C:/outside/a.ts:1`, `C:\outside\a.ts:1` (two backslashes, asserted), `C:/outside/x:1`, `C:x` and `C:2`: `acceptance 13, drive`.

RED (attempt 10), commit 3337b2e3, `TEMP` and `TMP` set to `D:\tmp\aidlc-red`, command `node --test --test-name-pattern "acceptance 13, dot drive|acceptance 13, drive" tests/surface/outcome-history.test.ts`, exit 1, complete output (`acceptance 13, drive` passes, since only its fixture was wrong):

```
TAP version 13
# Subtest: T1-OUTCOME-HISTORY acceptance 13, drive: a first citation with a drive letter, with a slash or a backslash, is unknown with no git call, and a one-letter path followed by a line number is that path and line [R3]
ok 1 - T1-OUTCOME-HISTORY acceptance 13, drive: a first citation with a drive letter, with a slash or a backslash, is unknown with no git call, and a one-letter path followed by a line number is that path and line [R3]
  ---
  duration_ms: 12925.4275
  type: 'test'
  ...
# Subtest: T1-OUTCOME-HISTORY acceptance 13, dot drive: a citation or a file whose drive letter follows dot segments is unknown with no git call in both readers, and a letter and colon inside a name end the cited path [R3]
not ok 2 - T1-OUTCOME-HISTORY acceptance 13, dot drive: a citation or a file whose drive letter follows dot segments is unknown with no git call in both readers, and a letter and colon inside a name end the cited path [R3]
  ---
  duration_ms: 443.4246
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-OUTCOME-HISTORY\\tests\\surface\\outcome-history.test.ts:306:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    ... Skipped lines
    
      [
        [
          [
            'F1',
    +       'file-changed'
    -       'unknown'
          ],
          [
            'F2',
    +       'file-changed'
    -       'unknown'
          ],
          [
            'F3',
            'unknown'
          ],
    ...
        ],
    +   [
    +     {
    +       command: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none -O/dev/null --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 5dd68f9af4c0df4a39476af0fa3091c9a83b972a -- C:/outside/x',
    +       exit: 128,
    +       stderr: "fatal: Invalid path 'C:/outside': No such file or directory"
    +     }
    +   ],
    +   [
    +     {
    +       command: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none -O/dev/null --end-of-options 5dd68f9af4c0df4a39476af0fa3091c9a83b972a 03e1a44e07ca4e92687807756b146bc23029db95 -- C:/outside/x',
    +       exit: 128,
    +       stderr: "fatal: Invalid path 'C:/outside': No such file or directory"
    +     }
    +   ]
    -   [],
    -   []
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0:
      0:
        0: 'F1'
        1: 'unknown'
      1:
        0: 'F2'
        1: 'unknown'
      2:
        0: 'F3'
        1: 'unknown'
      3:
        0: 'F4'
        1: 'unknown'
    1:
      0:
        0: 'F1'
        1: ~
      1:
        0: 'F2'
        1: ~
      2:
        0: 'F3'
        1: ~
      3:
        0: 'F4'
        1: ~
    2:
      0:
        0: 'F1'
        1: 'false'
      1:
        0: 'F2'
        1: 'false'
      2:
        0: 'F3'
        1: 'unknown'
      3:
        0: 'F4'
        1: 'unknown'
    3:
    4:
  actual:
    0:
      0:
        0: 'F1'
        1: 'file-changed'
      1:
        0: 'F2'
        1: 'file-changed'
      2:
        0: 'F3'
        1: 'unknown'
      3:
        0: 'F4'
        1: 'unknown'
    1:
      0:
        0: 'F1'
        1: ~
      1:
        0: 'F2'
        1: ~
      2:
        0: 'F3'
        1: ~
      3:
        0: 'F4'
        1: ~
    2:
      0:
        0: 'F1'
        1: 'false'
      1:
        0: 'F2'
        1: 'false'
      2:
        0: 'F3'
        1: 'unknown'
      3:
        0: 'F4'
        1: 'unknown'
    3:
      0:
        command: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none -O/dev/null --end-of-options 24199bbbf12a73d215f90ec0ecd540686d9cd8d8 5dd68f9af4c0df4a39476af0fa3091c9a83b972a -- C:/outside/x'
        exit: 128
        stderr: "fatal: Invalid path 'C:/outside': No such file or directory"
    4:
      0:
        command: 'git --literal-pathspecs diff --quiet --no-ext-diff --no-textconv --ignore-submodules=none -O/dev/null --end-of-options 5dd68f9af4c0df4a39476af0fa3091c9a83b972a 03e1a44e07ca4e92687807756b146bc23029db95 -- C:/outside/x'
        exit: 128
        stderr: "fatal: Invalid path 'C:/outside': No such file or directory"
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/tests/surface/outcome-history.test.ts:312:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
1..2
# tests 2
# suites 0
# pass 1
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 13845.1126
```

Guard sweep (attempt 10), each guard with its loosened form, run against `outcome-history.test.ts` and then restored:
- The drive check of `repoPath` after the dot segments are resolved, removed: `acceptance 13, dot drive` fails.
- The look-behind of the drive alternative in `CITED` (letter at the start or after a separator), removed: `acceptance 13, dot drive` fails (`a.ts:x:1` gets line 1).
- The look-ahead `(?![\d\s]|$)`, loosened to `(?!\d)`: `acceptance 13, dot drive` fails (`C: see` and `C:`).
- The drive alternative, removed: `acceptance 13, drive` and `acceptance 13, dot drive` fail.

DoD (attempt 10, bf2214b3): `npm run typecheck` exit 0; the four test files exit 0 with DuckDB on PATH (61 tests, 61 pass) and exit 0 without it (61 tests, 51 pass, 10 skipped `no duckdb binary`). The repro of F2 is recorded with `aidlc review repro` after this attempt; F5 is a test defect, so a repro of it passes on both candidates.

Attempt 11 repairs F6 of R3 decision 4 on f9c4abfb, after the owner's continuation (`aidlc card continue T1-OUTCOME-HISTORY --decisions 1`).
- F6 truncated-git-subject: `rulingsOf` read the first line of `%B` as the subject, so a subject that git wraps lost its later lines. The log now prints `%s`, git's subject with the lines of the first paragraph joined by spaces, then `%B`. The ruling match reads the subject and the whole message, so a phrase that a line break splits is found too. Sweep: `rulingsOf` is the one reader of commit messages; `rulingSet` and the views read the `subject`, `cards`, `successor`, `predecessor` and `on` it writes.
- The scripted log of `acceptance 11, on` now prints the subject line before the message, as the new format does. Its assertion is unchanged.

Input forms of the repair hunk, each with its test (`outcome-history.test.ts`): a subject on one line (`acceptance 1`); a subject wrapped over three lines, with the ruling phrase split by a line break and a body paragraph after it (`acceptance 1, wrapped`); a ruling phrase only in the body (`acceptance 1`, `USER RULING`); `ruling on` inside a word (`acceptance 11, on`).

RED (attempt 11), commit 59f50084, `TEMP` and `TMP` set to `D:\tmp\aidlc-red`, command `node --test --test-name-pattern "acceptance 1, wrapped|acceptance 11, on" tests/surface/outcome-history.test.ts`, exit 1, complete output:

```
TAP version 13
# Subtest: T1-OUTCOME-HISTORY acceptance 11, on: a subject holding overruling on x gives a null on, and Ruling on y at the start of a word gives y [R1]
ok 1 - T1-OUTCOME-HISTORY acceptance 11, on: a subject holding overruling on x gives a null on, and Ruling on y at the start of a word gives y [R1]
  ---
  duration_ms: 5.0719
  type: 'test'
  ...
# Subtest: T1-OUTCOME-HISTORY acceptance 1, wrapped: a subject that git wraps over three lines is read as git's subject, the lines joined by spaces, with its cards, successor, predecessor and on, and a ruling match across a line break is found [R1]
not ok 2 - T1-OUTCOME-HISTORY acceptance 1, wrapped: a subject that git wraps over three lines is read as git's subject, the lines joined by spaces, with its cards, successor, predecessor and on, and a ruling match across a line break is found [R1]
  ---
  duration_ms: 1645.2429
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-OUTCOME-HISTORY\\tests\\surface\\outcome-history.test.ts:342:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        errors: [],
    +   rows: []
    -   rows: [
    -     {
    -       cards: [
    -         'T1-W-2',
    -         'T1-W'
    -       ],
    -       date: '2026-03-01T00:00:00.000Z',
    -       on: 'R3 decision 4',
    -       predecessor: 'T1-W',
    -       sha: '1625f33717161dd29f4db7512d7b6d4e5ae1ec6d',
    -       subject: "card: T1-W-2 replaces T1-W by the user's ruling on R3 decision 4",
    -       successor: 'T1-W-2'
    -     }
    -   ]
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    rows:
      0:
        sha: '1625f33717161dd29f4db7512d7b6d4e5ae1ec6d'
        date: '2026-03-01T00:00:00.000Z'
        subject: "card: T1-W-2 replaces T1-W by the user's ruling on R3 decision 4"
        cards:
          0: 'T1-W-2'
          1: 'T1-W'
        successor: 'T1-W-2'
        predecessor: 'T1-W'
        on: 'R3 decision 4'
    errors:
  actual:
    rows:
    errors:
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-OUTCOME-HISTORY/tests/surface/outcome-history.test.ts:354:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
1..2
# tests 2
# suites 0
# pass 1
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2276.0419
```

Guard sweep (attempt 11), each guard with its loosened form, run against `outcome-history.test.ts` and then restored:
- `%s` in the log format, removed (subject from the first line of `%B`): `acceptance 1, wrapped` fails.
- The ruling match on the subject and the message, loosened to the message only: `acceptance 1, wrapped` fails.
- The same match, loosened to the subject only: `acceptance 1` and the six `acceptance 12` tests fail (the body ruling `USER RULING` is lost).

DoD (attempt 11, a6bf7cc1): `npm run typecheck` exit 0; the four test files exit 0 with DuckDB on PATH (62 tests, 62 pass) and exit 0 without it (62 tests, 52 pass, 10 skipped `no duckdb binary`). The repro of F6 is recorded with `aidlc review repro` after this attempt.

| Item | Test or command | Result |
|---|---|---|
| 1 | `outcome-history.test.ts` `acceptance 1: rulings returns the first-parent commits ...`, `acceptance 1, wrapped ...` | pass |
| 2 | `acceptance 2: rulingSet joins a ruling to the last run of its predecessor ...` | pass |
| 3 | `acceptance 3: repeatBlocks classifies each formal finding of round 2 or later ...` | pass |
| 4 | `acceptance 4: findingFixes is true for a file the next reviewed commit ... changed ...` | pass |
| 5 | `acceptance 5: a blame that exits 128 on an existing line is one history_errors row ...`, `acceptance 5, thrown ...` | pass |
| 6 | `acceptance 6: run.ts prints the repeat blocks per predates value ...` | pass with DuckDB, else skipped |
| 7 | README sections `History tables (history.ts)` and `Views (views/40-history.sql)` | for the reviewer |
| 8 | the three other test files, changed only in `run.ts` spawn arguments and the assertions of item 10 | pass, both ways |
| 9 | `acceptance 9: a base of --output=x writes no file and is one history_errors row ...` | pass |
| 10 | `outcome-github.test.ts` `T1-OUTCOME-GITHUB-2 acceptance 12`, the run with neither flag | pass with DuckDB, else skipped |
| 11 | `acceptance 11, base ...`, `acceptance 11, entry ...`, `acceptance 11, citation ...`, `acceptance 11, case ...`, `acceptance 11, no decision ...`, `acceptance 11, no decision in repeatBlocks ...`, `acceptance 11, on ...` | pass |
| 12 | `acceptance 12: with <key> set in the repository ...`, one test per setting, six (`diff.orderFile` added in attempt 8) | pass |
| 13 | `acceptance 13: a file b/../a.ts is classified as a.ts is ...`, `acceptance 13, citation ...`, `acceptance 13, drive ...`, `acceptance 13, dot drive ...` | pass |

Item 10 changed two assertions of that run, not one: the file list, and the list of printed views, which now holds the three history views.

Mutants (one expression changed, `outcome-history.test.ts` run with DuckDB, the file restored):

| Req | Mutant | Result |
|---|---|---|
| R1 | `log` without `--first-parent` | killed (1, 6) |
| R2 | last run by `<=` on `startedAt` | killed (2) |
| R3 | round `>= 1` | killed (3, 5, 6) |
| R4 | `merge-base --is-ancestor` with its arguments swapped; `first` from the first formal entry of any outcome | killed (3, 5, 6), both |
| R5 | next entry without "another `candidateSha`"; entries of the formal stage for every finding | killed (4), both |
| R6 | no 40-hex check of `at` in `predates`; no error row for exit 128; no 40-hex check of `at` in `findingFixes` | killed (9); killed (5, 9); survived, then killed (9) after an entry with a commit of the repository was added behind the finding's |
| R7 | `40-history.sql` run with `--no-history` | killed (6) |
| R8 | `fixed` without `resolvedAt`; without `mergeVerified`; `outsideDelta IS DISTINCT FROM false`; share by `successor` | killed (6), all four |
| F1 | attempt 2: `historyTables` keeps the runner after a base that does not resolve | killed (11 base) |
| F2 | attempt 2: raising entry found by `candidateSha`; next entry searched from the raising entry, not after it | killed (11 entry); survived, equivalent while an entry and its findings record one commit, since the raising entry then never has "another `candidateSha`" |
| F3 | attempt 2: line taken without the path check; paths compared as written; line count read from any last line of the `grep` output | killed (11 citation), all three |
| F4 | attempt 2: ids not lowered; `first` not lowered; a later entry compared as stored | killed (11 case), all three |
| R3, R5 | attempt 3: fallback entry of any outcome; the first of several block entries taken; the fallback used before the recorded decision | killed (11 no decision), twice; killed (4, 11 entry, 11 case) |
| R1 | attempt 3: `ruling on ` matched inside a word | killed (11 on) |
| R6 | attempt 4, one option removed per key group | killed: the basic pattern type (12 grep.patternType), `--no-color` of grep (12 color.grep, color.ui), `-z` (3, 5, 11), `--ignore-revs-file=` (12 blame.ignoreRevsFile). Survived, with no test here: `--no-recurse-submodules`, `--no-textconv` of blame, the blame diff algorithm, `--no-show-signature` (no fixture commit is signed), `--no-color` and `--encoding` of log, `--no-textconv` and `--ignore-submodules` of diff |
| R3, R6 | attempt 5: the cited path compared without `repoPath`; the stored `file` given to `diff`; the stored `file` used in `repeatBlocks`; the lazy-fetch variable removed | killed (11 citation, 13); killed (13); killed (13); killed (13) |

F5 key list, per command (README, `Git configuration (R6)`): `grep`: `grep.patternType`, `grep.extendedRegexp` (`--basic-regexp`), `color.grep`, `color.ui` (`--no-color`), `core.quotePath` (`-z`), `submodule.recurse` (`--no-recurse-submodules`); `grep.fullName` changes nothing in the root of the checkout. `blame`: `blame.ignoreRevsFile`, `blame.markIgnoredLines`, `blame.markUnblamableLines` (`--ignore-revs-file=`), textconv (`--no-textconv`), `diff.algorithm`, `diff.indentHeuristic` (`--diff-algorithm=myers --indent-heuristic`); the porcelain form has no date, email or colour. `log`: `log.showSignature` (`--no-show-signature`), `i18n.logOutputEncoding` (`--encoding=UTF-8`), colour (`--no-color`); `%H %cI %B` do not change with `log.date`, `log.mailmap`, `log.decorate`, `log.abbrevCommit` or `format.pretty`. `diff --quiet`: `diff.external` (`--no-ext-diff`), textconv (`--no-textconv`), `diff.ignoreSubmodules` (`--ignore-submodules=none`). `rev-parse --verify` and `merge-base --is-ancestor`: no key. Not covered, and not stated by the card: a `blame.ignoreRevsFile` naming a missing file (each blame fails: error row, `unknown`), replace refs and grafts.

R3 decision 1 (RED 610a6856, each test `acceptance 11, <name>` in `outcome-history.test.ts`), with the sweep of its class:
- F1 invalid-base-continues-git, test `base`: `historyTables` resolves the base once and gives the readers a git that makes no call when it fails. Sweep: `rulings` already stopped; a `rev-parse` that exits 0 without a commit id stopped with no row and now adds one; `rulingSet` makes no git call; `run.ts` calls only `historyTables`. Work continues after a failed `log` (no ruling, findings still classified) and after any failed per-finding command (that row `unknown`): both are R6's "the row it was computing".
- F2 finding-entry-sha-alias, test `entry`: the raising entry is found by `decision`, or `round` and `cycle`. Sweep: `first` and the entries are per goal and card (`entriesOf`); the last run of a card is chosen over all goals by `startedAt`, then read by goal and card; the last formal entry is by stored order; the view joins `finding_fixes` on goal, card and id (the fixture repeats F1 to F3 in two runs; the real run has 774 findings and 774 such keys); a card that is the predecessor of two rulings counts once (`EXISTS`).
- F3 citation-line-file-mismatch, test `citation`: the first citation is parsed with its optional line, as `findingLocation` of `src/core/review-policy.ts` reads the path, and its path compared with `file` after one normalisation. Sweep: the `grep -c` count was read from the last line of any output and is now read only from the one line of that commit and file (same test, the directory row); the blame sha, the log record and the first stderr line are anchored; `replaces` and `ruling on` take the first match in the subject.
- F4 uppercase-sha-rejected, test `case`: `sha()` lowers a 40-hex id of the state where it is read (`first`, `at`, each later entry, the `candidateSha` of `ruling_set`). Sweep: shas in git output are matched in lower case only, which is what git prints; card ids, goal ids and finding ids are compared as written.

Where the eight review points are applied:
1. Option-shaped values: `rulings` passes the base after `--end-of-options`; `predates` and `findingFixes` test `SHA` before any git call; every file follows `--`, with `--literal-pathspecs` for `grep` and `diff` (acceptance 9).
2. Failures: `gitOn` in `history.ts` never throws and adds the `history_errors` row. Answers by exit code: `rev-parse --verify --quiet` 0 held, 1 not held; `grep -c` 0 with the line count, 1 no line or no file; `merge-base --is-ancestor` 0 ancestor, 1 not; `diff --quiet` 0 same, 1 differs. `blame` has no negative answer: a line past the end is found by `grep -c` first, so any blame failure is an error row.
3. Invocation directory: `run.ts` gives a runner with `cwd` the main checkout; `history.ts` calls no `path` function and reads no file.
5. Mutants: the table above. 6. Fixtures: two runs of T1-A with different stops, read in the other order than they started; rulings in two months (1 and 2) and two `on` groups (2 and 1); `first` differs from the first stored entry; three files with different histories.
7. Determinism: rulings in git log order, the other tables in `tables.findings` order, `writeTables` sorts the lines, each view has an `ORDER BY`; no clock is read; fixture commits set both git dates.
8. README: each sentence was checked against the code; the real run below agrees with it.

4. Null handling in `40-history.sql`:
- `summary_repeat_blocks`: `GROUP BY predates` and `ORDER BY predates NULLS LAST`: a null is its own group, last. `predates IS NOT DISTINCT FROM 'true'`: a null is not `true`. `outsideDelta IS NOT DISTINCT FROM true`: a null is not true. `share`: the denominator is the row count, never 0 in a row that exists.
- `summary_true_defects`: `GROUP BY stage, perspective`, both `NULLS LAST`: a null of either is its own group. `disputes > 0`, `reraises > 0`: a null count is not counted. `resolvedAt IS NOT NULL`. `x.changedAfter = 'true'`: no `finding_fixes` row, or a null, is not fixed. `cardId IN (... WHERE mergeVerified)`: a null `cardId` or `mergeVerified` is not fixed.
- `summary_rulings`: `substr(date, 1, 7)`: a null `date` is its own group with a null key. `GROUP BY "on"`: a null is its own group. `nullif(count, 0)` in both ratios: a 0 denominator gives null. `r.predecessor = c.id`: a null predecessor matches no card. `ORDER BY metric, key NULLS LAST`.
- Not stated by R8, and read as above: a null `perspective`, a null `date`, a null `disputes`, `reraises`, `outsideDelta`, `cardId` or `mergeVerified`; that "card attempts per ruling" is rows of `card_attempts` over rulings; where a null `predecessor` is "a group of its own" (it is only compared here, never grouped).

Real run (read-only, main checkout state, `--no-usage --no-github`, exit 0), attempt 4: rulings 31, repeat_blocks 179 (predates false 89, true 83, unknown 7), finding_fixes 780 (changedAfter true 505, false 32, unknown 243), history_errors 0. The state grew since attempt 3 (779 findings, 500 / 32 / 247 and 89 / 82 / 7): on the same state the code of c74c7e58 and this code write the five tables byte for byte alike.


## PR summary

### What
`node bench/outcome/run.ts` now writes five history tables and prints three history views. `--no-history` turns the stage off. Before, the run had no history tables.

### Why / Intent
Most replaced cards stopped on R3 findings about code that existed at decision 1. These tables measure that from git, per cited line. The ruling commits become labelled data for later gate changes (plan `plans/reliability-baseline.md`, step 4).

### How / Behaviour
Read in this order: `bench/outcome/history.ts`, `bench/outcome/views/40-history.sql`, `bench/outcome/run.ts`, `bench/outcome/ingest.ts`, `bench/outcome/README.md`. `rulings` reads first-parent commits that hold a user ruling. `repeatBlocks` classifies each repeat formal finding against the first reviewed commit with `git blame` or `git diff --quiet`. `findingFixes` marks a finding whose file changed before the next reviewed commit.

### System impact
The outcome bench is a development script; the loop does not change.
CLI/API/state compatibility: `run.ts` gains `--no-history`. Five new JSONL tables are written beside the others. No stored record changes.
Performance and resource lifetime: each git call is synchronous with a 120 s timeout. The calls grow with the number of findings, and a repeated command line runs once. Every child exits before the next starts.
Concurrency and locking: Not applicable: the script takes no lock and only reads the repository and the state directory.

### Security
Permissions and trust boundaries: git runs read-only commands in the main checkout. Nothing is fetched, and lazy fetching is off.
Untrusted input: the base follows `--end-of-options`. Commit ids must be 40 hex characters. Paths are normalised and must stay inside the repository.
Secrets and personal data: tables hold commit subjects, card ids and finding reasons only. They are written under `--out`, which defaults to the gitignored `_local/outcome`.
Dependency changes: Not applicable: no package is added.

### Tests and review
`tests/surface/outcome-history.test.ts` builds a real temporary git repository and covers acceptance 1 to 6 and 9 to 13. The ingest, usage and GitHub tests pass `--no-history` in their spawns.
Failure cases: a failing blame, a runner that throws, an invalid base, option-shaped values, upper-case ids, five git settings, `..` paths, an escaping or drive-letter citation, a missing diff order file, a subject git wraps and lazy fetching each have a test.
Evidence and verification limits: the DoD passed at a6bf7cc1 on Windows, 62 of 62 with DuckDB and 52 of 62 without. With DuckDB, `outcome-summary.test.ts` acceptance 2 now fails; CI skips it. Issue 802 tracks it.

### Risk
Low: the change is limited to the outcome bench, which no loop command calls.
Failure and detection: a git failure becomes a `history_errors` row and an `unknown` value. A run exits 1 only when an argument, a read or a view fails.
Rollback and state recovery: pass `--no-history`, or revert the merge. The run leaves only files under `--out`.

### Ownership
Card T1-OUTCOME-HISTORY, goal g-20261206023751-36681f, follow-up issue 802.

### Docs
`bench/outcome/README.md` states the ruling match, the `predates` rule, the true-defect proxy and its limits.
