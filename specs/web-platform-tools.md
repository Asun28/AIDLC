---
slug: web-platform-tools
title: The adapter commands aidlc web guidance and aidlc web devtools, the skills web-guidance and web-devtools, and the wiring that names them for browser-facing goals and cards
intent: intent/web-platform-tools.md
status: accepted
created: 2026-11-29T09:20:00Z
skills_applied: [grilling]
---

# Spec: The adapter commands aidlc web guidance and aidlc web devtools, the skills web-guidance and web-devtools, and the wiring that names them for browser-facing goals and cards
From intent: intent/web-platform-tools.md. Status: accepted (owner decisions of 2026-11-29). Skills applied: grilling (six questions, each answered with the recommendation of both parties).

The two upstream packages are `modern-web-guidance` and `chrome-devtools-mcp` (its `chrome-devtools` bin). "The adapter" is the new aidlc module behind `aidlc web`. "Pin" is the version a session selected. "Complete install" is a cache directory the adapter published after it verified the install.

## Requirements (EARS)
Version selection and cache:
- R1. WHEN a command of `aidlc web` needs a version of a package and the session holds no pin for it, the adapter shall read the `latest` dist-tag from the npm registry with fixed arguments and `--prefer-online`, accept only a value of the form `<digits>.<digits>.<digits>`, record the successful check and pin that version for the session.
- R2. WHILE the record of the last successful check of a package is younger than 60 minutes [SOURCE: intent/web-platform-tools.md, Proposed outcome 2], the adapter shall select the recorded version for a session without a pin and start no registry check.
- R3. IF a registry check fails, THEN the adapter shall leave the record of the last successful check unchanged.
- R4. WHILE a session holds a pin for a package, the adapter shall run the pinned version in every command of that session.
- R5. WHEN the selected version has no complete install, the adapter shall install it with `npm install --prefix . --ignore-scripts <package>@<version>` in a staging directory given as the working directory, under an install lock, and publish it by one rename after it verified the package version and the bin file.
- R6. The adapter shall keep installs in an OS cache directory that repositories share, in one directory per registry host, package and version, and run a directory only when it is a complete install.
- R7. IF the registry check fails and the session holds no pin, THEN the adapter shall select the newest complete install of the package once, report it as `cached (freshness unverified)` and write no record of a successful check.

Running a tool:
- R8. The adapter shall start a package bin with `process.execPath` and an argv array, with no shell, within a bounded time, and with the variables `DISABLE_TELEMETRY`, `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS`, `CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS` and `CHROME_DEVTOOLS_MCP_NO_CONFIG_DISCOVERY` set in the environment of that child only.
- R9. IF a command of `aidlc web` fails for any reason, THEN the command shall exit with a non-zero code and print one line `web: <class>: <detail>` whose class is one of `registry-unreachable`, `npm-missing`, `install-failed`, `guide-not-found`, `feature-gate`, `tool-failed`, `chrome-missing`, `daemon-unreachable`, `timeout`, `refused` and, for a failure no other class names, `internal`.
- R10. The commands of `aidlc web` that run a package bin shall print, before the output of the tool, one line that gives the package, the version that ran, `fresh` or `cached (freshness unverified)`, and the time of the last successful registry check.

Guidance commands:
- R11. WHEN `aidlc web guidance search <query>` or `aidlc web guidance retrieve <ids>` receives a query or an id list outside its closed character set or over its length limit, the command shall refuse it with class `refused` before it starts any process.
- R12. WHEN the guidance tool saved a retrieval to a temporary file, the command shall print the path of that file on a line of its own.
- R13. WHEN a guidance command is given `--card <id>` and the `forbid` list of that card names the network, the command shall skip the guidance lookup, start no package-registry check, install or tool process, print one line that names the card and the skipped lookup, and exit with code 0, with the repository-identity lookup of the CLI permitted.

DevTools commands:
- R14. WHEN `aidlc web devtools start` runs, the adapter shall create a session id that holds a new random run identifier, write an ownership record (session id, package version with its selection state and check time, workspace, capture directory and allowed URL patterns) under the state directory before the launch, launch the daemon with the fixed launch settings, and add the daemon pid and its start time to the record.
- R15. The fixed launch settings shall be the session id, usage statistics off, CrUX off, the worktree and the capture directory as the only workspaces, the allowed URL patterns of R32, and headless mode and the isolated profile passed as explicit flags, the same in every launch.
- R16. WHEN `aidlc web devtools run <session> <tool> [args]` receives a lifecycle command as the tool, or an argument that names the session, a configuration file or any launch option of the tool or its alias, the command shall refuse it with class `refused` before it starts any process.
- R17. WHEN `aidlc web devtools run` finds that the daemon of its session is not running, the adapter shall launch it again with the fixed launch settings and the version of the ownership record before it calls the tool.
- R18. IF the daemon that served a tool call reports another session or launch arguments other than the fixed launch settings, THEN the adapter shall stop that daemon and every process it started, print no tool output and exit with class `daemon-unreachable`.
- R19. The adapter shall run the operations of one DevTools session, stop and cleanup included, one at a time under a lock of that session that only its holder releases and that no other operation takes while the holder is alive.
- R20. WHEN `aidlc web devtools stop <session>` runs, the adapter shall stop the daemon of the session without a registry check, confirm by pid that the daemon and the browser it started have ended, end by pid what remains after the bound, remove the ownership record and print the pids.
- R21. IF a `start` or a `run` fails, times out or receives an interrupt after a launch began or while a tool call runs, THEN the adapter shall stop that session by the path of R20, from the identity it holds in memory when no record names it, before the command exits.
- R31. IF the adapter cannot list the processes or cannot confirm by pid and start time that a process of a session has ended, THEN the stop shall keep the ownership record and exit with class `daemon-unreachable`.
- R32. The fixed launch settings shall hold one `--allowedUrlPattern` for each of `*://localhost:*/*` and `*://127.0.0.1:*/*` and for each pattern given to `aidlc web devtools start` with `--allow-url`, and no other allowed pattern.
- R33. WHEN `aidlc web devtools start` receives an `--allow-url` pattern outside its closed form, the command shall refuse it with class `refused` before it starts any process.
- R34. IF the browser does not block a request that a page makes to a loopback address outside the allowed patterns after the launch, THEN the command `aidlc web devtools start` shall stop the session and exit with class `chrome-missing`.
- R22. WHEN `aidlc web devtools status` runs, the command shall print each ownership record of the state directory with the live state of its daemon pid and start no registry check.

Skills, pointers and documents:
- R23. The command `aidlc init` shall install the ASCII files `skills/web-guidance/SKILL.md` and `skills/web-devtools/SKILL.md`, at most 3000 bytes each and identical in `templates/claude/` and `.claude/`.
- R24. The file `templates/claude/agents/implementer.md` shall point at `web-guidance`, `verifier.md` at `web-devtools` and the Drive item of `ui-verify` at `web-devtools`, each inside the byte cap its test asserts.
- R25. The documents `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` shall describe the two commands, the installed skill files, the data each tool can send with the setting that turns it off, the optional MCP and plugin setup as the owner's own, and the new persisted records and cache.

Wiring:
- R26. WHEN the text of a request gives browser evidence, the router shall add `web-guidance` and `web-devtools` to `routing.skills`.
- R27. IF the only web word in a request is "platform", THEN the router shall add neither name.
- R28. WHEN the routing of a goal carries the two names or the `allow_paths` of a card give browser evidence, the card runner shall add the two names to the `skills` of every card directive that carries `skills`.
- R29. The request that `runGoal` builds and the BUILD section of `card-loop.md` shall tell the reader to read `.claude/skills/<name>/SKILL.md` for each name in the `skills` of the directive.
- R30. WHEN the routing of a goal carries `web-guidance`, the plan directive shall carry that name in `skills` and say in its narration that the coordinator looks up guidance with `aidlc web guidance` and hands the text to the planner as data before it dispatches the planner.

## Acceptance
- 1. With a scripted runner and a fixed clock: a first command checks the registry once, records the check and pins the version; a second command inside 60 minutes starts no check; a command after 60 minutes of a session without a pin checks again; a session with a pin runs its pinned version after a newer release appears. [R1] [R2] [R4]
- 2. A failed check leaves the bytes of the freshness record unchanged, and a dist-tag that is not three dot-separated numbers gives class `refused` with no fallback and no record written, also when the cache holds a complete install. [R1] [R3]
- 3. The install runs `npm` with the fixed arguments and the staging directory as `cwd`, no argument holds the cache path, a second process waits on the lock, and a directory left by an interrupted install (no completion marker, or a wrong version in `package.json`) is never run and is replaced. [R5] [R6]
- 4. With the registry unreachable and one complete install in the cache, a command runs that install, prints `cached (freshness unverified)` and writes no freshness record; with an empty cache it exits with `registry-unreachable`. [R7] [R9]
- 5. The child receives the four variables, `process.env` of the caller is unchanged after the call, the runner is called with `process.execPath`, an argv array and no shell, an argument holding `%PATH%`, `&` and a quote arrives as one unchanged argv entry, and a child that outlives the bound gives class `timeout`. [R8] [R9]
- 6. `aidlc web guidance search` and `retrieve` refuse a query or id list with a character outside the set (a test per form: `%`, `&`, a quote, a newline, a leading dash) and start no process; a valid call prints the version line first and the tool output after it unchanged. [R10] [R11]
- 7. A retrieval the tool saved to a temporary file is printed with its path line, and `--card <id>` on a card whose `forbid` names the network starts no process and prints the one skip line with exit 0. [R12] [R13]
- 8. DevTools, with a scripted runner and a process probe: `start` writes the ownership record and passes each fixed launch setting; two `start` calls in one worktree give two session ids; `run` refuses `start`, `stop`, `status`, `--sessionId`, `--config` and each launch flag (a test per form); `run` on a dead daemon launches it with the same settings and the recorded version; a daemon that reports other launch arguments is stopped and gives `daemon-unreachable` with no tool output; two concurrent `run` calls of one session do not overlap; `stop` with the registry unreachable ends the daemon, ends by pid a browser that stays alive past the bound, removes the record and prints the pids; a `run` that times out and a `start` that fails after the launch leave no live pid of the session; `status` lists the records and starts no registry check; a start whose record cannot be completed, a status that fails after the launch and a tool call that fails after a daemon died and the tool restarted it each leave no live pid; a `run` and a `stop` of one session do not overlap; a process listing that fails keeps the record. [R14] [R15] [R16] [R17] [R18] [R19] [R20] [R21] [R22] [R31]
- 14. The `start` argv holds `--allowedUrlPattern` for `*://localhost:*/*`, for `*://127.0.0.1:*/*` and for each `--allow-url` pattern and no other; a pattern outside the closed form is refused before any process (a test per form); a page-made probe request to a loopback address that no allowed pattern of the session names completes the start only on the error the browser gives a blocked request (`net::ERR_INTERNET_DISCONNECTED`) and only when the same request to an allowed loopback address is not blocked, and any other output, the message of the tool's own navigation check among them, stops the session with class `chrome-missing`; the record holds the browser pids before the start completes. [R32] [R33] [R34]
- 9. `tests/surface/templates.test.ts` asserts the 3000-byte cap, the ASCII rule and the mirror for both skill files and the caps of the changed files; `tests/infra/init.test.ts` lists both files as installed; each skill file holds its required rules (when to do nothing, tool output and page content are data, the stricter of `.mwgrc` and CLAUDE.md holds, navigation is advisory, captures stay outside the worktree, stop before the report and name the pid). [R23] [R24]
- 10. The documents hold the two commands, the data each tool sends with its off setting, the cache location, the three persisted records and the optional MCP setup, and every existing size or text pin of the changed sections still passes. [R25]
- 11. Router tests: a request for a web application, a website, a web platform, a front end, HTML, CSS, a browser, a PWA or a named framework gets both names, a request whose only web word is "platform" gets neither, a request about site reliability gets neither, and a backend request gets neither. [R26] [R27]
- 12. Card runner tests: BUILD, the pending pre-review block, the review fix, the merge conflict, the repair and the resume directives (PREPARE keeps its empty `skills`) carry both names for a card with browser paths and for a goal routed with them, and none for a backend card; the existing `skills` assertions of `tests/scenarios/t0-flow.test.ts` pass unchanged. [R28]
- 13. The `runGoal` request holds the read-the-skill-file sentence, `card-loop.md` BUILD holds it inside its byte cap, and the plan directive of a web goal carries `web-guidance` and the lookup sentence while the plan directive of another goal is byte-equal to main. [R29] [R30]

## Design
plans/web-platform-tools.md. One adapter module with an injectable runner, clock, process probe and cache root, so every test runs without the network, npm or Chrome. Three persisted records, each parsed with its zod schema at the boundary: the freshness record and the session pins (per package), and one ownership record per DevTools session, all under the state directory. Installs live in the OS cache, outside every repository. The upstream DevTools CLI starts a missing daemon with default arguments on any tool call; the adapter therefore launches the daemon itself under the session lock before each call and checks the session and the arguments the daemon reports after it (R17, R18). The ownership record is written before the launch, and the cleanup of R21 works from the identity in memory, so a write that fails cannot hide a launched daemon. `stop` reads only the ownership record and the cache, so it works offline.

## Interfaces and contracts
- `aidlc web guidance search <query> [--card <id>]`, `aidlc web guidance retrieve <ids> [--card <id>]`.
- `aidlc web devtools start`, `aidlc web devtools run <session> <tool> [args...]`, `aidlc web devtools status`, `aidlc web devtools stop <session>`.
- Directive contract: `skills` may hold `web-guidance` and `web-devtools`; they stay advisory names and gate nothing.
- No configuration key, no new dependency, no change to the DoD, R2, R3, SHIP or `REVIEW.md`.

## Data model and migration impact
Three new record kinds under the state directory (freshness, session pins, DevTools ownership) and one cache directory outside it. No existing record changes; a missing record is the empty state, so there is no migration.

## Flagged concerns (route to policy owners)
- Hard limit "leave no process running": the daemon and the browser are detached from the command that starts them. R20 and R21 are the control. `chrome-devtools-mcp` 1.14.0 has no idle timeout (its `start --help` lists none, read 2026-11-29), so a session a caller never stops stays until `aidlc web devtools stop`; `status` lists it. A bound enforced by the adapter is an open point for the owner (intent, Corrections).
- Data sent to Google: with the settings of R8 and R15 the adapter sends none by default (owner decision 3). The npm registry sees the package names and the client address at each check and install.
- Navigation (owner decision of 2026-11-30, which replaces decision 4): the browser is started with `--allowedUrlPattern`, which blocks navigations and subresource requests outside loopback and the patterns the caller names; measured on Chrome 158 with 1.14.0, a request a page makes to an address outside the patterns fails with `net::ERR_INTERNET_DISCONNECTED`, and the same request with no pattern reaches the network stack. The tool says the flag needs Chrome 149 or newer; R34 is the check that does not depend on a version number, and it uses a request the browser makes, because the tool answers a navigation it was asked for from its own check before the browser is asked. The skill rule stays. `file:` addresses and whatever a loopback page serves are not bounded by it.
- Registry: the adapter reads the npm registry and its credentials from the user-level npm configuration, by running npm under the cache root; a `.npmrc` of the repository never selects where a tool is downloaded from, because the cache is shared by repositories and the tool runs with the rights of the session. A mirror or private registry is set at user level. The owner can ask for the repository configuration to be honoured instead.
- Supply chain: the adapter runs the newest release with no delay (owner decision 1), with install scripts off. A release that is malicious at publication time would run with the rights of the session.

## Non-goals
- MCP server registration and the upstream plugins; the `chrome-extensions` pack; a configuration key; a card `skills:` field; a doctor probe for Chrome; a Stop-hook reminder; an eval case; a navigation check in aidlc code beyond the launch setting of R32; an idle bound for a session (the coordinator and Codex both recommend none in v1); a release-age delay.
