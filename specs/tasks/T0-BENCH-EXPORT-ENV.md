---
id: T0-BENCH-EXPORT-ENV
title: "The bench export's git runner keeps the env each call passes, so noHookOptions sees a hook name that is not UTF-8 on Linux (issue 1074)"
status: merged
branch: T0-BENCH-EXPORT-ENV
worktree: D:\wt\AIDLC\T0-BENCH-EXPORT-ENV
allow_paths:
  - src/review/bench.ts
  - tests/surface/review-bench-export.test.ts
  - changelog.d/T0-BENCH-EXPORT-ENV.md
  - specs/tasks/T0-BENCH-EXPORT-ENV.md
dod_command: npm run typecheck && node --test tests/surface/review-bench-export.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The git runner of `exportBenchCases` shall give git the `env` of each call, else `process.env`, with `GIT_NO_LAZY_FETCH=1` and an empty `GIT_ALLOW_PROTOCOL` set over it.
  - R2. If the git configuration has a `hook.<name>.event` key whose name is not UTF-8, then `exportBenchCases` shall throw the `noHookOptions` error before any draft.
  - R3. `changelog.d/T0-BENCH-EXPORT-ENV.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/review-bench-export.test.ts`, new test. A named hook `<FF>` of `reference-transaction` is appended to `.git/config` as bytes. The export throws the R2 error, and no case file, bench ref or hook marker exists. RED on 3ad3c65a, WSL Ubuntu: `Missing expected exception`. On Windows it passes before the change. [R2] [dod arm 2]
  - 2. Same file, new test. `process.env` holds `GIT_NO_LAZY_FETCH=0` and `GIT_ALLOW_PROTOCOL=file`. The one `config` call reaches the runner with `process.env`, `LC_ALL=C` and the two R1 values over them. The test prints key names only. RED on 3ad3c65a, Windows and WSL Ubuntu: `LC_ALL` differs. [R1] [dod arm 2]
  - 3. Existing tests. No existing line of a test file changes. Every existing test of the DoD files passes. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R1] [R2] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant of the hygiene field runs alone in a copy, and its named tests fail on WSL Ubuntu. [R1] [R2]
  - 5. The changelog fragment meets R3, and `tests/surface/changelog-fragments.test.ts` passes. [R3] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CLEANUP-LEFTOVER-BYTES]
budget: 49
tdd: true
diagnosis:
  root_cause: "The export's runner replaces `env` with `process.env` plus its two variables (`src/review/bench.ts:731`). The `LC_ALL=C` that `noHookOptions` passes (`src/probes/git.ts:48`) is lost. In a UTF-8 locale, `--get-regexp` then lists no hook key that is not UTF-8."
  same_class: "Every runner wrapper in `src/` that sets `env`. `GitProbe.cleanMergeParent`, `firstAfter` (`src/probes/git.ts:362`, `:375`) and `cards impact` (`src/cli/main.ts:1154`) spread `opts.env`. The provider runner (`src/cli/main.ts:288`) spreads it over `process.env`. The mutant runner (`src/review/mutants.ts:194`) replaces it on purpose, so no inherited `GIT_*` variable reaches git. It serves `status`, `head` and two reads, and none calls `noHookOptions`. Only `noHookOptions` passes `env` into the export's runner."
sweep: "Base: main 3ad3c65a, which holds T0-CLEANUP-LEFTOVER-PATHS and T0-CLEANUP-LEFTOVER-BYTES. Each other git call of the export passes no `env`, so it gets `process.env` as before. Acceptance 6 of T1-REVIEW-BENCH-EXPORT pins the `config` argv and the two values on every call; it holds. `tests/surface/review-bench.test.ts` and `tests/core/review-reasons.test.ts` pass on the prototype (Windows, 48 tests, about 4 min); CI runs them. `aidlc cards impact` lists no open card on the two code paths. Main 0b3d7587, which merged T0-MOVE-CHECK-CANON-TREE, changes none of the allow_paths. T0-CLEANUP-LEFTOVER-REMOVE, now running, shares none."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/ or a new project import on the CLI start path"
non_goals:
  - "`docs/OPERATIONS.md`, Reviewer bench, names only the `=` refusal. `tests/surface/review-bench.test.ts` pins that paragraph word for word, and the byte refusal already held on Windows after T0-CLEANUP-LEFTOVER-BYTES."
  - "the `env` of a caller that passes `GIT_NO_LAZY_FETCH` or `GIT_ALLOW_PROTOCOL`: the export's two values win (R1)"
hygiene: "Issue 1074, the non-goal of T0-CLEANUP-LEFTOVER-BYTES. Prototype on 3ad3c65a: 39 changed lines outside the card file (`src/review/bench.ts` 3, the test file 35, the fragment 1). Budget 49 is 125% of 39, rounded up. RED, Windows (git 2.56.1, Node 22.23.1): item 2 fails, item 1 passes, as git for Windows lists the key without `LC_ALL=C`. RED, WSL Ubuntu (git 2.43.0, Node 22.23.1, `LANG=C.UTF-8`): items 1 and 2 fail. Git 2.43 runs no hook defined in config, so there item 1 proves the refusal, not the marker. Each mutant runs alone in a copy. The tests that fail on WSL Ubuntu: M1, the two values over `process.env` as on main: items 1 and 2. M2 the caller's `env` over the two values: item 2. M3 a caller's `env` in place of the two values: item 2 and acceptance 6 of T1-REVIEW-BENCH-EXPORT. On Windows, M1 fails item 2 only. Lessons checked (docs/LESSONS.md): T0-DIRTY-SUCCESS-2 (run the test file on Linux before the first R3); T0-BASE-SYNC-CLEAN-MERGE (git identity): the new tests spawn no commit or merge."
doc_sync: changelog.d/T0-BENCH-EXPORT-ENV.md (no loop behaviour changes, so neither docs/OPERATIONS.md nor docs/ARCHITECTURE.md)
---

# T0-BENCH-EXPORT-ENV

Issue: 1074

## Deliverable
On Linux, `aidlc review bench export` refuses a named hook whose name is not UTF-8, as it does on Windows.

## Context
Card T0-CLEANUP-LEFTOVER-BYTES made `noHookOptions` read hook keys with `LC_ALL=C` and refuse a name with U+FFFD. The bench export's runner drops that `env`. On Linux the key is then not listed, and the hook stays on for the export's `update-ref`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/review-bench-export.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on main 3ad3c65a they fail as each states. Item 3 holds every existing test of the DoD files.

## PR summary

### What
On Linux, `aidlc review bench export` now refuses a named hook whose name is not UTF-8. Windows already refused it.
Before, on Linux the export went on, and the hook could run for the export's `update-ref`. Now it throws the `noHookOptions` error before any draft.

### Why / Intent
Issue 1074, the non-goal of T0-CLEANUP-LEFTOVER-BYTES. The export's git runner replaced each call's `env` with `process.env` and its two fetch variables.
So the `LC_ALL=C` of `noHookOptions` was lost, and in a UTF-8 locale git listed no hook key that is not UTF-8.
The option not taken: set `LC_ALL=C` in the runner for every call. That changes the locale of calls that do not ask for it.

### How / Behaviour
One line in `exportBenchCases` (`src/review/bench.ts`). The runner spreads the call's `env`, else `process.env`, and sets `GIT_NO_LAZY_FETCH=1` and an empty `GIT_ALLOW_PROTOCOL` over it.
The two fetch variables still win over a caller's values.

### System impact
Only the `config` call of `noHookOptions` passes an `env` into this runner. Every other git call of the export gets `process.env`, as before.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: the export starts the same git processes.
Concurrency and locking: Not applicable: the change takes no lock and changes no shared state.

### Security
Permissions and trust boundaries: the export no longer runs a named hook on Linux that it cannot disable; it throws instead.
Untrusted input: the hook names in the git configuration. A lossy name is refused, not passed to git.
Secrets and personal data: the new env test compares by key and prints key names only, never a value.
Dependency changes: Not applicable: no package changes.

### Tests and review
Two new tests in `tests/surface/review-bench-export.test.ts`. No existing test line changes.
Failure cases: acceptance 1 writes a hook named by the byte FF and expects the refusal, with no case file, ref or hook marker. Acceptance 2 checks the env of the hook read.
Evidence and verification limits: the DoD passes on Windows. The test file and the mutant sweep also run on WSL Ubuntu with git 2.43, which runs no hook defined in config.

### Risk
Low: one runner line, and only one caller passes an `env` into it.
Failure and detection: a wrong env gives the old behaviour on Linux; acceptance 1 and 2 fail on it.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-BENCH-EXPORT-ENV, issue 1074.

### Docs
The fragment `changelog.d/T0-BENCH-EXPORT-ENV.md` records the change. No loop document changes.

## Attempt evidence

Base: origin/main 18981bc2, which holds 3ad3c65a and changes none of the allow_paths. RED commit 9608263b holds the two new tests on unchanged src. GREEN commit a840e2b7 changes `src/review/bench.ts:732`.
Windows: Node 22.23.1, git 2.56.1. WSL Ubuntu: Node 22.23.1, git 2.43.0, `LANG=C.UTF-8`, a copy of the worktree files, an empty global git config and `GIT_CONFIG_NOSYSTEM=1`.

| Item | Proof | Result |
|---|---|---|
| 1 | RED 9608263b, `T0-BENCH-EXPORT-ENV acceptance 1` | WSL: fails, `Missing expected exception`. Windows: passes, as the card states |
| 1 | the same test on the candidate | passes on both |
| 2 | RED 9608263b, `T0-BENCH-EXPORT-ENV acceptance 2` | fails on both: the differing key is `LC_ALL`; key names only are printed |
| 2 | the same test on the candidate | passes on both |
| 3 | `git diff origin/main...HEAD -U0 -- tests/` shows only added lines; the DoD runs every existing test of its files | passes |
| 4 | mutant sweep below, each mutant alone in its own copy; the worktree file is never mutated | each named test fails on WSL |
| 5 | `changelog.d/T0-BENCH-EXPORT-ENV.md`, `tests/surface/changelog-fragments.test.ts` in the DoD | passes |
| 6 | `npm run typecheck` (with `check:tree`) in the DoD | clean |

The DoD files on the candidate: Windows 44 tests, 44 pass, 0 fail; WSL 44 tests, 43 pass, 0 fail, 1 skipped (an existing test that skips on Linux).

Guard sweep (acceptance 4). The change adds one guard: the runner's `env` is the call's `env`, else `process.env`, under the two fetch variables. Each mutant runs `tests/surface/review-bench-export.test.ts` in its own copy.

| Mutant | Loosened form | Failing tests, WSL Ubuntu | Failing tests, Windows |
|---|---|---|---|
| M1 | the two values over `process.env`, as on main | items 1 and 2 | item 2 |
| M2 | the caller's `env` over the two values | item 2 | item 2 |
| M3 | a caller's `env` in place of the two values | item 2, T1-REVIEW-BENCH-EXPORT acceptance 6 | item 2, T1-REVIEW-BENCH-EXPORT acceptance 6 |

On Windows, git for Windows lists the key without `LC_ALL=C`, so M1 fails item 2 only there. Git 2.43 runs no hook defined in config, so on WSL item 1 proves the refusal, not the marker.
DoD on Windows at a840e2b7: exit 0; 44 tests, 44 pass, 0 fail.
The 12 test files that `aidlc cards impact` lists for `src/review/bench.ts` and the test file, on Windows at a840e2b7: exit 0; 93 tests, 93 pass, 0 fail.
