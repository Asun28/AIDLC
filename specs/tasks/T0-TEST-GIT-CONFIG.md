---
id: T0-TEST-GIT-CONFIG
title: "The shared test `git` helper reads no Git setting of the system or the user (issue 1798)"
status: todo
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

## Attempt evidence

Attempt 3, 2027-01-01, Windows 11, git 2.56.1, Node 22.23.1. The system and the user configuration of this PC set `core.autocrlf` true.

| Item | Proof | Result |
|---|---|---|
| 1 | tests/infra/git-helper-config.test.ts, rows 1 to 7 | RED at d495bd08: 6 of 6 fail with AssertionError. Final form: pass |
| 2 | The same rows: no key, `true`, a key with no value, `false`, `input`, `Input`, and `input` with a later `true` | pass |
| 3 | The same rows, `changed: ['', '']` | pass |
| 4 | tests/infra/git.test.ts and tests/surface/test-git-helper.test.ts, no change | pass, in the DoD |
| 5 | The 26 files that import `git` of helpers.ts, and the new test file, in three parts | 547 tests: 538 pass, 0 fail, 9 skipped (no symbolic link right, a file system that folds case, a git that knows `--no-lazy-fetch`) |
| 6 | `npm run typecheck` | exit 0, 490 of 490 tree checks pass |

Two points differ from the text of Decisions. Both follow from R2 and R3, and each has a test.

- The helper reads the value with `--type=bool-or-str`, not `--type=bool`. With `input` in the system file and `true` in the user file, git uses `true`, but `--type=bool` stops on the first value.
- The helper reads the value with a `GIT_DIR` that is no repository. Without it, a temp folder inside a repository gave the value of that repository, and plain git saw the worktree of the helper as changed.

Repair after R3 decision 1. Against the helper of attempt 1, the new test failed in all of its 9 rows of that time.

- F1, F3: the helper writes only `true`, `false` or `input`, in any case. Any other value (rows 8 and 9) and a failed read (row 10) stop it with a message that names the setting.
- F2: the read drops `GIT_CONFIG`, which only `git config` obeys. Each row sets it to a file with another value. On Windows a name in mixed case is dropped too, tried by hand.
- F4: the parent process of the test starts git only with the filtered environment. The file passes with an inherited `GIT_CONFIG_COUNT` that sets a refused value, and with an inherited `GIT_DIR` that does not exist.

Repair after R3 decision 2: the helper no longer trims the value, so `"input "`, which git refuses, stops it too. Row 9 failed before the repair.

Guard sweep, each form on its own copy; the unchanged copy passes 10 of 10:

| Loosened form | Rows that fail |
|---|---|
| no configuration file; user file read; empty `GIT_CONFIG_GLOBAL` | all 10, for each form |
| system file read; no `excludesFile` line | 1 to 7, for each form |
| `GIT_CONFIG` kept; no `GIT_DIR`, started in the current folder or in the temp folder | 1 to 9, for each form |
| always `false` / always `true` / always `input` | 2, 3, 5 to 10 / 1, 4, 5, 6, 8, 9, 10 / 1 to 4, 6 to 10 |
| `--type=bool` / no type | 5, 6, 7 / 3 |
| exit 1 not read / an unset key taken as `input` / each failure taken as an unset key | 1 / 1 / 10 |
| no check of the value / no start anchor / no end anchor / anchors for each line | 8, 9, 10 / 8 / 8 / 8 |
| upper case refused / value trimmed / any white space at the end | 6 / 9 / 9 |
| value read at each call | equivalent: while the machine keeps one value, each read gives the same value |

Forms outside the requirements, tried by hand:

- A value from an `include`, `GIT_CONFIG_COUNT` or `GIT_CONFIG_PARAMETERS` reaches the helper.
- A value from `includeIf "gitdir:"` does not reach the helper, because it holds for some folders and not for the machine.
- Not verified: a repository with a symbolic link on a Windows PC where links are allowed and the system file sets `core.symlinks` false. This PC allows no link.
