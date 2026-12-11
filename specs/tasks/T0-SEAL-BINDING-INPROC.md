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
