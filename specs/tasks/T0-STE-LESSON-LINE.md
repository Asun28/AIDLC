---
id: T0-STE-LESSON-LINE
title: "The lessons header asks a new entry for one rule sentence and at most two evidence sentences of at most 25 words each"
status: todo
branch: T0-STE-LESSON-LINE
worktree: D:\wt\AIDLC\T0-STE-LESSON-LINE
allow_paths:
  - src/artifacts/lessons.ts
  - docs/LESSONS.md
  - templates/docs/LESSONS.md
  - tests/surface/lessons.test.ts
  - changelog.d/T0-STE-LESSON-LINE.md
  - specs/tasks/T0-STE-LESSON-LINE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/lessons.test.ts tests/surface/lesson-match.test.ts tests/surface/lesson-retire.test.ts tests/scenarios/lesson-dup.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `HEADER` in `src/artifacts/lessons.ts`, `docs/LESSONS.md` and `templates/docs/LESSONS.md` shall each hold one empty line and the three lines of the section `Header text`, directly after the `Format:` line.
  - R2. WHEN `appendLesson` creates a lessons file, the file shall hold the three lines directly after its `Format:` line and one empty line.
  - R3. Every other line of the three files shall stay as on main.
  - R4. `changelog.d/T0-STE-LESSON-LINE.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. A test in `tests/surface/lessons.test.ts` creates a lessons file with `appendLesson` and finds the three lines in the place R2 names; it fails on main. [R2] [dod arm 3]
  - 2. The same test finds the three lines directly after the `Format:` line and one empty line in `docs/LESSONS.md` and `templates/docs/LESSONS.md`. [R1] [dod arm 3]
  - 3. The candidate changes the three files by insertions only (reviewer-verified against the diff). [R1] [R3]
  - 4. The other tests of the DoD pass with no line changed, so lesson lines, parsing, matching and retirement keep their behaviour. [R3] [dod arm 3]
  - 5. The changelog fragment holds its one line. [R4] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-STE-WRITING-RULE]
budget: 30
sweep: "Main at b57b6c8f. `HEADER` is `src/artifacts/lessons.ts:39-52`; its `Format:` element is line 49, and `appendLesson` (line 118) writes it into a missing file with flag `ax`. `docs/LESSONS.md:10` and `templates/docs/LESSONS.md:10` hold the same `Format:` line, followed by an empty line and `## Lessons`. `git grep -n -e 'Durable rules this repository' -e 'PREPARE reads this' -e 'once per card' -- tests` is empty. `tests/surface/lessons.test.ts:46-60` checks a created file by `startsWith('# Lessons')` and `includes('## Lessons' + LINE)`, which the new lines keep true. Retirement entries in `docs/LESSONS-RETIRED.md` key a lesson by its sha256, not a line number. The CLOSE lesson hint (`src/loop/card-runner.ts:3860`) is pinned by `tests/scenarios/lesson-dup.test.ts:18` and does not change."
forbid: [network]
non_goals:
  - "a rewrite of an existing lesson line, or a change to the lesson line format, `LESSON_LINE` or the parsers"
  - "a change to the CLOSE narration lesson hint"
  - "a check that refuses a long lesson in `aidlc card close --lesson`"
hygiene: "Plan `plans/ste-writing.md`, agreed by the coordinator and Codex gpt-6-astra on 2026-12-02. Measured on main 51485a2b: 305 lesson lines in 145,135 bytes, a mean of 76 words a line. The newest five ride in every PREPARE directive, and a review prompt takes NEVER and ALWAYS lines up to 3,000 bytes (`src/artifacts/lessons.ts:282`), so shorter entries let more lessons fit. `HEADER` is text a program writes into a file, so a test reads it. Codex round 2: the session that writes a lesson is not guaranteed to read the header, since PREPARE supplies recent entries, not the header; `CLAUDE.md` (T0-STE-WRITING-RULE) carries the same targets."
doc_sync: none
---

# T0-STE-LESSON-LINE

## Deliverable
The lessons header asks a new entry for one rule sentence of at most 25 words, then at most two evidence sentences of at most 25 words each.

## Header text
The three lines, after one empty line below the `Format:` line, in all three places:

```
For a new entry, aim for one rule sentence of at most 25 words that keeps
its necessary condition, then at most two evidence sentences of at most 25
words each. Keep the entry on one line with its source reference.
```

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/lessons.test.ts tests/surface/lesson-match.test.ts tests/surface/lesson-retire.test.ts tests/scenarios/lesson-dup.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
