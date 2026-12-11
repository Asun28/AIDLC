---
id: T1-ORCH-SKILL
title: "The `orch` skill, installed by `aidlc init`, gives the orchestrator loop and the lane procedure, and docs/OPERATIONS.md and the Commands list of CLAUDE.md describe `aidlc orch`"
status: merged
branch: T1-ORCH-SKILL
worktree: D:\wt\AIDLC\T1-ORCH-SKILL
plan_ref: plans/orchestrator.md
allow_paths:
  - .claude/skills/orch/SKILL.md
  - templates/claude/skills/orch/SKILL.md
  - tests/surface/templates.test.ts
  - docs/OPERATIONS.md
  - tests/infra/init.test.ts
  - CLAUDE.md
  - templates/CLAUDE.aidlc.md
  - changelog.d/T1-ORCH-SKILL.md
  - specs/tasks/T1-ORCH-SKILL.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/infra/init.test.ts tests/infra/init-cli-path.test.ts tests/infra/stray-processes.test.ts tests/surface/readme.test.ts tests/surface/claude-md-size.test.ts tests/surface/claude-md-dupes.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The files `templates/claude/skills/orch/SKILL.md` and `.claude/skills/orch/SKILL.md` shall be byte-identical ASCII files of at most 4500 bytes, with the frontmatter `name: orch` and a folded `description` (spec R38).
  - R2. The skill shall give the orchestrator loop of spec Design, Main flow, as statements O1 to O8 of section Sequence statements, in that order: the orchestrator session claims and agrees each item before it starts a lane, starts one implementer subagent per agreed item at the item's model and effort with the claim generation and its session id, runs `aidlc orch` again when a lane ends or every 10 minutes, and waits on `wait` or `idle` while a lane runs (spec R38).
  - R3. The skill shall give the lane procedure as statements L1 to L3 of section Sequence statements, in that order: the lane runs as the orchestrator's session, binds each member goal at the claim generation, and releases at that generation on a stop; it runs neither `aidlc orch claim` nor `aidlc orch agree` (spec R38).
  - R4. The skill shall send every agreement through `aidlc orch agree`, and shall name no hand-run `codex exec` (spec R39).
  - R5. Each line of the skill that names `aidlc orch unhold` shall hold `owner's instruction` (spec R40).
  - R6. `docs/OPERATIONS.md` shall hold the section `## Orchestrator (aidlc orch)` between `## Web platform tools` and `## Upgrading a downstream repository`, stating (a) to (k) of section Docs.
  - R7. The Setup path list of `docs/OPERATIONS.md` shall hold `.claude/skills/orch/SKILL.md`, and the Setup copy sentence shall name `.claude/skills/orch` (spec R38; lesson T0-PR-TEMPLATE).
  - R8. The Commands list of `CLAUDE.md` and of `templates/CLAUDE.aidlc.md` shall hold an `aidlc orch` line before the fallback line, and `CLAUDE.md` shall stay at 198 lines.
  - R9. `changelog.d/T1-ORCH-SKILL.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/surface/templates.test.ts`, new describe `the orch skill (T1-ORCH-SKILL)`: both copies exist, are byte-identical, ASCII and at most 4500 bytes, and start with `---\nname: orch\n` and hold `\ndescription: >-\n`. RED on the base. [R1] [dod arm 2]
  - 2. Same describe, with white space made one space in each copy. Each statement of section Sequence statements occurs once, written as a literal in the test. O1 to O8 lie in the section `## Orchestrator loop` and L1 to L3 in the section `## Lane procedure`, each set at increasing offsets in the listed order. The text of `## Lane procedure`, up to the next `## ` heading, holds neither `aidlc orch claim` nor `aidlc orch agree`. RED on the base. [R2] [R3] [dod arm 2]
  - 3. Same describe: no copy matches `/codex(\.exe|\.cmd)?["'\s,\]]+(exec|e)\b/i`, and the pattern matches each of `codex exec`, `"codex", "exec"`, `codex.exe e` and `codex.cmd exec`, written as literals in the test. RED on the base on the file assertion. [R4] [dod arm 2]
  - 4. Same describe: each line of each copy that holds `orch unhold` holds `owner's instruction`, and at least one such line exists. RED on the base. [R5] [dod arm 2]
  - 5. `tests/surface/readme.test.ts` passes with `.claude/skills/orch/SKILL.md` in the Setup path list; `tests/infra/init.test.ts` passes with its `SETUP` literal changed to the new copy sentence and no other line changed. [R7] [dod arm 2]
  - 6. `tests/surface/claude-md-size.test.ts`, `tests/surface/claude-md-dupes.test.ts`, `tests/infra/init-cli-path.test.ts`, `tests/infra/stray-processes.test.ts` and `tests/surface/command-lines.test.ts` pass with no line changed; `wc -l CLAUDE.md` prints 198. [R8] [dod arm 2]
  - 7. The new OPERATIONS section states (a) to (k), each once, and no other OPERATIONS section changes beyond R7 (reviewer-verified against the diff and the merged code of the earlier orch cards). [R6]
  - 8. The fragment holds its one line and `tests/surface/changelog-fragments.test.ts` passes. [R9] [dod arm 2]
  - 9. The typecheck is clean, and the `check:tree` list it runs passes, `mirror`, `prose` and `module-map` included. [R1] [R8] [dod arm 1]
  - 10. RED receipt: the new describe run on the base fails its tests on the missing files; the raw TAP summary is in the Attempt evidence. [R1] [R2]
depends_on: [T1-ORCH-AGREE-2]
budget: 190
tdd: true
sweep: "Main 67832230, measured 2026-12-05. No file under `src/` changes, so the 150 cap of src/artifacts/card.ts:36 does not apply. tdd stays true: the new describe fails on the base, where the skill files are absent. src/scaffold/init.ts:152 copies the whole `claude/skills` tree, so init needs no change and installs `orch` (spec R38). `templates/claude/skills/` holds nine skills; tests/surface/templates.test.ts:926-960 is the per-skill describe pattern of `web-guidance`. tests/surface/mirror.test.ts:74-76 requires CLAUDE.md to end with `templates/CLAUDE.aidlc.md`. CLAUDE.md is 198 lines; tests/surface/claude-md-dupes.test.ts:40-42 requires fewer than 199 and claude-md-size 200 or fewer (lesson T0-STE-WRITING-RULE). The new Commands line is paid for by joining CLAUDE.md:151-152 into one line of 95 characters; CLAUDE.md:161 is 99 and :131 is 103. No test pins :151-152 (grep of `go green`, `fix the code`, `not the test` under tests/). tests/infra/init-cli-path.test.ts:169-178 requires the fallback line to stay the last Commands item, so the `orch` line goes after CLAUDE.md:132 and templates/CLAUDE.aidlc.md:18. tests/infra/stray-processes.test.ts:630-640 anchors on the `Never feed a script` lines, which keep their place relative to `### Docs`. docs/OPERATIONS.md: copy sentence :13, which tests/infra/init.test.ts:168 pins; path list :19-63 with skills at :32-38 (lesson T0-PR-TEMPLATE); `## Web platform tools` :924; `## Upgrading a downstream repository` :960, which init.test.ts slices from. README.md has no command list, and readme.test.ts:28-63 pins its How it works and Status sections whole, so README.md does not change. docs/ARCHITECTURE.md module map lines for `orch.ts`, `cpu.ts` and `orch-ledger.ts` come from T1-ORCH-LANES and T1-ORCH-LEDGER; module-map.test.ts in `check:tree` confirms them. `aidlc cards impact T1-ORCH-SKILL` lists 21 tests that read CLAUDE.md, 7 the template and 80 OPERATIONS. The DoD or `check:tree` runs the CLAUDE.md and template readers that hold line counts, line order or whole sections. The rest were read and are unaffected: tests/surface/doc-claims.test.ts, claude-md-reuse.test.ts and config.test.ts assert sentences with `includes`, none of which the line join or the new section touches, and the 80 OPERATIONS mentions read named sections or sentences outside Setup that this card leaves as they are."
forbid: [network, credentials]
non_goals:
  - "a change under `src/`, `README.md` or `docs/ARCHITECTURE.md`"
  - "a spawn of agents by the CLI: the session starts the lanes (intent, Constraints)"
  - "an `aidlc-loop` skill change: its five files keep their byte caps"
  - "a `CLAUDE.md` rule beyond the Commands line; the skill carries the orch rules"
  - "a command, option or message that the merged orch cards do not have: the docs describe what has merged"
hygiene: "Lessons applied. T0-STE-WRITING-RULE: every line-count assertion on CLAUDE.md was grepped; the line join keeps 198. T0-PR-TEMPLATE: readme.test.ts in the DoD and the Setup path list updated. The skill text follows the STE targets of CLAUDE.md, Writing density; prose.test.ts scans both copies, so no em dash, corner bracket or removed instruction. Write the skill once and copy it byte for byte to the other tree. Docs read the merged code of the earlier orch cards for each number and message; a number the code lacks is left out, never assumed."
doc_sync: "docs/OPERATIONS.md, section Orchestrator (aidlc orch) and Setup; CLAUDE.md and templates/CLAUDE.aidlc.md, Commands"
---

# T1-ORCH-SKILL

## Deliverable
`aidlc init` installs the `orch` skill. A session that loads it runs the orchestrator loop through `aidlc orch` and gives each lane the procedure from claim to release.

## Skill outline
1. Frontmatter: `name: orch`; the description says when to use it: the owner asks this session to orchestrate lanes or run the ready cards in parallel; never inside a lane.
2. `## Orchestrator loop`: statements O1 to O8, in order. The orchestrator session claims and agrees each item itself, and starts a lane only after an agreement.
3. `## Lane procedure`: statements L1 to L3, in order, given to each implementer subagent with ITEM, the claim generation N, the model, the effort and the session id.
4. Rules: every agreement goes through `aidlc orch agree`. A session runs `aidlc orch unhold` only on the owner's instruction. A hold, a ruling, an amendment and a pool limit above 1 still need the owner (intent D4).

## Sequence statements
The skill holds each statement below verbatim, once, in each copy. The test of acceptance 2 holds them as literals.

Orchestrator loop (spec Design, Main flow):
- O1: ``Run `aidlc orch` and read `kind`.``
- O2: ``On `dispatch`, for each item, run `aidlc orch claim ITEM`, then `aidlc orch agree ITEM`, in this session, before starting that item's lane.``
- O3: ``If `aidlc orch claim` exits 1, skip the item.``
- O4: ``On agree (exit 0), start one implementer subagent at the item's `model` and `effort`, with the lane procedure, ITEM, the claim `generation` as N, and this session's id as `AIDLC_SESSION`.``
- O5: ``On disagree (exit 2), start no lane: the cards are held.``
- O6: ``If `aidlc orch agree` exits 1, run `aidlc orch release ITEM --generation N` and start no lane.``
- O7: ``When a lane ends, or every 10 minutes, run `aidlc orch` again.``
- O8: ``On `wait` or `idle`, wait, then run `aidlc orch` again; only the owner ends this loop.``

Lane procedure:
- L1: ``Run every command with `AIDLC_SESSION` set to the id the orchestrator gave.``
- L2: ``For each member card, in order: `aidlc goal new CARD --card CARD`, then `aidlc orch bind ITEM --card CARD --goal GOAL --generation N`, then `aidlc next --goal GOAL` until the goal is terminal.``
- L3: ``On any stop before every member goal is terminal, run `aidlc orch release ITEM --generation N`.``

## Docs
The OPERATIONS section states:
- (a) the commands `orch`, `claim`, `bind`, `release`, `hold`, `unhold`, `holds` and `agree`, as merged;
- (b) the directive fields and its three kinds;
- (c) the lane target from the CPU sample, with `orch.minLanes` and `orch.maxLanes`;
- (d) the ready rule for a card;
- (e) the small-bug groups and their item ids;
- (f) the claim lifetime, `orch.claimTtlMs`, and a bound goal with no record kept live;
- (g) generation fencing of bind, agree and release;
- (h) holds per card, and unhold only on the owner's instruction;
- (i) agree: the argv, stdin closed, the last-line contract, exits 0, 2 and 1, and the timeout;
- (j) the ledger file `STATE/orch/ledger.json` and its leaf lock;
- (k) only `aidlc orch agree` starts a process.

## Line budget of CLAUDE.md
CLAUDE.md:151-152 become one line: `- Never weaken, skip or delete tests to go green; if a test fails, fix the code, not the test.` The same change is made in templates/CLAUDE.aidlc.md:37-38. The new line, after the `aidlc monitor` line: ``- `aidlc orch`                         orchestrator directive: lanes, items, holds (skill `orch`)``.

## Budget
Estimated added plus deleted lines of the skill, test, doc and CLAUDE.md diff (owner ruling 2026-12-05). This file and the sections the lane adds to it do not count.

| Part | Lines |
|---|---|
| The skill, 51 lines in each of two trees, with the eleven statements of section Sequence statements | 102 |
| `tests/surface/templates.test.ts`: the describe of items 1 to 4, with the statement literals and the order checks | 36 |
| `docs/OPERATIONS.md`: section 32, path list 1, copy sentence 2 | 35 |
| `tests/infra/init.test.ts`: the `SETUP` literal | 2 |
| `CLAUDE.md` and `templates/CLAUDE.aidlc.md`: 4 each | 8 |
| Changelog fragment | 1 |
| Total | 184 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/templates.test.ts tests/infra/init.test.ts tests/infra/init-cli-path.test.ts tests/infra/stray-processes.test.ts tests/surface/readme.test.ts tests/surface/claude-md-size.test.ts tests/surface/claude-md-dupes.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new describe passes, the doc and CLAUDE.md guards pass, and CLAUDE.md stays at 198 lines.
