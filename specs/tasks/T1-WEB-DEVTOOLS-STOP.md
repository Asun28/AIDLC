---
id: T1-WEB-DEVTOOLS-STOP
title: "stopSession ends the daemon and its browser by pid without a registry check, and a start that fails, times out or is interrupted after the launch stops its session"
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
  - R21. IF a `start` or a `run` fails, times out or receives an interrupt after it launched a daemon or while a tool call runs, THEN the adapter shall stop that session by the path of R20 before the command exits.
acceptance:
  - 1. `tests/infra/web-devtools-stop.test.ts`, new file, with a runner in which every npm call fails: `stopSession` makes no npm call, the daemon is stopped, the record is removed and the pids are returned. RED on main: the export `stopSession` is missing. [R20]
  - 2. A browser pid that is alive after the wait bound is ended by pid and confirmed ended. [R20]
  - 3. A pid of the record that now belongs to a process with another start time counts as ended and is not ended by the adapter. [R20]
  - 4. A session whose record exists and whose daemon pid has ended: the record is removed and the result says the daemon had ended. [R20]
  - 5. A confirmation that fails (a pid stays alive after the kill) ends with class `daemon-unreachable` and keeps the record. [R20]
  - 6. A `startSession` whose `status` fails after the launch leaves no live pid of the session and no record. RED on the base of this card, where the daemon stays. [R21]
  - 7. An interrupt delivered through the injected `onInterrupt` during `startSession` leaves no live pid of the session and no record. [R21]
  - 8. A `startSession` that times out after the launch leaves no live pid of the session and no record. [R21]
depends_on: [T1-WEB-DEVTOOLS-START]
budget: 145
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "running a tool and its timeout path (T1-WEB-DEVTOOLS-RUN applies `guardSession` to a tool call)"
  - "the printed lines of the CLI (T1-WEB-DEVTOOLS-CLI)"
  - "an idle bound (open point of the intent, Corrections)"
hygiene: "Main at 126f485c plus the cards before it. `src/probes/processes.ts:23-31,131` (`listProcesses`) gives pid, parent pid and start time; `src/probes/exec.ts:252` is `killProcessTree`. Upstream `client.js:159-205` (`stopDaemon`) ends only the daemon and waits 10000 ms for it; the browser is a child of the daemon while the daemon lives and is reparented on Linux when it does not, so the record keeps the browser pids. try/catch: a failure of the `stop` command of the tool is swallowed and followed by the kill, since the pid confirmation decides the outcome; a failed confirmation throws `daemon-unreachable` and keeps the record; the guard always rethrows the original error after its stop. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-STOP

## Deliverable
`stopSession(deps, sessionId)` and `guardSession(deps, sessionId, action)` in `src/delivery/web-devtools.ts`, and `startSession` wrapped in the guard.

## Design
- The pid set is the descendants of the daemon pid in the process listing plus the browser pids of the record, each matched by pid and start time.
- Steps: `stop --sessionId <id>` through `runBin` with the version of the record (the install is in the cache; no `selectVersion` call), bound 15000 ms; wait up to 15000 ms for the set to end; `killProcessTree` on what remains; confirm by pid and start time; remove the record and the lock holder file; return the daemon pid, the browser pids and the pids that were killed.
- `guardSession` runs the action; on an error, a timeout or the injected `onInterrupt` it runs `stopSession` for the session and rethrows the original error.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
