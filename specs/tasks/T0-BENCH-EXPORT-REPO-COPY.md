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

## PR summary

### What
The test file `tests/surface/review-bench-export.test.ts` builds its fixture git repository once for each run. Each test gets a full copy of it.

### Why / Intent
This is issue 608, Alternative B. Before this change, 37 tests each started 13 git processes to build the same repository.

### How / Behaviour
A top-level `before` builds the repository in a `tmpDir` directory and keeps the three commit SHAs. `repo()` copies the working tree and `.git` with `cpSync`. A top-level `after` removes the template directory.

### System impact
Only one test file changes. No source, helper or other test file changes. The test names, order and bodies stay the same.

### Security
No change. The tests use only temporary directories and local git.

### Tests and review
All 38 tests pass, with the same names in the same order as main. On one Windows machine, the file took 34.0 s and 34.2 s, against 58.1 s and 57.0 s on main.

### Risk
The risk is low. Each test still has its own repository. A variant that shares one repository fails 32 of 38 tests.

### Ownership
The loop owns this card. No other open card changes the test file.

### Docs
No change. The card has no behaviour change, so it has no changelog fragment.

## Attempt evidence

Environment: Windows 11, Node v22.23.1, git version 2.56.1.windows.1, base origin/main d0606270. Each run is `node --test --test-reporter=tap tests/surface/review-bench-export.test.ts`, the file alone, in the worktree. For a main run the file was replaced by `git show origin/main:tests/surface/review-bench-export.test.ts`, then restored; `git diff --stat` was checked after each run.

| Item | Proof | Result |
| --- | --- | --- |
| 1 | TAP summaries of main and candidate runs, diff of the run-order name lists, skip list | 38 tests, 38 pass, 0 skipped on both; name diff empty |
| 2 | `git diff origin/main --stat`; `git diff origin/main -U0 -- tests/` hunk headers and an `assert` grep | two files; old-side hunks `:10`, `:13`, `:60-62`, after `:76`, `:78-79`; no `assert` line |
| 3 | Lifecycle in the diff: `buildTemplate` `:60-78`, `before` `:81-85`, `after` `:86`, `repo()` `:88-94` | reviewer-verified, description below |
| 4 | Path list below, main and candidate lines | every path under `r.dir` or `r.root` |
| 5 | Two alternating main and candidate runs: wall time and TAP `duration_ms` | candidate median wall 34.1 s against 57.6 s; ranges do not overlap |
| 6 | `dod_command` | exit 0: typecheck clean, check:tree 102/102, the file 38/38 |

### 1. TAP summaries, names, skips

```
== main-run1.tap
# tests 38
# pass 38
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 58034.6696
== cand-run1.tap
# tests 38
# pass 38
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 33889.1015
== main-run2.tap
# tests 38
# pass 38
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 56910.8304
== cand-run2.tap
# tests 38
# pass 38
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 34099.2504
```

Test-name lists in run order, from the top-level `ok N - <name>` lines of main run 1 and candidate run 1: `diff main-names.txt cand-names.txt` prints nothing and exits 0; each list has 38 names.

Skips: none on either side. The one conditional skip is main `:618` (candidate `:632`), `t.skip('this git runs no hook defined in config')`; git 2.56.1.windows.1 runs such a hook, so the test does not skip.

### 2. Diff stat and hunks

```
$ git diff --numstat origin/main -- tests/
21	7	tests/surface/review-bench-export.test.ts
$ git diff -U0 origin/main -- tests/ | grep -E '^@@'
@@ -10 +10 @@ import { createHash } from 'node:crypto';
@@ -13 +13 @@ import path from 'node:path';
@@ -60,3 +60,2 @@ interface Repo {
@@ -76,0 +76,16 @@ function repo(): Repo {
@@ -78,2 +93 @@ function repo(): Repo {
$ git diff -U0 origin/main -- tests/ | grep -cE '^[+-][^+-].*assert'
0
```

```
$ git diff origin/main --stat
 specs/tasks/T0-BENCH-EXPORT-REPO-COPY.md  | 170 ++++++++++++++++++++++++++++++
 tests/surface/review-bench-export.test.ts |  28 +++--
 2 files changed, 191 insertions(+), 7 deletions(-)
```

Old-side ranges: `:10` and `:13` lie in the import block `:7-20`; `:60-62`, after `:76`, and `:78-79` lie in `:59-81`. Test-file budget: 28 of 60 lines.

### 3. Lifecycle

`buildTemplate(root)` holds main `:63-78` in the same order (the `mkdir`, `init`, three `commitAll`, three `checkout`, the files, then the empty `evals/review`) and returns the three SHAs. One top-level `before` calls it once on `<tmpDir('aidlc-bench-export-template-')>/repo`. One top-level `after` runs `rmSync(template.dir, { recursive: true, force: true })`. `repo()` runs `cpSync(template.root, root, { recursive: true })` into `<tmpDir('aidlc-bench-export-')>/repo`, takes `caseDir` from that `root`, returns the kept SHAs and main's `cleanup`, and calls no `git(` or `commitAll(`. Only `before`, `after` and `repo()` read `template`.

### 4. Paths a test makes after `repo()` (main line, candidate line)

- test `:542` (`:556`): partial clone `path.join(r.dir, 'partial')` at `:546-547` (`:560-561`), cloned from `r.root`.
- test `:590` (`:604`): marker `path.join(r.dir, 'hook-ran')` at `:593` (`:607`); hooks directory `path.join(r.dir, 'other-hooks')` at `:601` (`:615`).
- test `:612` (`:626`): marker `path.join(r.dir, 'hook-ran')` at `:615` (`:629`).
- test `:639` (`:653`): partial clone `path.join(r.dir, 'partial')` at `:643-644` (`:657-658`); marker `path.join(r.dir, 'helper-ran')` and directory `path.join(r.dir, 'helpers')` at `:647-648` (`:661-662`).
- test `:677` (`:691`): junctions at `:685`, `:692`, `:705` (`:699`, `:706`, `:719`) between `path.join(r.root, 'link')`, `path.join(r.dir, 'state')` and `path.join(r.dir, 'cases')`.
- test `:808` (`:822`): junction `path.join(r.root, 'link')` to `<r.dir>/state/cards` at `:814` (`:828`).
- test `:891` (`:905`): linked worktree `path.join(r.dir, 'linked')` at `:900` (`:914`), added from `r.root`.

Isolation check: the candidate with `repo()` returning `template.root` itself (candidate `:90-91` replaced by `const root = template.root;`, no copy) fails 32 of 38 (`# tests 38`, `# pass 6`, `# fail 32`). The tests detect one repository shared between tests.

### 5. Durations (alternating, one machine)

```
main run1 exit=0 wall=58.1s
cand run1 exit=0 wall=34.0s
main run2 exit=0 wall=57.0s
cand run2 exit=0 wall=34.2s
```

TAP `duration_ms`: main 58034.6696 and 56910.8304; candidate 33889.1015 and 34099.2504. Wall time is `date` before and after the `node --test` process, the template build included. Median wall: main 57.6 s, candidate 34.1 s. The ranges (57.0-58.1 s and 34.0-34.2 s) do not overlap, so no further pair is needed.

### 6. DoD

`npm run typecheck && npm run check:tree && node --test tests/surface/review-bench-export.test.ts`: exit 0, wall 49.1 s.

```
> aidlc@0.2.0 typecheck
> tsc -p tsconfig.test.json --noEmit

> aidlc@0.2.0 check:tree
> node --test tests/core/parse-guard.test.ts tests/infra/update-json.test.ts tests/surface/layers.test.ts tests/surface/mirror.test.ts tests/surface/module-map.test.ts tests/surface/prose.test.ts tests/surface/test-audit.test.ts tests/surface/test-temp.test.ts
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2788.9846
# tests 38
# suites 0
# pass 38
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 33394.2338
```

### Guard sweep

The change adds no guard: no bound, comparison, regex, early return, filter, sort or dedupe. `buildTemplate`, `before`, `after` and `repo()` are straight-line code. The copy is the one isolation property; the isolation check above removes it and 32 of 38 tests fail.

### RED

`tdd: false` in the front matter: no behaviour changes, so there is no RED receipt.
