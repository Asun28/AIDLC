---
slug: ste-writing
title: New prose in cards and docs follows STE-inspired targets, so reviewers read shorter claims with stated conditions and every session reads fewer tokens
intent: intent/ste-writing.md
status: draft
created: 2026-12-01T12:45:00Z
skills_applied: []
---

# Spec: New prose in cards and docs follows STE-inspired targets, so reviewers read shorter claims with stated conditions and every session reads fewer tokens
From intent: intent/ste-writing.md. Status: draft. Skills applied: none (the intent lists no open question).

## Requirements (EARS)
- R1. The `### Writing density` section of `CLAUDE.md` and of `templates/CLAUDE.aidlc.md` shall state the STE-inspired targets for new prose in cards and docs, and that chat and console output are out of scope.
- R2. The planner agent copies and the card templates shall state the targets for a requirement and an acceptance item.
- R3. The lessons header shall ask a new entry for one rule sentence and at most two evidence sentences, each of at most 25 words.
- R4. Each card of this goal shall add text only; existing prose stays as on main.

## Design
Writing density (R1). `CLAUDE.md` ends with `templates/CLAUDE.aidlc.md` verbatim
(`tests/surface/mirror.test.ts:76`, `tests/infra/stray-processes.test.ts:644`). The section
`### Writing density` is the last section of both files. One paragraph goes at its end,
after the line `find it in text you are editing.`, with one blank line before it. `CLAUDE.md`
has 192 lines at b57b6c8f; the paragraph has 5 lines, so the file has 198, below the
199 that `tests/surface/claude-md-dupes.test.ts:40` refuses (owner amendment of
T0-STE-WRITING-RULE, 2026-12-02). Every session
and subagent loads `CLAUDE.md`, so this one paragraph reaches every writer of a card or doc.

Card items (R2). Both planner copies get two items in the `Ready check` list. Both card
templates get three comment lines in the `acceptance:` comments. A requirement states one
behaviour; an acceptance item names its proof and its requirement. Each goes directly after the
last item or line that T0-CARD-WRITING-RULES adds. The 40-word ceiling is for one EARS
requirement sentence. It is an initial advisory value, not a measured optimum.

Lessons header (R3). `HEADER` in `src/artifacts/lessons.ts:39` is the header that
`appendLesson` writes into a new lessons file. `docs/LESSONS.md` and
`templates/docs/LESSONS.md` hold the same header text. The guidance ends the existing
`Format:` line in all three, and no line is added. No test pins the `Format:` line.
Retirement entries match a lesson by its sha256, but
`tests/surface/lesson-retire-data.test.ts:22` asserts their resolved line numbers, so an
added header line would break it.

## Interfaces and contracts
- The `Format:` line of a new lessons file ends with the guidance. Lesson lines, `LESSON_LINE` and the
  parsers keep their shape.
- `aidlc init` writes the changed templates only into files and a `CLAUDE.md` section it
  creates. It skips an existing file unless forced (`src/scaffold/init.ts:116`) and keeps
  an existing aidlc section (`src/scaffold/init.ts:169`).

## Data model and migration impact
none

## Flagged concerns (route to policy owners)
- (none)

## Non-goals
- A rewrite of existing cards, docs or templates.
- A gate: no validator finding, no prose-style test, no REVIEW.md change.
- A change to the CLOSE narration lesson hint.

## Acceptance
- 1. Both `CLAUDE.md` copies hold the targets paragraph, and `CLAUDE.md` has at most 200 lines. [R1] [R4]
- 2. Both planner copies and both card templates hold the item text. [R2] [R4]
- 3. The `Format:` line of a new lessons file and of both lessons docs ends with the guidance, and no lesson moves. [R3] [R4]
