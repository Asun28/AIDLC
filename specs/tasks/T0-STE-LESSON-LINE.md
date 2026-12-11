---
id: T0-STE-LESSON-LINE
title: "The lessons header asks a new entry for one rule sentence and at most two evidence sentences of at most 25 words each"
status: merged
branch: T0-STE-LESSON-LINE
worktree: D:\wt\AIDLC\T0-STE-LESSON-LINE
allow_paths:
  - src/artifacts/lessons.ts
  - docs/LESSONS.md
  - templates/docs/LESSONS.md
  - tests/surface/lessons.test.ts
  - changelog.d/T0-STE-LESSON-LINE.md
  - specs/tasks/T0-STE-LESSON-LINE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/lessons.test.ts tests/surface/lesson-match.test.ts tests/surface/lesson-retire.test.ts tests/surface/lesson-retire-data.test.ts tests/surface/lesson-retired.test.ts tests/scenarios/lesson-dup.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `Format:` line of `HEADER` in `src/artifacts/lessons.ts`, of `docs/LESSONS.md` and of `templates/docs/LESSONS.md` shall end with one space and the text of the section `Header text`.
  - R2. WHEN `appendLesson` creates a lessons file, its `Format:` line shall end with the same text.
  - R3. `src/artifacts/lessons.ts`, `docs/LESSONS.md` and `templates/docs/LESSONS.md` shall gain or lose no line, so every lesson keeps its line number; every other line of these three files stays as on main.
  - R4. `changelog.d/T0-STE-LESSON-LINE.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. A test in `tests/surface/lessons.test.ts` creates a lessons file with `appendLesson` and finds the `Format:` line ending with the text; it fails on main. [R2] [dod arm 3]
  - 2. The same test finds the `Format:` line of `docs/LESSONS.md` and `templates/docs/LESSONS.md` ending with the text, at line 10 of each file. [R1] [R3] [dod arm 3]
  - 3. In the three files of R3, the candidate changes only the `Format:` lines of R1 and keeps their existing text as a prefix (reviewer-verified against the diff); the test of items 1 and 2 and the changelog fragment are the other changes. [R1] [R3]
  - 4. `tests/surface/lesson-retire-data.test.ts` passes with no line changed, so the five retirements still resolve to lines 30, 32, 33, 194 and 247. [R3] [dod arm 3]
  - 5. The other tests of the DoD pass with no line changed. [R3] [dod arm 3]
  - 6. The changelog fragment holds its one line. [R4] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-STE-WRITING-RULE]
budget: 30
sweep: "Main at 86c3671c. `HEADER` is `src/artifacts/lessons.ts:39-53` (the array and its join); its `Format:` element is line 49, and `appendLesson` (line 118) writes `HEADER` into a missing file with flag `ax`. `docs/LESSONS.md:10` and `templates/docs/LESSONS.md:10` hold the same `Format:` line. `git grep -n -e 'Format: ...- YYYY' -e 'incident ref>)' -- tests` is empty, so no test pins that line. `tests/surface/lesson-retire-data.test.ts:22` asserts the retirements of `docs/LESSONS-RETIRED.md` by resolved line number (old 30, 32, 33, 194, 247): a header line added above the lessons would move them, so this card adds text to an existing line and no line. Retirement entries match a lesson by its sha256, so the lessons and their hashes do not change. `tests/surface/lessons.test.ts:46-60` checks a created file by `startsWith('# Lessons')` and `includes('## Lessons' + LINE)`, which stay true. `tests/surface/pre-review.test.ts:659` holds a lesson fixture, not the header. The CLOSE lesson hint (`src/loop/card-runner.ts:3860`) is pinned by `tests/scenarios/lesson-dup.test.ts:18` and does not change."
forbid: [network]
non_goals:
  - "a rewrite of an existing lesson line, or a change to the lesson line format, `LESSON_LINE` or the parsers"
  - "a new line anywhere in `docs/LESSONS.md` or a change to `docs/LESSONS-RETIRED.md`"
  - "a change to the CLOSE narration lesson hint"
  - "a check that refuses a long lesson in `aidlc card close --lesson`"
hygiene: "Plan `plans/ste-writing.md`, agreed by the coordinator and Codex gpt-6-astra on 2026-12-02. Revised on 2026-12-02 before intake: the first text added three header lines, and a Codex check by aidlc-f4 (wave 5, D17) found that it moved the line numbers that `tests/surface/lesson-retire-data.test.ts:22` asserts. The text now ends the existing `Format:` line. Measured on main 51485a2b: 305 lesson lines in 145,135 bytes, a mean of 76 words a line. The newest five ride in every PREPARE directive, and a review prompt takes NEVER and ALWAYS lines up to 3,000 bytes (`src/artifacts/lessons.ts:282`), so shorter entries let more lessons fit. `HEADER` is text a program writes into a file, so a test reads it. `CLAUDE.md` (T0-STE-WRITING-RULE, merged in PR 724) carries the same 25-word target."
doc_sync: none
---

# T0-STE-LESSON-LINE

## Deliverable
The lessons header asks a new entry for one rule sentence of at most 25 words, then at most two evidence sentences of at most 25 words each.

## Header text
Appended, after one space, to the end of the `Format:` line in all three places:

```
For a new entry, aim for one rule sentence of at most 25 words that keeps its necessary condition, then at most two evidence sentences of at most 25 words each, all on the one line.
```

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/lessons.test.ts tests/surface/lesson-match.test.ts tests/surface/lesson-retire.test.ts tests/surface/lesson-retire-data.test.ts tests/surface/lesson-retired.test.ts tests/scenarios/lesson-dup.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
