---
id: T0-STE-CARD-ITEMS
title: "The planner and both card templates state the STE-inspired targets for a requirement and an acceptance item"
status: merged
branch: T0-STE-CARD-ITEMS
worktree: D:\wt\AIDLC\T0-STE-CARD-ITEMS
allow_paths:
  - .claude/agents/planner.md
  - templates/claude/agents/planner.md
  - specs/tasks/_TEMPLATE.md
  - templates/cards/_TEMPLATE.md
  - changelog.d/T0-STE-CARD-ITEMS.md
  - specs/tasks/T0-STE-CARD-ITEMS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `.claude/agents/planner.md` and `templates/claude/agents/planner.md` shall each hold the two list items of the section `Planner text`, directly after the list item that starts `- No acceptance item asks for output`.
  - R2. `specs/tasks/_TEMPLATE.md` and `templates/cards/_TEMPLATE.md` shall each hold the three comment lines of the section `Template text`, directly after the comment line that starts `  # No item asks for output`.
  - R3. Every other line of the four files shall stay as on main, and the two planner copies shall stay equal.
  - R4. `changelog.d/T0-STE-CARD-ITEMS.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. The four files hold the lines of R1 and R2 in the named places, character for character, and the candidate changes them by insertions only (reviewer-verified against the diff). [R1] [R2] [R3]
  - 2. `tests/surface/templates.test.ts` passes with no line changed. [R1] [R3] [dod arm 3]
  - 3. `tests/surface/mirror.test.ts` passes inside `npm run check:tree`, so the planner copies are equal. [R3] [dod arm 2]
  - 4. The changelog fragment holds its one line. [R4] [dod arm 3]
  - 5. The typecheck is clean. [dod arm 1]
depends_on: [T0-STE-WRITING-RULE, T0-CARD-WRITING-RULES]
budget: 20
tdd: false
sweep: "Main at 76e74ee3 (refreshed before intake; the cited lines are unchanged since fb4e463e, after T0-CARD-WRITING-RULES merged in PR 719). Its last planner item is `.claude/agents/planner.md:54-57`, starting `- No acceptance item asks for output` and ending `not hold.`; the next item is the `depends_on` item. Its last template line is `specs/tasks/_TEMPLATE.md:26` and `templates/cards/_TEMPLATE.md:25`, starting `  # No item asks for output`. The planner copies are byte-equal (3,766 bytes) and `tests/surface/mirror.test.ts` compares them. `tests/surface/templates.test.ts:887-896` pins the report-script line by the line before it in the templates and by the line after it under `Rules:` in the planner; neither moves."
forbid: [network]
non_goals:
  - "a rewrite of an existing template line, planner item or card"
  - "a check of these targets in `aidlc cards validate` or a test of the wording"
  - "a change to `REVIEW.md` or to what the reviewer blocks on"
hygiene: "Plan `plans/ste-writing.md`, agreed by the coordinator and Codex gpt-6-astra on 2026-12-02. Text only, so `tdd: false`. Measured on main 51485a2b: the 2,372 requirement and acceptance items of the 205 cards that `git log --since=2026-11-18 --diff-filter=A` lists (committer date) have a mean of 51.9 words, 30% over 60 words. 40 words is an initial advisory ceiling, not a measured optimum. Codex round 1: mechanical splitting can repeat setup and add review work, hence 'shorten first'; acceptance items keep naming proof and requirement, so the planner rule against repeating a behaviour holds. Missing guidance is a suspected contributor to long items, not a measured cause."
doc_sync: none
---

# T0-STE-CARD-ITEMS

## Deliverable
The planner and both card templates state the targets for card items. A requirement states one behaviour, its condition first where applicable, in at most 40 words. An acceptance item names its proof and its requirement.

## Planner text
The two items, added to the `Ready check` list of both planner copies:

```
- A requirement states one observable behaviour, with its condition first
  where applicable, in one sentence of at most 40 words; a literal counts
  as one word. An acceptance item names its proof and its requirement.
  Shorten first. Split only behaviours that are verifiable apart, and keep
  each condition and exception with the behaviour it qualifies.
- The Deliverable section opens with the result in one sentence.
```

## Template text
The three comment lines, added to the `acceptance:` comments of both card templates:

```
  # A requirement states one observable behaviour, with its condition first where applicable, in one sentence of at most 40 words; a literal counts as one word. An acceptance item names its proof and its requirement.
  # Shorten an item first. Split only behaviours that are verifiable apart, and keep each condition and exception with the behaviour it qualifies.
  # The Deliverable section opens with the result in one sentence.
```

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
