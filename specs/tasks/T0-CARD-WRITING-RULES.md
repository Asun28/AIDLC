---
id: T0-CARD-WRITING-RULES
title: "The planner and both card templates say that a documentation requirement lists its statements, a changelog requirement asks for one line, and no acceptance item asks for output the reviewer can derive from the candidate"
status: merged
branch: T0-CARD-WRITING-RULES
worktree: D:\wt\AIDLC\T0-CARD-WRITING-RULES
allow_paths:
  - .claude/agents/planner.md
  - templates/claude/agents/planner.md
  - specs/tasks/_TEMPLATE.md
  - templates/cards/_TEMPLATE.md
  - changelog.d/T0-CARD-WRITING-RULES.md
  - specs/tasks/T0-CARD-WRITING-RULES.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `.claude/agents/planner.md` and `templates/claude/agents/planner.md` shall each hold the three list items of the section `Planner text` of this card, directly after the list item that starts `- A card states each behaviour once`, with the two files equal.
  - R2. `specs/tasks/_TEMPLATE.md` and `templates/cards/_TEMPLATE.md` shall each hold the three comment lines of the section `Template text` of this card, directly after the comment line that starts `  # State each behaviour once`.
  - R3. Every other line of the four files shall stay as on main.
  - R4. `changelog.d/T0-CARD-WRITING-RULES.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. The four files hold the lines of R1 and R2 in the named places, character for character as the two sections of this card give them, and the candidate changes those four files by insertions only (reviewer-verified against the diff). [R1] [R2] [R3]
  - 2. `tests/surface/templates.test.ts` passes with no line of it changed, and `tests/surface/mirror.test.ts` passes inside `npm run check:tree`. [R1] [R3] [dod arm 2] [dod arm 3]
  - 3. The changelog fragment holds its one line. [R4] [dod arm 3]
  - 4. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 40
tdd: false
sweep: "Main at 94c90d9e. The anchor item is `.claude/agents/planner.md:44` (the two planner copies are byte-equal, 3,180 bytes each) and the anchor comment is `specs/tasks/_TEMPLATE.md:23` and `templates/cards/_TEMPLATE.md:22`; the two templates differ only in the `worktree:` line and one DoD note. `git grep -n -e 'State each behaviour once' -e 'A card states each behaviour once' -- tests` is empty, so no test pins the line after either anchor. `tests/surface/templates.test.ts:887-896` pins the report-script line by the line before it in the templates and by the line after it under `Rules:` in the planner, which this card does not move. `tests/surface/mirror.test.ts` compares the two planner copies."
forbid: [network]
non_goals:
  - "a check of these rules in `aidlc cards validate` (ai-sdlc deleted its keyword gates after false refusals, DEC-0158 and DEC-0267)"
  - "a change to a card that exists, to `REVIEW.md`, or to what the reviewer blocks on"
  - "the evidence a card asks for a run result, an external result or a fact the diff does not hold"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex; text only, so `tdd: false` and no test of the wording. Measured on the card runs whose first R3 decision fell in the 14 days to 2026-11-29: of 142 reviewed cards with a requirement that names a document, the 69 whose requirement cites other requirements by reference (`shall state R1 to R4`) drew a formal finding on prose on 13 cards, and the 73 that do not on 4; the measure reads today's card text and its pattern has some false matches, so it shows an association, not a cause. In the last 7 days 8 of 67 R3 blocks rested only on findings that cite prose. Lesson of 2026-11-29 (T0-RECLAIM-LEFTOVER-DIR): two items asked for pasted `-U0` diffs, and R3 decision 1 blocked on both although the code and the tests had no finding. ai-sdlc generates its changelog from commit titles and lets no task edit it (`CLAUDE.md:12` at 01dae642)."
doc_sync: none
---

# T0-CARD-WRITING-RULES

## Deliverable
Three rules for whoever writes a card, in the planner agent and in both card templates: a documentation requirement lists the statements the text must make, a changelog requirement asks for one line, and no acceptance item asks for output the reviewer can read from the candidate.

## Planner text
The three items, added to the `Ready check` list of both planner copies:

```
- A requirement that asks for documentation lists each statement the
  text must make, as (a), (b) and so on; a reference such as `[R1]` may
  follow a statement and never replaces the list. It asks for exact
  wording only where a program or a person reads that wording as an
  interface.
- A changelog requirement asks for one line that states the
  deliverable.
- No acceptance item asks for output the reviewer can derive from the
  candidate, such as a pasted diff or a file list; an item asks for
  evidence of a run result, an external result or a fact the diff does
  not hold.
```

## Template text
The three comment lines, added to the `acceptance:` comments of both card templates:

```
  # A requirement that asks for documentation lists each statement the text must make, as (a), (b) and so on; a reference to another requirement may follow a statement and never replaces the list. Ask for exact wording only where a program or a person reads that wording as an interface.
  # A changelog requirement asks for one line that states the deliverable.
  # No item asks for output the reviewer can derive from the candidate, such as a pasted diff or a file list; ask for evidence of a run result, an external result or a fact the diff does not hold.
```

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
