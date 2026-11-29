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
  - changelog.d/T1-WEB-DEVTOOLS-ALLOW-URL.md
  - specs/tasks/T1-WEB-DEVTOOLS-ALLOW-URL.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R32. The fixed launch settings shall hold one `--allowedUrlPattern` for each of `*://localhost:*/*` and `*://127.0.0.1:*/*` and for each pattern given to `aidlc web devtools start` with `--allow-url`, and no other allowed pattern.
  - R33. WHEN `aidlc web devtools start` receives an `--allow-url` pattern outside its closed form, the command shall refuse it with class `refused` before it starts any process.
  - R34. IF the tool does not report a probe address outside the allowed patterns as blocked after the launch, THEN the command `aidlc web devtools start` shall stop the session and exit with class `chrome-missing`.
acceptance:
  - 1. `tests/infra/web-devtools-allow-url.test.ts`, new file: a `startSession` with no pattern given launches with `--allowedUrlPattern *://localhost:*/*` and `--allowedUrlPattern *://127.0.0.1:*/*` and no other allowed pattern, and the record holds those two. RED on the base of this card, where no pattern is passed. [R32]
  - 2. A `startSession` given `https://staging.example.test/*` launches with the two loopback patterns and that one, and no other. [R32]
  - 3. One generated test per refused pattern form: `*`, `*://*/*`, a pattern with a regular-expression group `(a|b)`, with a named group `:port`, with a partial IPv4 wildcard `*://127.0.0.*/*`, with a host in brackets `*://[::1]:*/*`, with a space, with a leading dash, with a control character, and one of 201 characters: class `refused`, no runner call and no record. [R33]
  - 4. After the launch `startSession` calls `navigate_page 1 --url https://aidlc-probe.invalid/` once; a tool output that holds `is blocked by blocklist/allowlist rules` completes the start. [R34]
  - 5. A probe output without that message stops the session (no live pid, no record) and ends with class `chrome-missing`, whose detail says that Chrome 149 or newer is needed. [R34]
  - 6. A probe call that fails or passes its bound stops the session and ends with the class of that failure. [R34]
depends_on: [T1-WEB-DEVTOOLS-GUARD]
budget: 140
tdd: true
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
hygiene: "Main at c56da31c. Plus the cards before it. Owner decision of 2026-11-30 in the session (\"Yes, add it\"), recommended by the coordinator and by Codex, which replaces the advisory-only rule of owner decision 4 (intent, Corrections). 1.14.0, `start --help`: `--allowedUrlPattern` restricts the network access of the browser to the given URL patterns, \"Requires Chrome 149+\", blocks runtime requests including navigations and subresources, and rejects a pattern with a regular-expression group, a named group or a partial IPv4 wildcard; `config/mcp-options.js:337` makes it exclusive with `--blockedUrlPattern`. Measured on 2026-11-29 and 2026-11-30 on the coordinator machine (Windows 11, Chrome 158, `chrome-devtools-mcp` 1.14.0): `start` with the fixed settings exits 0 in about 2 s and prints its notices on standard error; `status` then prints `chrome-devtools-mcp daemon is running.`, a line `pid=<n> socket=<path that holds the session id> start-date=<ISO time> version=1.14.0`, and a line `args=[--viaCli, --headless, --isolated, --allowed-url-pattern=*://localhost:*/*, --allowed-url-pattern=*://127.0.0.1:*/*, --no-performance-crux, --no-usage-statistics, --filesystem-root=<worktree>, --filesystem-root=<capture directory>]` written as a JSON array of strings: `--workspace <dir>` is reported as `--filesystem-root=<dir>`, `--allowedUrlPattern <p>` as `--allowed-url-pattern=<p>`, and the session id is not in the array (the daemon gets it through its environment, `daemon/client.js:97`). No browser process exists until the first tool call; after it seven chrome.exe processes are descendants of the daemon pid. `stop` ended the daemon and all seven within 2 s; `status` then prints `chrome-devtools-mcp daemon is not running.` A daemon the upstream CLI starts itself on a tool call reports the one-entry array `--viaCli`. Also measured: `--allowedUrlPattern` with the value `*://[::1]:*/*` makes `start` exit 1 with `Invalid --allowedUrlPattern ... invalid hostname pattern`; with the two loopback patterns `navigate_page 1 --url https://example.com/` prints `Unable to navigate in the selected page: Navigation to https://example.com/ is blocked by blocklist/allowlist rules.` with exit code 0, and `navigate_page 1 --url http://127.0.0.1:9/` is not blocked by the rules (it prints `net::ERR_UNSAFE_PORT`). The behaviour of a Chrome older than 149 was not measured, which is why the start probes instead of reading a version. The name `aidlc-probe.invalid` is in a top-level domain reserved for names that never resolve. try/catch: the probe runs inside the guard of T1-WEB-DEVTOOLS-GUARD; nothing is swallowed. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-ALLOW-URL

## Deliverable
The allowed URL patterns of a session: the two loopback defaults, the closed form of a caller pattern, their place in the record and in `launchArgs`, and the probe that ends a start when the browser does not enforce them.

## Design
- Defaults: `*://localhost:*/*` and `*://127.0.0.1:*/*`. `startSession` adds the patterns of its caller after checking each.
- Closed form of a caller pattern: `<scheme>://<host>[:<port>]/<path>` with the scheme `http`, `https` or `*`; a host of letters, digits, dots and dashes that holds at least one letter or is a full IPv4 address, with no `*` in it; a port of digits or `*`; a path of letters, digits and the characters `/ . _ - *`; at most 200 characters. Anything else is `refused` before any process.
- Probe, inside the guard and after the record holds the pid: `navigate_page 1 --url https://aidlc-probe.invalid/` through `runBin`, bound 60000 ms. The start completes only when the output holds `is blocked by blocklist/allowlist rules`; else `stopLocked` and class `chrome-missing` with the detail `the browser does not enforce the allowed URL patterns; Chrome 149 or newer is needed`.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
