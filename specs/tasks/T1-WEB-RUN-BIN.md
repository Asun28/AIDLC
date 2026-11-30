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

## PR summary

### What
Adds `runBin`, `failureLine` and `versionLine` to `src/delivery/web.ts`. They are the bin runner and the two lines of `aidlc web`.

### Why / Intent
Spec R8, R9 and R10 need one place that starts a tool bin. Every failure must print one classified line.

### How / Behaviour
`runBin` calls the runner with `process.execPath`, an argv array, no shell and a bound. The child gets a copy of the environment with the four privacy variables at `1`. A timeout is class `timeout`; a bin that cannot start is `tool-failed`.

### System impact
No command calls these functions yet. The guidance and DevTools cards use them and print both lines.

### Security
No detail quotes tool output, a rejection message or an unchecked error code. `failureLine` prints only the message it is given, on one line, cut at 300 code points.

### Tests and review
`tests/infra/web-run-bin.test.ts` covers the eleven acceptance items, eight argv forms through the real runner, and every added guard. A guard sweep loosened each guard and saw a test fail.

### Risk
Low. The functions are new and unused until later cards wire them.

### Ownership
The `aidlc web` adapter in `src/delivery/web.ts`.

### Docs
None in this card; T1-WEB-DOCS documents the commands.

## Attempt evidence

Attempt 1 RED: commit cb715e27 holds `tests/infra/web-run-bin.test.ts` alone. The test `acceptance 1: the environment the runner receives holds DISABLE_TELEMETRY=1 [R8]` failed, with the whole file, on `SyntaxError: The requested module '../../src/delivery/web.ts' does not provide an export named 'failureLine'` (`runBin` and `versionLine` were missing too). After the RED commit, five guard tests were added to the same file (three ERRNO forms, the over-long receipt code and the exit-1 `[spawn error]` receipt), because the guard sweep needed them; no assertion of the RED commit changed apart from the stderr of the no-code spawn test, which gained a code-shaped word before the canary so that a regex without its end anchor fails.

DoD: `npm run typecheck && npm run check:tree && node --test tests/infra/web-run-bin.test.ts tests/infra/web-cache.test.ts tests/surface/changelog-fragments.test.ts`, exit 0; check:tree 102 tests, 102 pass; the card's tests 172 tests, 172 pass, 0 fail, 0 skipped.

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1: the environment the runner receives holds <name>=1 [R8]`, one generated test per variable | pass (4) |
| 2 | `acceptance 2: process.env and the environment of the deps are deep-equal before and after a call [R8]` | pass |
| 3 | `acceptance 3: the runner gets process.execPath, the bin file as the first argument, shell false, the cwd and the bound [R8]` | pass |
| 4 | `acceptance 4: the argument a%PATH%&"b arrives as one unchanged argv entry [R8]`, and `argv: the acceptance 4 form, through the production runner ...` | pass |
| 5 | `acceptance 5: a real script that never exits ends at the injected bound with class timeout and its pid has ended [R8] [R9]` | pass |
| 6 | `acceptance 6: a receipt of a bin that could not be started gives class tool-failed [R9]` | pass |
| 7 | `acceptance 7: failureLine of a WebError of class <class> is one web: <class>: line [R9]`, one generated test per class | pass (11) |
| 8 | `acceptance 8: failureLine of a plain Error ...` and `acceptance 8: failureLine of an Error with the code EACCES ...` | pass |
| 9 | `acceptance 9: a detail that holds a line feed stays one line in failureLine [R9]` | pass |
| 10 | `acceptance 10: versionLine of a fresh selection gives fresh and the time of the last check [R10]` | pass |
| 11 | `acceptance 11: versionLine of a cached selection with no recorded check gives cached (freshness unverified) and none [R10]` | pass |

### Exported names

- `runBin(deps: Pick<WebDeps, 'runner' | 'env'>, binFile: string, args: readonly string[], options: { cwd?: string; timeoutMs: number }): Promise<ExecReceipt>`
- `failureLine(error: unknown): string`
- `versionLine(s: WebSelection): string`, with `interface WebSelection { package: WebPackage; version: string; selectedAs: 'fresh' | 'cached'; checkedAt: string | null }`

### The two line formats (freeze point for T1-WEB-GUIDANCE-CMD and T1-WEB-DEVTOOLS-CLI)

- Failure: `web: <class>: <detail>`. The class is one of `WEB_FAILURE_CLASSES`. Every C0 and C1 control character, U+2028 and U+2029 in the detail becomes a space; a detail over 300 code points is cut to its first 300 and ends with `...`; a blank detail prints `no detail`. Example: `web: timeout: the bin passed its bound of 150000 ms`
- Version: `[web] <package> <version> fresh; last registry check <ISO time>`, or `[web] <package> <version> cached (freshness unverified); last registry check <ISO time>|none`. Example: `[web] chrome-devtools-mcp 1.14.0 fresh; last registry check 2026-11-29T10:00:00.000Z`

### Decisions on points the card does not cover

- Bound: `timeoutMs` must be a whole number from 1 to 2147483647. The production runner treats 0 as no bound, so any other value starts nothing and is class `internal`.
- Environment: every key whose upper-case form is one of the four names is removed on every platform, then the exact name is set to `1`. On POSIX another spelling is a different variable the tools do not read, so removing it changes nothing the tool sees.
- Tool output: no `runBin` detail holds the stdout or stderr of the bin or a rejection message. A timeout gives the bound; a start failure gives the error code when it matches `^E[A-Z0-9_]{1,30}$` (a rejection's `code`, or the last word of the receipt's `[spawn error]` line), else `no error code`.
- An unexpected error inside `runBin` (a runner that resolves to no receipt) is class `internal` with the error's type name only. A `WebError` from the runner passes through unchanged.
- `failureLine` of a value that is neither an `Error` nor a string prints `a thrown <null|typeof> value`; an object with a `message` property that is not an `Error` is treated the same, so its text is not printed. A message getter that throws, or a message that is not a string, prints `no detail`. A `WebError` with a class outside the list prints `internal`.
- `versionLine` assumes a package of the bin table, a version of three dot-separated numbers, a `toISOString` time, and a check time for `fresh`. Anything else throws `WebError` class `internal` with fixed text that quotes no value.

### Input forms and failure paths

| Form | Result | Test |
|---|---|---|
| empty argument, line feed, space, quote, `%PATH%`, `&`, the acceptance 4 form, 8000-character argument; bin path with a space; real child through `run` | one unchanged argv entry each | `argv: <form>, through the production runner and a bin path with a space, ...` (8) |
| deps env with `DISABLE_TELEMETRY=0`, `disable_telemetry=0`, an empty value, a mixed-case name | exact name at `1`, no other spelling, deps env unchanged | `env: a deps environment with a privacy variable at 0, empty or in another letter case ...` |
| the real child | sees the four at `1` | `env: the real child of the production runner sees the four variables at 1` |
| a call that throws | `process.env` and deps env byte-equal | `env: process.env and the deps environment are byte-equal after a call that throws` |
| `timedOut` receipt with the canary in stdout and stderr | `timeout`, the detail names the bound only | `timeout: a timed-out receipt gives class timeout ...` |
| spawn-failure receipt, canary before it | `tool-failed (ENOENT)` | acceptance 6 |
| spawn-failure receipt with no code at its end, or an over-long code word | `tool-failed (no error code)` | `spawn failure: ...` (2) |
| exit null by signal without `[spawn error]`; exit 1 with `[spawn error]` text | receipt returned | `spawn failure: ...` (2) |
| rejection ENOENT, EACCES, EPERM, code holding the canary, code with text before or after, over-long code, a string, `undefined`, `null` | `tool-failed`, the code or `no error code`, no message | `rejection: a runner rejection with <form> ...` (10) |
| rejection with a `WebError` | the same object | `rejection: a WebError from the runner passes through unchanged` |
| runner resolves to no receipt | `internal` | `internal: a runner that resolves to no receipt gives class internal` |
| bound 0, -1, 1.5, NaN, Infinity, 2147483648 | `internal`, runner not called | `bound: a timeoutMs of <n> ...` (6) |
| bound 2147483647 | accepted | `bound: the largest timer delay ...` |
| `failureLine`: each class; plain `Error`; `Error` with `EACCES`; a string; `undefined`; `null`; an object; an object with a message; a number | one line, class as listed, non-empty detail | acceptance 7, 8 and `failureLine: ...` |
| detail with LF, CR, tab, ESC `[31m`, NUL, DEL, U+0085, U+2028, U+2029 | each a space | acceptance 9, `failureLine: a carriage return, a tab, ...` |
| detail of 801 characters, of 300, of 301 astral characters | cut to 300 plus `...`; not cut; cut by code points | `failureLine: ...` (3) |
| empty and blank detail; message not a string; throwing getter; forged class | `no detail`; `internal` | `failureLine: ...` (3) |
| error with a stack, cause, code and extra property holding the canary | only the message printed | `failureLine: prints the given detail and nothing else of the error ...` |
| detail holding the canary | printed as given, nothing added | `failureLine: a detail that holds a credential pattern ...` |
| `versionLine` fresh with a time; cached with none; cached with a time | the frozen format | acceptance 10, 11, `versionLine: a cached selection with a recorded check ...` |
| `versionLine` package outside the table or with LF; version `latest`, with LF, `v1.14.0`; state `stale`; time `yesterday`, with a trailing LF, with a leading space; fresh with no time | `internal`, fixed text | `versionLine: <form> is refused ...` (10) |

### Guard sweep

Each guard was loosened in turn in `src/delivery/web.ts`, `tests/infra/web-run-bin.test.ts` was run, and the file was restored. Every run ended by itself, in 0.9 to 3.9 s, and in 31.4 s for the removed bound, which the script's 30 s self-exit ended.

| Guard | Loosened form | Failing test |
|---|---|---|
| bound whole number | `isSafeInteger` removed | `bound: a timeoutMs of 1.5 ...`, `... of NaN ...` |
| bound lower | `< 1` to `< 0` | `bound: a timeoutMs of 0 ...` |
| bound upper | removed | `bound: a timeoutMs of 2147483648 ...` |
| bound upper inclusive | `>` to `>=` | `bound: the largest timer delay, 2147483647 ms, is accepted` |
| bound passed to the runner | `timeoutMs` dropped | acceptance 3, acceptance 5 (ended at 31.4 s) |
| env letter-case filter | exact name only | `env: a deps environment with a privacy variable at 0, ...` |
| env filter | removed | the same |
| env set to `1` | removed | acceptance 1 (4), `env: the real child ...` |
| env copy | deps env written in place | acceptance 2, `env: ... letter case ...`, `env: ... after a call that throws` |
| shell false | `shell: true` | acceptance 3 and the argv tests (11 fail) |
| WebError pass-through | removed | `rejection: a WebError from the runner passes through unchanged` |
| ERRNO `^` | removed | `rejection: ... a code with text before an error code ...` |
| ERRNO `$` | removed | `rejection: ... a code with text after an error code ...`, `... more than 31 characters ...` |
| ERRNO length | `{1,30}` to `+` | `rejection: ... a code-shaped value of more than 31 characters ...` |
| ERRNO applied | removed | `rejection: ... a code outside the errno form ...` and 3 more |
| `timedOut` check | removed | acceptance 5, `timeout: a timed-out receipt ...` |
| spawn failure needs exit null | dropped | `spawn failure: a bin that ran, exited 1 and printed [spawn error] itself ...` |
| spawn failure needs `[spawn error]` | dropped | `spawn failure: a bin killed by a signal with no spawn error ...` |
| receipt code `$` | removed | `spawn failure: a spawn-error receipt with no error code at its end ...` and the over-long one |
| receipt code length | `{1,30}` to `+` | `spawn failure: ... more than 31 characters gives no error code` |
| catch-all to `internal` | removed | `internal: a runner that resolves to no receipt gives class internal` |
| failureLine class in the list | removed | `failureLine: a WebError holding a class outside WEB_FAILURE_CLASSES ...` |
| message is a string | removed | `failureLine: an Error whose message is not a string, ...` |
| getter try/catch | removed | the same |
| control set C0 | narrowed to LF | `failureLine: a carriage return, a tab, ...` |
| control set C1 | narrowed to DEL | the same |
| U+2028 and U+2029 | removed | the same |
| cut `>` | `>=` | `failureLine: a detail of exactly 300 characters is not cut` |
| cut | removed | `failureLine: a detail longer than 300 ...`, `... code points ...` |
| cut by code points | UTF-16 units | `failureLine: the cut counts code points, ...` |
| blank detail | removed | `failureLine: an empty or blank detail is printed as no detail` and the getter test |
| blank detail | empty only | `failureLine: an empty or blank detail ...` |
| versionLine bin table | removed | `versionLine: a package outside the bin table ...`, `... with a line feed ...` |
| versionLine version | removed | `versionLine: a version that is a dist-tag ...` and 2 more |
| ISO `^` | removed | `versionLine: a check time with a leading space ...` |
| ISO `$` | removed | `versionLine: a check time with a trailing line feed ...` |
| state check | removed | `versionLine: a state outside fresh and cached ...`, `... fresh selection with no check time ...` |
| fresh needs a time | removed | `versionLine: a fresh selection with no check time ...` |
