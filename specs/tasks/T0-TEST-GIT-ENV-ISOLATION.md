---
id: T0-TEST-GIT-ENV-ISOLATION
title: "The shared test `git` helper starts git without any inherited `GIT_` variable, so a parent's GIT_DIR, GIT_WORK_TREE or GIT_INDEX_FILE cannot move it out of its fixture repository (issue 1227)"
status: todo
branch: T0-TEST-GIT-ENV-ISOLATION
worktree: D:\wt\AIDLC\T0-TEST-GIT-ENV-ISOLATION
allow_paths:
  - tests/infra/helpers.ts
  - tests/infra/git.test.ts
  - specs/tasks/T0-TEST-GIT-ENV-ISOLATION.md
dod_command: npm run typecheck && node --test tests/infra/git.test.ts tests/surface/test-git-helper.test.ts tests/scenarios/candidate-pins.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `git` helper of `tests/infra/helpers.ts` shall start git with a copy of `process.env` that leaves out each variable whose name starts with `GIT_` in any letter case and keeps every other variable.
  - R2. The `git` helper shall leave `process.env` unchanged.
  - R3. The `git` helper shall keep its signature, its three `-c` arguments, its `cwd`, `encoding` and `windowsHide` options, its exit-0 assertion and its trimmed stdout.
acceptance:
  - 1. Fixture of items 2 to 4: `tests/infra/git.test.ts`, new describe `T0-TEST-GIT-ENV-ISOLATION`, one test per row. Each test makes an outer and an inner repository under one `tmpDir`, each with a new `fixture.txt`. The outer stages `outer.txt`. The test sets the row's names in `process.env` to the outer repository and restores them in a `finally`. Rows: (a) `GIT_DIR`, `GIT_WORK_TREE`, `GIT_INDEX_FILE` and `GIT_AUTHOR_NAME`; (b) `GIT_INDEX_FILE` alone; (c) `git_dir` and `Git_Index_File`. [dod arm 2]
  - 2. In each row, `git(inner, ['add', 'fixture.txt'])` passes, `rev-parse --show-toplevel` gives the inner path and `ls-files` gives `fixture.txt` alone. After the `finally`, the outer `ls-files --stage` equals its value before. RED on 5a1208d6 with the base helper: `ls-files` adds `outer.txt` in each row, and row (a) also gives the outer path. Row (c) fails only on Windows, where git reads names without case. [R1] [dod arm 2]
  - 3. In each row, the inner commit passes and its author is `t`; in row (a) a parent `GIT_AUTHOR_NAME` is set. [R1] [dod arm 2]
  - 4. In each row, `process.env` still holds each set value after the helper calls. [R2] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence, each mutant alone, on Windows. M1 no `env` option: item 2 fails in rows (a) to (c). M2 a case-sensitive `startsWith('GIT_')`: item 2 fails in row (c). M3 a filter that keeps `GIT_INDEX_FILE`: item 2 fails in rows (a) to (c). M4 deleting the names from `process.env`, with no `env` option: item 4 fails in each row. M5 a list of `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE`: item 3 fails in row (a). [R1] [R2]
  - 6. The 19 test files that import `git` from helpers.ts give zero failures and keep their 11 skips on the base and on the candidate. The candidate adds only the tests of item 1. The attempt evidence holds the TAP summary of both runs. [R1] [R3]
  - 7. Reviewer-verified against the diff: the helper meets R3, no existing test of `git.test.ts` changes, and only `allow_paths` files change. [R3]
  - 8. The typecheck is clean, `check:tree` included, so `test-git-helper.test.ts` finds the new helper body in no listed variant. [dod arm 1]
depends_on: []
budget: 55
tdd: true
diagnosis:
  root_cause: "`git` (tests/infra/helpers.ts:171-175 on 5a1208d6) passes no `env` to `spawnSync`, so git inherits the parent's environment. Git takes `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE` over the repository it finds from `cwd`, and `GIT_AUTHOR_NAME` over `-c user.name`."
  same_class: "`git grep -n \"spawnSync('git'\" -- tests` on 5a1208d6: 83 sites in 60 files. The issue keeps specialised launchers out of scope: the 21 variants of `tests/surface/test-git-helper.test.ts:11-19`, the nested helpers and `gitBytes` (non_goals)."
sweep: "Base 5a1208d6. `git diff --stat 85278e07 5a1208d6` over helpers.ts, git.test.ts, test-git-helper.test.ts and candidate-pins.test.ts is empty, so the issue's cited lines hold. 213 test files import helpers.ts, and 19 of them import `git`. Eight test files set a `GIT_` name in `process.env`; none imports `git` from helpers.ts."
forbid:
  - network
  - credentials
  - "a change under src/, bench/, scripts/, templates/ or .github/"
  - "a change to a git helper other than `git` of tests/infra/helpers.ts"
  - "removing or weakening an assertion"
non_goals:
  - "production git: each spawn under src/ keeps its environment"
  - "the 21 listed variants, the nested git helpers and other specialised launchers, among them `gitBytes` of tests/scenarios/card-close-cleanup.test.ts:1315, which sets `GIT_INDEX_FILE` on purpose; its comment, which calls it the helpers.ts `git` with bytes, stays"
  - "a parent's `GIT_CONFIG_GLOBAL`, `GIT_CONFIG_NOSYSTEM` or `GIT_CEILING_DIRECTORIES`: the helper drops it with every other `GIT_` name, and no caller of the helper sets one"
  - "proof of the case rule on POSIX: git there reads only upper-case names, so row (c) passes on the base; CI runs the Windows suite in four shards"
hygiene: "Experiments on Windows, git 2.56.1.windows.1: git reads `git_dir` and `git_index_file`. A pre-commit hook gets GIT_AUTHOR_DATE, GIT_AUTHOR_EMAIL, GIT_AUTHOR_NAME, GIT_CONFIG_PARAMETERS, GIT_EDITOR, GIT_EXEC_PATH, GIT_INDEX_FILE and GIT_PREFIX. A `GIT_AUTHOR_NAME` replaces `-c user.name=t`. Lessons checked: T1-TEXT-PILOT-EGRESS (names in any case; the test reads what git did); T0-BASE-SYNC-CLEAN-MERGE (the commit takes the helper's identity); T0-PREFETCH-TIMEOUT (`tmpDir`). No changelog fragment: test-only (precedents T0-TEST-GIT-HELPER, T0-EXEC-TEST-PID-REUSE)."
doc_sync: "none: no file under docs/, README.md or CLAUDE.md states the helper's environment; CLAUDE.md:98 names helpers.ts as a fixture file only."
---

# T0-TEST-GIT-ENV-ISOLATION

Issue: 1227

## Deliverable
The shared test `git` helper runs git in the repository of its `cwd`, whatever `GIT_` variable the parent process holds.

## Design
The helper passes `env`: a copy of `process.env` without each name that starts with `GIT_` in any case. PATH, every other variable and the `-c` identity and signing arguments stay.

It drops every `GIT_` name, not a list of repository names. A pre-commit hook also exports `GIT_AUTHOR_*`, which replaces the fixed identity of a fixture commit. `gitEnv` of `src/review/mutants.ts:81` and five test helpers use the same rule, among them `health-op.test.ts:528` and `incident.test.ts:37`.

## Shared hunks
T0-DIRTY-SUCCESS and T1-AUDIT-FACTS (todo) list `tests/infra/git.test.ts` and change existing tests. This card appends one describe after line 374 and changes no import line. In helpers.ts it changes only lines 170-175, and no open card lists that file. The issue 1226 card shares no file.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`, and this card counts its whole PR. The prototype has 43 lines outside the card file. The card is registered on main first, so the PR changes the card file by run records only. Run records and any R3 repair share the other 56 lines; recent card PRs wrote 34 to 46 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/git.test.ts tests/surface/test-git-helper.test.ts tests/scenarios/candidate-pins.test.ts
```
- Expected exit code: 0
- Assertion: items 2 to 4 and 8 pass, and every other test of the three files passes.

## Draft evidence
In `_local/orch-2026-12-19/issue-1227/`, Windows, Node 22.23.1. Prototype: 43 lines (helpers.ts 9, git.test.ts 34); budget 55 is 128% of it. RED: 3 of 3 new tests fail (`red.txt`). DoD exit 0 in 92 s: check:tree 470 of 470, the three files 60 of 60 (`dod.txt`). M1 to M5 fail as item 5 states (`mutants.txt`). The 19 importers of `git`: 462 tests on the base, 465 on the prototype, 11 skipped and 0 failed in each. All 213 importers of helpers.ts: 4658 and 4661 tests, 49 skipped and 0 failed in each. Only the new tests differ by name (`importers-compare.txt`).

## PR summary
### What
The shared test `git` helper starts git without any inherited `GIT_` variable. A parent's `GIT_DIR` or `GIT_INDEX_FILE` no longer moves it out of its fixture repository.
### Why / Intent
Issue 1227: a git hook exports `GIT_INDEX_FILE` and `GIT_AUTHOR_*`, so tests run from a hook staged into the outer index. A list of three names was not taken: `GIT_AUTHOR_NAME` also replaces the fixed author.
### How / Behaviour
`git` in `tests/infra/helpers.ts` passes a copy of `process.env` without each name that starts with `GIT_` in any letter case. Windows git reads the names in any case.
### System impact
Only test code changes. Production git under `src/` keeps its environment.
CLI/API/state compatibility: Not applicable: the helper keeps its signature, arguments and options.
Performance and resource lifetime: one environment copy for each helper call.
Concurrency and locking: Not applicable: `process.env` does not change.
### Security
Permissions and trust boundaries: Not applicable. Untrusted input: Not applicable.
Secrets and personal data: none. Dependency changes: none.
### Tests and review
A new describe in `tests/infra/git.test.ts` sets three rows of `GIT_` names to an outer repository. Each row checks the repository, the index, the author and `process.env`.
Failure cases: mutants M1 to M5 of acceptance 5 each fail a row.
Evidence and verification limits: see the Attempt evidence. Row (c) fails on the base only on Windows.
### Risk
Low: a test relying on an inherited `GIT_` name would now fail; none of the 213 helper importers does.
Failure and detection: such a test fails with the git error in its assertion message.
Rollback and state recovery: revert the commit; no state.
### Ownership
Card T0-TEST-GIT-ENV-ISOLATION, goal g-20261219141625-86590f, issue 1227.
### Docs
Not applicable: no document states the helper's environment.

## Attempt evidence
Windows 11, base 7adc993c. RED on dcd75dbc: 3 of 3 rows fail as item 2 states. Files: `_local/lanes/T0-TEST-GIT-ENV-ISOLATION/`.

| Item | Proof | Result |
|---|---|---|
| 1-4 | describe `T0-TEST-GIT-ENV-ISOLATION`, rows (a) to (c) | 3 pass |
| 5 | M1 and M3 fail rows (a) to (c) at item 2; M2 fails row (c) at item 2; M4 fails each row at item 4; M5 fails row (a) at item 3 (`mutants.txt`) | 5 of 5 killed |
| 6 | 19 importers: 462 tests, 451 pass, 11 skip on the base; 465, 454, 11 on the candidate; 0 fail in each. All 213: 4659 and 4662 tests, 49 skip, 0 fail. Only the new tests differ (`git19-compare.txt`, `importers-compare.txt`) | pass |
| 7 | reviewer, R3 | pending |
| 8 | DoD exit 0: check:tree 470 of 470, then the three files 60 of 60 (`dod-1.log`) | pass |

Guard sweep: the one guard is the `GIT_` filter. Its loosened forms are M2, M3 and M5, each killed as item 5 states.
