---
id: T0-TYPECHECK-TREE
title: "`npm run typecheck` also runs `npm run check:tree`, the list gains the twelve test files it lacks, and a test names a test file with the whole-tree call form that is outside the list"
status: merged
branch: T0-TYPECHECK-TREE
worktree: D:\wt\AIDLC\T0-TYPECHECK-TREE
allow_paths:
  - package.json
  - specs/tasks/_TEMPLATE.md
  - tests/surface/check-tree.test.ts
  - specs/tasks/T0-TYPECHECK-TREE.md
dod_command: npm run typecheck && node --test tests/surface/check-tree.test.ts tests/surface/templates.test.ts tests/surface/card.test.ts tests/surface/edge-scope.test.ts tests/surface/budget-doc.test.ts tests/surface/bench.test.ts tests/surface/ci-shard.test.ts tests/surface/release-version.test.ts tests/infra/build-atomic.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `typecheck` script of `package.json` shall be the first command of the Text section.
  - R2. The `check:tree` script of `package.json` shall be the second command of the Text section.
  - R3. The `dod_command` line of `specs/tasks/_TEMPLATE.md` and the line after it shall be the two template lines of the Text section.
  - R4. WHEN a file under `tests/` holds the call form of the Text section and the `check:tree` script does not name that file, the test file `tests/surface/check-tree.test.ts` shall fail and name the file.
acceptance:
  - 1. `tests/surface/check-tree.test.ts`, test 1. The `check:tree` script equals the second command, and each file it names exists. [R2] [dod arm 2]
  - 2. In test 2, the `dod_command` line of `specs/tasks/_TEMPLATE.md` and the line after it equal the two template lines, and `templates/cards/_TEMPLATE.md` does not hold `check:tree`. [R3] [dod arm 2]
  - 3. In test 3, a new test, the `typecheck` script equals the first command. [R1] [dod arm 2]
  - 4. In test 4, a new test, one function of the test file takes file texts by path and the listed paths, and returns the paths that hold the call form and are not listed. For three fixture texts (the form unlisted, the form listed, no form) it returns the first path only. For the files of `tests/` in the candidate it receives the paths parsed from the `check:tree` script of `package.json`, not the expected list of the test, and returns none. [R4] [dod arm 2]
  - 5. `npm run typecheck` on the candidate runs the twenty files and exits 0. The attempt evidence quotes the `# tests` and `# fail` lines of that run. [R1] [R2] [dod arm 1]
  - 6. The other test files of the dod_command pass with no line changed. [dod arm 2]
depends_on: []
budget: 70
tdd: true
sweep: "On main at ebfe469c (refreshed before intake; the cited CI, test and code lines and the eight call-form matches are unchanged since ec768aa3). The `check` script of `package.json` calls `npm run typecheck`. CI calls it at `.github/workflows/ci.yml:39` and `:61`, in five job runs. No test starts the script. Tests that read a script of the repository's `package.json`: build-atomic (`build`), bench (`check`, `test`, `bench`, and `typecheck` without the word bench, `tests/surface/bench.test.ts:257`), ci-shard (`test`) and check-tree. Tests that read a card template of the tree: templates, card, edge-scope, budget-doc and mirror; `tests/surface/templates.test.ts:383` needs the comment `# the card's own tests and fast static checks; the full suite runs in CI` in both templates, and `tests/surface/mirror.test.ts:103` excepts the whole file. Outside `specs/tasks/`, `check:tree` is named by `package.json`, the template and the test, and by the plan documents of this change and one older plan: `docs/reliability/lesson-classes.md`, `intent/lesson-classes.md`, `plans/lesson-classes.md`, `plans/web-platform-tools.md` and `specs/lesson-classes.md`. The twenty files ran on main three times in 6.3 s to 7.6 s (174 tests, 0 failures); eighteen of them took 10.2 s and 11.0 s earlier the same day. The script of main takes 4.5 s and the compiler 8.4 s. The call form matches eight files under `tests/` on main: `tests/surface/test-temp.test.ts` and seven of the eight whole-tree files this card adds. `tests/surface/task-ps1-argv.test.ts` walks `src/` by its own function and is named in the list by hand. Test 4 reads `tests/` by the call form, so its own file is the ninth match and is in the list. Backtest in the Why section."
forbid:
  - weakening or skipping a test to go green
non_goals:
  - "a `cards validate` finding, a configuration key or a change under `src/`"
  - "`npm run bench -- --check`, the full suite or a file of `tests/scenarios/` in the list"
  - "general discovery of traversal forms beyond the call form; `tests/surface/bench.test.ts` (42 s) and `tests/surface/review-bench.test.ts` (149 s) also scan the tree and stay outside the list"
  - "the installed card template, the planner agents and `CLAUDE.md`: no downstream repository has these test files"
  - "a change to another card file: a card that names `npm run check:tree` as a DoD arm runs the list twice"
  - "retiring a lesson, and a changelog fragment: no behaviour of the package changes"
hygiene: "RED: the changed test file alone on the base, where tests 1 to 4 fail on assertions; test 4 fails there because the script of the base lacks the seven matching files and the test file itself. Each `npm run typecheck` takes 6 to 11 s more: in a DoD, in each of the five CI job runs, and for each mutant of `aidlc card mutants`. `tests/infra/goal-update.test.ts` starts two child processes and `tests/infra/update-json.test.ts` holds one wall-clock assertion; neither has a flake on record. Until T1-DOD-GATE merges, the loop records its own DoD run and reads it nowhere (`src/loop/card-runner.ts:1751`), so the list stops only a session that reads its DoD output."
doc_sync: none
---

# T0-TYPECHECK-TREE

The owner asked for the study behind this card in session on 2026-12-02 (`intent/lesson-classes.md`). The coordinator and Codex gpt-6-astra agreed the card in three rounds that day.

## Why
The largest class of repeated lessons is one mistake: a test that pins what the card changes is outside the card's DoD. Two readers put 30 lessons in it (`docs/reliability/lesson-classes.md`).

`npm run check:tree` (T0-CHECK-TREE, 2026-11-25) runs the tests that read whole directories. A template comment asks each `dod_command` for it, and nothing checks that:
- 144 of the 148 `todo` cards do not name it. 135 of the 148 run `npm run typecheck`, 12 run `npm run check`, which calls it, and 1 runs neither.
- T0-PROTECT-GIT (2026-11-26) and T0-BOARD-SUPERSEDED (2026-11-27) did not name it. Each passed R3 and failed CI on a test of the list. The keep rule of T0-CHECK-TREE allows one such failure in 200 cards.
- Eight test files that read `src/` or `tests/` whole were added after T0-CHECK-TREE. No card added one to the list.
- Three cards named it and failed CI after an R3 pass on a document pin outside the list: T1-WEB-SKILL-GUIDANCE and T0-PR-TEMPLATE on `tests/surface/readme.test.ts`, T0-STE-WRITING-RULE on `tests/surface/claude-md-dupes.test.ts`.

Backtest of 2026-12-02. On the failing head of five pull requests, the test that CI failed on fails when run alone:

| Card | Head | Test file |
|---|---|---|
| T0-PROTECT-GIT | 1aff53db | `tests/core/parse-guard.test.ts` |
| T0-BOARD-SUPERSEDED | d59bc7bb | `tests/surface/prose.test.ts` |
| T1-WEB-SKILL-GUIDANCE | d6f4f894 | `tests/surface/readme.test.ts` |
| T0-PR-TEMPLATE | c86f5bd6 | `tests/surface/readme.test.ts` |
| T0-STE-WRITING-RULE | f679cb25 | `tests/surface/claude-md-dupes.test.ts` |

These are 5 of the 7 cards that failed CI after an R3 pass since 2026-11-26. The other two failed on a Linux-only path error and on the bench ceiling. T0-CHECK-TREE backtested three earlier cards of the same kind (T1-TEST-AUDIT-LIST-2, T0-PREFETCH-TIMEOUT, T0-DOD-VENV).

Limits. This is a check at level 2 for a part of the class. The files were chosen after the failures were read. The eight whole-tree files have no CI failure on record yet. The card does not put a pinned file in a card's `allow_paths`: a card that breaks a pin still needs an amendment, and learns it at BUILD in place of after R3.

## Deliverable
Every `npm run typecheck` of this repository runs the `check:tree` list of twenty test files, and a test fails when a test file with the call form is outside the list.

## Text
The two commands in `package.json`:

```
"typecheck": "tsc -p tsconfig.test.json --noEmit && npm run check:tree",
"check:tree": "node --test tests/core/parse-guard.test.ts tests/infra/goal-update.test.ts tests/infra/update-json.test.ts tests/surface/check-tree.test.ts tests/surface/claude-md-dupes.test.ts tests/surface/claude-md-size.test.ts tests/surface/continue-act-checks.test.ts tests/surface/fix-task-path.test.ts tests/surface/harness-deps.test.ts tests/surface/layers.test.ts tests/surface/lease-ttl-once.test.ts tests/surface/mirror.test.ts tests/surface/module-map.test.ts tests/surface/path-match-core.test.ts tests/surface/prose.test.ts tests/surface/readme.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/test-audit.test.ts tests/surface/test-git-helper.test.ts tests/surface/test-temp.test.ts",
```

The twelve added files:
- three document pins: `claude-md-dupes`, `claude-md-size`, `readme`;
- eight whole-tree tests: `goal-update`, `continue-act-checks`, `fix-task-path`, `harness-deps`, `lease-ttl-once`, `path-match-core`, `task-ps1-argv`, `test-git-helper`;
- `check-tree`, which reads `tests/` whole for R4.

The two template lines of `specs/tasks/_TEMPLATE.md`, the `dod_command` line and the line after it:

```
dod_command: npm run typecheck && node --test <tests>   # the card's own tests and fast static checks; the full suite runs in CI; only tools CI already has, or that the card installs
# in this repository `npm run typecheck` also runs `npm run check:tree`: the tests that read whole directories of the tree or pin a document that any card can change
```

The call form (R4), as a regular expression over the text of a `.ts` file under `tests/`:

```
readdirSync\(path\.join\(\w+, '(?:src|tests)'\), \{[^}]*recursive: true
```

The failure message of test 4 names each unlisted file and says: add it to `check:tree` in `package.json` and to the list of this test.

## Keep rule
Take the first 100 distinct card runs that start after this merge and whose reviewed candidate holds the change. Count a run once when its CI fails after an R3 pass on a file of the twenty. Count after those runs end, and report how many reached R3 and CI. The target is at most 1. Above 1, the owner decides whether the chain stays. The target is a threshold to watch, not proof of a cause. Before: 8 of the 215 runs of the cohort in `docs/reliability/lesson-classes.md`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/check-tree.test.ts tests/surface/templates.test.ts tests/surface/card.test.ts tests/surface/edge-scope.test.ts tests/surface/budget-doc.test.ts tests/surface/bench.test.ts tests/surface/ci-shard.test.ts tests/surface/release-version.test.ts tests/infra/build-atomic.test.ts
```
- Expected exit code: 0
- Assertion: the four tests of `tests/surface/check-tree.test.ts` pass, the typecheck runs the twenty files with no failure, and the other test files pass with no line changed.

## PR summary

### What
`npm run typecheck` now runs `npm run check:tree` after the compiler. The `check:tree` list grows from eight to twenty test files. A test fails when a test file that reads `src/` or `tests/` whole is not in the list.

### Why / Intent
Cards failed CI after an R3 pass on whole-tree tests and document pins outside their DoD. Most DoD commands run `npm run typecheck`, so the list now runs in each of them. A new `cards validate` finding was not taken: it changes `src/` and every old card.

### How / Behaviour
The `typecheck` script of `package.json` chains `npm run check:tree`. `unlisted` in `tests/surface/check-tree.test.ts` returns each test file that holds the call form and that the script does not name. The repository card template states the new `dod_command` form.
Read in this order: `package.json`, `tests/surface/check-tree.test.ts`, `specs/tasks/_TEMPLATE.md`.

### System impact
Each `npm run typecheck` takes about 6 to 11 s more, also in the five CI job runs and in each mutant run.
CLI/API/state compatibility: Not applicable: no command, option, configuration key or stored record of the package changes.
Performance and resource lifetime: the twenty test files run once in each typecheck. `tests/infra/goal-update.test.ts` starts two child processes that end with the test.
Concurrency and locking: Not applicable: the change takes no lock and writes no shared state.

### Security
Permissions and trust boundaries: Not applicable: the change adds only a script chain and a test.
Untrusted input: Not applicable: the test reads only files of this repository.
Secrets and personal data: Not applicable: no secret or personal data is read or written.
Dependency changes: Not applicable: no package is added, removed or updated.

### Tests and review
Tests 1 to 3 pin the two scripts and the two template lines. Test 4 checks `unlisted` on fixture texts and on the `tests/` tree with the list parsed from `package.json`.
Failure cases: fixtures cover the form unlisted, the form listed, a text without the form, a `docs` directory and a `src` directory.
Evidence and verification limits: the DoD passed on Windows with Node 22. The full suite and the build run in CI.

### Risk
Low. The change touches only a script chain, a test and a template comment.
Failure and detection: a failing test of the twenty fails `npm run typecheck` and names the test. A missing file fails test 4 and names the file.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-TYPECHECK-TREE, goal g-20261202012144-4dfcef, plan `plans/lesson-classes.md`.

### Docs
Not applicable: the card sets `doc_sync: none`, and no command or flag of the package changes.

## Attempt evidence

Attempt 1. RED commit 29f4945f, GREEN commit 8ac6500c, base 7f692161.

RED, `node --test tests/surface/check-tree.test.ts` with the changed test on the base scripts and template:
```
not ok 1 - acceptance 1: check:tree runs the twenty test files, and each exists [R2]
not ok 2 - acceptance 2: the dod_command line of the card template of this repository and the line after it name check:tree, and the installed template does not [R3]
not ok 3 - acceptance 3: the typecheck script runs the compiler and then check:tree [R1]
not ok 4 - acceptance 4: no test file with the whole-tree call form is outside check:tree [R4]
    add each file to check:tree in package.json and to the list of this test: tests/infra/goal-update.test.ts, tests/surface/check-tree.test.ts, tests/surface/continue-act-checks.test.ts, tests/surface/fix-task-path.test.ts, tests/surface/harness-deps.test.ts, tests/surface/lease-ttl-once.test.ts, tests/surface/path-match-core.test.ts, tests/surface/test-git-helper.test.ts
# tests 4
# pass 0
# fail 4
# skipped 0
# duration_ms 171.2282
```

DoD on 8ac6500c, exit 0. Arm 1, `npm run typecheck` (the compiler, then the twenty files of `check:tree`):
```
> tsc -p tsconfig.test.json --noEmit && npm run check:tree
# tests 176
# pass 176
# fail 0
# skipped 0
# duration_ms 5557.62
```
Arm 2, the nine files in one run:
```
# tests 163
# pass 163
# fail 0
# skipped 0
# duration_ms 61221.6459
```
Arm 2, each file alone on 8ac6500c:
```
== tests/surface/check-tree.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 179.8296
== tests/surface/templates.test.ts
# tests 94
# pass 94
# fail 0
# skipped 0
# duration_ms 549.4928
== tests/surface/card.test.ts
# tests 36
# pass 36
# fail 0
# skipped 0
# duration_ms 2020.1795
== tests/surface/edge-scope.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 365.9864
== tests/surface/budget-doc.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 115.3292
== tests/surface/bench.test.ts
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 22230.1715
== tests/surface/ci-shard.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1299.6538
== tests/surface/release-version.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 871.5369
== tests/infra/build-atomic.test.ts
# tests 7
# pass 7
# fail 0
# skipped 0
# duration_ms 54694.1915
```

`git diff --numstat 7f692161 8ac6500c` (65 lines, budget 70, card file excluded):
```
2	2	package.json
2	2	specs/tasks/_TEMPLATE.md
49	8	tests/surface/check-tree.test.ts
```

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/check-tree.test.ts` test 1 | ok 1, fails on the base |
| 2 | `tests/surface/check-tree.test.ts` test 2 | ok 2, fails on the base |
| 3 | `tests/surface/check-tree.test.ts` test 3 | ok 3, fails on the base |
| 4 | `tests/surface/check-tree.test.ts` test 4 | ok 4, fails on the base with the eight files named |
| 5 | DoD arm 1, `npm run typecheck` | exit 0, `# tests 176`, `# fail 0` |
| 6 | DoD arm 2, the other eight files, no line changed (`git diff --numstat` names none) | 159 of 159 pass |

Guard sweep. Each guard of `unlisted` and of the tree scan in `tests/surface/check-tree.test.ts` was loosened in turn, the file run, then restored:

| Guard | Loosened form | Result |
|---|---|---|
| `&& !listed.includes(p)` | removed | test 4 fails |
| `CALL_FORM.test(...)` | removed | test 4 fails |
| `(?:src\|tests)` | `(?:src)` | test 4 fails |
| `(?:src\|tests)` | `(?:tests)` | test 4 fails |
| `'(?:src\|tests)'` | `'\w+'` | test 4 fails (fixture `e.ts`, `docs`) |
| `, \{[^}]*recursive: true` | removed | test 4 fails (fixture `c.ts`) |
| `\{[^}]*recursive` | `\{.*recursive` | test 4 fails (fixture `c.ts`) |
| `rel.endsWith('.ts')` | removed | test 4 fails |
| `.replace(/^node --test /, '')` | removed | equivalent: the split still yields each listed path; the extra tokens `node` and `--test` name no test file |
