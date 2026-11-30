---
id: T1-WEB-DEVTOOLS-RUN
title: "runTool holds the session lock, launches a missing daemon with the settings and version of the record before the call, and stops the session and any replacement daemon when the read-back does not match"
status: todo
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
  - 2. With the daemon pid of the record ended, `runTool` launches the daemon with `launchArgs` of the record and the version of the record before the tool call, writes the new pid to the record and makes no registry call. [R17]
  - 3. When the `status` after the call reports the one-entry array `--viaCli` under another pid than the record holds (the daemon died after the launch check and the tool restarted it): that daemon and its descendants join the set of `stopLocked`, the stop of the tool runs, the record is removed when no pid of the set is listed, the result holds no tool output and the class is `daemon-unreachable`. [R18]
  - 4. When the `status` after the call reports a `socket=` value without the session id, the outcome is that of item 3. [R18]
  - 5. When the `status` after the call fails or cannot be parsed, the outcome is that of item 3. [R18]
  - 6. Two concurrent `runTool` calls of one session: the runner calls of the second start after those of the first end. [R19]
  - 7. A `runTool` and a `stopSession` of one session started together do not overlap: the runner calls of one start after those of the other end, and the run that comes second ends with class `refused` because the session has no record. [R19]
  - 8. A `runTool` whose tool call passes its bound ends with class `timeout`, and the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it. [R19]
  - 9. The same with a daemon the tool started in place of the launched one (`status` names another pid during the cleanup): the replacement and its descendants are in the set of that stop too. [R19]
  - 10. A tool call that passes its bound while `status` cannot be read: the stop of the tool runs, the record stays, and the failure keeps class `timeout` and names what it could not confirm. [R19]
  - 11. An interrupt through the injected `onInterrupt` during the tool call: the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it. [R19]
  - 12. A record write that fails once after the call: the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it. [R19]
  - 13. A valid call reaches the tool as the tool name, the arguments of the caller unchanged, then `--sessionId` and the session id; it returns the tool output unchanged, and the record holds the browser pids found after the call as `{ pid, startMs: null }`. [R17]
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
hygiene: "Main at c56da31c. Plus the cards before it. Upstream 1.14.0, read as data: `chrome-devtools.js:142-144` starts a missing daemon with default arguments on a tool call, which is why the adapter launches first (R17), holds the lock from the liveness check to the last record write (R19) and reads the session and the arguments back afterwards (R18). A daemon the tool restarted has a new pid that no record names, so the read-back takes its pid from `status` and its descendants from the process listing before the stop (Codex finding 5). Such a daemon still has usage statistics off, because the adapter sets the variable in the environment of every child and the daemon inherits it; CrUX, the workspaces and the allowed patterns are at their defaults, and a tool call it served has already run, which the adapter reports and cannot undo. Measured on 2026-11-29 and 2026-11-30 on the coordinator machine (Windows 11, Chrome 158, `chrome-devtools-mcp` 1.14.0): `start` with the fixed settings exits 0 in about 2 s and prints its notices on standard error; `status` then prints `chrome-devtools-mcp daemon is running.`, a line `pid=<n> socket=<path that holds the session id> start-date=<ISO time> version=1.14.0`, and a line `args=[--viaCli, --headless, --isolated, --allowed-url-pattern=*://localhost:*/*, --allowed-url-pattern=*://127.0.0.1:*/*, --no-performance-crux, --no-usage-statistics, --filesystem-root=<worktree>, --filesystem-root=<capture directory>]` written as a JSON array of strings: `--workspace <dir>` is reported as `--filesystem-root=<dir>`, `--allowedUrlPattern <p>` as `--allowed-url-pattern=<p>`, and the session id is not in the array (the daemon gets it through its environment, `daemon/client.js:97`). No browser process exists until the first tool call; after it seven chrome.exe processes are descendants of the daemon pid. `stop` ended the daemon and all seven within 2 s; `status` then prints `chrome-devtools-mcp daemon is not running.` A daemon the upstream CLI starts itself on a tool call reports the one-entry array `--viaCli`. `tests/infra/update-json.test.ts:221-233`: the session lock is the holder record of `recordLock`, no second scheme. try/catch: the whole locked section runs inside `guardSession`, which rethrows the original error after its stop; a mismatch is a `WebError` and takes the same path; the lock release swallows only its own failure. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run. Second and third pass of that review on 2026-11-30 (6 more must findings on the DevTools cards, then 1 on the probe address, all applied) before this card started."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-RUN

## Deliverable
`runTool(deps, sessionId, tool, args)` in `src/delivery/web-devtools.ts`: the only way a tool call reaches the DevTools CLI.

## Design
- Before any process and before the lock: `refuseToolArgs(tool, args)`.
- Then, under the session lock (`recordLock` on `<state>/web/devtools/<session id>.op.json`, wait 180000 ms) and inside `guardSession` from the first step to the last: read the ownership record (none: class `refused`); when the daemon pid has ended, launch with `launchArgs(record)` and the version of the record and write the new pid; call the tool through `runBin` as `<tool> <args...> --sessionId <session id>` with the cache root as working directory, bound 150000 ms; read `status` and run `verifyLaunch` with the session id and settings of the record; write the browser pids (the descendants of the daemon pid) to the record.
- A mismatch, a `status` that fails, or output that cannot be parsed: take the pid `status` reports, when it reports one, and its descendants into the stop set beside the pids of the record; `stopLocked`; no tool output; class `daemon-unreachable` with the reason.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-run.test.ts tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-checks.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
