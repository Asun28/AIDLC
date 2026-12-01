---
id: T0-TEST-GIT-HELPER
title: "tests/infra/helpers.ts exports the git(cwd, args) helper that seven test files copy; a scan lists the top-level git helpers that differ"
status: merged
branch: T0-TEST-GIT-HELPER
worktree: D:\wt\AIDLC\T0-TEST-GIT-HELPER
allow_paths:
  - tests/infra/helpers.ts
  - tests/surface/test-git-helper.test.ts
  - tests/infra/base-sync.test.ts
  - tests/scenarios/advisory-withdraw.test.ts
  - tests/scenarios/candidate-pins.test.ts
  - tests/scenarios/card-close-cleanup.test.ts
  - tests/scenarios/finding-identity.test.ts
  - tests/scenarios/second-pass.test.ts
  - tests/scenarios/worktree-reclaim.test.ts
  - specs/tasks/T0-TEST-GIT-HELPER.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/test-git-helper.test.ts tests/infra/base-sync.test.ts tests/scenarios/advisory-withdraw.test.ts tests/scenarios/candidate-pins.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/finding-identity.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/test-temp-cleanup.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `tests/infra/helpers.ts` shall export `git(cwd: string, args: string[]): string` whose body is `tests/infra/base-sync.test.ts:25-27` byte for byte (`spawnSync` of git with `user.name=t`, `user.email=t@example.com` and `commit.gpgsign=false`, options `{ cwd, encoding: 'utf8', windowsHide: true }`; asserts status 0; returns stdout trimmed), with `spawnSync` imported from `node:child_process` and `assert` from `node:assert/strict`.
  - R2. The seven test files whose top-level `git` declaration is byte-identical to `base-sync.test.ts:24-28` shall delete it and import R1's `git`: `base-sync.test.ts:24`, `scenarios/advisory-withdraw.test.ts:34`, `scenarios/candidate-pins.test.ts:31`, `scenarios/card-close-cleanup.test.ts:24`, `scenarios/finding-identity.test.ts:35`, `scenarios/second-pass.test.ts:38`, `scenarios/worktree-reclaim.test.ts:32`; every call stays as on main, and a `spawnSync` import left unused (`advisory-withdraw.test.ts:8`, `second-pass.test.ts:7`) is deleted.
  - R3. New `tests/surface/test-git-helper.test.ts` shall parse with the `typescript` compiler each `.ts` file under `tests/` whose text matches `/\bgit\s*[=:(<]/`, report each top-level `git` (a function declaration with a body, or a variable whose initializer is an arrow function or function expression) as `<file>#git`, and require the sorted reports to equal `tests/infra/helpers.ts#git` plus a list in the file of the 21 variants of non_goals, no listed variant having the parameters, return type and body text of the helpers.ts one.
  - R4. The seven R2 files shall keep every test, its name and every line that holds `assert`, except each deleted helper's `assert.equal(r.status, 0, ...)` line, which R1 holds unchanged.
acceptance:
  - 1. The R3 list test fails on main with exactly the seven R2 files reported outside the list and `tests/infra/helpers.ts#git` missing, and passes after R1 and R2. RED on main. [R3] [dod arm 3]
  - 2. Same file, a test of the scan over sources in memory. Reported: a top-level function, an exported one, a `const` arrow, an exported `let` function expression. Not reported: a function nested in another, `const git = makeGit(true)` (the form of `finding-identity.test.ts:78`), a class method, a comment or string. [R3] [dod arm 3]
  - 3. The seven R2 files and `tests/surface/test-temp-cleanup.test.ts`, which loads helpers.ts in child processes, give main's test names and counts (51485a2b, Windows: 245 tests, 237 pass, 8 skipped); TAP summaries pasted at RED and at the candidate. [R1] [R2] [R4] [dod arm 3]
  - 4. Reviewer-verified against `git diff <base>...HEAD`, `<base>` the branch's base commit, recorded in the attempt evidence: only allow_paths files change; helpers.ts adds the two imports and the function, whose body lines equal the removed `base-sync.test.ts:25-27`; each R2 file removes its helper and the blank line after it and changes only import lines. [R1] [R2] [R4]
  - 5. Guard sweep in the attempt evidence, each alone, then restored: the helper copied into a new file under `tests/` fails item 1 naming that file; the same helper as a top-level `const git = (cwd: string, args: string[]): string => {...}` fails it; one listed variant edited to the helpers.ts parameters and body fails the shape check; one list entry dropped fails it. [R3] [dod arm 3]
  - 6. The typecheck is clean (`noUnusedLocals` refuses a left `spawnSync` import) and `npm run check:tree` passes, `test-temp.test.ts` over the new file included. [dod arm 1] [dod arm 2]
depends_on: []
budget: 145
tdd: true
sweep: "Main 51485a2b. `git grep -n -E '^\\s*(export )?(async )?function git\\b' -- tests`: 26 declarations, not the issue's 25; a scratch script comparing each declaration's text with `base-sync.test.ts:24-28` found 7 identical (R2) and 19 that differ. `git grep -n -E '^(export )?(const|let) git\\b' -- tests`: `evals-exit.test.ts:15`, `evals.test.ts:14`, both differ. None of the seven is a parallel-lane file or `hook-git-prefetch.test.ts`."
forbid: [network, credentials, "a change under src/ or bench/", "removing or weakening an assertion"]
non_goals:
  - "the `childEnv` part of issue 578: its seven copies stay, `hook-git-prefetch.test.ts` among them (held card T0-HOOK-GIT-ONCE)"
  - "the 21 variants, each kept and listed by R3: fixed commit dates (`surface/review-bench.test.ts:26`, `review-bench-formal-command`, `-order-pre`, `-rounds` `:17`); an `env` (`review-bench-export.test.ts:37`); rest parameters or no return (`infra/dod-shell:38`, `scenarios/card-state-stored:141`, `card-terminal-goal:89`, `delta-no-merge:18`, `finding-repro:28`, `ops-cwd:98`, `prepare-start-command:13`, `prepare-worktree:17`, `review-no-run:28`, `review-r3-wait:114`, `surface/init-base-ci:35`, `mutants:24`, `web-guidance:705`); arguments reversed (`infra/paths.test.ts:9`); top-level arrows (`surface/evals.test.ts:14`, `evals-exit.test.ts:15`)"
  - "git helpers nested in a function (20 `const git = (` sites, such as `command-lines.test.ts:162`)"
  - "adding the scan to `check:tree`: `tests/surface/check-tree.test.ts:10-24` pins its eight files and names the count; CI runs the scan in the full suite"
hygiene: "Issue 578, the git helper part. Guard location: a new file beside `test-temp.test.ts`, the other scan over `tests/`; `bench.test.ts` holds bench tests and the childEnv scan, and `test-temp.test.ts` scans temporary directories and is pinned in check:tree, so neither fits, and a new file touches no parallel lane. `delta-no-merge.test.ts:18` has the R1 body with `...args`, so R3 compares parameters with the body, not the body alone. `finding-identity.test.ts:78` shadows `git` inside `r3Block` on main and after. No changelog fragment: `changelog.d/README.md` records a behaviour change and this card has none (precedent T0-CHILDENV-BENCHENV). Prototype in the drafter's scratch folder (main 51485a2b, Windows, Node 22.23.1): item 1 RED on main as stated; the four item 5 mutants each fail item 1; a copy nested in a function passes (non_goals); the new test takes 2.1 s (4.6 s without the text filter); the full DoD exits 0 (247 tests, 239 pass, 8 skipped). Budget, added plus deleted against `<base>`: this card is registered on main before the branch (as T0-CHILDENV-BENCHENV), so it counts helpers.ts 9, the seven files 54, the new test 60 (123) and about 15 lines of attempt evidence, 138. DoD on main without the new file: exit 0 in 123 s (check:tree 102 pass; the eight files 245 tests, 237 pass, 8 skipped)."
doc_sync: none
---

# T0-TEST-GIT-HELPER

## Deliverable
Issue 578, its second point: the seven exact copies of the `git(cwd, args)` test helper become one export of `tests/infra/helpers.ts`, and a scan keeps new top-level `git` helpers from appearing outside a list of the variants that differ.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
`tests/infra/helpers.ts` now exports the `git(cwd, args)` test helper. Seven test files import it and delete their own copy. A new scan test lists the other top-level `git` helpers under `tests/`.

### Why / Intent
Issue 578 found seven identical copies of one test helper. One shared copy is easier to keep correct. The scan stops a new copy from appearing.

### How / Behaviour
The helper body is the same text as the deleted copies. The scan parses each test file with the `typescript` compiler and reports each top-level `git` helper. It requires the shared helper plus a list of 21 variants, and no variant may have the shared parameters and body.

### System impact
Only test support code changes. No file under `src/` or `bench/` changes.

### Security
No change. The helper runs local git in temporary directories, as before.

### Tests and review
The seven changed files keep their test names and counts. The new test file has a scan test and a test of the scan over sources in memory. R3 reviews the candidate.

### Risk
Low. A wrong import fails the typecheck. The scan can fail when a new test file adds a top-level `git`; the fix is to import the shared helper.

### Ownership
Card T0-TEST-GIT-HELPER, goal g-20261201125719-201c0e.

### Docs
No docs change. The change has no behaviour change, so it has no changelog fragment.

## Attempt evidence

Attempt 1, Windows, Node 22. Base 34f34543, merged with origin/main 2f90032d (T0-CARDS-IMPACT-CORE adds `tests/surface/card-impact.test.ts`, no top-level `git`; the guard test passes after the merge). `<base>` for item 4 is 2f90032d.

| Item | Proof | Result |
|---|---|---|
| 1 | RED commit 13d4b929 (test file only), `node --test tests/surface/test-git-helper.test.ts` on main code | `not ok 1`, the seven R2 files `+`, `tests/infra/helpers.ts#git` `-`; after R1 and R2: `ok 1` |
| 2 | same file, tests 2 and 3 (the eight item 2 rows, plus a bodyless `declare function git` row and a shape test the guard sweep needs) | ok 2, ok 3 |
| 3 | each file alone at main 34f34543 and at the candidate; top-level test names compared with `cmp` | identical names and counts, 245 tests, 237 pass, 8 skipped both |
| 4 | `git diff --stat 2f90032d...HEAD -- tests` below; the helpers.ts `+` lines equal the removed `base-sync.test.ts:24-28` | only allow_paths files |
| 5 | guard sweep below | each mutant fails |
| 6 | DoD before `card attempt`: typecheck exit 0, check:tree with `test-temp.test.ts` | exit 0, check:tree 102 pass, card files 248 tests, 240 pass, 8 skipped |

DoD run at the candidate code (exit 0), raw TAP summaries, check:tree then the card files:
```
# tests 102
# pass 102
# fail 0
# skipped 0
# duration_ms 3981.5726
# tests 248
# pass 240
# fail 0
# skipped 8
# duration_ms 106113.5003
```

RED, the guard test on main code (test 3 added after RED):
```
not ok 1 - T0-TEST-GIT-HELPER acceptance 1: ... [R3]
    +   'tests/infra/base-sync.test.ts#git',
    -   'tests/infra/helpers.ts#git',
    +   'tests/scenarios/advisory-withdraw.test.ts#git',
    +   'tests/scenarios/candidate-pins.test.ts#git',
    +   'tests/scenarios/card-close-cleanup.test.ts#git',
    +   'tests/scenarios/finding-identity.test.ts#git',
    +   'tests/scenarios/second-pass.test.ts#git',
    +   'tests/scenarios/worktree-reclaim.test.ts#git',
ok 2 - T0-TEST-GIT-HELPER acceptance 2: ... [R3]
# tests 2 # pass 1 # fail 1 # skipped 0 # duration_ms 1013.6199
```
Item 3, main 34f34543 (raw TAP summary lines, one line per file):
```
tests/infra/base-sync.test.ts exit=0 # tests 24 # pass 23 # fail 0 # skipped 1 # duration_ms 14812.8776
tests/scenarios/advisory-withdraw.test.ts exit=0 # tests 10 # pass 10 # fail 0 # skipped 0 # duration_ms 20285.6883
tests/scenarios/candidate-pins.test.ts exit=0 # tests 16 # pass 16 # fail 0 # skipped 0 # duration_ms 59240.8209
tests/scenarios/card-close-cleanup.test.ts exit=0 # tests 51 # pass 49 # fail 0 # skipped 2 # duration_ms 33119.5829
tests/scenarios/finding-identity.test.ts exit=0 # tests 7 # pass 7 # fail 0 # skipped 0 # duration_ms 10767.5722
tests/scenarios/second-pass.test.ts exit=0 # tests 18 # pass 18 # fail 0 # skipped 0 # duration_ms 80913.1499
tests/scenarios/worktree-reclaim.test.ts exit=0 # tests 113 # pass 109 # fail 0 # skipped 4 # duration_ms 182190.1888
tests/surface/test-temp-cleanup.test.ts exit=0 # tests 6 # pass 5 # fail 0 # skipped 1 # duration_ms 27888.3508
```
Item 3, candidate (each line followed by `names identical to main` in the run):
```
tests/infra/base-sync.test.ts exit=0 # tests 24 # pass 23 # fail 0 # skipped 1 # duration_ms 18968.465
tests/scenarios/advisory-withdraw.test.ts exit=0 # tests 10 # pass 10 # fail 0 # skipped 0 # duration_ms 111881.6443
tests/scenarios/candidate-pins.test.ts exit=0 # tests 16 # pass 16 # fail 0 # skipped 0 # duration_ms 159463.1662
tests/scenarios/card-close-cleanup.test.ts exit=0 # tests 51 # pass 49 # fail 0 # skipped 2 # duration_ms 38271.465
tests/scenarios/finding-identity.test.ts exit=0 # tests 7 # pass 7 # fail 0 # skipped 0 # duration_ms 10411.5087
tests/scenarios/second-pass.test.ts exit=0 # tests 18 # pass 18 # fail 0 # skipped 0 # duration_ms 96528.9681
tests/scenarios/worktree-reclaim.test.ts exit=0 # tests 113 # pass 109 # fail 0 # skipped 4 # duration_ms 77898.5525
tests/surface/test-temp-cleanup.test.ts exit=0 # tests 6 # pass 5 # fail 0 # skipped 1 # duration_ms 5800.0521
```
Item 4, `git diff --stat 2f90032d...HEAD -- tests` (this card file changes too):
```
 tests/infra/base-sync.test.ts              |  8 +---
 tests/infra/helpers.ts                     |  9 ++++
 tests/scenarios/advisory-withdraw.test.ts  |  8 +---
 tests/scenarios/candidate-pins.test.ts     |  7 +--
 tests/scenarios/card-close-cleanup.test.ts |  8 +---
 tests/scenarios/finding-identity.test.ts   |  8 +---
 tests/scenarios/second-pass.test.ts        |  8 +---
 tests/scenarios/worktree-reclaim.test.ts   |  7 +--
 tests/surface/test-git-helper.test.ts      | 71 ++++++++++++++++++++++++++++++
 9 files changed, 87 insertions(+), 47 deletions(-)
```
Item 5, guard sweep: each mutant alone, `node --test tests/surface/test-git-helper.test.ts`, then restored (`git status` clean after). One line per mutant from the sweep log: exit code, failing tests, first unexpected site; M9, M11 and M12 report many more sites.
```
== M1 copy in a new file              exit=1  not ok 1, + 'tests/scenarios/zz-copy.test.ts#git'
== M2 const arrow copy                exit=1  not ok 1, + 'tests/scenarios/zz-copy.test.ts#git'
== M3 variant review-bench-export edited to the shared shape  exit=1  not ok 1, + 'tests/surface/review-bench-export.test.ts#git'
== M4 list entry dropped              exit=1  not ok 1, + 'tests/infra/paths.test.ts#git'
== M6 function without body reported  exit=1  not ok 2, + 'tests/x.ts#git'
== M7 shape without parameters        exit=1  not ok 1 (+ 'tests/scenarios/delta-no-merge.test.ts#git'), not ok 3
== M8 shape without return type       exit=1  not ok 3
== M9 shape without body              exit=1  not ok 1 (+ 'tests/surface/review-bench-export.test.ts#git'), not ok 3
== M10 any initializer                exit=1  not ok 2
== M11 variable of any name           exit=1  not ok 1 (+ 'tests/core/parse-guard.test.ts#git')
== M12 function of any name           exit=1  not ok 1 (+ 'tests/infra/base-sync.test.ts#git'), not ok 2 (+ 'tests/x.ts#git')
== M14 .ts filter removed             exit=1  not ok 1
== M5 nested copy (control)           exit=0  # fail 0
```
equivalent: the text filter `/\bgit\s*[=:(<]/` loosened to `/git/` (M13, exit=0): the filter only skips files that cannot hold a declaration named `git`, so a looser filter parses more files and reports the same helpers.
