---
id: T0-CARDS-IMPACT-WRITERS
title: "The planner's ready check and the plan and project-cards narrations tell the card writer to read aidlc cards impact for each card"
status: todo
branch: T0-CARDS-IMPACT-WRITERS
worktree: D:\wt\AIDLC\T0-CARDS-IMPACT-WRITERS
allow_paths:
  - .claude/agents/planner.md
  - templates/claude/agents/planner.md
  - src/loop/controller.ts
  - tests/scenarios/project-cards-narration.test.ts
  - tests/scenarios/card-writer-lessons.test.ts
  - changelog.d/T0-CARDS-IMPACT-WRITERS.md
  - specs/tasks/T0-CARDS-IMPACT-WRITERS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/project-cards-narration.test.ts tests/scenarios/card-writer-lessons.test.ts tests/scenarios/web-route.test.ts tests/scenarios/t0-flow.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `.claude/agents/planner.md` and `templates/claude/agents/planner.md` shall each hold the list item of the section `Planner text` of this card, directly after the list item that starts `- No acceptance item asks for output`, with the two files equal and every other line as on main.
  - R2. Every narration that `GoalController` builds with the lesson sentence of `cardWriterLessons` (the `plan` directive and the three `project-cards` directives of `src/loop/controller.ts`) shall hold the sentence of the section `Narration text` of this card directly after that lesson sentence, with the rest of each narration as on main.
  - R3. `changelog.d/T0-CARDS-IMPACT-WRITERS.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/scenarios/project-cards-narration.test.ts`, one test per directive. The `project-cards` narration of a T0 goal with a resolved card, that of a goal with an accepted plan, that of a goal whose projection is invalid or empty, and the `plan` narration of a T1 goal each hold the lesson sentence directly followed by the sentence of `Narration text`; the expected text of the existing test of this file gains that sentence. RED on main for each. [R2] [dod arm 3]
  - 2. `tests/scenarios/card-writer-lessons.test.ts`: where an existing expectation ends at the lesson sentence it gains the sentence of `Narration text`, and no other expectation changes. `tests/scenarios/web-route.test.ts` passes with no line changed: the `plan` narration of a web goal still ends with its lookup sentence. [R2] [dod arm 3]
  - 3. Both planner copies hold the item of `Planner text` in the named place, character for character (reviewer-verified against the diff); `tests/surface/templates.test.ts` passes with no line changed and `tests/surface/mirror.test.ts` passes inside `npm run check:tree`. [R1] [dod arm 2] [dod arm 3]
  - 4. The changelog fragment holds its one line. [R3] [dod arm 3]
  - 5. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-CARDS-IMPACT-CLI, T0-CARD-WRITING-RULES]
budget: 80
tdd: true
sweep: "Main at 94c90d9e. `cardWriterLessons` (`src/loop/controller.ts:321`) returns the lesson sentence that four narrations append: the `project-cards` directives at `:336`, `:344` and `:362` and the `plan` directive at `:350`, where the web lookup sentence may follow it. `tests/scenarios/project-cards-narration.test.ts:8` and `:19` pin the whole narration of the first with the lesson sentence at its end; `tests/scenarios/web-route.test.ts:139` checks only that the `plan` narration ends with the lookup sentence. The anchor item of the planner comes from card T0-CARD-WRITING-RULES, and the command from card T0-CARDS-IMPACT-CLI. Card T0-CONTINUE-AUTH-STOP, of an open goal, also lists `src/loop/controller.ts`; the second of the two to ship syncs its base."
forbid: [network]
non_goals:
  - "a gate on the report, a new field of a card for what was read, or an automatic change of a card's DoD"
  - "the prepare directive (card T0-CARD-DRIFT-REPORT) and the implementer agent"
  - "retiring the lessons of 2026-11-25 to 2026-11-28 that ask for the grep by hand, an owner decision once the command has been used"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex; evidence in card T0-CARDS-IMPACT-CORE. The text must not say that a listed test passes: reading a test is not running it. Agent text is instruction text, so the planner item is proved by the diff and the mirror test, and the narration, which a program builds, by tests."
doc_sync: none
---

# T0-CARDS-IMPACT-WRITERS

## Deliverable
Whoever writes cards is told, where they already read their instructions, to run `aidlc cards impact` on each draft card and to settle every test file and every other open card it lists before the card runs.

## Planner text
One item, added to the `Ready check` list of both planner copies:

```
- `aidlc cards impact <id>` was read for every card (with `--worktree`
  for a card edited in a worktree): each test file it lists is in the
  card's DoD or was read and found unaffected, which does not say that
  it passes, and each other card it lists is ordered with this one by
  `depends_on` or named in `sweep`.
```

## Narration text
One sentence, with a space before it, directly after the lesson sentence:

```
After each draft card file exists, read `aidlc cards impact <id>` (with `--worktree` for a card edited in a worktree): every listed test is in its DoD or was read and found unaffected, and every other listed card is ordered by `depends_on` or named in `sweep`.
```

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/scenarios/project-cards-narration.test.ts tests/scenarios/card-writer-lessons.test.ts tests/scenarios/web-route.test.ts tests/scenarios/t0-flow.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
