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
