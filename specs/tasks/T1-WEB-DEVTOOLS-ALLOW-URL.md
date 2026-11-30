---
id: T1-WEB-DEVTOOLS-ALLOW-URL
title: "A DevTools session is limited to loopback addresses and the patterns given with --allow-url, and a start whose browser does not block a probe address stops the session"
status: todo
branch: T1-WEB-DEVTOOLS-ALLOW-URL
worktree: D:\wt\AIDLC\T1-WEB-DEVTOOLS-ALLOW-URL
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web-devtools.ts
  - tests/infra/web-devtools-allow-url.test.ts
  - tests/infra/web-devtools-start.test.ts
  - tests/infra/web-devtools-guard.test.ts
  - changelog.d/T1-WEB-DEVTOOLS-ALLOW-URL.md
  - specs/tasks/T1-WEB-DEVTOOLS-ALLOW-URL.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R32. The fixed launch settings shall hold one `--allowedUrlPattern` for each of `*://localhost:*/*` and `*://127.0.0.1:*/*` and for each pattern given to `aidlc web devtools start` with `--allow-url`, and no other allowed pattern.
  - R33. WHEN `aidlc web devtools start` receives an `--allow-url` pattern outside its closed form, the command shall refuse it with class `refused` before it starts any process.
  - R34. IF the browser does not block a request that a page makes to a loopback address outside the allowed patterns after the launch, THEN the command `aidlc web devtools start` shall stop the session and exit with class `chrome-missing`.
acceptance:
  - 1. `tests/infra/web-devtools-allow-url.test.ts`, new file: a `startSession` with no pattern given launches with `--allowedUrlPattern *://localhost:*/*` and `--allowedUrlPattern *://127.0.0.1:*/*` and no other allowed pattern, and the record holds those two. RED on the base of this card, where no pattern is passed. [R32]
  - 2. A `startSession` given `https://staging.example.test/*` launches with the two loopback patterns and that one, and no other. [R32]
  - 3. One generated test per refused pattern form on the exported pure `checkAllowUrlPatterns`: `*`, `*://*/*`, a pattern with a regular-expression group `(a|b)`, with a named group `:port`, with a partial IPv4 wildcard `*://127.0.0.*/*`, with a host in brackets `*://[::1]:*/*`, with a space, with a leading dash, with a control character, and one of 201 characters: class `refused`. [R33]
  - 4. A `startSession` given a refused pattern makes no runner call and writes no record. [R33]
  - 5. After the launch `startSession` runs the probe: `evaluate_script` of a page-made `fetch` to `http://127.0.0.2:59999/aidlc-probe`, then the same to the allowed address `http://127.0.0.1:59999/aidlc-probe`; the start completes when the first output holds `net::ERR_INTERNET_DISCONNECTED` and the second does not. [R34]
  - 6. With the caller pattern `http://127.0.0.2:*/*` the probe address is `http://127.0.0.3:59999/aidlc-probe`, the first loopback host no allowed pattern names, and the start completes when that request is blocked. [R34]
  - 7. A second output that also holds `net::ERR_INTERNET_DISCONNECTED` (every request fails as offline, so nothing shows that the patterns are what blocks) stops the session with class `chrome-missing`. [R34]
  - 8. One test per probe output that does not prove a block: one that holds `net::ERR_CONNECTION_REFUSED`, one that holds `fetched`, one that holds `net::ERR_NAME_NOT_RESOLVED`, and one that holds only `is blocked by blocklist/allowlist rules`: the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it and the class is `chrome-missing`, whose detail says that Chrome 149 or newer is needed. [R34]
  - 9. A probe call that fails or passes its bound stops the session and ends with the class of that failure. [R34]
  - 10. Before the start completes, the record holds the pid of each descendant of the daemon pid, the browser the probe started, with no start time. [R34]
  - 11. A record write of those browser pids that fails once: the guard hands the pids it holds in memory to the stop, which watches them together with the pids of the record, and the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it. [R34]
  - 12. In `tests/infra/web-devtools-start.test.ts` and `tests/infra/web-devtools-guard.test.ts` only the fixtures change (the answers to the two probe calls), and in the first also the one assertion on the allowed patterns, to the two defaults and the patterns given; no test is deleted or skipped; the attempt evidence shows the diff of both files (reviewer-verified). [R32]
depends_on: [T1-WEB-DEVTOOLS-GUARD]
budget: 140
tdd: true
sweep: "git grep -c startSession -- tests on main at 2ac86bca: tests/infra/web-devtools-start.test.ts calls it and tests/infra/web-devtools-stop.test.ts does not (0 matches); tests/infra/web-devtools-guard.test.ts, new with T1-WEB-DEVTOOLS-GUARD, calls it. The probe adds two tool calls after the launch, so the fixtures of the two files that call startSession gain the answers to them; the stop tests write their own records and are not touched."
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "`--blockedUrlPattern`"
  - "reading the Chrome version"
  - "a limit on `file:` addresses"
  - "a check of the address in a tool argument"
  - "the `--allow-url` option of the CLI (T1-WEB-DEVTOOLS-CLI)"
  - "any other change to the tests of T1-WEB-DEVTOOLS-START or of T1-WEB-DEVTOOLS-GUARD"
hygiene: "Main at c56da31c. Plus the cards before it. Owner decision of 2026-11-30 in the session (\"Yes, add it\"), recommended by the coordinator and by Codex, which replaces the advisory-only rule of owner decision 4 (intent, Corrections). 1.14.0, `start --help`: `--allowedUrlPattern` restricts the network access of the browser to the given URL patterns, \"Requires Chrome 149+\", blocks runtime requests including navigations and subresources, and rejects a pattern with a regular-expression group, a named group or a partial IPv4 wildcard; `config/mcp-options.js:337` makes it exclusive with `--blockedUrlPattern`. Measured on 2026-11-29 and 2026-11-30 on the coordinator machine (Windows 11, Chrome 158, `chrome-devtools-mcp` 1.14.0): `start` with the fixed settings exits 0 in about 2 s and prints its notices on standard error; `status` then prints `chrome-devtools-mcp daemon is running.`, a line `pid=<n> socket=<path that holds the session id> start-date=<ISO time> version=1.14.0`, and a line `args=[--viaCli, --headless, --isolated, --allowed-url-pattern=*://localhost:*/*, --allowed-url-pattern=*://127.0.0.1:*/*, --no-performance-crux, --no-usage-statistics, --filesystem-root=<worktree>, --filesystem-root=<capture directory>]` written as a JSON array of strings: `--workspace <dir>` is reported as `--filesystem-root=<dir>`, `--allowedUrlPattern <p>` as `--allowed-url-pattern=<p>`, and the session id is not in the array (the daemon gets it through its environment, `daemon/client.js:97`). No browser process exists until the first tool call; after it seven chrome.exe processes are descendants of the daemon pid. `stop` ended the daemon and all seven within 2 s; `status` then prints `chrome-devtools-mcp daemon is not running.` A daemon the upstream CLI starts itself on a tool call reports the one-entry array `--viaCli`. Also measured: `--allowedUrlPattern` with the value `*://[::1]:*/*` makes `start` exit 1 with `Invalid --allowedUrlPattern ... invalid hostname pattern`; with the two loopback patterns `navigate_page 1 --url https://example.com/` prints `Unable to navigate in the selected page: Navigation to https://example.com/ is blocked by blocklist/allowlist rules.` with exit code 0. Measured on 2026-11-30 (Chrome 158, 1.14.0): with the two loopback patterns, `evaluate_script` of a page-made `fetch` to `http://127.0.0.2:59999/x`, a loopback address outside the patterns, prints the console error `net::ERR_INTERNET_DISCONNECTED`, and one to `http://127.0.0.1:59999/` prints `net::ERR_CONNECTION_REFUSED`; with no pattern the fetch to `127.0.0.2` prints `net::ERR_CONNECTION_REFUSED`. The request never leaves the machine and needs no name lookup. The message `is blocked by blocklist/allowlist rules` of a `navigate_page` call comes from a check the tool makes before the browser is asked (`third_party/browser.js:98`), so it proves nothing about the browser (Codex round 5, finding 1). The probe address is chosen outside every allowed pattern of the session, because a caller may allow `127.0.0.2` itself, and the second request to an allowed address shows that the block comes from the patterns and not from a browser that fails every request as offline (Codex round 6). The behaviour of a Chrome older than 149 was not measured, which is why the start probes instead of reading a version. The probe starts the first browser of the session, so its pids are recorded here and not first by a tool call (Codex round 5, finding 5). `tests/infra/web-devtools-start.test.ts` asserts that the launch holds no allowed pattern other than those given and scripts the runner for a launch and a status; this card adds the defaults and one more call, so that file is in allow_paths for those two changes only (Codex round 5, Q3). try/catch: the probe and the write of the browser pids run inside the guard of T1-WEB-DEVTOOLS-GUARD; nothing is swallowed. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run. Second and third pass of that review on 2026-11-30 (6 more must findings on the DevTools cards, then 1 on the probe address, all applied) before this card started."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-ALLOW-URL

## Deliverable
The allowed URL patterns of a session: the two loopback defaults, the exported pure `checkAllowUrlPatterns` for the closed form of a caller pattern, their place in the record and in `launchArgs`, the probe that ends a start when the browser does not enforce them, and the browser pids in the record before the start completes.

## Design
- Defaults: `*://localhost:*/*` and `*://127.0.0.1:*/*`. `startSession` checks the patterns of its caller with `checkAllowUrlPatterns` before its first write and adds them after the defaults.
- Closed form of a caller pattern: `<scheme>://<host>[:<port>]/<path>` with the scheme `http`, `https` or `*`; a host of letters, digits, dots and dashes that holds at least one letter or is a full IPv4 address, with no `*` in it; a port of digits or `*`; a path of letters, digits and the characters `/ . _ - *`; at most 200 characters. Anything else is `refused` before any process.
- Probe address: the first of `127.0.0.2`, `127.0.0.3` and so on up to `127.0.0.254` that is the host of no allowed pattern of the session (a pattern of the closed form has one exact host), with port 59999 and the path `/aidlc-probe`; a session whose patterns name all of them is `refused`.
- Probe, inside the guard and after the record holds the daemon pid, two calls through `runBin`, bound 60000 ms each: `evaluate_script "() => fetch('<address>').then(() => 'fetched', (e) => 'failed: ' + String(e))" --pageId 1` for the probe address, then for the allowed address `http://127.0.0.1:59999/aidlc-probe`. The start completes only when the first output holds `net::ERR_INTERNET_DISCONNECTED` and the second does not; else `stopLocked` and class `chrome-missing` with the detail `the browser does not enforce the allowed URL patterns; Chrome 149 or newer is needed`.
- After a probe that passed, still inside the guard: list the processes, write the descendants of the daemon pid to the record as its browser pids with no start time, since a start time decides nothing in the stop, and only then return.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
