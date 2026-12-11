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
