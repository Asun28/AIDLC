---
id: T1-WEB-DEVTOOLS-STOP
title: "stopSession runs the stop of the tool under the session lock without a registry check, sends no signal to a pid it watches, and keeps the record while a pid of the session is listed or the stop is unsure"
status: todo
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
Adds `stopSession`, `stopLocked` and `ownsSocket` to `src/delivery/web-devtools.ts`. They end a DevTools session by pid and remove its record.

### Why / Intent
R20 and R31 of spec web-platform-tools. A stop must work offline and must never end a process it cannot identify.

### How / Behaviour
The stop reads `status`, lists processes, runs the tool's `stop` and waits 15000 ms. Every listing adds new descendants, and the record gets them before any signal. Rounds of list, write and signal run for up to 5000 ms until a listing shows all ended.

### System impact
One adapter module gains three exports and their types. No command reaches a user before T1-WEB-DEVTOOLS-CLI.

### Security
The stop signals one pid at a time, never a tree, after a listing in the same round confirms its start time. The current process, pid 0 and pid 1 never get a signal; listed alive, they make the stop unsure.

### Tests and review
`tests/infra/web-devtools-stop.test.ts` holds 120 tests. Its double records each signal of one pid; the production set logic runs above it. R3 decisions 1 and 2 had eleven findings.

### Risk
A process that stays listed past 5000 ms after its signal ends the stop as `daemon-unreachable`. A POSIX listing slower than 500 ms gives no start times, so that stop keeps the record too. On macOS `ps` may derive its elapsed time from the wall clock, which the process clock cannot correct.

### Ownership
The web-platform-tools goal owns this module. T1-WEB-DEVTOOLS-GUARD and T1-WEB-DEVTOOLS-RUN call `stopLocked`.

### Docs
A changelog fragment records the change. OPERATIONS and ARCHITECTURE follow in T1-WEB-DOCS.

## Attempt evidence
RED, attempt 1: commit a73fc7e3, `acceptance 1: ...` failed on the missing exports. RED, attempt 2: commit 4067387f. RED, attempt 5, process clock: commit 84cd9b9b; on the code before the process clock six tests fail. With the wall clock set forward by 4 s or one hour, the stop signals nothing and removes the record while the daemon and browser keep running: the false "ended". Set back by 4 s, it is unsure. Converted start-date: the linux mismatch test and the set-back status test. Listing argument: the stop passed the wall clock. RED, attempt 5: commit bcea82da; on 47444f17 eleven of the new tests fail: the five F9 tests (the stop is refused as `internal`), F10 (the late browser gets no signal and the record is removed with it alive), F11 (the first stop succeeds without the browser and removes the record, so the second is `refused`), the round-two child and the spawning daemon (no second round), the write before the first signal and the failed write (no write exists). RED, attempt 4: commit ac346b51; on 3a01a29d six tests fail: the 4 s discovery listing (the stop completes and signals with untrusted start times), the 2.5 s discovery listing (the finding's direction: the browser's start, derived 2.4 s early, reads as another process in the next fast listing, so the browser gets no signal, the stop succeeds and removes the record while the browser stays alive), slow before the signals (signal sent), slow during the confirmation (confirmed), 501 ms (completes), and the default listing on injected linux (3a01a29d lists through `process.platform`, here win32, and the runner refuses PowerShell). RED, attempt 3: commit 4453ff18; the file fails to load on 44135883 (no `ownsSocket` export). With a test-only shim that adds that export and routes the old kill through the one-pid double, 24 tests fail on 44135883's behaviour: F1 null-start descendant, the three F5 tests, the two whole-bound confirmation tests and the bound check after a confirmation listing (one listing more before the signals), the two F3 tests, the F2 `--viaCli` replacement, the record daemon that is the current process, F6 older child, F7, F8 and the ten identity tests.

The Design names `killProcessTree`; R3 finding F4 refutes it and the coordinator ruled that R20 ("end by pid what remains") wins. The stop path calls no tree kill: `STOP_SIGNAL` goes to one pid through `StopDeps.signal` (default `process.kill`).

| Item | Test (in `tests/infra/web-devtools-stop.test.ts`) |
|---|---|
| 1 | `acceptance 1: with every npm call failing, ...` (npm call count 0, verbs `status`, `stop`) |
| 2 | `acceptance 2: a browser pid alive after the wait bound is ended by pid at the bound and confirmed ended`; `a killed pid still listed in the first confirmation listing and gone in the third ...`; `F10: a browser that first appears in the second wait listing ...`; `F11: ...` |
| 3 | `acceptance 3: ... three levels deep ...`; `F4: each identified pid receives one SIGKILL of its own, in set order ...` |
| 4 | `acceptance 4: a record whose daemon has ended while status says no daemon runs ...` |
| 5 | `acceptance 5: ... a replacement of the session ...`; `F2: a replacement the tool started itself (args ["--viaCli"]) ...` |
| 6 | `acceptance 6: a status that exits 1 is not read ...`, `acceptance 6: a status that cannot be parsed ...` |
| 7 | `acceptance 7: two listings of one live process whose start times differ by 1000 ms ...` |
| 8 | `acceptance 8: ... started 2001 ms later ...`; `F5: a pid the fresh listing before the signals shows with a start 2001 ms later ...`; the F9 tests (a recorded pid now held by the current process or pid 1 with a later start) |
| 9 | `acceptance 9: a pid whose listing row has no start time is not ended ...`; `F1: a descendant whose row has no start time ...` |
| 10 | `acceptance 10: a process listing that fails ends nothing ...`; `F5: ... every later listing fails ...`; `F3: a listing that fails for the whole confirmation bound ...` |
| 11 | `acceptance 11: a pid that stays alive after the kill ...`; `a killed pid listed for the whole confirmation bound ...` |
| 12 | `acceptance 12: two concurrent stopSession calls of one session do not overlap ...` |

### R3 decision 1 findings
| Finding | Fix | Tests |
|---|---|---|
| F1 kill double hides tree effects | The double is the one-pid signal, the lowest function; it records every call in order. All kill-double tests now assert the exact signalled list (`f.kills()`, unsorted) | `F1: a descendant whose row has no start time, and its own child, receive no signal ...`, `F4: ... in set order ...` |
| F2 replacement excluded by launch args | `ownsSocket` decides ownership by socket; the arguments are not read in a stop | `F2: ownsSocket accepts exactly the sockets for which verifyLaunch matches ...`, `F2: a replacement the tool started itself ...`, `F2: a "--viaCli" daemon on the socket of another session ...` |
| F3 confirmation forgets uncertainty | One sticky flag; a failed or unknown confirmation listing sets it | `F3: a listing that fails for the whole confirmation bound ...`, `F3: a confirmation listing that fails once ...`, `F3: a confirmation row without a start time ...` |
| F4 tree kill bypasses identity | No tree kill; one SIGKILL per identified pid | `F4: ... in set order ...`, `F1: ...`, `the current process, pid 1 and pid 0 are never ended ...` |
| F5 stale identity after listing failure | A fresh listing right before the signals; a failure means no signal | `F5: a listing that fails right before the signals ...`, `F5: a daemon discovered by the first listing while every later listing fails ...`, `F5: ... a start 2001 ms later ...`, `F5: ... without a start time ...` |
| F6 reused parent pid adopts a stranger | An edge is followed only when the child's start is not earlier than the parent's start minus 2000 ms | `F6: a process whose ppid names the daemon but which started more than 2000 ms before it ...`, `F6: a child that started exactly 2000 ms before ...`, `F6: a recorded browser orphaned as on Windows ...` |
| F7 record id switches the session lock | `readRecord` refuses a record that names another session before anything runs | `F7: stopSession of a record whose file is A but which names B ...` |
| F8 record parse detail leak | Every record read of the stop goes through `readRecord`, with fixed text | `F8: stopSession of a malformed record ...`, `a record that does not parse ...` |

Tests whose expectation changed in attempt 3:
- Changed for F3: `a confirmation listing that fails once ...` and `a confirmation row without a start time ...` now expect `daemon-unreachable` with the bytes unchanged.
- Changed for F2: `a status naming a daemon with launch arguments other than the record settings ...` is replaced by the two F2 tests.
- Changed by the identity check: `a record whose daemon pid is the current process ...` now expects `internal` with nothing run.
- Renumbered for the fresh listing (one listing more before the signals): the two whole-bound confirmation tests, `... gone in the third ...`, the bound check after a confirmation listing and `... held by another process ...`. The whole-bound failed-listing test splits into the F5 test (listing 152 fails) and the F3 test (listings from 153 fail).
- Strengthened: the never test adds a child of the current process; the cycle test gives all three rows one start time so that the cycle reaches the daemon again.

Platform: the stop has no platform branch. The signal is SIGKILL everywhere (on Windows `process.kill` ends the process whatever the signal), so there is no per-platform signal to test. The two orphan forms are both tested: a Linux orphan has ppid 1 (`acceptance 2`), a Windows orphan keeps the ended parent's pid (`F6: a recorded browser orphaned as on Windows ...`).

### R3 decision 2 findings
| Finding | Fix | Tests |
|---|---|---|
| F9 reused self pid refused | `checkShape` checks shape only; a pid of the current process, 0 or 1 is looked up: a later start counts as ended, a start inside the tolerance makes the stop unsure with no signal | the five `F9: ...` tests, the three `stopLocked looks up an identity with ...` tests |
| F10 descendants frozen at discovery | The set grows at every trusted listing (discovery, wait, each round of the end loop) from every live identity | `F10: ...`, `the loop: a child that appears only in the listing after the first round of signals ...`, `the loop: a daemon that spawns a new child at every listing ...`, `the loop: a child that appears and ends between two listings ...` |
| F11 discovered pids lost on retry | Every live identity the record lacks is added to its `browsers` under the lock after each trusted listing, and always before the signals of a round | `F11: ...`, the six `the write: ...` tests |

The class: the set is no longer a snapshot. It grows at every trusted listing until a listing shows all ended. What a later stop needs is in the record before anything is ended: the discovery write comes before the tool's `stop`, and each round's write comes before its signals.

Tests whose expectation changed in attempt 5:
- Rule I (rounds; one sleep between the signals and the listing that confirms them): `the wait checks its bound before each poll ...` (151 sleeps, was 150); `the wait checks its bound after each listing too ...` (1 sleep, after the signal); `the confirmation checks its bound after each listing too ...` (151 sleeps, clock NOW + 20100); the two whole-bound tests (201 listings, was 202); `F5: ... every later listing fails ...` (201 listings, was 152).
- Rule I (a failed or startless listing withholds only its own round): `F5: a listing that fails in the first round of the end loop ...` (signal at NOW + 15100, still unsure; was no signal); `F5: a round whose listing shows the pid without a start time ...` (same); `a POSIX listing that is slow in the first round of the end loop ...` (signal at NOW + 19100, still unsure).
- Rules H, I, J: `a POSIX discovery listing that takes 4 s ...` (still unsure; the later trusted listings now record and end daemon and browser).
- Rule H: `F6: a recorded browser orphaned as on Windows ...` (its child is now found and ended).
- Rules H and I: `the current process, pid 1 and pid 0 are never ended ...` (now unsure; the child of the current process is not followed).
- Rule L: `a status daemon whose listing start differs from its start-date by more than 2000 ms ...` splits in two: on linux the converted start proves no reuse (now unsure); on win32 it is another process (unchanged).
- Rule G: `a record whose daemon pid is the current process ...` and `stopLocked looks up a record on disk whose daemon pid is the current process ...` (now looked up: unsure, no signal; were `internal`); the identity cases pid 1, current-process daemon and current-process browser move from the refused list to `stopLocked looks up an identity with ...`.

### Signal, removal, write and unsure sites (class reading, attempt 5)
| Site | Where | Conditions |
|---|---|---|
| Signal (the one site) | the end loop | a trusted listing of the same round shows the identity alive (start inside 2000 ms); the round's write succeeded; the identity was not signalled before; the pid is not the current process, 0 or 1; the bound has not passed |
| Record removal (the one site) | end of `stopLocked` | the flag is clear; a record existed at the start; the last trusted listing, taken after the last signal, showed every identity of the set ended |
| Write (one function, `persist`, three calls) | after the discovery listing (bound: none, before the tool's `stop`); after each wait listing (bound: the wait deadline); in each round before its signals (bound: the end bound) | a record exists; some live identity is missing from it; inside the change: the record still names this session and the bound has not passed; only identities the record lacks are added |
| Unsure | `status` exited non-zero or with a signal, could not be parsed, threw, or named a daemon whose socket or start-date is not this session's | |
| Unsure | a listing failed, at any point | |
| Unsure | a listing whose start times cannot be trusted (not win32, longer than 500 ms) | |
| Unsure | an identity of the set listed without a start, or with a start more than 2000 ms earlier | |
| Unsure | a child of a live identity without a start | |
| Unsure | an identity of the current process, 0 or 1 listed alive | |
| Unsure | a write failed | |
| Unsure | a signal threw | |
| Unsure | the end bound passed with an identity still live | |

| Loop | Bound | Where it is checked |
|---|---|---|
| wait | `waitMs` 15000 from after the tool's `stop` | before each listing (loop condition), before each sleep, inside each write |
| end loop | `confirmMs` 5000 from after the wait | before each listing (loop condition), after each listing (before the write), inside each write, before each signal, before each sleep |
| growth walk in `observe` | the queue grows by at most the listing's rows | each identity joins once (`join` dedupe); the cap stops a loop if it did not |
| lock wait | `lockWaitMs` 180000 | in `recordLock` (web.ts) |

### The process clock (attempt 5 addition)
Rule L: process identities use `StopDeps.processNow`, and the one listing function passes it to the listing in place of the wall clock. Defaults:
- win32: the wall clock `now`. `listProcesses` reads a win32 start from the creation date in the CIM output (`parseCim`) and does not use the value passed (`src/probes/processes.ts`: `win ? parseCim(receipt.stdout) : parsePs(receipt.stdout, nowMs)`).
- Every other platform: `os.uptime()` in milliseconds, the time since boot, which does not move when the wall clock is set. A start derived on it is milliseconds since boot, the same in every listing within the rounding bound of attempt 4.

Assumption to confirm on CI: `os.uptime()` returns a sub-second value on Linux, where libuv reads the boot-time clock. A whole-second value would add up to 1000 ms to the error bound. On macOS `ps` may compute the elapsed time from the wall clock, which this clock cannot correct.

The `status` start-date is a wall time. It is converted with the offset of the moment (`now - processNow`). On a platform other than win32 a converted start that disagrees is unknown, never "another process". Once a trusted listing confirms the pid within the tolerance, the identity takes the listing's own start. A converted start is never written to the record.

A record written on another clock cannot be told apart by looking at it. The protection is that both sides are on the process clock. After a reboot the clock starts again and no recorded process exists, so an old record reads as ended, which is true.

Requirement on T1-WEB-DEVTOOLS-CLI, which builds the session's production deps: the session's probe and the stop's listing use the same process clock. The comparison of the probe's start with the start date the tool reports converts the reported date to that clock. `startSession` is not changed here.

| Clock read | Clock | Side | Use |
|---|---|---|---|
| `listing` `before` and after | `now` | before and after the listing | the 500 ms trust rule |
| `listing` `at` | `processNow` | before the listing | passed to the listing: the time a POSIX start is derived against |
| status conversion | `now` and `processNow`, read together | after `status` returns | the offset that converts the start-date |
| wait `deadline` | `now` | after the tool's `stop` | the wait bound |
| end-loop `until` | `now` | after the wait | the end bound; also inside each write and before each signal |
| `startSession` | `now` and the probe | unchanged | outside this card |

| Test (clock) | Result on the code before the process clock |
|---|---|
| `the wall clock set forward by 4 s after the session was recorded ...` | nothing signalled, record removed, processes alive: fails |
| `the wall clock set forward by one hour ...` | the same: fails |
| `the wall clock set back by 4 s after the session was recorded ...` | unsure: fails |
| `the wall clock set back by 4 s: on linux a status daemon ...` | the daemon signalled on an unconverted start: fails |
| `win32 with the wall clock set forward by 4 s between two listings ...` | completes: passes |
| `every listing of the stop receives the process clock ...` | the wall clock passed: fails |
| `the listing trust rule measures the duration on the wall clock ...` | passes |
| `the process clock defaults to the time since boot on linux ...`, `... to the wall clock on win32` | added with the source |

### Signal, removal and unsure sites (class reading, attempt 3)
| Site | Where | Conditions |
|---|---|---|
| Signal (the one site) | `stopLocked`, the loop after the wait | listing `now`, taken right after the wait and read successfully, shows the pid with a start inside 2000 ms of the start held for it; the pid is not the current process, 0 or 1; the pid is in the set |
| Record removal (the one site) | end of `stopLocked` | the flag is not set; a record existed when the stop began; the update finds it still present |
| Unsure | `status` exited non-zero or with a signal, could not be parsed, threw, or named a daemon whose socket, start-date or pid is not this session's | |
| Unsure | first listing failed; a candidate's row has no start, or a start more than 2000 ms earlier | |
| Unsure | a child of a live daemon or descendant has no start time | |
| Unsure | a wait listing failed; a wait row of the set has no start | |
| Unsure | the listing before the signals failed or shows a set pid without a start | |
| Unsure | a signal threw | |
| Unsure | a listing whose start times cannot be trusted: on a platform other than win32 it took longer than 500 ms, so its rows have no start time | |
| Unsure | a confirmation listing failed or shows a signalled pid without a start; a signalled pid is still the same process when 5000 ms pass | |

### Values from outside (rule 2)
| Value | Check | Class when it disagrees | Test |
|---|---|---|---|
| session id argument | `sessionRecordPath` UUID form, before the lock | `refused` | `a session id that is not a lower-case UUID ...` |
| record on disk | `readRecord`: schema, fixed text on any failure | `internal`, bytes kept | `F8: ...`, `a record that does not parse ...` |
| record `sessionId` | equals the requested id, in `readRecord` | `internal`, nothing run | `F7: ...`, `a record whose session id is not its file name ...` |
| record pids, starts | `checkIdentity` | `internal`, nothing run | `stopLocked refuses as internal a record on disk whose daemon pid is the current process ...` |
| identity from a caller | `checkIdentity`: UUID, pids positive safe integers and not self, 0 or 1, starts finite (browser start may be null) | `internal`, nothing run | the ten `stopLocked refuses an identity with ...` tests |
| no record | `stopSession` only | `refused` | `a session with no record is refused ...` |
| status exit code, signal | read first: exit 0 and no signal | unsure | `acceptance 6: a status that exits 1 ...`, `... exit code 0 and a signal ...` |
| status timedOut | `runBin` throws `timeout`, caught | unsure | `a status that passes its bound ...` |
| status stdout | `parseStatus` | unsure | `acceptance 6: a status that cannot be parsed ...` |
| status stderr | never read | unsure | `a status whose running lines are on standard error only ...` |
| socket | `ownsSocket` | unsure, not in the set | `F2: ... another session ...`, `a status naming another session's socket ...` |
| args | not read in a stop | none | `F2: a replacement the tool started itself ...` |
| status pid | not self, 0 or 1 | unsure | `a status that names the current process ...` |
| start-date | ISO round trip | unsure | `a status whose start-date is not an ISO time ...` |
| version | not read (no card rule) | none | none |
| stop receipt | ignored; the confirmation decides | none | `a stop command that fails is followed by the kill ...` |
| listing `unknown:` string | not an array | unsure | items 10, `F5: ...`, `F3: ...` |
| row pid, ppid | non-negative safe integers | failed listing | `a listing row whose pid is text ...`, `... parent pid is text ...` |
| row startMs | null or finite | failed listing | `a listing row whose start time is text ...` |
| null startMs | never signalled, never followed | unsure | item 9, `F1: ...`, `F5: ... without a start time ...`, `F3: a confirmation row ...` |
| ppid with an older child | edge refused | not followed | `F6: ...` |
| a pid twice | failed listing | unsure | `a listing that names one pid twice ...` |
| signal result | a throw | unsure | `a signal that throws makes the stop unsure ...` |

### Tests that claim an observed event (rule 5)
| Test | Observation | Mutant and result |
|---|---|---|
| item 2 | signal at NOW + 15000 | no wait (A3): signal at NOW, fails |
| `the wait checks its bound before each poll ...` | 150 sleeps, signal at 15000 | wait bound removed (A1): the fixture's poll limit throws, fails |
| item 12 | at most one runner call at a time | lock removed (E3): 2, fails |
| items 6, 9, 10, 11, F3, F5 tests | record bytes before equal bytes after | throw on unsure removed (U1): record removed, fails |
| `... gone in the third ...` | 155 listings; record present at each confirmation listing | poll removed (C3): fails |
| `a killed pid listed for the whole confirmation bound ...` | clock NOW + 20000, 202 listings | bound removed (C1): poll limit throws, fails |
| `F5: ... every later listing fails ...` | no signal, 152 listings | no fresh listing (F1 mutant): signal sent, fails |
| `F1: ...` | signal list exactly [daemon] | null-start child not unsure (W4): success, fails |
| `F6: ... more than 2000 ms before ...` | signal list exactly [daemon] | older child followed (W6): child signalled, fails |
| `F7: ...` | no runner call, no listing, both files' bytes unchanged | `readSession` in `stopSession` (E2): fails |

### Word-by-word reading, attempt 5
- 1 "makes no npm call, the daemon is stopped, the record is removed and the pids are returned": unchanged. Test: `acceptance 1`.
- 2 "a browser pid that is alive after the wait bound is ended by pid and confirmed ended": signalled in a round after the bound, confirmed by a later trusted listing; a browser found late is found and ended too. Tests: `acceptance 2`, `F10`, `F11`.
- 3 "that daemon and its descendants are ended": every descendant found in any trusted listing is ended. Tests: `acceptance 3`, `F4`, the loop tests.
- 4 "the record is removed and the result says the daemon had ended": unchanged. Test: `acceptance 4`.
- 5 "the replacement and its descendants are ended and confirmed": unchanged, with growth at every listing. Tests: `acceptance 5`, `F2`.
- 6 "the identified pids of the record are ended, ... daemon-unreachable and the record stays": unchanged. Tests: the two `acceptance 6` tests.
- 7 "two listings ... differ by 1000 ms ... are one process": `seen` and `same` both use the tolerance. Test: `acceptance 7`.
- 8 "a pid of the record that now belongs to a process started more than the tolerance later counts as ended and is not ended by the adapter": also when that process is the current process or pid 1. Tests: `acceptance 8`, `F9`.
- 9 "a pid whose listing row has no start time is not ended ... daemon-unreachable and the record stays": a round that shows no start sends no signal to that pid; the flag stays set. Tests: `acceptance 9`, `F1`, `F5: a round whose listing shows the pid without a start time ...`.
- 10 "a process listing that fails ... daemon-unreachable and keeps the record": unchanged; a failed listing withholds only its own round's signals. Tests: `acceptance 10`, the F5 and F3 tests.
- 11 "a pid that stays alive after the kill ends with class daemon-unreachable and keeps the record": unchanged. Tests: `acceptance 11`, the whole-bound test.
- 12 "the runner calls of the second start after those of the first end, and the second finds no record": unchanged. Test: `acceptance 12`.
No item's words are out of reach of the model, and no item gets less or more than its words.

### Word-by-word reading of the items attempt 3 touched
- 2, "a browser pid that is alive after the wait bound is ended by pid and confirmed ended": the browser is checked by a fresh listing, signalled alone, and polled until gone. Test: `acceptance 2`.
- 3, "that daemon and its descendants are ended and the record removed": each descendant is followed by an edge whose child start is not older than the parent start minus 2000 ms, and is signalled alone. Tests: `acceptance 3`, `F4`.
- 5, "the replacement and its descendants are ended and confirmed": the replacement belongs to the session by its socket, whatever its arguments. Tests: `acceptance 5`, `F2` (`--viaCli`).
- 7, "two listings ... differ by 1000 ms ... are one process: it is ended and confirmed": the fresh listing before the signal compares within 2000 ms. Test: `acceptance 7`.
- 8, "counts as ended and is not ended by the adapter": a later start more than 2000 ms away is gone, in the first listing and in the fresh one. Tests: `acceptance 8`, `F5: ... 2001 ms later ...`.
- 9, "not ended by the adapter, ... daemon-unreachable and the record stays": a row without a start is never signalled or followed, at every listing. Tests: `acceptance 9`, `F1`, `F5: ... without a start time ...`.
- 10, "A process listing that fails ... daemon-unreachable and keeps the record": a failed listing at any point sets the sticky flag; one before the signals means no signal. Tests: `acceptance 10`, `F5`, `F3`.
- Items 1, 4, 6, 11 and 12 keep their earlier reading. No item gets less or more than its words. R20 "end by pid what remains": one pid per signal. Earlier open points stand: a pid held by a process that started more than 2000 ms earlier is unsure; a session with no record is `refused`; a malformed listing row fails the listing.

### Slow listings (attempt 4)
`listing` takes every listing of the stop (discovery, wait, before the signals, confirmation), including the default one `stopLocked` reaches and an injected one. It reads the injected clock before and after. On a platform other than win32, a listing longer than `LISTING_TRUST_MS` = 500 ms gives its rows with no start time. The stop then treats them as unknown: no signal, unsure. A pid listed or absent still counts.

Limit: `ps` gives a start as the time passed in minus the elapsed whole seconds when `ps` ran. With the read before the listing the error lies in [minus the duration, plus 1000 ms). With 500 ms that is at most 1000 ms either way, inside the 2000 ms tolerance with a 1000 ms margin.

Clock read: the read before is passed. The read after would give an error in [0, duration plus 1000 ms), up to 1500 ms at the limit, so the read before gives the smaller error. The platform is `StopDeps.platform` (default `process.platform`), and the default listing uses it too.

| Test | Mutant and result |
|---|---|
| `a POSIX discovery listing that takes 4 s ...` | rule removed (P1) or duration not measured (P7): signals sent, record removed, fails |
| `a POSIX discovery listing of 2.5 s ...` | P1: browser unsignalled, record removed, fails |
| `a POSIX listing that is slow only right before the signals ...` | P1: signal sent, fails |
| `a POSIX listing that is slow only during the confirmation ...` | P1: confirmed at 154, fails |
| `a fast POSIX listing (100 ms each) ...` | the limit set to 0: unsure, fails |
| `a win32 listing that takes 4 s ...` | rule on win32 too (P4): unsure, fails |
| `a POSIX listing that takes exactly 500 ms ...` | `>=` (P2): unsure, fails |
| `a POSIX listing that takes 501 ms ...` | limit + 1 (P3): completes, fails |
| `the default listing on the injected platform linux ...` | default listing on `process.platform` (P5): fails on a win32 host; on a Linux host the two forms are the same |

Changed tests: the two bound tests that use a listing's clock time (`the wait checks its bound after each listing too ...`, `the confirmation checks its bound after each listing too ...`) now name `platform: 'win32'`. The fixture's default platform is `linux`, so no test depends on the host.

Clock reads of the file:
| Read | Side | Use |
|---|---|---|
| `startSession` `sessionStart` | before the record write and the launch | the lower bound of the reported start: correct side |
| `startSession` `deps.now()` in the start check | after `status` returns | the upper bound: correct side |
| `startSession` probe start | the probe's own (`WebDeps.probe`, built outside this file) | compared with the daemon's own start-date within 2000 ms; no clock read of this file |
| `listing` `before` | before the listing | passed to `ps` parsing (smaller error) and the start of the duration |
| `listing` second read | after the listing | the end of the duration |
| wait `deadline` | after the tool's `stop` returns | the 15000 ms wait runs after the stop command: correct side |
| confirmation `until` | after the signals | the 5000 ms confirmation runs after the signals: correct side |
| result | no time | none |

### Guard sweep, attempt 5
84 loosened forms over the whole stop code, old guards and new; 76 fail a test. Every waiting or looping fixture throws after 400 sleeps.

- One run timed out in the first pass: G1, "an identity shown gone is not marked ended". The write's membership check was a list scan, quadratic in the number of live descendants, and with G1 the 100000-row test wrote every poll. The record index is now a map by pid; under G1 the run ends and 58 tests fail. In production the same scan would have slowed a stop with many live descendants.
- Guards added in this attempt, each with the test that fails without it:
  - the stop waits for the end loop: `F10`, `F11`, the loop tests;
  - `same` with the tolerance: `a descendant whose start moves by 1000 ms ...`;
  - the session check in the write: `a record rewritten to name another session ...`;
  - a failed write stays unsure: `a write that fails once ...`;
  - a failed discovery stays unsure: `a discovery listing that fails ...`;
  - the end-loop check before the sleep: `an end-loop listing that fails and takes past the bound ...`;
  - the bound before each signal: `a signal that takes past the end bound ...`;
  - the discovery write: `the write: a descendant the discovery listing finds ...`;
  - the wait write: `the write: a browser found in a wait listing ...`;
  - the rebase of a converted start: `a replacement known only from status is written ...`;
  - the clock guards C1 to C9: the process clock tests.
- Equivalent, with the reason:
  - ST5 finite start-date: `toISOString` of NaN throws inside the same try, which sets the flag.
  - I2 record shape: the record schema already holds pids to positive integers, and JSON holds only finite numbers.
  - G4 an identity of the current process, 0 or 1 makes the stop unsure: the end loop's signal step sets the flag for the same identity.
  - G6 a child without a start is still not followed: `null < start - 2000` is true, so the older-child check skips it.
  - G10 the queue cap: with `join` deduplicating, the queue cannot outgrow the listing; the cap only stops a loosened `join` from looping.
  - J2 the bound inside the write: under the injected clock nothing moves the time between the check before the write and the check inside it; the inner check guards a real clock.
  - J8 the deduplication against the record inside the write: under the session lock the record changes only through this stop, so the index already excludes what the record holds.
  - K2 the end-loop check after a listing: the bound inside the write, before each signal and before the sleep stop the same round.

### Guard sweep, attempt 4
68 loosened forms; 64 fail a test (P1 to P7 added, all fail), none hangs (every wait fixture throws after 400 polls).

| Guards | Loosened forms | Failing test |
|---|---|---|
| listing form (L1, L2a to L2d) | failed listing read as rows; each row check removed | item 10; the four listing-form tests |
| identity in a listing (S1 to S5) | null start alive; `<`; `+ 1`; earlier as gone; later as unknown | item 9; `... exactly 2000 ms ...`; item 8; `... 2001 ms earlier ...` |
| socket ownership (O1 to O4) | file name, uid from 0, directory, the whole check | the corpus test; `... another session's socket ...` |
| status (ST1 to ST4, ST6, ST7) | exit code, signal, pid never, ISO start-date, unreadable, throw | item 6 and the status tests |
| identity checks (I1 to I7) | each check removed | the identity tests |
| record reads (R1, R2, E2) | another session, sanitised text, `readSession` at the entry | `a record whose session id is not ...`, `a record that does not parse ...`, `F7` |
| discovery (D1, D2) | unknown or failed first listing not unsure | `... 2001 ms earlier ...`, item 10 |
| walk (W1, W3, W4, W6, W7) | visited; never; null child not unsure; older child followed; edge tolerance | the cycle test; the never test; `F1`; `F6` (two) |
| wait (A1 to A5) | bound; check after listing; no wait; unknown; failed listing | rule 5 rows; `... row later has no start time ...`; `... only on its second call ...` |
| fresh listing (F1 to F3, F5) | none; failure not unsure; unknown not unsure; signal throw not unsure | the F5 tests; `a signal that throws ...` |
| confirmation (C1 to C7) | bound; check after listing; poll; failed listing; unknown; unknown dropped; pending at bound | the F3 tests and the confirmation tests |
| outcome (U1, U2, E1, E3) | no throw; no removal; no record; no lock | 29 tests; 18 tests; `a session with no record ...`; item 12 |
| ST5 finite start-date | removed | equivalent: `toISOString` of NaN throws inside the same try, which sets the flag |
| W2 walk bound by listing size | removed | equivalent: with `visited` the walk holds distinct pids; the bound only stops a loosened `visited` from hanging |
| W5 null child followed | `continue` removed | equivalent: the next check compares `null < start - 2000`, which is true, so the child is still not followed |
| F4 never at the signal site | removed | equivalent: no pid of the current process, 0 or 1 can enter the set (identity check, status check, walk check each refuse it); kept as the last check before the signal |
