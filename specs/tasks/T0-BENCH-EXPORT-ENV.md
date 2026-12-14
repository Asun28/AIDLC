---
id: T0-BENCH-EXPORT-ENV
title: "The bench export's git runner keeps the env each call passes, so noHookOptions sees a hook name that is not UTF-8 on Linux (issue 1074)"
status: todo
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
