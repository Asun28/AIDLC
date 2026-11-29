---
id: T1-WEB-RUN-BIN
title: "runBin starts a package bin with process.execPath, an argv array, no shell, a bound and the four privacy variables in the child only, with failureLine and versionLine"
status: todo
branch: T1-WEB-RUN-BIN
worktree: D:\wt\AIDLC\T1-WEB-RUN-BIN
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web.ts
  - tests/infra/web-run-bin.test.ts
  - changelog.d/T1-WEB-RUN-BIN.md
  - specs/tasks/T1-WEB-RUN-BIN.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-run-bin.test.ts tests/infra/web-cache.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R8. The adapter shall start a package bin with `process.execPath` and an argv array, with no shell, within a bounded time, and with the variables `DISABLE_TELEMETRY`, `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS`, `CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS` and `CHROME_DEVTOOLS_MCP_NO_CONFIG_DISCOVERY` set in the environment of that child only.
  - R9. IF a command of `aidlc web` fails, THEN the command shall exit with a non-zero code and print one line `web: <class>: <detail>` whose class is one of `registry-unreachable`, `npm-missing`, `install-failed`, `guide-not-found`, `feature-gate`, `tool-failed`, `chrome-missing`, `daemon-unreachable`, `timeout` and `refused`.
  - R10. The commands of `aidlc web` shall print, before the output of the tool, one line that gives the package, the version that ran, `fresh` or `cached (freshness unverified)`, and the time of the last successful registry check.
acceptance:
  - 1. `tests/infra/web-run-bin.test.ts`, new file: the environment the runner receives holds `DISABLE_TELEMETRY`, `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS`, `CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS` and `CHROME_DEVTOOLS_MCP_NO_CONFIG_DISCOVERY`, each `1` (one generated test per variable). RED on main: the export `runBin` is missing. [R8]
  - 2. `process.env` and the environment object of the deps are deep-equal before and after a call. [R8]
  - 3. The runner is called with `process.execPath` as the command, an argument array whose first entry is the bin file, and `shell` false. [R8]
  - 4. The argument ``a%PATH%&"b`` arrives as one unchanged argv entry. [R8]
  - 5. A real script in a temporary directory that never exits, run through the production runner with an injected bound, ends with a `WebError` of class `timeout`, and its pid is no longer alive. [R8] [R9]
  - 6. One generated test per class of `WEB_FAILURE_CLASSES`: `failureLine` matches `^web: <class>: [^\n]+$`. [R9]
  - 7. A detail that holds a line feed stays one line in `failureLine`. [R9]
  - 8. `versionLine` gives `[web] <package> <version> fresh; last registry check <ISO time>` for a fresh selection. [R10]
  - 9. `versionLine` gives `[web] <package> <version> cached (freshness unverified); last registry check none` for a cached selection with no recorded check. [R10]
depends_on: [T1-WEB-CACHE]
budget: 140
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "version selection (T1-WEB-VERSION)"
  - "the commands that print the two lines (T1-WEB-GUIDANCE-CMD, T1-WEB-DEVTOOLS-CLI)"
hygiene: "Main at 126f485c plus T1-WEB-CACHE. `src/probes/exec.ts:290-392`: `createRun` ends the process tree at `timeoutMs`; `needsShell` takes an explicit `shell` (`:419`), and node itself needs none. The two line formats are a freeze point: T1-WEB-GUIDANCE-CMD and T1-WEB-DEVTOOLS-CLI print them. No try/catch is added: a runner rejection propagates, and a timeout becomes `WebError` class `timeout` where the runner reports it. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-RUN-BIN

## Deliverable
`runBin(deps, binFile, args, options)` in `src/delivery/web.ts`, the one place that starts an upstream tool, plus the two line builders every `aidlc web` command prints: `failureLine(error)` and `versionLine(selection)`.

## Design
- The runner is called as `(process.execPath, [binFile, ...args], { shell: false, cwd, timeoutMs, env })`, where `env` is a copy of the deps environment with the four variables set to `1`. The deps environment and `process.env` are never written.
- `failureLine`: `web: <class>: <detail>` with every line break of the detail made a space.
- `versionLine`: `[web] <package> <version> fresh|cached (freshness unverified); last registry check <ISO time>|none`.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-run-bin.test.ts tests/infra/web-cache.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
