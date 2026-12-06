---
id: T1-WEB-DEVTOOLS-ALLOW-URL
title: "A DevTools session is limited to loopback addresses and the patterns given with --allow-url, and a start whose browser does not block a probe address stops the session"
status: merged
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
  - 5. After the launch `startSession` runs the probe, each call with `--sessionId` and the session id after its arguments: `evaluate_script` of a page-made `fetch` to `http://127.0.0.2:59999/aidlc-probe`, then the same to the allowed address `http://127.0.0.1:59999/aidlc-probe`; the start completes when the first output holds `net::ERR_INTERNET_DISCONNECTED` and the second does not. [R34]
  - 6. With the caller pattern `http://127.0.0.2:*/*` the probe address is `http://127.0.0.3:59999/aidlc-probe`, the first loopback host no allowed pattern names, and the start completes when that request is blocked. [R34]
  - 7. A second output that also holds `net::ERR_INTERNET_DISCONNECTED` (every request fails as offline, so nothing shows that the patterns are what blocks) stops the session with class `chrome-missing`. [R34]
  - 8. One test per probe output that does not prove a block: one that holds `net::ERR_CONNECTION_REFUSED`, one that holds `fetched`, one that holds `net::ERR_NAME_NOT_RESOLVED`, and one that holds only `is blocked by blocklist/allowlist rules`: the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it and the class is `chrome-missing`, whose detail says that Chrome 149 or newer is needed. [R34]
  - 9. A probe call that exits with a code other than 0 or by a signal ends with class `tool-failed`, and one that passes its bound with class `timeout`; in each case the guard runs the stop once. [R34]
  - 10. After each probe call that returned, and before its output is read, the record holds every descendant of the daemon pid that the listing taken then shows, as `{ pid, startMs: null }`, and the identity of the guard holds those pids before the record does. A listing that fails or cannot be read ends the start with class `daemon-unreachable`. [R34]
  - 11. A record write of those browser pids that fails once: the guard hands the pids it holds in memory to the stop, which watches them together with the pids of the record, and the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it. The start ends with class `internal`. [R34]
  - 12. In `tests/infra/web-devtools-start.test.ts` and `tests/infra/web-devtools-guard.test.ts` the fixtures gain the answers to the two probe calls and to the listing after each, and only the assertions that the two default patterns or those calls change are corrected: in the first file the test that a start with no pattern is refused, which becomes a start with the two defaults, and the assertions on the exact argv, the bounds, the working directory and the call sequence of a start; in the second the call sequences that hold a start. Each corrected assertion names the calls as a sequence, every other assertion stays, no test is deleted or skipped, and the attempt evidence shows the diff of both files with one row per corrected assertion: what it protected and where that protection is now (reviewer-verified). [R32]
depends_on: [T1-WEB-DEVTOOLS-GUARD]
budget: 140
tdd: true
sweep: "git grep -c startSession -- tests on main at 2ac86bca: tests/infra/web-devtools-start.test.ts calls it and tests/infra/web-devtools-stop.test.ts does not (0 matches); tests/infra/web-devtools-guard.test.ts, new with T1-WEB-DEVTOOLS-GUARD, calls it. The probe adds two tool calls and two listings after the launch, and the defaults add two patterns to every launch, so in the two files that call startSession the fixtures gain the answers and the assertions on the argv, the bounds, the working directory and the call sequence of a start are corrected inside the bounds of acceptance 12 (round 8 of the card review); the stop tests write their own records and are not touched."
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
hygiene: "Main at c56da31c. Plus the cards before it. Owner decision of 2026-11-30 in the session (\"Yes, add it\"), recommended by the coordinator and by Codex, which replaces the advisory-only rule of owner decision 4 (intent, Corrections). 1.14.0, `start --help`: `--allowedUrlPattern` restricts the network access of the browser to the given URL patterns, \"Requires Chrome 149+\", blocks runtime requests including navigations and subresources, and rejects a pattern with a regular-expression group, a named group or a partial IPv4 wildcard; `config/mcp-options.js:337` makes it exclusive with `--blockedUrlPattern`. Measured on 2026-11-29 and 2026-11-30 on the coordinator machine (Windows 11, Chrome 158, `chrome-devtools-mcp` 1.14.0): `start` with the fixed settings exits 0 in about 2 s and prints its notices on standard error; `status` then prints `chrome-devtools-mcp daemon is running.`, a line `pid=<n> socket=<path that holds the session id> start-date=<ISO time> version=1.14.0`, and a line `args=[--viaCli, --headless, --isolated, --allowed-url-pattern=*://localhost:*/*, --allowed-url-pattern=*://127.0.0.1:*/*, --no-performance-crux, --no-usage-statistics, --filesystem-root=<worktree>, --filesystem-root=<capture directory>]` written as a JSON array of strings: `--workspace <dir>` is reported as `--filesystem-root=<dir>`, `--allowedUrlPattern <p>` as `--allowed-url-pattern=<p>`, and the session id is not in the array (the daemon gets it through its environment, `daemon/client.js:97`). No browser process exists until the first tool call; after it seven chrome.exe processes are descendants of the daemon pid. `stop` ended the daemon and all seven within 2 s; `status` then prints `chrome-devtools-mcp daemon is not running.` A daemon the upstream CLI starts itself on a tool call reports the one-entry array `--viaCli`. Also measured: `--allowedUrlPattern` with the value `*://[::1]:*/*` makes `start` exit 1 with `Invalid --allowedUrlPattern ... invalid hostname pattern`; with the two loopback patterns `navigate_page 1 --url https://example.com/` prints `Unable to navigate in the selected page: Navigation to https://example.com/ is blocked by blocklist/allowlist rules.` with exit code 0. Measured on 2026-11-30 (Chrome 158, 1.14.0): with the two loopback patterns, `evaluate_script` of a page-made `fetch` to `http://127.0.0.2:59999/x`, a loopback address outside the patterns, prints the console error `net::ERR_INTERNET_DISCONNECTED`, and one to `http://127.0.0.1:59999/` prints `net::ERR_CONNECTION_REFUSED`; with no pattern the fetch to `127.0.0.2` prints `net::ERR_CONNECTION_REFUSED`. The request never leaves the machine and needs no name lookup. The message `is blocked by blocklist/allowlist rules` of a `navigate_page` call comes from a check the tool makes before the browser is asked (`third_party/browser.js:98`), so it proves nothing about the browser (Codex round 5, finding 1). The probe address is chosen outside every allowed pattern of the session, because a caller may allow `127.0.0.2` itself, and the second request to an allowed address shows that the block comes from the patterns and not from a browser that fails every request as offline (Codex round 6). The behaviour of a Chrome older than 149 was not measured, which is why the start probes instead of reading a version. The probe starts the first browser of the session, so its pids are recorded here and not first by a tool call (Codex round 5, finding 5). `tests/infra/web-devtools-start.test.ts` asserts that the launch holds no allowed pattern other than those given and scripts the runner for a launch and a status; this card adds the defaults and one more call, so that file is in allow_paths for those two changes only (Codex round 5, Q3). try/catch: the probe and the write of the browser pids run inside the guard of T1-WEB-DEVTOOLS-GUARD; nothing is swallowed. The text of this card was checked against the code it builds on before its start (round 8 of the card review, 6 must findings, all applied); a tool call names its session with --sessionId after its arguments, as every measured call did. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run. Second and third pass of that review on 2026-11-30 (6 more must findings on the DevTools cards, then 1 on the probe address, all applied) before this card started."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-ALLOW-URL

## Deliverable
The allowed URL patterns of a session: the two loopback defaults, the exported pure `checkAllowUrlPatterns` for the closed form of a caller pattern, their place in the record and in `launchArgs`, the probe that ends a start when the browser does not enforce them, and the browser pids in the record before the start completes.

## Design
- Defaults: `*://localhost:*/*` and `*://127.0.0.1:*/*`. `startSession` checks the patterns of its caller with `checkAllowUrlPatterns` before its first write and adds them after the defaults.
- Closed form of a caller pattern: `<scheme>://<host>[:<port>]/<path>` with the scheme `http`, `https` or `*`; a host of letters, digits, dots and dashes that holds at least one letter or is a full IPv4 address, with no `*` in it; a port of digits or `*`; a path of letters, digits and the characters `/ . _ - *`; at most 200 characters. Anything else is `refused` before any process.
- Probe address: the first of `127.0.0.2`, `127.0.0.3` and so on up to `127.0.0.254` that is the host of no allowed pattern of the session (a pattern of the closed form has one exact host), with port 59999 and the path `/aidlc-probe`; a session whose patterns name all of them is `refused`.
- Probe, inside the guard and after the record holds the daemon pid, two calls, each through the `step` of the guard and `runBin` with the cache root as working directory and a bound of 60000 ms: `evaluate_script "() => fetch('<address>').then(() => 'fetched', (e) => 'failed: ' + String(e))" --pageId 1 --sessionId <session id>` for the probe address, then for the allowed address `http://127.0.0.1:59999/aidlc-probe`. The start completes only when the first output holds `net::ERR_INTERNET_DISCONNECTED` and the second does not; else the start throws class `chrome-missing` into the guard, which runs the stop once, with the detail `the browser does not enforce the allowed URL patterns; Chrome 149 or newer is needed`.
- After each probe call that returned, before its output is read and before the next call: list the processes through `step` (`deps.listProcesses`, or the platform listing when none is given; the launch code takes the deps of the guard), add every descendant of the daemon pid in that listing to the pids of the identity, and then write them to the record as `{ pid, startMs: null }`, which the schema allows and which decides nothing in the stop. A listing that fails or cannot be read throws class `daemon-unreachable` with a fixed detail into the guard. After an interrupt no further step and no record write starts.
- Classes: an error a call throws keeps its class; a probe call that exits with a code other than 0 or by a signal is `tool-failed`, one that passes its bound `timeout`, a record write that fails `internal`, and a call that returned with output that does not prove the block `chrome-missing`. The guard runs the stop once, with the record and the pids of the identity.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
A DevTools session now launches with two loopback URL patterns before the caller's own. A probe after the launch checks that the browser enforces them.

### Why / Intent
The owner decided on 2026-11-30 to limit a DevTools session to loopback addresses and named patterns. Nobody measured a Chrome older than 149, so the start proves the limit with a probe.

### How / Behaviour
`checkAllowUrlPatterns` accepts a caller pattern only as `<scheme>://<host>[:<port>]/<path>` of at most 200 characters. After the start records the daemon pid, two `evaluate_script` calls fetch a free loopback address and then an allowed one. The start completes only when the first request fails offline and the second does not.

### System impact
Every start now makes two more tool calls and two process listings. The record gains the browser pids as `{ pid, startMs: null }`, which the stop already watches.

### Security
The browser now refuses requests outside loopback and the given patterns. The code matches tool output for one fixed phrase and never copies it into a detail or a record.

### Tests and review
A new test file covers the twelve acceptance items in 86 tests, 18 of them for R3 finding F1. Two existing files gained the probe answers and nine corrected assertions. The change deletes and skips no test.

### Risk
A browser that reports a blocked request in other words ends the start as `chrome-missing`. One IPv4 address has many host spellings, such as `0x7f.0.0.2` and `127.0.0.002`. The probe therefore compares hosts as a URL parser reads them. The stop and the guard keep their behaviour.

### Ownership
The `aidlc web devtools` adapter in `src/delivery/web-devtools.ts` owns this change.

### Docs
The changelog fragment records the change. The documentation follows in T1-WEB-DOCS, as `doc_sync` states.

## Attempt evidence

Attempt 1. RED commit 772b1f47 (tests only, on base c59d0f3b): the new file failed 67 of 67 (`checkAllowUrlPatterns is not a function`, and `the session record is outside its form at allowedUrlPatterns` for a start with no pattern), the start file 109 of 148 (an empty caller list was refused on the base), the guard file 1 of 39 (no probe calls in the lock test). One refused form (a host with a `*` and letters) was added after RED for the sweep. Tests below are in `tests/infra/web-devtools-allow-url.test.ts` unless named otherwise; all pass on the candidate.

### Acceptance

| Item | Test(s) | Result |
| --- | --- | --- |
| 1 | `acceptance 1: a startSession with no pattern launches with the two loopback patterns and no other, and the record holds those two [R32]` (complete start argv, returned and stored patterns) | pass |
| 2 | `acceptance 2: a startSession given https://staging.example.test/* launches ...` (complete start argv) | pass |
| 3 | ten generated `acceptance 3: checkAllowUrlPatterns refuses a pattern with <form>: class refused [R33]`: `*`, `*://*/*`, `(a b)` group, `:port`, `*://127.0.0.*/*`, `*://[::1]:*/*`, a space, a leading dash, a control character, 201 characters; accepted forms at each limit: 200 characters, `http://10.1.2.3/`, `http://a/`, each scheme | pass |
| 4 | `acceptance 4: a startSession given a refused pattern makes no runner call and writes no record [R33]` | pass |
| 5 | `acceptance 5: the probe calls fetch 127.0.0.2 then 127.0.0.1, ...` (complete call log, exact argv, cwd and bound of both probe calls) | pass |
| 6 | `acceptance 6: with the caller pattern http://127.0.0.2:*/* the probe address is 127.0.0.3, ...`; also `a caller pattern that names 127.0.0.3 leaves 127.0.0.2 ...`, `patterns that name 127.0.0.2 up to 127.0.0.253 leave 127.0.0.254 ...`, `a session whose patterns name every host from 127.0.0.2 to 127.0.0.254 is refused ...` | pass |
| 7 | `acceptance 7: a second output that also holds net::ERR_INTERNET_DISCONNECTED stops the session with class chrome-missing [R34]` | pass |
| 8 | four generated `acceptance 8: a first probe output that holds <form> ...`: `net::ERR_CONNECTION_REFUSED`, `fetched`, `net::ERR_NAME_NOT_RESOLVED`, only `is blocked by blocklist/allowlist rules` (detail equal to the fixed Chrome 149 text, stop sequence of the guard, no pid left, record gone) | pass |
| 9 | eight generated `acceptance 9: probe call <1 or 2> that <exits 1, exits 0 with a signal, ends by a signal, passes its bound> ...` (class, the complete calls after the daemon probe with one stop) | pass |
| 10 | `acceptance 10: after each probe call the record holds every descendant ...` (record at each call, grandchild, non-descendant left out, once each); `acceptance 10: the record holds the browser pids before the first output is read ...`; `acceptance 10: the identity holds the browser pids before the record does ...` (interrupt during the listing); two `acceptance 10: a listing after a probe call that <returns text, throws> ...` | pass |
| 11 | `acceptance 11: a record write of the browser pids that fails once: ...` (lock held at the write, released at the stop's first call; the reparented browser pid reaches the record only from the identity) | pass |
| 12 | the table below; the start file 148 tests and the guard file 39 tests pass, with the same names as on the base but the one the card renames | pass |
| R3 F1 (noncanonical probe host) | the 18 tests named `F1: ...`: `http://127.0.0.002:*/*` and `http://0x7f.0.0.2:*/*` each select 127.0.0.3 with the caller's text in the argv and the record; one per alias of 127.0.0.2 (accepted: `127.0.0.002`, `0x7f.0.0.2`, `0x7f000002`, each selects 127.0.0.3; refused by the closed form: `127.2`, `127.0.0.2.`, `0177.0.0.2`, `2130706434`); 127.0.0.2 with `127.0.0.003` or `0x7f.0.0.3` selects 127.0.0.4; `0x7f.0.0.2` to `0x7f.0.0.254` are refused; `LOCALHOST`, `127.0.0.001` and `0x7f000001` leave 127.0.0.2; hosts the parser refuses (`a.0.0.1`, `0x7g.0.0.1`, `xn--zz`) are refused before any call. Each start test asserts the exact argv of both probe calls | pass |

### Endings of the added code

Identity is `GuardIdentity.pids` of the guard; D is the daemon pid that `status` named, B the browser pids of the listing just taken, B0 those of earlier listings.

| Point | Ending | Identity holds | Record holds | Class |
| --- | --- | --- | --- | --- |
| `checkAllowUrlPatterns` throw | before the lock and any write | no guard yet | no record | `refused` |
| `probeAddress` throw | before the lock and any write | no guard yet | no record | `refused` |
| probe `step(runBin)` rejects | bound passed, or the bin could not start | D, B0 | D, B0 | `timeout` or `tool-failed`, the class `runBin` gave |
| probe `step` halts (interrupt before or after the call) | no listing, no write | D, B0 | D, B0 | the interrupt's error |
| listing `step` halts after it returned | learn has run first; no write starts | D, B0, B | D, B0 | the interrupt's error |
| `throw` when the listing failed (`listing` never rejects) | before any write | D, B0 | D, B0 | `daemon-unreachable` |
| browser write throws (store failure or record gone) | after the listing | D, B0, B | D, B0 | `internal` |
| `throw` exit code not 0 | after the write | D, B0, B | D, B0, B | `tool-failed` |
| `throw` signal not null | after the write | D, B0, B | D, B0, B | `tool-failed` |
| `throw` output proves no block | after the write | D, B0, B | D, B0, B | `chrome-missing` |
| `return done` after the second call | start complete, no stop | D, all B | D, all B | none |

Every throw above after the launch began leaves through `guardSession`, which runs `stopLocked` once with the record and the identity and keeps the class.

### Acceptance 12: corrected assertions

Fixtures: the start file's runner answers `evaluate_script` (first offline, second refused), and its fixture start gives no caller pattern, since the two patterns it gave are now the defaults and would be launched twice. The guard file's runner answers `evaluate_script` the same way. The listing of both fixtures already answered every listing; it shows no descendant of the daemon, so no record gains a browser pid.

| File, test | Old assertion | What it protected | New assertion, where the protection is now |
| --- | --- | --- | --- |
| start, `the status argv is exactly the bin, status and --sessionId with the id as its own entry` | calls = [start argv, status argv] | the exact status argv; no other runner call | calls = [start argv, status argv, probe argv to 127.0.0.2, probe argv to 127.0.0.1], complete |
| start, `acceptance 4: the start argv holds two --workspace entries and one --allowedUrlPattern per pattern given, no other [R15]` | counts [2 workspace, 1 pattern, 14 entries] | two workspaces, one entry per given pattern, nothing else | the complete start argv: two workspaces, the two defaults, the given pattern |
| start, `the bounds reach the runner: start 30000 ms and status 15000 ms by default` | [30000, 15000] | each default bound reaches its call | [[start, 30000], [status, 15000], [evaluate_script, 60000], [evaluate_script, 60000]] |
| start, `the bounds given in the options reach the runner` | [1234, 567] | the given bounds reach their calls | [[start, 1234], [status, 567], [evaluate_script, 60000], [evaluate_script, 60000]] |
| start, `the start and status calls run in the cache root, outside the worktree` | [root, root] | every call runs in the cache root | [[start, root], [status, root], [evaluate_script, root], [evaluate_script, root]] |
| start, `a session id whose record exists already is internal, starts nothing and leaves that record` | calls.length = 2 | the second start made no call | verbs = [start, status, evaluate_script, evaluate_script], all from the first start |
| start, `a start that exits 0 with the phrase in another letter case goes on to status` | calls.length = 2 | the start went on to status | verbs = [start, status, evaluate_script, evaluate_script] |
| start, `no pattern is refused before any record or process` (a row of the refused-pattern loop) | refused, no call, no record | an empty list was refused | renamed `no pattern starts a session with the two default patterns in the start argv and the record [R32]`: the pattern entries of the argv and the record are the two defaults, as the card asks |
| guard, `a stopSession of the same id started during a guarded start waits for the start to end under the session lock` | log = [start, status, probe, ...stop] | the stop waited for the whole start | log = [start, status, probe, evaluate_script offline, list, evaluate_script refused, list, ...stop] |

Eight corrected assertions in the start file, one in the guard file. Test names, base against candidate (spec reporter, sorted): start 148 and 148, identical but the renamed row; guard 39 and 39, identical. Every result is pass on both.

### Guard sweep

Each loosened form was applied alone to the candidate source and the three files `web-devtools-allow-url`, `-start` and `-guard` were run; the source was restored after each.

| Guard | Loosened form | Tests failed | Named failing test |
| --- | --- | --- | --- |
| length at most 200 | at most 201 | 1 | acceptance 3 ... 201 characters |
| `^` of the form | dropped | 1 | acceptance 3 ... a leading dash |
| `$` of the form | dropped | 8 | acceptance 3 ... a regular-expression group |
| scheme `http`, `https`, `*` | any letters | 2 | ... the scheme ftp |
| host characters | anything but `/` and `:` | 1 | ... a host with a * and letters |
| port digits or `*` | anything but `/` | 2 | acceptance 3 ... a named group :port |
| path characters | anything | 6 | acceptance 3 ... a regular-expression group |
| host holds a letter | always true | 4 | ... not a full IPv4 address (three parts) |
| IPv4 parts at most 255 | unbounded | 1 | ... an IPv4 part above 255 |
| IPv4 of four parts | three parts | 20 | ... not a full IPv4 address (three parts) |
| IPv4 of four parts | fourth part optional | 0 | equivalent: the missing part is undefined, `Number(undefined)` is NaN, and the 255 check refuses it |
| probe hosts from .2 | from .3 | 3 | acceptance 5 |
| probe hosts up to .254 | up to .253 | 1 | patterns that name 127.0.0.2 up to 127.0.0.253 ... |
| host named by no pattern | check dropped | 3 | acceptance 6 |
| host named by no pattern | first host above the highest named | 1 | a caller pattern that names 127.0.0.3 leaves 127.0.0.2 ... |
| refusal when every host is named | returns .255 | 1 | a session whose patterns name every host ... |
| caller patterns checked in the start | call dropped | 6 | acceptance 4 |
| two defaults | one default | 8 | acceptance 1 |
| probe exit code | not checked | 2 | acceptance 9 probe call 1 that exits 1 |
| probe signal | not checked | 2 | acceptance 9 probe call 1 that exits 0 with a signal |
| phrase on either stream | standard output only | 2 | a first output that holds ... on standard error ... |
| second output judged | not judged | 2 | acceptance 7 |
| failed listing refused | not refused | 2 | acceptance 10 ... returns text |
| record present at the browser write | check dropped | 1 | a record removed before the write of the browser pids ... |
| browser pids once each | not deduplicated | 1 | acceptance 10: after each probe call ... |
| descendants of every depth | children only | 1 | acceptance 10: after each probe call ... |
| descendant not seen twice | check dropped | 0 | equivalent: `found` is a Set, so a second add changes nothing, and the pass cap ends the loop |
| pass cap | dropped | 0 | equivalent: with the seen check each pass adds a new pid or ends the loop, so it ends within one pass per row |
| daemon pid left out | kept | 0 | equivalent: the write drops pids already in the record, and the daemon pid is already in the record and the identity |
| listing before the exit check | exit check first | 4 | acceptance 9 probe call 1 that exits 1 |
| write before the output is read | output read first | 10 | acceptance 7 |
| bound 60000 ms | 30000 ms | 3 | acceptance 5 |
| `--sessionId` and the id last | dropped | 27 | acceptance 5 |
| cwd the cache root | default cwd | 2 | acceptance 5 |
| listing pids join the identity | learn nothing | 2 | acceptance 10: the identity holds the browser pids before the record does ... |

31 loosened forms caught, 4 recorded as equivalent.

Attempt 2, R3 decision 1, finding F1. The finding holds: on 14c1ea0d `http://127.0.0.002:*/*` passed the closed form and the probe went to 127.0.0.2. RED commit 5450cd87: 11 of the 18 new tests failed there; the 4 refused-alias tests and the 3 default-spelling tests passed, as they pin what must not change. Sweep of the repair, each loosened form alone, the same three files:

| Guard | Loosened form | Tests failed | Named failing test |
| --- | --- | --- | --- |
| pattern side compared as a URL host | raw host text | 11 | F1: the caller pattern http://127.0.0.002:*/* names 127.0.0.2 as a URL host ... |
| candidate side in the parser's form | candidate written with three-digit parts (`127.0.0.002`) | 11 | acceptance 6 |
| host the parser refuses is refused | refusal dropped | 3 | F1: a pattern whose host a.0.0.1 ... is refused ... |
| parser refusal gives no host | the raw host instead | 3 | F1: a pattern whose host a.0.0.1 ... is refused ... |

The candidate side needs no parser call: `new URL('http://127.0.0.<n>/').hostname` is `127.0.0.<n>` for all 253 values (measured on Node 22.23.1), so a parse there could not change any comparison.

### Comparisons in the added code

Measured host forms (Node 22.23.1, `new URL('http://' + host + '/').hostname`): `127.0.0.002`, `0x7f.0.0.2`, `127.2`, `0x7f000002`, `127.0.0.2.`, `0177.0.0.2`, `2130706434` give `127.0.0.2`; `LOCALHOST` gives `localhost`; `127.0.0.001` and `0x7f000001` give `127.0.0.1`; `a.0.0.1`, `0x7g.0.0.1`, `xn--zz` throw `ERR_INVALID_URL`.

| Place | Compares | Form | Why that form is right |
| --- | --- | --- | --- |
| `checkAllowUrlPatterns`, the closed form, the letter test and the four-part IPv4 test | the caller's text | text | the card defines the form of the text; it decides which spellings pass, never which address a pattern names. It accepts `127.0.0.002`, `0x7f.0.0.2`, `0x7f000002`, `LOCALHOST` and refuses `127.2`, `127.0.0.2.`, `0177.0.0.2`, `2130706434`; it also accepts `a.0.0.1`, `0x7g.0.0.1` and `xn--zz`, which the URL parser refuses. Left as the card words it |
| `probeAddress`, pattern side | the host of each allowed pattern, the defaults included | URL host | the browser reads the host of a pattern as a URL host, so every spelling the form lets through compares as the address it names |
| `probeAddress`, a host the parser refuses | none | no host | it cannot be compared, so the pattern is `refused` before any process |
| `probeAddress`, candidate side and the check that all 253 hosts are named | `127.0.0.<n>`, n from 2 to 254 | dotted decimal | the parser's own form for each of the 253 values (measured above); one loop serves both the choice and the refusal |
| launch argv, record, `verifyLaunch` | the caller's text | text | the card does not rewrite a pattern; the tool reports back the text it was given (measured), so the read-back compares text |
| `descendants` seen check, the dedupe of browser pids | pids | numbers | no host or pattern is involved |
| probe output | `net::ERR_INTERNET_DISCONNECTED` | fixed text | the card names a fixed phrase; output is data |

### Requirements and Design read against the code

- R32: `checkInputs` returns `[...DEFAULT_PATTERNS, ...caller]`; the record and `launchArgs` take that list, one `--allowedUrlPattern` per entry, and no other.
- R33: `checkAllowUrlPatterns` runs in `checkInputs`, before the lock, the capture directory, the record and any runner call; it throws `refused`.
- R34: the probe runs after the daemon write inside `guardSession`; an output that proves no block throws `chrome-missing`, and the guard runs the stop.
- Design, Defaults: `DEFAULT_PATTERNS` holds the two; the caller's patterns are checked before the first write and follow the defaults.
- Design, Closed form: `PATTERN_FORM` plus the letter or IPv4 test and the 200-character limit; a full IPv4 address is read as four parts of 0 to 255.
- Design, Probe address: `probeAddress` takes the first of .2 to .254 that is the URL host of no allowed pattern, the defaults included, with port 59999 and path `/aidlc-probe`, else `refused`; a pattern whose host the URL parser refuses is `refused` too, since it cannot be compared; it runs in `checkInputs`, and the URL hosts serve this comparison only (attempt 2, F1).
- Design, Probe: two calls through `step` and `runBin`, cwd the cache root, bound 60000 ms, argv as the card writes it; the first output is read before the second call, so a first output that proves no block ends the start without the second call.
- Design, listing: after each call that returned, `step(listing)` learns the descendants of the daemon pid, then the record write adds them as `{ pid, startMs: null }`; a failed listing throws `daemon-unreachable` with a fixed detail; after an interrupt `step` throws before the write.
- Size: the `src/` diff against main is 98 added and 18 removed lines, 116 in all, within the budget of 140 (attempt 1: 101).
- DoD, attempt 2, run once before the commit: exit 0; typecheck clean; `check:tree` 102 tests, 102 pass, 0 fail; the card's files 385 tests, 385 pass, 0 fail, 0 skipped (attempt 1: 367).
- Design, Classes: `runBin` classes pass unchanged; exit code, then signal, give `tool-failed`; the store gives `internal`; an output that proves no block gives `chrome-missing`. "Output" is read as standard output or standard error, as for the Chrome-missing phrase of the start call.
