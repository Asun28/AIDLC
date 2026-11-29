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

## PR summary

### What
New module `src/delivery/web-devtools.ts` adds `startSession`, the `DevtoolsSession` record schema and `launchArgs`. It also exports the record path helpers, `readSession` and `listSessions`.

### Why / Intent
Spec R14 and R15 need an ownership record on disk before any daemon starts. A launch that nothing names could then never be stopped.

### How / Behaviour
`startSession` checks its inputs, creates `<cache>/captures/<id>/` and writes the record without a pid. A `start` output holding the Chrome-missing phrase ends as `chrome-missing`, whatever the exit code. Otherwise each receipt is decided by exit code and signal first. `verifyLaunch` must find the reported socket and arguments to be exactly this launch. The probe must then confirm the reported start time within 2000 ms.

### System impact
No caller uses the module yet; later DevTools cards wrap it in the session lock and the guard. No configuration key, dependency or CLI command changes.

### Security
Every argv value is its own entry. The workspace must be an existing absolute directory without control characters, so it never starts with a dash. Patterns with a leading dash, white space or control characters are refused, and no error detail copies tool output. The bin must be an existing file inside the cache root, and a daemon of another session is never recorded.

### Tests and review
`tests/infra/web-devtools-start.test.ts` holds 148 tests with a recording runner and an injected probe. No real tool, browser or network runs. R3 decision 1 blocked on two findings, which attempt 2 repairs. Attempt 3 follows acceptance 8 by its words. Attempt 4 repairs F3 of the second pass.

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
- Withdrawn in attempt 2 (R3 F1 refuted it): attempt 1 read `status` from both streams joined and ignored its exit code. Now each receipt is decided by exit code and signal first. `status` with any exit code other than 0 or any signal is `daemon-unreachable` before its output is read. Only its standard output goes to `parseStatus`, because 1.14.0 prints the three status lines there and its notices on standard error (measured).
- `start` (attempt 3, the words of acceptance 8): standard output or standard error holding `Could not find Google Chrome executable` is `chrome-missing`, whatever the exit code. The phrase is matched exactly as the card quotes it: case-sensitive, on one stream, with no white space folded. Otherwise an exit code other than 0 or a signal is `tool-failed` with the exit code; exit 0 with no signal goes on to `status`. A `start` past its bound is `timeout` from `runBin`, which gives no receipt to read.
- The phrase in a `status` output is not the case of acceptance 8: a `status` that exits 0 and parses as running goes on, and the pid is recorded.
- `start` and `status` run with the cache root as working directory, so a daemon never holds the worktree open.
- Identity (attempt 2, R3 F2): `start-date=` must be an ISO time that round-trips through `toISOString` (the measured form). The reported start must lie between the session start minus 2000 ms and the clock read after `status` plus 2000 ms; a later or earlier start cannot be the daemon this call launched. The pid must not be this process or 1; pid 0 never parses. The probe must find the pid alive with a start time within 2000 ms of the reported one. A probe that throws, gives no start time or reports the pid ended is `daemon-unreachable`, and nothing of that process is written.
- Bounds come from `startTimeoutMs` and `statusTimeoutMs` in the options, defaults 30000 and 15000 (`DEVTOOLS_LIMITS`); `WebLimits` lives in `web.ts`, which this card does not change.
- The record holds `daemon: null` and `browsers: []` from the first write. After a confirmed launch `daemon` is `{pid, startMs, startDate}`. `startMs` is the probe's start time, never null, because later cards compare a process listing with it. `startDate` is the `start-date=` text of `status`.
- Clocks: `startedAt` is one `now()` read before the record write, so before the launch; the same reading is the lower bound. The upper bound is a `now()` read after `status` returns. The daemon times come from the tool (`startDate`) and the probe (`startMs`), not from the clock.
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
| status not running, no pid line, other version | daemon-unreachable, record kept without pid | acceptance 7; a status that says the daemon is not running ...; a daemon that reports a version other than ... |
| start exit 0 or 1 with the phrase on stderr or stdout; on a signal with the phrase | chrome-missing, record byte-equal, no status call, phrase not copied | acceptance 8 (attempt 1 test and four generated tests); the Chrome-missing phrase on standard output of a start that exits 0 ...; a start that exits 1 with the Chrome-missing phrase on standard output ...; a start that ends on a signal with the phrase ... |
| phrase in lower or upper case, with two spaces, with a line break, split across the two streams | not the phrase: tool-failed on exit 1; on exit 0 the start goes on | the phrase in <form> is not the phrase ... (4 tests); a phrase split across ...; a start that exits 0 with the phrase in another letter case goes on to status |
| phrase in a status that exits 0 and parses as running | goes on, pid recorded | the phrase in a status that exits 0 and parses as running ... |
| worktree that is the captures directory of the cache root | refused, nothing created in it | acceptance 6: a worktree that is the captures directory ... |
| start exit 3; exit 1 without the phrase; on a signal; exit 0 with a signal | tool-failed with the exit code, no output, no status call | a start that exits 3 ...; F1: a start that exits 1 without ...; a start that ends on a signal ...; F1: a start that exits 0 with a signal recorded ... |
| status exit 3 with running output; exit 0 with a signal; ended by a signal; exit 0 not running; exit 0 with the lines on stderr only | daemon-unreachable, first record byte-equal, no output copied | the five `F1: a status ...` tests |
| reused pid (probe 60 s later); probe 2001 ms later or earlier | daemon-unreachable, first record byte-equal | F2: a reused pid ...; F2: a probe start 2001 / -2001 ms ... |
| probe 2000 ms later or earlier | recorded with the probe's time | F2: a probe start 2000 / -2000 ms ... |
| probe gives no start time; reports ended (with or without a start time); throws | daemon-unreachable, first record byte-equal | the four `F2: a probe ...` tests; a probe that throws ... |
| start-date a word, an impossible date, no zone, a number, no milliseconds | daemon-unreachable, first record byte-equal | F2: a reported start-date that is ... (5 tests) |
| reported start 2001 ms after now or before the session start; 2000 ms | refused; recorded | F2: a reported start later than now / earlier than the session start ... (4 tests) |
| reported pid of this process, 1, 0 | daemon-unreachable, first record byte-equal | F2: a reported pid that is ... (3 tests) |
| a stored daemon without a probe start time | readSession internal | F2: a record whose daemon has no probe start time ... |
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
| cache root inside the worktree (real path) | removed | a cache root linked into the worktree ... (since attempt 3 the test also checks that no `captures` directory appears in the worktree; without it the new capture-directory check still refuses, one step later) |
| `within` equal case | equal not inside | a cache root that is the worktree ... |
| `within` `..` case | removed | 45 tests |
| captures inside the cache root | removed | a captures directory linked outside ... |
| record exists for the id | removed | a session id whose record exists already ... |
| Chrome phrase; on stdout; on stderr | never matches; stderr only; stdout only | acceptance 8 tests; the Chrome-missing phrase on standard output ... |
| Chrome phrase whatever the exit code (attempt 3) | read only on a failed exit | the Chrome-missing phrase on standard output of a start that exits 0 ...; acceptance 8: a start that exits 0 with the phrase on stderr ... |
| Chrome phrase case-sensitive | lower-case compare | the phrase in lower case / upper case is not the phrase ... |
| Chrome phrase white space kept | white space folded | the phrase with two spaces / a line break inside ... |
| Chrome phrase on one stream | streams joined | a phrase split across standard output and standard error ... |
| capture directory outside the worktree (attempt 3) | removed | acceptance 6: a worktree that is the captures directory ... |
| start exit code | removed | a start that exits 3 ...; a start that ends on a signal ... |
| version equal | removed | a daemon that reports a version other than ... |
| probe throws | try removed | a probe that throws ...; F2: a probe that throws ... (the attempt 1 mutant, treated as alive, is now refused by the start-time check) |
| alive | removed | F2: a probe that reports the pid as ended with a matching start time ... |
| record gone at the update | only a set daemon refused | a record removed before the update ... |
| daemon already set at the update | removed | a record that already names a daemon ... |
| bounds 30000, 15000 | 30001, 15001 | the bounds reach the runner ... |
| list filter `<uuid>.json` | any `.json` | listSessions lists only <uuid>.json records ... |
| running is true | `running === false` only | equivalent: the loosened form does not typecheck (`version` exists only on the running variant), and at run time the version check refuses an unknown status with the same class |

### Attempt 2 (R3 decision 1: F1, F2)

RED: commit 85935698. On candidate ce537fc6, 18 tests failed, among them `F1: a status that exits 3 after printing running output is daemon-unreachable, adds no pid and keeps the first record` and `F2: a reused pid (the probe start 60 s after the reported start) is daemon-unreachable and nothing of it is recorded`. Each failed with "the call did not throw", or with a start that should have proceeded being refused.

Tests of attempt 1 corrected with the findings as evidence: `a status running line on standard error is read too` and `a probe without a start time records the daemon start time as null ...` are removed; F1 and F2 refute them, and the F1 stderr-only and F2 no-start-time tests replace them. `the Chrome-missing phrase on standard output of a start that exits 0 is chrome-missing too` became `a start that exits 0 is not read for the Chrome-missing phrase ...`. The plan names a failure whose output holds the phrase, and classes are decided by exit code first. The fixture daemon in `a record that already names a daemon ...` now has `startMs: 1` to match the schema. `DAEMON_PID` avoids the pid of the test process. Added after RED for guards the sweep found uncovered: the start-date without milliseconds, the stored daemon without a probe start time, the Chrome phrase on stdout of an exit 1, and the ended pid with a matching start time.

Code removed before code was added: the join of the two `status` streams and the read of the Chrome phrase on a start that exited 0.

| Finding | Fix | Tests | Mutant of each guard |
| --- | --- | --- | --- |
| F1 failed-status-accepted | `start` and `status` receipts are decided by exit code and signal before any output is read; `status` stdout only goes to `parseStatus` | the five `F1: a status ...` tests, `F1: a start that exits 0 with a signal ...`, `F1: a start that exits 1 without ...`, `a start that exits 0 is not read ...` | exit code check removed: status exit 3 test fails; signal check removed: status signal test and start signal test fail; joined streams: stderr-only test fails; phrase read before the exit check: start exit 0 test fails |
| F2 reused-pid-recorded-as-owned | start-date must round-trip as an ISO time and lie within the launch window; pid not this process or 1; probe must be alive with a start time within 2000 ms; the record keeps the probe's time | the `F2:` tests (reused pid, plus or minus 2000 and 2001 ms, no start time, ended, throws, five date forms, four window bounds, three pids, stored null start) | round trip removed: no-milliseconds test fails; finite check removed: word, impossible date and number tests fail; each window bound removed or made inclusive: its 2001 or 2000 test fails; probe start check removed: no-start-time test fails; compare removed: reused pid and 2001 tests fail; compare inclusive or tolerance 1999: 2000 tests fail; tolerance 2001: 2001 tests fail; schema nullable: stored-null test fails; record the reported time: 2000 tests fail; each pid check removed: its pid test fails |

Repair guard sweep: 22 mutants of the new guards, each run alone with a 120 s bound. None hung, and each made at least one test fail (column above). The attempt 1 sweep was run again on the new source. The `running is true` guard stays `equivalent:`, for the reason given in its row.

### Attempt 3 (acceptance 8 by its words; candidate 577c5cbc withdrawn)

RED: commit 081bca17. On candidate 577c5cbc, 3 tests failed: `the Chrome-missing phrase on standard output of a start that exits 0 is chrome-missing too` and `acceptance 8: a start that exits 0 with the phrase on stderr / stdout is chrome-missing, record kept, no status call [R14]`. Second RED: commit bf62a75a. `acceptance 6: a worktree that is the captures directory of the cache root is refused ... [R15]` fails on 577c5cbc; the word-by-word reading below found that case.

Test restored: `the Chrome-missing phrase on standard output of a start that exits 0 is chrome-missing too` again expects `chrome-missing`, as in attempt 1. Attempt 2 had reversed it. The reason is the words of acceptance 8: "A `start` output that holds ... ends with class `chrome-missing`" does not depend on the exit code. After RED, the split-stream test now splits at a space, so a join of the two streams would match and the guard is tested. The linked-cache-root test also checks that no `captures` directory appears in the worktree.

Fix: the phrase is checked on each stream before the exit code. The capture directory must lie outside the worktree after links are followed, checked on the real path of `captures` and the session id.

Word-by-word reading of the ten acceptance items against the code:
1. Record at the `start` call: it holds every named field and `daemon: null`, `browsers: []`. The test compares the whole record. Exact.
2. After `startSession`: the record holds `daemon.pid`, the start time (`startMs` from the probe, `startDate` from `status`) and parses with `DevtoolsSession`. Exact; refusing an unconfirmed pid is a failure path, which the item does not describe.
3. One generated test per fixed setting and per pattern given; each checks adjacent entries, once. Exact.
4. No `--workspace` beyond the two and no pattern beyond those given: `launchArgs` emits exactly these, tested by count and by the exact argv test. Exact.
5. Two ids matching `^[a-f0-9-]+$` and two records: the code requires the lower-case UUID form, a subset of that expression. Exact.
6. Under the cache root and outside the worktree. Less than the words before this attempt: a worktree that is `<cache root>/captures` (or contains the real captures directory) would have held the capture directory. Fixed and tested.
7. A `status` output without `pid=` is `daemon-unreachable` and the first record is kept byte-equal. The code is stricter only where F1 asks: a failed `status`, and `pid=` read from standard output only.
8. Fixed in this attempt: the phrase on either stream ends the start whatever the exit code. A start past its bound is `timeout`: `runBin` (frozen) throws without a receipt, so there is no output to read.
9. A record write that fails before the launch is `internal` with no runner call. Exact; an empty capture directory created before the write stays.
10. `npm run check:tree` passes, and `docs/ARCHITECTURE.md` names `web-devtools.ts` in the `src/delivery/` paragraph. Exact.

Attempt 3 sweep: 11 mutants (C1 to C11), each run alone with a 120 s bound. None hung, and each made at least one test fail (rows above).

### Attempt 4 (R3 second pass: F3)

RED: commit 9ed1cebd. On candidate 95d340ed, 20 tests failed: the 4 socket tests, the 11 args tests, `F3: a probe start time that is not a number ...` and the 4 bin-file tests. One example: `F3: a status socket of another session id (everything else matching) is daemon-unreachable, adds no pid and keeps the first record`. The positive tests (Windows form, three POSIX socket forms for uid 1000, forward slashes, `.` and `..`, a user name from `os.userInfo`) pass on 95d340ed too, because it read neither field. `a relative bin file that names the bin from the cache root is refused ...` was added after RED for the absolute-path guard.

Fixture changes, with no change to any expectation: the `status` answer now receives the `start` argv, and its args array echoes the measured 1.14.0 form of what was launched. Attempts 1 to 3 had a two-entry array. The bin file now exists under each fixture's cache root, and the tests that move the cache root place one there, so only the guard each test names can refuse it.

| Finding | Fix | Tests | Mutant of each guard |
| --- | --- | --- | --- |
| F3 wrong-session-recorded-as-owned | After `parseStatus`, `verifyLaunch(status, launched)` must match, else `daemon-unreachable` with fixed text; its reason is not passed on | 4 socket tests, 11 args tests, 4 positive socket and path tests, the `os.userInfo` user-name test | call removed: 15 tests fail; workspace taken as given rather than as resolved: the `.` `..` and forward-slash tests fail; uid dropped: the uid-form test fails; user name fixed: the `os.userInfo` test fails; patterns fixed: acceptance 4 fails; capture directory missing: 45 tests fail |

Expected settings handed to `verifyLaunch`, all taken from the record this call wrote, so they are the strings the `start` argv carried: `{ sessionId, workspaces: [record.workspace, record.captureDir], allowedUrlPatterns: record.allowedUrlPatterns, userName: record.userName, uid: record.uid }`. `verifyLaunch` compares workspaces as given. `record.workspace` is the `path.resolve` form that `start` received, so the forward-slash and `.` `..` tests pass only when the two strings are identical. It throws `refused` for a non-UUID id, an empty list or entry, an empty user name or one with a separator, or a uid below -1 or not an integer. Each of these is refused earlier by this function's own checks (`checkId`, `checkInputs`, the record schema), with the tests `a generated session id outside the UUID form ...`, `no pattern ...`, `an empty pattern ...`, `an empty user name ...`, `a user name with a path separator ...`, `a uid below -1 ...` and `a uid that is not an integer ...`. So it cannot throw at that point; if it did, the `refused` `WebError` would leave unchanged, after the launch, with the first record kept. Its `reason` holds only fixed words, flag names and counts, but is still not passed on.

What `status` returns and the receipt carries, and the other values from outside:

| Value | Check | Class when it disagrees | Test |
| --- | --- | --- | --- |
| status exit code | `!== 0` before any output is read | daemon-unreachable | F1: a status that exits 3 ... |
| status signal | `!== null` | daemon-unreachable | F1: a status that exits 0 with a signal recorded ...; F1: a status ended by a signal ... |
| status `timedOut` | `runBin` throws | timeout | a status past its bound ... |
| status standard output | the only text `parseStatus` reads | as below | every status test |
| status standard error | not read. The tool writes the status lines on stdout and its notices on stderr (measured). A stdout that agrees with the launch in every field decides the outcome, so stderr could change it only by being read as a second status, which F1 refuted | none | F1: a status that exits 0 with its lines on standard error only ...; the phrase in a status that exits 0 ... (phrase on stderr) |
| running line | `parseStatus`; `running !== true` | daemon-unreachable | a status that says the daemon is not running ...; F1: ... not-running line ... |
| `running: 'unknown'` and its problem text | `running !== true`; the problem text is fixed by `parseStatus` and not passed on | daemon-unreachable | acceptance 7 (no `pid=` line) |
| `pid` | `parseStatus` (positive integer); not this process, not 1; the probe below | daemon-unreachable | F2: a reported pid that is the current process / pid 1 / pid 0 ... |
| `socket` | `verifyLaunch`: `server.sock` in `chrome-devtools-mcp-<id>`, `-<user>` or `-<uid>` | daemon-unreachable | the 4 F3 socket tests; the 3 POSIX positive tests |
| `start-date` | ISO round trip; within the session start minus 2000 ms and the clock after `status` plus 2000 ms; within 2000 ms of the probe | daemon-unreachable | F2 start-date tests (5 forms, 4 window bounds) |
| `version` | equal to the launched version | daemon-unreachable | a daemon that reports a version other than ... |
| `args` | `verifyLaunch`: five flags once each, exactly the two `--filesystem-root=`, exactly the patterns, nothing else | daemon-unreachable | the 11 F3 args tests |
| extra lines | ignored by `parseStatus` unless they repeat `pid=` or `args=` (then unknown). They carry no field, so reading them could not change the outcome | none, or daemon-unreachable | the phrase in a status that exits 0 ... (an extra stdout line) |
| start exit code and signal | after the phrase: `!== 0` or a signal is a failure | tool-failed | a start that exits 3 ...; F1: a start that exits 0 with a signal ... |
| start `timedOut` | `runBin` throws | timeout | a start past its bound ... |
| start stdout and stderr | only the fixed phrase is matched, on each stream; nothing is copied | chrome-missing | acceptance 8 tests; the phrase in <form> is not the phrase ... |
| probe `alive` | must be true | daemon-unreachable | F2: a probe that reports the pid as ended ... (with and without a start time) |
| probe `startMs` | present and within 2000 ms of the reported start, written as `!(abs <= 2000)` so NaN is refused | daemon-unreachable | F2: a probe that gives no start time ...; F3: a probe start time that is not a number ...; the plus and minus 2000 and 2001 ms tests |
| probe throws | caught | daemon-unreachable | a probe that throws ... |
| selection | `versionLine` (three-number version, `selectedAs`, ISO `checkedAt`, fresh needs a time); schema `package` literal | internal; refused | a selection outside its form ...; a selection of another package ... |
| bin file | absolute, real path inside the real cache root, a regular file | refused | a bin file that is missing / a directory / outside the cache root / relative ...; a relative bin file that names the bin from the cache root ... |
| user name and uid | schema: non-empty, no separator; uid an integer from -1 up (the `LaunchSettings` checks) | refused | the four user tests |
| session id from the generator | `checkId` before any use | internal | a generated session id outside the UUID form ... |

Attempt 4 sweep: 14 mutants (D1 to D5, E9 to E11), each run alone with a 120 s bound, with no hang. Each made a test fail except E9: equivalent. Without `seen.startMs === undefined`, the negated comparison refuses an undefined start time at run time with the same class. The loosened form does not typecheck, because `daemon.startMs` is a number. The sweeps of attempts 1 to 3 were run again on the new source. No new survivor appeared; the rows whose source text changed were swept again in their new form.

