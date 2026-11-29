---
slug: web-platform-tools
title: The aidlc web adapter (guidance and DevTools commands), the web-guidance and web-devtools skills, and the wiring that names them for browser-facing goals and cards
spec: specs/web-platform-tools.md
size: T1
status: draft
created: 2026-11-29T10:00:00Z
---

# Plan: Modern Web Guidance and Chrome DevTools for browser-facing goals and cards (from intent/web-platform-tools.md)

## 1. Goal and boundaries
Delivers `aidlc web guidance search|retrieve` and `aidlc web devtools start|run|status|stop` on one
injectable adapter in `src/delivery/`, two ASCII skills, the pointers from the implementer, the
verifier and `ui-verify`, the router and `buildSkills` names, the read-the-skill-file sentence, the
plan-stage lookup narration, and the documents.

Not in this plan (spec, Non-goals): MCP registration, the upstream plugins, the `chrome-extensions`
pack, a configuration key, a card `skills:` field, a doctor probe for Chrome, a Stop-hook reminder,
an eval case, a navigation check in code, a release-age delay. Also left out, each with its reason:
the CLAUDE.md environment sentence (pinned verbatim by `tests/surface/command-lines.test.ts:100`),
pruning of the cache and of stale staging directories, a `web/` entry in `interruptedWritesReport`
(`src/state/store.ts:302`), and a README line.

Where the adapter lives: `src/delivery/web.ts` (cache, version, bin runner, guidance) and
`src/delivery/web-devtools.ts` (sessions). `delivery` comes after `probes`, `state` and
`coordination` in the ranked order (`tests/surface/layers.test.ts:12`), so it may import
`probes/exec.ts`, `probes/processes.ts`, `state/store.ts`, `state/paths.ts` and `core/env-name.ts`,
and `cli/main.ts` may import it. A new top-level unit would force a card to change the ranked or
unranked list of that test and the two sentences of `docs/ARCHITECTURE.md:48` it compares with.
The spec's "one adapter module" is one injectable boundary (`WebDeps`: runner, clock, process
probe, cache root, state root, environment) over two files, so the DevTools cards can run beside
the guidance cards. Each new file is named in the `src/delivery/` paragraph of ARCHITECTURE.md
(`tests/surface/module-map.test.ts:55-59`, part of `npm run check:tree`) by the card that creates it.

Persisted records, each parsed with its zod schema and written only through `updateJson`
(`StatePaths.root` is the state root, so `src/state/paths.ts` does not change):

| Path | Holds |
|---|---|
| `<state>/web/freshness.json` | per package: version and time of the last successful registry check |
| `<state>/web/pins/<shortKey(session)>.json` | the session and, per package, the pinned version, `fresh` or `cached`, and the time |
| `<state>/web/devtools/<sessionId>.json` | ownership record: session id, package, version, daemon pid, daemon start time, start time, workspace, capture directory, browser pids |
| `<state>/web/devtools/<sessionId>.op.json` | holder record of the session lock |

OS cache root, outside every repository: `%LOCALAPPDATA%\aidlc\web` on win32 (read with `envValue`,
`src/core/env-name.ts:12`), `~/Library/Caches/aidlc/web` on darwin, `$XDG_CACHE_HOME/aidlc/web` else
`~/.cache/aidlc/web` elsewhere. Installs: `<root>/<registry host>/<package>/<version>/` with the
marker `aidlc-complete.json`; install lock `<root>/<host>/<package>/install.json`; captures
`<root>/captures/<sessionId>/`. Tests pass temporary directories from `tests/infra/helpers.ts`
`tmpDir` as `WebDeps.cacheRoot` and `WebDeps.stateRoot`; only the CLI resolves the OS path.

Locks: the install lock and the session lock are holder records `{pid, nonce, until}` written
through `updateJson`; a waiter polls with an async timer up to its bound, and a holder whose pid is
dead or whose `until` has passed is replaced. No `wx`, `sleepSync` or `Atomics.wait` appears outside
`store.ts` (`tests/infra/update-json.test.ts:221-233`, in `check:tree`).

## 2. Minimal acceptable loop
1. Guidance end to end: T1-WEB-CACHE, T1-WEB-RUN-BIN, T1-WEB-VERSION, T1-WEB-GUIDANCE-CMD,
   T1-WEB-SKILL-GUIDANCE, with T1-WEB-CARD-SKILLS and T1-WEB-ROUTE beside them. A deadline stop
   after window W5 leaves `aidlc web guidance` working, its skill installed and the implementer
   pointed at it.
2. DevTools: T1-WEB-DEVTOOLS-START, -STOP, -RUN, -CLI, then T1-WEB-SKILL-DEVTOOLS.
3. T1-WEB-DOCS last.

## Defaults (coordinator, 2026-11-29; constants of the adapter, injectable in tests)
- Bounds in milliseconds: registry check 30000; npm install 300000; a guidance call 60000; a
  DevTools start 30000 and a status 15000 (upstream waits 10000 for readiness, `client.js:15`); a
  DevTools tool call 150000 (upstream waits 60000 by default, `client.js:105`); the wait between
  the stop command and the kill 15000; the install lock wait 330000; the session lock wait
  180000; the lock poll 100.
- A guidance query holds at most 200 characters and an id list at most 500. A guide id matches
  `[a-z0-9-]+` (every `id` of the 1.0.2 package files matches it, read 2026-11-29); an id list is
  ids separated by commas.
- A guidance exit that is neither "No guide found" nor a feature-gate message has the class
  `tool-failed` (spec R9 as amended 2026-11-29).
- "web platform" is browser evidence, since "web" is; "platform" alone is not. A bare "site" is
  not ("site reliability"); "website", "web site", "static site" and "landing page" are.
- PREPARE keeps its empty `skills` (`card-runner.ts:1540`).
- `--headless` and `--isolated` are passed explicitly, so the check of R18 can read them back.
- The check of R18 parses the `args=` line of `status` and compares the fixed launch settings by
  name and value, in any order; a line that cannot be parsed counts as a mismatch.
- A launch or tool failure whose output holds "Could not find" and "Chrome" has the class
  `chrome-missing` (the 1.14.0 message is "Could not find Google Chrome executable for channel").

## Files that change
- src/delivery/web.ts (new)
- src/delivery/web-devtools.ts (new)
- src/cli/main.ts (a `web` command group; each action loads the adapter with `await import`, so the `cli.start` ceilings of `bench/baseline.json:81-92` hold)
- src/core/router.ts
- src/loop/controller.ts
- src/loop/card-runner.ts
- src/loop/run-driver.ts
- templates/claude/skills/web-guidance/SKILL.md (new)
- templates/claude/skills/web-devtools/SKILL.md (new)
- .claude/skills/web-guidance/SKILL.md (new)
- .claude/skills/web-devtools/SKILL.md (new)
- templates/claude/skills/aidlc-loop/card-loop.md (and its copy under `.claude/`)
- templates/claude/skills/ui-verify/SKILL.md (and its copy under `.claude/`)
- templates/claude/agents/implementer.md (and its copy under `.claude/`)
- templates/claude/agents/verifier.md (and its copy under `.claude/`)
- docs/ARCHITECTURE.md
- docs/OPERATIONS.md
- tests/surface/templates.test.ts
- tests/infra/init.test.ts
- tests/infra/web-cache.test.ts (new)
- tests/infra/web-run-bin.test.ts (new)
- tests/infra/web-version.test.ts (new)
- tests/surface/web-guidance.test.ts (new)
- tests/infra/web-devtools-start.test.ts (new)
- tests/infra/web-devtools-stop.test.ts (new)
- tests/infra/web-devtools-run.test.ts (new)
- tests/surface/web-devtools-cli.test.ts (new)
- tests/scenarios/web-card-skills.test.ts (new)
- tests/scenarios/web-route.test.ts (new)
- changelog.d/T1-WEB-CACHE.md (new)
- specs/tasks/T1-WEB-CACHE.md (new)
(One changelog fragment and one card file per card, thirteen of each, named by the card id.)

## Order of work
1. W1: T1-WEB-CACHE and T1-WEB-CARD-SKILLS.
2. W2: T1-WEB-RUN-BIN and T1-WEB-ROUTE.
3. W3: T1-WEB-VERSION and T1-WEB-DEVTOOLS-START.
4. W4: T1-WEB-GUIDANCE-CMD and T1-WEB-DEVTOOLS-STOP.
5. W5: T1-WEB-SKILL-GUIDANCE and T1-WEB-DEVTOOLS-RUN. The guidance path is usable from here.
6. W6: T1-WEB-DEVTOOLS-CLI and T1-WEB-SKILL-DEVTOOLS.
7. W7: T1-WEB-DOCS, then the integrated acceptance of the Proof section.

The pair of each window has disjoint allow_paths: in W3 only T1-WEB-DEVTOOLS-START touches
ARCHITECTURE.md, main.ts is changed in W4 and W6, and init.test.ts in W5, W6 and W7 by one card each.
The critical path is CACHE, RUN-BIN, DEVTOOLS-START, DEVTOOLS-STOP, DEVTOOLS-RUN, DEVTOOLS-CLI, DOCS.
R23 and R24 each name files of both tools, so each is covered once per clause by the two skill
cards; one skill card after DEVTOOLS-RUN would give up the guidance skill landing first.

Card count: 13, approved by the owner on 2026-11-29 with one size exception
(T1-WEB-DEVTOOLS-RUN, about 185 lines), against 14 with none and 7 with five
(`intent/web-platform-tools.md`, Owner approval of the card count).

## 7. Task split (dependencies and parallel windows)

| Card | Priority | Output | depends_on | Parallel window | Freeze point |
|---|---|---|---|---|---|
| T1-WEB-CACHE | MUST | `web.ts`: failure classes, record lock, verified install (R5, R6) | - | W1 | `WebError`, `WEB_FAILURE_CLASSES`, `WebDeps`, `recordLock`, `ensureInstall`, `completeInstalls` |
| T1-WEB-CARD-SKILLS | MUST | the two names in `buildSkills`; the read sentence in `runGoal` and card-loop BUILD (R28, R29) | - | W1 | the read sentence |
| T1-WEB-RUN-BIN | MUST | `runBin`, `failureLine`, `versionLine` (R8, R9, R10) | T1-WEB-CACHE | W2 | the two line formats |
| T1-WEB-ROUTE | MUST | the router rule and the plan narration (R26, R27, R30) | - | W2 | none |
| T1-WEB-VERSION | MUST | `selectVersion` (R1, R2, R3, R4, R7) | T1-WEB-RUN-BIN | W3 | the selection result and the record schemas |
| T1-WEB-DEVTOOLS-START | MUST | `startSession` and the ownership record (R14, R15) | T1-WEB-RUN-BIN | W3 | the record schema, `LAUNCH_SETTINGS` |
| T1-WEB-GUIDANCE-CMD | MUST | `aidlc web guidance` (R11, R12, R13) | T1-WEB-VERSION | W4 | the `web` group in main.ts |
| T1-WEB-DEVTOOLS-STOP | MUST | `stopSession`, `guardSession` (R20, R21) | T1-WEB-DEVTOOLS-START | W4 | `guardSession` |
| T1-WEB-SKILL-GUIDANCE | MUST | the web-guidance skill and the implementer pointer (R23, R24, their guidance half) | T1-WEB-GUIDANCE-CMD | W5 | none |
| T1-WEB-DEVTOOLS-RUN | MUST | `runTool` (R16, R17, R18, R19), size exception | T1-WEB-DEVTOOLS-STOP | W5 | none |
| T1-WEB-DEVTOOLS-CLI | MUST | `aidlc web devtools` and status (R22) | T1-WEB-DEVTOOLS-RUN, T1-WEB-GUIDANCE-CMD | W6 | none |
| T1-WEB-SKILL-DEVTOOLS | MUST | the web-devtools skill, the verifier and ui-verify pointers (R23, R24, their DevTools half) | T1-WEB-DEVTOOLS-RUN, T1-WEB-SKILL-GUIDANCE | W6 | none |
| T1-WEB-DOCS | MUST | OPERATIONS and ARCHITECTURE (R25) | T1-WEB-CACHE, T1-WEB-CARD-SKILLS, T1-WEB-RUN-BIN, T1-WEB-ROUTE, T1-WEB-VERSION, T1-WEB-DEVTOOLS-START, T1-WEB-GUIDANCE-CMD, T1-WEB-DEVTOOLS-STOP, T1-WEB-SKILL-GUIDANCE, T1-WEB-DEVTOOLS-RUN, T1-WEB-DEVTOOLS-CLI, T1-WEB-SKILL-DEVTOOLS | W7 | none |

## Risks
- Byte caps: card-loop.md has 8 bytes free on main and other sessions merge about every 12
  minutes; the cut of T1-WEB-CARD-SKILLS leaves 17 free and is measured again at PREPARE.
  ui-verify ends at 2,989 of 3,000.
- Shared files: main.ts and ARCHITECTURE.md take merges from other sessions; each card merges the
  base before it ships.
- One lock primitive: a holder record must not become a second lock-file scheme (see Locks).
- `npm` on win32 runs through cmd.exe (`src/probes/exec.ts:418-426`, no `%` escape): every npm
  argument is a constant, a package name of the fixed table or a version that passed
  `^\d+\.\d+\.\d+$`, and the cache path goes only as `cwd`.
- Benchmark: `cli.start` has 2% slack on dependency bytes and the CI job runs
  `npm run bench -- --check`; the two CLI cards load the adapter with a dynamic import and paste
  `npm run build && npm run bench -- --check` in their attempt evidence.
- Upstream changes with each release (owner decision 1): classes are decided by exit code first,
  and an `args=` line that cannot be parsed is a mismatch.
- Process leaks: the daemon is detached (`client.js:94-97`) and 1.14.0 has no idle timeout, so R20
  and R21 are the only control and a session nobody stops stays; stop also ends the browser pids
  the record holds, since an orphaned browser is reparented on Linux.
- Forward references in W1 and W2: T1-WEB-CARD-SKILLS names `web-devtools` and T1-WEB-ROUTE names
  `aidlc web guidance` before those land; both show only for a web goal or a card with browser
  paths, and this arc has none.
- Not yet measured: a DevTools session against a running page on this machine. The coordinator
  captures one start, status, tool call and stop, with every pid confirmed ended, before
  T1-WEB-DEVTOOLS-RUN is dispatched.
- Open points for the owner and Codex (intent, Corrections): an idle bound the adapter enforces,
  and `--allowedUrlPattern` as a launch setting. Each enters by an amendment of an unstarted card.

## Proof
Each card's DoD: the typecheck, `check:tree` and its own test files. Spec acceptance items map to
the cards: 1, 2 and 4 to T1-WEB-VERSION; 3 to T1-WEB-CACHE; 5 to T1-WEB-RUN-BIN; 6 and 7 to
T1-WEB-GUIDANCE-CMD; 8 to the four DevTools cards; 9 to the two skill cards; 10 to T1-WEB-DOCS; 11
and the plan half of 13 to T1-WEB-ROUTE; 12 and the rest of 13 to T1-WEB-CARD-SKILLS. Integrated
acceptance on the final SHA, by the coordinator, on this machine and with the network:
`aidlc web guidance search "light dismiss dialog"` prints the version line and guide ids, and one
DevTools start, tool call and stop leaves no pid of the session.
