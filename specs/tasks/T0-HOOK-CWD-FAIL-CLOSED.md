---
id: T0-HOOK-CWD-FAIL-CLOSED
title: "aidlc hook blocks a PreToolUse call when the read of the process directory throws, and the Setup sentence on the 120-second lookup says what a hook entry does"
status: merged
branch: T0-HOOK-CWD-FAIL-CLOSED
worktree: D:\wt\AIDLC\T0-HOOK-CWD-FAIL-CLOSED
allow_paths:
  - src/cli/main.ts
  - tests/surface/hook-cwd-fail-closed.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-HOOK-CWD-FAIL-CLOSED.md
  - specs/tasks/T0-HOOK-CWD-FAIL-CLOSED.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/hook-cwd-fail-closed.test.ts tests/surface/hook-name-fail-closed.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/hook-name.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/lease-heartbeat.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the read of the working directory in the action of `aidlc hook` (`src/cli/main.ts`), which reads the process directory only when neither `-C` nor the event's `cwd` names a directory, throws on a `PreToolUse` event, the command shall exit 2 with no stdout and one stderr line `[aidlc hook] the hook could not decide; the tool call is blocked: <message>`, the message's line breaks joined by ` | ` (the line of card T0-HOOK-ENTRY-FAIL-CLOSED), under `auto`, under a guard's name and under a name no guard has alike, since the read comes before the name is used.
  - R2. On any other event (`Stop`, `UserPromptSubmit`, stdin that is no JSON event) that throw shall reach `bin/aidlc.js` as on main, so the command exits 1 with `aidlc: <message>` on stderr.
  - R3. What does not make that read shall keep its result of main: an event whose `cwd` names a directory is decided without it; a command given `-C` exits 2 on a `PreToolUse` event with the `--cwd` refusal when the process directory is gone, because the check of `-C` reads that directory first (`src/cli/main.ts:281`); and `bin/aidlc-hook.js`, which this card does not change, blocks that event with the line of R1.
  - R4. `docs/OPERATIONS.md`, Hooks section, shall gain one paragraph, the last of the section, that states for `aidlc hook <name>` and `aidlc hook auto` (card T0-HOOK-CWD-FAIL-CLOSED, issue 660): (a) the case, a read of the process directory that throws when neither `-C` nor the event's `cwd` names a directory, as it does on Linux when that directory was removed before the command started; (b) the result on a `PreToolUse` event, exit 2, no stdout and the stderr line of R1, whatever name was given; (c) that before this card the command exited 1 and Claude Code ran the tool call; (d) that on a `Stop` or `UserPromptSubmit` event the command still exits 1 with `aidlc: <message>`; (e) that `bin/aidlc-hook.js` blocked this case before this card, with the same line.
  - R5. `docs/OPERATIONS.md`, Setup section, the paragraph that begins `Toolchain lines and the repository lookup` shall state, right after its sentence that ends `did not exit within 120000 ms in <directory>`, that a hook entry ends otherwise: (a) on a `PreToolUse` event `aidlc hook <name>`, `aidlc hook auto` and `bin/aidlc-hook.js` each exit 2 with their block line of the Hooks section, which holds that message; (b) on a `Stop` or `UserPromptSubmit` event `aidlc hook <name>` and `aidlc hook auto` exit 1 with the `aidlc: ` line; (c) on those events `bin/aidlc-hook.js` names the message on stderr and exits 0. This card changes no other sentence of the Setup section and no other paragraph of the Hooks section.
  - R6. `changelog.d/T0-HOOK-CWD-FAIL-CLOSED.md` shall state that `aidlc hook <name>` and `aidlc hook auto` exit 2 on a `PreToolUse` event when the read of the process directory throws, where they exited 1 and Claude Code ran the tool call, and that every other event keeps its result.
acceptance:
  - 1. `tests/surface/hook-cwd-fail-closed.test.ts`, new file, in process, four tests, one for each of `hook auto`, `hook production-gate`, `hook no-such-guard`, and `hook production-gate` on an event with `"cwd":null`, so each shows its own failure. `runCliInProcess` (`tests/infra/cli-inprocess.ts`) runs the command on a `PreToolUse` Bash event (`npm test`) that names no `cwd`, with `process.cwd` replaced through `mock.method` by a function that returns the real directory until `runCliInProcess` has been called and, from then until the call settles, throws an error with the message `ENOENT: no such file or directory, uv_cwd`; the helper reads the directory itself before `main` runs (`:137`), and the action reads it only after stdin has ended. Each call returns status 2, an empty stdout and the R1 line with that message and one line feed. RED on main, where each returns status 1 and `aidlc: ` with the message. [R1] [dod arm 3]
  - 2. Same file, in process. With the message `a\r\nb\rc\nd` in place of that one, `hook production-gate` returns status 2 and the R1 line whose message is `a | b | c | d`. RED on main, where the status is 1. [R1] [dod arm 3]
  - 3. Same file, through the entry, two tests, one for `node bin/aidlc.js hook auto` and one for `node bin/aidlc.js hook production-gate`. Each is started by `sh` in a directory from `tmpDir` (`tests/infra/helpers.ts`) that `sh` removes before it replaces itself with node (`cd`, `rmdir`, `exec`), with the child environment that `tests/surface/hook-entry-fail-closed.test.ts` builds (`childEnv`) and an `AIDLC_STATE_DIR` in another temporary directory, and is fed the event of item 1. It exits 2 with an empty stdout and a stderr that is the R1 line with `ENOENT: no such file or directory, uv_cwd` and one line feed. Both are skipped on Windows, which does not remove the directory of a running process, with that reason as the skip text. RED on main on Linux, where each exits 1; the Linux run the hygiene field asks for shows it. [R1] [dod arm 3]
  - 4. Same file, kept behaviour in process, passing on main too, under the replacement of item 1. `hook verify-before-done` on a `Stop` event, `hook route-new-work` on a `UserPromptSubmit` event, `hook auto` on the `Stop` event and `hook production-gate` fed stdin that is no JSON each return status 1, an empty stdout and `aidlc: ENOENT: no such file or directory, uv_cwd` with one line feed. `hook production-gate` on the event of item 1 with a `cwd` that names an existing directory returns status 0 with empty stdout and stderr, so the process directory was not read. [R2] [R3] [dod arm 3]
  - 5. Same file, kept behaviour through the entry, passing on main too, each started as in item 3 and skipped on Windows. `node bin/aidlc-hook.js` on the event of item 1 exits 2 with the R1 line. `node bin/aidlc.js hook verify-before-done` on the `Stop` event exits 1 with `aidlc: ` and the message. `node bin/aidlc.js -C <an existing directory> hook production-gate` on the event of item 1 exits 2 with an empty stdout and a stderr that starts `aidlc: --cwd `. [R2] [R3] [dod arm 3]
  - 6. The nine test files of the DoD other than the new one and `changelog-fragments.test.ts`, which hold the tests of the three hook entries, of `-C` under `hook`, of the source guard of `src/cli/main.ts` (`tests/surface/cli-cwd-paths.test.ts:761`) and of `runCliInProcess`, pass unchanged, and `git diff origin/main...HEAD --stat -- tests/` lists only the new file. [R3] [dod arm 3]
  - 7. Guard sweep in the attempt evidence, each change made alone, the new test file run, the failing tests recorded, then restored: the read put back outside any catch fails items 1 and 2, and item 3 on Linux; a block on every event fails the four status-1 rows of item 4, and the `Stop` row of item 5 on Linux; a line-break split narrowed to `\n` alone fails item 2. [R1] [R2] [dod arm 3]
  - 8. `docs/OPERATIONS.md` holds the paragraph of R4 with its five statements and the text of R5 with its three, and `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md` shows the changed Setup paragraph and the new last paragraph of the Hooks section alone; `changelog.d/T0-HOOK-CWD-FAIL-CLOSED.md` holds one line in the form of `changelog.d/README.md` that states R6 (all reviewer-verified against the diff; the measured rows the hygiene field asks for, in the attempt evidence, are the evidence for R5). [R4] [R5] [R6] [dod arm 3]
  - 9. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 140
tdd: true
diagnosis:
  root_cause: "The action of `aidlc hook` reads `g().cwd ?? event.cwd ?? process.cwd()` (`src/cli/main.ts:1737`) under no catch of its own, before it calls `renewSessionCardLeases` (`:1739`), `dispatchHook` or `runHook` (`:1740`). `process.cwd()` throws ENOENT when the process directory was removed before node started, so with no `-C` and no `cwd` in the event the throw reaches `bin/aidlc.js:28-34`, which prints `aidlc: <message>` and exits 1, and Claude Code runs the tool call on that exit code."
  same_class: "Every other read of the process directory on the three hook entries is inside a catch that blocks a `PreToolUse` event: `src/hooks/entry.ts:85` under `dispatchHook` (`:68-73`), and `:132`, the argument of the wait in `main`, whose catch rethrows on `PreToolUse` (`:133-135`) into the block of `:140-142`. `bin/aidlc-hook.js:19` is inside a try that swallows (`:17-22`), and `src/cli/main.ts:281` inside the try of the `-C` check (`:280-291`), whose refusal exits 2 under `hook` (`:277`, `:292`). `src/hooks/index.ts:881` stands before the try of `runHook` (`:883`) and is reached only by a caller that passes no `cwd`; `src/cli/main.ts:1740` always passes one, so this card leaves it. `bin/aidlc-hook.js` therefore blocks the case already, which the issue left open."
sweep: "Main at 9085a64b. The other steps of the action: `readStdin` never rejects (`src/hooks/entry.ts:111-120`), `readStdinJson` returns `{}` for text that does not parse (`src/hooks/index.ts:856-862`), `renewSessionCardLeases` swallows every throw (`:610`, `:652`), `runHook` and `dispatchHook` block their own throws on `PreToolUse` and rethrow on other events (`:890-896`, `src/hooks/entry.ts:68-73`), and the two writes of the result (`src/cli/main.ts:1741-1742`) follow the decision. `tests/surface/cli-cwd-paths.test.ts:761` parses `src/cli/main.ts` against an allowlist that holds `process.cwd()`, `process.stderr.write(s)` and `process.exit(1)` (`:777`, `:791`, `:793`); a catch written with these passes it. No test pins the paragraph at `docs/OPERATIONS.md:91` or the last paragraph of the Hooks section (`:443`): `git grep -n` in `tests/` for `which git has 120 seconds`, `a git still running then is ended`, `Before any probe, every command resolves`, `has the same 120-second bound` and `A config load that throws under` finds nothing, and only the Sessions section has a size limit (`tests/surface/prose.test.ts:349`). `docs/ARCHITECTURE.md` states neither behaviour (`:46` names the entries only)."
forbid: [network, changing a guard's decision, changing the Stop or UserPromptSubmit result]
non_goals:
  - "an event whose `cwd` is not a string: `runHook` and `dispatchHook` block it on `PreToolUse` as on main (cards T0-HOOK-NAME-FAIL-CLOSED and T0-HOOK-ENTRY-FAIL-CLOSED), and their test files in the DoD pin it"
  - "the text of the `--cwd` refusal in the case of R3, which names the `-C` directory as missing although the process directory is the one that is gone; acceptance 5 pins its exit code and its first words only"
  - "how often a hook process asks git when git does not answer, and so how long it waits (121 s to 361 s in the measured rows); R5 states exit codes and lines only"
  - "a change to `bin/aidlc-hook.js`, `src/hooks/` or the block line, and a failed write of the result to stdout or stderr"
hygiene: "Issue 660, both points, left by card T0-HOOK-NAME-FAIL-CLOSED (PR 658). Point 1 was reproduced on WSL Ubuntu 24.04 with Node 24.3.0 and git 2.43.0 on main at b3498907, whose `src/` and `bin/` equal 9085a64b on these paths: started in a directory removed before node starts and fed a `PreToolUse` event that names no `cwd`, `node bin/aidlc.js hook production-gate`, `hook auto` and `hook nope` exit 1 with `aidlc: ENOENT: no such file or directory, uv_cwd`, `node bin/aidlc-hook.js` exits 2 with the line of R1, and the rows of acceptance 5 hold; Node 22.17.0 prints the same message. Node keeps the first answer of `process.cwd()`, so a directory removed under a running node process throws nothing: it must be gone before node starts. On Windows `rmdir` and `rename` of the directory of a running process fail with EBUSY (Node 22.23.1), so acceptance 3 and 5 cannot run there. A prototype on a copy of main (11 changed lines of `src/cli/main.ts`, a test file of 14 tests) gave on Windows 4 failing, 5 passing and 5 skipped tests before the change and 9 passing and 5 skipped after it, and on WSL 6 failing of 14 before and 14 passing after; the hook test files of the DoD and `npm run check:tree` passed on it. Two runs before the first review, each written into the `## Attempt evidence` section of this card with the commit and the tool versions. First, the new test file on Linux at the RED commit and at the candidate: WSL Ubuntu 24.04 has Node 24.3.0 at `~/.nvm/versions/node/v24.3.0/bin/node` and git 2.43.0, which are not the CI versions, and the evidence says so. Second, the nine rows R5 rests on, measured on the candidate on WSL with a stand-in `git` first on PATH that sleeps, an event that names its `cwd` and `AIDLC_STATE_DIR` set; started together they end within about 4 minutes. On main they were, for `aidlc hook <name>`, `aidlc hook auto` and `bin/aidlc-hook.js` in that order: exit 2, 2 and 2 on `PreToolUse` after 123, 122 and 240 s; exit 1, 1 and 0 on `Stop` after 122, 122 and 240 s; exit 1, 1 and 0 on `UserPromptSubmit` after 121, 121 and 240 s; each with the line R5 names. Without `AIDLC_STATE_DIR` the three `PreToolUse` rows took 243, 243 and 361 s. The new test file moves every later file of `tests/surface/` one place in the sorted list the Windows CI job splits into four shards."
doc_sync: none
---

# T0-HOOK-CWD-FAIL-CLOSED

## Deliverable
Issue 660, both points. Point 1: `aidlc hook <name>` and `aidlc hook auto` block a `PreToolUse` call, exit 2, when neither `-C` nor the event names a directory and the read of the process directory throws; every other event and `bin/aidlc-hook.js` keep their results. Point 2: the Setup paragraph on the 120-second repository lookup says what each hook entry exits with.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/hook-cwd-fail-closed.test.ts tests/surface/hook-name-fail-closed.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/hook-name.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/lease-heartbeat.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
`aidlc hook <name>` and `aidlc hook auto` now block a PreToolUse event when the read of the process directory throws. The Setup section now says what each hook entry exits with when the repository lookup times out.

### Why / Intent
Issue 660, both points. Before this change the throw reached `bin/aidlc.js`, which exited 1, and Claude Code ran the tool call.

### How / Behaviour
The action of `aidlc hook` reads the directory inside a `try`. On PreToolUse the catch prints the block line and exits 2; on every other event it rethrows, so the command exits 1 as on main.

### System impact
Only `aidlc hook` changes, and only when neither `-C` nor the event names a directory and the read throws. `bin/aidlc-hook.js` already blocked this case and does not change.

### Security
The change closes a fail-open path in two hook entries. A process started in a removed directory can no longer let a tool call through.

### Tests and review
The new file `tests/surface/hook-cwd-fail-closed.test.ts` has 15 tests, ten in process and five through the entries on Linux. The Linux tests are skipped on Windows, so this card records Linux runs from WSL.

### Risk
Low. The diff in `src/cli/main.ts` puts one statement into a `try` and adds a catch of seven lines.

### Ownership
The CLI module owns this change. Card T0-HOOK-CWD-FAIL-CLOSED is the record.

### Docs
`docs/OPERATIONS.md` gets one new last paragraph in the Hooks section and three statements in one Setup paragraph. `changelog.d/T0-HOOK-CWD-FAIL-CLOSED.md` records the change.

## Attempt evidence

Attempt 1, base 38d5a9c8 (merge base with origin/main). RED commit f9d1d454 adds the test file alone. Windows (Node 22.23.1) on the base source: tests 1 to 5 fail, 6 to 12 pass where not skipped (15 tests, 5 pass, 5 fail, 5 skipped). Linux on the base source: tests 1 to 7 fail, 8 to 15 pass (15 tests, 8 pass, 7 fail). Each test is a separate `test()` call, so each RED case fails on its own.

Linux runs: WSL Ubuntu 24.04.2 LTS, Node 24.3.0, git 2.43.0, which are not the CI versions. Script: `node --test --test-reporter=tap tests/surface/hook-cwd-fail-closed.test.ts` in `/mnt/d/wt/AIDLC/T0-HOOK-CWD-FAIL-CLOSED`. WSL git cannot read this Windows worktree, so each run names the sha256 of `src/cli/main.ts`: `4b44be6d1402` is the base file (unchanged at f9d1d454), `910fc7cbebe8` is the candidate file.

| Run | Source | Result |
|---|---|---|
| Linux RED | f9d1d454, `src/cli/main.ts` 4b44be6d1402 | exit 1; tests 15, pass 8, fail 7. Tests 1 to 7 fail with `status: 1` and `aidlc: ENOENT: no such file or directory, uv_cwd` (test 5: `aidlc: a \| b \| c \| d`) where status 2 and the block line were expected. Tests 8 to 15 pass. |
| Linux GREEN | candidate, `src/cli/main.ts` 910fc7cbebe8 | exit 0; tests 15, pass 15, fail 0, skipped 0. |
| Windows GREEN | candidate | tests 15, pass 10, fail 0, skipped 5 (acceptance 3 and 5, skip text `Windows does not remove the directory of a running process`). |

| Item | Proof | Result |
|---|---|---|
| 1 | `hook-cwd-fail-closed.test.ts`, four tests `acceptance 1: ...` (`hook auto`, `hook production-gate`, `hook no-such-guard`, `hook production-gate` with `"cwd":null`), in process through `runCliInProcess`, `process.cwd` replaced by `mock.method` | Base: each fails, status 1 and `aidlc: ENOENT: no such file or directory, uv_cwd`. Candidate: 4 pass on Windows and Linux. |
| 2 | Same file, `acceptance 2: the block line joins each kind of line break ...`, message `a\r\nb\rc\nd` | Base: fails, status 1. Candidate: pass, line ends `a \| b \| c \| d`. |
| 3 | Same file, two tests `acceptance 3: node bin/aidlc.js hook auto / production-gate started in a removed directory ...`, `sh -c 'cd "$1" && rmdir "$1" && shift && exec "$@"'` | Windows: skipped. Linux base: both fail, status 1. Linux candidate: both pass. |
| 4 | Same file, five tests `acceptance 4: ...` (verify-before-done on Stop, route-new-work on UserPromptSubmit, auto on Stop, production-gate on stdin that is no JSON, production-gate with a named `cwd`) | Base: all five pass on Windows and Linux. Candidate: all five pass. |
| 5 | Same file, three tests `acceptance 5: ...` (`bin/aidlc-hook.js`, `hook verify-before-done` on Stop, `-C <dir> hook production-gate`) | Windows: skipped. Linux base: all three pass. Linux candidate: all three pass. |
| 6 | The DoD runs the nine other hook and CLI test files unchanged. `git diff origin/main...HEAD --stat -- tests/` lists only `tests/surface/hook-cwd-fail-closed.test.ts` (146 insertions). `git diff origin/main...HEAD -U0 -- tests/` has one hunk, `@@ -0,0 +1,146 @@` from `/dev/null` to the new file, so no existing line changed. `tests/surface/cli-cwd-paths.test.ts` run with the new file on the candidate: 40 tests, 32 pass, 0 fail, 8 skipped. | Pass. |
| 7 | Guard sweep, each change made alone, the new test file run on Windows and on Linux, then `src/cli/main.ts` restored (`cmp` equal) | See the sweep rows below. |
| 8 | `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md` has two hunks: `@@ -91 +91 @@`, the Setup paragraph with the text of R5 after the sentence that ends `did not exit within 120000 ms in <directory>`, and `@@ -444,0 +445,2 @@`, a blank line and the new last paragraph of the Hooks section with statements (a) to (e) of R4. `changelog.d/T0-HOOK-CWD-FAIL-CLOSED.md` holds one line; `changelog-fragments.test.ts` runs in the DoD. R5 rows measured below. | Pass (reviewer to verify against the diff). |
| 9 | `npm run typecheck` and `npm run check:tree`, arms 1 and 2 of the DoD | Pass (DoD output below). |

Guard sweep (item 7):

| Guard | Loosened form | Result |
|---|---|---|
| The read of the directory inside the `try` | `const read = g().cwd ?? event.cwd ?? process.cwd();` before the `try`, `cwd = read;` inside it | Windows: tests 1 to 5 fail (5 pass, 5 fail, 5 skipped). Linux: tests 1 to 7 fail (8 pass, 7 fail). |
| `if (event.hook_event_name !== 'PreToolUse') throw err;` | line removed, so every event blocks | Windows: tests 8 to 11 fail (6 pass, 4 fail, 5 skipped). Linux: tests 8 to 11 and 14 fail (10 pass, 5 fail). |
| `split(/\r\n\|\r\|\n/)` | `split(/\n/)` | Windows: test 5 fails (9 pass, 1 fail, 5 skipped). |
| `err instanceof Error ? err.message : String(err)` | `(err as Error).message` | equivalent: `process.cwd()` throws only `Error` objects (a libuv `SystemError`), so no input of the read reaches the `String(err)` arm. |

R5 measured rows: on the candidate (`src/cli/main.ts` 910fc7cbebe8), WSL Ubuntu 24.04.2 LTS, Node 24.3.0, git 2.43.0 (not the CI versions). A stand-in `git` that runs `exec sleep 601` is first on PATH, each event names its `cwd`, `AIDLC_STATE_DIR` is set, and the nine runs start together, each under `timeout 540`. After the runs no `sleep 601` process was left. `<dir>` is `/tmp/tmp.mvBDHCipmE/cwd`, and `<lookup>` is `git rev-parse --git-common-dir --show-toplevel did not exit within 120000 ms in <dir>`.

| Event | Entry | Exit | Elapsed | stdout | stderr |
|---|---|---|---|---|---|
| PreToolUse | `aidlc hook production-gate` | 2 | 122 s | empty | `[aidlc hook] production-gate could not decide; the tool call is blocked: <lookup>` |
| PreToolUse | `aidlc hook auto` | 2 | 123 s | empty | `[aidlc hook] the hook could not decide; the tool call is blocked: <lookup>` |
| PreToolUse | `bin/aidlc-hook.js` | 2 | 240 s | empty | `[aidlc hook] the hook could not decide; the tool call is blocked: <lookup>` |
| Stop | `aidlc hook verify-before-done` | 1 | 122 s | empty | `aidlc: <lookup>` |
| Stop | `aidlc hook auto` | 1 | 123 s | empty | `aidlc: <lookup>` |
| Stop | `bin/aidlc-hook.js` | 0 | 240 s | empty | `[aidlc hook] <lookup>` |
| UserPromptSubmit | `aidlc hook route-new-work` | 1 | 122 s | empty | `aidlc: <lookup>` |
| UserPromptSubmit | `aidlc hook auto` | 1 | 122 s | empty | `aidlc: <lookup>` |
| UserPromptSubmit | `bin/aidlc-hook.js` | 0 | 240 s | empty | `[aidlc hook] <lookup>` |
