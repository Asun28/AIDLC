---
slug: lesson-classes
title: The largest class of repeated lessons gets a check that every card's typecheck runs
intent: intent/lesson-classes.md
status: draft
created: 2026-12-02T01:05:00Z
skills_applied: []
---

# Spec: The largest class of repeated lessons gets a check that every card's typecheck runs
From intent: intent/lesson-classes.md. Status: draft. Skills applied: none (the intent lists no open question).

## Requirements (EARS)
- R1. The `typecheck` script of this repository's `package.json` shall run the compiler and then `npm run check:tree`.
- R2. The `check:tree` script shall run the eight existing files, three document pin files, eight additional whole-tree files and `tests/surface/check-tree.test.ts`.
- R3. The card template of this repository shall show a `dod_command` that starts with `npm run typecheck` and a comment that says the typecheck runs `check:tree`.
- R4. WHEN a file under `tests/` holds the call form of the card and the `check:tree` script does not name that file, the test file `tests/surface/check-tree.test.ts` shall fail and name the file.

## Design
Chain (R1). `"typecheck": "tsc -p tsconfig.test.json --noEmit && npm run check:tree"`. A
`posttypecheck` script was the first draft; Codex asked for the chain, because the
dependency is then visible in one line and `ignore-scripts` skips a `post` script. The
`check` script of `package.json` calls `npm run typecheck`. CI calls it at
`.github/workflows/ci.yml:39` and `:61`, in five job runs. No test pins the text of the
script (`tests/surface/bench.test.ts:257` needs it free of the word bench).

List (R2). Two document pin files failed CI after an R3 pass on three cards:
`tests/surface/readme.test.ts` twice and `tests/surface/claude-md-dupes.test.ts` once.
`tests/surface/claude-md-size.test.ts` is another pin on `CLAUDE.md`. The eight whole-tree
files were added between 2026-11-26 and 2026-12-02. Twenty files in all; they ran three
times in 6.3 s to 7.6 s.

Guard (R4). Seven of the eight files and `tests/surface/test-temp.test.ts` share one call
form: `readdirSync(path.join(<name>, 'src' or 'tests'), { ... recursive: true`. The test of
`tests/surface/check-tree.test.ts` reads `tests/` by that form, so its own file is in the
list and runs with every typecheck. The regular expression misses other traversal forms.
`tests/surface/task-ps1-argv.test.ts` walks `src/` by its own function and is added by
name. `tests/surface/bench.test.ts` (42 s) and `tests/surface/review-bench.test.ts`
(149 s) also scan the tree and stay outside the list.

Template (R3). `tests/surface/templates.test.ts:383` needs one comment of the
`dod_command` line in both templates, so the line keeps its comment.
`tests/surface/mirror.test.ts:103` excepts the repository's card template from the mirror
of `aidlc init`.

## Interfaces and contracts
- `npm run typecheck` exits non-zero when the compiler or a test of the list fails.
- `npm run check:tree` keeps its name; a card that names it as a DoD arm runs the list twice.

## Data model and migration impact
none

## Flagged concerns (route to policy owners)
- (none)

## Non-goals
- A gate in `aidlc cards validate`, a configuration key, or a change under `src/`.
- The full suite, `npm run bench -- --check` or a scenario test before review.
- General discovery of whole-tree tests beyond the one call form.
- Retiring a lesson, a companion skill, and a class field on a lesson.

## Acceptance
- 1. The `typecheck` script chains `npm run check:tree`, and `npm run typecheck` runs the twenty files on main. [R1] [R2]
- 2. The card template shows a `dod_command` that starts with `npm run typecheck` and names what the typecheck runs. [R3]
- 3. With a new test file that holds the call form and is outside the script, `tests/surface/check-tree.test.ts` fails and names it. [R4]
