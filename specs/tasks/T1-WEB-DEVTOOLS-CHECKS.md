---
id: T1-WEB-DEVTOOLS-CHECKS
title: "The two pure checks of a DevTools session: refuseToolArgs for lifecycle commands and launch options, and verifyLaunch for the status output of a daemon"
status: merged
branch: T1-WEB-DEVTOOLS-CHECKS
worktree: D:\wt\AIDLC\T1-WEB-DEVTOOLS-CHECKS
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web-devtools-checks.ts
  - tests/infra/web-devtools-checks.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T1-WEB-DEVTOOLS-CHECKS.md
  - specs/tasks/T1-WEB-DEVTOOLS-CHECKS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-checks.test.ts tests/infra/web-cache.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R16. WHEN `aidlc web devtools run <session> <tool> [args]` receives a lifecycle command as the tool, or an argument that names the session, a configuration file or any launch option of the tool or its alias, the command shall refuse it with class `refused` before it starts any process.
  - R18. WHEN given the `status` output of a daemon and the session id and fixed launch settings it was launched with, the check shall report a mismatch for another session, a missing or changed setting, an extra workspace or allowed pattern, a daemon that is not running, and output it cannot parse.
acceptance:
  - 1. `tests/infra/web-devtools-checks.test.ts`, new file: one generated test at module scope per lifecycle tool name (`start`, `stop`, `status`): `refuseToolArgs` throws a `WebError` of class `refused`. RED on main: the module does not exist. [R16]
  - 2. One generated test per launch option name of the list in the Design section, written as `--<name>`: class `refused`. [R16]
  - 3. One test per written form of one option: `--workspace=/`, `--no-headless`, `--filesystem-root=/` and `--allowed-url-pattern=*`: class `refused`. [R16]
  - 4. Twelve generated tests, one per short alias `u`, `w` and `e` in each of the forms `-u`, `--u`, `-u=http://x` and `--u=http://x`: class `refused`. [R16]
  - 5. A value that starts with a dash and is not an option name (`-5`) passes unchanged. [R16]
  - 6. Tool arguments that are not launch options pass unchanged: `--pageId 1`, `--url http://localhost:3000/`, `--filePath shot.png`, `--types error`, and `--viewport 390x844x3` of the tool `emulate`, whose argument shares its name with a launch option the CLI cannot take (one test each). [R16]
  - 7. `parseStatus` of the genuine 1.14.0 output in the `hygiene` (three lines) gives the pid, the socket, the start date, the version and the argument array; of `chrome-devtools-mcp daemon is not running.` it gives a not-running result. [R18]
  - 8. `verifyLaunch` accepts that genuine output for its session id and settings, with the arguments in any order. [R18]
  - 9. One generated test per mismatch: a `socket=` value without the session id; the one-entry array `--viaCli`; the array without `--headless`, without `--isolated`, without `--no-performance-crux`, without `--no-usage-statistics`; one `--filesystem-root=` entry missing; a third `--filesystem-root=` entry; one `--allowed-url-pattern=` entry missing; an extra `--allowed-url-pattern=` entry; an `args=` line that is not a JSON array of strings; a not-running result. Each gives a mismatch that names what differs. [R18]
  - 10. `npm run check:tree` passes: `docs/ARCHITECTURE.md` names `web-devtools-checks.ts` in the paragraph of `src/delivery/`. [R16] [dod arm 2]
depends_on: [T1-WEB-CACHE]
budget: 150
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "starting, stopping or calling the tool (the other DevTools cards)"
  - "a check of what a tool argument asks for, such as a navigation address"
  - "reading the option list from the installed version at run time"
hygiene: "Main at c56da31c. Plus T1-WEB-CACHE (for `WebError`). Measured on 2026-11-29 and 2026-11-30 on the coordinator machine (Windows 11, Chrome 158, `chrome-devtools-mcp` 1.14.0): `start` with the fixed settings exits 0 in about 2 s and prints its notices on standard error; `status` then prints `chrome-devtools-mcp daemon is running.`, a line `pid=<n> socket=<path that holds the session id> start-date=<ISO time> version=1.14.0`, and a line `args=[--viaCli, --headless, --isolated, --allowed-url-pattern=*://localhost:*/*, --allowed-url-pattern=*://127.0.0.1:*/*, --no-performance-crux, --no-usage-statistics, --filesystem-root=<worktree>, --filesystem-root=<capture directory>]` written as a JSON array of strings: `--workspace <dir>` is reported as `--filesystem-root=<dir>`, `--allowedUrlPattern <p>` as `--allowed-url-pattern=<p>`, and the session id is not in the array (the daemon gets it through its environment, `daemon/client.js:97`). No browser process exists until the first tool call; after it seven chrome.exe processes are descendants of the daemon pid. `stop` ended the daemon and all seven within 2 s; `status` then prints `chrome-devtools-mcp daemon is not running.` A daemon the upstream CLI starts itself on a tool call reports the one-entry array `--viaCli`. The 64 launch options of 1.14.0 and their aliases were read from `config/mcp-options.js` (`mcpOptionsForViaCli`) on 2026-11-30; of the 61 tools only `emulate` has an argument with a launch option name, `viewport`, which the CLI cannot take as a launch option, so it is not in the list. In 1.14.0 a tool command never passes launch options to a daemon (`chrome-devtools.js:143` starts it with none), so the refusal is a second barrier and the read-back the first; the list goes stale when a release adds an option, which the read-back still catches. The functions are pure: no runner, no clock, no file. try/catch: a JSON parse failure of the `args=` line is caught and returned as a mismatch (fail closed); nothing else is caught. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run. Second pass of that review on 2026-11-30 (6 more must findings on the DevTools cards, all applied) before this card started."
doc_sync: docs/ARCHITECTURE.md
---

# T1-WEB-DEVTOOLS-CHECKS

## Deliverable
The new file `src/delivery/web-devtools-checks.ts` with `refuseToolArgs(tool, args)`, `parseStatus(text)` and `verifyLaunch(status, expected)`: pure functions that T1-WEB-DEVTOOLS-START and T1-WEB-DEVTOOLS-RUN call.

## Design
- `refuseToolArgs`: class `refused` for the tool names `start`, `stop` and `status`, and for any argument that starts with a dash and whose name is a launch option. The name is compared after removing the leading dashes, a leading `no-`, everything from `=`, every dash, and case. The dashes removed may be one or two, so a short alias is compared like every other name. Launch option names of 1.14.0, with `sessionId`: categoryInput categoryNavigation categoryEmulation categoryPerformance categoryNetwork categoryNetworkMocks categoryDebugging categoryExtensions categoryExperimentalThirdParty categoryMemory categoryExperimentalWebmcp categoryPwa categoryWebauthn autoConnect browserUrl wsEndpoint wsHeaders headless executablePath isolated userDataDir channel proxyServer chromeArg ignoreDefaultChromeArg acceptInsecureCerts blockedUrlPattern allowedUrlPattern screenshotFormat screenshotQuality screenshotMaxWidth screenshotMaxHeight logFile pageIdRouting devtoolsComments experimentalDevtools experimentalVision memoryDebugging experimentalMemory experimentalStructuredContent experimentalToonFormat experimentalDataFormat experimentalIncludeAllPages experimentalInteropTools experimentalScreencast experimentalFfmpegPath screencastFps experimentalScreencastFps performanceCrux usageStatistics javascriptEvaluation fileNavigations backgroundNewPages sourceMaps maxNavigationSaved clearcutEndpoint clearcutForceFlushIntervalMs clearcutIncludePidHeader slim viaCli redactNetworkHeaders allowUnrestrictedPaths filesystemRoot workspace config watchConfig sessionId. Short aliases (`config/browser-options.js`): `u`, `w`, `e`.
- `parseStatus`: the not-running line gives `{ running: false }`; else the `pid=`, `socket=`, `start-date=` and `version=` fields of the second line and the JSON array of the `args=` line.
- `verifyLaunch(status, { sessionId, workspaces, allowedUrlPatterns })`: a match when the daemon runs, its `socket=` value holds the session id, its array holds `--headless`, `--isolated`, `--no-performance-crux` and `--no-usage-statistics`, its `--filesystem-root=<dir>` entries are exactly the workspaces and its `--allowed-url-pattern=<p>` entries exactly the patterns, in any order; else a mismatch with the reason.
- ARCHITECTURE.md: one sentence in the `src/delivery/` paragraph that names `web-devtools-checks.ts`.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-checks.test.ts tests/infra/web-cache.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
