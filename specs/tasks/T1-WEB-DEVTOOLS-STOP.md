---
id: T1-WEB-DEVTOOLS-STOP
title: "stopSession ends the daemon and its browser by pid under the session lock without a registry check, and keeps the record when it cannot confirm that they ended"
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
  - R20. WHEN `aidlc web devtools stop <session>` runs, the adapter shall stop the daemon of the session without a registry check, confirm by pid that the daemon and the browser it started have ended, end by pid what remains after the bound, remove the ownership record and print the pids.
  - R31. IF the adapter cannot list the processes or cannot confirm by pid and start time that a process of a session has ended, THEN the stop shall keep the ownership record and exit with class `daemon-unreachable`.
acceptance:
  - 1. `tests/infra/web-devtools-stop.test.ts`, new file, with a runner in which every npm call fails: `stopSession` makes no npm call, the daemon is stopped, the record is removed and the pids are returned. RED on main: the export `stopSession` is missing. [R20]
  - 2. A browser pid that is alive after the wait bound is ended by pid and confirmed ended. [R20]
  - 3. A record without a pid (a start that never completed) whose `status` names a running daemon: that daemon and its descendants are ended and the record removed. [R20]
  - 4. A session whose record exists, whose daemon has ended and whose `status` says no daemon runs: the record is removed and the result says the daemon had ended. [R20]
  - 5. A record whose daemon pid has ended while `status` names another running daemon of the session (the tool replaced it): the replacement and its descendants are ended and confirmed, and the record is removed. [R20]
  - 6. A `status` that fails or cannot be parsed during the stop: the identified pids of the record are ended, the stop ends with class `daemon-unreachable` and the record stays. [R31]
  - 7. Two listings of one live process whose start times differ by 1000 ms, as a `ps` listing on Linux gives, are one process: it is ended and confirmed. [R31]
  - 8. A pid of the record that now belongs to a process started more than the tolerance later counts as ended and is not ended by the adapter. [R31]
  - 9. A pid whose listing row has no start time is not ended by the adapter, the stop ends with class `daemon-unreachable` and the record stays. [R31]
  - 10. A process listing that fails (the probe answers `unknown: ...`) ends with class `daemon-unreachable` and keeps the record. [R31]
  - 11. A pid that stays alive after the kill ends with class `daemon-unreachable` and keeps the record. [R31]
  - 12. Two concurrent `stopSession` calls of one session: the runner calls of the second start after those of the first end, and the second finds no record. [R20]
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
hygiene: "Main at c56da31c. Plus the cards before it. `src/probes/processes.ts`: `listProcesses` (`:131`) gives `ProcessRow` (`:23-31`: pid, ppid, `startMs` or null) or a string `unknown: <reason>`, and never rejects; on POSIX `startMs` is the listing time minus the elapsed time `ps` prints in whole seconds (`:119`), so two listings of one process differ by up to a second: identity is the pid with a start time inside a tolerance of 2000 ms, and a row without a start time proves nothing (Codex finding 3). `src/probes/exec.ts:252` is `killProcessTree`. Upstream `client.js:159-205` (`stopDaemon`) ends only the daemon and waits 10000 ms for it; the browser is a descendant of the daemon while the daemon lives and is reparented on Linux when it does not, so the record keeps the browser pids. Measured on 2026-11-29 and 2026-11-30 on the coordinator machine (Windows 11, Chrome 158, `chrome-devtools-mcp` 1.14.0): `start` with the fixed settings exits 0 in about 2 s and prints its notices on standard error; `status` then prints `chrome-devtools-mcp daemon is running.`, a line `pid=<n> socket=<path that holds the session id> start-date=<ISO time> version=1.14.0`, and a line `args=[--viaCli, --headless, --isolated, --allowed-url-pattern=*://localhost:*/*, --allowed-url-pattern=*://127.0.0.1:*/*, --no-performance-crux, --no-usage-statistics, --filesystem-root=<worktree>, --filesystem-root=<capture directory>]` written as a JSON array of strings: `--workspace <dir>` is reported as `--filesystem-root=<dir>`, `--allowedUrlPattern <p>` as `--allowed-url-pattern=<p>`, and the session id is not in the array (the daemon gets it through its environment, `daemon/client.js:97`). No browser process exists until the first tool call; after it seven chrome.exe processes are descendants of the daemon pid. `stop` ended the daemon and all seven within 2 s; `status` then prints `chrome-devtools-mcp daemon is not running.` A daemon the upstream CLI starts itself on a tool call reports the one-entry array `--viaCli`. try/catch: a failure of the `stop` command of the tool is swallowed and followed by the kill, since the pid confirmation decides the outcome; a confirmation that fails throws `daemon-unreachable` and keeps the record; the lock release swallows only its own failure. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run. Second pass of that review on 2026-11-30 (6 more must findings on the DevTools cards, all applied) before this card started."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-STOP

## Deliverable
`stopSession(deps, sessionId)` in `src/delivery/web-devtools.ts`, and `stopLocked`, the same steps for a caller that already holds the session lock.

## Design
- `stopSession` takes the session lock (`recordLock` on `<state>/web/devtools/<session id>.op.json`, wait 180000 ms) and calls `stopLocked`; T1-WEB-DEVTOOLS-GUARD and T1-WEB-DEVTOOLS-RUN call `stopLocked` while they hold the lock.
- Pid set: the daemon pid of the record; the pid `status --sessionId <id>` reports, read in every stop and also when the record has a pid, because the tool can have replaced the daemon; the descendants of each in the process listing; the browser pids of the record. Each is identified by pid and start time inside the tolerance.
- Steps: `stop --sessionId <id>` through `runBin` with the version of the record (the install is in the cache; no `selectVersion` call), bound 15000 ms; wait up to 15000 ms for the set to end; `killProcessTree` on what remains and is identified; list again and confirm; remove the record; return the daemon pid, the browser pids and the pids that were killed.
- Not confirmed (a `status` that fails or cannot be parsed, a failed listing, a row without a start time, a pid alive after the kill): what is identified is still ended, then class `daemon-unreachable`, the record stays, and the detail names the pids.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
