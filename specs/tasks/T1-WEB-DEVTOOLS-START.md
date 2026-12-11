---
id: T1-WEB-DEVTOOLS-START
title: "startSession writes the ownership record before the launch, launches the DevTools daemon with the fixed launch settings and adds the daemon pid to the record"
status: merged
branch: T1-WEB-DEVTOOLS-START
worktree: D:\wt\AIDLC\T1-WEB-DEVTOOLS-START
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web-devtools.ts
  - tests/infra/web-devtools-start.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T1-WEB-DEVTOOLS-START.md
  - specs/tasks/T1-WEB-DEVTOOLS-START.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-start.test.ts tests/infra/web-devtools-checks.test.ts tests/infra/web-run-bin.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R14. WHEN `aidlc web devtools start` runs, the adapter shall create a session id that holds a new random run identifier, write an ownership record (session id, package version with its selection state and check time, workspace, capture directory and allowed URL patterns) under the state directory before the launch, launch the daemon with the fixed launch settings, and add the daemon pid and its start time to the record.
  - R15. The fixed launch settings shall be the session id, usage statistics off, CrUX off, the worktree and the capture directory as the only workspaces, the allowed URL patterns of R32, and headless mode and the isolated profile passed as explicit flags, the same in every launch.
acceptance:
  - 1. `tests/infra/web-devtools-start.test.ts`, new file, with a recording runner: when the `start` call of the tool begins, the ownership record already exists and holds the session id, the package, the version with its selection state and check time, the workspace, the capture directory and the allowed URL patterns, with no pid. RED on main: the module `src/delivery/web-devtools.ts` does not exist. [R14]
  - 2. After `startSession` the record also holds the daemon pid and the daemon start time and parses with its schema. [R14]
  - 3. One generated test per fixed launch setting (`--sessionId <id>`, `--no-usage-statistics`, `--no-performance-crux`, `--headless`, `--isolated`, `--workspace <worktree>`, `--workspace <capture directory>`, and one `--allowedUrlPattern <pattern>` per pattern given): the argv of the `start` call holds it. [R15]
  - 4. The `start` argv holds no `--workspace` other than those two and no `--allowedUrlPattern` other than the patterns given. [R15]
  - 5. Two `startSession` calls for one worktree give two session ids, each matching `^[a-f0-9-]+$`, and two records. [R14]
  - 6. The capture directory lies outside the worktree, under the cache root. [R15]
  - 7. A `status` output without `pid=` ends with a `WebError` of class `daemon-unreachable` and keeps the record written before the launch, so a later stop can end what was launched. [R14]
  - 8. A `start` output that holds "Could not find Google Chrome executable" ends with class `chrome-missing`. [R14]
  - 9. A record write that fails before the launch ends with class `internal` and starts no process. [R14]
  - 10. `npm run check:tree` passes: `docs/ARCHITECTURE.md` names `web-devtools.ts` in the paragraph of `src/delivery/`. [R14] [dod arm 2]
depends_on: [T1-WEB-RUN-BIN, T1-WEB-DEVTOOLS-CHECKS]
budget: 150
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "stopping a session (T1-WEB-DEVTOOLS-STOP) and the cleanup of a start that fails after the launch (T1-WEB-DEVTOOLS-GUARD)"
  - "the default patterns, the `--allow-url` option and the probe (T1-WEB-DEVTOOLS-ALLOW-URL)"
  - "running a tool (T1-WEB-DEVTOOLS-RUN)"
  - "the CLI commands (T1-WEB-DEVTOOLS-CLI)"
  - "an idle bound"
hygiene: "Main at c56da31c. Plus T1-WEB-CACHE, T1-WEB-RUN-BIN and T1-WEB-DEVTOOLS-CHECKS (`parseStatus`). Upstream `chrome-devtools-mcp` 1.14.0, read as data: `chrome-devtools.js:21` adds `--viaCli`; `:46-55` the hidden `--sessionId` must match `^[a-fA-F0-9-]+$`; `:85-91` `start` stops a running daemon of the session and starts one; `:142-144` a tool call on a missing daemon starts it with default arguments; `mcp-options.js:212-219` `--workspace` is repeatable; `client.js:94-97` the daemon is detached. `start --help` of 1.14.0 lists no idle timeout. Measured on 2026-11-29 and 2026-11-30 on the coordinator machine (Windows 11, Chrome 158, `chrome-devtools-mcp` 1.14.0): `start` with the fixed settings exits 0 in about 2 s and prints its notices on standard error; `status` then prints `chrome-devtools-mcp daemon is running.`, a line `pid=<n> socket=<path that holds the session id> start-date=<ISO time> version=1.14.0`, and a line `args=[--viaCli, --headless, --isolated, --allowed-url-pattern=*://localhost:*/*, --allowed-url-pattern=*://127.0.0.1:*/*, --no-performance-crux, --no-usage-statistics, --filesystem-root=<worktree>, --filesystem-root=<capture directory>]` written as a JSON array of strings: `--workspace <dir>` is reported as `--filesystem-root=<dir>`, `--allowedUrlPattern <p>` as `--allowed-url-pattern=<p>`, and the session id is not in the array (the daemon gets it through its environment, `daemon/client.js:97`). No browser process exists until the first tool call; after it seven chrome.exe processes are descendants of the daemon pid. `stop` ended the daemon and all seven within 2 s; `status` then prints `chrome-devtools-mcp daemon is not running.` A daemon the upstream CLI starts itself on a tool call reports the one-entry array `--viaCli`. The record is written before the launch because a launch whose record was never written would leave a daemon nothing names (Codex finding 2). try/catch: every failure leaves as a `WebError` (`internal` for a record that cannot be written); nothing is swallowed. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run."
doc_sync: docs/ARCHITECTURE.md
---

# T1-WEB-DEVTOOLS-START

## Deliverable
`startSession(deps, options)` in the new file `src/delivery/web-devtools.ts`, with the ownership record schema and the exported `launchArgs(record)`, the one definition of the fixed launch settings.

## Design
- Session id: `randomUUID()`. The caller passes the selection (version, `fresh` or `cached`, check time), the bin file, the workspace and the allowed URL patterns.
- Order: create the capture directory `<cache root>/captures/<session id>/`; write the record `<state>/web/devtools/<session id>.json` through `updateJson`, without a pid; launch through `runBin` with `start` and `launchArgs(record)`, bound 30000 ms; run `status --sessionId <id>` (bound 15000 ms) and read it with `parseStatus`; add the daemon pid and its start time to the record.
- `launchArgs(record)`: `--sessionId <id> --no-usage-statistics --no-performance-crux --headless --isolated --workspace <worktree> --workspace <capture directory>` and one `--allowedUrlPattern <pattern>` per pattern of the record.
- ARCHITECTURE.md: one sentence in the `src/delivery/` paragraph that names `web-devtools.ts` and what it owns.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-start.test.ts tests/infra/web-devtools-checks.test.ts tests/infra/web-run-bin.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
