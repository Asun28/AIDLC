---
id: T0-TEST-GIT-CONFIG
title: "The shared test `git` helper reads no Git setting of the system or the user (issue 1798)"
status: merged
branch: T0-TEST-GIT-CONFIG
worktree: D:\wt\AIDLC\T0-TEST-GIT-CONFIG
allow_paths:
  - tests/infra/helpers.ts
  - tests/infra/git-helper-config.test.ts
  - specs/tasks/T0-TEST-GIT-CONFIG.md
dod_command: npm run typecheck && node --test tests/infra/git-helper-config.test.ts tests/infra/git.test.ts tests/surface/test-git-helper.test.ts tests/surface/cards-impact.test.ts
requirements:
  - R1. The `git` helper of `tests/infra/helpers.ts` shall start git without the system configuration, the user configuration and the default ignore file of the user.
  - R2. The helper shall run git with `core.autocrlf` `input` where the repository sets no value, and shall not read the value of the machine.
  - R3. While the machine keeps one value of `core.autocrlf`, the helper and a git started without the helper shall each see a worktree that the other checked out as unchanged.
  - R4. The helper shall keep its signature, its three `-c` arguments, its exit-0 assertion and its trimmed stdout, and shall leave `process.env` unchanged.
acceptance:
  - 1. tests/infra/git-helper-config.test.ts :: an ignore file at its default place and one that `core.excludesFile` names ignore nothing, and the only global or system settings are `core.autocrlf=input` and an empty `core.excludesfile` [R1] [dod arm 2]
  - 2. tests/infra/git-helper-config.test.ts :: the helper has `input` where the user sets no key, `true`, `false` and `input`, and a value of the repository wins [R2] [dod arm 2]
  - 3. tests/infra/git-helper-config.test.ts :: in each of these rows both worktrees are unchanged for the other git, also when git must read the file again [R3] [dod arm 2]
  - 4. tests/infra/git.test.ts and tests/surface/test-git-helper.test.ts pass without a change. [R4] [dod arm 2]
  - 5. Attempt evidence - each test file that imports `git` of helpers.ts passes on Windows, where the system configuration sets `core.autocrlf`. CI runs the full suite on Windows and Linux before the merge. [R1] [R3]
  - 6. Typecheck and tree checks pass. [R1] [dod arm 1]
depends_on: []
budget: 85
tdd: true
diagnosis:
  root_cause: "The helper removes each inherited `GIT_` name, `GIT_CONFIG_NOSYSTEM` and `GIT_CONFIG_GLOBAL` too, and sets none of its own. So git reads the settings of the system and the user for each fixture."
  same_class: "The 21 listed variants in tests/surface/test-git-helper.test.ts and the git helpers inside a test start git with the whole environment of the process. They stay as they are (non-goals)."
sweep: "On a3a89c77, 26 files below tests/ import `git` of tests/infra/helpers.ts. None of them sets `core.autocrlf`, and none sets a `GIT_CONFIG_` name in `process.env`."
forbid:
  - a change below src/, bench/, scripts/ or .github/
  - a change or removal of an existing assertion
non_goals:
  - The git that the code under test starts. It keeps the settings of the machine, so the Windows runs still cover `core.autocrlf` true.
  - The 21 listed variants and the git helpers inside a test.
  - Attribute files of the system and the user. Both gits read them.
  - A machine whose Git configuration git refuses. The code under test then fails with the message of git; the helper does not look for it.
  - Symbolic links on a Windows PC that allows them while the system file sets `core.symlinks` false.
---

# T0-TEST-GIT-CONFIG

## Deliverable
A test that builds its repository with the shared helper gives the same result whatever ignore file, hooks path, template or default branch the machine has set.

## Decisions
Decision D34 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Closes issue 1798.

- The issue expects no setting of the machine at all. An empty configuration is wrong for `core.autocrlf`. The code under test reads the setting, and with `true` it checks out CRLF. A helper without a value then sees the files as changed: 59 of 60 fresh worktrees on Windows. `T0-IMPACT-MAX-CHANGED-LINES acceptance 1` of tests/surface/cards-impact.test.ts fails with that version.
- Amended by decision D38 of 2027-01-01 under the same delegation, after R3 decision 3. The first text copied the value of the machine. Each of the three reviews found a form that the copy read in another way than git. The helper now has the fixed value `input` and reads nothing. With `input`, git checks a file out with the bytes of the repository and takes CRLF in a worktree as LF, so R3 holds for each value of the machine.
- With `input`, `add` of the helper stores CRLF text as LF on each machine. Until now it did so where the machine sets `true` or `input`, as on Windows. A test that needs CRLF in a commit sets `core.autocrlf` `false` in its repository.
- The setting stands in a configuration file and not in a `-c` argument, because a `-c` argument would win over a value that a test writes into its repository.
- On a machine without a system configuration, the test cannot show that the helper leaves it out. The Windows runs show it.
- No changelog fragment: only tests change, as in T0-TEST-GIT-ENV-ISOLATION.
