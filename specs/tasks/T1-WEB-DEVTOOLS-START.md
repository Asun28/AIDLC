---
id: T1-WEB-DEVTOOLS-START
title: "startSession creates a session id with a new run identifier, launches the DevTools daemon with the fixed launch settings and writes the ownership record under the state directory"
status: todo
branch: T1-WEB-DEVTOOLS-START
worktree: D:\wt\AIDLC\T1-WEB-DEVTOOLS-START
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web-devtools.ts
  - tests/infra/web-devtools-start.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T1-WEB-DEVTOOLS-START.md
  - specs/tasks/T1-WEB-DEVTOOLS-START.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-start.test.ts tests/infra/web-run-bin.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R14. WHEN `aidlc web devtools start` runs, the adapter shall create a session id that holds a new random run identifier, launch the daemon with the fixed launch settings, and write an ownership record (session id, package version, daemon pid, start time, workspace and capture directory) under the state directory.
  - R15. The fixed launch settings shall be the session id, usage statistics off, CrUX off, the worktree and the capture directory as the only workspaces, and headless mode and the isolated profile passed as explicit flags, the same in every launch.
acceptance:
  - 1. `tests/infra/web-devtools-start.test.ts`, new file, with a recording runner: after `startSession` the ownership record holds the session id, the package, the version, the daemon pid, the daemon start time, the start time, the workspace and the capture directory, and parses with its schema. RED on main: the module `src/delivery/web-devtools.ts` does not exist. [R14]
  - 2. One generated test per fixed launch setting (`--sessionId <id>`, `--no-usage-statistics`, `--no-performance-crux`, `--headless`, `--isolated`, `--workspace <worktree>`, `--workspace <capture directory>`): the argv of the `start` call holds it. [R15]
  - 3. The `start` argv holds no `--workspace` other than those two. [R15]
  - 4. Two `startSession` calls for one worktree give two session ids and two records. [R14]
  - 5. The session id matches `^[a-f0-9-]+$`, the form the tool accepts. [R14]
  - 6. The capture directory lies outside the worktree, under the cache root. [R15]
  - 7. A `status` output without `pid=` ends with a `WebError` of class `daemon-unreachable` and leaves no record. [R14]
  - 8. A `start` output that holds "Could not find Google Chrome executable" ends with class `chrome-missing`. [R14]
  - 9. `npm run check:tree` passes: `docs/ARCHITECTURE.md` names `web-devtools.ts` in the paragraph of `src/delivery/`. [R14] [dod arm 2]
depends_on: [T1-WEB-RUN-BIN]
budget: 150
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "stopping a session and the cleanup guard (T1-WEB-DEVTOOLS-STOP)"
  - "running a tool (T1-WEB-DEVTOOLS-RUN)"
  - "the CLI commands (T1-WEB-DEVTOOLS-CLI)"
  - "an idle bound and `--allowedUrlPattern` (open points of the intent, Corrections)"
hygiene: "Main at 126f485c plus T1-WEB-CACHE and T1-WEB-RUN-BIN. Upstream `chrome-devtools-mcp` 1.14.0, read as data on 2026-11-29: `chrome-devtools.js:21` adds `--viaCli`; `:46-55` the hidden `--sessionId` must match `^[a-fA-F0-9-]+$`; `:85-91` `start` stops a running daemon of the session and starts one; `:93-102` `status` prints `chrome-devtools-mcp daemon is running.`, then `pid=<n> socket=<path> start-date=<date> version=<x.y.z>`, then `args=<JSON array>`, or `chrome-devtools-mcp daemon is not running.`; `:142-144` a tool call on a missing daemon starts it with default arguments; `mcp-options.js:212-219` `--workspace` is repeatable (an alias of filesystemRoot); `client.js:94-97` the daemon is detached. `start --help` of 1.14.0 lists `--headless`, `--isolated`, `--usageStatistics`, `--performanceCrux` and no idle timeout. ARCHITECTURE.md: the sentence goes in the `src/delivery/` paragraph (line 24 on main, no pin). try/catch: a failure throws; the cleanup guard arrives with T1-WEB-DEVTOOLS-STOP. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`."
doc_sync: docs/ARCHITECTURE.md
---

# T1-WEB-DEVTOOLS-START

## Deliverable
`startSession(deps, options)` in the new file `src/delivery/web-devtools.ts`, with the ownership record schema and the exported `LAUNCH_SETTINGS`, the one definition of the fixed launch settings.

## Design
- Session id: `randomUUID()`. The version and the bin file are passed in by the caller.
- Launch: `runBin` with `start --sessionId <id> --no-usage-statistics --no-performance-crux --headless --isolated --workspace <worktree> --workspace <capture directory>`, bound 30000 ms. The capture directory is `<cache root>/captures/<session id>/`, created before the launch.
- Then `status --sessionId <id>` (bound 15000 ms) is parsed for pid, start date, version and args; the record `<state>/web/devtools/<session id>.json` is written through `updateJson`.
- ARCHITECTURE.md: one sentence in the `src/delivery/` paragraph that names `web-devtools.ts` and what it owns.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-start.test.ts tests/infra/web-run-bin.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
