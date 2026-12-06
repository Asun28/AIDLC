---
id: T1-WEB-DOCS
title: "OPERATIONS and ARCHITECTURE describe the two commands, the two skills, the data each tool sends with its off setting, the URL limit, the optional MCP setup, the persisted records and the cache, and the loop wiring"
status: merged
branch: T1-WEB-DOCS
worktree: D:\wt\AIDLC\T1-WEB-DOCS
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - tests/infra/init.test.ts
  - changelog.d/T1-WEB-DOCS.md
  - specs/tasks/T1-WEB-DOCS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/init.test.ts tests/surface/templates.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R25. The documents `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` shall describe the two commands, the installed skill files, the data each tool can send with the setting that turns it off, the optional MCP and plugin setup as the owner's own, and the new persisted records and cache.
acceptance:
  - 1. `tests/infra/init.test.ts`: the Setup sentence it pins, and the same sentence of `docs/OPERATIONS.md`, name `web-guidance` and `web-devtools` among the installed skills. RED on main: the document lacks the two names. [R25]
  - 2. A new section `## Web platform tools` of `docs/OPERATIONS.md`, after `## Project verify skills` and before `## Upgrading a downstream repository`, names `aidlc web guidance search`, `aidlc web guidance retrieve` with `--card`, and `aidlc web devtools start` with `--allow-url`, `run`, `status` and `stop` (reviewer-verified). [R25]
  - 3. The section names both installed skill files. [R25]
  - 4. The section says that the guidance tool sends the query text, the guide ids and the agent name to Google unless `DISABLE_TELEMETRY` is set, and that the adapter sets it. [R25]
  - 5. The section says that DevTools usage statistics are off through `--no-usage-statistics` and `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS`. [R25]
  - 6. The section says that trace addresses go to the CrUX API unless `--no-performance-crux` is passed, and that the adapter passes it. [R25]
  - 7. The section says that the npm registry sees the package names and the client address at each check and install, and that no setting of aidlc turns that off. [R25]
  - 8. The section says that the browser of a session reaches loopback addresses and the `--allow-url` patterns only, that `start` ends with `chrome-missing` when the browser does not enforce this, and that `file:` addresses are not limited. [R25]
  - 9. The section says that an MCP server registration and the upstream plugins are the owner's own optional setup and that aidlc registers none. [R25]
  - 10. The section says that the DevTools tool has no idle timeout in 1.14.0 and that a session stays until `aidlc web devtools stop`, and lists the eleven failure classes. [R25]
  - 11. The section says that `stop` sends no signal, that it removes the record only when no pid of the session is listed, that it otherwise ends with `daemon-unreachable`, names the pids and keeps the record, that a person checks that each named pid is a process of the session before ending it and then runs `stop` again, and that a pid another process took keeps the record until that process ends. [R25]
  - 12. `docs/ARCHITECTURE.md` holds one row per persisted record (freshness, session pins, DevTools ownership) with its owner module, and a sentence on the OS cache location per platform, the completion marker and the capture directory. [R25]
  - 13. One sentence after the introductory paragraph of `## Companion skills` of `docs/OPERATIONS.md` names the router rule, the `buildSkills` rule, the read-the-skill-file sentence and the plan narration. [R25]
  - 14. Every size or text pin of the changed documents passes (`npm run check:tree`, `tests/surface/templates.test.ts`, `tests/surface/command-lines.test.ts`). [R25] [dod arm 2] [dod arm 3]
depends_on: [T1-WEB-CACHE, T1-WEB-CARD-SKILLS, T1-WEB-RUN-BIN, T1-WEB-ROUTE, T1-WEB-VERSION, T1-WEB-DEVTOOLS-CHECKS, T1-WEB-DEVTOOLS-START, T1-WEB-GUIDANCE-CMD, T1-WEB-DEVTOOLS-STOP, T1-WEB-DEVTOOLS-GUARD, T1-WEB-SKILL-GUIDANCE, T1-WEB-DEVTOOLS-ALLOW-URL, T1-WEB-DEVTOOLS-RUN, T1-WEB-DEVTOOLS-CLI, T1-WEB-SKILL-DEVTOOLS]
budget: 70
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "CLAUDE.md and `templates/CLAUDE.aidlc.md` (the environment sentence is pinned verbatim by `tests/surface/command-lines.test.ts:100`)"
  - "README.md"
  - "the documents of the upstream tools"
hygiene: "Main at c56da31c. Plus the fifteen cards before it; read their merged code before writing, and describe only what merged. Pins, grepped on main at 126f485c: `tests/infra/init.test.ts:168` holds the Setup sentence and `:171-185` the Upgrading paragraph; `tests/surface/templates.test.ts:572-578` asks for `## Project verify skills` directly after `## Companion skills`; `tests/surface/prose.test.ts:348-354` caps the size of the Sessions section, so nothing is written there; `tests/infra/stray-processes.test.ts:662` pins the end of the probes paragraph of ARCHITECTURE.md, so nothing is written there. The table under `## Companion skills` has one row per skill; the wiring sentence goes after the paragraph above that table, not in a row (Codex finding 11). Lesson of 2026-11-28 (T0-LESSON-ACTIVE-VIEW): the sentences state each clause of the requirement one by one, which is why the acceptance has one item per clause. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run."
doc_sync: docs/OPERATIONS.md, docs/ARCHITECTURE.md
---

# T1-WEB-DOCS

## Deliverable
The operating guide and the architecture document describe what the fifteen cards merged, clause by clause of spec R25.

## Design
- OPERATIONS.md: the Setup sentence (with the pin of `tests/infra/init.test.ts`), the new section `## Web platform tools`, and one sentence on the wiring after the introductory paragraph of `## Companion skills`.
- ARCHITECTURE.md: three rows of the persisted-state table and one sentence on the cache in the `src/delivery/` paragraph.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/init.test.ts tests/surface/templates.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary
### What
The operating guide and the architecture document now describe `aidlc web guidance` and `aidlc web devtools`. They also name the two web skills.

### Why / Intent
Spec R25 asks for these documents. Fifteen cards merged the commands, skills, records and cache without this text.

### How / Behaviour
`docs/OPERATIONS.md` gets a new section, Web platform tools, and one wiring sentence under Companion skills. The Setup sentence names both skills. `docs/ARCHITECTURE.md` gets three persisted-state rows and one sentence on the cache.

### System impact
Documents, one test sentence and one changelog fragment change. No code, configuration key or gate changes.

### Security
The new section states the data each tool can send and the setting that turns it off. It states the URL limit and what it does not cover. It says the stop sends no signal.

### Tests and review
`tests/infra/init.test.ts` pins the Setup sentence with the two skill names. It failed on main and passes now. Every test that reads either document passes.

### Risk
Low. A sentence that does not match the code can mislead an operator. Each sentence was checked against the merged source.

### Ownership
The aidlc loop maintainers.

### Docs
`changelog.d/T1-WEB-DOCS.md` records the change. README.md, CLAUDE.md and the upstream documents do not change.

## Attempt evidence
RED: commit af795361860e490430b13172619271cde5cc10e2 holds the test change alone. There `tests/infra/init.test.ts` failed 1 of 11: `acceptance 4: docs/OPERATIONS.md carries the Setup sentences ...` listed the new Setup sentence as missing, because the document lacked `.claude/skills/{web-guidance,web-devtools}`.

| Item | Document line | Source that proves it | Result |
|---|---|---|---|
| 1 | `docs/OPERATIONS.md:13`, `tests/infra/init.test.ts:168` | `templates/claude/skills/web-guidance/SKILL.md`, `templates/claude/skills/web-devtools/SKILL.md` (copied whole by `init`; Setup path list `docs/OPERATIONS.md:38-39`) | pass; RED on main |
| 2 | `docs/OPERATIONS.md:888-901` (section between Project verify skills and Upgrading) | `src/cli/main.ts:1811-1815` (`search <query>`, `retrieve <ids>`, `--card`), `:1854-1870` (`start`, `--allow-url` repeatable, `run`, `status`, `stop`) | reviewer to verify |
| 3 | `docs/OPERATIONS.md:890` | `.claude/skills/web-guidance/SKILL.md`, `.claude/skills/web-devtools/SKILL.md` | pass |
| 4 | `docs/OPERATIONS.md:905-906` | `src/delivery/web.ts:291,307-308` (the four variables set to `1` in the child only); `intent/web-platform-tools.md:40` (what the tool sends) | pass |
| 5 | `docs/OPERATIONS.md:907` | `src/delivery/web-devtools.ts:115` (`--no-usage-statistics`); `src/delivery/web.ts:291` | pass |
| 6 | `docs/OPERATIONS.md:908` | `src/delivery/web-devtools.ts:115` (`--no-performance-crux` in `launchArgs`); `intent/web-platform-tools.md:44-45` | pass |
| 7 | `docs/OPERATIONS.md:909` | `src/delivery/web.ts:253-254,510,523,271` (npm runs at the cache root; check and install); `specs/web-platform-tools.md:92` | pass |
| 8 | `docs/OPERATIONS.md:911` | `src/delivery/web-devtools.ts:32,34,124-131,184` (patterns), `:342-357` (probe, `chrome-missing`), `:890` (refused before any process); `specs/web-platform-tools.md:93` (`file:`) | pass |
| 9 | `docs/OPERATIONS.md:913` | no `mcpServers`, `claude mcp` or `enabledPlugins` in `src/`, `templates/` or `.claude/settings.json` (grep, no match); `intent/web-platform-tools.md:90-91` | pass |
| 10 | `docs/OPERATIONS.md:903,915` | `src/delivery/web.ts:21` (eleven classes), `:611-617`; `src/delivery/web-devtools.ts:833-839`; `specs/web-platform-tools.md:91` (no idle timeout); `:213`, `:647-690` (guard), `:851-866` (SIGINT, SIGTERM) | pass |
| 11 | `docs/OPERATIONS.md:916-920` | `src/delivery/web-devtools.ts:362-363,557-564` (stop of the tool unless stopped, no signal), `:566` (15 s watch), `:583-596` (removal), `:531-541` (pid groups, record kept), `:915` (stop line); `.claude/skills/web-devtools/SKILL.md:52-58` (the check by a person); `specs/web-platform-tools.md:94` (a taken pid) | pass |
| 12 | `docs/ARCHITECTURE.md:219-221`, `:24` | `src/delivery/web.ts:373-380,449-450,457,491,501` (freshness, pins, lock), `:554-568` (`webCacheRoot`), `:59,96,172-175` (marker, registry directory); `src/delivery/web-devtools.ts:44-59,85-86,620` (record, captures, session lock); `src/state/journal.ts:33-36` (session) | pass |
| 13 | `docs/OPERATIONS.md:857` | `src/core/router.ts:52-53,244`; `src/loop/card-runner.ts:1599-1603,4210-4227`; `src/loop/run-driver.ts:81`; `.claude/skills/aidlc-loop/card-loop.md:48`; `src/loop/controller.ts:74,350` | pass |
| 14 | DoD arms 2 and 3 | `npm run check:tree`, `tests/surface/templates.test.ts`, `tests/surface/command-lines.test.ts` | pass (DoD below) |

Guard sweep: the change adds no code guard. The one test change replaces the pinned Setup sentence; the guards of `missingDoc` are unchanged. Loosened form: the document without the two names (the RED commit) fails acceptance 4 of `tests/infra/init.test.ts`; the existing removal loop of that test fails with the new sentence removed.

DoD on ae0feb4a (`npm run typecheck && npm run check:tree && node --test tests/infra/init.test.ts tests/surface/templates.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts`), exit 0:
```text
> aidlc@0.2.0 typecheck
> tsc -p tsconfig.test.json --noEmit
> aidlc@0.2.0 check:tree
# tests 102
# pass 102
# fail 0
# tests 118
# pass 118
# fail 0
```
Also run once: every test file under `tests/` that reads either document (87 files), 2237 tests, 2221 pass, 0 fail, 16 skipped; `npm run check`, exit 0, 6534 tests, 6492 pass, 0 fail, 42 skipped.
