---
id: T0-CHILDENV-BENCHENV
title: "bench.test.ts and hook-lazy.test.ts build the child environment through benchEnv; a scan lists the copies of its loop that stay"
status: merged
branch: T0-CHILDENV-BENCHENV
worktree: D:\wt\AIDLC\T0-CHILDENV-BENCHENV
allow_paths:
  - tests/surface/bench.test.ts
  - tests/surface/hook-lazy.test.ts
  - specs/tasks/T0-CHILDENV-BENCHENV.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/bench.test.ts tests/surface/hook-lazy.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The body of `childEnv` in `tests/surface/bench.test.ts:19-27` and `tests/surface/hook-lazy.test.ts:24-32` shall be `return benchEnv(process.env, extra);`, `benchEnv` being the export of `bench/journeys.ts:55-63` (bench.test.ts imports it at `:10`; hook-lazy.test.ts gains the import). Each signature (bench's default `= {}` included), doc comment and call stays as on main.
  - R2. Each call shall get the environment main gives it: the same keys, values and key order (bench.test.ts `:41`, `:161`, `:173`, `:181`, `:187`, `:195`; hook-lazy.test.ts `:57`, `:173`).
  - R3. `bench.test.ts` shall gain one test that reads every `.ts` file under `bench/` and `tests/`, parses with the `typescript` compiler each file whose text holds the four names `CLAUDE_CODE_SESSION_ID`, `RELEASE_APPROVAL`, `NODE_OPTIONS` and `NODE_COMPILE_CACHE`, and reports each array literal whose string elements include all four as `<file>#<top-level function>` (else `<file>#line <n>`). The sorted reports shall equal a list in the file, as `tests/surface/test-temp.test.ts:14` lists its allowed helpers: `bench/journeys.ts#benchEnv` and the seven `childEnv` copies of non_goals. The test file holds no such array itself.
  - R4. No other line of the two files shall change: no test removed or renamed, and no line that holds `assert` added or removed outside the R3 test.
acceptance:
  - 1. The R3 test, added first, fails on main with exactly `tests/surface/bench.test.ts#childEnv` and `tests/surface/hook-lazy.test.ts#childEnv` as the reports not in the list; it passes after R1. RED on main. [R3] [dod arm 3]
  - 2. Equivalence, in the attempt evidence: a script outside the worktree sets on `process.env` mixed-case names that both bodies drop (`aidlc_fix_task`, `Aidlc_Session`, `Claude_Code_Session_Id`, `release_approval`, `node_options`, `NODE_COMPILE_CACHE`) and one they keep, then compares main's body, copied verbatim, with `benchEnv(process.env, extra)` by `Object.entries` (order included) for `{}`, `{ AIDLC_BENCH_OUT }`, the two hook-lazy extras and one that overrides `PATH`: identical for each, output pasted. [R2]
  - 3. bench.test.ts passes with main's 7 tests plus the R3 test, hook-lazy.test.ts with main's 6, the names unchanged; TAP summaries pasted. [R1] [R4] [dod arm 3]
  - 4. Reviewer-verified against `git diff origin/main...HEAD`: it lists only the two test files and this card; each `childEnv` body is exactly `return benchEnv(process.env, extra);` with `benchEnv` imported from `bench/journeys.ts`, its signature and doc comment unchanged, and every call unchanged; the only other changes are hook-lazy's import line and the R3 test with its `typescript` import and list; no line that holds `assert` is removed, and such lines are added only in the R3 test. [R1] [R4]
  - 5. Guard sweep in the attempt evidence, each alone, then restored: a copy of main's body in a new file under `tests/` fails the R3 test naming `<file>#childEnv`; the same copy with its names reordered and in double quotes fails it too; one list entry dropped fails it; in a new file that holds the fourth name in a separate string, so the file is parsed, an array of the other three (as `lease-heartbeat.test.ts:124`) is not reported. [R3] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 110
tdd: true
sweep: "Main 83bdc9e6. `git grep -n NODE_COMPILE_CACHE -- tests bench src scripts bin`: `bench/journeys.ts:52` (comment) and `:59`, and nine test copies of the loop, not the four issue 578 counted at fc3b8684: bench `:23`, hook-lazy `:28`, hook-git-prefetch `:21`, hook-load-fail-closed `:18`, hook-cwd-fail-closed `:25`, hook-entry-fail-closed `:40`, hook-exit-after-lookup `:29`, hook-name-fail-closed `:43`, hook-stdin-eof `:22`. `lease-heartbeat.test.ts:124` and `:245` list three of the names. At c462850b these files are unchanged and the merged T0-EVALS-EXIT added no copy. The live T0-HOOK-GIT-ONCE branch (4a9700ae) keeps its hook-git-prefetch copy unchanged."
forbid: [network, a change under src/ or bench/, a change of another test file, removing or weakening an assertion]
non_goals:
  - "the `childEnv` copies of `hook-git-prefetch.test.ts:17` (changed on the T0-HOOK-GIT-ONCE branch) and `hook-load-fail-closed.test.ts:14`, named by issue 578"
  - "the five copies added after the issue: `hook-cwd-fail-closed.test.ts:21`, `hook-entry-fail-closed.test.ts:36`, `hook-exit-after-lookup.test.ts:25`, `hook-name-fail-closed.test.ts:39`, `hook-stdin-eof.test.ts:18`; each stays in the R3 list"
  - "the shared `git(cwd, args)` helper of issue 578 (one of its files is on another held card)"
  - "environment loops that differ from benchEnv's (`lease-heartbeat.test.ts:124`, `:245`, the `GIT_` and `NODE_OPTIONS` filters)"
hygiene: "Issue 578, a bounded part (audit index 532). tdd is true: the R3 test is RED on main for the two copies this card removes. Equivalence read on main: both bodies and `benchEnv` are the same statements with renamed identifiers: `Object.entries` of `process.env` read at each call, the key upper-cased, a key starting `AIDLC_` or equal to one of the four names skipped, the rest copied, then `{ ...env, ...extra }`, so `extra` overrides. No key differs, so no test changes behaviour. Importing `bench/journeys.ts` into hook-lazy loads only modules the file already imports (`deadlines`, `goal-machine`, `types`, `goal-store`, `paths`; `ratchet.ts` is a type import); its counts are taken in child processes under `--import bench/counter.ts`, so no count changes. No changelog fragment: `changelog.d/README.md` records a behaviour change and this card has none (precedent T0-LOCK-REFUSAL-FAST). Budget, added plus deleted, the card registered on main before the branch: the prototype in the drafter's scratch folder is bench.test.ts +38 -7 and hook-lazy.test.ts +2 -7 (54), with about 45 lines of attempt evidence. Prototype (main exported, Windows, Node 22.23.1): the R3 test RED as item 1 says before R1; then DoD exit 0, check:tree 102 pass, the two files 14 pass, the R3 test 0.7 s (11 s without the text check before parsing); the four item 5 cases behave as stated. DoD on main 83bdc9e6: exit 0 in 107 s, check:tree 102 pass, the two files 13 pass."
doc_sync: none
---

# T0-CHILDENV-BENCHENV

## Deliverable
Issue 578, part of its first point: two of the nine copies of `benchEnv`'s loop become adapters around `benchEnv`, and a scan keeps the copy count from growing.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
The `childEnv` helpers in `bench.test.ts` and `hook-lazy.test.ts` now return `benchEnv(process.env, extra)`. A new scan test lists the copies of the loop that stay.

### Why / Intent
Issue 578 asks for one source of the child environment. This card converts two of the nine copies and stops new copies.

### How / Behaviour
Each body is one call to the `benchEnv` export of `bench/journeys.ts`. The scan parses each `.ts` file under `bench/` and `tests/` that holds the four names, and compares the reports with a fixed list.

### System impact
Only two test files change. No source, bench or configuration file changes.

### Security
No change. The child processes get the same environment as before.

### Tests and review
The scan test failed on main and named the two copies. A script showed the same keys, values and order for five cases. R3 reviews the candidate.

### Risk
Low. A new copy of the loop under `bench/` or `tests/` now fails the scan until the list names it.

### Ownership
The loop maintainers own the bench and hook tests.

### Docs
No doc change. The change has no behaviour change, so it has no changelog fragment.

## Attempt evidence

Attempt 1. RED commit bf49506f (scan test only), GREEN commit 133cec17.

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test --test-name-pattern T0-CHILDENV-BENCHENV tests/surface/bench.test.ts` at bf49506f | exit 1; `actual` has the 8 listed entries plus `tests/surface/bench.test.ts#childEnv` and `tests/surface/hook-lazy.test.ts#childEnv`, nothing else; passes at 133cec17 |
| 2 | equivalence script (output below), run against the worktree's `bench/journeys.ts` | 5 of 5 `same` |
| 3 | each file run alone at 133cec17 (TAP below) | bench.test.ts 8 pass (main's 7 plus the R3 test), hook-lazy.test.ts 6 pass; names unchanged |
| 4 | `git diff origin/main...HEAD --stat`: bench.test.ts +38 -7, hook-lazy.test.ts +2 -7, this card | for the reviewer |
| 5 | guard sweep (below) | 4 of 4 as the card states |
| 6 | DoD arms 1 and 2 | typecheck clean; check:tree 102 pass, 0 fail |

Equivalence output (`node equiv.mjs D:/wt/AIDLC/T0-CHILDENV-BENCHENV`, exit 0):
```
same keys=83 extra={}
same keys=84 extra={"AIDLC_BENCH_OUT":"out.json"}
same keys=86 extra={"AIDLC_STATE_DIR":"state","AIDLC_SESSION":"hook-lazy","AIDLC_BENCH_OUT":"out.json"}
same keys=86 extra={"AIDLC_STATE_DIR":"state","AIDLC_SESSION":"hook-lazy","AIDLC_HOOK_EXTRA":"1"}
same keys=83 extra={"PATH":"override","KEEP_ME":"changed"}
dropped-variables-present=0 KEEP_ME=k
```

Guard sweep, each case alone in `tests/surface/zz-sweep.ts` or the list, then restored (`git status` clean after):
- a. main's body copied in a new file: fails, `actual` adds `tests/surface/zz-sweep.ts#childEnv`.
- b. the same copy, names reordered and in double quotes: fails, same extra report.
- c. list entry `hook-stdin-eof.test.ts#childEnv` dropped: fails, `actual` has it and `expected` does not.
- d. new file with `'NODE_COMPILE_CACHE'` in a separate string and an array of the other three: parsed, not reported, passes.
- equivalent: the text check before parsing; the array check is stricter, so removing it changes only the time (0.7 s against 11 s in the prototype).

RED at bf49506f (item 1), raw `actual` and summary, exit 1:
```
  actual:
    0: 'bench/journeys.ts#benchEnv'
    1: 'tests/surface/bench.test.ts#childEnv'
    2: 'tests/surface/hook-cwd-fail-closed.test.ts#childEnv'
    3: 'tests/surface/hook-entry-fail-closed.test.ts#childEnv'
    4: 'tests/surface/hook-exit-after-lookup.test.ts#childEnv'
    5: 'tests/surface/hook-git-prefetch.test.ts#childEnv'
    6: 'tests/surface/hook-lazy.test.ts#childEnv'
    7: 'tests/surface/hook-load-fail-closed.test.ts#childEnv'
    8: 'tests/surface/hook-name-fail-closed.test.ts#childEnv'
    9: 'tests/surface/hook-stdin-eof.test.ts#childEnv'
# tests 1
# pass 0
# fail 1
```

TAP summaries at 133cec17 (item 3), each file run alone, exit 0 each:
```
node --test tests/surface/bench.test.ts
ok 1 - T0-LOOP-BENCH acceptance 1: the counter counts modules, dependency bytes, fs calls, bytes read and spawns, the same on every run [R1]
ok 2 - T0-LOOP-BENCH acceptance 2: compare fails above ceiling plus slack and skips startFsCalls across entries; ratchet only lowers [R3]
ok 3 - T0-LOOP-BENCH acceptance 3: a journey gives the same counts on every run, in its own state directory, removed after it [R2]
ok 4 - T0-LOOP-BENCH acceptance 3: the child environment drops the loop, session and loader variables in any letter case [R2]
ok 5 - T0-CHILDENV-BENCHENV: under bench/ and tests/ only benchEnv and the listed copies hold an array of its four excluded names [R3]
ok 6 - T0-LOOP-BENCH acceptance 4: bench/run.ts reports every journey against bench/baseline.json, and --check fails over a zero baseline [R4] [R5]
ok 7 - T0-LOOP-BENCH acceptance 5: a bench CI job builds then checks; nothing under src/ imports bench/; npm run check runs no bench [R6]
ok 8 - T0-LOOP-BENCH acceptance 6: the docs carry every loop benchmark sentence, and removing any one of them fails [R7]
1..8
# tests 8
# suites 0
# pass 8
# fail 0
# cancelled 0
# skipped 0
# todo 0

node --test tests/surface/hook-lazy.test.ts
ok 1 - T0-HOOK-LAZY-2 acceptance 1: a PreToolUse Bash, a PreToolUse Edit and a Stop event each load exactly zod, with no output [R1] [R2]
ok 2 - T0-HOOK-LAZY-2 acceptance 2: each lazy module is a source file loaded as the one instance import() gives, and the hook modules reach no package but zod statically [R1]
ok 3 - T0-HOOK-LAZY-2 acceptance 4: bench/baseline.json holds the hook journeys at zod's 853346 dependency bytes at most [R3]
ok 4 - T0-HOOK-FAIL-CLOSED acceptance 1 (was T0-HOOK-LAZY-2 acceptance 7): a module that fails to load reaches the hook entry through every guard catch; a PreToolUse guard then blocks (exit 2) and a Stop exits 0, each naming it on stderr [R1] [R2]
ok 5 - T0-HOOK-FAIL-CLOSED acceptance 2: with the goal store broken, a PreToolUse Bash `git status` loads no goal store and is not blocked [R3]
ok 6 - T0-HOOK-LAZY-2 acceptance 5: the docs carry every sentence this card adds, and removing any one of them fails [R4]
1..6
# tests 6
# suites 0
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

DoD at 133cec17 (`npm run typecheck && npm run check:tree && node --test tests/surface/bench.test.ts tests/surface/hook-lazy.test.ts`), exit 0 in 190 s; typecheck printed no error; raw summaries (items 3 and 6):
```
check:tree
1..30
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0

the two files
1..14
# tests 14
# suites 0
# pass 14
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

Attempt 2 (R3 F1, missing-raw-tap-evidence): the raw RED output, per-file TAP summaries and check:tree summary above replace condensed counts at every site in this section. The repair changes only this card; no input form or failure path is added.
