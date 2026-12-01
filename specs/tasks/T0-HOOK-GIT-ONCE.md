---
id: T0-HOOK-GIT-ONCE
title: "A hook process asks git for the repository once and reuses the answer or the timeout"
status: merged
branch: T0-HOOK-GIT-ONCE
worktree: D:\wt\AIDLC\T0-HOOK-GIT-ONCE
allow_paths:
  - src/state/paths.ts
  - src/hooks/entry.ts
  - bin/aidlc-hook.js
  - bin/hook-load-failure.js
  - tests/surface/hook-git-prefetch.test.ts
  - tests/infra/git-prefetch-timeout.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-HOOK-GIT-ONCE.md
  - specs/tasks/T0-HOOK-GIT-ONCE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/hook-git-prefetch.test.ts tests/infra/git-prefetch-timeout.test.ts tests/infra/git-lookup-timeout.test.ts tests/infra/paths.test.ts tests/infra/cli-inprocess.test.ts tests/infra/bin-entry.test.ts tests/surface/hook-exit-after-lookup.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-cwd-fail-closed.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-name-fail-closed.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-command-root.test.ts tests/surface/hooks.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/stop-journal.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/web-guidance.test.ts tests/surface/outcome-summary.test.ts tests/surface/outcome-usage.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In `src/state/paths.ts` a lookup that does not exit within its bound shall be kept for the process under its key (`:79`) alone: every later `resolveRepoIdentity` of that key throws an Error with its message, `git rev-parse --git-common-dir --show-toplevel did not exit within <ms> ms in <cwd>`, and starts no git. Both forms: the `gitOut` throw (`:51`, `:82`, today not kept) and the early lookup's timer (`:172-175`, today `unanswered`), kept by `settleRepoIdentity` (`:190-194`) with no throw, `<ms>` its `timeoutMs`, `<cwd>` its directory. A timeout never caches an identity; answers and failed spawns stay as on main; `resetRepoIdentityForTests` (`:100`) clears what is kept.
  - R2. `bin/aidlc-hook.js` shall read stdin to its end by the rule of `readStdin` (`entry.ts:111-120`), then start the lookup (`:19`) in the directory the guards use: the event's `cwd` when stdin is JSON with a string `cwd`, else `process.cwd()` (`entry.ts:85`, `:133`), whose throw starts none (`:17-22`); still before the entry import (`:27`). It hands that text to `main` (`entry.ts:123`) and `failHookLoad` (`bin/hook-load-failure.js:23`), neither reading stdin again; `bin/aidlc.js` is unchanged.
  - R3. When git does not exit, each entry (`bin/aidlc-hook.js`, `aidlc hook auto`, `aidlc hook <name>`) shall start git for the repository once per process, in its directory (`-C`, else the event's string `cwd`, else the process directory, `main.ts:1887`), which the settlement (`entry.ts:133`), lease renewal (`index.ts:638`) and config load (`index.ts:191`) reuse, with main's exit code and output on every event: where a guard reads the repository, PreToolUse exits 2 with the entry's block line, Stop and UserPromptSubmit 1 with `aidlc: <message>` under `aidlc hook`, 0 with `[aidlc hook] <message>` under the bin (`docs/OPERATIONS.md:93`); a PreToolUse event no guard handles exits 0, no output, under the bin and `auto`.
  - R4. `docs/OPERATIONS.md:93`, its last sentence (`The hook entry's early lookup ...`), and `docs/ARCHITECTURE.md:14`, its clause `gives no answer, so the synchronous lookup runs`, shall state R1 to R3, naming this card: one lookup per hook process, in the event's directory, its timeout kept, so a hook waits at most one 120-second bound for the repository. `OPERATIONS.md:439` drops "a `cwd` that is not the hook's directory". No other paragraph changes.
  - R5. `changelog.d/T0-HOOK-GIT-ONCE.md` shall state R1 to R3 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `hook-git-prefetch.test.ts`, PROBE (`:64`) mode `timeout`: a `git` `spawnSync` returns at once its bound's result (`status` null, `error.code` `ETIMEDOUT`); a `git` `spawn` never exits (ends itself at 10 s); a 120 000 ms `setTimeout` fires after 200 ms; it records git calls (kind, `cwd`, `timeout`), those timers and stdin's end. Each entry (`<name>`: `production-gate`, `verify-before-done`, `route-new-work`) on PreToolUse Bash `npm test`, Stop and UserPromptSubmit, with `session_id`, a `cwd` other than the process directory, no `AIDLC_STATE_DIR`: one git call, in that `cwd` (bin: a `spawn` after stdin ended and before the entry loaded, one timer; CLI: a `spawnSync` with `timeout` 120000), and main's exit code, empty stdout and whole R3 line, `<message>` naming 120000 ms and that `cwd`. RED on main: every bin row (2 or 3 calls, the first in the process directory) and the PreToolUse and UserPromptSubmit CLI rows (2). [R1] [R2] [R3] [dod arm 3]
  - 2. Same mode: `aidlc -C <dir> hook auto` and `-C <dir> hook production-gate` on that event, one call in `<dir>`, the line naming it (RED: 2); bin on PreToolUse `Read`, one call, exit 0, no output (RED: 2); bin on Stop with no `cwd`, one call in the process directory (RED: 2); bin with `cwd` `{}`, one call there and main's exit 2 line. [R1] [R2] [R3] [dod arm 3]
  - 3. `git-prefetch-timeout.test.ts`, for each form, the early lookup timed out (`:94`, `:116`) and the `gitOut` throw (a stand-in `spawnSync` giving the `ETIMEDOUT` result, installed with `syncBuiltinESMExports` as `cli-inprocess.ts:171-172` does, restored in `finally`): two `resolveRepoIdentity(dir)` calls each throw the R1 message, git not asked; a directory outside git then resolves through git; after `resetRepoIdentityForTests`, `dir` is asked again. `:94` and `:116` are named contract changes: T0-PREFETCH-TIMEOUT asked git again. [R1] [dod arm 3]
  - 4. `hook-git-prefetch.test.ts:187` and both `:285` rows give `[1, 0]` calls, a named contract change: the lookup now runs in the event's directory. Other existing lines of both files change only in a comment or title stating the replaced retry (`git-prefetch-timeout.test.ts:1-4`, `:84`, `hook-git-prefetch.test.ts:163`). Kept unchanged: `hook-load-fail-closed`, `hook-stdin-eof`, `hook-exit-after-lookup`, `hook-cwd-fail-closed:128` (Linux), `hook-git-prefetch:184`, `:200`, `:232`, other DoD files. The bin's reader keeps `readStdin`'s three rules (reviewer-verified). [R1] [R2] [R3] [dod arm 3]
  - 5. Guard sweep in the attempt evidence, each alone, restored: the `gitOut` timeout not kept fails item 1's CLI rows; the timer settling unanswered, or the bin lookup in `process.cwd()`, the bin rows; a timeout kept as `identityFrom(cwd, undefined)`, the PreToolUse rows; one timeout for every key, item 3's other-directory rows; no clear on reset, item 3's reset rows; `settleRepoIdentity` throwing, the bin `Read` row; `failHookLoad` reading stdin again, `hook-load-fail-closed` acceptance 2. [R1] [R2] [dod arm 3]
  - 6. The docs state R4, `git diff origin/main...HEAD -U0 -- docs/` showing only `OPERATIONS.md:93`, `:439` and `ARCHITECTURE.md:14`; the changelog line states R5 (reviewer-verified). [R4] [R5] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 185
size_exception: "Owner, in session 2026-12-02: one-time approval for this card only. The candidate 4a9700ae changes 185 lines (152 added, 33 deleted) against the 150 cap; acceptance items 1 to 4 mandate the test scope and compaction does not reach 150 (Codex consult of 2026-12-01). The owner was quoted about 175; the recorded figure is the measured diff."
tdd: true
diagnosis:
  root_cause: "Only answers are kept: a `gitOut` timeout throws before `resolveRepoIdentity` caches (`paths.ts:82-84`), and the early lookup's timer settles `unanswered` (`:173`), which settlement skips (`:193`). So the lease renewal (`index.ts:638`, with a session) and the config load (`:191`) each ask git again, 120 s each, and the bin's lookup runs in `process.cwd()` (`bin/aidlc-hook.js:19`), unused for an event `cwd` elsewhere."
  same_class: "After an answer only, with their own bounds: `GitProbe` (`index.ts:703`, `:836`) and `currentActor` (`:778`, the process directory when no session variable is set)."
sweep: "Main dafc48b1. `git grep -n -E 'resolveRepoIdentity|resolveStatePaths' -- src/hooks`: seven calls (`index.ts:191` to `:815`), all with the hook's `cwd`; `prefetchRepoIdentity`: `bin/aidlc-hook.js:19` only. Stand-in git, 33 rows: with a session bin 3 calls (2 on Stop), CLI 2 (1 on Stop); without, bin 2, CLI 1."
forbid: [network, "a test that waits for the 120 s bound", "a bound other than `GIT_LOOKUP_TIMEOUT_MS`"]
non_goals:
  - "`GitProbe` calls, `currentActor`'s lookup, a bound on the whole hook process"
  - "`OPERATIONS.md:437` (pinned by `hook-git-prefetch.test.ts:355`) and Running a goal (`:101`, another lane)"
  - "issue 667 point 2 (T0-CWD-REFUSAL-TEXT, merged)"
hygiene: "R1 holds in every process, like the identity cache (`paths.ts:56-61`). DoD on main dafc48b1 (Windows, Node 22.23.1): exit 0, 116 s, 458 pass, 10 skipped. Before the first R3: `npm run check`, and `npm run build` then `npm run bench -- --check`. `hook-cwd-fail-closed.test.ts:128` runs on Linux only (CI). Budget, added plus deleted (`_TEMPLATE.md:32`), card file aside: paths.ts 34, entry.ts 5, bin 24, docs 7, tests about 80."
doc_sync: "docs/OPERATIONS.md lines 93 and 439, docs/ARCHITECTURE.md line 14"
---

# T0-HOOK-GIT-ONCE

## Deliverable
Issue 667, point 1: when git does not answer, a hook process waits one 120 s bound for the repository, not two or three.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary
### What
A hook process asks git for the repository once. When git does not exit in 120 s, every later lookup of that directory reuses the timeout.

### Why / Intent
Issue 667, point 1. Only answers were kept, so the lease renewal and the config load each asked git again. A hook then waited two or three 120 s bounds.

### How / Behaviour
`resolveRepoIdentity` keeps a timeout message for its directory and throws it again without git. The early lookup's timer keeps its timeout through `settleRepoIdentity`. `bin/aidlc-hook.js` reads the event first and starts the lookup in the event's string `cwd`, else the process directory.

### System impact
Exit codes and output of every hook entry stay as on main. Answers and failed spawns stay as on main. `bin/aidlc.js` does not change.

### Security
No new input, secret or network call. The git command stays an argv array with the same 120 s bound.

### Tests and review
`hook-git-prefetch.test.ts` checks one git call per entry and event with a stand-in git that never exits. `git-prefetch-timeout.test.ts` checks both timeout forms, another directory and the reset. R3 reviews the candidate.

### Risk
Low. A timeout is kept per directory and per process only, so the next hook process asks git again.

### Ownership
The aidlc hooks and state paths (`src/state/paths.ts`, `src/hooks/entry.ts`, `bin/aidlc-hook.js`).

### Docs
`docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` and `changelog.d/T0-HOOK-GIT-ONCE.md`.

## Attempt evidence
RED receipt `fb9a411f` (the two test files on main's code), Windows, Node 22.23.1: `node --test tests/surface/hook-git-prefetch.test.ts tests/infra/git-prefetch-timeout.test.ts` exit 1. Failing tests: `T0-HOOK-GIT-ONCE acceptance 1 and 2: when git does not exit, each hook entry asks git once, in its directory, with the output of main [R1] [R2] [R3]` (bin `production-gate` row: three calls, the first a `spawn` in the process directory before `stdin-end`, then two `spawnSync` in the event `cwd`); `T0-HOOK-GIT-PREFETCH acceptance 1 ...` and `F3 ... on both paths` (the `[1, 0]` contract change of acceptance 4: got 1 call in the process directory, expected 0 there); `T0-HOOK-GIT-ONCE acceptance 3: a synchronous lookup that times out is kept for its directory alone` (git asked again for `dir`); `acceptance 1: a git that never exits is ended at the bound, and the timeout is kept` and `acceptance 2: the default bound ...` (`Missing expected exception`: the second lookup asked git and did not throw). Raw RED summary:
```
# tests 14
# suites 1
# pass 8
# fail 6
# cancelled 0
# skipped 0
# todo 0
# duration_ms 27028.9502
```
Green, each card test file alone at 1263e858 (4a9700ae merged with origin/main b57b6c8f), raw summaries:
```
node --test tests/surface/hook-git-prefetch.test.ts (exit 0)
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 108626.3636
node --test tests/infra/git-prefetch-timeout.test.ts (exit 0)
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 4291.6192
```
`git diff --numstat $(git merge-base origin/main HEAD) HEAD -- . ':!specs/tasks/T0-HOOK-GIT-ONCE.md'` at 1263e858 (152 added, 33 deleted, 185 lines, the card's `budget` and `size_exception`):
```
15	5	bin/aidlc-hook.js
3	3	bin/hook-load-failure.js
1	0	changelog.d/T0-HOOK-GIT-ONCE.md
1	1	docs/ARCHITECTURE.md
2	2	docs/OPERATIONS.md
3	3	src/hooks/entry.ts
26	10	src/state/paths.ts
42	5	tests/infra/git-prefetch-timeout.test.ts
59	4	tests/surface/hook-git-prefetch.test.ts
```
`git diff origin/main...HEAD -U0 -- docs/` hunks: `@@ -14 +14 @@` (ARCHITECTURE.md), `@@ -93 +93 @@` and `@@ -449 +449 @@` (OPERATIONS.md; the card's `:439` moved to 449 with the 43 main commits merged).

| Item | Proof | Result |
|---|---|---|
| 1 | `hook-git-prefetch.test.ts` `T0-HOOK-GIT-ONCE acceptance 1 and 2 ...`, the three entries on PreToolUse Bash, Stop and UserPromptSubmit | RED at fb9a411f; pass |
| 2 | same test, the `-C <dir>` rows, bin PreToolUse `Read`, Stop with no `cwd`, `cwd` `{}` | RED at fb9a411f; pass |
| 3 | `git-prefetch-timeout.test.ts` `acceptance 1` (`:94` form), `acceptance 2` (`:116` form), `T0-HOOK-GIT-ONCE acceptance 3` (the `gitOut` form) | RED at fb9a411f; pass |
| 4 | `hook-git-prefetch.test.ts` `T0-HOOK-GIT-PREFETCH acceptance 1` and `F3 ... on both paths` give `[1, 0]`; the other DoD files unchanged | RED at fb9a411f; pass in the DoD |
| 5 | guard sweep below | each loosened form fails a test |
| 6 | docs hunks above; `changelog.d/T0-HOOK-GIT-ONCE.md` | checked |
| 7 | `npm run typecheck`, `npm run check:tree` in the DoD | pass |

Guard sweep (each mutation alone in a scratch worktree at 1263e858, the named file run, then restored):

| Guard | Loosened form | Failing test (first failing assertion) |
|---|---|---|
| `gitOut` timeout kept | the `timeouts.set` in `resolveRepoIdentity`'s catch removed | `T0-HOOK-GIT-ONCE acceptance 1 and 2`, CLI row `bin/aidlc.js hook auto: one lookup` |
| timer keeps its timeout | timer calls `unanswered()` | same test, bin row `bin production-gate: one lookup ...` |
| bin lookup in the event `cwd` | `prefetchRepoIdentity(process.cwd())` | same test (bin row), `T0-HOOK-GIT-PREFETCH acceptance 1`, `F3 ... on both paths` |
| timeout kept as a timeout | kept as `identityFrom(cwd, undefined)` in both places | same test, PreToolUse row `bin production-gate` (exit and output) |
| timeout per key | `[...timeouts.values()][0]` for every key | `git-prefetch-timeout.test.ts` acceptance 3 at `:103` (the other directory throws) and acceptance 1, 2 |
| clear on reset | `timeouts.clear()` removed | `git-prefetch-timeout.test.ts` acceptance 3 at `:106` (the reset row) and acceptance 1, 2 |
| `settleRepoIdentity` does not throw | `throw new Error(lookup.timeout)` in its place | `T0-HOOK-GIT-ONCE acceptance 1 and 2`, bin Stop row `bin verify-before-done: one lookup ...` in the full run; the bin `Read` row alone (R3 decision 1 repair, below): exit 2 with the block line where 0 and no output are expected, and it passes restored |
| `failHookLoad` takes the text | `JSON.parse(await readStdin())` | `hook-load-fail-closed` acceptance 2, 3 and the two-part row (unsettled top-level await) |

Raw sweep output:
```
gitOut timeout not kept (tests/surface/hook-git-prefetch.test.ts): exit 1 # pass 9 # fail 1
  not ok 2 - T0-HOOK-GIT-ONCE acceptance 1 and 2: when git does not exit, each hook entry asks git once, in its directory, with the output of main [R1] [R2] [R3]
    error: <sweep>\bin\aidlc.js hook auto: one lookup
timer settles unanswered (tests/surface/hook-git-prefetch.test.ts): exit 1 # pass 9 # fail 1
  not ok 2 - T0-HOOK-GIT-ONCE acceptance 1 and 2: when git does not exit, each hook entry asks git once, in its directory, with the output of main [R1] [R2] [R3]
    error: bin production-gate: one lookup, after stdin ended and before the entry loaded
bin lookup in process.cwd() (tests/surface/hook-git-prefetch.test.ts): exit 1 # pass 7 # fail 3
  not ok 1 - T0-HOOK-GIT-PREFETCH acceptance 1: the hook entry starts git before its modules load, in the event directory since T0-HOOK-GIT-ONCE [R1] [R2] [R3]
  not ok 2 - T0-HOOK-GIT-ONCE acceptance 1 and 2: when git does not exit, each hook entry asks git once, in its directory, with the output of main [R1] [R2] [R3]
  not ok 4 - T0-HOOK-GIT-PREFETCH F3: a lookup counts stdout and stderr together against the 1 MiB of spawnSync, and over it reads as no output, on both paths [R1] [R3]
    error: the lookup runs in the event directory (T0-HOOK-GIT-ONCE)
    error: bin production-gate: one lookup, after stdin ended and before the entry loaded
    error: mixed: the guard, prefetched in the event directory
timeout kept as identityFrom(cwd, undefined) (tests/surface/hook-git-prefetch.test.ts): exit 1 # pass 9 # fail 1
  not ok 2 - T0-HOOK-GIT-ONCE acceptance 1 and 2: when git does not exit, each hook entry asks git once, in its directory, with the output of main [R1] [R2] [R3]
    error: bin production-gate
one timeout for every key (tests/infra/git-prefetch-timeout.test.ts): exit 1 # pass 1 # fail 3
  not ok 1 - acceptance 1: a git that never exits is ended at the bound, and the timeout is kept (T0-HOOK-GIT-ONCE)
  not ok 2 - acceptance 2: the default bound is GIT_LOOKUP_TIMEOUT_MS, with the arguments and options of main
  not ok 4 - T0-HOOK-GIT-ONCE acceptance 3: a synchronous lookup that times out is kept for its directory alone
  not ok 1 - prefetchRepoIdentity bound (card T0-PREFETCH-TIMEOUT)
    acceptance 3 at assertTimeoutKept (tests/infra/git-prefetch-timeout.test.ts:103:18): 'git rev-parse --git-common-dir --show-toplevel did not exit within 120000 ms in <tmp>\aidlc-prefetch-timeout-sZGvhU'
no clear on reset (tests/infra/git-prefetch-timeout.test.ts): exit 1 # pass 1 # fail 3
  not ok 1 - acceptance 1: a git that never exits is ended at the bound, and the timeout is kept (T0-HOOK-GIT-ONCE)
  not ok 2 - acceptance 2: the default bound is GIT_LOOKUP_TIMEOUT_MS, with the arguments and options of main
  not ok 4 - T0-HOOK-GIT-ONCE acceptance 3: a synchronous lookup that times out is kept for its directory alone
  not ok 1 - prefetchRepoIdentity bound (card T0-PREFETCH-TIMEOUT)
    acceptance 3 at assertTimeoutKept (tests/infra/git-prefetch-timeout.test.ts:106:23): 'git rev-parse --git-common-dir --show-toplevel did not exit within 120000 ms in <tmp>\aidlc-prefetch-timeout-RR7JYS'
settleRepoIdentity throwing (tests/surface/hook-git-prefetch.test.ts): exit 1 # pass 9 # fail 1
  not ok 2 - T0-HOOK-GIT-ONCE acceptance 1 and 2: when git does not exit, each hook entry asks git once, in its directory, with the output of main [R1] [R2] [R3]
    error: bin verify-before-done: one lookup, after stdin ended and before the entry loaded
failHookLoad reads stdin again (tests/surface/hook-load-fail-closed.test.ts): exit 1 # pass 2 # fail 3
  not ok 2 - acceptance 2: bin/aidlc-hook.js exits 2 on a PreToolUse event when its entry module fails to load [R1]
  not ok 3 - acceptance 3: other events and other stdin exit 1 through each entry, and a command other than hook never reads stdin [R2]
  not ok 4 - a PreToolUse event that arrives in two parts 3 s apart still blocks through each entry (R3 decision 1) [R1]
```
The bin `Read` row alone (R3 decision 1, finding `required-sweep-row-unverified`), in a scratch worktree at 16aef115: a scratch copy of `hook-git-prefetch.test.ts` whose event loop and `-C` loop iterate nothing and which returns after the `Read` row, run with `--test-name-pattern "T0-HOOK-GIT-ONCE acceptance 1 and 2"`, first with the throwing-settlement mutant, then with `paths.ts` restored. The committed test is unchanged. Raw output:
```
mutant (settleRepoIdentity throws), Read row alone: exit 1
not ok 1 - T0-HOOK-GIT-ONCE acceptance 1 and 2: when git does not exit, each hook entry asks git once, in its directory, with the output of main [R1] [R2] [R3]
  error: |-
    + actual - expected
    +     2,
    -     0,
    +     '[aidlc hook] the hook could not decide; the tool call is blocked: git rev-parse --git-common-dir --show-toplevel did not exit within 120000 ms in <tmp>\\other\n'
    -     ''
# tests 1
# pass 0
# fail 1
# skipped 0
restored, Read row alone: exit 0
ok 1 - T0-HOOK-GIT-ONCE acceptance 1 and 2: when git does not exit, each hook entry asks git once, in its directory, with the output of main [R1] [R2] [R3]
# tests 1
# pass 1
# fail 0
# skipped 0
```

DoD at 41f8ee53, Windows, Node 22.23.1, exit 0, 60 s; `aidlc card attempt` reruns it on the commit that adds this paragraph. Raw summaries (check:tree, then arm 3):
```
> tsc -p tsconfig.test.json --noEmit
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3421.8086
# tests 471
# suites 19
# pass 461
# fail 0
# cancelled 0
# skipped 10
# todo 0
# duration_ms 41383.1864
```
Hygiene before the first R3, at 41f8ee53: `npm run check` exit 0, 780 s, raw summary:
```
ℹ tests 6770
ℹ suites 366
ℹ pass 6728
ℹ fail 0
ℹ cancelled 0
ℹ skipped 42
ℹ todo 0
ℹ duration_ms 775484.3827
```
`npm run build` exit 0, then `npm run bench -- --check` exit 0: `bench: every count within its ceiling (6 journeys)`.

Attempt 2 (R3 decision 1, F1 `required-sweep-row-unverified` at line 149): the repair changes this card's evidence only, no code or test. It adds the bin `Read` row run alone with the throwing-settlement mutant and restored (above), and the raw failure locations of the two `git-prefetch-timeout.test.ts` rows (`:103` other directory, `:106` reset). Other sites of the class: every other sweep row now shows the row the card names in its raw output (CLI row `hook auto`, bin rows, the PreToolUse row `bin production-gate`, `:103`, `:106`, `hook-load-fail-closed` acceptance 2). Input forms and failure paths of the repair hunks: none, as no code changes. The DoD reruns on the attempt-2 commit through `aidlc card attempt`.

Attempt 3 (ship base sync, `SHIP-BASE-SYNC-CONFLICT`): merge 7fc28a81 of origin/main 2f90032d. One conflict, `docs/ARCHITECTURE.md` line 14: this card rewrote the `prefetchRepoIdentity` clause, and main (T0-STATUS-ROWS) appended a `status.ts` sentence to the same line. Resolution: this card's line with main's appended sentence, word for word; `git diff origin/main...HEAD -U0 -- docs/` still shows hunks 14, 93 and 449 only. The code and test diff stays 152 added, 33 deleted (185). DoD at 7fc28a81, Windows, exit 0, 163 s, raw summaries (check:tree, then arm 3):
```
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 5474.5497
# tests 471
# suites 19
# pass 461
# fail 0
# cancelled 0
# skipped 10
# todo 0
# duration_ms 149996.4778
```
