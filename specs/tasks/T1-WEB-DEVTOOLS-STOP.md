---
id: T1-WEB-DEVTOOLS-STOP
title: "stopSession runs the stop of the tool under the session lock without a registry check, sends no signal, and keeps the record while a pid of the session is listed or the stop is unsure"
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
  - R20. WHEN `aidlc web devtools stop <session>` runs, the adapter shall stop the daemon of the session with the stop of the tool and without a registry check, send no signal to a process, remove the ownership record only when the tool reports no daemon of the session and a process listing shows no pid of the session, and print the pids.
  - R31. IF the adapter cannot read the status of the tool, cannot list the processes, cannot write a pid of the session to the ownership record, or still lists a pid of the session at the bound, THEN the stop shall keep the ownership record, name the pids still listed and exit with class `daemon-unreachable`.
acceptance:
  - 1. `tests/infra/web-devtools-stop.test.ts`, new file, with a runner in which every npm call fails: `stopSession` makes no npm call, runs the stop of the tool once, removes the record when `status` then says that no daemon runs and the listing shows no pid of the set, and returns the pids it watched. RED on main: the export `stopSession` is missing. [R20]
  - 2. No signal: a browser pid that is still listed at the bound gets no signal; the stop ends with class `daemon-unreachable`, the detail names that pid, and the record stays and holds it. With `process.kill` replaced by a recorder for the tests of the file, nothing is recorded, the runner sees no command other than the tool (`status`, `stop`) and the process listing, and `src/delivery/web-devtools.ts` holds no call of `process.kill` or `killProcessTree`. [R20] [R31]
  - 3. A record without a daemon pid (a start that never completed) whose `status` names a running daemon of the session: that pid and its descendants are in the record before the stop of the tool runs, and the record is removed when they are no longer listed. With an identity from the caller and no record, nothing is written and a pid still listed at the bound is named in the detail. [R20]
  - 4. A record whose daemon is no longer listed and whose `status` says that no daemon runs: the stop of the tool is not run, the record is removed and the result says that the daemon had ended. [R20]
  - 5. A record whose daemon pid is no longer listed while `status` names another running daemon of the session (the tool replaced it): the replacement and its descendants join the set and the record, and the record is removed when the stop of the tool has run and they are no longer listed. A daemon that `status` names after a listing showed no pid of the set joins the set and the record; still listed at the bound, it gives class `daemon-unreachable` and the record stays. [R20] [R31]
  - 6. A `status` that fails, cannot be parsed or names a socket without the session id, before the stop of the tool or after it: the stop of the tool runs once in each case, the stop ends with class `daemon-unreachable` and the record stays, also when no pid of the set is listed afterwards. [R31]
  - 7. The set grows in every listing that succeeds: every process whose parent pid is in the set joins, until no row adds one, whatever the order of the rows, whether or not the parent has a row and whether or not the row has a start time. A browser that first appears after the stop of the tool, under a daemon that is no longer listed, joins the set and the record and keeps the record while it is listed. [R31]
  - 8. A start time decides nothing: a listed pid of the set keeps the record whether its row has an earlier start than the record holds, a later one, the same one or none. The pid of the current process, pid 0 and pid 1 never join the set and are never followed as a parent. [R31]
  - 9. Every pid that joins the set is in the `browsers` of the record, with no start time, before the stop of the tool runs or, for a pid that joins later, before the next listing. A record write that fails before the stop of the tool: that stop does not run and the class is `daemon-unreachable`. A record write that fails later: class `daemon-unreachable` and the record stays. A second `stopSession`, after a first one that ended with `daemon-unreachable`, watches every pid the first one wrote, also one whose parent is no longer listed. [R31]
  - 10. A process listing that fails (the probe answers `unknown: ...`) at any point of the stop ends with class `daemon-unreachable` and keeps the record, also when a later listing shows no pid of the set. [R31]
  - 11. The bound of the watch is counted on the injected monotonic clock: with the wall clock set forward and set back during the watch, the stop watches for 15000 ms of the monotonic clock, and a pid still listed then gives class `daemon-unreachable`. [R31]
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
  - "ending a process by a signal: the stop watches and reports (owner decision of 2026-11-30)"
  - "finding a process that lost its parent link before a listing showed it"
  - "telling a process that took a pid of the set from the recorded one: such a pid keeps the record until that process ends"
hygiene: "Main at c56da31c. Plus the cards before it. Amended on the decision of the owner of 2026-11-30 in the session (\"Never signal, report leftovers\"), which the coordinator and Codex agreed on in two rounds after three R3 blocks of this card (F1 to F14): the stop watches and reports, and a start time decides nothing in it. `src/probes/processes.ts`: `listProcesses` gives `ProcessRow` (pid, ppid, `startMs` or null) or a string `unknown: <reason>`, and never rejects. Upstream `client.js:159-205` (`stopDaemon`) ends only the daemon and waits 10000 ms for it. The browser is a descendant of the daemon while the daemon lives; on Linux it gets another parent when the daemon ends first, so a browser that no listing showed under its parent is not found, and on Windows a row keeps the pid of a parent that has ended. The set is a list of pids to watch and can hold a process that took a recorded pid, so the detail of a failure and the record are never a permission to end those pids: the skill and the documents tell a person to check each one first (T1-WEB-SKILL-DEVTOOLS, T1-WEB-DOCS). The runner ends the command it started when that command passes its bound (T1-WEB-RUN-BIN, unchanged); that command is the command line of the tool, not a process of the session. Measured on 2026-11-29 and 2026-11-30 on the coordinator machine (Windows 11, Chrome 158, `chrome-devtools-mcp` 1.14.0): `start` with the fixed settings exits 0 in about 2 s and prints its notices on standard error; `status` then prints `chrome-devtools-mcp daemon is running.`, a line `pid=<n> socket=<path that holds the session id> start-date=<ISO time> version=1.14.0`, and a line `args=[--viaCli, --headless, --isolated, --allowed-url-pattern=*://localhost:*/*, --allowed-url-pattern=*://127.0.0.1:*/*, --no-performance-crux, --no-usage-statistics, --filesystem-root=<worktree>, --filesystem-root=<capture directory>]` written as a JSON array of strings: `--workspace <dir>` is reported as `--filesystem-root=<dir>`, `--allowedUrlPattern <p>` as `--allowed-url-pattern=<p>`, and the session id is not in the array (the daemon gets it through its environment, `daemon/client.js:97`). No browser process exists until the first tool call; after it seven chrome.exe processes are descendants of the daemon pid. `stop` ended the daemon and all seven within 2 s; `status` then prints `chrome-devtools-mcp daemon is not running.` A daemon the upstream CLI starts itself on a tool call reports the one-entry array `--viaCli`. try/catch: a failure of the `stop` command of the tool is not an outcome by itself, since the watch decides, and the detail of a `daemon-unreachable` names it; a `status`, a listing or a record write that fails makes the stop unsure and is never swallowed; the lock release swallows only its own failure. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run. Second and third pass of that review on 2026-11-30 (6 more must findings on the DevTools cards, then 1 on the probe address, all applied) before this card started."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-STOP

## Deliverable
`stopSession(deps, sessionId)` in `src/delivery/web-devtools.ts`, and `stopLocked`, the same steps for a caller that already holds the session lock and may hold the identity of the session in memory.

## Design
- `stopSession` takes the session lock (`recordLock` on `<state>/web/devtools/<session id>.op.json`, wait 180000 ms) and calls `stopLocked`; T1-WEB-DEVTOOLS-GUARD and T1-WEB-DEVTOOLS-RUN call `stopLocked` while they hold the lock, with the identity they hold in memory when no record exists. The record must hold the session id that was asked for.
- The set is a list of pids to watch, not a proof of ownership: the daemon pid and the browser pids of the record or of the identity; the pid `status --sessionId <id>` reports when its socket holds the session id; and, in every listing that succeeds, every process whose parent pid is in the set, added until no row adds one. The pid of the current process, pid 0 and pid 1 never join and are never followed as a parent: a recorded pid that equals the current process was taken by this command, so the recorded process has ended. A start time decides nothing.
- Steps: read `status` and take one listing; write every pid of the set that the record lacks to its `browsers`, with no start time; when `status` named a running daemon or could not be read, run `stop --sessionId <id>` once through `runBin` with the version of the record (the install is in the cache; no `selectVersion` call), bound 15000 ms, and when `status` said that no daemon runs do not run it; then list every 100 ms, add what joins and write it before the next listing, for at most 15000 ms on a monotonic clock that is checked before each listing and each `status`; each time a listing shows no pid of the set, read `status` again.
- The record is removed only when a `status` read after such a listing says that no daemon runs and nothing in the call was unsure. The result holds the daemon pids and the browser pids of the set and says whether the daemon had ended before the call. It holds no killed pids: the stop sends no signal.
- Unsure, for the rest of the call: a `status` that fails, cannot be parsed or names a socket without the session id; a listing that fails; a record write that fails. A record write that fails before the stop of the tool ends the call before that stop runs. Unsure, or a pid still listed at the bound: class `daemon-unreachable`, a detail that names the pids still listed and what was unsure and holds no text of the tool or of the record, and the record stays.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
