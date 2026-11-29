---
id: T1-WEB-DEVTOOLS-START
title: "startSession writes the ownership record before the launch, launches the DevTools daemon with the fixed launch settings and adds the daemon pid to the record"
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

## PR summary

### What
New module `src/delivery/web-devtools.ts` adds `startSession`, the `DevtoolsSession` record schema and `launchArgs`. It also exports the record path helpers, `readSession` and `listSessions`.

### Why / Intent
Spec R14 and R15 need an ownership record on disk before any daemon starts. A launch that nothing names could then never be stopped.

### How / Behaviour
`startSession` checks its inputs, creates `<cache>/captures/<id>/` and writes the record without a pid. It then runs `start` with the fixed settings, reads `status` with `parseStatus`, probes the pid and adds it.

### System impact
No caller uses the module yet; later DevTools cards wrap it in the session lock and the guard. No configuration key, dependency or CLI command changes.

### Security
Every argv value is its own entry. The workspace must be an existing absolute directory without control characters, so it never starts with a dash. Patterns with a leading dash, white space or control characters are refused, and no error detail copies tool output.

### Tests and review
`tests/infra/web-devtools-start.test.ts` holds 78 tests with a recording runner and an injected probe. No real tool, browser or network runs. R3 review follows through the configured gate.

### Risk
A failure after the launch leaves a daemon running until a stop; the record stays for that stop. The guard card closes this gap.

### Ownership
The DevTools adapter of `aidlc web` owns this module. The card owner is the goal coordinator.

### Docs
`docs/ARCHITECTURE.md` names `web-devtools.ts` in the `src/delivery/` paragraph. `changelog.d/T1-WEB-DEVTOOLS-START.md` records the change.

## Attempt evidence

RED: commit 44968743, `acceptance 1: when the start call begins, the record exists with every field and no pid [R14]` failed with ERR_MODULE_NOT_FOUND (the module did not exist).

| Item | Proof | Result |
| --- | --- | --- |
| 1 | `acceptance 1: when the start call begins, the record exists with every field and no pid [R14]` | pass |
| 2 | `acceptance 2: after startSession the record holds the daemon pid and start time and parses with its schema [R14]` | pass |
| 3 | `acceptance 3: the start argv holds <setting> as adjacent entries, once [R15]` (9 tests), and `the start argv is exactly ...` | pass |
| 4 | `acceptance 4: the start argv holds two --workspace entries and one --allowedUrlPattern per pattern given, no other [R15]` | pass |
| 5 | `acceptance 5: two startSession calls for one worktree give two session ids, two records and two capture directories [R14]` | pass |
| 6 | `acceptance 6: the capture directory exists under <cache root>/captures/<session id>, outside the worktree [R15]` | pass |
| 7 | `acceptance 7: a status output without pid= ends with daemon-unreachable and keeps the record written before the launch [R14]` | pass |
| 8 | `acceptance 8: a start output that holds the Chrome-missing phrase ends with chrome-missing, without its text [R14]` | pass |
| 9 | `acceptance 9: a record write that fails before the launch ends with internal and starts no process [R14]` | pass |
| 10 | `npm run check:tree` (module map names `web-devtools.ts`) | pass |

Decisions on points the card leaves open (the reading under which less runs):
- Workspace: refused unless absolute, so a leading dash cannot reach the tool; a relative path is refused, not resolved. Refused too: a control character or line break, a path that does not exist, a file. `.` and `..` segments are resolved. A space or percent sign passes unchanged as one argv entry.
- Patterns: refused when empty, dash-led, or holding white space or a control character; an empty list is refused. The closed form is T1-WEB-DEVTOOLS-ALLOW-URL.
- Version: a daemon that reports a version other than the launched one is `daemon-unreachable`; the record keeps the launched version and no pid.
- `status` is read from standard output and standard error joined, only through `parseStatus`; its exit code is not read.
- `start` and `status` run with the cache root as working directory, so a daemon never holds the worktree open.
- A probe that throws is `daemon-unreachable` (plan, Process identity: a failed listing proves nothing).
- Bounds come from `startTimeoutMs` and `statusTimeoutMs` in the options, defaults 30000 and 15000 (`DEVTOOLS_LIMITS`); `WebLimits` lives in `web.ts`, which this card does not change.
- The record holds `daemon: null` and `browsers: []` from the first write; after the launch `daemon` is `{pid, startMs, startDate}`, `startMs` from the probe (null when it gives none), `startDate` from `status`.
- The capture directory is the real path under the real cache root.

Input forms and failure paths:

| Form or path | Result | Test |
| --- | --- | --- |
| workspace with a space, with a percent sign | one argv entry, unchanged | a workspace path with a space / a percent sign reaches the tool unchanged as one argv entry |
| workspace `--headless`, `-w`, `work`, empty | refused, nothing written or run | a workspace that is <form> is refused before any record or process |
| workspace with LF, CR, U+0001, U+2028 | refused, not quoted | an absolute workspace with <form> is refused and not quoted |
| workspace missing, a file | refused | an absolute workspace that does not exist / that is a file ... |
| workspace with `.` and `..` | resolved form passed | an absolute workspace with . and .. segments is passed in its resolved form |
| pattern dash-led, LF, space, U+0001, empty, no pattern | refused, no capture directory | <form> is refused before any record or process |
| other package; selection outside its form | refused; internal | a selection of another package ...; a selection outside its form ... |
| user name empty or with a separator; uid -2 or 1.5 | refused | <form> is refused before any record or process |
| session id not a lower-case UUID (path helpers; generated) | refused; internal | a session id ... is refused as a file name; a generated session id outside the UUID form ... |
| cache root inside, equal to, or linked into the worktree; captures linked outside the cache root | refused | a cache root inside / that is / linked into the worktree ...; a captures directory linked outside ... |
| status not running, no pid line, pid not alive, probe throws, other version | daemon-unreachable, record kept without pid | acceptance 7 and the four tests after it |
| start with the Chrome phrase (exit 1, or exit 0 on stdout) | chrome-missing, phrase not copied | acceptance 8; the Chrome-missing phrase on standard output ... |
| start exit 3; start on a signal | tool-failed with the exit code, no output | a start that exits 3 ...; a start that ends on a signal ... |
| start or status past its bound | timeout, record kept | a start past its bound ...; a status past its bound ... |
| record write fails before the launch | internal, no runner call | acceptance 9 |
| record exists for the id | internal, nothing run, record unchanged | a session id whose record exists already ... |
| record unparsable, held by another writer, removed, or naming a daemon at the update | internal, file not overwritten | four tests `a record ... after the launch ...` |

Guard sweep (each guard loosened alone, `node --test tests/infra/web-devtools-start.test.ts`, the source restored after; no run hung):

| Guard | Loosened form | Failing test |
| --- | --- | --- |
| UUID anchors | no `^` `$` | a session id ".../.." ...; listSessions lists only <uuid>.json records |
| UUID lower case | `i` flag | a session id "0B7C3C1E-..." ... |
| generated id checked | no check | a generated session id outside the UUID form ... |
| workspace control characters | removed | an absolute workspace with a line feed ... (4 tests) |
| workspace absolute | removed | a workspace that is empty ... |
| workspace stat fails | removed | an absolute workspace that does not exist ... |
| workspace is a directory | any stat | an absolute workspace that is a file is refused |
| pattern first character | `^\S*$` | a pattern with a leading dash ...; an empty pattern ... |
| pattern white space | `^[^\s-].*$` | a pattern with a space ... |
| pattern control characters | removed | a pattern with a control character ... |
| pattern list min(1) | removed | no pattern is refused ... |
| package literal | any string | a selection of another package ... |
| selection form (`versionLine`) | removed | a selection outside its form ... |
| user name min(1); separator; uid int; uid min(-1) | each removed | the matching user test |
| cache root inside the worktree (lexical) | removed | a cache root inside the worktree ... |
| cache root inside the worktree (real path) | removed | a cache root linked into the worktree ... |
| `within` equal case | equal not inside | a cache root that is the worktree ... |
| `within` `..` case | removed | 45 tests |
| captures inside the cache root | removed | a captures directory linked outside ... |
| record exists for the id | removed | a session id whose record exists already ... |
| Chrome phrase; on stdout | never matches; stderr only | acceptance 8; the Chrome-missing phrase on standard output ... |
| start exit code | removed | a start that exits 3 ...; a start that ends on a signal ... |
| status on stderr | stdout only | a status running line on standard error is read too |
| version equal | removed | a daemon that reports a version other than ... |
| probe throws | treated as alive | a probe that throws ... |
| alive | removed | a daemon pid the probe reports as ended ... |
| record gone at the update | only a set daemon refused | a record removed before the update ... |
| daemon already set at the update | removed | a record that already names a daemon ... |
| bounds 30000, 15000 | 30001, 15001 | the bounds reach the runner ... |
| list filter `<uuid>.json` | any `.json` | listSessions lists only <uuid>.json records ... |
| running is true | `running === false` only | equivalent: the loosened form does not typecheck (`version` exists only on the running variant), and at run time the version check refuses an unknown status with the same class |
