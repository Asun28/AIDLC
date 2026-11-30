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

## PR summary

### What
Adds `src/delivery/web-devtools-checks.ts` with three pure functions: `refuseToolArgs`, `parseStatus` and `verifyLaunch`.

### Why / Intent
A DevTools tool call must never change the session or its launch settings. The daemon's own report must show those settings.

### How / Behaviour
`refuseToolArgs` accepts a dash-led argument only as `-`, a negative number or `--<name>[=<value>]` with a plain ASCII name. It refuses every other dash-led argument and any name of a launch option or alias. Every one-dash group is now refused: the parser reads it as short options, and tool parameters use two dashes. `parseStatus` reads the three `status` lines, and `verifyLaunch` compares them with the session id and the fixed settings. The socket must carry the exact name the tool builds from the session id, user name and uid.

### System impact
No command uses the module yet. The start and run cards of DevTools call it.

### Security
A refusal or mismatch names only a tool, an option or a field, never a value or status text. Output it cannot parse is a mismatch, never a match.

### Tests and review
`tests/infra/web-devtools-checks.test.ts` has 390 generated tests: the ten acceptance items, the input forms of the brief and each guard. A scratch fuzz run against yargs-parser found no accepted argument that sets a protected key. Formal review is R3 by Codex.

### Risk
The option list is that of 1.14.0 and goes stale when a release adds an option. The status read-back still catches such a launch. Callers must pass the user name and uid of `os.userInfo()`.

### Ownership
The T1-WEB cards of goal web-platform-tools own this module.

### Docs
`docs/ARCHITECTURE.md` names `web-devtools-checks.ts` in the `src/delivery/` paragraph. The changelog fragment is `changelog.d/T1-WEB-DEVTOOLS-CHECKS.md`.

## Attempt evidence

RED: commit 47b0b8ac, `acceptance 1: the lifecycle tool start is refused [R16]` failed with ERR_MODULE_NOT_FOUND (the module did not exist).

Attempt 2 (candidate 67aefdc8 withdrawn: a Windows user name with a dash could never match). RED: commit b2c5ec05, 20 tests failed on behaviour, among them `verifyLaunch matches the socket of a user name with one dash, mary-ann [R18]`. Two tests of attempt 1 that expected a mismatch for an expected session id that is a prefix of the reported one now expect `refused`: the expected id must have the UUID shape, so it is refused before any comparison; both results are never a match.

Attempt 3 (R3 decision 1, finding F1, short-group alias bypass). RED: commit 7e5d409e, 14 tests failed on candidate 382deb9d, among them `the short group -1u=http://x is refused for its alias u [R16]`. The repair removed the letter-run scan and put a scan of every character before the first `=` in its place, so no second copy of the number rule exists. `-1W=x` and `-xU` were added after RED for the letter-case guard; `-1W=x` fails on 382deb9d, `-xU` passes there.

| Form | Result | Test |
| --- | --- | --- |
| `-1u=http://x`, `-_w=/tmp`, `-?e=/tmp/chrome`, `-5u`, `-u5`, `-1e5`, `-1e=x`, `-0x1e`, `-=u`, `-u.x=1`, `-x.u`, `-5.u`, `-1.5e`, `-/w`, `-x/u`, `-W`, `-.e`, `-xU`, `-1W=x` | refused, the detail names the alias | the short group <form> is refused for its alias <alias> |
| `--u.x=1`, `--u=`, `--no-u`, `--U`, `-headless=` | refused | the written form <form> is refused for <name> |
| `--headless.x=1`, camel and kebab case, leading and trailing space | refused | the written form "<form>" of a launch option is refused |
| unicode minus before `u`, en dash before `w=x`, `-` with full-width `u`, `http://x/?u=1`, `-.5`, `-a=u` | pass | <form> passes: the parser reads no launch alias in it |
| `-5`, `-0.5`, `-`, empty | pass | acceptance 5: the value ... passes |
| `--` | refused | -- is refused |

Attempt 4 (R3 second pass, finding F2, option-line-terminator bypass). RED: commit 83211b12, 56 tests failed on candidate b920b719, among them `F2: a session override with LF inside the option name is refused [R16]`. The class of F1 and F2 is a check that reads an argument one way while the parser reads it another way, so the scan was replaced by a closed shape.

The rule as implemented: after leading white space is removed, an argument that does not start with an ASCII dash is a value and passes whatever it holds. yargs-parser treats an argument as an option only when it starts with `-` (every option branch of its loop tests `^-`, `^--` or `^-[^-]`), so text after a line break or a space is never read as an option. A dash-led argument is accepted only in one of three forms, and any other is `refused` whatever it holds:
1. `-`;
2. a negative number as yargs-parser 21.1.1 reads one, `/^-(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)$/` (its `negative`, line 83; the same expression is in the yargs 18.2.0 bundle of the tool, `third_party/cli.js:1854` of 1.12.0), with no `m` flag, so a number followed by a line break is no number;
3. `/^--([A-Za-z](?:-?[A-Za-z0-9])*)(?:=[\s\S]*)?$/`: an ASCII letter, then ASCII letters, digits and single inner dashes, then optionally `=` and a value of any characters. The name is then normalised (dashes removed, lower case, a leading `no` removed) and refused when it is a launch option name or alias.
A one-dash group, `--`, `---`, and a name with a line terminator, white space, a dot, an underscore, a NUL or a character outside ASCII never reach the list: the shape refuses them. A refused argument's detail names a launch option when its leading name characters name one, else the rule; it never quotes the argument.

Removed: the short-group scan, the cut of the name at `=` or `.`, the removal of white space inside the name, and the separate refusal of `--`. Kept as before: the removal of leading white space, so a value that starts with white space and then a dash is still refused. Your brief asked for such a value to pass. It stays refused because a test of attempt 1 asserts the refusal and no test may change from refused to accepted; it is the reading under which less passes.

Tests whose expectation changed (pass to `refused`, never the other way): `a full-width u after a dash ...` (`-` then a full-width `u`) and `a value after an equals sign that holds u ...` (`-a=u`). Both are one-dash groups outside the three forms. `-u-5`, `-u--a`, `--a\nx`, `--a x` and `--a\r\nx=v` were added after RED for the anchor guards and are refused on b920b719 too, except `--a\nx`, `--a x` and `--a\r\nx=v`, which fail there.

Fuzz evidence (`checks-fuzz4.mjs`, a scratch script outside the repository; readers: yargs-parser 21.1.1 with the defaults and `sessionId` as a string, the same with `short-option-groups` off, and the yargs bundle of chrome-devtools-mcp 1.12.0, the newest copy on the machine, with `sessionId` declared as the tool declares it). Property: when `refuseToolArgs` accepts, no key any reader sets, after the same normalisation and also cut at its first character outside `[A-Za-z0-9-]`, is a launch option or alias. Summary line:
`corpus 112906 arguments, 225812 cases (single and [arg, 'x']), accepted 3496, violations 0, leading-name violations 0; control: 90968 refused cases where the default parser sets a protected key`
Keys set on accepted cases are of two kinds, both harmless: the name of an accepted `--<name>` that is no launch option (such as `categoryInputx`, `x-headless`), which the tool's strict mode rejects as unknown; and, only with `short-option-groups` off, the digit keys `5`, `0` and an empty key from `-5`, `-0.5` and `-.5`, which name no launch option.

Second reading of the three functions for the same class (a value from outside read two ways):
- `args=` entries are compared whole with the fixed flags, so `--headless` followed by LF, U+2028 or a space, and `--Headless`, are not `--headless`: a mismatch (tests `an args= entry --headless with ...`). A `--filesystem-root=` entry with a line break after the path is a mismatch.
- `socket=`: a socket with U+2028 inside the directory name is a mismatch; one broken by LF leaves the pid line without its fields, an unparsed result.
- Status lines: only a line that starts with `pid=` is a pid line, so a notice that holds `pid=` mid-line is ignored; a second `pid=` line, or the running line joined to the pid line by U+2028, makes the output unparsed.
- `parseStatus` splits lines on CRLF, CR and LF only. U+2028 and U+2029 do not split a line there, so a line holding them never equals the running line, a field or a flag.
- Tool name: `start` followed by LF is refused by the plain-name rule.

| Item | Proof | Result |
| --- | --- | --- |
| 1 | `acceptance 1: the lifecycle tool start/stop/status is refused [R16]` (3 tests) | pass |
| 2 | `acceptance 2: --<name> is refused [R16]` (67 tests, one per name of the Design list) | pass |
| 3 | `acceptance 3: the written form ... is refused [R16]` (4 tests) | pass |
| 4 | `acceptance 4: the short alias form ... is refused [R16]` (12 tests) | pass |
| 5 | `acceptance 5: the value "-5" passes [R16]` | pass |
| 6 | `acceptance 6: ... passes [R16]` (`--pageId 1`, `--url`, `--filePath`, `--types error`, `emulate --viewport 390x844x3`) | pass |
| 7 | `acceptance 7: parseStatus of the genuine 1.14.0 output gives its fields [R18]` and `... of the not-running line ...` | pass |
| 8 | `acceptance 8: verifyLaunch accepts the genuine output ...` and `... the arguments in any order [R18]` | pass |
| 9 | `acceptance 9: ... is a mismatch that names it [R18]` (12 tests) | pass |
| 10 | `npm run check:tree` in the DoD | pass |

Decisions where the card is silent (the reading under which less passes):
- A tool name must be a plain name `[A-Za-z0-9][A-Za-z0-9_-]*`; empty, spaced, path or dash-led names are refused without quoting. Lifecycle names are compared in any case. `status_report` passes.
- Dash-led arguments follow the closed shape of attempt 4 above. `no` without a dash also negates. `-1e5` and `-0x10` are no numbers for the parser (no exponent, no hex), so the shape refuses them. A unicode minus or dash before a letter is a value and passes. `--` is refused by the shape: its name is empty.
- `verifyLaunch`: `--viaCli` is required as measured; each fixed flag exactly once; `--headless=true` and `=false` are mismatches; any other entry is a mismatch. Paths and patterns are compared exactly, with no case or slash normalisation, because the tool reports the path it was given.
- The socket is compared with the exact name the tool builds (1.14.0 `daemon/utils.js`): its file is `server.sock` and its directory name is exactly one of `chrome-devtools-mcp-<id>-<userName>`, `chrome-devtools-mcp-<id>-<uid>` (only when `uid` is 0 or more) or `chrome-devtools-mcp-<id>`. The user name is compared as given, letter case included, because the tool and the caller both read `os.userInfo().username` unchanged; `Admin` checked as `admin` is a mismatch.
- One pair of names is ambiguous: session `<id>` with user `7-alice` and session `<id>-7` with user `alice` build the same name. This is acceptable because the adapter creates only `randomUUID` ids, 36 characters of a fixed shape, and `verifyLaunch` refuses an expected id of any other shape (lower-case hex `8-4-4-4-12`). Two ids of that shape can never be prefixes of each other, so the first 36 characters after `chrome-devtools-mcp-` fix the session.
- `refused` is thrown for an expected session id that is not that shape (empty included), an empty workspace or pattern list or entry, an empty user name or one with `/` or `\`, and a uid that is not an integer from -1 up.
- Callers' contract (T1-WEB-DEVTOOLS-START, T1-WEB-DEVTOOLS-RUN): `LaunchSettings` is `{ sessionId: string; workspaces: readonly string[]; allowedUrlPatterns: readonly string[]; userName: string; uid?: number }`, with `userName: os.userInfo().username` and `uid: os.userInfo().uid` (Node gives -1 on Windows, which means no uid).
- `LAUNCH_OPTIONS` is the one exported list; its code comment says it goes stale with a new release.

Input forms covered (tests of the same names in the file): upper case, kebab case, `no-`, `=value`, one and three dashes, trailing space, leading space and tab, dot notation, a value holding an option name, `-5`, `-0.5`, `-`, empty, `--`, 200000-character arguments and status line; CRLF, CR, blank lines, notice and warning lines, missing or duplicate lines, non-JSON, non-array, non-string entry, bad pid, missing or empty fields, socket with spaces; prefix and dash-continued session ids, case and slash workspace differences; user names `mary-ann`, `a-b-c`, `7` and `abc-def` (each matches only for that user), another user's socket, session `<id>-7` of the same user, `Admin` against `admin`, the three POSIX forms with the right and a wrong id, the `/tmp` uid form with no uid, uid -1 or another uid; expected ids that are a prefix, upper case, non-hex, padded or longer than a UUID; one-dash short groups with an alias after a digit, punctuation, a dot or an `=` in first place, and the values listed in the attempt 3 table; attempt 4: LF, CR, CRLF, U+2028, U+2029, a vertical tab, a form feed, NUL and a tab before, inside and after an option name, each with and without `=value`; F2's session override, launch option, configuration file and negation forms; names starting with a digit, with two dashes in a row, a dash at the end, an underscore, a dot, a non-ASCII letter or a space; values with a line break, a unicode dash or text before an option; `args=` entries with a line break, a space, U+2028 or another letter case; a socket with U+2028 or LF; a notice holding `pid=`, a second `pid=` line, and the running line joined by U+2028.

Guard sweep (each guard loosened, `node --test tests/infra/web-devtools-checks.test.ts`, restored):

| Guard | Loosened form | First failing test |
| --- | --- | --- |
| NUMBER start anchor | removed | the dash-led argument "--5" is outside the accepted shapes and refused |
| NUMBER end anchor | removed | the short group -1u=http://x is refused for its alias u |
| NUMBER without `m` | `m` added | the dash-led argument "-5\n" is outside the accepted shapes and refused |
| NUMBER fraction digits | may be none | the dash-led argument "-5." ... |
| NUMBER digit class | `\w` | the written form "-headless" of a launch option is refused |
| LONG start anchor | removed | the dash-led argument "--a--b" ... |
| LONG end anchor | removed | F2: LF inside the option name is refused |
| LONG without `m` | `m` added | F2: LF inside the option name is refused |
| LONG value `[\s\S]` | `.` | the dash-led argument "--a=x\ny" has the shape --<name>[=<value>] and passes |
| LONG first character a letter | letter or digit | the dash-led argument "--1a" ... |
| LONG single inner dashes | `-*`, or a dash allowed at the end | the dash-led argument "--a--b" ... |
| LONG name class | `\w`, or anything but `=` | "--a_b" ..., the written form "--headless " ... |
| LONG separator `=` | `=` or `.` | the dash-led argument "--a.b" ... |
| lookup `no` negation | removed | acceptance 3: the written form --no-headless is refused |
| lookup dash removal, lower case | each removed | acceptance 3: --no-headless ..., acceptance 2: --categoryInput is refused |
| list lookup of form 3 | removed | acceptance 2: --categoryInput is refused |
| bare `-` accepted | removed | acceptance 5: the value "-" passes |
| number accepted | removed | the value -.5 passes ... |
| value gate (no dash) | removed | a unicode minus before u passes ... |
| shape refusal | removed | the written form "-headless" of a launch option is refused |
| detail hint | removed | the written form -headless= is refused for headless |
| lifecycle lower case | removed | a lifecycle tool name written with upper case is refused |
| tool regex end anchor | removed | a tool name that is a slash is refused |
| tool regex first class | `[A-Za-z0-9_-]*` | a tool name that is empty is refused |
| argument `trimStart` | removed | the written form " --headless" of a launch option is refused |
| line split on CRLF, CR, LF | LF only | parseStatus reads the genuine output with CR line ends |
| line trim | removed | parseStatus reads the genuine output with spaces around each line |
| both running lines | read as not running | ... both the running and the not-running line ... |
| running line required | removed | ... neither line ... |
| one pid and args line | at least one | ... two args= lines ... |
| field order | `s < 0` only | ... no start-date= ... |
| pid regex | removed | ... a pid of zero ... |
| pid safe integer | removed | ... a pid beyond a safe integer ... |
| socket not empty | removed | ... an empty socket= ... |
| start-date non-space | any text | ... a start-date= with a space ... |
| version non-empty | may be empty | ... an empty version= ... |
| args is an array | removed | ... JSON that is not an array ... |
| entries are strings | removed | ... an array with a number ... |
| empty workspace list, pattern list, entry | each removed | verifyLaunch refuses an empty ... (one test each) |
| session id UUID check | removed | verifyLaunch refuses an empty session id ... |
| UUID lower-case hex | case-insensitive, or `[0-9a-z]` | ... a session id in upper case ..., ... with a non-hex letter ... |
| UUID start and end anchors | each removed | ... a prefix before the UUID ..., ... a suffix after the UUID ... |
| user name not empty | removed | verifyLaunch refuses an empty user name ... |
| user name without `/` and `\` | one of the two only | ... a user name with a backslash ..., ... with a slash ... |
| uid integer, from -1 up | each removed | ... a uid that is not an integer ..., ... a uid below -1 ... |
| uid form only for uid 0 or more | any uid | verifyLaunch reports the socket of a uid of -1 written into the name as a mismatch |
| each of the three name forms | each removed | acceptance 8 (user form), the POSIX /tmp socket (uid form), the POSIX runtime-directory socket (bare form) |
| exact directory name | starts with a name | verifyLaunch reports a socket that holds a longer id starting with the session id as a mismatch |
| user name letter case | case-insensitive | ... user Admin checked as admin ... |
| socket file `server.sock` | removed | verifyLaunch reports a socket whose file is not server.sock as a mismatch |
| flag count exactly 1 | at least 1, or at most 1 | ... a duplicate --headless ... and acceptance 9: the one-entry array --viaCli ... |
| list length | removed | acceptance 9: one --filesystem-root= entry missing ... |
| list sort | removed | acceptance 8: verifyLaunch accepts the arguments in any order |
| pattern compare | removed | acceptance 9: one --allowed-url-pattern= entry missing ... |
| other entry | removed | verifyLaunch reports --no-headless beside --headless as a mismatch |
