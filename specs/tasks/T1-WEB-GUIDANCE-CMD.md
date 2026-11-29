---
id: T1-WEB-GUIDANCE-CMD
title: "aidlc web guidance search and retrieve: a closed input check before any process, the version line, the saved-file path line, the network skip of --card, and every failure as one web line"
status: todo
branch: T1-WEB-GUIDANCE-CMD
worktree: D:\wt\AIDLC\T1-WEB-GUIDANCE-CMD
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web.ts
  - src/cli/main.ts
  - tests/surface/web-guidance.test.ts
  - changelog.d/T1-WEB-GUIDANCE-CMD.md
  - specs/tasks/T1-WEB-GUIDANCE-CMD.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/web-guidance.test.ts tests/infra/web-version.test.ts tests/infra/web-run-bin.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R11. WHEN `aidlc web guidance search <query>` or `aidlc web guidance retrieve <ids>` receives a query or an id list outside its closed character set or over its length limit, the command shall refuse it with class `refused` before it starts any process.
  - R12. WHEN the guidance tool saved a retrieval to a temporary file, the command shall print the path of that file on a line of its own.
  - R13. WHEN a guidance command is given `--card <id>` and the `forbid` list of that card names the network, the command shall start no process, print one line that names the card and the skipped lookup, and exit with code 0.
acceptance:
  - 1. `tests/surface/web-guidance.test.ts`, new file: ten generated tests at module scope, one per refused form (a percent sign, an ampersand, a double quote, a line feed, a leading dash) for `search` and for `retrieve`: exit code 1, one line `web: refused: ...`, no runner call, and nothing written under the state root or the cache root. RED on main: the export is missing. [R11]
  - 2. A query of 201 characters and an id list of 501 characters are refused the same way (one test each). [R11]
  - 3. A valid `search` prints the version line first and then the tool output unchanged. [R11]
  - 4. A retrieval whose tool output holds `Output (12.3 KB, 240 lines) saved to <path> to prevent CLI stdout truncation.` prints `[web] saved retrieval: <path>` on a line of its own. [R12]
  - 5. `--card <id>` on a card whose `forbid` holds `network` makes no runner call, prints the skip line and exits with code 0. [R13]
  - 6. `--card` with an id no card has is refused with class `refused`. [R13]
  - 7. A tool exit other than 0 whose output holds `No guide found for use case` has class `guide-not-found`; one whose output holds `[!CAUTION]` has class `feature-gate`; any other has class `tool-failed` (one test each). [R11]
  - 8. An error that is not a `WebError`, thrown inside the action (an injected file-system failure), prints `web: internal: ...` on standard error with exit code 1, and no line that starts `aidlc:`. [R11]
  - 9. Through `runCliInProcess`: `web guidance search a&b` exits 1 with `web: refused:` on standard error, and the `--card` case in a temporary repository prints the skip line. [R11] [R13]
  - 10. With the registry unreachable: exit 1 and `web: registry-unreachable:` on an empty cache; `cached (freshness unverified)` on the first line of standard output with one complete install. [R11]
  - 11. The attempt evidence holds the output of `npm run build && npm run bench -- --check`, inside the ceilings of `bench/baseline.json` (reviewer-verified). [R11]
depends_on: [T1-WEB-VERSION]
budget: 150
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "the `list`, `legacy-scan`, `install` and opt-in commands of the tool"
  - "caching search results"
  - "the DevTools commands"
hygiene: "Main at c56da31c. Plus the three cards before it. Line numbers below are of main at 126f485c. `src/cli/main.ts:77-87` builds the context, `:1097` is the `review` group to model the `web` group on, `:31` imports `loadCardRegistry`; the last catch of `main` prints `aidlc: <message>` for an error nobody caught, which spec R9 does not allow here (Codex finding 8); `Card.forbid` is `src/core/types.ts:187`; `runCliInProcess` is `tests/infra/cli-inprocess.ts:123`. `bench/baseline.json:81-92` holds the `cli.start` ceilings with 2 percent slack on dependency bytes, and CI runs `npm run bench -- --check`: the action loads the adapter with `await import`. Upstream `modern-web-guidance` 1.0.2, read as data: `modern-web.mjs:1073-1075` prints `Output (<n> KB, <m> lines) saved to <path> to prevent CLI stdout truncation.` and a second line that starts `Read <path> in full`; `:394` throws `No guide found for use case: <id>`; `:373-389` build a gate message that starts `> [!CAUTION]`; `:398` reads `.mwgrc` from the working directory. Every `id` of the package files matches `[a-z0-9-]+`. try/catch: the action catches every error, prints `failureLine` of it and sets exit code 1; none reaches the outer handler. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-GUIDANCE-CMD

## Deliverable
The `web` command group of the CLI with `guidance search <query>` and `guidance retrieve <ids>`, each with `--card <id>`, on top of `selectVersion`, `ensureInstall` and `runBin`, and `webAction`, the wrapper every `aidlc web` action runs in.

## Design
- Query: first character a letter or a digit, then letters, digits, spaces and the characters `. , : _ + ( ) / -`, at most 200 characters. Id list: ids of `[a-z0-9-]+` separated by commas, at most 500 characters. A value outside is `refused` before any process starts and before any record is read or written.
- The tool runs with the worktree root as `cwd`, so its `.mwgrc` applies, bound 60000 ms.
- Standard output: the version line, then the tool output unchanged, then `[web] saved retrieval: <path>` when the tool reported a saved file.
- `webAction(fn)`: runs the action and, for any error, prints `failureLine(error)` on standard error and sets exit code 1. T1-WEB-DEVTOOLS-CLI uses the same wrapper.
- Skip line: `[web] skipped guidance <search|retrieve> for card <id>: its forbid names the network`, for a `forbid` entry that holds the word `network` in any case; exit code 0.
- The action loads the adapter with `await import('../delivery/web.ts')`.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/web-guidance.test.ts tests/infra/web-version.test.ts tests/infra/web-run-bin.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
Adds `aidlc web guidance search <query>` and `aidlc web guidance retrieve <ids>`, each with `--card <id>`. Adds `webAction`, `guidance`, `webDeps` and `webCacheRoot` to `src/delivery/web.ts`.

### Why / Intent
Spec R11 to R13 give sessions a bounded way to read modern web guidance. Every failure stays one `web:` line (R9).

### How / Behaviour
The query or id list must match its closed form before anything else runs. `--card` reads the card with the file system only. A card whose forbid names the network gives a skip line and exit 0. Only then does the command resolve the repository with git and run the selected install, bounded at 60000 ms.

### System impact
The CLI gains a `web guidance` group. Its actions import the adapter only when they run, so other commands load nothing new. For a `web` invocation only, a parse error or a bad `-C` prints a `web:` line.

### Security
The value reaches the tool as one argv entry with no shell. No `web:` line quotes tool output. A saved-file path is printed only when absolute and free of control characters. A POSIX start time from a listing longer than 500 ms is not used, so a live lock holder is never replaced.

### Tests and review
`tests/surface/web-guidance.test.ts` covers the eleven acceptance items with injected deps and no real tool. CLI tests record every child-process start and allow none on the refusal and skip paths. A guard sweep loosened each added guard and saw a test fail.

### Risk
Low. The commands are new and opt-in. The probe runs one process listing per call, which is slow on Windows. A slow POSIX listing makes a waiter time out rather than take a lock.

### Ownership
The `aidlc web` adapter in `src/delivery/web.ts` and its CLI group in `src/cli/main.ts`.

### Docs
None in this card; T1-WEB-DOCS documents the commands.

## Attempt evidence

RED: commit f249fffd adds `tests/surface/web-guidance.test.ts` alone; every test fails because `src/delivery/web.ts` does not export `guidance` (first failing test: `acceptance 1: search refuses a query with a percent sign before any process or record [R11]`).

| Acceptance | Test(s) in `tests/surface/web-guidance.test.ts` |
|---|---|
| 1 | the ten `acceptance 1: search/retrieve refuses ... with a percent sign / an ampersand / a double quote / a line feed / a leading dash ...` tests: exit 1, one `web: refused:` line, no runner call, no state root and no cache root |
| 2 | `acceptance 2: a query of 201 characters ...`, `acceptance 2: an id list of 501 characters ...`; boundaries `closed form: a query of 200 characters ...`, `... an id list of 500 characters ...` |
| 3 | `acceptance 3: a valid search prints the version line first and then the tool output byte for byte` |
| 4 | `acceptance 4: a retrieval the tool saved to a file prints [web] saved retrieval: <path> ...` and the `saved retrieval:` tests |
| 5 | `acceptance 5: search --card ...`, `acceptance 5: retrieve --card ...` (no runner call, skip line, exit 0, no state or cache directory) |
| 6 | `acceptance 6: --card with an id no card has is refused ...`; `--card: the id ... is not of the card id form ...` |
| 7 | the three `acceptance 7:` tests; `tool failure:` tests for a signal, no exit code and exit 0 |
| 8 | `acceptance 8: an error that is not a WebError thrown inside the action ...` (webAction) and `acceptance 8: a file-system failure of the card registry inside the CLI action ...` (runCliInProcess, `readdirSync` of the card directory fails with EACCES) |
| 9 | `acceptance 9: aidlc web guidance search a&b ...`, `acceptance 9: aidlc web guidance retrieve --card ...` |
| 10 | the two `acceptance 10:` tests |
| 11 | `npm run build && npm run bench -- --check`, below; the `cli.start` counts are the same with and without this change (measured by building HEAD's two sources, then this change) |

Bench (`npm run build && npm run bench -- --check`, Windows):
```
ok   cli.start            [dist] modules 260/254  depBytes 1.27M/1.27M  startFsCalls 136/113  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet
```

Values from outside, each checked before it decides anything or is printed:

| Value | Check | Class when it disagrees | Test |
|---|---|---|---|
| query | `^[\p{L}\p{Nd}][\p{L}\p{Nd} .,:_+()\/-]*$` (u flag, no m flag), at most 200 code points | refused | acceptance 1, 2; `closed form:` tests |
| id list | `^(?!-)[a-z0-9-]+(?:,[a-z0-9-]+)*$` (no m flag), at most 500 characters | refused | acceptance 1, 2; `closed form:` tests |
| `--card` id | `CARD_ID_REGEX` before any registry lookup; unknown id | refused | `--card: the id ...`, acceptance 6 |
| card `forbid` | absent, or a list of strings; an entry matching `\bnetwork\b` (i) skips | refused | `--card: a forbid that is a string / a list with a number ...`, `--card: a card whose forbid ...` |
| exit code, signal | read first: success only for exit 0 and no signal; a signal is `tool-failed` whatever the output | tool-failed | `tool failure: the web line of ...` |
| timedOut | `runBin` throws first | timeout | `tool failure: a tool past its injected bound ...` |
| stdout, stderr | searched for the two phrases only after a failed exit; never quoted | guide-not-found, feature-gate, tool-failed | acceptance 7 |
| stdout on success | printed unchanged | none | acceptance 3 |
| stderr on success | not printed | none | `success: the standard error of a tool that exited 0 is not printed` |
| saved-file line | retrieve only, whole line (CRLF line end allowed) | none (no line printed) when absent or inside a longer line | `saved retrieval:` tests |
| saved-file path | absolute, no control character, U+2028 or U+2029; one such line at most | tool-failed | `saved retrieval: a relative path / a carriage return / a U+2028 / two saved-file lines ...` |
| signal name | `^SIG[A-Z0-9]{1,10}$`, else `unknown` | tool-failed | `tool failure: the web line of a signal outside the signal name form ...` |
| LOCALAPPDATA, XDG_CACHE_HOME, home | non-empty and absolute for the platform; win32 has no fallback | internal | `cache root:` tests |
| process listing | a listing that fails keeps the pid alive | none | `webDeps probe:` tests |

Word-by-word reading of R11 to R13 and the eleven items against the code:
- Letters are Unicode letters (`\p{L}`) and digits are decimal digits (`\p{Nd}`), as the Design's words name them; spaces are U+0020 only (U+00A0 refused, tested). Length counts code points.
- The id form is `[a-z0-9-]+` with commas, as written; acceptance 1 adds the refusal of a leading dash of the list, and only of the list (`css-grid,-view` runs, tested).
- "the word `network` in any case": `\bnetwork\b` with the i flag (`networking` does not skip, tested).
- Exactly the three tool classes of acceptance 7, decided after exit code and signal; a signal is not "an exit other than 0", so it is `tool-failed`.
- The bound is 60000 ms (`guidanceMs`, injectable); `cwd` is the worktree root.
- Nothing found that accepts less or more than the words beyond the decisions listed next.

Decisions on points the card leaves open (the reading under which less runs and less is printed):
- Nothing is printed before the outcome is known: a failed call prints no version line.
- The tool's standard error on success is not printed.
- The value is checked before the card; a refused value on a skipping card is refused.
- A saved-file line with a relative path, a control character in its path, or a second such line is `tool-failed`.
- A commander parse error of the two commands (unknown option such as `-grid`, a missing or extra argument) prints one `web: refused:` line, exit 1.
- `LOCALAPPDATA` missing, empty or not absolute on win32 is `internal`, with no fallback to the home directory. An `XDG_CACHE_HOME` that is not absolute is ignored; darwin ignores it.
- The probe keeps a pid alive when the process listing cannot be read, so a lock holder is never replaced on an unknown.

Guard sweep (each guard loosened, `node --test tests/surface/web-guidance.test.ts`, then restored):

| Guard | Loosened form | A test that failed |
|---|---|---|
| query first character | first class allows the rest of the set | acceptance 1: search ... a leading dash |
| query `^` / `$` / no m flag | anchor removed / m flag added | acceptance 1: search ... a percent sign / a line feed |
| query set | `&` added; `\p{Zs}` added | acceptance 1: search ... an ampersand; closed form: search refuses U+00A0 |
| query length | 201; `>=`; UTF-16 length | acceptance 2 (201); closed form: 200 characters; closed form: 200 letters outside the BMP |
| id leading dash | `(?!-)` removed | acceptance 1: retrieve ... a leading dash |
| id `^` / `$` / no m flag | removed / added | acceptance 1: retrieve ... a percent sign / a line feed |
| id class / empty id | upper case allowed; `*` for `+` after a comma | closed form: retrieve refuses "CSS-grid"; "css-grid," |
| id length | 501; `>=` | acceptance 2 (501); closed form: 500 characters |
| card id form | check removed | --card: the id "" is not of the card id form ... |
| unknown card | check removed | acceptance 6 |
| forbid shape | check removed | --card: a forbid that is a string ... |
| network word, any case | `\b` removed; i flag removed | --card: ... networking ...; acceptance 5 |
| signal before exit code | `|| r.signal !== null` removed | tool failure: ... a signal with an exit code of 0 |
| signal first; signal name; exit code form | each removed | tool failure: a tool ended by a signal ...; ... outside the signal name form; ... no exit code and no signal |
| the two phrases; stderr searched | each removed | acceptance 7 (guide-not-found, feature-gate) |
| retrieve only | `true` | saved retrieval: a search output ... |
| one saved line; absolute; control | `> 2`; each removed | saved retrieval: two saved-file lines / a relative path / a carriage return |
| saved `^` / `$`; CR strip; line feed before | each removed | saved retrieval: ... inside a longer line; ... no final line feed ... CRLF |
| cache root: absolute; darwin ignores XDG; no LOCALAPPDATA; no home | each loosened | cache root: win32 with LOCALAPPDATA relative / darwin / missing / home not absolute |
| probe: unknown listing; row lookup | alive false; always found | webDeps probe: a listing that fails ...; ... a pid the listing lacks ... |
| webAction exit code; guidance wraps non-WebError | removed | acceptance 1 (exit 1); rule: a non-WebError of the card lookup ... |
| bin of the install; guidance bound | constant | closed form: " --help" (argv); success: ... bound ... |
| main.ts: parse error as a web line; its control characters | `configureOutput` removed; replace removed | cli: a leading-dash query ...; cli: ... with a line feed |
| main.ts: webAction around the action; registry lookup | removed; `() => ({})` | acceptance 9 (a&b); acceptance 9 (--card) |
| main.ts: failed dynamic import | none | equivalent: no test input makes the import of a present module fail without replacing the module loader |

No loosened guard hung a run. Diff of `src/`: about 180 lines, over the budget of 150; the excess is the deps builder and cache root rule the coordinator's brief asks for, and the parse-error line.

Why a query cannot be read as an option: `runBin` passes the value as one argv entry with no shell, so the tool's argument parser sees `search` and one value. A parser treats an entry as an option only when it starts with `-`; the query's first character is a letter or digit, and the id list may not start with `-`. The test `closed form: a query holding " --help" after a space ...` shows `grid --help` arrives as one entry. The tool's own parser was not read in this card.

### Attempt 2: repair of R3 decision 1 (findings F1, F2, F3)

RED: commit 97d58dc8 adds the finding tests alone. On 0f8c99b4, 28 failed. These include every `finding 1: the CLI ... starts no process` test (`spawnSync git` recorded), both `--card` skip tests, the unknown and malformed `--card` tests and `repositoryOf`. They also include the `finding 3:` tests for `-C` naming a file, `-C` naming a missing directory, an unknown global option and an unknown subcommand. Seven `finding 2:` probe and lock tests failed too: the probe used `Date.now()` before the listing, and the lock replaced a live holder. Passing on 0f8c99b4: the bare leading-dash query, the missing argument, `--card` with no value, the positive control and the win32 creation-date test. The two `web`/`web guidance` no-subcommand tests were added with the fix, and both fail on the main.ts of 0f8c99b4.

| Finding | Fix | Tests |
|---|---|---|
| F1 process before the check | The action builds the context (git) lazily: only `deps()` and the tool's `cwd`, both after the value check and the card. `--card` reads the card through `repositoryCard`, which uses the file system only. | `finding 1:` tests through `runCliInProcess`, with every `node:child_process` start recorded and blocked: the ten acceptance 1 forms, 201 and 501 characters, a bare leading-dash query, the skip from the root and from a subdirectory, an unknown id, a malformed id, and `--card` of the `-C` directory. Each test asserts no start, an empty state directory and an empty cache base. A positive control shows the recorder counts. |
| F2 unstable start time | The probe reads the injected clock before and after the listing. A POSIX start is the time after minus the elapsed time `ps` printed, and it is used only when the listing took 0 to 500 ms; otherwise the probe returns alive with no start. On win32 the creation date is kept. | `finding 2:` tests at 100, 500, 501 and 4000 ms and with a clock that went back; win32 at 4 s; a fast and a slow probe; a live holder behind slow and fast listings (`timeout`, body never runs); an ended holder (replaced). |
| F3 failures outside webAction | For a `web` invocation only, commander's errors go to a silenced `writeErr` and are thrown through `exitOverride`. The `-C` refusal of `preAction` is thrown too. `main` catches each and prints `failureLine`, exit 1. | `finding 3:` tests, one per failure way in the table below; `another command keeps its aidlc line` and `an error of another command that escapes main keeps the aidlc line` check that other commands are unchanged. |

Child processes of one `aidlc web guidance` call, in the order they start, after the repair:
1. Before the action: the program's `preAction` hook checks `-C` with `statSync` and starts none; commander starts none; `invokesWeb` reads argv only.
2. Value check, `--card` lookup (`existsSync`, `loadProjectConfig`, `loadCardRegistry`): none. A refusal or a skip ends here.
3. `deps()` builds the context: git from `resolveRepoIdentity` and `resolveStatePaths` (`ctx` in main.ts).
4. `selectVersion` with no pin: the process listing of the probe (PowerShell on win32, `ps` elsewhere) for this process and for each holder read, under the selection lock. Then `npm config get registry` and `npm view <pkg> dist-tags.latest --prefer-online`.
5. `ensureInstall`: `npm config get registry`; for an install that is not complete, the probe's listing under the install lock, then `npm install`.
6. `runBin`: `node <bin> search|retrieve <value>`, with the cached context as `cwd` and no new git.

How `--card` finds the card without git (`repositoryCard`): the nearest ancestor of the `-C` directory, else of the process directory, that holds `.git` (directory or file), read with the file system only. Its `aidlc.config.json` names the card and archive directories (defaults when absent).
- Main checkout: the checkout root and its `specs/tasks`.
- Card worktree: the worktree root (its `.git` is a file) and the worktree's own committed cards. A card added on main after the worktree's base is not seen there.
- Subdirectory: the repository root above it (tested).
- Outside any repository: no card, so the command prints `refused` ("no card has the id"), with no process (tested at the `repositoryCard` seam with an injected file check).

Probe time rule: on POSIX, `startMs = after - elapsed`. Its error is below the listing's duration plus 1000 ms, because `ps` prints elapsed time in whole seconds. With the limit of 500 ms the error is under 1500 ms, inside the 2000 ms tolerance of `recordLock`. A listing over 500 ms, a clock that went back or a time that is not a number gives `{ alive: true }` with no start. `replaceable` then returns `seen.startMs !== undefined && holder.pidStart !== null && Math.abs(...) > START_TOLERANCE_MS`, which is false, so the holder stays. Each consumer of the probe:
- `selectVersion`'s lock (`web-locks/<pkg>.json`): the waiter polls and ends with `timeout` after `selectWaitMs` (75000).
- The install lock (`<registry>/<pkg>/install.json`): the same, after `installLockWaitMs` (330000).
- The caller's own `pidStart` in both: `null` when unknown. Another caller then never replaces that holder while it is listed alive.

Failure ways of a `web guidance` invocation outside `webAction`:

| Way | Before the repair | Now | Class | Test |
|---|---|---|---|---|
| `-C` names a file | `aidlc: --cwd ...` from `fail` in `preAction` | `WebInputRefusal` thrown and caught in `main` | refused | `finding 3: -C naming a file ...` |
| `-C` directory missing | the same | the same | refused | `finding 3: -C naming a directory that does not exist ...` |
| unknown global option before `web` | `error: unknown option` | CommanderError through `exitOverride` | refused | `finding 3: an unknown global option before web ...` |
| missing argument; `--card` with no value; extra argument; leading-dash option | `web: refused:` from the leaf's `outputError` (now removed) | CommanderError | refused | `finding 3: a missing argument ...`, `--card with no value`, `cli: a second value ...`, `cli: a leading-dash query ...` |
| unknown subcommand of `web guidance` | `error: unknown command` | CommanderError | refused | `finding 3: an unknown subcommand ...` |
| `web` or `web guidance` with no subcommand | help text on stderr, exit 1 | CommanderError `commander.help`, help text silenced | refused | `finding 3: web with no subcommand ...`, `web guidance ...` |
| error while the command tree is built | `aidlc:` from bin/aidlc.js | caught in `main` | internal | none: the tree is built by constant code, and no input reaches it |
| configuration that does not parse | `web: internal` inside `webAction` | unchanged | internal | `finding 3: a configuration that does not parse ...` |
| rejected dynamic import | `web: internal: the web adapter cannot be loaded` | unchanged | internal | none: no test input makes a present module fail to import |
| `--help` | help, exit 0 | unchanged | none | `finding 3: web guidance search --help still prints the help ...` |

Rule 3 rows added by the repair:

| Value | Check | Class | Test |
|---|---|---|---|
| directory of `--card` | nearest ancestor holding `.git`, file system only; none gives no card | refused | `finding 1: the repository of a directory ...`, `the card of a directory ...`, `--card reads the card of the -C directory ...` |
| that repository's configuration | `loadProjectConfig` schema; a failure is an error inside the action | internal | `finding 3: a configuration that does not parse ...` |
| probe clock readings | before and after the listing; 0 to 500 ms on POSIX, else no start | none (alive, start unknown) | `finding 2:` tests |
| argv of a web invocation | the first operand past options and the `-C` value is `web` | decides only where a failure prints | `finding 3:` tests and the two `another command` tests |

Word-by-word reading against the new code:
- R11 "before it starts any process": the value check is the first step of `guidance`, and the context with its git runs after it. Tested with every child-process start recorded.
- R12 is unchanged.
- R13 "shall start no process": the card is read with the file system only. "Print one line that names the card and the skipped lookup, and exit with code 0": tested at the CLI from the root, from a subdirectory and with `-C`.
- Acceptance 1 "nothing written under the state root or the cache root" now holds at the CLI level too.
- Acceptance 5, "makes no runner call", now also means no process of any kind.
- Acceptance 9's two CLI cases now run in a repository made without git.
- The other items are unchanged. I found no other place where the code accepts less or more than the words.

Re-reading the repair hunks for what they newly break:
- Other commands: the `exitOverride`, the silenced `writeErr` and the `main` catch apply only when argv invokes `web`. The two `another command` tests check `-C` on `doctor` and an error that escapes `board`.
- In-process exits: a value that is not an `Error` (the harness's exit signal) passes through `main`'s catch unchanged, so `--help` still exits 0 (tested).
- A card worktree reads its own cards for `--card`, as stated above.
- `tests/surface/hook-entry-fail-closed.test.ts` failed once (`acceptance 4: the same throw on a UserPromptSubmit or Stop event ...`) in a run of every surface test alongside other test files. It passed alone with the repair and with the main.ts of 0f8c99b4. It runs the `hook` command, which `invokesWeb` leaves on the old path; I read it as a timing failure under load.

Guard sweep of the repair (each loosened, test file run, restored); no run hung:

| Guard | Loosened form | A test that failed |
|---|---|---|
| `repositoryOf` `.git` marker | return the directory itself | `--card ... run from a subdirectory` |
| `repositoryOf` stop at the root | return the root | `finding 1: the repository of a directory ...` |
| `repositoryCard` no repository | removed | `the card of a directory ...; with no repository there is none` |
| `repositoryCard` configuration | fixed directories | `acceptance 9: ... retrieve --card ...` |
| card of the `-C` directory | process directory only | `--card reads the card of the -C directory ...` |
| context after the checks | context built first | the `finding 1: the CLI ...` tests |
| card without git | `context().root` | `finding 1: --card ... run from the repository root ...` |
| `invokesWeb` `-C` value; options | each removed | `finding 3: -C naming a file`; `an unknown global option` |
| `writeErr` silenced | removed | `cli: a leading-dash query ...` |
| `exitOverride` help codes; rethrow | always throw; never throw | `--help still prints ...`; `cli: a leading-dash query ...` |
| `preAction` web refusal | removed | `finding 3: -C naming a file ...` |
| `main` catch web only; Errors only | each removed | `an error of another command that escapes main ...`; `--help still prints ...` |
| `webFailure` refused; subcommand text | each removed | `cli: a leading-dash query ...`; `web with no subcommand ...` |
| probe 500 ms; `<=`; clock back; time after; win32; injected clock | 5000; `<`; removed; time before; removed; `Date.now` | `501 ms`; `exactly 500 ms`; `a clock that went back`; `100 ms`; `win32 ... 4 s`; `100 ms` |

Bench (`npm run build && npm run bench -- --check`), the same counts as attempt 1:
```
ok   cli.start            [dist] modules 260/254  depBytes 1.27M/1.27M  startFsCalls 136/113  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
```
