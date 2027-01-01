---
id: T0-TEST-BENCH-GIT-ENV
title: "tests/surface/review-bench.test.ts runs git without an inherited `GIT_` name and without the settings of the user (issue 1806)"
status: merged
branch: T0-TEST-BENCH-GIT-ENV
worktree: D:\wt\AIDLC\T0-TEST-BENCH-GIT-ENV
allow_paths:
  - tests/surface/review-bench.test.ts
  - specs/tasks/T0-TEST-BENCH-GIT-ENV.md
dod_command: npm run typecheck && node --test tests/surface/review-bench.test.ts tests/surface/test-git-helper.test.ts
requirements:
  - R1. When tests/surface/review-bench.test.ts starts, it shall remove each variable whose name starts with `GIT_`, in any letter case, from `process.env` before its first git call.
  - R2. When the file starts, it shall set `HOME` and `XDG_CONFIG_HOME` to a directory that does not exist, so that no git of the process or of its children reads a setting of the user.
  - R3. The `git` helper of the file, its fixed commit dates, each existing test and the list `VARIANTS` shall stay unchanged.
acceptance:
  - 1. tests/surface/review-bench.test.ts :: five tests, one per inherited setting - `GIT_DIR`, `git_dir`, `GIT_CONFIG_COUNT`, a `.gitconfig` in `HOME`, a `git/ignore` in `XDG_CONFIG_HOME`. Each starts this file in a new process with that setting, and `T1-REVIEW-SEVERITY acceptance 5`, which makes a fixture and runs the bench on it, exits 0 with one pass. RED on Windows with the tests alone - all five fail. [R1] [R2] [dod arm 2]
  - 2. Attempt evidence - four wrong versions on Windows, each alone. Without the line for `GIT_`, the first three tests fail. With a case-sensitive filter, the `git_dir` test fails. Without `HOME`, the fourth fails. Without `XDG_CONFIG_HOME`, the fifth fails. [R1] [R2]
  - 3. The existing tests of the file and tests/surface/test-git-helper.test.ts pass. [R3] [dod arm 2]
  - 4. Reviewer-verified against the diff - the diff only adds lines to tests/surface/review-bench.test.ts. [R3]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
depends_on: []
budget: 30
tdd: true
diagnosis:
  root_cause: "The `git` helper of the file copies `process.env`, and the bench, the CLI and the reviewer children of its tests start git with the same environment. A `GIT_DIR` moves each of them off the fixture. An ignore file or a hooks path of the user stops the first commit."
  same_class: "The other variants in tests/surface/test-git-helper.test.ts and the git helpers inside a test. They stay as they are (non_goals)."
sweep: "On 5e12acea the file has 33 tests that build the fixture and 16 that do not. No test of the file sets a `GIT_` name or `HOME` in `process.env`."
forbid:
  - a change or removal of an existing line of tests/surface/review-bench.test.ts
  - a change below src/, bench/, scripts/ or .github/
non_goals:
  - The system configuration of Git. It still applies, so the Windows runs keep the `core.autocrlf` true of Git for Windows.
  - The other test files that start git.
  - The shared `git` helper in place of the helper of this file. It sets no commit dates, and it does not change the git that the bench starts.
---

# T0-TEST-BENCH-GIT-ENV

## Deliverable
The tests of the reviewer bench pass when their parent process sets `GIT_DIR` or `GIT_CONFIG_COUNT`, as a git hook can, and when the user has an ignore file or a hooks path of their own. Before this card, 33 of the 49 tests fail with a `GIT_DIR`, with an ignore file for every path and with a user hook that refuses the commit.

## Decisions
Decision D37 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Closes issue 1806.

- The two lines at the start of the file are the lines of tests/scenarios/second-pass.test.ts (PR 1799). Two files with the same two lines need no shared function.
- The change is at the start of the file and not in the helper, because the bench and the CLI under test start git too.
- The new tests start one existing test and not the whole file, which takes minutes on a busy PC. Decision D37 ran the whole file with each setting on Windows: 54 pass, 0 fail.
- The test that starts the child runs no git of its own.
- On Linux and macOS git does not read `git_dir`, so that test can fail only on Windows.
- No changelog fragment: only tests change, as in T0-TEST-GIT-ENV-ISOLATION.
