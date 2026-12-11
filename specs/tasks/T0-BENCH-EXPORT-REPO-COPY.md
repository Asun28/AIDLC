---
id: T0-BENCH-EXPORT-REPO-COPY
title: "review-bench-export.test.ts builds its git repository once and copies it into each test, not 13 git processes per test"
status: merged
branch: T0-BENCH-EXPORT-REPO-COPY
worktree: D:\wt\AIDLC\T0-BENCH-EXPORT-REPO-COPY
allow_paths:
  - tests/surface/review-bench-export.test.ts
  - specs/tasks/T0-BENCH-EXPORT-REPO-COPY.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/review-bench-export.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `tests/surface/review-bench-export.test.ts` shall build its fixture repository once per run of the file: a top-level `before` runs the steps of `repo()` on main ea3f4a0b (`:60-80`: 13 git processes, the three branches, `main` checked out, the empty `evals/review`) once, in a directory from `tmpDir` (`tests/infra/helpers.ts:18`), and keeps the `base`, `noCard` and `candidate` SHAs; a top-level `after` removes that directory with `rmSync(<dir>, { recursive: true, force: true })`, as `tests/surface/mutants.test.ts:66-71` does.
  - R2. `repo()` shall start no git process: it takes a new directory from `tmpDir('aidlc-bench-export-')`, copies the whole template, working tree and `.git`, to `<dir>/repo` with `cpSync(<template>, <dir>/repo, { recursive: true })` (as `mutants.test.ts:84-87`), and returns `root` as that destination, `caseDir` as `<root>/evals/review`, the three kept SHAs and the `cleanup` of main (`:79`). No test reads the template's path.
  - R3. The 38 test names, their order and bodies, every line that holds `assert`, the `Repo` interface (`:49-58`), `gitEnv`, `git` and `commitAll` (`:35-47`) shall stay as on main.
acceptance:
  - 1. The file passes alone with the 38 test names and count of main; the attempt evidence pastes the TAP summary of a main run and of a candidate run, an empty diff of their test-name lists in run order, and each skipped test with its reason (the one skip is `:618`, on a git that runs no hook defined in config; git 2.56.1.windows.1 skips none). [R1] [R2] [R3] [dod arm 3]
  - 2. `git diff origin/main --stat` lists only the test file and this card; `git diff origin/main -U0 -- tests/` adds or removes no line that holds `assert`, and the old-side range of each of its hunks lies within main's import block (`:7-20`) or `:59-81` (the lines between the `Repo` interface and `const finding`), so the 38 test declarations, their order, `Repo`, `gitEnv`, `git` and `commitAll` are byte-identical (the attempt evidence pastes the hunk headers; reviewer-verified). [R3]
  - 3. Reviewer-verified against the diff, the whole R1 and R2 lifecycle: one top-level `before` calls the build once, with the files, git argv and order of main `:63-78`; the three SHAs are kept from that build; `repo()` holds `cpSync(<template root>, <dir>/repo, { recursive: true })` of the whole repository and no `git(` or `commitAll(` call; `root` and `caseDir` come from that destination; only `before`, `after` and `repo()` read the template's path; one top-level `after` removes the template directory, and `repo().cleanup` is main's (`:79`). [R1] [R2]
  - 4. Every path a test makes after `repo()` lies under that test's `r.dir` or `r.root` (reviewer-verified, each listed in the attempt evidence with its line): the partial clones of `r.root` at `:546-547` (test `:542`) and `:643-644` (test `:639`), the hook marker and directories at `:593`, `:601` (test `:590`), `:615` (test `:612`) and `:647-648` (test `:639`), the junctions at `:685`, `:692`, `:705` (test `:677`) and `:814` (test `:808`), the linked worktree at `:900` (test `:891`). [R2]
  - 5. Durations: the file run alone on main and on the candidate on one Windows machine, at least two runs each, main and candidate alternating; the attempt evidence gives each run's measured wall time (the template build included) and TAP `duration_ms` total. The candidate's median wall time is lower than main's; when the two ranges overlap, the evidence adds another main and candidate pair. No fixed percentage. [R1] [R2]
  - 6. The typecheck is clean and `npm run check:tree` passes (`tests/surface/test-temp.test.ts` holds every temporary directory to `tmpDir`, the template's too). [dod arm 1] [dod arm 2]
depends_on: []
budget: 60
tdd: false
sweep: "Main ea3f4a0b: 38 `test(` calls; 37 begin with `const r = repo();`, all but the docs test at `:912`. `repo()` runs 13 git processes (`init`, three `commitAll` of 3 each, three `checkout`): 481 per run of the file, 13 after this card."
forbid: [network, a change under src/, a change under tests/infra/ or of another test file, removing or weakening an assertion, one repository shared by two tests]
non_goals:
  - "the CLI children of tests/surface/lessons.test.ts, tests/scenarios/card-terminal-goal.test.ts, tests/scenarios/finding-repro.test.ts and tests/scenarios/seal-binding.test.ts (issue 608, Recommended and Alternative A)"
  - "the CLI children this file starts (tests `:853` and `:891`)"
  - "a shared template-copy helper for other test files"
hygiene: "Issue 608, Alternative B (audit of 2026-11-29, index 600). The issue cites `repo()` at :60-76 (main 71e98577); on ea3f4a0b it is :60-80. tdd is false: no behaviour changes; the proof is the same names and count, unchanged asserts and a shorter run. No changelog fragment: `changelog.d/README.md` records a behaviour change and this card has none (precedents T0-LOCK-REFUSAL-FAST, T0-DEAD-PID-TESTS-2). Budget: added plus deleted lines of the test file, the card not counted; a drafting prototype outside the repository, never committed, changed 28 (21 added, 7 deleted, none holding `assert`). Drafting runs, Windows 11, Node 22.23.1, git 2.56.1.windows.1, the file alone, TAP total: main 63.2 s and 71.2 s (wall time recorded for the second only, 71.3 s); the prototype 35.9 s and 43.1 s (wall 36.0 s and 43.2 s), 38 of 38 passing, none skipped; the prototype with `repo()` handing every test the template's root itself (no copy) failed 32 of 38, so the tests detect a repository shared between tests. DoD on main: exit 0 in 75.2 s (check:tree 102 tests, the file 38 in 64.4 s). The docs test (`:912`) reads docs/OPERATIONS.md, which another lane edits; no shared file."
doc_sync: none
---

# T0-BENCH-EXPORT-REPO-COPY

## Deliverable
Issue 608, Alternative B. `repo()` of `tests/surface/review-bench-export.test.ts` builds the same three-commit repository in 37 of the 38 tests. Build it once in `before` and give each test a complete private copy, `.git` included, so each test still changes only its own repository.

## Acceptance
The `dod_command` above; expected exit code 0.
