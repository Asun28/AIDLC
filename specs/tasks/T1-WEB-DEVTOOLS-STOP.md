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

## PR summary
### What
Adds `stopSession` and `stopLocked` to `src/delivery/web-devtools.ts`. They end a DevTools session by pid and remove its record.

### Why / Intent
R20 and R31 of spec web-platform-tools. A stop must work offline and must never end a process it cannot identify.

### How / Behaviour
The stop reads `status`, lists processes and runs the tool's `stop`. It waits 15000 ms, kills what remains and lists every 100 ms for 5000 ms until those pids are gone. Anything unconfirmed gives `daemon-unreachable` and keeps the record.

### System impact
One adapter module gains two exports and their types. No command reaches a user before T1-WEB-DEVTOOLS-CLI.

### Security
A process is ended only with a matching pid and start time, or as a live daemon's descendant. The current process, pid 0 and pid 1 are never ended.

### Tests and review
`tests/infra/web-devtools-stop.test.ts` holds 54 tests with an injected runner, listing, kill and clock. Formal review is R3 only.

### Risk
A killed process that stays listed past 5000 ms ends the stop as `daemon-unreachable`. The record stays, and a second stop finishes.

### Ownership
The web-platform-tools goal owns this module. T1-WEB-DEVTOOLS-GUARD and T1-WEB-DEVTOOLS-RUN call `stopLocked`.

### Docs
A changelog fragment records the change. OPERATIONS and ARCHITECTURE follow in T1-WEB-DOCS.

## Attempt evidence
RED (attempt 2): commit 4067387f; on 1a7ab49b five tests fail: the whole-bound failed listing, the third-listing, the whole-bound live pid, the listing that fails once, and the row without a start time. RED (attempt 1): commit a73fc7e3, `acceptance 1: with every npm call failing, stopSession makes no npm call, stops the daemon, removes the record and returns the pids [R20]` failed on the missing export (`does not provide an export named 'stopLocked'`; `stopSession` is missing too).

| Item | Test (in `tests/infra/web-devtools-stop.test.ts`) |
|---|---|
| 1 | `acceptance 1: with every npm call failing, ...` (npm call count 0, verbs `status`, `stop`) |
| 2 | `acceptance 2: a browser pid alive after the wait bound is ended by pid at the bound and confirmed ended`; the confirmation polls: `a killed pid still listed in the first confirmation listing and gone in the third is confirmed ...` |
| 3 | `acceptance 3: a record without a pid whose status names a running daemon: ... three levels deep ...` |
| 4 | `acceptance 4: a record whose daemon has ended while status says no daemon runs ...` |
| 5 | `acceptance 5: a record whose daemon ended while status names a replacement ...` |
| 6 | `acceptance 6: a status that exits 1 is not read ...`, `acceptance 6: a status that cannot be parsed ...` |
| 7 | `acceptance 7: two listings of one live process whose start times differ by 1000 ms ...` |
| 8 | `acceptance 8: a pid of the record that now belongs to a process started 2001 ms later ...` |
| 9 | `acceptance 9: a pid whose listing row has no start time is not ended ...` |
| 10 | `acceptance 10: a process listing that fails ends nothing ...` |
| 11 | `acceptance 11: a pid that stays alive after the kill ...`, `a killed pid listed for the whole confirmation bound is daemon-unreachable at exactly the bound ...` |
| 12 | `acceptance 12: two concurrent stopSession calls of one session do not overlap ...` |

### Values from outside (rule 2)
| Value | Check | Class when it disagrees | Test |
|---|---|---|---|
| session id argument | `sessionRecordPath` UUID form, before the lock | `refused` | `a session id that is not a lower-case UUID ...` |
| record on disk | `readSession` schema; read failure becomes fixed text | `internal`, bytes kept | `a record that does not parse ...` |
| record `sessionId` | equals the identity's id | `internal`, bytes kept | `a record whose session id is not its file name ...` |
| record daemon, browsers | pid and start against the listing, tolerance 2000 ms | not ended; `daemon-unreachable` when unknown | items 7 to 9, `... 2001 ms earlier ...` |
| no record | `stopSession` only | `refused` | `a session with no record is refused ...` |
| status exit code, signal | read first: exit 0 and no signal | `daemon-unreachable` | `acceptance 6: a status that exits 1 ...`, `... exit code 0 and a signal ...` |
| status timedOut | `runBin` throws `timeout`, caught | `daemon-unreachable` | `a status that passes its bound ...` |
| status stdout | `parseStatus` | `daemon-unreachable` | `acceptance 6: a status that cannot be parsed ...` |
| status stderr | never read | `daemon-unreachable` | `a status whose running lines are on standard error only ...` |
| running line, pid, socket, args | `parseStatus`, then `verifyLaunch` for the identity's settings | not in the stop set; `daemon-unreachable` | `a status naming another session's socket ...`, `... launch arguments other than the record settings ...` |
| status pid self, 0, 1 | `never` set | `daemon-unreachable` | `a status that names the current process ...` |
| start-date | ISO round trip | `daemon-unreachable` | `a status whose start-date is not an ISO time ...` |
| version | not read (no card rule) | none | none |
| stop receipt | ignored by design; confirmation decides | none | `a stop command that fails is followed by the kill ...` |
| listing `unknown:` string | not an array; during the confirmation it proves nothing and the poll goes on | `daemon-unreachable`, record kept | items 10, `... only on its second call`, `a listing that fails for the whole confirmation bound ...`, `a confirmation listing that fails once ...` (confirmed) |
| row pid, ppid | non-negative safe integers | failed listing | `a listing row whose pid is text ...`, `... parent pid is text ...` |
| row startMs | null or finite number | failed listing | `a listing row whose start time is text ...` |
| null startMs | `unknown`, never ended | `daemon-unreachable` | item 9, `a descendant whose row has no start time ...`, `a daemon alive in the first listing whose row later has no start time ...`, `a confirmation row without a start time proves nothing ...` (the poll goes on) |
| a pid twice | failed listing | `daemon-unreachable` | `a listing that names one pid twice ...` |

### Tests that claim an observed event (rule 5)
| Test | Observation | Mutant and result |
|---|---|---|
| item 2 | kill time is NOW + 15000 | no wait (G9c): kill at NOW, fails |
| `the wait checks its bound before each poll ...` | 150 sleeps, kill at 15000 | no bound (G9a): fixture throws after 400 polls, fails |
| `the wait checks its bound after each listing too ...` | 0 sleeps | no check after the listing (G9b): 1 sleep, fails |
| item 12 | most concurrent runner calls is 1; verbs `status`, `stop` once | no lock (G15): 2 concurrent, fails |
| items 6, 9, 10, 11 and the listing failures | record bytes before equal bytes after | no throw on unsure (G11): record removed, fails |
| item 11 | kill recorded and detail names the pid | gone check removed (G10a): succeeds, fails |
| `a killed pid still listed in the first confirmation listing and gone in the third ...` | 154 listings; the record exists at each of the three confirmation listings, removed after | poll removed (G10c): one listing, `daemon-unreachable`, fails |
| `a killed pid listed for the whole confirmation bound ...` | clock at NOW + 20000, 201 listings, bytes unchanged | bound removed (G10d): the fixture's poll limit throws, class `internal`, fails without a hang |
| `a listing that fails for the whole confirmation bound ...` | last listing 201, clock at NOW + 20000, bytes unchanged | failed listing confirms (G10b): record removed, fails |
| `a confirmation listing that fails once ...` | 153 listings, record removed | poll removed (G10c): `daemon-unreachable`, fails |
| `a confirmation row without a start time proves nothing ...` | 153 listings, record removed | unknown row confirms (G10f): 152 listings, fails |
| `a killed pid that the confirmation finds held by another process ...` | 152 listings, record removed | a later start read as unknown (G3e): polls to the bound, `daemon-unreachable`, fails |
| `the confirmation makes no listing when nothing was killed ...` | 2 listings, 0 sleeps | skip removed (G10g): 3 listings, fails |
| `the confirmation checks its bound after each listing too ...` | 150 sleeps, 152 listings | check before the sleep removed (G10e): 151 sleeps, fails |
| item 7 | kill recorded at a 1000 ms jitter | tolerance below 1000: no kill, fails |
| `a listing of 100000 rows ...` | real elapsed time under 1000 ms | a quadratic child map: expected over a second |

### Word-by-word reading (rule 1)
- R20 "without a registry check": no npm call (item 1). "confirm by pid": after any kill the stop lists every 100 ms until the killed pids are gone or 5000 ms pass. R20 and R31 do not say how many listings a confirmation takes, so a poll to a bound meets the Design words "list again and confirm" in a form that a not yet reaped process cannot defeat. "end by pid what remains after the bound": kills run only after the 15000 ms wait. "print the pids": printing is T1-WEB-DEVTOOLS-CLI (non-goal); the result returns them.
- R31: a failed listing and an unconfirmed pid both keep the record and give `daemon-unreachable`.
- Design "descendants of each": read as the descendants of each live daemon; recorded browsers are ended with their tree by `killProcessTree`.
- Design "with the version of the record": `runBin` takes the bin file; no version selection runs.
- Design "return the daemon pid": returned as `daemonPids`, because item 5 has two (the record's and the replacement).
- Points the card leaves open, read so that less is ended and less written: a status daemon `verifyLaunch` rejects keeps the record; a pid now held by a process started more than 2000 ms earlier is unknown; a record naming another session is `internal`; a session with no record is `refused`; a malformed listing row fails the listing.
- Attempt 2 reading: the confirmation adds no kill and no write; a stop that ends with every killed pid gone is the only one that removes the record, as before. No acceptance item now gets less or more than its words.

### Guard sweep
| Guard | Loosened form | Test that failed |
|---|---|---|
| failed listing | read as no rows | item 10 |
| row pid, ppid, start, duplicate | check removed | the four listing-form tests |
| null start | read as alive | item 9 |
| tolerance `<=` | `<`, and `+ 1` | `... exactly 2000 ms ...`, item 8 |
| later start gone, earlier unknown | both gone; both unknown | `... 2001 ms earlier ...`; item 8 |
| never self, 0, 1 | removed from candidates; from descendants | `a status that names the current process ...`; `the current process, pid 1 and pid 0 ...` |
| status exit code; signal | removed | item 6 exit 1; `... a signal ...` |
| `verifyLaunch` | removed | `... another session's socket ...` |
| ISO start-date | removed | `... not an ISO time ...` |
| finite start-date | removed | equivalent: `toISOString` of NaN throws inside the same try, which sets the same outcome |
| status unreadable, status throw | removed | item 6; `a status that passes its bound ...` |
| walk visited | removed | `a cycle in the parent links ...` |
| walk bound by listing size | removed | equivalent: with `visited` the walk holds distinct pids of the listing; the bound only stops a loosened `visited` from hanging |
| descendant null start | removed | `a descendant whose row has no start time ...` |
| wait bound; check after listing; the wait itself | removed | listed in rule 5 |
| unknown during wait; failed listing during wait | removed | `... row later has no start time ...`; `... only on its second call ...` |
| confirmation gone check | removed | `... gone in the third ...` |
| failed confirmation listing | read as confirmed | `a listing that fails for the whole confirmation bound ...` |
| confirmation poll | one listing only | `a listing that fails for the whole confirmation bound ...`, `... gone in the third ...` |
| confirmation bound | removed | `a listing that fails for the whole confirmation bound ...` (fixture poll limit, no hang) |
| confirmation check before the sleep | removed | `the confirmation checks its bound after each listing too ...` |
| unknown row in the confirmation | read as gone | `a confirmation row without a start time proves nothing ...` |
| no confirmation when nothing was killed | always list | `a set that ends before the bound ...` |
| unconfirmed reported | removed | `a listing that fails for the whole confirmation bound ...` |
| throw on unsure | removed | 23 tests |
| record names another session | removed | `a record whose session id is not its file name ...` |
| remove the record | removed | 17 tests |
| no record refused | stop without a record | `a session with no record is refused ...` |
| session lock | removed | item 12 |
