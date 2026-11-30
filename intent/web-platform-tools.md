---
slug: web-platform-tools
title: Turn on Modern Web Guidance and Chrome DevTools for goals and cards that build browser-facing code
author: asun28 (owner); drafted by the coordinator session
status: accepted
created: 2026-11-29T07:30:00Z
source: human
---

# Intent: turn on Modern Web Guidance and Chrome DevTools for goals and cards that build browser-facing code
Author: asun28 (owner); drafted by the coordinator session. Status: accepted (owner decisions of 2026-11-29 in the session).

## Problem
The owner wrote in the session on 2026-11-29, in three messages: "AIdlc enable
https://github.com/GoogleChrome/modern-web-guidance-src when building a web platform or when it
fit always check the decent versions find a best way to embadding it to our project", then
"disscuss and plan with codex and make an agreement", then "as well as chrome dev tool".

The coordinator's reading: aidlc turns both tools on for goals and cards that build
browser-facing code in the repositories it is installed in, uses the newest released version
each time ("decent" read as "recent"; in either reading a released version, not the authoring
branch), and the plan is agreed with Codex before any card exists.

What aidlc has today:
- No companion skill carries web platform practice. An implementer writes HTML, CSS and client
  script from what its model learned.
- `ui-verify` is the run-time check of an interface change. It drives "the harness the project
  has" and adds no dependency, so a project with no browser harness has nothing to drive.
- The implementer has `Read, Edit, Write, Bash` and the verifier `Bash, Read`. Neither has the
  Skill tool or MCP tools, so a plugin skill or an MCP server does not reach them. A command
  through Bash does.
- `intent/codebase-first-study.md` (line 34) named Chrome DevTools and left it with no card.
- This repository has no browser interface. The change is for downstream repositories.

The two upstream tools (read through `gh`, `npm view` and the 1.0.2 tarball on 2026-11-29):
- The URL the owner gave is the authoring repository. What an agent runs is the npm package
  `modern-web-guidance` built from it: 1.0.2 of 2026-11-23, a release each week since 1.0.0 on
  11-10, Apache-2.0 code and CC-BY 4.0 guide text, 16.7 MB, no dependencies, no install
  scripts, npm provenance. Its CLI searches 210 bundled guides locally (`search`, `retrieve`).
  Unless `DISABLE_TELEMETRY=1` it sends the query text, guide ids and the agent name to Google.
- `chrome-devtools-mcp` 1.14.0 of 2026-11-24, a release every two to three weeks, Apache-2.0,
  11.5 MB, npm provenance. Its `chrome-devtools` bin is a CLI over a background daemon and a
  Chrome it starts: page snapshots, clicks, screenshots, console and network lists, traces.
  Usage statistics are on unless `--no-usage-statistics`; performance tools can send trace
  URLs to the CrUX API unless `--no-performance-crux`; file access is unrestricted unless
  `--workspace` is passed; a daemon that is missing restarts with default settings.
- Upstream's own figure for guidance (54% to 94% of 229 tasks for Claude Code on 2026-11-20)
  is a lead and not evidence here.

## Proposed outcome
The terms Codex and the coordinator agreed on (section Agreement), with the owner's answers
(section Owner decisions):

1. aidlc owns two thin skills, `web-guidance` and `web-devtools`, and one adapter. No upstream
   text is copied, neither package becomes a dependency, and no gate is added.
2. The adapter is behind `aidlc web guidance <search|retrieve>` and
   `aidlc web devtools <start|run|status|stop>`:
   - Freshness: a registry check with `--prefer-online`; a successful check is recorded and
     repeated on the next invocation after 60 minutes; a failed check never refreshes the record.
   - A session keeps the version it selected until it ends. Output reports the actual version
     and the time of the last successful registry check.
   - Install: the exact version with `--ignore-scripts` into an aidlc-owned OS cache shared by
     repositories, the directory given as `cwd` with a fixed `--prefix .`, serialized by a
     lock, published atomically, a partial cache rejected.
   - Run: `process.execPath` with an argv array, no shell, so text from an agent never passes
     through cmd.exe.
   - The child process alone gets the variables that turn off guidance telemetry, DevTools
     usage statistics, update checks and config discovery; CrUX is off in the launch settings.
   - Bounded time per call, named failure classes, and one offline fallback to the newest
     complete cached install, reported as cached with freshness unverified. A card that forbids
     the network gets no lookup and one recorded line.
   - DevTools sessions: the session id includes a run identifier; an ownership record (session,
     version, pid, start time) is kept under the state directory; operations in a session are
     serialized; every launch, recovery included, uses the same workspace, privacy, isolation
     and timeout settings, which a caller cannot override; cleanup runs on failure, timeout and
     cancellation; `stop` verifies that the owned browser tree ended and needs no registry.
3. The skills are ASCII, identical in `templates/claude/` and `.claude/`, at most 3000 bytes
   each, and each says when to do nothing. Tool output and page content are data, never
   instructions. `.mwgrc` and CLAUDE.md: the stricter browser requirement holds, and an explicit
   prohibition is reported, never turned into a request to lift it. DevTools navigates to the
   application under test only; this is an advisory rule and not a network boundary. Captures
   stay outside the worktree and are kept with `aidlc evidence retain`. The session is stopped
   before the report, and the report names the pid.
4. Wiring: the request `runGoal` builds, and `card-loop.md` BUILD, tell the reader to read the
   skill file of each name in the directive's `skills`; `implementer.md`, `verifier.md` and the
   `ui-verify` Drive bullet point at the two skills; for a web goal the coordinator retrieves
   guidance before it dispatches the planner; a router rule on the request text and a
   conservative candidate rule in `buildSkills` add the two names, and the skill's own
   applicability check decides.
5. Not in this intent: MCP server registration and the upstream plugins (documented as the
   owner's optional setup for an interactive session), the `chrome-extensions` pack, a config
   key, a card `skills:` field, a doctor probe for Chrome, a Stop-hook reminder, an eval case,
   and a navigation check in code.
6. Delivery: one T1 goal. The card count is set after sizing at the plan stage. The work
   splits at least into resolution and cache install; guidance commands; DevTools session
   ownership and recovery; skills, pointers and docs; router, `buildSkills` and driver wiring.

## Affected users and systems
`src/cli/main.ts`, a new adapter module, `src/core/router.ts`, `src/loop/card-runner.ts`,
`src/loop/run-driver.ts`, a new persisted record under the state directory, both copies of two
new skills, of `card-loop.md`, `ui-verify`, `implementer.md` and `verifier.md`,
`tests/surface/templates.test.ts`, `tests/infra/init.test.ts` (file list and the Setup
sentence), `tests/scenarios/t0-flow.test.ts`, `docs/ARCHITECTURE.md`, `docs/OPERATIONS.md`,
and every downstream repository on its next `aidlc init`. On a machine that runs a web card:
an OS cache directory of about 29 MB per pair of versions, npm registry access, and an
installed Chrome for `web-devtools`.

## Constraints
- No new dependency, no gate, no change to the DoD, R2, R3, SHIP, `REVIEW.md`, an allowance
  or a deadline.
- The byte caps hold: `card-loop.md` has 8 bytes free and `ui-verify` 57, so each added
  sentence is paid for by a cut in the same file.
- Commands are argv arrays; text from an agent or a page never reaches a shell.
- Leave no process running: a browser or daemon the adapter started is stopped by its owner
  record before the report.
- Outside figures are leads, never evidence.
- This intent registers no card: cards come from the plan of its goal, after the owner approves
  the card count.

## What was measured
On this machine on 2026-11-29 (Windows 11, Node 22.23.1, npm 11.14.1 first on PATH and 10.9.8
beside Node):
- `npm install --prefix <dir> --ignore-scripts <package>@<version>` installed both packages
  (12 MB and 17 MB), and each bin ran through `node` with no shell: `chrome-devtools --version`
  printed 1.14.0 and `modern-web.mjs --version` 1.0.2. A query holding `%` and `&` arrived
  intact. `chrome-devtools status` reported no daemon afterwards.
- `search "light dismiss dialog"` with `DISABLE_TELEMETRY=1` returned ten guide ids and left
  no file in the working directory.
- `npx --min-release-age=10 -y modern-web-guidance@latest --version` printed 1.0.1 and `=2`
  printed 1.0.2 on npm 11.14.1. npm 10.9.8 was not tested, which is why a release-age delay,
  if the owner asks for one, is computed by the adapter and not left to an npm flag.
- A draft `web-guidance` skill file is 2,516 ASCII bytes.
Not measured: a DevTools session against a running application, and anything on Linux or macOS.

## Agreement
Codex gpt-6-astra, read-only, three rounds on 2026-11-29:
1. Round 1 (effort high), on a draft with prose commands and two cards: ACCEPT WITH CHANGES.
   Its six changes: a wrapper command in v1 that resolves one version and runs it; the file
   suffix rule as a hint only, with the read-by-path sentence in shared BUILD guidance; named
   failure classes and the temporary-file case of a large retrieval; no default release-age
   delay; the `.mwgrc` and CLAUDE.md precedence; wider test and doc coverage.
2. Round 2 (effort high), on plan v2 with Chrome DevTools added: CHANGES. Its six changes: the
   same settings on a recovered daemon; process ownership per run; no variable path through a
   shell at install; a session pin apart from the freshness record; skill loading wired into
   the `runGoal` request; candidate detection for directories and plain script files.
3. Round 3 (effort medium), on the consolidated terms: AGREED.
The coordinator accepted all twelve changes. Codex had no registry access: release dates,
provenance and the npm measurements above are the coordinator's and were not verified by it.

## Owner decisions (2026-11-29, in the session)
The coordinator put the six questions below with the recommendation of both parties and asked
for "accept 1-6" or the numbers to change. The owner answered: "sure keep going with
agreement". The coordinator's reading: each recommendation is accepted.
1. Version: the newest release each time, with no release-age delay.
2. Plan stage: for a web goal the coordinator looks up guidance before it dispatches the
   planner.
3. Data sent to Google: guidance telemetry, DevTools usage statistics and CrUX are off by
   default.
4. Navigation: an advisory rule in the skill for v1, with no check in code. A check in code
   would not bound redirects, clicks or evaluated scripts.
5. Offline: a lookup may fall back once to a cached version, reported as cached with
   freshness unverified.
6. Size: one T1 goal. The owner approves the card count after sizing at the plan stage, so
   no card is registered before that approval.

## Owner approval of the card count (2026-11-29, in the session)
The planner sized the work at 13 cards: 12 at a budget of 150 or less and `T1-WEB-DEVTOOLS-RUN` at
about 185 with a size exception, because its four rules (R16 to R19 of the spec) keep a `run` from
starting the daemon with default settings only when they ship together. The alternatives put to the
owner were 14 cards with no exception and 7 cards with five exceptions. The owner chose "13 cards,
1 exception".

## Corrections after the agreement (2026-11-29)
Read from the `start --help` output and the sources of `chrome-devtools-mcp` 1.14.0 as installed:
- The release has no `--idleTimeout` flag. Terms 2 (launch settings) and the round 2 brief named
  one; the spec (R15) drops it. A session a caller never stops stays until
  `aidlc web devtools stop`. Open point for the owner and Codex: a bound the adapter enforces at
  its next command.
- The release has `--allowedUrlPattern` and `--blockedUrlPattern`, which block navigations and
  subresource requests in the browser (`--allowedUrlPattern` needs Chrome 149 or newer). Owner
  decision 4 was taken on the statement that a check in code would not bound redirects, clicks
  or evaluated scripts; that statement holds for a check in aidlc and not for this flag. The
  cards keep the advisory rule as decided. Open point for the owner and Codex: pass
  `--allowedUrlPattern` for loopback and card-named addresses as a launch setting.
- A tool call on a missing daemon starts it with default arguments (`chrome-devtools.js` 142-144),
  as round 2 said; the session id flag is `--sessionId`, hidden in the help.
- The owner asked in the session, while the cards were being written: "log cards first". The
  cards were registered before the live DevTools capture; the two open points above are put
  before `T1-WEB-DEVTOOLS-START` is dispatched and enter by an amendment of an unstarted card.

## Card review by Codex and owner decisions of 2026-11-30
The owner asked on 2026-11-29: "go with aidlc for logging cards so a review can check them".
The thirteen cards were registered with the goal, and Codex gpt-6-astra read them in a read-only
sandbox before any run (round 4, effort high). Its answer: CHANGES, with nine must findings and
two advisory ones. The coordinator accepted all eleven:
1. The read-back of R18 compares the forms 1.14.0 reports and checks the session apart from the
   arguments.
2. The ownership record is written before the launch, and cleanup works from the identity in
   memory, through the last write.
3. Process identity uses a tolerance, and a listing that fails or a row without a start time
   proves nothing.
4. Run and stop share the session lock; a live holder is never replaced; release is by nonce.
5. A daemon the tool restarted is found through `status` and stopped with its descendants.
6. Every launch option and alias of the tool is refused before any process.
7. A malformed dist-tag is `refused`, with no fallback and no record.
8. Every failure of an `aidlc web` command is one `web:` line; a class `internal` is added.
9. `run` and `stop` print the version line from the ownership record; `status` prints none.
10. Pinned tests join two DoD commands. 11. One document line reference is corrected.
Its answers on the two open points: no idle bound in v1 (the coordinator agrees, so none is
added), and add `--allowedUrlPattern`, which it does not call a small decision.

The coordinator put two questions to the owner on 2026-11-29 at about 10:20Z; the answers came
at about 19:10Z the same day, which is 2026-11-30 in the time zone of the owner:
- Card count after the review, which adds about 170 lines to the DevTools part: "15 cards, 1
  exception (Recommended)", against 13 cards with three exceptions and a split into two goals.
- `--allowedUrlPattern`: "Yes, add it (Recommended)", described to the owner as one more card.
  This replaces the advisory-only rule of owner decision 4; the skill rule stays.
The goal therefore has sixteen cards, with the one size exception on `T1-WEB-DEVTOOLS-RUN`.
Measured afterwards on the coordinator machine: a session with the two loopback patterns blocks
a navigation to another host and does not block loopback; `*://[::1]:*/*` is refused by the tool.

## Second pass of the card review and the deadline extension (2026-11-30)
Codex read the sixteen cards again (round 5, read-only, effort high) while the first two cards,
which its first pass had left without a must finding, were being built. Its answer: CHANGES. Seven
of its nine findings are resolved; six more must findings, all on DevTools cards that had not
started. The coordinator accepted all six:
1. The probe of R34 did not fail closed: the message of a blocked `navigate_page` comes from a
   check the tool makes before the browser is asked. The probe is now a request the page itself
   makes to `http://127.0.0.2:59999/`, a loopback address outside the patterns. Measured on
   Chrome 158: `net::ERR_INTERNET_DISCONNECTED` with the patterns, `net::ERR_CONNECTION_REFUSED`
   without them.
2. Every stop, the cleanup of a failed or timed-out call included, reads `status` for the
   current daemon of the session, because the tool can have replaced the launched one.
3. The short aliases of launch options are refused in every written form.
4. `--allow-url` patterns are checked before any npm call.
5. The probe starts the browser, so the start records the browser pids before it completes.
6. `T1-WEB-DEVTOOLS-ALLOW-URL` may change the two points of the START test file that its
   defaults and its probe call affect.

Third pass (round 6, on the six changed cards): five of the six resolved, and one must finding
left, which the coordinator accepted: the probe address is chosen outside every allowed pattern
of the session, since a caller may allow `127.0.0.2` itself. The coordinator added a second
request to an allowed address, against the case Codex named in which a browser fails every
request as offline. The coordinator ran no fourth pass: the change is the wording Codex gave.

Deadline. The arc deadline was 2026-11-29T21:10:16Z. Planning, the card reviews and two waits for
the owner (the second about nine hours, overnight) used ten and a half of the twelve hours, and
no card had started. The coordinator asked the owner for an extension in the session and, as the
owner's delegation of 2026-11-24 asks, put the question to Codex before stating a view. Codex
answered: one extension to 2026-11-30T09:10:16Z, a small decision under the one-extension example
of that delegation. The coordinator recommends the same. The extension was recorded with
`aidlc goal extend` at 2026-11-29T19:38Z, `--by` naming the session under that delegation. The
owner can shorten or withdraw it.

## Registry rule settled in the review of T1-WEB-CACHE (2026-11-30)
R3 blocked the first candidate of `T1-WEB-CACHE` because the registry was read in the project
directory while the install ran in a staging directory, and blocked the second because the
credentials of a project `.npmrc` still did not reach the install. The coordinator then removed
the difference at its source: every npm call of the adapter runs under the cache root, so the
user-level npm configuration alone decides the registry and its credentials, and a repository's
`.npmrc` is never read. R3 passed that candidate. The coordinator told the owner in the session
that the other choice exists (copy the repository's `.npmrc` into the staging directory) and that
a mirror or private registry now needs one user-level setting per machine. The rule is in the
plan (Defaults) and the spec (Flagged concerns), and `T1-WEB-VERSION` carries it.

## Acts recorded during the run under the delegation of 2026-11-24 (2026-11-30)
- Continuation of `T1-WEB-VERSION`. Its formal review used four decisions (three blocks, then a
  pass on candidate 8e716145). The ship then failed in CI on Linux only (PR 678): a test made the
  pins path a file, and reading below a file gives `ENOENT` on Windows and `ENOTDIR` on Linux, so
  the code stopped at different points. The repair (candidate ab7f4f6d, 13 lines of code) needed
  a review beyond the allowance, and `aidlc card next` stopped the card for review. The
  coordinator told the owner in the session and put the question to a new Codex session before
  stating a view. Codex answered A, one further R3 decision, and called it small; the coordinator
  recommends the same. Recorded with `aidlc card continue T1-WEB-VERSION --decisions 1` at
  2026-11-29T22:52Z, `--by` naming the session under that delegation. Both parties: a block on
  that decision returns the card to the owner, with no further continuation.
- Withdrawals. Four times the coordinator withdrew a candidate that R3 had not yet decided, with
  `aidlc card withdraw`, for a defect the author or the coordinator found first: once each on
  `T1-WEB-CACHE`, `T1-WEB-DEVTOOLS-CHECKS`, `T1-WEB-VERSION` and `T1-WEB-DEVTOOLS-START`. A
  withdrawal is the author's own act and needs no delegation; each counts as a failed attempt on
  the effort ladder of its card and spends no review decision.

## State of the run and decisions that wait for the owner (2026-11-30T00:37Z)
Seven of sixteen cards are merged and closed. Two are in flight, each with one R3 decision
left, and the other seven depend on them.
- `T1-WEB-GUIDANCE-CMD`: R3 decisions 1, 2 and 3 blocked (F1 to F7). R13 as the spec renders it
  ("the command shall start no process") cannot be met together with reading the card from the
  registry the CLI selects, which every command finds with a git process: decision 1 blocked
  that process, and decisions 2 and 3 blocked the lookups by file reads on four layouts in which
  they select another registry than git. The term the owner accepted reads "A card that forbids
  the network gets no lookup and one recorded line." The question put to the owner: amend R13
  to that term, so that no registry check, install or tool process starts and the repository
  lookup of the CLI may run. A new Codex session answered "amend" and called it small
  (scratchpad `codex-answer-8.md`). The coordinator recommends the same and does not call it
  small: the delegation of 2026-11-24 reads a `[P1]` finding as not small and covers an
  amendment only when it does not change what the card delivers, and this one would permit the
  process that the `[P1]` finding of decision 1 blocked. Nothing is amended; it waits for the
  owner. The card's 3 h limit ends at 2026-11-30T02:11:52Z.
- `T1-WEB-DEVTOOLS-STOP`: R3 decisions 1, 2 and 3 blocked (F1 to F14). Decision 3 found six:
  the start stores epoch start times while the stop compared uptime-based ones (F12); an
  uptime-based start repeats after a reboot, so an unrelated process could be signalled (F13,
  `[P0]` Security); the listing duration was measured on the wall clock (F14); F10 once and F11
  twice again. F12 and F13 follow from the coordinator's addition to repair attempt 5 (start
  times against the time since boot), made after R3 blocked the sibling card for start times
  that move with the wall clock. A sound process identity on Linux needs the boot and a start
  relative to it, written by `startSession`, whose tests are outside this card's files. That
  is a change of the plan or of the card's contract, so it waits for the owner. The coordinator
  asked a new Codex session for a recommendation among the designs (scratchpad
  `codex-brief-9.md`). The card's 3 h limit ends at 2026-11-30T01:59:35Z.
- Withdrawals after the record above: two more on `T1-WEB-DEVTOOLS-STOP`, six in the run. A
  third on that card would end its effort episode as exhausted, so candidate a2535bbf went to
  decision 3 with two weaknesses the coordinator had seen and could not repair first (the
  clock on macOS and the reboot case).

## The owner's decisions of 2026-11-30T00:54Z
The coordinator put three questions to the owner in the session, each with its recommendation
first. The owner chose the first option of each.
- R13. "Amend to 'no lookup'": for a card that forbids the network the command starts no
  registry check, no install and no tool process, prints the skip line and exits with code 0;
  the git lookup of the CLI may run. R13 now reads, in the spec and in the card: "WHEN a
  guidance command is given `--card <id>` and the `forbid` list of that card names the network,
  the command shall skip the guidance lookup, start no package-registry check, install or tool
  process, print one line that names the card and the skipped lookup, and exit with code 0,
  with the repository-identity lookup of the CLI permitted." Acceptance 5 of the card and R11
  are unchanged: a query or id list outside its closed form is refused before any process
  starts. Recorded with `aidlc card amend T1-WEB-GUIDANCE-CMD`.
- The stop. "Never signal, report leftovers": the stop runs the tool's own stop, then watches
  the process list. It removes the session record only when nothing of the session is listed.
  Otherwise it ends with class `daemon-unreachable`, names the pids and keeps the record, and a
  person or a session ends them by hand. The owner accepts observation in place of guaranteed
  termination. The coordinator and Codex agreed on it in two rounds (scratchpad
  `codex-answer-9.md`, where Codex recommended an identity with a clock domain, and
  `codex-answer-10.md`, where it agreed and named what the contract must add). R20, R21, R31
  and the cards `T1-WEB-DEVTOOLS-STOP` and `T1-WEB-DEVTOOLS-GUARD` change with it; the amended
  texts follow in their own commit.
- The deadline. "To 10am Tuesday": 2026-11-30T21:00:00Z, recorded with `aidlc goal extend`,
  which also moved the limits of the two cards in flight.

## What followed the decisions of 2026-11-30 (2026-11-30T01:26Z)
- `T1-WEB-GUIDANCE-CMD` under the amended R13: the lookup by file reads is deleted and the card
  is read with the function every command uses. R3 decision 4 passed; merged as PR 681.
- The stop that sends no signal: R20 and R31 amended, R18 and R21 reworded to "by the path of
  R20", the card `T1-WEB-DEVTOOLS-STOP` rewritten and its amendment recorded with
  `aidlc card amend` (revision 1). Codex reviewed the amended texts before the run continued
  (round 7 of the card review, scratchpad `codex-answer-11.md`): seven must findings, all
  applied. A failed start or run runs that stop and keeps its class, and "no pid listed and no
  record" is promised only with a tool whose stop ends every watched process. The stop watches
  the pids of the record and of the caller together and writes the record first when none
  exists. A status or a listing that returns after the bound confirms nothing. A kept record
  says that the stop could not confirm, not that no process is left.
- Cards not yet started that changed with it: `T1-WEB-DEVTOOLS-GUARD`, `-ALLOW-URL`, `-RUN`,
  `-CLI`, `T1-WEB-SKILL-DEVTOOLS` and `T1-WEB-DOCS`. The `stop` line of the CLI loses its
  `killed` field; the skill and the documents tell a person to check each named pid before
  ending it; a browser pid is recorded with no start time.
- One addition the owner did not ask for, in `T1-WEB-DEVTOOLS-CLI`: the session functions get
  a process probe of their own from the process listing. The probe of the locks gives no start
  time off win32 since R3 decision 2 of `T1-WEB-GUIDANCE-CMD`, and `startSession` needs one to
  accept a start, so without it `aidlc web devtools start` would fail on Linux and macOS.

## Amendment and continuation of T1-WEB-SKILL-GUIDANCE under the delegation of 2026-11-24 (2026-11-30T01:43Z)
R3 decision 1 and the second R3 pass passed candidate d6f4f894 with no finding. The ship then
failed in CI (PR 682) on one test, `tests/surface/readme.test.ts:147`: the path list under
`## Setup` of `docs/OPERATIONS.md` must name every file `aidlc init` writes, and the new skill
file was not in it. The card did not allow that file and its DoD did not run that test: the
coordinator wrote the card and missed the pin. `aidlc card next` stopped the run for ci.

The coordinator put the question to a new Codex session before stating a view (scratchpad
`codex-answer-12.md`). Codex answered A, amend and continue, and called it small: the amendment
corrects a path and a command of the card and does not change what the card delivers. The
coordinator recommends the same and calls it small: one line of a document that an existing
test asks for, no finding ruled on, no boundary, policy, allowance or deadline changed.

The card gains `docs/OPERATIONS.md` in `allow_paths`, `tests/surface/readme.test.ts` in its DoD
and one acceptance item for the path line; the Setup sentence stays with `T1-WEB-DOCS`.
Recorded with `aidlc card amend` and `aidlc card continue`, `--by` naming the session under the
delegation; the CI failure counts as a failed attempt. `T1-WEB-SKILL-DEVTOOLS`, not started,
had the same gap and is corrected the same way. The owner can reverse either.

## Continuation of T1-WEB-DEVTOOLS-STOP under the delegation of 2026-11-24 (2026-11-30T01:46Z)
R3 decision 4 was the first review of the candidate rewritten under the amendment (a475a060).
It blocked with four findings, none against the design the owner chose: a pid that a listing
or a status showed after the bound was not written to the record before the call ended (two
`[P1]`, the class of F11); one test of a failed write whose fixture never made the write fail
(`[P0]`, tests); and a failure detail that cut the list of unrecorded pids to "and N more"
(`[P2]`), which the coordinator's build message had suggested against the words of the card.
The allowance was used up, and `aidlc card next` stopped the run for review.

The coordinator put the question to a new Codex session before stating a view (scratchpad
`codex-answer-13.md`). Codex answered A, one further R3 decision, and called it small: the
continuation rules on no finding and changes no contract or policy, and three of the four
blocks judged the design the owner replaced. The coordinator recommends the same and calls it
small. Recorded with `aidlc card continue T1-WEB-DEVTOOLS-STOP --decisions 1`, `--by` naming
the session under the delegation. Both parties: a block on that decision leaves the card
stopped for the owner, with no further continuation.

With finding four the stop names every pid, and `T1-WEB-DEVTOOLS-CLI`, not started, says how a
long list is printed: the rest of a detail that the failure line cut follows it on further
lines.

## Amendment of T1-WEB-DEVTOOLS-GUARD under the delegation of 2026-11-24, and three cards merged (2026-11-30T02:28Z)
- Merged and closed: `T1-WEB-SKILL-GUIDANCE` (PR 682), and `T1-WEB-DEVTOOLS-STOP` (PR 683), whose
  further R3 decision passed with no finding. Ten of sixteen cards are merged.
- `T1-WEB-DEVTOOLS-GUARD`, amended before its build began. The card makes a start that fails
  after the launch run the stop. Six tests of `tests/infra/web-devtools-start.test.ts`, written
  by `T1-WEB-DEVTOOLS-START`, assert the behaviour before the guard for that case (no call of
  the stop, the record kept); the card's DoD runs that file and its `allow_paths` did not hold
  it, so the card could not pass its own DoD. The coordinator wrote the card and missed it; the
  lesson of `T1-WEB-SKILL-GUIDANCE` names the class. The coordinator put the question to a new
  Codex session before stating a view (scratchpad `codex-answer-14.md`). Codex answered A, amend,
  called it small, and named what the new acceptance item must ask so that a review can tell a
  corrected expectation from a weakened test; the coordinator recommends the same and calls it
  small. The card gains that file in `allow_paths` and one acceptance item with those
  conditions. Recorded with `aidlc card amend`, `--by` naming the session under the delegation.
- `T1-WEB-DEVTOOLS-ALLOW-URL`, not started, corrected for the same class: its probe adds two
  tool calls to every start, so it may also change the fixtures of the guard tests.

## The card check before each start, and the state of the run (2026-11-30T04:56Z)
Twelve of sixteen cards are merged and closed: `T1-WEB-DEVTOOLS-GUARD` (PR 684, R3 decision 3)
and `T1-WEB-DEVTOOLS-ALLOW-URL` (PR 685, R3 decision 2) since the record above.
`T1-WEB-DEVTOOLS-RUN` is being built; `T1-WEB-DEVTOOLS-CLI`, `T1-WEB-SKILL-DEVTOOLS` and
`T1-WEB-DOCS` follow, one after another.

After two cards failed on what their own text had missed, the coordinator has the text of each
card read against the merged code directly before the card starts, by a new Codex session in a
read-only sandbox, and applies what it finds before the build. These cards had not started, so
the changes are corrections of card text and need no amendment record.
- Round 8, `T1-WEB-DEVTOOLS-ALLOW-URL`: six points (scratchpad `codex-answer-15.md`). The probe
  calls did not name their session, and the tool would have served them from a default daemon
  with no URL limit; `T1-WEB-DEVTOOLS-RUN` had the same omission for a tool call.
- Round 9, `T1-WEB-DEVTOOLS-RUN`: nine points (`codex-answer-16.md`). A daemon launched again
  inside `run` is accepted and probed before the tool call; a daemon that does not match the
  record is found before the call as well as after it; pids are written before the check after
  the call decides. By R21 as written, a tool call that exits with a code other than 0 ends the
  session; the coordinator named this to the owner as a point the owner may want changed.
- Round 10, `T1-WEB-DEVTOOLS-CLI` and `T1-WEB-SKILL-DEVTOOLS`: nine points
  (`codex-answer-17.md`). `status` covers a record without a daemon and an empty state; `stop`
  prints every pid of its result; a long failure detail is printed in full; an interrupt ends
  with class `refused` and the name of the signal, and no twelfth class is added. The skill
  card now starts after the CLI card merged, since it describes that card's commands, and the
  order of work in the plan says so.

## Open questions
(none; settled by the owner decisions above)
