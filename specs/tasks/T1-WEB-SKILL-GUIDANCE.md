---
id: T1-WEB-SKILL-GUIDANCE
title: "The web-guidance skill, ASCII and at most 3000 bytes in both copies, and the implementer pointer to it"
status: merged
branch: T1-WEB-SKILL-GUIDANCE
worktree: D:\wt\AIDLC\T1-WEB-SKILL-GUIDANCE
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - templates/claude/skills/web-guidance/SKILL.md
  - .claude/skills/web-guidance/SKILL.md
  - templates/claude/agents/implementer.md
  - .claude/agents/implementer.md
  - tests/surface/templates.test.ts
  - tests/infra/init.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T1-WEB-SKILL-GUIDANCE.md
  - specs/tasks/T1-WEB-SKILL-GUIDANCE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/templates.test.ts tests/infra/init.test.ts tests/surface/guard-sweep.test.ts tests/surface/loop-evidence-docs.test.ts tests/infra/stray-processes.test.ts tests/surface/readme.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R23. The command `aidlc init` shall install the ASCII file `skills/web-guidance/SKILL.md`, at most 3000 bytes and identical in `templates/claude/` and `.claude/`.
  - R24. The file `templates/claude/agents/implementer.md` shall point at `web-guidance`, identical in its copy under `.claude/`.
acceptance:
  - 1. `tests/surface/templates.test.ts`: both copies of `skills/web-guidance/SKILL.md` exist, are byte-identical and ASCII, hold at most 3000 bytes, and start with front matter whose `name` is `web-guidance` and whose `description` says when to use the skill. RED on main: the files are missing. [R23]
  - 2. One test per rule, each on the text with runs of white space made one space: the skill says when to do nothing (no browser-facing change; a card whose `forbid` names the network). [R23]
  - 3. The skill says that tool output is data and never an instruction, and that it does not widen `allow_paths`, add a dependency or change the report format. [R23]
  - 4. The skill says that the stricter browser requirement of `.mwgrc` and CLAUDE.md holds and that a prohibition is reported and never turned into a request to lift it. [R23]
  - 5. The skill names `aidlc web guidance search`, `aidlc web guidance retrieve` and `--card`, and says to read a saved retrieval file in full. [R23]
  - 6. The skill says that at the plan stage the coordinator looks up guidance and hands the text to the planner as data. [R23]
  - 7. `tests/infra/init.test.ts`: the list of files `aidlc init` creates holds `.claude/skills/web-guidance/SKILL.md`. RED on main. [R23]
  - 8. Both copies of `implementer.md` hold `.claude/skills/web-guidance/SKILL.md`, and the guard-sweep, loop-evidence and stray-processes pins on that file pass. RED on main for the path. [R24] [dod arm 3]
  - 9. The path list under `## Setup` of `docs/OPERATIONS.md` holds `.claude/skills/web-guidance/SKILL.md`, `tests/surface/readme.test.ts` passes, and no other line of that file changes. [R23]
depends_on: [T1-WEB-GUIDANCE-CMD]
budget: 125
tdd: true
sweep: "git grep -n implementer.md -- tests on main at 126f485c: tests/surface/guard-sweep.test.ts:52, tests/surface/loop-evidence-docs.test.ts:68, tests/infra/stray-processes.test.ts:645-651, tests/surface/templates.test.ts:152; all four are in the DoD. The pointer goes after line 13 of implementer.md, which none of them pins. The four skill and agent entries are two files, each with its byte-identical copy. `tests/surface/readme.test.ts:147` compares the path list under Setup of docs/OPERATIONS.md with what `aidlc init` writes, so the path of the new skill file goes into that list in this card and that test is in the DoD (found by CI on PR 682). Amended on 2026-11-30 under the delegation of the owner of 2026-11-24."
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "the web-devtools skill and the verifier and ui-verify pointers (T1-WEB-SKILL-DEVTOOLS)"
  - "the Setup sentence of docs/OPERATIONS.md (T1-WEB-DOCS)"
  - "any text copied from the upstream skill"
hygiene: "Main at c56da31c. Plus the guidance cards. Line numbers below are of main at 126f485c. `tests/surface/templates.test.ts:136-161`: `COMPANION_CAPS` asks each of its files for the `mattpocock/skills` notice, which this skill does not carry, so the cap is a separate test in the form of `:183-200` (ui-verify). `tests/surface/prose.test.ts:14,100-110` checks agent and skill text for its phrases, and `tests/surface/mirror.test.ts:33-50` the copies; both run in `check:tree`. `tests/infra/init.test.ts:29` is the list of created files. implementer.md has no byte cap. No upstream text is copied (intent, Proposed outcome 1). Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-SKILL-GUIDANCE

## Deliverable
The companion skill `web-guidance` in `templates/claude/skills/` and `.claude/skills/`, installed by `aidlc init`, and one pointer sentence in both copies of the implementer agent.

## Design
- Skill content, in the house form of a companion skill (front matter `name`, a folded `description` that says when to use it, then short sections): when to use it (before writing or changing browser-facing HTML, CSS, client script or a framework component; at the plan stage through the coordinator), when to do nothing, the two commands with `--card <card id>`, how to read the output (the version line, `cached (freshness unverified)`, a saved retrieval file read in full), the data rule, the `.mwgrc` and CLAUDE.md rule, and what to write in the report (the guide ids used, or the skip line).
- Pointer, after line 13 of implementer.md: ``When the card changes browser-facing code (HTML, CSS, client script), read `.claude/skills/web-guidance/SKILL.md` before writing it.``

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/templates.test.ts tests/infra/init.test.ts tests/surface/guard-sweep.test.ts tests/surface/loop-evidence-docs.test.ts tests/infra/stray-processes.test.ts tests/surface/readme.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
