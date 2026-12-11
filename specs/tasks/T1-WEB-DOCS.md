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
