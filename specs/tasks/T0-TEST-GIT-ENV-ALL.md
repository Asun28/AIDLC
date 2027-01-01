---
id: T0-TEST-GIT-ENV-ALL
title: "Each test file that loads tests/infra/helpers.ts runs without the `GIT_` names of its parent process"
status: todo
branch: T0-TEST-GIT-ENV-ALL
worktree: D:\wt\AIDLC\T0-TEST-GIT-ENV-ALL
allow_paths:
  - tests/infra/helpers.ts
  - tests/infra/git-helper-config.test.ts
  - specs/tasks/T0-TEST-GIT-ENV-ALL.md
dod_command: npm run typecheck && node --test tests/infra/git-helper-config.test.ts tests/infra/git.test.ts tests/infra/cli-inprocess.test.ts tests/infra/paths.test.ts tests/infra/strip-run-records.test.ts tests/surface/test-git-helper.test.ts tests/surface/evals-exit.test.ts tests/surface/init-base-ci.test.ts tests/scenarios/finding-repro.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a process loads tests/infra/helpers.ts, the module shall remove from `process.env` each variable whose name starts with `GIT_`, in any letter case, except `GIT_CONFIG_NOSYSTEM`.
  - R2. The removal shall run once, when the module loads. A `GIT_` name that a test sets later shall reach the git that the test starts.
  - R3. The `git` helper, its configuration file and each existing assertion shall stay unchanged.
acceptance:
  - 1. tests/infra/git-helper-config.test.ts :: `T0-TEST-GIT-ENV-ALL` - a child process gets `GIT_DIR` of another repository, `GIT_INDEX_FILE`, `git_author_name` and `GIT_CONFIG_NOSYSTEM`, and loads helpers.ts. Only `GIT_CONFIG_NOSYSTEM` is left, a git started without the helper makes and reads the repository of its own directory, and the HEAD of the other repository is unchanged. RED with the test alone. [R1] [dod arm 2]
  - 2. tests/infra/cli-inprocess.test.ts, tests/infra/strip-run-records.test.ts and tests/surface/init-base-ci.test.ts set `GIT_DIR` in a test and pass without a change. [R2] [dod arm 2]
  - 3. tests/infra/git.test.ts, tests/surface/test-git-helper.test.ts and the four existing tests of tests/infra/git-helper-config.test.ts pass without a change. [R3] [dod arm 2]
  - 4. Attempt evidence - tests/infra/paths.test.ts, tests/surface/evals-exit.test.ts and tests/scenarios/finding-repro.test.ts, each started with an inherited `GIT_DIR`, before and after the change. Before, 2, 3 and 8 tests fail. After, all pass. A script outside the worktree sets the variable. [R1]
  - 5. Attempt evidence - wrong versions of the loop, each alone, and the assertion of acceptance 1 that fails - no loop, a case-sensitive comparison (Windows), no exception for `GIT_CONFIG_NOSYSTEM`. [R1]
  - 6. Typecheck and tree checks pass. CI runs the full suite on Windows and Linux before the merge. [R3] [dod arm 1]
depends_on: []
budget: 45
tdd: true
diagnosis:
  root_cause: "Only the shared `git` helper drops the inherited `GIT_` names. The git that a test starts itself, and the git that the code under test starts, get the whole `process.env`. A `GIT_DIR` of the parent, as a git hook sets it, moves each of them off the fixture."
  same_class: "On ffc12ce4, 73 test files start git with a literal `git` argument. 72 of them load helpers.ts, directly or through another test module. The other one, tests/surface/ops-archive-inventory.test.ts, only lists the files of this repository."
sweep: "Repairs of the same cause, one file each: tests/scenarios/second-pass.test.ts, tests/infra/ship-reviewed-commit.test.ts and tests/surface/review-bench.test.ts (issue 1806) remove the names at their start."
forbid:
  - a change or removal of an existing assertion
  - a change below src/, bench/, scripts/ or .github/
non_goals:
  - The system and user configuration of Git for a git started without the helper. tests/infra/git-helper-config.test.ts covers that such a git reads it. A hook or an ignore file of the user can still change these tests.
  - The lines that remove `GIT_` names in single test files. They stay (retained): two of the files set `HOME` beside them, and a child with its own environment needs its own list.
  - The test files that do not load helpers.ts.
---

# T0-TEST-GIT-ENV-ALL

## Deliverable
A test that builds or reads a repository gives the same result when its parent process sets `GIT_DIR`, `GIT_INDEX_FILE` or `GIT_CONFIG_COUNT`. Until now each such file needed its own repair.

## Decisions
Decision D42 of 2027-01-01, under the owner's delegation of 2027-01-01T19:25Z. No issue. Source: the follow-up of decision D37 and the lesson of T0-R3-PASS-REPLAY in docs/LESSONS.md.

- The place is the module and not the `git` helper, because most of these files start git without that helper, and the code under test starts git too.
- `GIT_CONFIG_NOSYSTEM` stays. The children of tests/infra/git-helper-config.test.ts get it so that a plain git reads no system file. It names no repository, index or identity.
- The test is a row in an existing file. A new test file would move other files to another CI shard.
- No changelog fragment: only tests change, as in T0-TEST-GIT-CONFIG.

## Other lanes
This card changes a module that 354 of the 497 test files load. No running lane gets another test result from it.

- A lane tests with the helpers.ts of its own worktree. The change reaches it only with a merge of main, and the pull request check of GitHub tests the merge with main.
- Of the cards that run or are next, these load helpers.ts in their DoD: T0-GH-ACCOUNT-HTTP (2 files), T0-ORCH-UNATTENDED (2), T0-TEST-WEB-LISTING-SLOW (1), T0-LATER-PLAN (3), T0-AUDIT-ADDED-KEY (10), T0-WEB-LISTING-REASON (6), T0-R3-STARTUP-HOLD (3) and T0-DEPLOY-ACTIVE-GOAL (7).
- The only `GIT_` names in a session on this PC are `GIT_EDITOR` and `GIT_LFS_PATH`. No file below tests/, src/, bench/ or scripts/ names either of them, and no workflow sets a `GIT_` name.
- A result changes only where the parent sets a name that moves git, and then from a failure to a pass.

## Attempt evidence
Windows, Node 22. Each inherited `GIT_DIR` names a new throwaway repository, and a script outside the worktree sets it for the child process only.

| Item | Test or command | Result |
|---|---|---|
| 1 | `T0-TEST-GIT-ENV-ALL` in tests/infra/git-helper-config.test.ts | RED on 82855f6b: git works in the other repository, and the inherited names are still set. Passes with the change. The child gets no name with GIT in it from the machine, and an empty home folder, so a name such as `gitx` on Linux cannot add a row. That case was not run: Windows cannot hold both names |
| 2 | tests/infra/cli-inprocess.test.ts, tests/infra/strip-run-records.test.ts, tests/surface/init-base-ci.test.ts | pass in the DoD, files unchanged |
| 3 | tests/infra/git.test.ts, tests/surface/test-git-helper.test.ts, the four existing tests of git-helper-config.test.ts | pass in the DoD, tests unchanged |
| 4 | tests/infra/paths.test.ts, tests/surface/evals-exit.test.ts, tests/scenarios/finding-repro.test.ts, each with an inherited `GIT_DIR` | before: 2, 3 and 8 tests fail, and the other repository is changed. After: 5, 12 and 12 tests pass, and the other repository is unchanged |
| 5 | wrong versions of the loop, see below | each fails acceptance 1 |
| 6 | typecheck in the DoD; the full suite in CI | typecheck exit 0; CI runs on the pull request |

Guard sweep, each form alone. The unchanged line passes as the control.

| Guard | Loosened form | What fails in acceptance 1 |
|---|---|---|
| the loop | removed | the inherited names stay, and git works in the other repository |
| letter case of the prefix | case-sensitive | `git_author_name` stays |
| exception for `GIT_CONFIG_NOSYSTEM` | removed | the name is gone; the first existing test fails too |
| exception for one name | each `GIT_CONFIG_` name | `GIT_CONFIG_COUNT` stays |
| prefix `GIT_` | `GIT` | `GITX` is gone |
| `startsWith` | `includes` | `X_GIT_` is gone |

Sweep of the test files on 6e5f633c: 499 files, 354 load helpers.ts through a static import. The 145 others ran once with `GIT_TRACE`. Two of them start git, and both only read this repository: tests/surface/ops-archive-inventory.test.ts (`git ls-files`) and tests/surface/templates.test.ts (`git rev-parse`, through the CLI). They stay as they are (non-goal).

A run of git-helper-config.test.ts that failed once without a known cause had an outer limit of 110 s over five test files. The first four took 102 s. The same limit form on main, without this change, gives the same result: 0 pass, 1 fail. Ten runs on main without a limit pass.
