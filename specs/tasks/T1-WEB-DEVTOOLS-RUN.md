---
id: T1-WEB-DEVTOOLS-RUN
title: "runTool holds the session lock, launches a missing daemon with the settings and version of the record before the call, and stops the session and any replacement daemon when the read-back does not match"
status: merged
branch: T1-WEB-DEVTOOLS-RUN
worktree: D:\wt\AIDLC\T1-WEB-DEVTOOLS-RUN
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web-devtools.ts
  - tests/infra/web-devtools-run.test.ts
  - changelog.d/T1-WEB-DEVTOOLS-RUN.md
  - specs/tasks/T1-WEB-DEVTOOLS-RUN.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-run.test.ts tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-checks.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R17. WHEN `aidlc web devtools run` finds that the daemon of its session is not running, the adapter shall launch it again with the fixed launch settings and the version of the ownership record before it calls the tool.
  - R18. IF the daemon that served a tool call reports another session or launch arguments other than the fixed launch settings, THEN the adapter shall stop that session by the path of R20 with that daemon among the pids it watches, print no tool output and exit with class `daemon-unreachable`.
  - R19. The adapter shall run the operations of one DevTools session, stop and cleanup included, one at a time under a lock of that session that only its holder releases and that no other operation takes while the holder is alive.
acceptance:
  - 1. `tests/infra/web-devtools-run.test.ts`, new file: a call with the tool `stop` and one with the argument `--workspace=/` end with class `refused` and no runner call (one test each; the full list is proven by T1-WEB-DEVTOOLS-CHECKS). RED on main: the export `runTool` is missing. [R17]
  - 2. When `status` says that no daemon of the session runs, `runTool` launches it with `launchArgs` of the record and the version and bin of the record, with the patterns of the record and no default added again, accepts it as `startSession` does, writes the new daemon to the record, runs the two probe calls of T1-WEB-DEVTOOLS-ALLOW-URL with the listing and the pid write after each, and only then calls the tool; it makes no registry call. The test compares the complete sequence of commands. [R17]
  - 3. A valid call reaches the tool as the tool name, the arguments of the caller unchanged, then `--sessionId` and the session id; it returns the tool output unchanged, and the record holds the browser pids found after the call as `{ pid, startMs: null }`. [R17]
  - 4. A `status` before the call that names a running daemon of the session whose pid or launch arguments differ from the record: no tool call is made, the pid joins the identity, the stop runs and the class is `daemon-unreachable`. [R18]
  - 5. When the `status` after the call reports the one-entry array `--viaCli` under another pid than the record holds (the daemon died after the check before the call and the tool restarted it): that pid joins the identity before the failure is thrown, the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it with both daemons in the set of the stop, the result holds no tool output and the class is `daemon-unreachable`. [R18]
  - 6. When the `status` after the call reports a `socket=` value without the session id: no pid is learned from it, no tool output is returned, the stop runs and the class is `daemon-unreachable`. [R18]
  - 7. When the `status` after the call fails or cannot be parsed: no pid is taken from it, no tool output is returned, the stop runs and the class is `daemon-unreachable`; with a `status` that also fails in the stop, the record stays. [R18]
  - 8. After the call, the pid `status` reports and the descendants of the recorded and of the reported daemon join the identity, and then the record, before the daemon is checked, so a check that fails loses no pid. [R18]
  - 9. Two concurrent `runTool` calls of one session: the runner calls of the second start after those of the first end. [R19]
  - 10. A `runTool` and a `stopSession` of one session, in both controlled orders: when the run takes the lock first it completes before the stop starts, and when the stop takes it first and removes the record the run ends with class `refused`. [R19]
  - 11. A tool call that passes its bound ends with class `timeout`, and one that exits with a code other than 0 or by a signal with class `tool-failed`; each returns no tool output, and the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it. [R19]
  - 12. A tool call that passes its bound while the tool started a daemon in place of the launched one (`status` names another pid during the cleanup): the replacement and its descendants are in the set of that stop too. [R19]
  - 13. When the stop cannot confirm (a pid stays listed, or a `status` cannot be read in the stop): the failure keeps its class, its detail names the groups of the stop (still listed, not confirmed, not in the record), and the record stays. [R19]
  - 14. An interrupt through the injected `onInterrupt` during the tool call: the call in flight ends, what it and the calls before it learned is in the identity, no further call or record write starts, and the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it. [R19]
  - 15. A record write that fails once after the call: the pids learned are in the identity before the write, the failure has class `internal`, no tool output is returned, and the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it. [R19]
depends_on: [T1-WEB-DEVTOOLS-ALLOW-URL, T1-WEB-DEVTOOLS-CHECKS]
budget: 185
size_exception: "approved by the owner (asun28) in the session on 2026-11-29, who chose 13 cards with 1 exception, and kept on 2026-11-30 with 15 cards and 1 exception: the lock, the launch before the call and the read-back with its cleanup are one safety unit, since the upstream CLI starts a missing daemon with default arguments on any tool call, and a run that ships without one of them can leave a daemon with CrUX on and without the workspace and URL limits"
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "the refusal list and the comparison rules themselves (T1-WEB-DEVTOOLS-CHECKS)"
  - "the CLI commands (T1-WEB-DEVTOOLS-CLI)"
  - "a check of the address in a tool argument (the browser enforces the allowed patterns)"
hygiene: "Main at c56da31c. Plus the cards before it. Upstream 1.14.0, read as data: `chrome-devtools.js:142-144` starts a missing daemon with default arguments on a tool call, which is why the adapter launches first (R17), holds the lock from the check before the call to the last record write (R19) and reads the session and the arguments back afterwards (R18). A daemon the tool restarted has a new pid that no record names, so the read-back takes its pid from `status` and its descendants from the process listing before the stop (Codex finding 5). Such a daemon still has usage statistics off, because the adapter sets the variable in the environment of every child and the daemon inherits it; CrUX, the workspaces and the allowed patterns are at their defaults, and a tool call it served has already run, which the adapter reports and cannot undo. Measured on 2026-11-29 and 2026-11-30 on the coordinator machine (Windows 11, Chrome 158, `chrome-devtools-mcp` 1.14.0): `start` with the fixed settings exits 0 in about 2 s and prints its notices on standard error; `status` then prints `chrome-devtools-mcp daemon is running.`, a line `pid=<n> socket=<path that holds the session id> start-date=<ISO time> version=1.14.0`, and a line `args=[--viaCli, --headless, --isolated, --allowed-url-pattern=*://localhost:*/*, --allowed-url-pattern=*://127.0.0.1:*/*, --no-performance-crux, --no-usage-statistics, --filesystem-root=<worktree>, --filesystem-root=<capture directory>]` written as a JSON array of strings: `--workspace <dir>` is reported as `--filesystem-root=<dir>`, `--allowedUrlPattern <p>` as `--allowed-url-pattern=<p>`, and the session id is not in the array (the daemon gets it through its environment, `daemon/client.js:97`). No browser process exists until the first tool call; after it seven chrome.exe processes are descendants of the daemon pid. `stop` ended the daemon and all seven within 2 s; `status` then prints `chrome-devtools-mcp daemon is not running.` A daemon the upstream CLI starts itself on a tool call reports the one-entry array `--viaCli`. `tests/infra/update-json.test.ts:221-233`: the session lock is the holder record of `recordLock`, no second scheme. The text of this card was checked against the merged code before its start (round 9 of the card review, 9 must findings, all applied): the identity exists before the guard; every awaited call is a step that says what it learned; a daemon launched again is accepted and probed before the tool call; pids are learned and written before the read-back decides; and when the stop cannot confirm, the guard throws a new error with the class of the failure, the failure as its cause and the groups of the stop in its detail. try/catch: the whole locked section after the record is read runs inside `guardSession`; a mismatch is a `WebError` and takes the same path; the lock release swallows only its own failure. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run. Second and third pass of that review on 2026-11-30 (6 more must findings on the DevTools cards, then 1 on the probe address, all applied) before this card started."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-RUN

## Deliverable
`runTool(deps, sessionId, tool, args)` in `src/delivery/web-devtools.ts`: the entry point for a tool call that a caller gives.

## Design
- Before any process and before the lock: `refuseToolArgs(tool, args)`.
- Under the session lock (`recordLock` on `<state>/web/devtools/<session id>.op.json`, wait 180000 ms): read and check the ownership record (none: class `refused`) and make the identity `{ record, pids: [] }` before entering `guardSession`, which holds everything that follows. Every awaited call of the action goes through `step(call, learn)`: a `status` learns the pid it reports when its socket holds the session id, a listing learns the descendants, any other call learns nothing. What a call learned joins the identity before the interrupt check and before any record write. After an interrupt the step in flight ends, no further call or write starts, and the guard runs the stop once.
- Before the call, read `status`. No daemon of the session runs: launch with `launchArgs(record)` and the version and bin of the record, with the patterns the record holds and no default added again; accept the daemon as `startSession` does (the session, the settings through `verifyLaunch`, the version, the pid alive with a start that agrees with the reported date); write the new daemon to the record; run the two probe calls of T1-WEB-DEVTOOLS-ALLOW-URL with the listing and the pid write after each. A daemon runs and its pid and settings are those of the record: go on. Anything else is a mismatch.
- The call: `<tool> <args...> --sessionId <session id>` through `runBin` with the cache root as working directory, bound 150000 ms. Then, whatever the call returned: read `status` and learn its pid; list the processes and learn the descendants of the recorded and of the reported daemon; write the pids the record lacks as `{ pid, startMs: null }`; and only then decide: the receipt of the tool (a code other than 0 or a signal is `tool-failed`), `verifyLaunch` with the session id and the settings of the record, and the pid equal to the recorded daemon. The output of the tool is returned only when every check and every write succeeded.
- A mismatch (another pid, other launch arguments such as the one-entry `--viaCli`, a socket without the session id), a `status` that fails, or output that cannot be parsed: no tool output, and class `daemon-unreachable` thrown into the guard. A pid that a parsed `status` reports joins the identity first when its socket holds the session id, whatever its launch arguments; an answer that cannot be parsed gives no pid.
- Classes: an error a call throws keeps its class; a record write that fails is `internal`; the guard runs `stopLocked` once with the record and the pids of the identity, and when that stop cannot confirm it throws a new error with the class of the failure, the failure as its cause and the groups of the stop in its detail. The record is removed only when the stop confirmed.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-run.test.ts tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-checks.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
