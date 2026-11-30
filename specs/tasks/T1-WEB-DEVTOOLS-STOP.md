---
id: T1-WEB-DEVTOOLS-STOP
title: "stopSession runs the stop of the tool under the session lock without a registry check, sends no signal to a pid it watches, and keeps the record while a pid of the session is listed or the stop is unsure"
status: merged
branch: T1-WEB-DEVTOOLS-STOP
worktree: D:\wt\AIDLC\T1-WEB-DEVTOOLS-STOP
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web-devtools.ts
  - tests/infra/web-devtools-stop.test.ts
  - changelog.d/T1-WEB-DEVTOOLS-STOP.md
  - specs/tasks/T1-WEB-DEVTOOLS-STOP.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R20. WHEN `aidlc web devtools stop <session>` runs, the adapter shall stop the daemon of the session with the stop of the tool and without a registry check, send no signal to a pid it watches, remove the ownership record only when the tool reports no daemon of the session and a process listing shows no pid of the session, and print the pids.
  - R31. IF the adapter cannot read the status of the tool, cannot list the processes, cannot write a pid of the session to the ownership record, or still lists a pid of the session at the bound, THEN the stop shall keep the ownership record, name the pids still listed and exit with class `daemon-unreachable`.
acceptance:
  - 1. `tests/infra/web-devtools-stop.test.ts`, new file, with a runner in which every npm call fails: `stopSession` makes no npm call, runs the stop of the tool once, removes the record when `status` then says that no daemon runs and the listing shows no pid of the set, and returns the pids it watched. RED on main: the export `stopSession` is missing. [R20]
  - 2. No signal to a watched pid: a browser pid that is still listed at the bound gets no signal; the stop ends with class `daemon-unreachable`, the detail names that pid, and the record stays and holds it. With a scripted runner and `process.kill` replaced by a recorder for the tests of the file, nothing is recorded, the runner sees no command other than the tool (`status`, `stop`) and the process listing, and `src/delivery/web-devtools.ts` holds no call of `process.kill` or `killProcessTree`. The runner still ends a command it started when that command passes its bound (T1-WEB-RUN-BIN). [R20] [R31]
  - 3. A record without a daemon pid (a start that never completed) whose `status` names a running daemon of the session: that pid and its descendants are in the record before the stop of the tool runs, and the record is removed when they are no longer listed. With an identity from the caller (the record as first written, and pids): the set holds the pids of the record and of the identity together, and when no record exists the stop writes one from the identity, with the pids, before the stop of the tool runs. [R20]
  - 4. A record whose `status` says that no daemon runs: the stop of the tool is not run, and the record is removed only when no pid of the set, the recorded browsers included, is listed and nothing was unsure; the result says that the daemon had ended. A recorded browser that is still listed keeps the record. [R20] [R31]
  - 5. A record whose daemon pid is no longer listed while `status` names another running daemon of the session (the tool replaced it): the replacement and its descendants join the set and the record, and the record is removed when the stop of the tool has run and they are no longer listed. `status` is read again directly after the stop of the tool, whatever is still listed, and after each listing that shows no pid of the set; a daemon it then names joins the set and the record, and still listed at the bound it gives class `daemon-unreachable` and the record stays. [R20] [R31]
  - 6. A `status` that fails, cannot be parsed or names a socket without the session id, before the stop of the tool or after it: the stop of the tool runs once in each case, the stop ends with class `daemon-unreachable` and the record stays, also when no pid of the set is listed afterwards. [R31]
  - 7. The set grows in every listing that succeeds: every process whose parent pid is in the set joins, until no row adds one, whatever the order of the rows, whether or not the parent has a row and whether or not the row has a start time. A browser that first appears after the stop of the tool, under a daemon that is no longer listed, joins the set and the record and keeps the record while it is listed. [R31]
  - 8. A start time decides nothing: a listed pid of the set keeps the record whether its row has an earlier start than the record holds, a later one, the same one or none. The pid of the current process, pid 0 and pid 1 never join the set and are never followed as a parent. [R31]
  - 9. Every pid that joins the set is in the `browsers` of the record, with no start time, before the stop of the tool runs or, for a pid that joins later, before the next listing. A record write that fails before the stop of the tool: that stop does not run and the class is `daemon-unreachable`. A record write that fails later: class `daemon-unreachable` and the record stays. In both cases the detail names every pid of the set that is not in the record and says that a later stop cannot find those. A second `stopSession`, after a first one that ended with `daemon-unreachable`, watches every pid the first one wrote, also one whose parent is no longer listed. [R31]
  - 10. A process listing that fails (the probe answers `unknown: ...`) at any point of the stop ends with class `daemon-unreachable` and keeps the record, also when a later listing shows no pid of the set. [R31]
  - 11. The bound of the watch is counted on the injected monotonic clock: with the wall clock set forward and set back during the watch, the stop watches for 15000 ms of the monotonic clock. Each `status` call and each delay is capped by what is left of the bound, and a listing or a `status` that returns after the bound confirms nothing: the record stays and the class is `daemon-unreachable`. [R31]
  - 12. Two concurrent `stopSession` calls of one session: the runner calls of the second start after those of the first end, and the second finds no record. A record that holds another session id than the one asked for: no call of the tool, nothing written, and an error. No error of the stop holds text of the record file or of the output of the tool. [R20]
depends_on: [T1-WEB-DEVTOOLS-START]
budget: 150
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "the cleanup of a start or a run that fails (T1-WEB-DEVTOOLS-GUARD)"
  - "running a tool (T1-WEB-DEVTOOLS-RUN)"
  - "the printed lines of the CLI (T1-WEB-DEVTOOLS-CLI)"
  - "an idle bound"
  - "ending a watched process by a signal: the stop watches and reports (owner decision of 2026-11-30)"
  - "finding a process that lost its parent link before a listing showed it"
  - "telling a process that took a pid of the set from the recorded one: such a pid keeps the record until that process ends"
hygiene: "Main at c56da31c. Plus the cards before it. Amended on the decision of the owner of 2026-11-30 in the session (\"Never signal, report leftovers\"), which the coordinator and Codex agreed on in two rounds after three R3 blocks of this card (F1 to F14): the stop watches and reports, and a start time decides nothing in it. The amended text was reviewed by Codex before the run continued (round 7 of the card review, 7 must findings, all applied). `src/probes/processes.ts`: `listProcesses` gives `ProcessRow` (pid, ppid, `startMs` or null) or a string `unknown: <reason>`, never rejects, and takes no bound from its caller, which is why a listing that returns after the bound confirms nothing. Upstream `client.js:159-205` (`stopDaemon`) ends only the daemon and waits 10000 ms for it. The browser is a descendant of the daemon while the daemon lives; on Linux it gets another parent when the daemon ends first, so a browser that no listing showed under its parent is not found, and on Windows a row keeps the pid of a parent that has ended. The set is a list of pids to watch and can hold a process that took a recorded pid, so the detail of a failure and the record are never a permission to end those pids: the skill and the documents tell a person to check each one first (T1-WEB-SKILL-DEVTOOLS, T1-WEB-DOCS). A kept record says that the stop could not confirm; it does not say that no process is left. The runner ends the command it started when that command passes its bound (T1-WEB-RUN-BIN, unchanged); that command is the command line of the tool, not a watched pid. Measured on 2026-11-29 and 2026-11-30 on the coordinator machine (Windows 11, Chrome 158, `chrome-devtools-mcp` 1.14.0): `start` with the fixed settings exits 0 in about 2 s and prints its notices on standard error; `status` then prints `chrome-devtools-mcp daemon is running.`, a line `pid=<n> socket=<path that holds the session id> start-date=<ISO time> version=1.14.0`, and a line `args=[--viaCli, --headless, --isolated, --allowed-url-pattern=*://localhost:*/*, --allowed-url-pattern=*://127.0.0.1:*/*, --no-performance-crux, --no-usage-statistics, --filesystem-root=<worktree>, --filesystem-root=<capture directory>]` written as a JSON array of strings: `--workspace <dir>` is reported as `--filesystem-root=<dir>`, `--allowedUrlPattern <p>` as `--allowed-url-pattern=<p>`, and the session id is not in the array (the daemon gets it through its environment, `daemon/client.js:97`). No browser process exists until the first tool call; after it seven chrome.exe processes are descendants of the daemon pid. `stop` ended the daemon and all seven within 2 s; `status` then prints `chrome-devtools-mcp daemon is not running.` A daemon the upstream CLI starts itself on a tool call reports the one-entry array `--viaCli`. try/catch: a failure of the `stop` command of the tool is not an outcome by itself, since the watch decides, and the detail of a `daemon-unreachable` names it; a `status`, a listing or a record write that fails makes the stop unsure and is never swallowed; the lock release swallows only its own failure. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run. Second and third pass of that review on 2026-11-30 (6 more must findings on the DevTools cards, then 1 on the probe address, all applied) before this card started."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-STOP

## Deliverable
`stopSession(deps, sessionId)` in `src/delivery/web-devtools.ts`, and `stopLocked`, the same steps for a caller that already holds the session lock and hands over the identity of the session it holds in memory.

## Design
- `stopSession` takes the session lock (`recordLock` on `<state>/web/devtools/<session id>.op.json`, wait 180000 ms) and calls `stopLocked`; T1-WEB-DEVTOOLS-GUARD and T1-WEB-DEVTOOLS-RUN call `stopLocked` while they hold the lock, with their identity: the record as `startSession` first wrote it and the pids they learned. The record must hold the session id that was asked for.
- The set is a list of pids to watch, not a proof of ownership: the daemon pid and the browser pids of the record and of the identity, together; the pid `status --sessionId <id>` reports when its socket holds the session id; and, in every listing that succeeds, every process whose parent pid is in the set, added until no row adds one. The pid of the current process, pid 0 and pid 1 never join and are never followed as a parent: a recorded pid that equals the current process was taken by this command, so the recorded process has ended. A start time decides nothing.
- Steps: read the record, or write it from the identity when none exists; read `status` and take one listing; write every pid of the set that the record lacks to its `browsers`, with no start time; when `status` named a running daemon or could not be read, run `stop --sessionId <id>` once through `runBin` with the version of the record (the install is in the cache; no `selectVersion` call), bound 15000 ms, and when `status` said that no daemon runs do not run it; read `status` again directly after that stop; then list every 100 ms, add what joins and write it before the next listing, and read `status` again each time a listing shows no pid of the set.
- The watch lasts at most 15000 ms on a monotonic clock: each `status` call and each delay is capped by what is left, and a listing or a `status` that returns after the bound confirms nothing.
- The record is removed only when the last listing succeeded and showed no pid of the set, a `status` read after it said that no daemon runs, both returned inside the bound, and nothing in the call was unsure. The result holds the daemon pids and the browser pids of the set and says whether the daemon had ended before the call. It holds no killed pids: the stop sends no signal to a pid it watches.
- Unsure, for the rest of the call: a `status` that fails, cannot be parsed or names a socket without the session id; a listing that fails; a record write that fails. A record write that fails before the stop of the tool ends the call before that stop runs. Unsure, or a pid still listed at the bound: class `daemon-unreachable`, a detail that names the pids still listed, the pids of the set that are not in the record, and what was unsure, and that holds no text of the tool or of the record; the record stays.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary
### What
Adds `stopSession` and `stopLocked` to `src/delivery/web-devtools.ts`, on the owner's decision of 2026-11-30: "Never signal, report leftovers". They run the stop of the tool, watch the process listing and keep the record while anything is left.

### Why / Intent
R20 and R31 of spec web-platform-tools, as the owner amended them. A stop must work offline and must never end a process it cannot tell apart from another.

### How / Behaviour
The stop writes every pid of the session to the record, runs the tool's `stop`, then lists every 100 ms for up to 15000 ms. Every pid it sees is written before the call ends. It removes the record only when a listing shows no pid and `status` then says no daemon runs.

### System impact
One adapter module gains `stopSession`, `stopLocked`, `ownsSocket` and their types. No command reaches a user before T1-WEB-DEVTOOLS-CLI.

### Security
The stop sends no signal to any process it watches. A start time decides nothing, so a clock change or a reused pid can only keep a record, never remove it.

### Tests and review
`tests/infra/web-devtools-stop.test.ts` is rewritten for the amended card, with tests named by acceptance item. A recorder replaces `process.kill` for the whole file and records nothing. Each failure test observes the failure itself.

### Risk
The stop ends no watched process: a person ends what it names. A process that lost its parent link before a listing showed it is not found. A process that took a pid of the session keeps the record until it ends. A kept record means "could not confirm", not "no process left".

### Ownership
The web-platform-tools goal owns this module. T1-WEB-DEVTOOLS-GUARD and T1-WEB-DEVTOOLS-RUN call `stopLocked` with their identity.

### Docs
For T1-WEB-DOCS and T1-WEB-SKILL-DEVTOOLS: "A stop that fails names the pids it still lists. Check each named pid before you end it, then run the stop again." "A kept record means the stop could not confirm the end; it does not prove that a process is left."

## Attempt evidence
Attempt 6, on the amended card (revision 1, main at a8837137, merged into the branch as 2b96f88d).

RED: commit e5f351ab, the new test file alone, against the code of a2535bbf. 49 of 83 tests fail. The old code needs a start time to identify a pid, so a stop with a live daemon ends unsure (`1: with every npm call failing, stopSession makes no npm call` fails with "could not confirm by pid and start time"). It calls `process.kill`: the recorder caught signals and `no test of this file recorded a signal` fails. The source holds `process.kill(`. It runs the tool's `stop` when `status` says no daemon runs. It writes no pid without a start time, and reads no monotonic clock.

### The steps as built (Design bullet 3, in order)
1. `stopLocked` checks the identity (the record against its schema, the pids positive safe integers; else `internal`), reads the record through `readRecord` (fixed text on any failure; a record that names another session is `internal`), and when none exists writes one from the identity, with the pids. A failed write ends the call as `daemon-unreachable`.
2. It reads `status` (its own bound, 15000 ms) and takes one listing; every row whose parent pid is in the set joins.
3. It writes every pid of the set that the record lacks to `browsers`, with `startMs: null`. A failed write ends the call before the tool's `stop`.
4. When `status` named a running daemon or could not be read, it runs `stop --sessionId <id>` once through `runBin` with the record's bin file (bound 15000 ms); when `status` said that no daemon runs, it does not.
5. The watch starts: 15000 ms on the monotonic clock. When the tool's `stop` ran, `status` is read again at once, capped by what is left.
6. Every 100 ms (each delay capped by what is left) it lists, grows the set, writes what joined before the next listing, and after each listing that shows no pid of the set reads `status`, capped.
7. When that `status` says that no daemon runs, both inside the bound, and nothing was unsure, the record is removed and the pids are returned. Otherwise, at the bound or when `status` says no daemon runs on an unsure call, it throws `daemon-unreachable` with the record kept.

Readings where the card leaves room, each taken so that less is concluded and less is written:
- The watch's bound starts after the tool's `stop` returns (or after step 3 when it does not run). The first `status` comes before the watch and has its own bound. Design bullet 4 names "each `status` call" of the watch.
- A `status` socket is checked with `ownsSocket`: the exact directory names of the session and user. The card says "a socket that holds the session id". `ownsSocket` is stricter: a socket of the session id under another user name makes the call unsure instead of adding the pid. It keeps the record in more cases, never fewer.
- `stopSession` with no record ends with `refused` ("the second finds no record", item 12).

### Clocks
| Read | Clock | Why |
|---|---|---|
| the watch's start, what is left, each cap, "returned after the bound" | `StopDeps.monotonic` (default `performance.now()`) | a monotonic clock does not move when the wall clock is set (sleep, resume, WSL); the bound must be 15000 ms of real time |
| the time passed to the default `listProcesses` | `now` (wall) | it only dates the rows' start times, which the stop does not read |
| the session lock in `recordLock` | `now` (wall) | outside this card (web.ts) |

### The detail
Fixed words and numbers only: the head, what was unsure (`status`, `listing`, `record write`), "a listing or status returned past the bound", "the stop of the tool failed", then `still listed (N): ...` and `not in the record, a later stop cannot find them (M): ...`. Every pid of both lists is named, in ascending order, with no cap (attempt 7, F18). How a long line prints is the CLI's question. Tests: `2: the detail names every pid still listed ...`, `9: a write failure names every pid not in the record ...`.

### Acceptance, sentence by sentence
| Item | Sentence | Code | Test |
|---|---|---|---|
| 1 | new file, runner with failing npm: no npm call | no npm in the stop path | `1: with every npm call failing, stopSession makes no npm call` |
| 1 | runs the stop of the tool once | step 4 | `1: stopSession runs the stop of the tool once` |
| 1 | removes the record when `status` then says no daemon runs and the listing shows no pid | step 7 | `1: the record is removed when status then says ...` |
| 1 | returns the pids it watched | `StopResult` | `1: stopSession returns the pids it watched` |
| 1 | RED on main: `stopSession` missing | attempt 1 RED a73fc7e3 | (history) |
| 2 | a browser listed at the bound gets no signal; `daemon-unreachable`; detail names it; record stays and holds it | no signal anywhere; step 7 | `2: a browser pid still listed at the bound ...` |
| 2 | with `process.kill` replaced by a recorder nothing is recorded | no `process.kill` | `2: nothing is recorded by process.kill when ...`, `no test of this file recorded a signal` |
| 2 | the runner sees only the tool (`status`, `stop`) and the listing | default listing on `platform` | `2: the runner sees no command other than ...` |
| 2 | the source holds no `process.kill` or `killProcessTree` | none | `2: src/delivery/web-devtools.ts holds no call ...` |
| 2 | the runner still ends a command past its bound (T1-WEB-RUN-BIN) | the tool's `stop` gets `timeoutMs` 15000 | `2: the stop of the tool reaches the runner with its bound of 15000 ms ...` |
| 3 | record without a daemon pid, `status` names a daemon: it and its descendants are in the record before the tool's stop | steps 2 and 3 | `3: a record without a daemon pid whose status names ...` |
| 3 | the record is removed when they are no longer listed | step 7 | `3: a record without a daemon pid: the record is removed ...` |
| 3 | with an identity the set holds the pids of record and identity together | `join` of both | `3: with an identity from the caller ...` |
| 3 | with no record the stop writes one from the identity, with the pids, before the tool's stop | step 1 | `3: with an identity and no record ...` |
| 4 | `status` says no daemon runs: the tool's stop is not run | step 4 | `4: a record whose status says that no daemon runs: ...` |
| 4 | removed only when no pid of the set, recorded browsers included, is listed and nothing was unsure; the result says the daemon had ended | step 7, `daemonEnded` | `4: the record is removed when ...`, `4: with status saying that no daemon runs, an unsure listing ...` |
| 4 | a recorded browser still listed keeps the record | step 7 | `4: a recorded browser that is still listed keeps the record` |
| 5 | the replacement and its descendants join the set and the record | `status` joins, write | `5: a replacement named by status ...`, `5: a replacement that reports only --viaCli ...` |
| 5 | removed when the tool's stop has run and they are no longer listed | step 7 | `5: the record is removed when the stop of the tool has run ...` |
| 5 | `status` is read again directly after the tool's stop, whatever is listed | step 5 | `5: status is read again directly after ...` |
| 5 | and after each listing that shows no pid of the set | step 6 | `5: status is read again after each listing ...` |
| 5 | a daemon it then names joins the set and the record | `status` joins, write before the next listing | `5: a daemon named by status after the stop ...`, `5: a daemon named by status after a listing ...`, `9: a daemon named by status after a listing ... before the next listing` |
| 5 | still listed at the bound: `daemon-unreachable`, the record stays | step 7 | `5: ... still listed at the bound gives daemon-unreachable ...` |
| 6 | `status` fails, unparsable, foreign socket, before or after the stop: the tool's stop runs once; `daemon-unreachable`; record stays although nothing is listed | unsure is sticky | nine `6: ...` tests, `6: a status that exits 0 with a signal ...`, `6: a status whose lines are on standard error only ...` |
| 7 | the set grows in every listing that succeeds, to a fixed point, any row order, with or without a parent row or a start time | `watch` | the `7:` order, parent, start-time, cycle and size tests |
| 7 | a browser first after the tool's stop under a gone daemon joins the set and the record and keeps the record while listed | `watch` and write | `7: a browser that first appears after the stop of the tool ...` |
| 8 | a listed pid keeps the record whether its start is earlier, later, the same or none | no start time read | the four `8: a listed pid of the set whose row has ...` tests and their four removal pairs |
| 8 | the current process, 0 and 1 never join and are never followed | `never` in `join` and in the walk | `8: the current process, pid 0 and pid 1 never join ...`, `8: a status that names the current process ...`, `8: a recorded daemon pid that equals the current process ...` |
| 9 | every pid that joins is in `browsers`, no start time, before the tool's stop, or before the next listing | step 3, step 6 | `9: every pid that joins the set is in the browsers ...`, `9: a pid that joins later is in the record before the next listing` |
| 9 | a write that fails before the tool's stop: it does not run; `daemon-unreachable` | step 3 | `9: a record write that fails before the stop of the tool ...`, `9: a write of the record from an identity that fails ...` (two) |
| 9 | a write that fails later: `daemon-unreachable`, the record stays | unsure is sticky | `9: a record write that fails later ...` (two) |
| 9 | in both cases the detail names every pid not in the record and says a later stop cannot find those | `fail` | the two `9: a write that fails ... the detail names ...` tests |
| 9 | a second stop watches every pid the first wrote, also one whose parent is gone | the record's `browsers` join | `9: a second stopSession after one that ended daemon-unreachable ...`, `9: after a write that failed before the stop of the tool ...` |
| 10 | a listing that fails at any point: `daemon-unreachable`, the record kept, also when a later listing shows no pid | unsure is sticky | `10: a process listing that fails at the first listing ...`, `10: ... during the watch ...`, the two row-form tests |
| 11 | the bound counts on the injected monotonic clock; wall clock forward and back: 15000 ms of the monotonic clock | `monotonic` | `11: with the wall clock set forward ...`, `11: ... set back ...` |
| 11 | each `status` call and each delay is capped by what is left | `capped`, the delay | `11: a status call is capped ...`, `11: with less than 1 ms ...`, `11: each delay is capped ...` |
| 11 | a listing or a `status` that returns after the bound confirms nothing | `late` | `11: a listing that returns after the bound ...`, `11: a status that returns after the bound ...` |
| 12 | two concurrent stops: the second's runner calls start after the first's end; the second finds no record | `recordLock` | `12: two concurrent stopSession calls ...` |
| 12 | a record with another session id: no call of the tool, nothing written, an error | `readRecord` | `12: a record that holds another session id ...`, `F7: ...` |
| 12 | no error holds text of the record file or of the tool | fixed text | `12: no error of the stop holds text of the record file`, `12: ... of the output of the tool` |

Design bullets: 1 (lock, identity, session id) is `stopSession`, `stopLocked` and `readRecord`. 2 (the set, never, a start time decides nothing) is `join` and `watch`. 3 (steps) is the list above. 4 (bound) is `monotonic`, `capped` and `late`. 5 (removal, result, no killed pids) is step 7 and `StopResult`. 6 (unsure, detail) is `unsure`, `fail` and `detail`. Each has tests in the table.

Non-goals:
- The cleanup of a failed start (GUARD), running a tool (RUN) and the printed lines (CLI) are not in the code.
- No idle bound exists.
- No signal is sent (item 2).
- A process that lost its parent link before a listing showed it is not found (Risk).
- A process that took a pid of the set keeps the record until it ends (item 8).

### Findings F1 to F14
| Finding | Closed by | Test |
|---|---|---|
| F1 kill double hides tree effects | item 2: no signal at all; the double is `process.kill` itself, recorded | `2: nothing is recorded ...`, `no test of this file recorded a signal` |
| F2 replacement excluded by launch args | item 5 and Design 2: the socket decides, arguments are not read | `5: a replacement that reports only --viaCli ...`, the `F2:` corpus test |
| F3 confirmation forgets uncertainty | Design 6: unsure is sticky for the call | the `6:` and `10:` tests |
| F4 tree kill bypasses identity | item 2: no signal, no tree kill in the source | `2: src/delivery/web-devtools.ts holds no call ...` |
| F5 stale identity after a listing failure | item 2 and Design 6: nothing is signalled, a failed listing makes the call unsure | `10: ...` |
| F6 reused parent pid adopts a stranger | item 2 (no signal); non-goal "telling a process that took a pid": a watched stranger can only keep the record | `7: a child whose parent of the set has no row ...` |
| F7 record id switches the session lock | item 12 | `12: a record that holds another session id ...`, `F7: ...` |
| F8 record parse detail leak | item 12 | `12: no error of the stop holds text of the record file` |
| F9 reused self pid refused | item 8 and Design 2: the current process never joins; a recorded pid equal to it has ended | `8: a recorded daemon pid that equals the current process ...` |
| F10 descendants frozen at discovery (both forms) | item 7: every listing grows the set, with or without a parent row; a child under a gone daemon joins | `7: a browser that first appears after the stop of the tool ...`, `7: a child whose parent of the set has no row ...` |
| F11 discovered pids lost on retry (child without a start) | items 7 and 9: a row with no start time joins and is written | `7: a row with no start time joins the set`, `9: every pid that joins ...` |
| F11 discovered pids lost on retry (persist result ignored) | item 9: a write that fails before the tool's stop ends the call | `9: a record write that fails before the stop of the tool ...`, `9: after a write that failed ...` |
| F12 incompatible process clocks | item 8: a start time decides nothing; the stop reads none | the `8:` start tests |
| F13 boot incarnation missing | item 8 and item 2: no signal, no start time; after a reboot a reused pid can only keep the record (non-goal "telling a process that took a pid") | the `8:` start tests, `2: ...` |
| F14 wall-clock listing trust | item 11: the bound runs on the monotonic clock; no trust rule exists | `11: with the wall clock set forward ...`, `11: ... set back ...` |

### Attempt 7 (R3 decision 4: F15 to F18)
RED: commit aa2d8770, tests only, on a475a060. Eight tests fail there:
- the two no-cap tests (the detail capped its pids at 270 characters);
- the late-listing and late-status two-call sequences (the late pid was not written, so the second stop removed the record while it was listed);
- the delay rejection (the rejection left the function as `internal`, the browser unwritten);
- the failed removal (the store's text, an excerpt of the record, reached the error).
The browser just before the bound and the browser after a stop that passed its bound pass on a475a060: the write after each in-time listing existed. They now guard the order at the end.

#### Endings of `stopLocked` after the first listing
Every `throw` after the first listing goes through `end()`, which writes what the record lacks and then builds the failure. A pid that joined is therefore in the record, or the write was tried and failed and the detail names it under "not in the record, a later stop cannot find them".

| Ending | The set at that point | Proof |
|---|---|---|
| step 3 write fails: `throw end()` | the pids of record, identity, first `status` and first listing | the write was tried and failed; `end` tries again; the detail names every pid outside the record |
| the tool's `stop` (`await runBin`) rejects or passes its bound | unchanged | caught; no exit; `stopFailed` is named in the detail |
| `status` after the stop (`await capped`) rejects | unchanged | caught inside `status` (unsure); `write()` follows at once |
| a `status` names a daemon | grows by its pid | `write()` follows before the next listing and before any break |
| a listing (`await watch`) rejects or fails | unchanged | caught in `listing` (unsure); `write()` follows |
| a listing returns after the bound | grown by that listing | `break`, then `throw end()`, which writes it |
| a `status` after an empty listing returns after the bound | grown by its pid | `break`, then `throw end()`, which writes it |
| `status` says no daemon runs on an unsure call: `break` | unchanged | `throw end()` |
| a delay (`await sleep`) rejects | unchanged since the last write | caught; `break`; `throw end()` |
| the bound passes | unchanged since the last write | the loop ends; `throw end()` |
| removal of the record fails | every pid was written (the flag is clear, so no write failed) | caught; `internal` with fixed text; the record stays |
| `return result()` | every pid written | the record is removed only with the flag clear |
| `deps.monotonic` throws | any | a production `performance.now()` never throws; only the fixture's read cap throws, to stop a loop that never ends |

#### Event assertions (finding 17, the class)
14 replacements changed 22 tests (one replacement covers the nine generated `6:` tests). The 100000-row test's time limit went from 1 to 3 seconds: it measured 0.9 s locally with the record write of 100000 pids in the measured path, and the walk it guards stays linear.

| Test | Event | Assertion that observes it |
|---|---|---|
| `9: after a write that failed before the stop of the tool, a second stopSession ...` | the first write fails on an unrecorded child; the retry runs the stop | first call: zero `stop` calls and the child named as not in the record; retry: one `stop`, the record at the `stop` holds the child |
| `9: a record write that fails before the stop of the tool ...` | the write of the browser fails | detail: `unsure: record write`, the browser not in the record; no `stop` |
| `9: a record write that fails later ...` (two) | the later write fails | the browser named as not in the record; the record bytes as the failure left them |
| `9: a write of the record from an identity that fails ...` (two) | the identity write meets a held lock | no runner call, no `status`; `unsure: record write`; both pids named as not in the record; no record file |
| `9: a write failure names every pid not in the record ...` | the write of 60 pids fails | all 60 named, no `stop` |
| the nine `6:` tests | the bad `status` came back | `unsure: status` in the detail; one `stop` |
| `4: ... an unsure listing ...`, the `10:` tests | the listing failed | `unsure: listing`; more than one listing |
| `11: a listing that returns after the bound ...` | the listing came back late | the fixture's return time of that listing is past the bound; `past the bound` in the detail |
| `11: a status that returns after the bound ...` | the `status` came back late | its return time is past the bound; `past the bound` in the detail |
| `11: with less than 1 ms ...` | `status` not called | the `status` count stays 2 |
| `2: nothing is recorded ... passes its bound ...`, `9: when the stop of the tool passes its bound ...` | the tool's `stop` timed out | `the stop of the tool failed` in the detail |
| `9: the stop of the tool rejects ...` | the runner threw on `stop` | the fixture saw one `stop`; `the stop of the tool failed` |
| `9: the status after the stop of the tool rejects ...` | the runner threw on `status` | at least two `status` calls; `unsure: status` |
| `9: a listing rejects ...` | the listing threw | three listings; `unsure: listing` |
| `9: a delay rejects ...` | the first delay threw | one delay, two listings, then the end |
| `9: the removal of the record fails ...` | the record was unreadable at removal | `internal`, no marker text; the record held the browser just before |
| `9: a listing that returns after the bound with a new browser ...` | a late listing showed a browser; a retry | the listing's return time is past the bound; the record holds it; the second call names it still listed |
| `9: a status that returns after the bound naming a replacement ...` | a late `status` named a daemon; a retry | the `status` return time is past the bound; the record holds it; the second call names it |
| `12: two concurrent stopSession calls ...` | the second waited for the first | at most one runner call at a time; 3 `status` calls and 2 listings in all (one call's worth); the second refused |
| `a failed stop of the tool is not an outcome by itself ...` | the `stop` failed | one `stop` returned (exit 1 in the fixture); the record is removed |
| `5: status is read again directly after the stop ...`, `5: status is read again after each listing ...`, `9: every pid that joins the set is in the browsers ...`, `9: a pid that joins later ...` | order of events | the event list: the kind after each `stop` and listing, and the record bytes at each event |

#### Readings after the change
- Item 9, "the detail names every pid of the set that is not in the record": every pid, in ascending order, with no cap.
- Item 11, "a listing or a `status` that returns after the bound confirms nothing": the record stays, but the pids that result showed join the set and are written.
- Design bullet 3, "add what joins and write it before the next listing": also before the call ends.
- Design bullet 6: the detail names all still listed pids, all unrecorded pids, and what was unsure, in numbers and fixed words.
- How a long line prints is the CLI's (T1-WEB-DEVTOOLS-CLI).

Places where the coordinator's earlier messages went beyond the card:
- The detail cap of 300 characters (removed, F18).
- The recorder passes signal 0 to the real `process.kill`. This keeps the store's liveness check of a lock owner working; the stop's own code never calls `process.kill`.
- "past the bound" was listed among the unsure words. The card names three causes of unsure, so it is now a phrase of its own in the detail.
- No other place found.

| Finding | Closed by | Test |
|---|---|---|
| F15 a late listing's pids were not written | item 9 and Design bullet 3: every ending after the first listing goes through `end()`, which writes | `9: a listing that returns after the bound with a new browser ...` |
| F16 a late `status`'s pid was not written | the same | `9: a status that returns after the bound naming a replacement ...` |
| F17 the retry fixture never triggered the write failure | the test rewritten with an unrecorded child; the event table above | `9: after a write that failed before the stop of the tool ...` |
| F18 pids replaced by "and N more" | item 9 and Design bullet 6: every pid named | `2: the detail names every pid still listed ...`, `9: a write failure names every pid not in the record ...` |

### Tests of the old file (candidate a2535bbf, 120 tests)
Kept means the same behaviour, now tested under the new name in brackets. Changed names the rule of the amended card that changes it. Removed names the item of the old card whose behaviour the owner's amendment withdrew.

| # | Old test (shortened) | Verdict |
|---|---|---|
| 1 | acceptance 1: no npm call, stops the daemon, removes the record, returns the pids | changed: new item 1 (the stop of the tool ends the daemon; no kill) [`1: ...` four tests] |
| 2 | acceptance 2: a browser alive after the wait bound is ended by pid | removed: old item 2 (ending by pid); new item 2 forbids it [`2: a browser pid still listed at the bound gets no signal ...`] |
| 3 | acceptance 3: record without a pid, descendants three levels deep ended | changed: new item 3 (written before the stop, removed when unlisted) [`3: ...`] |
| 4 | acceptance 4: daemon ended, status says no daemon, record removed, result says ended | kept [`4: the record is removed when no pid of the set is listed ...`] |
| 5 | acceptance 5: replacement and descendants ended and confirmed | changed: new item 5 (watched, not ended) [`5: ...`] |
| 6 | the stop and status calls are the bin with the verb and --sessionId, bound 15000 ms | kept [`the status and stop calls are the bin with the verb and --sessionId <id> ...`, `2: the stop of the tool reaches the runner with its bound of 15000 ms ...`] |
| 7 | a stop command that fails is followed by the kill | changed: Design bullet 6 (a failed stop of the tool is not an outcome; the watch decides) [`a failed stop of the tool is not an outcome by itself ...`, `detail: a failed stop of the tool is named ...`] |
| 8 | the wait checks its bound before each poll: killed at 15000 ms after 150 polls | removed: old item 2 (the kill after the bound) |
| 9 | a set that ends before the bound is not waited for further and nothing is killed | changed: new item 1 (removal when status and an empty listing agree) [`1: the record is removed when status then says ...`] |
| 10 | stopLocked with an identity and no record ends the daemon and writes no file | changed: new item 3 (with no record the stop writes one from the identity) [`3: with an identity and no record ...`] |
| 11 | stopLocked reads the record as an addition | changed: new item 3 (the set holds the pids of record and identity together) [`3: with an identity from the caller ...`] |
| 12 | acceptance 7 (old): two listings 1000 ms apart are one process | removed: old item 7 (identity by start time); new item 8 says a start time decides nothing |
| 13 | a listing start exactly 2000 ms after the recorded one is the same process | removed: old item 7 |
| 14 | acceptance 8 (old): a pid started 2001 ms later counts as ended | removed: old item 8; new item 8 keeps the record while the pid is listed [`8: a listed pid of the set whose row has a later start keeps the record`] |
| 15 | a pid started 2001 ms earlier is unsure | removed: old item 8 [`8: ... an earlier start keeps the record`] |
| 16 | acceptance 9 (old): a row without a start time is not ended, unsure | changed: new item 8 (no start time: the listed pid keeps the record; not unsure) [`8: ... no start time keeps the record`] |
| 17 | F1: a descendant without a start and its child get no signal | removed: old item 2 (signals); new item 7 makes both join [`7: a row with no start time joins the set`] |
| 18 | acceptance 10: a listing that fails ends nothing, unsure | kept [`10: a process listing that fails at the first listing ...`] |
| 19 | a listing that fails only on its second call | kept [`10: a process listing that fails during the watch ...`] |
| 20-22 | F5: signals withheld or sent per round | removed: old item 2 (signals) |
| 23 | F3: a listing that fails for the whole confirmation bound | removed: old item 11 (confirmation after a kill); the failed listing is new item 10 |
| 24-30 | the confirmation after a kill (third listing, whole bound, bound after a listing, failed once, no start, another process, no listing when nothing killed) | removed: old item 11 (a pid alive after the kill) |
| 31 | a row whose start time is text fails the listing | removed: old items 7 to 9 (the stop reads no start time) |
| 32 | a row whose pid is text fails the listing | kept [`10: a listing row whose pid is text ...`] |
| 33 | a row whose parent pid is text fails the listing | kept [`10: a listing row whose parent pid is text ...`] |
| 34 | a daemon whose later row has no start time is unsure | removed: old item 9 |
| 35 | the wait checks its bound after each listing: kill, not a sleep | removed: old item 2 |
| 36 | a listing that names one pid twice fails | removed: old item 7 (two rows of one pid could carry two identities; a set of pids watches the pid once) |
| 37 | acceptance 11 (old): a pid alive after the kill, detail names it | changed: new item 2 (still listed at the bound, no signal, detail names it) [`2: a browser pid still listed at the bound ...`] |
| 38-42 | status: exit 1, unparsable, exit 0 with a signal, past its bound, lines on standard error only | changed: new item 6 (the stop of the tool runs once, unsure, record kept) [`6: ...` nine tests, `6: a status that exits 0 with a signal ...`, `6: a status whose lines are on standard error only ...`] |
| 43 | F2: a --viaCli replacement with a failing stop is ended | changed: new item 5 (it joins and is watched) [`5: a replacement that reports only --viaCli joins the set ...`] |
| 44 | F2: a --viaCli daemon on another session's socket is not signalled, unsure | changed: new item 6 [`6: a status that names a socket without the session id ...`] |
| 45 | a start-date that is not ISO is unsure | removed: old item 5 (the reported start was an identity; the stop now reads none) |
| 46-47 | the converted start-date on linux and win32 | removed: old item 5 (start-date conversion) |
| 48 | the current process, pid 1 and pid 0 never ended, unsure | changed: new item 8 (they never join and are not followed; not unsure) [`8: the current process, pid 0 and pid 1 never join ...`] |
| 49 | a status naming the current process: unsure | changed: new item 8 (that pid never joins) [`8: a status that names the current process: that pid never joins ...`] |
| 50 | a record daemon pid of the current process: unsure | changed: Design bullet 2 (taken by this command: the recorded process has ended) [`8: a recorded daemon pid that equals the current process ...`] |
| 51 | a process not the daemon or its descendant is not ended | changed: new item 7 (only rows whose parent is in the set join) [`2: the runner sees no command other than ...` holds an unrelated process that never joins] |
| 52 | a cycle in the parent links ends the walk | kept [`7: a cycle in the parent links of a listing ends ...`] |
| 53 | a listing of 100000 rows ends inside a second | kept [`7: a listing of 100000 rows ...`] |
| 54 | a session id that is not a lower-case UUID is refused | kept [same name] |
| 55 | a session with no record is refused | kept [same name; new item 12 "the second finds no record"] |
| 56 | a record that does not parse: internal, no text | kept [`12: no error of the stop holds text of the record file`] |
| 57 | a record whose session id is not its file name: internal | kept [`12: a record that holds another session id ...`] |
| 58 | acceptance 12: two concurrent stops do not overlap | kept [`12: two concurrent stopSession calls ...`] |
| 59 | F4: one SIGKILL per pid in set order | removed: old item 2 (signals) |
| 60-61 | F6: an older child is not followed; one exactly 2000 ms older is | removed: old item 3 (descendants identified by start time); new item 7 makes every row under the set join |
| 62 | F6: a Windows orphan signalled by its own identity, its child too | changed: new item 7 (a parent with no row) [`7: a child whose parent of the set has no row joins the set`] |
| 63 | a signal that throws makes the stop unsure | removed: old item 2 (signals) |
| 64 | F2: ownsSocket agrees with verifyLaunch on the socket corpus | kept [same name] |
| 65 | F7: record A names B, both present | kept [`12: a record that holds another session id ...`, `F7: ...`] |
| 66 | F8: a malformed record leaks no text | kept [`12: no error of the stop holds text of the record file`] |
| 67 | stopLocked refuses an identity: upper-case id, pid 0, negative pid, non-integer pid | changed: the identity is now the record and pids [`stopLocked refuses an identity with ...` four tests] |
| 67 | stopLocked refuses an identity: NaN start, infinite start, browser NaN start | removed: old item 8 (start times of an identity decided identity; the stop reads none) |
| 68 | F5: a round whose listing has no start time | removed: old item 2 |
| 69 | stopLocked looks up a record daemon of the current process: unsure | changed: Design bullet 2 [`8: a recorded daemon pid that equals the current process ...`] |
| 70-77 | slow POSIX and win32 listings, the 500 ms trust rule | removed: old items 7 to 9 (start times from a listing); F14 is closed by new item 8 |
| 78 | the default listing on linux runs ps through the runner | changed: new item 2 (the runner sees only the tool and the listing) [`2: the runner sees no command other than ...`] |
| 79-83 | F9: the current process or pid 1 holding a recorded pid | changed: new item 8 and Design bullet 2 (never join) [`8: the current process, pid 0 and pid 1 never join ...`, `8: a recorded daemon pid that equals the current process ...`] |
| 84 | F10: a browser first in the second wait listing is signalled | changed: new item 7 (it joins and keeps the record) [`7: a browser that first appears after the stop of the tool ...`] |
| 85 | F11: a second stop ends a browser through the record alone | changed: new item 9 [`9: a second stopSession after one that ended daemon-unreachable ...`] |
| 86-87 | the loop: rounds of signals, a spawning daemon | removed: old item 2 (signals in rounds) |
| 88 | the loop: a child that appears and ends between listings needs no signal | changed: new item 7 [`7: a child that appears and ends between two listings joins and does not keep the record`] |
| 89, 94 | the write: a descendant is in the record before the first signal, before the tool's stop | changed: new item 9 [`9: every pid that joins the set is in the browsers ... before the stop of the tool runs`] |
| 90 | the write: a write that fails sends no signal | changed: new item 9 [`9: a record write that fails before the stop of the tool ...`] |
| 91-92 | the write: no duplicate, byte-identical when nothing is new | kept [`9: a pid already in the record is not written again: the bytes at the stop of the tool are the bytes before`] |
| 93 | stopLocked looks up an identity with pid 1 or the current process | changed: new item 8 (never join) [`8: the current process, pid 0 and pid 1 never join ...`] |
| 95 | the write: a browser found in a wait listing although the end loop fails | changed: new item 9 [`9: a pid that joins later is in the record before the next listing`] |
| 96-102, 109-110 | the process clock and its defaults | removed: decision 2 addition (start times on a process clock); F12 and F13 are closed by new item 8 |
| 103 | a descendant whose start moves 1000 ms stays one identity | removed: old item 7 |
| 104 | a record rewritten to name another session is not written to | changed: new item 9 [`9: a record write that fails later ...`] |
| 105 | a write that fails once keeps the stop unsure | kept [`9: a record write that fails later ...` (the flag stays set)] |
| 106 | a discovery listing that fails keeps the stop unsure | kept [`10: a process listing that fails at the first listing ...`] |
| 107-108 | end-loop bound checks around a listing and a signal | removed: old item 11 (the end loop after a kill) |
| 111 | a replacement known only from status is written on the listing clock | changed: new item 5 (written as a pid with no start time) [`5: a replacement named by status ... join the set and the record`] |

### Guard sweep
Attempt 7: 40 loosened forms, old and new; 37 fail a named test, 3 are equivalent, none hangs. The rows of attempt 6 below still hold, with these changes. D1 and D2 (the detail cap) are gone with the cap. B4 is now X4, on the moved line. Four guards are new:
- X1, the write in `end`, removed: `9: a listing that returns after the bound with a new browser ...` and `9: a status that returns after the bound naming a replacement ...` fail.
- X2, a rejected delay that ends the watch, not caught: `9: a delay rejects ...` fails.
- X3, the fixed text of a failed removal, rethrowing the store's error: `9: the removal of the record fails ...` fails.
- X4, the late flag after a listing, removed: equivalent, as B4 was. After a late listing the only step that could confirm is a `status` with less than 1 ms left, which is not called.

WR6 and WR7 run on the moved lines (the write after an in-time listing, and after an in-time `status`): `9: a pid that joins later is in the record before the next listing` and `9: a daemon named by status after a listing ... before the next listing` fail.

Attempt 6: 39 loosened forms; 36 fail a named test, 3 are equivalent, none hangs. Every delay of the fixture counts toward a cap of 400, and every read of its monotonic clock toward a cap of 20000; both throw. The 20000-read cap was added after the loop-bound mutant B6 ran past the sweep's 240 s per-run timeout; under that cap B6 fails 15 tests.

| Guard | Loosened form | Failing test |
|---|---|---|
| L1 failed listing | read as no rows | `4: with status saying that no daemon runs, an unsure listing ...` |
| L2, L3 row pid, parent pid form | check removed | `10: a listing row whose pid is text ...`, `10: ... parent pid is text ...` |
| N1 never joins | removed | `8: a recorded daemon pid that equals the current process ...` |
| N2 never followed | removed | `8: the current process, pid 0 and pid 1 never join ...` |
| S1, S2 status exit code, signal | removed | `6: a status that fails before ...`, `6: a status that exits 0 with a signal ...` |
| S3 status socket | removed | `6: a status that names a socket without the session id before ...` |
| S4, S5 failed status read as stopped, not unsure | changed | the `6:` tests |
| R1 record names another session | removed | `12: a record that holds another session id ...` |
| R2 fixed text of a record read | the store's text | `12: no error of the stop holds text of the record file` |
| R3, R4 identity schema, pids | removed | `stopLocked refuses an identity whose record is outside its schema ...`, `stopLocked refuses an identity with a pid 0 ...` |
| WR1 write only what is missing | written once only | `2: a browser pid still listed at the bound ...` and 17 more |
| WR2 the session check in a write | `!base` only | `9: a record write that fails later ...` |
| WR3 a failed write sets unsure | removed | `9: a record write that fails later keeps the record although nothing ...` |
| WR4 a failed write before the stop ends the call | ignored | `9: a record write that fails before the stop of the tool ...` |
| WR5 a failed identity write ends the call | ignored | `9: a write of the record from an identity that fails ends the call although ...` |
| WR6 the write after each listing | removed | `7: a browser that first appears after the stop of the tool ...` |
| WR7 the write after a `status` | removed | `9: a daemon named by status after a listing ... before the next listing` |
| T1 no tool stop when no daemon runs | always run | `4: a record whose status says that no daemon runs: ...` |
| T2 `status` directly after the tool's stop | removed | `5: status is read again directly after the stop of the tool ...` |
| T3 the failed tool stop is named | never | `detail: a failed stop of the tool is named ...` |
| B1 `status` capped by what is left | uncapped | `11: a status call is capped ...` |
| B2 no `status` with less than 1 ms | called with 1 ms | `11: with less than 1 ms of the bound left ...` |
| B3 a late `status` confirms nothing | confirms | `11: a status that returns after the bound ...` |
| B5 each delay capped | 100 ms always | `11: each delay is capped ...` |
| B6 the loop bound | removed | `2: a browser pid still listed at the bound ...` and 14 more (stopped by the clock-read cap) |
| U1 no removal on an unsure call | removed | `4: with status saying that no daemon runs, an unsure listing ...` |
| U2, U3 `status` and removal only after an empty listing | after every listing | `2: a browser pid still listed at the bound ...` |
| D1, D2 the detail's length and count | 2000 characters; no count | `detail: when the pids do not fit the line ...` |
| E1 no record is refused | an empty result | `12: two concurrent stopSession calls ...` |
| E2 the session lock | removed | `12: two concurrent stopSession calls ...` |
| W1 the walk's visited check | removed | equivalent: `join` is idempotent, and the walk's bound (the queue never longer than the set and the listing) ends it; the set is the same |
| W2 the walk's bound | removed | equivalent: with the visited check each pid is queued once, so the bound is never reached |
| B4 a late listing confirms nothing | removed | equivalent: after a late listing the only step that could confirm is a `status` with less than 1 ms left, which is not called (B2) |

### Size
Attempt 7: the `src/` diff against the merge base a8837137 is 228 added lines and 4 removed (`git diff a8837137 -- src/`; main has moved since, so a diff against today's main also shows other cards' files). Attempt 6, for the record: 235 added lines and 4 removed, against a budget of 150. The diff holds the full stop path: `ownsSocket` (8 lines), `readRecord` (11), the listing (16) and the detail builder (17). The rest is the steps of Design bullet 3, the watch with its bound, and the sticky unsure flag with the detail of each failure. The card's twelve items and six Design bullets each map to code above. `startSession` and the record schema are unchanged.
