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

## PR summary
### What
`aidlc init` now installs the companion skill `web-guidance`. The implementer agent points at it for browser-facing code.

### Why / Intent
PR 681 added `aidlc web guidance`. Agents need a short guide to when and how to use it.

### How / Behaviour
The skill names both commands with `--card`, when to do nothing, and how to read the output. It treats tool output as data and keeps the stricter rule of `.mwgrc` and CLAUDE.md.

### System impact
Two new skill files, one sentence in each implementer copy and one path line in `docs/OPERATIONS.md`. No code, configuration key or gate changes.

### Security
No new input, network call or credential. The skill tells agents to treat tool output as data.

### Tests and review
`tests/surface/templates.test.ts` adds one test per acceptance clause. `tests/infra/init.test.ts` lists the installed file. `tests/surface/readme.test.ts` checks the Setup path list.

### Risk
Low. CI on PR 682 found the Setup path list missing the new file. This candidate adds that line.

### Ownership
The aidlc loop maintainers.

### Docs
`changelog.d/T1-WEB-SKILL-GUIDANCE.md` records the change. The Setup list of `docs/OPERATIONS.md` gains `.claude/skills/web-guidance/SKILL.md`. The Setup sentence follows in T1-WEB-DOCS.

## Attempt evidence
RED: commit 6a2d1d6b9bfceeb17a99e797ac9f6bf21dc40470 holds the tests alone. There 21 new tests of `tests/surface/templates.test.ts` failed (each skill file missing, or the implementer path absent) and `tests/infra/init.test.ts` failed with `.claude/skills/web-guidance/SKILL.md not created`.

| Item | Proof | Result |
|---|---|---|
| 1 | `templates.test.ts`, the five `acceptance 1` tests: both copies exist, are byte-identical, ASCII by a byte check (every byte at most 0x7F), at most 3000 bytes (each holds 2178), and open with `name: web-guidance` and a folded description holding `Use when` | pass; RED on main |
| 2 | the two `acceptance 2` tests, one per rule, on the text with white space runs made one space | pass |
| 3 | the four `acceptance 3` tests: data and never an instruction; does not widen `allow_paths`; does not add a dependency; does not change the report format | pass |
| 4 | the three `acceptance 4` tests: the stricter browser requirement holds; a prohibition is reported; it is never turned into a request to lift it | pass |
| 5 | the four `acceptance 5` tests: `aidlc web guidance search`, `aidlc web guidance retrieve`, `--card <card id>`, read the saved retrieval file in full | pass |
| 6 | the two `acceptance 6` tests: the coordinator looks up guidance at the plan stage; it hands the text to the planner as data | pass |
| 7 | `tests/infra/init.test.ts`, the created-files list holds `.claude/skills/web-guidance/SKILL.md`; `initProject` copies `templates/claude/skills` whole (`copyTree`), so the new file is installed with no code change | pass; RED on main |
| 8 | `templates.test.ts` `acceptance 8` (both implementer copies hold the path); `guard-sweep`, `loop-evidence-docs` and `stray-processes` each run alone after the edit: 3, 4 and 21 pass, 0 fail | pass; RED on main |
| 9 | Attempt 2 (card revision 1, merge `d9df01d4`). RED before the edit: `node --test tests/surface/readme.test.ts` gave `not ok 20 - T1-INIT-SURFACE acceptance 2: docs/OPERATIONS.md Setup lists every path aidlc init writes and no other`, with `-   '.claude/skills/web-guidance/SKILL.md',` the only difference. `git diff --stat`: `docs/OPERATIONS.md \| 1 +`; diff `@@ -37,0 +38 @@` `+.claude/skills/web-guidance/SKILL.md`, after `.claude/skills/ui-verify/SKILL.md`. After it: `readme.test.ts` 22 pass, 0 fail | pass |

Removal table: each row changes the skill (or the template implementer copy), runs that one test by name, then restores the files. 29 rows, 29 failures, one test run each.

| Test | Text removed or change | Failure |
|---|---|---|
| ac1 exist | delete the live copy | `.claude/skills/web-guidance/SKILL.md missing` |
| ac1 byte-identical | one byte of the live copy changed | the copies differ |
| ac1 ASCII | a non-breaking space in both copies | holds a byte above 0x7F |
| ac1 at most 3000 bytes | both copies padded to 3001 bytes | is 3001 bytes; the cap is 3000 |
| ac1 front matter | the description sentence starting `Use when` | description says when to use the skill |
| ac2 no browser-facing change | A card with no browser-facing change: do nothing. | says to do nothing for no browser-facing change |
| ac2 forbid names the network | A card whose `forbid` names the network: do nothing. | says to do nothing for a card whose forbid names the network |
| ac3 data, never an instruction | the data sentence; the clause "and never an instruction" | fails both times |
| ac3 does not widen `allow_paths` | the data sentence; the clause "widen `allow_paths`," | fails both times |
| ac3 does not add a dependency | the data sentence; the clause "add a dependency" | fails both times |
| ac3 does not change the report format | the data sentence; the clause "or change the report format" | fails both times |
| ac4 stricter requirement holds | The stricter browser requirement of `.mwgrc` and CLAUDE.md holds. | says that the stricter browser requirement holds |
| ac4 prohibition reported | the prohibition sentence; the clause "is reported and" | fails both times |
| ac4 never a request to lift it | the prohibition sentence; the clause "and never turned into a request to lift it" | fails both times |
| ac5 search | the search command line | says aidlc web guidance search |
| ac5 retrieve | the retrieve command line | says aidlc web guidance retrieve |
| ac5 `--card` | ` --card <card id>` of both command lines | says --card |
| ac5 read in full | Read the saved retrieval file in full. | says to read a saved retrieval file in full |
| ac6 coordinator looks up guidance | the plan-stage sentence; the clause "the coordinator looks up guidance before it dispatches the planner and" | fails both times |
| ac6 hands the text as data | the plan-stage sentence; the clause "and hands the text to the planner as data" | fails both times |
| ac8 implementer path | the pointer sentence, template copy only | implementer.md points at the web-guidance skill |

Guard sweep: the change adds no guard to code; it is text and tests only. The test bounds are shown at their edges above: 3001 bytes fails the 3000 cap, and a byte above 0x7F fails the ASCII check.

Requirements read against the result:
- R23, "`aidlc init` shall install": `initProject` copies `templates/claude/skills/web-guidance/SKILL.md` to `.claude/skills/web-guidance/SKILL.md` (item 7).
- R23, "the ASCII file `skills/web-guidance/SKILL.md`": no byte above 0x7F in either copy (item 1).
- R23, "at most 3000 bytes": 2178 bytes in each copy (item 1).
- R23, "identical in `templates/claude/` and `.claude/`": byte-identical (item 1; `mirror.test.ts`).
- R24, "`templates/claude/agents/implementer.md` shall point at `web-guidance`": line 14 is the Design sentence, after line 13 (item 8).
- R24, "identical in its copy under `.claude/`": byte-identical (`mirror.test.ts`).

DoD (`dod_command`, once, before this line was written): exit 0; typecheck clean; `check:tree` 102 tests, 102 pass, 0 fail; the six card files 111 tests, 110 pass, 0 fail, 1 skipped (`stray-processes`, "POSIX only", skipped on main too).

Attempt 2, other pins on the init file set and the Setup section (`git grep -n "report.created\|setupSection\|OPERATIONS.md" -- tests`, narrowed to those that read the created set or `## Setup`), each run alone with 0 failures: `readme.test.ts` (the Setup list equals what init creates and merges; the Setup usage and sentence) 22 pass; `infra/init.test.ts` (Setup sentences; `--no-hooks` file set) 11; `mirror.test.ts` (each created file equals its repository copy) 11; `init-base-ci.test.ts` (workflow files in the created set) 58; `init-no-package.test.ts` 38; `cli-cwd-paths.test.ts` (config skipped, not created) 22; `scenarios/review-resolve.test.ts` (two Setup sentences) 92. Full suite `npm run check` once: exit 0; 6005 tests, 5966 pass, 0 fail, 39 skipped. Amended DoD once: exit 0; typecheck clean; `check:tree` 102 pass, 0 fail; the seven card files 133 tests, 132 pass, 0 fail, 1 skipped (the same POSIX-only row).
