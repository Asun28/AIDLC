---
id: T1-WEB-DEVTOOLS-RUN
title: "runTool refuses lifecycle and launch arguments, holds the session lock, launches a missing daemon with the fixed settings and the recorded version before the call, and stops a daemon that reports other launch arguments"
status: todo
branch: T1-WEB-DEVTOOLS-RUN
worktree: D:\wt\AIDLC\T1-WEB-DEVTOOLS-RUN
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web-devtools.ts
  - tests/infra/web-devtools-run.test.ts
  - changelog.d/T1-WEB-DEVTOOLS-RUN.md
  - specs/tasks/T1-WEB-DEVTOOLS-RUN.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-run.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R16. WHEN `aidlc web devtools run <session> <tool> [args]` receives a lifecycle command as the tool, or an argument that names the session, a configuration file or a launch setting, the command shall refuse it with class `refused` before it starts any process.
  - R17. WHEN `aidlc web devtools run` finds that the daemon of its session is not running, the adapter shall launch it again with the fixed launch settings and the version of the ownership record before it calls the tool.
  - R18. IF the daemon that served a tool call reports launch arguments other than the fixed launch settings, THEN the adapter shall stop that daemon, print no tool output and exit with class `daemon-unreachable`.
  - R19. The adapter shall run the operations of one DevTools session one at a time under a lock of that session.
acceptance:
  - 1. `tests/infra/web-devtools-run.test.ts`, new file: 13 generated tests at module scope, one per refused form (the tools `start`, `stop`, `status`; the arguments `--sessionId`, `--config`, `--usageStatistics`, `--no-usage-statistics`, `--performanceCrux`, `--workspace`, `--filesystemRoot`, `--headless`, `--isolated`, `--allowUnrestrictedPaths`): class `refused` and no runner call. RED on main: the export `runTool` is missing. [R16]
  - 2. A refused argument written as `--workspace=/` and one written as `--no-headless` are refused the same way (one test each). [R16]
  - 3. With the daemon pid of the record ended, `runTool` launches the daemon with the settings of `LAUNCH_SETTINGS` and the version of the record before the tool call, and makes no registry call. [R17]
  - 4. When the `status` after the call reports arguments in which a fixed launch setting is missing or has another value, the session is stopped, the result holds no tool output and the class is `daemon-unreachable`. [R18]
  - 5. An `args=` line that cannot be parsed is treated as the mismatch of item 4. [R18]
  - 6. Two concurrent `runTool` calls of one session: the runner calls of the second start after those of the first end. [R19]
  - 7. A `runTool` whose tool call outlives its bound ends with class `timeout` and leaves no live pid of the session and no record. [R19]
  - 8. A valid call returns the tool output unchanged, and the record holds the browser pids found after the call. [R17]
depends_on: [T1-WEB-DEVTOOLS-STOP]
budget: 185
size_exception: "approved by the owner (asun28) in the session on 2026-11-29, who chose 13 cards with 1 exception: R16 to R19 are one safety unit, since the upstream CLI starts a missing daemon with default arguments on any tool call, and a run command that ships without any one of the four rules can start the daemon with usage statistics and CrUX on and without the workspace limits"
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "the CLI commands (T1-WEB-DEVTOOLS-CLI)"
  - "a navigation check on the arguments of a tool"
  - "`--allowedUrlPattern` (open point of the intent, Corrections)"
hygiene: "Main at 126f485c plus the cards before it. Upstream 1.14.0, read as data: `chrome-devtools.js:142-144` starts a missing daemon with default arguments on a tool call, which is why the adapter launches first (R17), holds the lock across the check and the call (R19) and reads the arguments back afterwards (R18); `:58` strict mode already refuses unknown flags; `:93-102` the `status` lines. `tests/infra/update-json.test.ts:221-233`: the session lock is the holder record of `recordLock`, no second scheme. Before this card is dispatched the coordinator captures the `args=` line of a real 1.14.0 session started with the fixed settings and adds it to this card by amendment if its form differs from a JSON array of flag strings. try/catch: a failed parse of the reported arguments counts as a mismatch, so the session stops (fail closed); the guard rethrows the original error; the lock release swallows a release failure. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-RUN

## Deliverable
`runTool(deps, sessionId, tool, args)` in `src/delivery/web-devtools.ts`: the only way a tool call reaches the DevTools CLI.

## Design
- Refused before any process: the tool names `start`, `stop` and `status`, and any argument whose flag name is a session, configuration or launch control. The name is compared after removing the leading dashes, a leading `no-`, everything from `=`, every dash, and case: `sessionid`, `config`, `watchconfig`, `usagestatistics`, `performancecrux`, `workspace`, `filesystemroot`, `headless`, `isolated`, `allowunrestrictedpaths`.
- Then: take the session lock (`recordLock` on `<state>/web/devtools/<session id>.op.json`, wait 180000 ms); read the ownership record; when the daemon pid has ended, launch with `LAUNCH_SETTINGS` and the version of the record and write the new pid to the record; call the tool through `runBin` inside `guardSession`, bound 150000 ms; read `status` and compare each fixed launch setting by name and value, in any order; write the browser pids to the record; release the lock.
- A mismatch or an `args=` line that cannot be parsed: `stopSession`, no tool output, class `daemon-unreachable`.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-run.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
