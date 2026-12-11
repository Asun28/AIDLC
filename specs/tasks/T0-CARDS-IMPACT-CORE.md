---
id: T0-CARDS-IMPACT-CORE
title: "cardImpact lists, for each file of a card's allow_paths, the test files that refer to it, the test files that name it as text and the other todo cards that list it"
status: merged
branch: T0-CARDS-IMPACT-CORE
worktree: D:\wt\AIDLC\T0-CARDS-IMPACT-CORE
allow_paths:
  - src/artifacts/card-impact.ts
  - tests/surface/card-impact.test.ts
  - docs/ARCHITECTURE.md
  - specs/tasks/T0-CARDS-IMPACT-CORE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/card-impact.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `cardImpact`, in the new file `src/artifacts/card-impact.ts`, shall return one entry per `allow_paths` item of the card it is given, in the card's order, each with `path`, the item with backslashes read as slashes and one leading `./` removed, and `kind`, which is `not-expanded` for an item that is absolute, holds a `..` segment, ends in `/`, holds `*`, `?` or `[`, or that the reader reports as a directory, `missing` for an item the reader reports as absent, and `file` for any other item.
  - R2. For a `file` entry, `references` shall list the files under `tests/` whose name ends in `.ts` and whose text holds a string in single quotes, double quotes or backticks, with no `${` inside, that starts with `./` or `../`, ends in `.ts` and, joined to the directory of that file and normalised, equals `path`, a string being read within one line, with the same quote character at both ends and with no escape decoded.
  - R3. For a `file` entry, `mentions` shall list the files under `tests/` whose name ends in `.ts`, whose text holds `path`, and that are not in `references`.
  - R4. For an entry of any kind, `cards` shall list the ids of the other cards it is given that have status `todo`, no `superseded_by`, and an `allow_paths` item whose `path`, read as in R1, is the same.
  - R5. Every list shall hold each name once, sorted by code unit, and `references` and `mentions` shall be empty for an entry that is not a `file`.
  - R6. The function shall read only through the three readers it is given (the names of the files under `tests/`, the text of one file, the kind of one path), write nothing, and let an error of a reader reach its caller.
  - R7. `docs/ARCHITECTURE.md`, Module map, the paragraph that starts with `src/artifacts/` in backticks shall name `card-impact.ts` in one sentence added at its end, which states (a) that `cardImpact` lists, for each literal file of a card's `allow_paths`, the test files with a relative `.ts` string that resolves to it, the other test files that hold its path as text and the other todo cards that list it, (b) that these lists are candidates read from text and not an import graph, (c) that a directory, a pattern and a file that does not exist yet are reported and not searched, and (d) that it reads through injected readers and writes nothing.
acceptance:
  - 1. `tests/surface/card-impact.test.ts`, new file, with readers held in memory, one test per case. Kinds: a file, a directory by the reader, an item ending in `/`, one with each of `*`, `?` and `[`, an absolute item, an item with a `..` segment, an absent item, and the reading of `.\src\a.ts` as `src/a.ts`. RED on main, where the module does not exist. [R1] [dod arm 3]
  - 2. Same file, one test per case. `from '../../src/a/b.ts'` in `tests/x/y.test.ts` is a reference of `src/a/b.ts`; the same string in double quotes and in backticks is one; a string with `${` is none; a string that resolves to another file is none; a string that resolves above the repository root is none; a string in a comment is one; a file with two such strings is listed once; a string that starts with neither `./` nor `../`, one that ends in `.tsx`, one that opens with a single quote and closes with a double quote, and one that runs over two lines are none. [R2] [R5] [dod arm 3]
  - 3. Same file, one test per case. A test file that holds `docs/OPERATIONS.md` in a string is a mention of that path; a file that is a reference of a path is not also its mention; a file that builds the path from the segments `'docs'` and `'OPERATIONS.md'` is not listed. [R3] [dod arm 3]
  - 4. Same file, one test per case. A todo card with the same path is listed; a merged card, a card with `superseded_by` and the card itself are not; another card's item `.\src\a.ts` matches `src/a.ts`; `cards` is filled for a `missing` and for a `not-expanded` entry, whose `references` and `mentions` are empty. [R4] [R5] [dod arm 3]
  - 5. Same file. The entries follow the order of the card's `allow_paths` and every list is sorted by code unit; a reader that throws for the file names, one that throws for the text of one file and one that throws for the kind of one path each make the call throw that error; the readers record every call, and the calls are the list once, one text per test file at most, one kind for each item that no lexical condition of R1 excludes (an absolute item, one with a `..` segment, one ending in `/`, one with `*`, `?` or `[`) and none for an excluded item. [R1] [R5] [R6] [dod arm 3]
  - 6. Guard sweep in the attempt evidence: with each rule of R1 to R5 removed in turn (the `./` removal, each `not-expanded` condition, the `${` exclusion, the start and end of a reference string, the exclusion of references from mentions, each of the three card filters, the sort and the removal of repeats), at least one test of items 1 to 5 fails, named in a table of rule, test and result. [R1] [R2] [R3] [R4] [R5]
  - 7. `docs/ARCHITECTURE.md` holds the sentence of R7 with its four statements and no other sentence of the file changed (reviewer-verified against the diff); `tests/surface/module-map.test.ts` passes inside `npm run check:tree`. [R7] [dod arm 2]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Main at 94c90d9e. Relative imports end in `.ts` everywhere (`tests/surface/layers.test.ts` fails otherwise), so a reference resolves by a path join: the test files under `tests/` hold the string `'../../src/core/types.ts'` 122 times and `'../../src/loop/card-runner.ts'` 69 times. Of the 83 test files that read `docs/OPERATIONS.md`, 79 hold that path as text and 4 build it from segments (`tests/scenarios/extend-reason.test.ts:72` and three more), which R3 does not find and the non-goals name. `tests/surface/module-map.test.ts` requires every file under `src/` to be named in `docs/ARCHITECTURE.md`; the paragraph of `src/artifacts/` is line 26. `src/artifacts/` is an unranked unit of the layer rule and may import `src/core/types.ts`, as `card.ts` does."
forbid: [network, "a new package dependency"]
non_goals:
  - "the command that prints the lists (card T0-CARDS-IMPACT-CLI) and an export from `src/index.ts`"
  - "files that import the file through another module, a reference built at run time or split over lines, and a path a test builds from segments: none is listed"
  - "the expansion of a directory or a pattern, and any run of a test"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex. In the 7 days to 2026-11-29, 10 of 23 owner amendments had one cause, a test or a document sentence on main that pins what the card changes and that the card did not name (T1-GOAL-OWED, T0-HOOK-FAIL-CLOSED, T0-CARD-STATE-STORED, T0-RED-PATH-TEXT, T0-BOARD-SUPERSEDED and others), and the lessons of 2026-11-26 (T1-GOAL-OWED, T0-HOOK-FAIL-CLOSED) and 2026-11-28 (T0-BOARD-SUPERSEDED) each tell the card writer to grep the tests by hand. ai-sdlc checks the paths a task names when it is filed and selects the tests a change affects (`pipeline-cli/src/dor/gates/gate-3-references.ts:46-116`, `pipeline-cli/src/steps/verify-commands.ts:166-242` at 01dae642). The lists are candidates: the output of the command must never read as complete. Before the first R3, run every test file that reads `docs/ARCHITECTURE.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE, where a test pinned the end of a Module map paragraph)."
doc_sync: none
---

# T0-CARDS-IMPACT-CORE

## Deliverable
A pure function that tells a card writer which test files and which other open cards touch the files a card may change. It reads text through injected readers, so it has no I/O of its own; card T0-CARDS-IMPACT-CLI makes it a command.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/card-impact.test.ts
```
- Expected exit code: 0
