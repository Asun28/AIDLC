---
id: T1-WEB-RUN-BIN
title: "runBin starts a package bin with process.execPath, an argv array, no shell, a bound and the four privacy variables in the child only, with failureLine, versionLine and one place that turns any error into a class"
status: merged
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
  - R9. IF a command of `aidlc web` fails for any reason, THEN the command shall exit with a non-zero code and print one line `web: <class>: <detail>` whose class is one of `registry-unreachable`, `npm-missing`, `install-failed`, `guide-not-found`, `feature-gate`, `tool-failed`, `chrome-missing`, `daemon-unreachable`, `timeout`, `refused` and, for a failure no other class names, `internal`.
  - R10. The commands of `aidlc web` that run a package bin shall print, before the output of the tool, one line that gives the package, the version that ran, `fresh` or `cached (freshness unverified)`, and the time of the last successful registry check.
acceptance:
  - 1. `tests/infra/web-run-bin.test.ts`, new file: the environment the runner receives holds `DISABLE_TELEMETRY`, `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS`, `CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS` and `CHROME_DEVTOOLS_MCP_NO_CONFIG_DISCOVERY`, each `1` (one generated test per variable). RED on main: the export `runBin` is missing. [R8]
  - 2. `process.env` and the environment object of the deps are deep-equal before and after a call. [R8]
  - 3. The runner is called with `process.execPath` as the command, an argument array whose first entry is the bin file, and `shell` false. [R8]
  - 4. The argument ``a%PATH%&"b`` arrives as one unchanged argv entry. [R8]
  - 5. A real script in a temporary directory that never exits, run through the production runner with an injected bound, ends with a `WebError` of class `timeout`, and its pid is no longer alive. [R8] [R9]
  - 6. A receipt of the production shape for a bin that could not be started (`exitCode` null, `timedOut` false, `[spawn error]` in its stderr) gives class `tool-failed`. [R9]
  - 7. One generated test per class of `WEB_FAILURE_CLASSES`: `failureLine` of a `WebError` of that class matches `^web: <class>: [^\n]+$`. [R9]
  - 8. `failureLine` of an error that is not a `WebError` (a plain `Error`, and an `Error` with the code `EACCES`; one test each) is `web: internal: <its message>`. [R9]
  - 9. A detail that holds a line feed stays one line in `failureLine`. [R9]
  - 10. `versionLine` gives `[web] <package> <version> fresh; last registry check <ISO time>` for a fresh selection. [R10]
  - 11. `versionLine` gives `[web] <package> <version> cached (freshness unverified); last registry check none` for a cached selection with no recorded check. [R10]
depends_on: [T1-WEB-CACHE]
budget: 150
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "version selection (T1-WEB-VERSION)"
  - "the commands that print the two lines (T1-WEB-GUIDANCE-CMD, T1-WEB-DEVTOOLS-CLI)"
hygiene: "Main at c56da31c. Plus T1-WEB-CACHE. `src/probes/exec.ts:290-392`: `createRun` ends the process tree at `timeoutMs`; `needsShell` takes an explicit `shell` (`:419`), and node itself needs none. The production runner resolves a receipt for a command that could not be started and does not reject (`src/probes/exec.ts:198-212` for the synchronous form, `createRun` at `:290-392` for the async one): `exitCode` null, `timedOut` false and `[spawn error] <message>` at the end of its stderr; a run that passed its bound has `timedOut` true. The outer handler of the CLI prints `aidlc: <message>` for an error nobody caught (`src/cli/main.ts`, the last catch of `main`), which spec R9 does not allow for a command of `aidlc web`; `failureLine` therefore takes any error, and the command cards call it for every failure. The two line formats are a freeze point: T1-WEB-GUIDANCE-CMD and T1-WEB-DEVTOOLS-CLI print them. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-RUN-BIN

## Deliverable
`runBin(deps, binFile, args, options)` in `src/delivery/web.ts`, the one place that starts an upstream tool, plus the two line builders every `aidlc web` command prints: `failureLine(error)`, which takes any error, and `versionLine(selection)`.

## Design
- The runner is called as `(process.execPath, [binFile, ...args], { shell: false, cwd, timeoutMs, env })`, where `env` is a copy of the deps environment with the four variables set to `1`. The deps environment and `process.env` are never written.
- `runBin` returns the receipt of a bin that ran (any exit code; the caller classifies its output). It throws `WebError` class `timeout` for `timedOut` and class `tool-failed` for a bin that could not be started.
- `failureLine`: `web: <class>: <detail>` with every line break of the detail made a space; the class of a `WebError` is its own, and any other error has the class `internal` and its message as the detail.
- `versionLine`: `[web] <package> <version> fresh|cached (freshness unverified); last registry check <ISO time>|none`.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-run-bin.test.ts tests/infra/web-cache.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
