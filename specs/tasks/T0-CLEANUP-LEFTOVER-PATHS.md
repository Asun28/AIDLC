---
id: T0-CLEANUP-LEFTOVER-PATHS
title: "GitProbe.leftoverFindings resolves a relative mainRoot, dir or index from the process folder before any git call (issue 1071)"
status: merged
branch: T0-CLEANUP-LEFTOVER-PATHS
allow_paths:
  - src/probes/git.ts
  - tests/scenarios/card-close-cleanup.test.ts
  - changelog.d/T0-CLEANUP-LEFTOVER-PATHS.md
  - specs/tasks/T0-CLEANUP-LEFTOVER-PATHS.md
dod_command: npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `mainRoot`, `dir` or `index` is relative, `GitProbe.leftoverFindings` shall resolve it from the process working directory before its first git call.
  - R2. `changelog.d/T0-CLEANUP-LEFTOVER-PATHS.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/card-close-cleanup.test.ts`, new test, on the fixture `stopped` of T0-CLEANUP-LEFTOVER-FINDINGS with a gitlink, a changed tracked file and an untracked file. From a working directory other than `mainRoot` (`<mainRoot>/elsewhere/cwd`), a relative `mainRoot`, `dir` and `index` give `S sub`, `M app/Main.kt` and `?? notes.txt`. That folder then holds `leftover-index` and `leftover-index.exclude`, and the entries of `dir` and the top of `.git` are unchanged. RED on 9f663fc3: the `GitProbeError` of `rev-parse`, with git's `Invalid path` for `dir` read from `mainRoot`. [R1] [dod arm 2]
  - 2. Existing tests. No existing line of a test file changes. Every existing test of both scenario files passes, among them rows (a) to (o) and the guard rows of T0-CLEANUP-LEFTOVER-FINDINGS. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [dod arm 2]
  - 3. Mutant sweep in the attempt evidence. Each mutant of the hygiene field is applied alone, the test of item 1 runs, and the file is restored before the full DoD. [R1]
  - 4. The changelog fragment meets R2, and `tests/surface/changelog-fragments.test.ts` passes. [R2] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CLEANUP-LEFTOVER-FINDINGS]
budget: 38
tdd: true
diagnosis:
  root_cause: "`leftoverFindings` hands its paths on as given (`src/probes/git.ts:178`, `:185`, `:210`, `:214`). Git runs in `mainRoot`, so it reads a relative `dir` (`--work-tree`), `index` (`GIT_INDEX_FILE`) and `<index>.exclude` (`--exclude-from`) from there. `writeFileSync` and `lstatSync` read them from the process folder. R3 decision 5 of T0-CLEANUP-LEFTOVER-FINDINGS, F12."
  same_class: "Each path the method uses. `dir`: `--work-tree` and the gitlink `lstatSync`. `index`: `GIT_INDEX_FILE`, the `writeFileSync` of `<index>.exclude` and `--exclude-from`. `mainRoot`: the spawn folder of every git call, which the system already reads from the process folder. All three are resolved once, at the top. No other path reaches git or the file system: the tip, the branch and the object names are not paths."
sweep: "Base: main 9f663fc3; main f7a1db77 changes none of the allow_paths. The method has no caller yet. Card T0-CLEANUP-LEFTOVER-CHECK passes an index in a new `mkdtemp` folder and the expected worktree path; both are resolved from the process folder, as `findWorktree` and `samePath` resolve paths. `aidlc cards impact` of the paths, cards: T0-CLOSE-RUN-RECORDS and T1-REVIEW-POLICY-PIN (`src/probes/git.ts`, other functions); T0-CLOSE-RUN-RECORDS, T0-CLEANUP-LEFTOVER-CHECK and T0-CLEANUP-LEFTOVER-REMOVE (this test file, each appending); T0-CLEANUP-LEFTOVER-BYTES comes after this card by `depends_on`. The others are not ordered with this card, and the second card to merge syncs its base by a merge."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/ or a new project import on the CLI start path"
non_goals:
  - "a relative path read from `mainRoot`: the method follows the Node rule, as the rest of `GitProbe` does"
  - "`GIT_DIR`, `GIT_COMMON_DIR` or `GIT_OBJECT_DIRECTORY` in the caller's environment: every `GitProbe` method passes `process.env` on"
  - "bytes that are not UTF-8 in git output: card T0-CLEANUP-LEFTOVER-BYTES"
hygiene: "Issue 1071, R3 decision 5 of T0-CLEANUP-LEFTOVER-FINDINGS (F12), which the owner deferred on 2026-12-13. Split from issue 1070 so each card keeps margin under 150: card T0-CLEANUP-LEFTOVER-BYTES comes next. Prototype on main 9f663fc3: 30 changed lines outside the card file (`src/probes/git.ts` 2, the test file 27, the fragment 1); budget 38, 125% of 30 rounded up. RED on 9f663fc3, Windows (git 2.56.1, Node 22) and WSL Ubuntu (git 2.43.0, Node 22.23.1): item 1 throws the `GitProbeError` of `rev-parse`. Mutants, each alone on WSL Ubuntu: P1 `index` not resolved (item 1 fails); P2 `dir` not resolved (item 1 fails); P3 `mainRoot` not resolved: equivalent, as spawn reads a relative `cwd` from the process folder. Lessons checked (docs/LESSONS.md): T0-DIRTY-SUCCESS-2 (run the test file on Linux before the first R3). No CLI-start module is added."
doc_sync: changelog.d/T0-CLEANUP-LEFTOVER-PATHS.md (no loop behaviour changes, so neither docs/OPERATIONS.md nor docs/ARCHITECTURE.md)
---

# T0-CLEANUP-LEFTOVER-PATHS

Issue: 1071

## Deliverable
`GitProbe.leftoverFindings` reads the same folders as git when a caller passes a relative `mainRoot`, `dir` or `index`.

## Context
Card T0-CLEANUP-LEFTOVER-FINDINGS merged with three deferred R3 findings. This card repairs F12. Git read a relative `dir` and `index` from `mainRoot`; the exclude file write and the gitlink check read them from the process folder. Card T0-CLEANUP-LEFTOVER-BYTES repairs F10 and F11.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes and fails on main 9f663fc3; item 2 holds every existing test of both scenario files.

## PR summary

### What
`GitProbe.leftoverFindings` resolves a relative `mainRoot`, `dir` or `index` from the process folder first. One new test covers it.

### Why / Intent
Issue 1071, R3 finding F12 of T0-CLEANUP-LEFTOVER-FINDINGS. Git read relative paths from `mainRoot`, but the file writes read them from the process folder.

### How / Behaviour
The method calls `path.resolve` on the three paths before its first git call. Absolute paths do not change.

### System impact
The method has one caller, `leftoverReason` in `src/loop/worktree-reclaim.ts`. Its paths already resolve from the process folder, so its result does not change.

### Security
No new input, command or secret. The method writes only `index` and `<index>.exclude`, as before.

### Tests and review
A new test in `tests/scenarios/card-close-cleanup.test.ts` runs the method from another folder. No existing test line changes. R3 reviews the candidate.

### Risk
Low. The change is one line in one method.

### Ownership
Card T0-CLEANUP-LEFTOVER-PATHS, issue 1071.

### Docs
The changelog fragment `changelog.d/T0-CLEANUP-LEFTOVER-PATHS.md` records the change. No loop document changes.

## Attempt evidence

Base: origin/main f320a3ce. The target lines of the prototype were unchanged on this base: `leftoverFindings` starts at `src/probes/git.ts:177`. The test file grew to 1218 lines through T0-CLEANUP-LEFTOVER-CHECK, so the new test is appended at its end.

| Item | Proof | Result |
|---|---|---|
| 1 | RED commit 58d4a9c9, test `T0-CLEANUP-LEFTOVER-PATHS acceptance 1 [R1]` on unchanged src | fails: `GitProbeError` of `rev-parse`, `Invalid path` for `dir` read from `mainRoot` |
| 1 | the same test on the candidate | passes |
| 2 | `git diff origin/main...HEAD -U0 -- tests/` shows only added lines; DoD runs both scenario files | passes |
| 3 | mutant sweep below, each mutant alone, file restored before the DoD | as the hygiene field says |
| 4 | `changelog.d/T0-CLEANUP-LEFTOVER-PATHS.md`, `tests/surface/changelog-fragments.test.ts` in the DoD | passes |
| 5 | `npm run typecheck` (with `check:tree`) in the DoD | clean |

Guard sweep (Windows, git config global empty, no system config):

| Mutant | Loosened form | Item 1 test |
|---|---|---|
| P1 | `index` not resolved | fails: `cannot use leftover-index.exclude as an exclude file` |
| P2 | `dir` not resolved | fails: `Invalid path` from `rev-parse` |
| P3 | `mainRoot` not resolved | equivalent: spawn reads a relative `cwd` from the process folder, as `path.resolve` does |

Linux run (lesson T0-DIRTY-SUCCESS-2): WSL Ubuntu, Node v24.3.0, git 2.43.0. `tests/scenarios/card-close-cleanup.test.ts` on the candidate tree: 79 tests, 79 pass, 0 fail.
DoD on Windows: exit 0; 200 tests, 193 pass, 0 fail, 7 skipped.

Guard sweep on WSL Ubuntu (R3 decision 2): `git archive` of commit b4892ce9, Node v24.3.0, git 2.43.0, git config global empty, no system config. Each mutant is applied alone to `src/probes/git.ts:179`, the item 1 test runs, and the file is restored; `cmp` confirms the restore.

| Mutant | Item 1 test |
|---|---|
| none | exit 0, 1 pass |
| P1 `index` not resolved | exit 1, 1 fail |
| P2 `dir` not resolved | exit 1, 1 fail |
| P3 `mainRoot` not resolved | exit 0, 1 pass: equivalent, as above |
