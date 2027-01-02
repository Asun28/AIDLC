---
id: T0-CARD-ID-COMMENT-BRANCH
title: "`npm run typecheck`, and so each DoD, fails on a card, requirement or acceptance id that a commit of the branch adds to a `src/**/*.ts` comment (issue 1837)"
status: todo
branch: T0-CARD-ID-COMMENT-BRANCH
worktree: D:\wt\AIDLC\T0-CARD-ID-COMMENT-BRANCH
allow_paths: [scripts/card-id-comment-ci.ts, tests/surface/source-comment-references.test.ts, changelog.d/T0-CARD-ID-COMMENT-BRANCH.md, specs/tasks/T0-CARD-ID-COMMENT-BRANCH.md]
dod_command: npm run typecheck && node --test tests/surface/card-id-comment-ci.test.ts tests/surface/source-comment-references.test.ts tests/surface/ci-shard.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `scripts/card-id-comment-ci.ts` gets a ref as its argument, the script shall compare HEAD with the merge base of HEAD and that ref, with the output and the exit codes it has now; a missing merge base is a git error, exit 2.
  - R2. WHEN the script gets no argument, it shall compare HEAD with its first parent, as the pull request step of CI does now.
  - R3. WHEN `npm run check:tree` runs in a checkout that has `origin/main`, it shall fail on each reference that the commits after the merge base with `origin/main` add to a `src/**/*.ts` comment, and name file, line and id.
  - R4. WHERE the directory is no checkout or has no `origin/main`, the test of R3 shall pass and print that the pull request step makes this check.
acceptance:
  - 1. tests/surface/source-comment-references.test.ts :: `T0-CARD-ID-COMMENT-BRANCH acceptance 1` - the first of two commits adds the id, main then edits another reference, a repair removes the id, a main without common history gives exit 2, and the two cases of R4. RED with the tests alone. [R1] [R4] [dod arm 2]
  - 2. tests/surface/source-comment-references.test.ts :: `T0-CARD-ID-COMMENT-BRANCH acceptance 2` - this checkout. It is in `check:tree`, so the typecheck runs it. Green with the tests alone, because main adds no reference. [R3] [R4] [dod arm 1]
  - 3. tests/surface/card-id-comment-ci.test.ts, unchanged, runs the script without an argument and passes. [R2] [dod arm 2]
  - 4. Attempt evidence - on a trial branch, one commit adds `// T0-SEEDED` to a file under src/ and a second commit changes another file. `npm run check:tree` exits 1 and names file, line and id. The count test of the same file passes, and the script without an argument exits 0. [R3]
  - 5. Attempt evidence - wrong versions, each alone, and the test that fails - the ref not used, the tip of the ref in place of the merge base, a merge base also without an argument, no check of an absent `origin/main`, no check of an absent `.git`, a test helper that always gives null. [R1] [R2] [R4]
depends_on: []
budget: 60
tdd: true
sweep: "On 15eabff7 `git grep -n card-id-comment-ci -- docs README.md .github package.json` finds docs/OPERATIONS.md (the pull request step), docs/LESSONS.md and .github/workflows/ci.yml. Each describes or runs the script without an argument, so each stays true."
forbid: [a change of an existing test, of BASELINE or of the pull request step]
non_goals: ["A text that is not committed. The check reads HEAD, as the pull request step does; the DoD of `aidlc card attempt` runs on a clean commit.", "A list of the tests that read a changed document."]
---

# T0-CARD-ID-COMMENT-BRANCH
PR text: `Closes #1837`.
- **The count test stays.** Its `BASELINE` is 925 and main has 917 such lines, so up to eight new ids pass it. A line that changes and keeps its id never changes the count, and the pull request step refuses it.
- **The step in CI stays.** It alone covers a checkout without `origin/main`.

## Attempt evidence
| item | proof | result |
|---|---|---|
| 1 | `node --test tests/surface/source-comment-references.test.ts`, test `acceptance 1`; also with HEAD on the merge base and with the refs `""`, `absent` and `--fork-point`, with a report of 2 MiB, and with a user setting of git that stops each `git diff` | RED with the script of main: exit 0 and no output where `src/b.ts:1: T0-NEW` is expected. GREEN with the change. Also green with `GIT_DIR`, `GIT_INDEX_FILE`, `GIT_WORK_TREE` and `GIT_DIFF_OPTS` set in the parent |
| 2 | the same file, test `acceptance 2`, in this linked worktree and in a clone without `origin/main` | passes in both; the clone prints `no origin/main here: the pull request step makes this check` through the reporter of `check:tree` |
| 3 | `node --test tests/surface/card-id-comment-ci.test.ts`, unchanged | pass 3, fail 0 |
| 4 | trial commits on a detached HEAD: `// T0-SEEDED` in src/core/effort.ts, then a change of src/core/router.ts | `npm run check:tree` exit 1, `src/core/effort.ts:247: T0-SEEDED`; count test passes (918 of 925); the script without an argument exits 0 |
| 5 | twelve wrong versions, each alone, against both test files | each fails a test, see the guard sweep |

Guard sweep, the wrong version and the test that fails:
- the ref not used; `!ref` in place of `ref === undefined`; the tip of the ref in place of the merge base; no `--end-of-options` before the ref; no check of an absent `origin/main`; no check of an absent `.git`; a helper that always gives null; the default output limit of `spawnSync` (1 MiB); the user settings of git reach the script; the first parent only where main diverged; a named branch is required: `T0-CARD-ID-COMMENT-BRANCH acceptance 1`.
- the merge base also without an argument: the three tests of `tests/surface/card-id-comment-ci.test.ts`.
- `r.error?.message` in the test helper: `equivalent:` a child error leaves the status null, so the test fails with and without it. It only names the cause.
- `GIT_CONFIG_NOSYSTEM` in the test helper: no test, shown by hand. With the same setting in a file that `GIT_CONFIG_SYSTEM` names, the script exits 0 with `GIT_CONFIG_NOSYSTEM=1` and 2 without it.

Repair of R3 decision 1:
| finding | why the own checks missed it | proof |
|---|---|---|
| F1, the row `absent` was removed after RED | `not-run`: the diff of the test file from the RED commit to the candidate was not read for a lost assertion | the row is back |
| F2, a report above 1 MiB is cut | `blind-input`: each fixture gave a report of one short line | `acceptance 1` with a 2 MiB id fails without `maxBuffer` and passes with it |

Repair of R3 decision 2:
| finding | why the own checks missed it | proof |
|---|---|---|
| F3, the repair of F2 put a new commit before the assertion for a diverged main | `blind-test`: the assertion passes with the first parent in place of the merge base where main diverged, and no wrong version of that form was run | the assertion of the RED commit is back, the 2 MiB report has a commit of its own, and that wrong version fails |
| F4, a user setting of git reaches the script of the fixture | `environment`: the test ran only with the settings of this user | `acceptance 1` sets a `diff.orderFile` that does not exist in `$HOME/.gitconfig`; it fails on the blocked helper and passes on the repair |

Repair of R3 decision 3:
| finding | why the own checks missed it | proof |
|---|---|---|
| F3 again, `git checkout -` attached HEAD to its branch where the RED commit had a detached HEAD | `blind-test`: after the repair of F3 only the assertions were compared with the RED commit, not the commands before them | the commands are back; the wrong version that requires a named branch passes the blocked candidate and fails the repair |

The same gap elsewhere in the diff: none. The diff of `acceptance 1` from the RED commit to the candidate only adds lines: each command and each assertion of its body is unchanged. The `git` helper already reads no user setting. The script has one other output limit, `maxBuffer: 1 << 30` for git, and it reports a git error with exit 2.

By hand in throwaway repositories: a branch behind three commits of main that add ids, a detached HEAD, a linked worktree and an unreachable remote give only the reference of the branch; `-x`, an absent ref and a shallow clone without a merge base give exit 2.
