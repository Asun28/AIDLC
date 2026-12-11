---
id: T1-WEB-CARD-SKILLS
title: "buildSkills adds web-guidance and web-devtools for a goal routed with them or a card with browser paths, and the runGoal request and card-loop.md BUILD say to read each named skill file"
status: merged
branch: T1-WEB-CARD-SKILLS
worktree: D:\wt\AIDLC\T1-WEB-CARD-SKILLS
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/run-driver.ts
  - templates/claude/skills/aidlc-loop/card-loop.md
  - .claude/skills/aidlc-loop/card-loop.md
  - tests/scenarios/web-card-skills.test.ts
  - changelog.d/T1-WEB-CARD-SKILLS.md
  - specs/tasks/T1-WEB-CARD-SKILLS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/web-card-skills.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/run-driver.test.ts tests/surface/templates.test.ts tests/scenarios/build-red-narration.test.ts tests/surface/coordinator-effort.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/card-close-cleanup.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R28. WHEN the routing of a goal carries the two names or the `allow_paths` of a card give browser evidence, the card runner shall add the two names to the `skills` of every card directive that carries `skills`.
  - R29. The request that `runGoal` builds and the BUILD section of `card-loop.md` shall tell the reader to read `.claude/skills/<name>/SKILL.md` for each name in the `skills` of the directive.
acceptance:
  - 1. `tests/scenarios/web-card-skills.test.ts`, new file: the BUILD directive of a card whose `allow_paths` holds `web/app.ts` ends its `skills` with `web-guidance`, `web-devtools`. RED on main: the names are absent. [R28]
  - 2. The directive of a pending pre-review block of that card carries both names. RED on main. [R28]
  - 3. The review-fix directive of that card carries both names. RED on main. [R28]
  - 4. The merge-conflict directive of that card carries both names. RED on main. [R28]
  - 5. The repair directive of that card carries both names. RED on main. [R28]
  - 6. The resume directive of that card carries both names. RED on main. [R28]
  - 7. The BUILD directive of a card with `src/x.ts` on a goal whose `routing.skills` holds `web-guidance` carries both names. RED on main. [R28]
  - 8. A card with `src/x.ts` on a goal routed without them keeps `skills` equal to `tdd` alone, and its PREPARE directive keeps an empty list. [R28]
  - 9. One generated test per extension (`.html .htm .css .scss .sass .less .jsx .tsx .vue .svelte .astro`) and per directory segment (`public static www web frontend client`) of the exported `webSkillsFor`, 17 tests at module scope, each RED on main where the export is missing; a file named `web.ts` under `src/delivery/` and a path `tests/surface/web-guidance.test.ts` give no names. [R28]
  - 10. The prompt of the first provider call of `runGoal` holds the sentence ``Read `.claude/skills/<name>/SKILL.md` for each name in `skills`.`` after the directive JSON. RED on main. [R29]
  - 11. Both copies of `card-loop.md` are identical, ASCII and at most 6500 bytes, and their BUILD section, with runs of white space made one space, holds that sentence. RED on main. [R29]
  - 12. The `skills` assertions of `tests/scenarios/t0-flow.test.ts` (lines 77, 315, 459, 715, 759, 783, 801, 820, 842, 864, 908 and 1077 on main at 126f485c) pass with no change to that file. [R28] [dod arm 3]
depends_on: []
budget: 150
tdd: true
sweep: "git grep -n buildSkills -- src on main at 126f485c: card-runner.ts:1358 (review block), :1641 (build), :2162 (pending pre-review block), :3596 (buildDirective, repair and resume), :3756 (merge conflict), :1590 (definition); :1540 is PREPARE with an empty skills list, unchanged. The two card-loop.md entries are the byte-identical copies."
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "the router rule (T1-WEB-ROUTE)"
  - "the skills of PREPARE"
  - "a card `skills:` field"
  - "any gate on the two names"
  - "the documents (T1-WEB-DOCS)"
hygiene: "Main at c56da31c. Line numbers below are of main at 126f485c. `src/loop/card-runner.ts:1589-1593` is `buildSkills`. `src/loop/run-driver.ts:78-86` builds the request; `tests/scenarios/run-driver.test.ts:280,408,437` cut the JSON from the first opening brace of the prompt to its last closing brace, so the sentence holds no brace. card-loop.md was 6,492 of 6,500 bytes and other sessions change it: measure again at PREPARE. Text pins on card-loop.md, all in the DoD: `tests/scenarios/build-red-narration.test.ts:71`, `tests/surface/coordinator-effort.test.ts:44-45`, `tests/scenarios/dod-receipt-required.test.ts:436-457`, `tests/surface/templates.test.ts:43-45,227,546-556`, `tests/scenarios/card-close-cleanup.test.ts:716,740,796`, `tests/surface/command-lines.test.ts:93`. Fixture cards use `src/<id>.ts` (`tests/scenarios/_harness.ts:119`). No try/catch is added. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run."
doc_sync: none in this card; docs/OPERATIONS.md and docs/ARCHITECTURE.md through T1-WEB-DOCS
---

# T1-WEB-CARD-SKILLS

## Deliverable
Every card directive that carries `skills` gains `web-guidance` and `web-devtools` when the goal was routed with them or the card has browser paths, and both readers of a directive (the provider of `aidlc run` and the session that follows card-loop.md) are told to read the skill file of each name.

## Design
- An exported pure function `webSkillsFor(goal, card)`: the two names when `goal.routing.skills` holds `web-guidance`, or when an `allow_paths` entry has an extension in `.html .htm .css .scss .sass .less .jsx .tsx .vue .svelte .astro` or a directory segment (never the file name) in `public static www web frontend client`; else none. `buildSkills` appends them after the names it returns today, `web-guidance` then `web-devtools`, with no duplicate.
- The sentence S is ``Read `.claude/skills/<name>/SKILL.md` for each name in `skills`.`` (64 bytes). `run-driver.ts` appends it to the prompt after the directive JSON.
- card-loop.md, measured on main at 126f485c: remove ``Tests are proportionate; new units get new files. Never weaken`` + line feed + ``or delete a test to hide a failure; a wrong test is`` (114 bytes) and put ``Tests are proportionate. A wrong test is`` (40 bytes) in its place; insert S and a line feed (65 bytes) as the first line after the `## BUILD` heading. The file then has 17 bytes free. The two removed rules stand elsewhere: "new units get new files" in `tdd/SKILL.md:31` (tdd is on every BUILD directive) and "Never weaken, skip or delete tests" in `templates/CLAUDE.aidlc.md`. If main moved, keep the cap by a cut of equal meaning and say so in the attempt evidence.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/scenarios/web-card-skills.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/run-driver.test.ts tests/surface/templates.test.ts tests/scenarios/build-red-narration.test.ts tests/surface/coordinator-effort.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/card-close-cleanup.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
