---
id: T0-TEST-INPROC-608-REST
title: "lessons, card-terminal-goal and finding-repro tests run 60 of 88 CLI calls in-process; one bin/aidlc.js child per command and the 9 preload children stay"
status: merged
branch: T0-TEST-INPROC-608-REST
worktree: D:\wt\AIDLC\T0-TEST-INPROC-608-REST
allow_paths:
  - tests/surface/lessons.test.ts
  - tests/scenarios/card-terminal-goal.test.ts
  - tests/scenarios/finding-repro.test.ts
  - specs/tasks/T0-TEST-INPROC-608-REST.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/lessons.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/finding-repro.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each CLI call of the three files shall run through `runCliInProcess` (`tests/infra/cli-inprocess.ts:123`) with the `cwd` and `env` it has on main dd76deaa, except the calls of R2 and R3: 60 in-process calls. (a) `tests/surface/lessons.test.ts`, `cli` (`:167-171`, `bin/aidlc.js` at `:168`) and the refused close (`:213`), 28 calls: in-process 22, `cwd: tmp`, the `env` of `:165-166`. (b) `tests/scenarios/card-terminal-goal.test.ts`, `cli` (`:19`, `src/cli/main.ts`), 27 calls: in-process 15, `cwd: fx.tmp`, the env of `:19`. (c) `tests/scenarios/finding-repro.test.ts`, `cli` (`:100`) and the same-SHA call (`:211`), both `src/cli/main.ts`, 24 `review repro` calls: in-process 23, `cwd: repo.dir`, the `env` of `:95-99` or `:199-202`.
  - R2. Each command a file runs shall keep exactly one call as a child process of `bin/aidlc.js`: its first call in the file's test order, chosen by one record per file kept across fixtures, with main's spawn options (`cwd`, the env, `encoding`, `timeout`, `windowsHide` where main sets it) and a comment naming R2 of this card at the routing. Sites on main: lessons `:172`, `:175`, `:179`, `:182`, `:184` (in test `:191`) and `:193`; card-terminal-goal `:43` (each of the eight commands without `--goal`), `:149`, `:153` (takeover, ci-reconcile) and `:168`; finding-repro `:109`.
  - R3. The 9 preload calls of card-terminal-goal (`cliWithPreload`, `:180-185`; test `:187` 8, test `:210` 1) shall stay child processes of `process.execPath --import <PRELOAD> src/cli/main.ts` as on main: `card-terminal-goal.preload.ts` wraps the `GoalStore` of `src/` in that process.
  - R4. Environment and processes shall stay as on main: lessons removes `AIDLC_RUN_NO_SHIP` in every letter case (`:164-166`) and keeps its `before` and `after` hooks (`:147-155`); card-terminal-goal passes `AIDLC_STATE_DIR` and `AIDLC_SESSION: 'win-A'`; finding-repro deletes `CLAUDE_CODE_SESSION_ID`, `AIDLC_SESSION` and `NODE_TEST_CONTEXT`. The repro argv still run as processes (`src/review/repro.ts:193` spawns them with `process.env`, which `runCliInProcess` sets to the call's env, `cli-inprocess.ts:155`); the git children (finding-repro `:25-29`, `:51`; card-terminal-goal `:79-82`) stay as they are.
  - R5. A line holding `assert`, `it(`, `test(` or `describe(` as text (`exit(` holds `it(`) shall change only by adding `async ` or `await ` or by wrapping one awaited call as `(await x)`. Test names and order stay (13, 8 and 10 tests). Calls are awaited one at a time, never concurrently, and no case body moves into an inner async function.
acceptance:
  - 1. Each file passes alone with main's test names in order. The evidence pastes, per file, the raw TAP summary lines (`# tests` to `# duration_ms`) and each test's `duration_ms` line of a main run and a candidate run, and an empty diff of the two name lists. [R5] [dod arm 3]
  - 2. A script outside the worktree pairs in order, per file, the removed and added lines of `git diff -U0 origin/main -- <the three files>` that hold `assert`, `it(`, `test(` or `describe(` as text, removes each `(await ` with its matching `)`, then `async ` and `await `, and compares: every pair equal, none unpaired (drafting prototype 6, 6 and 5 pairs). `git diff origin/main --stat` lists only the three files and this card. The evidence pastes both outputs. [R5]
  - 3. Call tally. A copy of each candidate file outside the worktree, never committed, with its line numbers kept, logs each `runCliInProcess` and `spawnSync(process.execPath, ...)` call where it runs: route from the argv that runs (bin child only with `bin/aidlc.js` first, preload child only with `--import`), command, stack lines in the file, and whether env and cwd equal what main gives that call, built in the copy from `process.env` and the running test's fixture (R4; cwd `tmp`, `fx.tmp`, `repo.dir`), naming only differing keys. The evidence pastes each log's `sort | uniq -c` and maps its lines to the candidate's. Totals of R1 to R3: bin 6, 12 and 1 at R2's sites; preload 9; in-process 22, 15 and 23; env and cwd equal on every line. The same copy of main's files gives 28, 36 and 24 children. Reviewer-verified against the diff: R2's comment, main's options on each child, each in-process call's env and cwd. [R1] [R2] [R3] [R4]
  - 4. Reviewer-verified against the diff: every CLI call is awaited at its site, the loops (lessons `:174-181`; card-terminal-goal `:40-50`, `:66-73`, `:85-111`, `:133-137`, `:152-155`; finding-repro `:169-179`, `:207-219`) included; no `Promise.all`, no promise of a call left unawaited; each test body stays directly in its callback. [R5]
  - 5. Durations. Each file alone on main and on the candidate, one Windows machine, one session, two rounds alternating (main, candidate, main, candidate; a round runs the three files in order); for a file whose main and candidate ranges overlap, exactly one more round. The evidence pastes every run's wall time, raw TAP summary and per-test `duration_ms` lines. Per file, the candidate's median wall time is lower than main's. [R1]
  - 6. Guard sweep, each change alone in a copy of the candidate and then in its tally copy, output pasted: per file, the routing helper loosened to no bin child and to a bin child for every helper call (the direct calls `:213` and `:211` stay in-process); in lessons and card-terminal-goal, the command key cut to its first word; per file, `env` dropped from the in-process calls; card-terminal-goal, `AIDLC_SESSION: 'win-B'` on them; lessons, their cwd `<tmp>/specs`. Each fails a test, a total or item 3's env or cwd check. [R1] [R2] [R4]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: false
sweep: "Main dd76deaa, 88 CLI children (item 3's tally of main's files). lessons 28 `bin/aidlc.js`: goal new 2, next 8 (`:175`, both sides of `??`), report 2, card next 9, card attempt 2, card close 5 (`:213` one). card-terminal-goal 27 `src/cli/main.ts` (`:43` 16, `:67` 2, `:102` 2, `:134` 2, `:149`, `:153` 2, `:168`, `:170`) and 9 preload (`:199` 8, `:225`). finding-repro 24 `src/cli/main.ts` (`:109`, `:126`, `:170` 17, `:211` 4, `:308`)."
forbid: [network, a change under src/ or bin/ or tests/infra/, a change of tests/scenarios/_harness.ts or tests/scenarios/card-terminal-goal.preload.ts, removing or weakening an assertion, concurrent CLI calls]
non_goals:
  - "the git children of the three files, `hash-object --stdin` included"
  - "tests/scenarios/takeover-done-goal.test.ts, which also loads card-terminal-goal.preload.ts"
  - "the `repro.runRepro` tests of finding-repro (`:240-300`), which start no CLI child"
hygiene: "The rules of T1-TEST-INPROC-REST (R2 to R4) applied literally, R2 counted per file across fixtures, as agreed with Codex. card-terminal-goal and finding-repro run `src/cli/main.ts` on main, so their R2 children move to `bin/aidlc.js`, which loads `dist/` only when no source file is newer (`bin/aidlc.js:2-4`). tdd is false: no behaviour changes; the proof is the same names, unchanged asserts, the tally and shorter runs. No changelog fragment: no behaviour change (precedent T0-SEAL-BINDING-INPROC). Budget, added plus deleted lines of the test files: a drafting prototype outside the repository changed 123 (lessons 29+23, card-terminal-goal 25+15, finding-repro 19+12), typechecked clean, passed 13, 8 and 10, and gave item 2's pairs and item 3's totals. Its item 6 sweep: no bin child, all helper calls bin children and the one-word key pass every test and fail item 3's totals; env dropped fails 2 lessons and 3 finding-repro tests, the cwd change 2 lessons tests; card-terminal-goal passes 8 of 8 without env and as win-B, failing only item 3's env check. Drafting runs, Windows 11, Node 22.23.1, each file alone, alternating, main then prototype: lessons 16.0, 15.5 s and 5.4, 5.6 s; card-terminal-goal 21.3, 20.4 s and 15.1, 14.2 s; finding-repro 32.5, 32.6 s and 22.7, 21.9 s. DoD on main: exit 0 in 40.7 s (check:tree 102 tests, the three files 31)."
doc_sync: none
---

# T0-TEST-INPROC-608-REST

## Deliverable
Issue 608, Alternative A, last three files: 60 of their 88 CLI children run in-process; one `bin/aidlc.js` child per command, the 9 preload children, each file's env handling and every assertion stay.

## Acceptance
The `dod_command` above; expected exit code 0.

## Attempt evidence form
Paste raw output as the tools print it (TAP summaries, per-test `duration_ms` lines, wall times, script output); a table may index items but not replace those lines (`docs/LESSONS.md:313`). Count each route by instrumenting the call that runs (`docs/LESSONS.md:314`).

## PR summary

### What
Three test files run 60 of their 88 CLI calls in the test process: `lessons`, `card-terminal-goal` and `finding-repro`. The other 28 calls stay child processes.

### Why / Intent
This is issue 608, Alternative A, the last three files. Each CLI child process starts Node again and makes the suite slower.

### How / Behaviour
Each file keeps one `bin/aidlc.js` child for the first call of each command (R2). The other calls go through `runCliInProcess` with the same `cwd` and `env` as on main. The 9 preload calls of `card-terminal-goal` stay children (R3).

### System impact
Only the three test files change. No source, helper, fixture or preload file changes. Test names, order and assertions stay the same.

### Security
No change. The tests use only temporary directories and local git.

### Tests and review
All 31 tests pass, with the same names in the same order as main. A call tally script outside the repository counts each route and checks each env and cwd.

### Risk
The risk is low. The `card-terminal-goal` tests do not detect a dropped `env` or a wrong session. The tally script detects both.

### Ownership
The loop owns this card. No other open card changes these test files.

### Docs
No change. The card has no behaviour change, so it has no changelog fragment.

## Attempt evidence

Environment: Windows 11, Node v22.23.1, git version 2.56.1.windows.1, branch from origin/main bdbdbf8b (test files equal to dd76deaa), test-file commit 0f2df87e; the evidence ran on 0f2df87e. Scripts and copies are in the session scratch folder `T0-TEST-INPROC-608-REST/build/`, outside the worktree. `mkcopy.mjs` writes a copy of a test file there with only its import lines and `import.meta.url` pointed at the worktree, so main's copy (`main/`, byte-equal to origin/main's files) and the candidate's copy run the same `src/`, with line numbers kept. Each run is `node --test --test-reporter=tap <copy>`, the file alone, from the worktree. No `dist/` exists in the worktree, so `bin/aidlc.js` runs the sources.

| Item | Proof | Result |
| --- | --- | --- |
| 1 | Name lists of the four timing runs per file (section 1); TAP lines in section 5 | 13, 8 and 10 tests pass on each run; name diffs empty |
| 2 | `pairs.mjs` over `git diff -U0 origin/main`; `git diff origin/main --stat` (section 2) | 6, 5 and 6 pairs equal, 0 unpaired; the three files and this card |
| 3 | Tally copies of main and candidate, `sort \| uniq -c`, line map, diff review (section 3) | bin 6/12/1, preload 9, in-process 22/15/23; main 28/36/24 children; env=main cwd=main on every line |
| 4 | Diff review (section 4) | every call awaited, no `Promise.all`, bodies stay in their callbacks |
| 5 | Two alternating rounds, wall time and TAP lines (section 5) | candidate medians lower for each file; no ranges overlap |
| 6 | 13 mutants, plain and tally copies (Guard sweep) | each fails a test, a total or the env/cwd check |
| 7 | `dod_command` (section 7) | exit 0: typecheck clean, check:tree 102/102, the three files 31/31 |

### 1. Names

```
$ for b in lessons card-terminal-goal finding-repro; do for m in main1 cand1 main2 cand2; do grep -E '^ *(not )?ok ' t-$m-$b.tap | sed -E 's/^( *)(not )?ok [0-9]+ - /\1/' > $m-$b.names; done; diff main1-$b.names cand1-$b.names && diff main2-$b.names cand2-$b.names && diff main1-$b.names main2-$b.names && echo "$b names: diff empty ($(wc -l < main1-$b.names) lines)"; done
lessons names: diff empty (16 lines)
card-terminal-goal names: diff empty (8 lines)
finding-repro names: diff empty (10 lines)
$ cat main1-lessons.names main1-card-terminal-goal.names main1-finding-repro.names
    the frozen line format round-trips and rejects everything else
    the --lesson text parses into an entry for the card and the date; malformed text throws
    append creates the file from the embedded header when missing and never rewrites past lines
    existing bytes are never rewritten: the template placeholder stays above the first lesson and is not counted
    a rule is appended literally: dollar sequences and percent signs survive, and the header is written exactly once
    validation is shared by parsing, reading and writing: impossible dates, blank fields and line terminators are never lessons
    a concurrent creator that has not written yet loses nothing: every write is an append
    reading a missing file is an empty context; recent is capped
    T1-REVIEW-INVARIANTS: reviewLessons carries the NEVER and ALWAYS rules newest first, no NOTE line, stops at the byte cap and counts what it left out
lessons artifact (T1-LOOP-LESSONS R6)
    --all leaves the lesson step open, the close hint names --lesson and --skip-lesson, and --lesson appends one line before DONE
    --skip-lesson records the reason and closes the step without touching the file; malformed --lesson text is refused
aidlc card close --lesson / --skip-lesson / --all through the CLI (T1-LOOP-LESSONS R6)
    acceptance 1: the module exports no LESSONS_FILE, and lessonsPath names <root>/docs/LESSONS.md [R1]
    acceptance 4: the CHANGELOG Unreleased section names the card [R2]
the lessons module carries no unread path constant (T0-LESSONS-FILE-CONST)
T0-CARD-TERMINAL-GOAL acceptance 2: on a cancelled goal every card command of R1, with --goal and without, is refused naming the goal, STOP, the reason and goal resume, and writes nothing [R1] [R2]
T0-CARD-TERMINAL-GOAL acceptance 2: with --goal naming a stopped goal that holds a run of a card it no longer projects, card next and card attempt are refused before that run is read [R1] [R2]
T0-CARD-TERMINAL-GOAL acceptance 2: card close --cleanup and --all on a stopped goal are refused without the worktree sweep, which would remove the card worktree of the cancelled goal [R1] [R2]
T0-CARD-TERMINAL-GOAL acceptance 3: on a goal stopped for ownership with a running attempt, card next and card attempt are refused and the run and journal stay as they were [R1]
T0-CARD-TERMINAL-GOAL acceptance 4: on the same stopped goal card status prints the run, and card takeover and card ci-reconcile are not refused by the goal guard [R4]
T0-CARD-TERMINAL-GOAL acceptance 5: after goal resume the same card next is not refused [R1]
T0-CARD-TERMINAL-GOAL-2 acceptance 6: card next, attempt, report and close --all read the goal records once, with no getGoal, before the first card-run access, with --goal and without [R5]
T0-CARD-TERMINAL-GOAL-2 acceptance 7: a cancel saved right after the one read lets card close --all reach markClosure, which refuses with the sweep run, and no guard refuses after the sweep is registered [R5] [R6]
acceptance 1: review repro with --files naming the repair's test records a non-zero exit at the reviewed sha, 0 at the repair and reproduced, leaves no temporary checkout, and a later repro replaces the record [R2] [R3]
acceptance 2 and 10: each refusal of R1 exits 1 before any run and writes nothing to the card run [R1] [R7]
T0-REPRO-SAME-SHA acceptance 1: a current candidate that is the finding's reviewed commit (full or abbreviated), or a sha that names no commit, is refused with exit 1 before any run [R1]
T0-REPRO-SAME-SHA acceptance 3: docs/OPERATIONS.md (Repros) and CHANGELOG.md Unreleased carry the refusal under the card id [R3]
R3 decision 1 F1: with no --goal the goal is the one the card commands resolve; an active goal that projects the card with no run is refused and an older terminal goal's run is left alone [R1] [R7]
acceptance 10: each run sees AIDLC_STATE_DIR naming a new empty directory that is gone after the repro, also when the argv fails or times out [R2]
acceptance 5: the run's state, substantiveDecisions, attempts and receipts are equal before and after a repro, and the finding keeps its disposition and revision [R7]
acceptance 3: the next formal prompt holds the repro line inside \#\# Prior findings with the argv and both shas quoted, and a finding without a repro has no such line [R4]
R3 decision 1 F2: a repro whose second run tested another candidate than the one under review names both shas and says so [R4]
acceptance 4: the review-fix directive after a formal block and the REVIEW_FIX build directive after it end with the R6 sentence [R6]
```

lessons has 13 tests in 3 suites (16 lines: 13 tests, 3 suite names).

### 2. Protected lines and changed files

```
$ git diff -U0 origin/main -- tests/surface/lessons.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/finding-repro.test.ts > u0.diff; node pairs.mjs u0.diff
tests/scenarios/card-terminal-goal.test.ts pair 1: equal: test('T0-CARD-TERMINAL-GOAL acceptance 2: on a cancelled goal every card command of R1, wi
tests/scenarios/card-terminal-goal.test.ts pair 2: equal: test('T0-CARD-TERMINAL-GOAL acceptance 2: with --goal naming a stopped goal that holds a r
tests/scenarios/card-terminal-goal.test.ts pair 3: equal: test('T0-CARD-TERMINAL-GOAL acceptance 2: card close --cleanup and --all on a stopped goal
tests/scenarios/card-terminal-goal.test.ts pair 4: equal: test('T0-CARD-TERMINAL-GOAL acceptance 3: on a goal stopped for ownership with a running a
tests/scenarios/card-terminal-goal.test.ts pair 5: equal: test('T0-CARD-TERMINAL-GOAL acceptance 4: on the same stopped goal card status prints the 
tests/scenarios/card-terminal-goal.test.ts pair 6: equal: test('T0-CARD-TERMINAL-GOAL acceptance 5: after goal resume the same card next is not refu
tests/scenarios/card-terminal-goal.test.ts: removed 6, added 6, equal pairs 6, unpaired 0
tests/scenarios/finding-repro.test.ts pair 1: equal: test('acceptance 1: review repro with --files naming the repair\'s test records a non-zero
tests/scenarios/finding-repro.test.ts pair 2: equal: test('acceptance 2 and 10: each refusal of R1 exits 1 before any run and writes nothing to
tests/scenarios/finding-repro.test.ts pair 3: equal: test('T0-REPRO-SAME-SHA acceptance 1: a current candidate that is the finding\'s reviewed 
tests/scenarios/finding-repro.test.ts pair 4: equal: test('acceptance 5: the run\'s state, substantiveDecisions, attempts and receipts are equa
tests/scenarios/finding-repro.test.ts pair 5: equal: const r = await cli('review', 'repro', 'T1-REPRO', 'F1', '--argv', JSON.stringify([process
tests/scenarios/finding-repro.test.ts: removed 5, added 5, equal pairs 5, unpaired 0
tests/surface/lessons.test.ts pair 1: equal: assert.equal((await cli('card', 'next', 'T0-LESSON', '--goal', goal))['directive']['kind']
tests/surface/lessons.test.ts pair 2: equal: assert.equal((await cli('card', 'next', 'T0-LESSON', '--goal', goal))['directive']['kind']
tests/surface/lessons.test.ts pair 3: equal: test('--all leaves the lesson step open, the close hint names --lesson and --skip-lesson, 
tests/surface/lessons.test.ts pair 4: equal: assert.equal((await cli('card', 'next', 'T0-LESSON', '--goal', goal))['directive']['kind']
tests/surface/lessons.test.ts pair 5: equal: test('--skip-lesson records the reason and closes the step without touching the file; malf
tests/surface/lessons.test.ts pair 6: equal: assert.equal((await cli('card', 'next', 'T0-LESSON', '--goal', goal))['directive']['kind']
tests/surface/lessons.test.ts: removed 6, added 6, equal pairs 6, unpaired 0
$ git diff origin/main --stat
 specs/tasks/T0-TEST-INPROC-608-REST.md     | 29 +++++++++++++++++
 tests/scenarios/card-terminal-goal.test.ts | 40 ++++++++++++++---------
 tests/scenarios/finding-repro.test.ts      | 31 +++++++++++-------
 tests/surface/lessons.test.ts              | 52 +++++++++++++++++-------------
 4 files changed, 102 insertions(+), 50 deletions(-)
```

The stat ran with the PR summary written and before this evidence section; only the card's count grows after it.

### 3. Call tally

The tally copy replaces each `runCliInProcess(` with `__inproc(` and each `spawnSync(process.execPath, ` with `__spawn(process.execPath, `, on the same line. `__spawn` names the route from the argv that runs: `child-preload` only when the first argument is `--import`, `child-bin` only when it ends in `bin/aidlc.js`, `child-main` when it ends in `src/cli/main.ts`. Each line names the command and the stack lines in the file. `env=main` means the call's env has exactly the keys and values that main gives that call, built in the copy from `process.env` and the running test's fixture: lessons drops `AIDLC_RUN_NO_SHIP` in any case and sets `AIDLC_STATE_DIR=<tmp>/state`; card-terminal-goal sets `AIDLC_STATE_DIR` and `AIDLC_SESSION=win-A` (preload adds `AIDLC_TEST_CALL_LOG`); finding-repro sets `AIDLC_STATE_DIR` and deletes `CLAUDE_CODE_SESSION_ID`, `AIDLC_SESSION` and `NODE_TEST_CONTEXT`. `cwd=main` means the cwd is `tmp`, `fx.tmp` or `<fx.tmp>/repo` (`repo.dir`) of the running fixture. Otherwise the line names the differing keys only (no values).

Candidate:

```
$ node --test --test-reporter=tap cand/tally/lessons.test.ts; sort tally-cand-lessons.log | uniq -c   # # pass 13 # fail 0 
      1 CLIRUN child-bin card attempt env=main cwd=main at 174,190,198
      1 CLIRUN child-bin card close env=main cwd=main at 174,199
      1 CLIRUN child-bin card next env=main cwd=main at 174,188,198
      1 CLIRUN child-bin goal new env=main cwd=main at 174,178,198
      1 CLIRUN child-bin next env=main cwd=main at 174,181,198
      1 CLIRUN child-bin report env=main cwd=main at 174,185,198
      1 CLIRUN in-process card attempt env=main cwd=main at 174,190,217
      1 CLIRUN in-process card close env=main cwd=main at 174,207
      1 CLIRUN in-process card close env=main cwd=main at 174,218
      1 CLIRUN in-process card close env=main cwd=main at 174,222
      1 CLIRUN in-process card close env=main cwd=main at 219
      1 CLIRUN in-process card next env=main cwd=main at 174,188,217
      1 CLIRUN in-process card next env=main cwd=main at 174,189,198
      1 CLIRUN in-process card next env=main cwd=main at 174,189,217
      1 CLIRUN in-process card next env=main cwd=main at 174,191,198
      1 CLIRUN in-process card next env=main cwd=main at 174,191,217
      1 CLIRUN in-process card next env=main cwd=main at 174,201
      1 CLIRUN in-process card next env=main cwd=main at 174,213
      1 CLIRUN in-process card next env=main cwd=main at 174,225
      1 CLIRUN in-process goal new env=main cwd=main at 174,178,217
      3 CLIRUN in-process next env=main cwd=main at 174,181,198
      4 CLIRUN in-process next env=main cwd=main at 174,181,217
      1 CLIRUN in-process report env=main cwd=main at 174,185,217
$ node --test --test-reporter=tap cand/tally/card-terminal-goal.test.ts; sort tally-cand-card-terminal-goal.log | uniq -c   # # pass 8 # fail 0 
      1 CLIRUN child-bin card attempt env=main cwd=main at 28,53
      1 CLIRUN child-bin card ci-reconcile env=main cwd=main at 28,163
      1 CLIRUN child-bin card close env=main cwd=main at 28,53
      1 CLIRUN child-bin card next env=main cwd=main at 28,53
      1 CLIRUN child-bin card report env=main cwd=main at 28,53
      1 CLIRUN child-bin card status env=main cwd=main at 28,159
      1 CLIRUN child-bin card takeover env=main cwd=main at 28,163
      1 CLIRUN child-bin goal resume env=main cwd=main at 28,178
      1 CLIRUN child-bin review accept env=main cwd=main at 28,53
      1 CLIRUN child-bin review dispute env=main cwd=main at 28,53
      1 CLIRUN child-bin review pre env=main cwd=main at 28,53
      1 CLIRUN child-bin review r3 env=main cwd=main at 28,53
      2 CLIRUN child-preload card attempt env=main cwd=main at 193,209
      2 CLIRUN child-preload card close env=main cwd=main at 193,209
      1 CLIRUN child-preload card close env=main cwd=main at 193,235
      2 CLIRUN child-preload card next env=main cwd=main at 193,209
      2 CLIRUN child-preload card report env=main cwd=main at 193,209
      1 CLIRUN in-process card attempt env=main cwd=main at 26,144
      1 CLIRUN in-process card attempt env=main cwd=main at 26,53
      1 CLIRUN in-process card attempt env=main cwd=main at 26,77
      2 CLIRUN in-process card close env=main cwd=main at 26,112
      1 CLIRUN in-process card close env=main cwd=main at 26,53
      1 CLIRUN in-process card next env=main cwd=main at 26,144
      1 CLIRUN in-process card next env=main cwd=main at 26,180
      1 CLIRUN in-process card next env=main cwd=main at 26,53
      1 CLIRUN in-process card next env=main cwd=main at 26,77
      1 CLIRUN in-process card report env=main cwd=main at 26,53
      1 CLIRUN in-process review accept env=main cwd=main at 26,53
      1 CLIRUN in-process review dispute env=main cwd=main at 26,53
      1 CLIRUN in-process review pre env=main cwd=main at 26,53
      1 CLIRUN in-process review r3 env=main cwd=main at 26,53
$ node --test --test-reporter=tap cand/tally/finding-repro.test.ts; sort tally-cand-finding-repro.log | uniq -c   # # pass 10 # fail 0 
      1 CLIRUN child-bin review repro env=main cwd=main at 106,116
      1 CLIRUN in-process review repro env=main cwd=main at 104,133
     17 CLIRUN in-process review repro env=main cwd=main at 104,177
      1 CLIRUN in-process review repro env=main cwd=main at 104,315
      4 CLIRUN in-process review repro env=main cwd=main at 218
```

Main (same copy procedure, main's files):

```
$ node --test --test-reporter=tap main/tally/lessons.test.ts; sort tally-main-lessons.log | uniq -c   # # pass 13 # fail 0 
      1 CLIRUN child-bin card attempt env=main cwd=main at 168,184,192
      1 CLIRUN child-bin card attempt env=main cwd=main at 168,184,211
      1 CLIRUN child-bin card close env=main cwd=main at 168,193
      1 CLIRUN child-bin card close env=main cwd=main at 168,201
      1 CLIRUN child-bin card close env=main cwd=main at 168,212
      1 CLIRUN child-bin card close env=main cwd=main at 168,216
      1 CLIRUN child-bin card close env=main cwd=main at 213
      1 CLIRUN child-bin card next env=main cwd=main at 168,182,192
      1 CLIRUN child-bin card next env=main cwd=main at 168,182,211
      1 CLIRUN child-bin card next env=main cwd=main at 168,183,192
      1 CLIRUN child-bin card next env=main cwd=main at 168,183,211
      1 CLIRUN child-bin card next env=main cwd=main at 168,185,192
      1 CLIRUN child-bin card next env=main cwd=main at 168,185,211
      1 CLIRUN child-bin card next env=main cwd=main at 168,195
      1 CLIRUN child-bin card next env=main cwd=main at 168,207
      1 CLIRUN child-bin card next env=main cwd=main at 168,219
      1 CLIRUN child-bin goal new env=main cwd=main at 168,172,192
      1 CLIRUN child-bin goal new env=main cwd=main at 168,172,211
      4 CLIRUN child-bin next env=main cwd=main at 168,175,192
      4 CLIRUN child-bin next env=main cwd=main at 168,175,211
      1 CLIRUN child-bin report env=main cwd=main at 168,179,192
      1 CLIRUN child-bin report env=main cwd=main at 168,179,211
$ node --test --test-reporter=tap main/tally/card-terminal-goal.test.ts; sort tally-main-card-terminal-goal.log | uniq -c   # # pass 8 # fail 0 
      1 CLIRUN child-main card attempt env=main cwd=main at 19,134
      2 CLIRUN child-main card attempt env=main cwd=main at 19,43
      1 CLIRUN child-main card attempt env=main cwd=main at 19,67
      1 CLIRUN child-main card ci-reconcile env=main cwd=main at 19,153
      2 CLIRUN child-main card close env=main cwd=main at 19,102
      2 CLIRUN child-main card close env=main cwd=main at 19,43
      1 CLIRUN child-main card next env=main cwd=main at 19,134
      1 CLIRUN child-main card next env=main cwd=main at 19,170
      2 CLIRUN child-main card next env=main cwd=main at 19,43
      1 CLIRUN child-main card next env=main cwd=main at 19,67
      2 CLIRUN child-main card report env=main cwd=main at 19,43
      1 CLIRUN child-main card status env=main cwd=main at 19,149
      1 CLIRUN child-main card takeover env=main cwd=main at 19,153
      1 CLIRUN child-main goal resume env=main cwd=main at 19,168
      2 CLIRUN child-main review accept env=main cwd=main at 19,43
      2 CLIRUN child-main review dispute env=main cwd=main at 19,43
      2 CLIRUN child-main review pre env=main cwd=main at 19,43
      2 CLIRUN child-main review r3 env=main cwd=main at 19,43
      2 CLIRUN child-preload card attempt env=main cwd=main at 183,199
      2 CLIRUN child-preload card close env=main cwd=main at 183,199
      1 CLIRUN child-preload card close env=main cwd=main at 183,225
      2 CLIRUN child-preload card next env=main cwd=main at 183,199
      2 CLIRUN child-preload card report env=main cwd=main at 183,199
$ node --test --test-reporter=tap main/tally/finding-repro.test.ts; sort tally-main-finding-repro.log | uniq -c   # # pass 10 # fail 0 
      1 CLIRUN child-main review repro env=main cwd=main at 100,109
      1 CLIRUN child-main review repro env=main cwd=main at 100,126
     17 CLIRUN child-main review repro env=main cwd=main at 100,170
      1 CLIRUN child-main review repro env=main cwd=main at 100,308
      4 CLIRUN child-main review repro env=main cwd=main at 211
```

Totals. Candidate: lessons bin 6, in-process 1+4+8+1+7+1 = 22; card-terminal-goal bin 12, preload 9, in-process 3+3+4+1+1+1+1+1 = 15; finding-repro bin 1, in-process 1+17+1+4 = 23. Main: lessons 28 bin children, card-terminal-goal 27 `src/cli/main.ts` + 9 preload = 36, finding-repro 24. Every line of all six logs reads `env=main cwd=main`.

Line map (candidate: main). lessons, offset +6 from the `cli` helper on: helper `:174` (main `:168`); bin children at `:178` goal new (`:172`), `:181` next (`:175`), `:185` report (`:179`), `:188` card next (`:182`), `:190` card attempt (`:184`), each in `repoAtClose` called from test `:198` (`:192`, the test of main `:191`), and `:199` card close (`:193`). In-process: `:181` x7 (`:175`), `:178`,`:185`,`:188`,`:190` from test `:217` (`:211`), `:189` x2, `:191` x2 (`:183`, `:185`), `:201`,`:207`,`:213`,`:218`,`:222`,`:225` (`:195`,`:201`,`:207`,`:212`,`:216`,`:219`), and the direct refused close `:219` (`:213`). card-terminal-goal, offset +10 from main `:19`: `:28` is the bin branch, `:26` the in-process branch (main `:19`); bin children at `:53` (`:43`, the first call of each of the eight commands, without `--goal`), `:159` status (`:149`), `:163` takeover and ci-reconcile (`:153`), `:178` goal resume (`:168`); in-process `:53` x8 (`:43`), `:77` x2 (`:67`), `:112` x2 (`:102`), `:144` x2 (`:134`), `:180` (`:170`); preload `:193` (`:183`) from `:209` x8 (`:199`) and `:235` (`:225`). finding-repro, offset +7: `:106` bin branch, `:104` in-process branch (main `:100`); bin child at `:116` (`:109`); in-process `:133` (`:126`), `:177` x17 (`:170`), `:315` (`:308`), direct `:218` x4 (`:211`).

Diff review notes for item 3. lessons `cli` (`:170-177`) uses `env` of `:168-169` (unchanged) and `cwd: tmp` on both branches; the child keeps `{ cwd: tmp, env, encoding: 'utf8', timeout: 60_000 }` and `bin`; the direct refused close `:219` passes `{ cwd: tmp, env }`; `before`/`after` hooks unchanged; comment naming R2 at `:146`. card-terminal-goal `cli` (`:23-29`) builds `env` as main's `:19` did (`AIDLC_STATE_DIR: fx.paths.root, AIDLC_SESSION: 'win-A'`) and passes it with `cwd: fx.tmp` to both branches; the child keeps `encoding: 'utf8', timeout: 60_000` and runs `BIN`; comment naming R2 at `:15`; `cliWithPreload` unchanged (`--import`, `PRELOAD`, `MAIN`). finding-repro `cli` (`:103-107`) passes `env` of `:98-102` and `cwd: repo.dir`; the child keeps `encoding: 'utf8', timeout: 120_000, windowsHide: true` and runs `BIN`; the direct same-SHA call `:218` passes `{ cwd: repo.dir, env }` with the `env` of `:206-209`; comment naming R2 at `:21`. The git children and the repro argv are unchanged.

### 4. Awaits and structure (diff review)

Every CLI call is awaited at its site. lessons: `repoAtClose` is `async` and awaited in both tests (`:198`, `:217`); `cli` calls at `:178`, the loop from `:180` (`:181` both sides of `??`, `:184`, `:185`), `:188-191`, `:199-213`, `:218-222`, `:225`. card-terminal-goal: `:53` (loops from `:50`), `:77` (loop from `:76`), `:112` (loop from `:95`), `:144` (loop from `:143`), `:159`, `:163` (loop from `:162`), `:178`, `:180`. finding-repro: `:116`, `:133`, `:177` (loop from `:176`), `:218` (loop from `:214`), `:315`. `grep -n "Promise.all"` on the three files prints nothing. Only test callbacks, the three `cli` helpers and `repoAtClose` became `async`; each test body stays directly in its callback.

### 5. Durations (alternating, `time.sh`: main1, cand1, main2, cand2; each round runs lessons, card-terminal-goal, finding-repro)

```
main1 lessons exit=0 wall=15.184s
      duration_ms: 2.492
      duration_ms: 0.4605
      duration_ms: 7.3623
      duration_ms: 7.4649
      duration_ms: 5.203
      duration_ms: 2.7157
      duration_ms: 3.7192
      duration_ms: 2.3975
      duration_ms: 17.7428
  duration_ms: 55.9683
      duration_ms: 7487.1655
      duration_ms: 7274.7123
  duration_ms: 14777.9263
      duration_ms: 0.9821
      duration_ms: 2.6446
  duration_ms: 3.8867
# tests 13
# suites 3
# pass 13
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 15074.7121
main1 card-terminal-goal exit=0 wall=20.650s
  duration_ms: 7876.9279
  duration_ms: 1024.4393
  duration_ms: 1708.1911
  duration_ms: 1050.4646
  duration_ms: 1565.4513
  duration_ms: 1154.8663
  duration_ms: 4661.5236
  duration_ms: 1097.5614
# tests 8
# suites 0
# pass 8
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 20557.0174
main1 finding-repro exit=0 wall=32.531s
  duration_ms: 3413.6162
  duration_ms: 10131.911
  duration_ms: 3209.2597
  duration_ms: 3.9573
  duration_ms: 1328.9561
  duration_ms: 10838.7447
  duration_ms: 1801.5071
  duration_ms: 556.8986
  duration_ms: 502.5201
  duration_ms: 269.4744
# tests 10
# suites 0
# pass 10
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 32438.2702
cand1 lessons exit=0 wall=5.411s
      duration_ms: 3.1075
      duration_ms: 0.4974
      duration_ms: 6.7848
      duration_ms: 4.9099
      duration_ms: 6.4038
      duration_ms: 3.2996
      duration_ms: 3.4755
      duration_ms: 2.4044
      duration_ms: 19.3889
  duration_ms: 58.0874
      duration_ms: 3760.0754
      duration_ms: 1038.3447
  duration_ms: 4810.966
      duration_ms: 0.4103
      duration_ms: 1.171
  duration_ms: 1.7672
# tests 13
# suites 3
# pass 13
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 5317.0603
cand1 card-terminal-goal exit=0 wall=14.449s
  duration_ms: 4325.2588
  duration_ms: 188.3133
  duration_ms: 1224.9651
  duration_ms: 238.0231
  duration_ms: 1662.7604
  duration_ms: 675.7567
  duration_ms: 4509.3917
  duration_ms: 1098.3212
# tests 8
# suites 0
# pass 8
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 14356.9641
cand1 finding-repro exit=0 wall=22.634s
  duration_ms: 2844.2073
  duration_ms: 2869.4535
  duration_ms: 1494.9586
  duration_ms: 2.8309
  duration_ms: 1397.921
  duration_ms: 10865.2967
  duration_ms: 1328.6621
  duration_ms: 554.5118
  duration_ms: 489.4754
  duration_ms: 255.117
# tests 10
# suites 0
# pass 10
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 22541.8612
main2 lessons exit=0 wall=14.358s
      duration_ms: 2.5746
      duration_ms: 0.5939
      duration_ms: 8.1414
      duration_ms: 5.5555
      duration_ms: 5.1225
      duration_ms: 1.9413
      duration_ms: 4.0441
      duration_ms: 2.1766
      duration_ms: 16.7746
  duration_ms: 53.078
      duration_ms: 7019.6026
      duration_ms: 6951.2512
  duration_ms: 13984.3134
      duration_ms: 0.4326
      duration_ms: 1.2574
  duration_ms: 1.8274
# tests 13
# suites 3
# pass 13
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 14261.1357
main2 card-terminal-goal exit=0 wall=19.955s
  duration_ms: 7295.5175
  duration_ms: 996.8934
  duration_ms: 1774.8501
  duration_ms: 1016.7232
  duration_ms: 1639.638
  duration_ms: 1113.9565
  duration_ms: 4554.3526
  duration_ms: 1071.757
# tests 8
# suites 0
# pass 8
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 19848.5778
main2 finding-repro exit=0 wall=32.111s
  duration_ms: 3282.8409
  duration_ms: 9669.4502
  duration_ms: 3176.6119
  duration_ms: 4.4353
  duration_ms: 1388.7776
  duration_ms: 10912.2574
  duration_ms: 1898.9775
  duration_ms: 567.6488
  duration_ms: 488.6273
  duration_ms: 255.5544
# tests 10
# suites 0
# pass 10
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 32012.1381
cand2 lessons exit=0 wall=5.234s
      duration_ms: 2.3818
      duration_ms: 0.4508
      duration_ms: 6.2804
      duration_ms: 6.0167
      duration_ms: 5.5783
      duration_ms: 2.023
      duration_ms: 3.0309
      duration_ms: 2.8747
      duration_ms: 15.4196
  duration_ms: 51.0917
      duration_ms: 3625.84
      duration_ms: 1007.1089
  duration_ms: 4647.0745
      duration_ms: 0.5064
      duration_ms: 1.4711
  duration_ms: 2.2517
# tests 13
# suites 3
# pass 13
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 5143.486
cand2 card-terminal-goal exit=0 wall=13.910s
  duration_ms: 4098.8194
  duration_ms: 168.6873
  duration_ms: 932.6465
  duration_ms: 238.4173
  duration_ms: 1640.9074
  duration_ms: 691.6817
  duration_ms: 4522.9102
  duration_ms: 1091.98
# tests 8
# suites 0
# pass 8
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 13822.0376
cand2 finding-repro exit=0 wall=22.842s
  duration_ms: 2954.1147
  duration_ms: 2707.0772
  duration_ms: 1458.3172
  duration_ms: 3.2064
  duration_ms: 1380.1225
  duration_ms: 10987.2343
  duration_ms: 1531.237
  duration_ms: 549.5522
  duration_ms: 471.1119
  duration_ms: 276.0059
# tests 10
# suites 0
# pass 10
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 22749.595
```

Medians of wall time: lessons main (15.184, 14.358) 14.771 s, candidate (5.411, 5.234) 5.323 s; card-terminal-goal main (20.650, 19.955) 20.303 s, candidate (14.449, 13.910) 14.180 s; finding-repro main (32.531, 32.111) 32.321 s, candidate (22.634, 22.842) 22.738 s. No main range overlaps its candidate range, so no third round.

### 7. DoD

```
$ (npm run typecheck && npm run check:tree && node --test tests/surface/lessons.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/finding-repro.test.ts) > dod2.log 2>&1; echo "dod exit=$?"; grep -E '^# (tests|pass|fail|duration_ms)' dod2.log
dod exit=0
# tests 102
# pass 102
# fail 0
# duration_ms 2513.9171
# tests 31
# pass 31
# fail 0
# duration_ms 22901.3793
```

The typecheck printed no error (`tsc -p tsconfig.test.json --noEmit`); the first summary is `check:tree`, the second the three files.

### Guard sweep

Guards the change adds, each loosened alone in a copy of the candidate (`mutants.mjs` writes the plain and tally copies, `mutants.sh` runs them). The direct calls (lessons `:219`, finding-repro `:218`) stay in-process in the ALLCHILD mutants. Result per mutant:

- L-ALLIN (`const child = false`), L-ALLCHILD (`true`), L-KEY1 (key cut to the first word): 13/13 pass; the tally totals fail (bin 0; bin 27; bin 4). equivalent at the test seam: a bin child and an in-process call give the same status, output and state; item 3 catches each.
- L-ENV (in-process calls without `env`): 2 tests fail; tally `env=none`. L-CWD (in-process cwd `<tmp>/specs`): 2 tests fail; tally `cwd=OTHER`.
- C-ALLIN (`if (true) return` in-process), C-ALLCHILD, C-KEY1: 8/8 pass; tally totals fail (bin 0; bin 27; bin 3). equivalent at the test seam, as above.
- C-ENV, C-SESSION (`AIDLC_SESSION: 'win-B'`): 8/8 pass; tally `env=none` and `env=OTHER(AIDLC_SESSION)` on all 15 in-process lines. No test catches them; item 3's env check and the diff review do.
- F-ALLIN, F-ALLCHILD: 10/10 pass; tally totals fail (bin 0; bin 20, in-process 4). F-ENV: 3 tests fail; tally `env=none`.

```
$ bash mutants.sh
mut-C-ALLCHILD exit=0 (card-terminal-goal: every call through the routing helper a bin child)
# pass 8
# fail 0
tally-C-ALLCHILD exit=0
      4 CLIRUN child-bin card attempt env=main cwd=main
      1 CLIRUN child-bin card ci-reconcile env=main cwd=main
      4 CLIRUN child-bin card close env=main cwd=main
      5 CLIRUN child-bin card next env=main cwd=main
      2 CLIRUN child-bin card report env=main cwd=main
      1 CLIRUN child-bin card status env=main cwd=main
      1 CLIRUN child-bin card takeover env=main cwd=main
      1 CLIRUN child-bin goal resume env=main cwd=main
      2 CLIRUN child-bin review accept env=main cwd=main
      2 CLIRUN child-bin review dispute env=main cwd=main
      2 CLIRUN child-bin review pre env=main cwd=main
      2 CLIRUN child-bin review r3 env=main cwd=main
      2 CLIRUN child-preload card attempt env=main cwd=main
      3 CLIRUN child-preload card close env=main cwd=main
      2 CLIRUN child-preload card next env=main cwd=main
      2 CLIRUN child-preload card report env=main cwd=main
mut-C-ALLIN exit=0 (card-terminal-goal: no bin child)
# pass 8
# fail 0
tally-C-ALLIN exit=0
      2 CLIRUN child-preload card attempt env=main cwd=main
      3 CLIRUN child-preload card close env=main cwd=main
      2 CLIRUN child-preload card next env=main cwd=main
      2 CLIRUN child-preload card report env=main cwd=main
      4 CLIRUN in-process card attempt env=main cwd=main
      1 CLIRUN in-process card ci-reconcile env=main cwd=main
      4 CLIRUN in-process card close env=main cwd=main
      5 CLIRUN in-process card next env=main cwd=main
      2 CLIRUN in-process card report env=main cwd=main
      1 CLIRUN in-process card status env=main cwd=main
      1 CLIRUN in-process card takeover env=main cwd=main
      1 CLIRUN in-process goal resume env=main cwd=main
      2 CLIRUN in-process review accept env=main cwd=main
      2 CLIRUN in-process review dispute env=main cwd=main
      2 CLIRUN in-process review pre env=main cwd=main
      2 CLIRUN in-process review r3 env=main cwd=main
mut-C-ENV exit=0 (card-terminal-goal: in-process calls without env)
# pass 8
# fail 0
tally-C-ENV exit=0
      1 CLIRUN child-bin card attempt env=main cwd=main
      1 CLIRUN child-bin card ci-reconcile env=main cwd=main
      1 CLIRUN child-bin card close env=main cwd=main
      1 CLIRUN child-bin card next env=main cwd=main
      1 CLIRUN child-bin card report env=main cwd=main
      1 CLIRUN child-bin card status env=main cwd=main
      1 CLIRUN child-bin card takeover env=main cwd=main
      1 CLIRUN child-bin goal resume env=main cwd=main
      1 CLIRUN child-bin review accept env=main cwd=main
      1 CLIRUN child-bin review dispute env=main cwd=main
      1 CLIRUN child-bin review pre env=main cwd=main
      1 CLIRUN child-bin review r3 env=main cwd=main
      2 CLIRUN child-preload card attempt env=main cwd=main
      3 CLIRUN child-preload card close env=main cwd=main
      2 CLIRUN child-preload card next env=main cwd=main
      2 CLIRUN child-preload card report env=main cwd=main
      3 CLIRUN in-process card attempt env=none cwd=given
      3 CLIRUN in-process card close env=none cwd=given
      4 CLIRUN in-process card next env=none cwd=given
      1 CLIRUN in-process card report env=none cwd=given
      1 CLIRUN in-process review accept env=none cwd=given
      1 CLIRUN in-process review dispute env=none cwd=given
      1 CLIRUN in-process review pre env=none cwd=given
      1 CLIRUN in-process review r3 env=none cwd=given
mut-C-KEY1 exit=0 (card-terminal-goal: command key cut to the first word)
# pass 8
# fail 0
tally-C-KEY1 exit=0
      1 CLIRUN child-bin card next env=main cwd=main
      1 CLIRUN child-bin goal resume env=main cwd=main
      1 CLIRUN child-bin review pre env=main cwd=main
      2 CLIRUN child-preload card attempt env=main cwd=main
      3 CLIRUN child-preload card close env=main cwd=main
      2 CLIRUN child-preload card next env=main cwd=main
      2 CLIRUN child-preload card report env=main cwd=main
      4 CLIRUN in-process card attempt env=main cwd=main
      1 CLIRUN in-process card ci-reconcile env=main cwd=main
      4 CLIRUN in-process card close env=main cwd=main
      4 CLIRUN in-process card next env=main cwd=main
      2 CLIRUN in-process card report env=main cwd=main
      1 CLIRUN in-process card status env=main cwd=main
      1 CLIRUN in-process card takeover env=main cwd=main
      2 CLIRUN in-process review accept env=main cwd=main
      2 CLIRUN in-process review dispute env=main cwd=main
      1 CLIRUN in-process review pre env=main cwd=main
      2 CLIRUN in-process review r3 env=main cwd=main
mut-C-SESSION exit=0 (card-terminal-goal: in-process calls as session win-B)
# pass 8
# fail 0
tally-C-SESSION exit=0
      1 CLIRUN child-bin card attempt env=main cwd=main
      1 CLIRUN child-bin card ci-reconcile env=main cwd=main
      1 CLIRUN child-bin card close env=main cwd=main
      1 CLIRUN child-bin card next env=main cwd=main
      1 CLIRUN child-bin card report env=main cwd=main
      1 CLIRUN child-bin card status env=main cwd=main
      1 CLIRUN child-bin card takeover env=main cwd=main
      1 CLIRUN child-bin goal resume env=main cwd=main
      1 CLIRUN child-bin review accept env=main cwd=main
      1 CLIRUN child-bin review dispute env=main cwd=main
      1 CLIRUN child-bin review pre env=main cwd=main
      1 CLIRUN child-bin review r3 env=main cwd=main
      2 CLIRUN child-preload card attempt env=main cwd=main
      3 CLIRUN child-preload card close env=main cwd=main
      2 CLIRUN child-preload card next env=main cwd=main
      2 CLIRUN child-preload card report env=main cwd=main
      3 CLIRUN in-process card attempt env=OTHER(AIDLC_SESSION) cwd=main
      3 CLIRUN in-process card close env=OTHER(AIDLC_SESSION) cwd=main
      4 CLIRUN in-process card next env=OTHER(AIDLC_SESSION) cwd=main
      1 CLIRUN in-process card report env=OTHER(AIDLC_SESSION) cwd=main
      1 CLIRUN in-process review accept env=OTHER(AIDLC_SESSION) cwd=main
      1 CLIRUN in-process review dispute env=OTHER(AIDLC_SESSION) cwd=main
      1 CLIRUN in-process review pre env=OTHER(AIDLC_SESSION) cwd=main
      1 CLIRUN in-process review r3 env=OTHER(AIDLC_SESSION) cwd=main
mut-F-ALLCHILD exit=0 (finding-repro: every call through the routing helper a bin child)
# pass 10
# fail 0
tally-F-ALLCHILD exit=0
     20 CLIRUN child-bin review repro env=main cwd=main
      4 CLIRUN in-process review repro env=main cwd=main
mut-F-ALLIN exit=0 (finding-repro: no bin child)
# pass 10
# fail 0
tally-F-ALLIN exit=0
     24 CLIRUN in-process review repro env=main cwd=main
mut-F-ENV exit=1 (finding-repro: in-process calls without env)
not ok 1 - acceptance 1: review repro with --files naming the repair's test records a non-zero exit at the reviewed sha, 0 at the repair and
not ok 3 - T0-REPRO-SAME-SHA acceptance 1: a current candidate that is the finding's reviewed commit (full or abbreviated), or a sha that na
not ok 7 - acceptance 5: the run's state, substantiveDecisions, attempts and receipts are equal before and after a repro, and the finding ke
# pass 7
# fail 3
tally-F-ENV exit=1
      1 CLIRUN child-bin review repro env=main cwd=main
     20 CLIRUN in-process review repro env=none cwd=given
mut-L-ALLCHILD exit=0 (lessons: every call through the routing helper a bin child)
# pass 13
# fail 0
tally-L-ALLCHILD exit=0
      2 CLIRUN child-bin card attempt env=main cwd=main
      4 CLIRUN child-bin card close env=main cwd=main
      9 CLIRUN child-bin card next env=main cwd=main
      2 CLIRUN child-bin goal new env=main cwd=main
      8 CLIRUN child-bin next env=main cwd=main
      2 CLIRUN child-bin report env=main cwd=main
      1 CLIRUN in-process card close env=main cwd=main
mut-L-ALLIN exit=0 (lessons: no bin child)
# pass 13
# fail 0
tally-L-ALLIN exit=0
      2 CLIRUN in-process card attempt env=main cwd=main
      5 CLIRUN in-process card close env=main cwd=main
      9 CLIRUN in-process card next env=main cwd=main
      2 CLIRUN in-process goal new env=main cwd=main
      8 CLIRUN in-process next env=main cwd=main
      2 CLIRUN in-process report env=main cwd=main
mut-L-CWD exit=1 (lessons: in-process calls from <tmp>/specs)
not ok 2 - aidlc card close --lesson / --skip-lesson / --all through the CLI (T1-LOOP-LESSONS R6)
# pass 11
# fail 2
tally-L-CWD exit=1
      1 CLIRUN child-bin goal new env=main cwd=main
      1 CLIRUN child-bin next env=main cwd=main
      1 CLIRUN child-bin report env=main cwd=main
      1 CLIRUN in-process goal new env=main cwd=OTHER
      5 CLIRUN in-process next env=main cwd=OTHER
      1 CLIRUN in-process report env=main cwd=OTHER
mut-L-ENV exit=1 (lessons: in-process calls without env)
not ok 2 - aidlc card close --lesson / --skip-lesson / --all through the CLI (T1-LOOP-LESSONS R6)
# pass 11
# fail 2
tally-L-ENV exit=1
      1 CLIRUN child-bin goal new env=main cwd=main
      1 CLIRUN child-bin next env=main cwd=main
      1 CLIRUN child-bin report env=main cwd=main
      1 CLIRUN in-process goal new env=none cwd=given
      3 CLIRUN in-process next env=none cwd=given
mut-L-KEY1 exit=0 (lessons: command key cut to the first word)
# pass 13
# fail 0
tally-L-KEY1 exit=0
      1 CLIRUN child-bin card next env=main cwd=main
      1 CLIRUN child-bin goal new env=main cwd=main
      1 CLIRUN child-bin next env=main cwd=main
      1 CLIRUN child-bin report env=main cwd=main
      2 CLIRUN in-process card attempt env=main cwd=main
      5 CLIRUN in-process card close env=main cwd=main
      8 CLIRUN in-process card next env=main cwd=main
      1 CLIRUN in-process goal new env=main cwd=main
      7 CLIRUN in-process next env=main cwd=main
      1 CLIRUN in-process report env=main cwd=main
```
