---
id: T0-SEAL-BINDING-INPROC
title: "seal-binding.test.ts runs 31 of its 35 CLI calls in-process; one bin/aidlc.js child per command and the preload child stay"
status: merged
branch: T0-SEAL-BINDING-INPROC
worktree: D:\wt\AIDLC\T0-SEAL-BINDING-INPROC
allow_paths:
  - tests/scenarios/seal-binding.test.ts
  - specs/tasks/T0-SEAL-BINDING-INPROC.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/seal-binding.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each CLI call of `tests/scenarios/seal-binding.test.ts` (on main 87f67cd4 all through `run`, `:51-52`, a `spawnSync` of `src/cli/main.ts`, 35 calls) shall run through `runCliInProcess` (`tests/infra/cli-inprocess.ts:123`) with `cwd: fx.tmp` and the `env` that `childEnv` (`:23-33`) builds, except the four calls of R2 and R3: 31 in-process calls (audit seal 22, audit verify 2, evidence retain 7).
  - R2. Each command shall keep one call as a child process of `bin/aidlc.js`, with main's spawn options (`cwd`, the `childEnv` env, `encoding`, the 60 s `timeout`, `windowsHide`) and a comment naming R2 of this card: audit verify `warned` (`:77`), evidence retain the first call, `retain('a', ...)` (`:137`), and audit seal `spaced` (`:125`, the digest ` cand-1 ` through a real command line).
  - R3. The preload call (`:201`) shall stay a child process of `process.execPath --import <PRELOAD> src/cli/main.ts` as on main, with a comment naming R3: the preload wraps the `EvidenceStore` of `src/`.
  - R4. A line holding `assert`, `it(`, `test(` or `describe(` shall change only by adding `async ` or `await ` or by wrapping one awaited call as `(await x)`. The four test names and their order stay. Calls are awaited one at a time, never concurrently, and no case body moves into an inner async function.
  - R5. The held-lock case (`:209-222`) shall run in-process and keep its meaning: its lock names `process.pid` (`:213`), the running test process, so the refusal is the running-holder text of `locked` (`src/state/store.ts:272-273`), not the dead-pid text (`:270`), as on main, where that pid was the child's parent.
acceptance:
  - 1. The file passes alone with main's four test names in order. The attempt evidence pastes the raw TAP summary lines (`# tests` to `# duration_ms`) and each test's `duration_ms` line of a main run and a candidate run, not a table restating them, and an empty diff of the two name lists. [R4] [dod arm 3]
  - 2. A script outside the worktree pairs in order the removed and added lines of `git diff -U0 origin/main -- tests/scenarios/seal-binding.test.ts` that hold `assert`, `it(`, `test(` or `describe(`, removes `async `, `await ` and the parentheses of `(await x)`, and compares: every pair equal, none unpaired (drafting prototype: 4 pairs, the `test(` lines). `git diff origin/main --stat` lists only the test file and this card. The evidence pastes both outputs. [R4]
  - 3. Call tally: a copy of the candidate file outside the worktree, never committed, logs for each `run` call its path (in-process, bin child, preload child), its command and the stack lines of its call site in the file; the evidence pastes the log's `sort | uniq -c` and maps its lines to the candidate's. Totals: bin child 1 each for audit seal, audit verify and evidence retain; preload child 1 audit seal; in-process audit seal 22, audit verify 2, evidence retain 7. Sites: the bin children are `warned`, `retain('a', ...)` and `spaced`, the preload child is main's `:201` call, and the held-lock seal (main `:217`) runs in-process. Reviewer-verified against the diff: those five sites and their paths; the preload argv stays `--import`, `PRELOAD`, `MAIN`, then the command; each in-process call passes the `childEnv` env and `cwd: fx.tmp`; each child keeps main's options and its comment. [R1] [R2] [R3] [R5]
  - 4. Reviewer-verified against the diff: every `run`, `seal` and CLI `retain` call is awaited at its site, the five `retain` calls (`:137-141`) and the loops (`:100-105`, `:114-121`, `:149-157`, `:159`, `:189-194`) included; no `Promise.all`, no promise of a call kept unawaited; each test body stays directly in its `test(` callback, with no inner async function. [R4]
  - 5. A copy of main's file and one of the candidate, outside the worktree, print the held-lock `refused.stderr`; the evidence pastes both: each holds `locked by another writer (pid=<pid of the test process>` and neither holds `no longer running`. [R5]
  - 6. Durations: the file alone on main and on the candidate, one Windows machine, one session, two pairs run alternating (main, candidate, main, candidate); when the main and candidate ranges overlap, exactly one more pair. The evidence pastes every run's wall time and its raw TAP summary and per-test `duration_ms` lines, slow runs included. The candidate's median wall time over all its runs is lower than main's over all of main's runs. [R1]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 110
tdd: false
sweep: "Main 87f67cd4: 35 `spawnSync` children through `run` (`:51-52`). audit seal 24: test `:92` 11 (`:96`, `:101` x6, `:116` x3, `:125`), test `:131` 11 (`:143`, `:153` x3, `:160`, `:171`, `:179`, `:192` x4), test `:197` 2 (`:201`, `:217`). audit verify 3 (`:77`, `:87`, `:163`). evidence retain 8 (helper `:133-136`, called at `:137-141` and `:159` x3). No line of the file holds `it(` or `describe(`; 47 hold `assert`."
forbid: [network, a change under src/ or bin/ or tests/infra/, a change of tests/scenarios/_harness.ts or tests/scenarios/seal-binding.preload.ts, removing or weakening an assertion, concurrent CLI calls]
non_goals:
  - "the CLI children of tests/surface/lessons.test.ts, tests/scenarios/card-terminal-goal.test.ts and tests/scenarios/finding-repro.test.ts (issue 608, Alternative A, later cards)"
  - "the 2 s lock wait of the held-lock case (`updateJson` default, `src/state/store.ts:222`; the CLI takes no wait option)"
hygiene: "Issue 608, Alternative A, first file; Alternative B merged as T0-BENCH-EXPORT-REPO-COPY (PR 709). The rules of T1-TEST-INPROC-REST (its R2 to R4) applied to this file. Main's children run `src/cli/main.ts`, so the three R2 children move to `bin/aidlc.js`, which loads `dist/` only when it is at least as new as every source file (`bin/aidlc.js:2-4`). tdd is false: no behaviour changes; the proof is the same names, unchanged asserts, the tally and a shorter run. No changelog fragment: `changelog.d/README.md` records a behaviour change and this card has none (precedents T0-LOCK-REFUSAL-FAST, T0-BENCH-EXPORT-REPO-COPY). The tests do not detect a dropped `env`: a drafting mutant calling `runCliInProcess` without it passed 4 of 4, so item 3 checks the env in the diff. Budget: added plus deleted lines of the test file, the card not counted; a drafting prototype outside the repository changed 74 (43 added, 31 deleted; 4 protected lines, `async ` only), passed 4 of 4, and gave the tally of item 3 (call sites included) and the item 5 text on both sides. Drafting runs, Windows 11, Node 22.23.1, the file alone, alternating, other lanes loading the machine: main wall 56.2, 126.9 and 27.8 s (TAP 55.9, 126.6, 27.7 s); prototype 32.3, 13.6 and 8.0 s (TAP 31.4, 13.4, 7.9 s). DoD on main: exit 0 in 43.4 s (check:tree 102 tests, the file 4 in 28.9 s)."
doc_sync: none
---

# T0-SEAL-BINDING-INPROC

## Deliverable
Issue 608, Alternative A, its first file. `tests/scenarios/seal-binding.test.ts` starts 35 CLI child processes for cases that assert only exit status, output and stored state. Run 31 of them in-process through `runCliInProcess`, keep one `bin/aidlc.js` child per command and the preload child, and leave every assertion as it is.

## Acceptance
The `dod_command` above; expected exit code 0.

## Attempt evidence form
Paste raw output as the tools print it: the TAP summary lines and per-test `duration_ms` lines of each run, each wall time as measured, and each script's output. A table may index the items, but every number it gives has its raw lines pasted beside it (`docs/LESSONS.md:313`: R3 of T0-LOCK-REFUSAL-FAST blocked twice on a table that restated runner output).

## PR summary

### What
The test file `tests/scenarios/seal-binding.test.ts` runs 31 of its 35 CLI calls in the test process. Four calls stay child processes.

### Why / Intent
This is issue 608, Alternative A, first file. Before this change, each of the 35 calls started a Node child process.

### How / Behaviour
`run` calls `runCliInProcess` with `cwd: fx.tmp` and the `childEnv` environment. One call for each command runs `bin/aidlc.js` as a child (R2). The preload call stays a child of `src/cli/main.ts` with `--import` (R3).

### System impact
Only one test file changes. No source, helper or other test file changes. The test names, order and assertions stay the same.

### Security
No change. The tests use only temporary directories and local git.

### Tests and review
All 4 tests pass, with the same names in the same order as main. On one Windows machine, the file took 7.5 s and 7.0 s, against 20.3 s and 21.1 s on main.

### Risk
The risk is low. The tests do not detect a dropped `env` or a wrong child route. A call tally script outside the repository detects both.

### Ownership
The loop owns this card. No other open card changes the test file.

### Docs
No change. The card has no behaviour change, so it has no changelog fragment.

## Attempt evidence

Environment: Windows 11, Node v22.23.1, git version 2.56.1.windows.1, branch from f90a2705, test-file commit 0c9e33cd; the evidence ran on 0c9e33cd. origin/main then moved to ce75dcb4 (one other card file) and was merged in (9cccd4e7); `git diff origin/main` below is against ce75dcb4. Scripts and copies are in the session scratch folder `T0-SEAL-BINDING-INPROC/ev/`, outside the worktree. `mkcopy.mjs` writes a copy of a test file there with its relative imports and URLs pointed at the worktree, so the main copy (`git show origin/main:tests/scenarios/seal-binding.test.ts`) and the candidate copy run the same `src/`. Each run is `node --test --test-reporter=tap <copy>`, the file alone, from the worktree.

| Item | Proof | Result |
| --- | --- | --- |
| 1 | TAP summaries and per-test `duration_ms` of main and candidate runs (section 6); `diff` of the run-order name lists | 4 tests, 4 pass on each run; name diff empty |
| 2 | `pairs.mjs` over `git diff -U0 origin/main -- tests/scenarios/seal-binding.test.ts`; `git diff origin/main --stat` | 4 pairs equal, 0 unpaired; the test file and this card |
| 3 | Tally copy (`mkcopy.mjs ... tally`), log `sort \| uniq -c`, line map; diff review notes | bin child 1 each, preload 1, in-process 22/2/7, sites below |
| 4 | Diff review notes (section 4) | every call awaited, no `Promise.all`, no inner async function |
| 5 | Lock copies of main and candidate (`mkcopy.mjs ... lock`) | both `locked by another writer (pid=<test pid>`; `no longer running` count 0 on both |
| 6 | Two alternating pairs, wall time and TAP lines (section 6) | candidate median 7.25 s against main 20.7 s; ranges do not overlap |
| 7 | `dod_command` | exit 0: typecheck clean, check:tree 102/102, the file 4/4 |

### 1. Names

```
$ for m in main1 cand1 main2 cand2; do grep -E '^(not )?ok ' $m.tap | sed 's/^ok [0-9]* - //' > $m.names; done
$ diff main1.names cand1.names && diff main2.names cand2.names && echo "name lists: diff empty (main1 vs cand1, main2 vs cand2)"
name lists: diff empty (main1 vs cand1, main2 vs cand2)
$ cat main1.names
T0-AUDIT-BINDING: aidlc audit verify exits 0 with the two warnings and 1 with a stale entry of an unsealed manifest
T0-AUDIT-BINDING: aidlc audit seal requires a final digest that is not blank, refused before anything else is read
T0-AUDIT-BINDING: aidlc audit seal refuses unbound evidence, naming the ids, before anything is written or journaled
T0-AUDIT-BINDING: the seal checks the manifest of its lock section
```

### 2. Protected lines and changed files

```
$ git diff -U0 origin/main -- tests/scenarios/seal-binding.test.ts > u0.diff; node pairs.mjs u0.diff
pair 1: equal: test('T0-AUDIT-BINDING: aidlc audit verify exits 0 with the two warnings and 1 with a stal
pair 2: equal: test('T0-AUDIT-BINDING: aidlc audit seal requires a final digest that is not blank, refuse
pair 3: equal: test('T0-AUDIT-BINDING: aidlc audit seal refuses unbound evidence, naming the ids, before 
pair 4: equal: test('T0-AUDIT-BINDING: the seal checks the manifest of its lock section', (t) => {
removed 4, added 4, equal pairs 4, unpaired 0
$ git diff origin/main --stat
 specs/tasks/T0-SEAL-BINDING-INPROC.md | 262 ++++++++++++++++++++++++++++++++++
 tests/scenarios/seal-binding.test.ts  |  75 ++++++----
 2 files changed, 306 insertions(+), 31 deletions(-)
```

### 3. Call tally

The tally copy logs each call where it is made: `__spawn` names the path from the spawn argv (`child-preload` only for `--import`, `PRELOAD`, `MAIN`; `child-bin` only for `BIN` first), and `__inproc` writes `in-process` only when the options are the `env` object `run` built from `childEnv` and `cwd` is `fx.tmp`. The log is added on the line of `const env = ...` and the two `return` lines, so the copy's line numbers equal the candidate's. Call sites are the stack lines of the file outside `run` (`:55-60`).

```
$ node --test --test-reporter=tap tally/seal-binding.test.ts > tally.out 2>&1; grep -o 'CLIRUN.*' tally.out | sort | uniq -c
      1 CLIRUN child-bin audit seal at 135
      1 CLIRUN child-bin audit verify at 86
      1 CLIRUN child-bin evidence retain at 145,148
      1 CLIRUN child-preload audit seal at 213
      3 CLIRUN in-process audit seal at 125
      1 CLIRUN in-process audit seal at 66,105
      6 CLIRUN in-process audit seal at 66,110
      1 CLIRUN in-process audit seal at 66,154
      3 CLIRUN in-process audit seal at 66,164
      1 CLIRUN in-process audit seal at 66,171
      1 CLIRUN in-process audit seal at 66,182
      1 CLIRUN in-process audit seal at 66,190
      4 CLIRUN in-process audit seal at 66,203
      1 CLIRUN in-process audit seal at 66,230
      1 CLIRUN in-process audit verify at 174
      1 CLIRUN in-process audit verify at 96
      1 CLIRUN in-process evidence retain at 145,149
      1 CLIRUN in-process evidence retain at 145,150
      1 CLIRUN in-process evidence retain at 145,151
      1 CLIRUN in-process evidence retain at 145,152
      3 CLIRUN in-process evidence retain at 145,170
```

Line map (candidate line: main line, call): `:86`: `:77` `warned` (bin child, R2); `:135`: `:125` `spaced` (bin child, R2); `:145,148`: `:134,137` `retain('a', ...)` (bin child, R2); `:213`: `:201` preload (preload child, R3); `:66,230`: `:58,217` held-lock seal (in-process, R5). In-process: `:96`: `:87`; `:66,105`: `:96`; `:66,110` x6: `:101`; `:125` x3: `:116`; `:145,149-152`: `:138-141`; `:66,154`: `:143`; `:66,164` x3: `:153`; `:145,170` x3: `:159`; `:66,171`: `:160`; `:174`: `:163`; `:66,182`: `:171`; `:66,190`: `:179`; `:66,203` x4: `:192`. `:66` is the `seal` helper (main `:58`), `:145` the CLI `retain` helper (main `:134`). Totals: in-process audit seal 3+1+6+1+3+1+1+1+4+1 = 22, audit verify 2, evidence retain 4+3 = 7; bin child 1 each; preload child 1.

Diff review notes for item 3: `run` (`:54-60`) builds `env` once from `childEnv(fx, options.extra ?? {})` and passes that object to both branches. The child branch (`:58`) keeps main's options `{ cwd: fx.tmp, env, encoding: 'utf8', timeout: 60_000, windowsHide: true }`; the preload argv is `'--import', PRELOAD, MAIN`, then the command. The in-process branch (`:59`) is `runCliInProcess(argv, { cwd: fx.tmp, env })`. Comments: `:16` and `:57` name R2 and R3; `:85`, `:134`, `:144` name R2 at each bin child; `:212` names R3 at the preload call; `:229` names R5 at the held-lock call. The tests pass 4 of 4 without `env` (guard sweep, ENV), so this review and the tally are the check of R1's env.

### 4. Awaits and structure (diff review)

Every `run`, `seal` and CLI `retain` call is awaited at its site: `:86`, `:96`, `:105`, `:110` (loop `:109-114`), `:125` (loop `:123-130`), `:135`, `:145` (inside the `retain` helper, itself `async`), `:148-152`, `:154`, `:164` (loop `:160-168`), `:170` (`await retain(...)` in the `for` body), `:171`, `:174`, `:182`, `:190`, `:203` (loop `:200-205`), `:213`, `:230`. `grep -n "Promise.all" tests/scenarios/seal-binding.test.ts` prints nothing. The four test callbacks became `async (t) =>`; their bodies stay directly in them. The only function made async besides `run` is the `retain` helper of test 3, a helper on main too, awaited at each call; no case body moved into it.

### 5. Held-lock refusal

```
$ node --test --test-reporter=tap lockmain/seal-binding.test.ts > lockmain.out 2>&1; echo "main exit=$?"; grep -o 'HELDLOCK.*' lockmain.out; grep -c 'no longer running' lockmain.out
main exit=0
HELDLOCK pid=26980 stderr=aidlc: LOCKED: locked by another writer (pid=26980 at=2026-09-11T00:00:00.000Z nonce=0badc0de); the lock is 7021465 s old and pid 26980 may be a reused one; delete C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-9or6WV\\.aidlc\\evidence\\g-20260911000000-724685\\manifest.json.lock only once no aidlc command is running on this state directory, then run the command again (C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-9or6WV\\.aidlc\\evidence\\g-20260911000000-724685\\manifest.json)
0
$ node --test --test-reporter=tap lockcand/seal-binding.test.ts > lockcand.out 2>&1; echo "cand exit=$?"; grep -o 'HELDLOCK.*' lockcand.out; grep -c 'no longer running' lockcand.out
cand exit=0
HELDLOCK pid=6804 stderr=aidlc: LOCKED: locked by another writer (pid=6804 at=2026-09-11T00:00:00.000Z nonce=0badc0de); the lock is 7021472 s old and pid 6804 may be a reused one; delete C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-0rFwMG\\.aidlc\\evidence\\g-20260911000000-618348\\manifest.json.lock only once no aidlc command is running on this state directory, then run the command again (C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-0rFwMG\\.aidlc\\evidence\\g-20260911000000-618348\\manifest.json)
0
```

`HELDLOCK pid=` is `process.pid` of the test process, printed by the copy after the call; the refusal names the same pid on each side.

### 6. Durations (alternating, `time.sh`: main1, cand1, main2, cand2)

```
main1 exit=0 wall=20.3s
  duration_ms: 1220.2203
  duration_ms: 4758.43
  duration_ms: 10818.6051
  duration_ms: 3084.5038
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 20249.6769
cand1 exit=0 wall=7.5s
  duration_ms: 1116.6616
  duration_ms: 876.4457
  duration_ms: 2226.8218
  duration_ms: 2706.4814
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 7419.8784
main2 exit=0 wall=21.1s
  duration_ms: 1325.1708
  duration_ms: 5158.5357
  duration_ms: 10934.2895
  duration_ms: 3186.2627
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 20968.9372
cand2 exit=0 wall=7.0s
  duration_ms: 863.3537
  duration_ms: 815.6505
  duration_ms: 2096.651
  duration_ms: 2700.5523
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 6928.0411
```

Medians: main (20.3, 21.1) 20.7 s; candidate (7.5, 7.0) 7.25 s. Ranges 20.3-21.1 and 7.0-7.5 do not overlap, so no third pair.

### 7. DoD

```
$ (npm run typecheck && npm run check:tree && node --test tests/scenarios/seal-binding.test.ts) > dod.log 2>&1; echo "dod exit=$?"; grep -E '^(ℹ|#) (tests|pass|fail|duration_ms)' dod.log
dod exit=0
# tests 102
# pass 102
# fail 0
# duration_ms 3139.0082
# tests 4
# pass 4
# fail 0
# duration_ms 7273.342
```

### Guard sweep

Guards the change adds, each loosened in a copy of the candidate (`mutants.sh`) and run alone; then the tally copy with the same change (`tally-all.txt`).

- G1 `options.preload || options.child` loosened to `options.preload`: the file passes 4/4. The tally fails it: 0 bin children, in-process 23/3/8. equivalent: at the test seam a bin child and an in-process call give the same status, output and state; acceptance 3 catches it.
- G2 `{ child: id === 'a' }` loosened to `{ child: true }` and to `{ child: false }`: 4/4 each. The tally fails both: `true` gives 8 bin retain children, `false` gives 0. equivalent at the test seam, for the same reason; acceptance 3 catches it.
- G3 the preload argv `options.preload ? ['--import', PRELOAD, MAIN] : [BIN]` loosened to `[BIN]`: test 4 fails.
- ENV `runCliInProcess(argv, { cwd: fx.tmp, env })` loosened to drop `env`: 4/4. The tally fails it: every in-process line reads `in-process-OTHER-ENV-OR-CWD`. No test catches it; acceptance 3 and the diff review do.

```
$ bash mutants.sh
mut-G1-no-child exit=0 (child flag ignored: R2 calls run in-process)
# pass 4
# fail 0
mut-G2-retain-all-child exit=0 (every CLI retain a bin child)
# pass 4
# fail 0
mut-G2b-retain-none-child exit=0 (no CLI retain child)
# pass 4
# fail 0
mut-G3-preload-on-bin exit=1 (preload call runs bin/aidlc.js without --import)
not ok 4 - T0-AUDIT-BINDING: the seal checks the manifest of its lock section
# pass 3
# fail 1
mut-ENV-dropped exit=0 (in-process calls without the childEnv env)
# pass 4
# fail 0
$ sed -n '/^tG1/,$p' tally-all.txt; cat tG2b.txt   # tally copies of G1, G2 true, ENV; then G2 false
tG1 exit=0
      1 child-preload audit seal
     23 in-process audit seal
      3 in-process audit verify
      8 in-process evidence retain
# pass 4
# fail 0
tG2 exit=0
      1 child-bin audit seal
      1 child-bin audit verify
      8 child-bin evidence retain
      1 child-preload audit seal
     22 in-process audit seal
      2 in-process audit verify
# pass 4
# fail 0
tENV exit=0
      1 child-bin audit seal
      1 child-bin audit verify
      1 child-bin evidence retain
      1 child-preload audit seal
     22 in-process-OTHER-ENV-OR-CWD audit seal
      2 in-process-OTHER-ENV-OR-CWD audit verify
      7 in-process-OTHER-ENV-OR-CWD evidence retain
# pass 4
# fail 0
tG2b exit=0
      1 child-bin audit seal
      1 child-bin audit verify
      1 child-preload audit seal
     22 in-process audit seal
      2 in-process audit verify
      8 in-process evidence retain
# pass 4
# fail 0
```
