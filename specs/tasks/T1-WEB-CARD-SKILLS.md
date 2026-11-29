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

## PR summary

### What
Card directives now name the `web-guidance` and `web-devtools` skills for browser work. The run prompt and card-loop.md BUILD say to read each named skill file.

### Why / Intent
Requirements R28 and R29 of the web platform tools plan. A worker on browser paths gets the web skills without a manual step.

### How / Behaviour
A new export `webSkillsFor` returns both names for a goal routed with `web-guidance`, or for a browser path. `buildSkills` appends them after `tdd` and `diagnose`, so every BUILD, repair, resume and merge-conflict directive carries them. It reads a path as `pathAllowed` does: a backslash is a slash, and a leading `./` is dropped.

### System impact
Only the `skills` list of card directives and two text lines change. PREPARE keeps an empty skills list.

### Security
No new input, command, network call or secret. The function reads only the card paths and the goal routing.

### Tests and review
The new file `tests/scenarios/web-card-skills.test.ts` holds 42 tests over the twelve acceptance items and the R3 finding F1. F1 adds one test for each path form. The existing `t0-flow` skills assertions pass with no change.

### Risk
Low. A card path that only looks like a browser path gets two extra skill names, which costs a skill read.

### Ownership
The loop code in `src/loop/card-runner.ts` and `src/loop/run-driver.ts`, and both copies of card-loop.md.

### Docs
card-loop.md BUILD now says to read each named skill file. It drops two rules that `tdd/SKILL.md` and CLAUDE.aidlc.md already state. OPERATIONS and ARCHITECTURE follow in T1-WEB-DOCS.

## Attempt evidence

RED commit 83fce30d: `tests/scenarios/web-card-skills.test.ts` alone, 27 of 28 tests failed on main (acceptance 8 is the unchanged baseline and passed). card-loop.md: 6,492 bytes on this base, the same as at 126f485c, so the Design cut applies as written; 6,483 bytes after.

| Item | Proof | Result |
| --- | --- | --- |
| 1 | web-card-skills.test.ts "acceptance 1" | pass (RED before) |
| 2 | web-card-skills.test.ts "acceptance 2" (narration "Pre-review block still pending") | pass (RED before) |
| 3 | web-card-skills.test.ts "acceptance 3" | pass (RED before) |
| 4 | web-card-skills.test.ts "acceptance 4" | pass (RED before) |
| 5 | web-card-skills.test.ts "acceptance 5" (red-missing repair) | pass (RED before) |
| 6 | web-card-skills.test.ts "acceptance 6" (second next on a pending conflict) | pass (RED before) |
| 7 | web-card-skills.test.ts "acceptance 7" | pass (RED before) |
| 8 | web-card-skills.test.ts "acceptance 8" | pass |
| 9 | web-card-skills.test.ts, 17 generated "acceptance 9" tests and the no-names test | pass (RED before) |
| 9, R3 F1 | web-card-skills.test.ts, 13 generated "R3 F1: webSkillsFor reads ..." tests and "R3 F1: the BUILD directive of a card whose allow_paths holds web\app.ts carries both names" | pass (5 RED on 6fab2aa6) |
| 10 | web-card-skills.test.ts "acceptance 10" | pass (RED before) |
| 11 | web-card-skills.test.ts "acceptance 11"; templates.test.ts | pass (RED before) |
| 12 | tests/scenarios/t0-flow.test.ts, unchanged, in the DoD | pass |

Repair for R3 decision 1, finding F1 (attempt 2). RED commit 35ba001f adds the F1 tests alone. On candidate 6fab2aa6, 5 of them failed: `web\app.ts`, `.\web\app.ts`, `public\js/app.ts`, `site/INDEX.HTML`, and the BUILD directive for `web\app.ts`. The fix reads an entry the way the `allowPaths` side of `pathAllowed` (src/review/pre-review.ts:390) and the `[CARD-SIZE]` rule (src/artifacts/card.ts:162) read it: every backslash becomes a slash, then one leading `./` is dropped. Removing code does not fix the defect: the split was the only separator handling.

Input forms and what `webSkillsFor` returns (each is one generated test named "R3 F1: webSkillsFor reads <form> ..."):

| Form | Entry | Result | Before the fix |
| --- | --- | --- | --- |
| directory segment under backslashes | `web\app.ts` | both names | RED |
| browser extension under backslashes | `src\ui\page.tsx` | both names | passed: the extension was read from the whole entry |
| leading `.\` | `.\web\app.ts` | both names | RED |
| mixed separators, extension | `public\css/site.css` | both names | passed: `.css` |
| mixed separators, segment only | `public\js/app.ts` | both names | RED |
| leading `./` | `./web/app.ts` | both names | passed |
| file name equal to a segment, backslashes | `bin\www` | none | passed |
| `web.ts` under backslashes | `src\delivery\web.ts` | none | passed |
| upper-case extension | `site/INDEX.HTML` | both names; the extension is compared in lower case, segments stay case-sensitive as in `pathAllowed` | RED |
| trailing slash | `web/` | both names | passed |
| directory glob | `web/**` | both names | passed |
| extension glob | `**/*.css` | both names | passed |
| empty entry | (empty) | none | passed |

Guard sweep (each guard loosened in turn, `node --test tests/scenarios/web-card-skills.test.ts`, then restored):

| Guard | Loosened form | Test that failed |
| --- | --- | --- |
| routing holds `web-guidance` | never true | acceptance 7 |
| routing holds `web-guidance` | always true | acceptance 8; acceptance 9 no-names |
| extension in the browser set | check removed | acceptance 9, the 11 extension tests |
| directory segment in the browser set | check removed | acceptances 1 to 6; the 6 segment tests |
| file name excluded from segments (`pop`) | last segment kept | acceptance 9 no-names (`bin/www`) |
| backslash read as slash (F1) | replace removed | R3 F1 tests for `web\app.ts`, `.\web\app.ts`, `public\js/app.ts`, and the BUILD directive for `web\app.ts` |
| leading `./` dropped (F1) | strip removed | equivalent: the dropped segment is `.`, never a browser segment, and the file name is unchanged; kept so the reading matches `pathAllowed` |
| extension compared in lower case (F1) | `toLowerCase` removed | R3 F1 test for `site/INDEX.HTML` |
| no duplicate (`filter` in `buildSkills`) | filter removed | equivalent: the base list is `tdd` or `tdd, diagnose`, never a web name, so no input reaches the filter |
