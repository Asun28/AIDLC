---
slug: ste-writing
title: New prose in cards and docs follows STE-inspired targets, so reviewers read shorter claims with stated conditions and every session reads fewer tokens
spec: specs/ste-writing.md
size: T1
status: draft
created: 2026-12-01T12:50:00Z
---

# Plan: New prose in cards and docs follows STE-inspired targets (from specs/ste-writing.md)

## 1. Goal and boundaries
New prose in cards and docs follows STE-inspired targets. Three text cards add the targets
where writers read them: `CLAUDE.md`, the planner and card templates, and the lessons header.
Cut: existing text, any gate, `REVIEW.md`, the CLOSE narration. Success: three cards merged.
The effect is measured after 30 new cards (intent, Measurement recipe).

## 2. Minimal acceptable loop
T0-STE-WRITING-RULE alone reaches every writer through `CLAUDE.md`.

## 3. Tech stack
none this version

## 4. Directory structure
none this version (no new file outside `changelog.d/`)

## 4.5 Module design
- `CLAUDE.md` and `templates/CLAUDE.aidlc.md`: one paragraph at the end of `### Writing density`.
- Both planner copies: two `Ready check` items. Both card templates: three `acceptance:` comment lines.
- `src/artifacts/lessons.ts` `HEADER`, `docs/LESSONS.md`, `templates/docs/LESSONS.md`: the guidance ends the `Format:` line; no line is added.

## 5. Data model and state machine
none this version

## 6. Contracts and core interfaces
The `Format:` line of a new lessons file ends with the guidance. Lesson lines and parsers keep their shape.

## Files that change
- CLAUDE.md
- templates/CLAUDE.aidlc.md
- .claude/agents/planner.md
- templates/claude/agents/planner.md
- specs/tasks/_TEMPLATE.md
- templates/cards/_TEMPLATE.md
- src/artifacts/lessons.ts
- docs/LESSONS.md
- templates/docs/LESSONS.md
- tests/surface/lessons.test.ts
- changelog.d/T0-STE-WRITING-RULE.md (new)
- changelog.d/T0-STE-CARD-ITEMS.md (new)
- changelog.d/T0-STE-LESSON-LINE.md (new)

## Order of work
1. T0-STE-WRITING-RULE: the paragraph in both `CLAUDE.md` copies.
2. T0-STE-LESSON-LINE: the lessons header, after card 1 (it applies the card 1 targets).
3. T0-STE-CARD-ITEMS: after card 1 and after T0-CARD-WRITING-RULES has merged.

## 7. Task split (dependencies and parallel windows)

| Card | Priority | Output | depends_on | Parallel window | Freeze point |
|---|---|---|---|---|---|
| T0-STE-WRITING-RULE | MUST | both `CLAUDE.md` copies state the STE-inspired targets for new prose in cards and docs | - | - | - |
| T0-STE-LESSON-LINE | SHOULD | the lessons header asks for one rule sentence and at most two evidence sentences | T0-STE-WRITING-RULE | W1 | - |
| T0-STE-CARD-ITEMS | SHOULD | the planner and both card templates state the targets for a requirement and an acceptance item | T0-STE-WRITING-RULE, T0-CARD-WRITING-RULES | W1 | - |

Budgets: 20, 30 and 20 changed lines. Cards 2 and 3 share no allowed path.

## Risks
- T0-CARD-WRITING-RULES is in a run and edits the planner and card templates. Card 3 waits
  for its merge and anchors on its last added line; if its text changes in review, card 3
  reads the anchor again at PREPARE.
- `CLAUDE.md` reaches 198 lines: 200 is the cap of claude-md-size.test.ts and claude-md-dupes.test.ts requires fewer than 199 (owner amendment of T0-STE-WRITING-RULE, 2026-12-02). A later card that adds a line to `CLAUDE.md` must
  cut one. A trim is a separate card.
- The targets are prose. An agent may ignore them. The measure after 30 new cards decides
  whether prose is enough; a gate stays out of scope.
- Shorter items can mean more items. The measure compares items a card and words a card,
  not only words an item.
- A downstream repository gets the template changes only in files and a `CLAUDE.md`
  section that `aidlc init` creates; existing installations keep their copies.

## Proof
- Card DoDs, R3 and CI on each card.
- Arc: on main, `node --test tests/surface/claude-md-size.test.ts tests/surface/mirror.test.ts tests/surface/templates.test.ts tests/surface/lessons.test.ts` passes.
- Arc: `git grep -n -e "STE-inspired" -- CLAUDE.md templates/CLAUDE.aidlc.md` prints one line in each file.

## 10. After merge
none this version (development-only target)
