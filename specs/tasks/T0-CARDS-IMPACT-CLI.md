---
id: T0-CARDS-IMPACT-CLI
title: "aidlc cards impact <id> prints the test files and the open cards that touch the files a card may change, as candidates and never as a complete list"
status: merged
branch: T0-CARDS-IMPACT-CLI
worktree: D:\wt\AIDLC\T0-CARDS-IMPACT-CLI
allow_paths:
  - src/cli/main.ts
  - tests/surface/cards-impact.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CARDS-IMPACT-CLI.md
  - specs/tasks/T0-CARDS-IMPACT-CLI.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/cards-impact.test.ts tests/surface/card-impact.test.ts tests/surface/cards-validate-one.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc cards impact <id>` shall hand the card of that id to `cardImpact` with the cards and the archived cards of the main checkout and with readers over the main checkout, or, with `--worktree`, with those of the checkout the command runs in, list the files under `tests/` through every directory below it without following a directory link, and exit 0 after a report whatever its lists hold.
  - R2. The JSON form shall hold `card` (the id), `checkout` (the absolute path of the checkout that was read), `complete` (always false), `testFiles` (the number of files under `tests/` whose name ends in `.ts`, 0 when the checkout has no `tests` directory) and `entries` (what `cardImpact` returns).
  - R3. The text form shall begin with the line `impact <id> in <checkout>: candidates read from the text of <n> test files, not a complete list`, followed for each entry by the line `<path> [<kind>]` and, for each of its lists that is not empty, by one line of two spaces, the list name, a space, the number of names, a colon, a space and the names joined by a comma and a space.
  - R4. When no card of the registry that was read has the id, the command shall exit 1 with the message `card <id> not found in <cardsDir>` that the other card commands give, and print no report.
  - R5. When a reader fails, as for a `tests` entry that is a file, the command shall exit 1 and print no report.
  - R6. `docs/OPERATIONS.md`, Setup section, shall hold a paragraph of its own that starts `Card impact (card T0-CARDS-IMPACT-CLI).`, directly after the paragraph that starts `Cards of a worktree (card T0-CARDS-VALIDATE-WORKTREE).`, which states (a) that `aidlc cards impact <id>` lists, for each literal file of the card's `allow_paths`, the test files with a relative `.ts` string that resolves to the file, the other test files that hold its path as text, and the other todo cards that list it, (b) that the lists are candidates read from text and are never complete, since a file reached through another module, a reference built at run time and a path built from segments are not found, (c) that a directory, a pattern and a file that does not exist yet are named with their kind and not searched, (d) that `--worktree` reads the cards and the tests of the checkout the command runs in, (e) that the command exits 0 after a report and 1 for an id no card has or a read that fails, and (f) that it runs no test and writes nothing.
  - R7. `changelog.d/T0-CARDS-IMPACT-CLI.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/surface/cards-impact.test.ts`, new file, through `runCliInProcess` in a temporary git repository with a linked worktree, one test per case. From the main checkout, for a card that lists a source file one test imports, a manual one test names and a file another todo card lists, the JSON holds the five keys of R2 with `complete` false and the three lists, and the `--no-json` output is the lines of R3 for the same report. RED on main, where `cards` has no `impact` command. [R1] [R2] [R3] [dod arm 3]
  - 2. Same file, one test per case. With `--worktree` from the worktree, `checkout` is the worktree root, a test file and a card edit that only the worktree has are in the report, and a test file that only the main checkout has is not; without the option from the worktree the report is that of the main checkout. RED on main. [R1] [R2] [dod arm 3]
  - 3. Same file, one test per case. An id no card has gives exit 1, the message of R4 on stderr and an empty stdout; with `--worktree`, the id of a card that only the main checkout has gives the same; a checkout whose `tests` entry is a file gives exit 1 and an empty stdout; a checkout with no `tests` entry gives exit 0, `testFiles` 0 and empty `references` and `mentions`; a `.ts` file two directories below `tests/` is counted in `testFiles` and can be a reference; a directory link under `tests/` (a junction on Windows) is not followed, so a `.ts` file reached only through it is not counted. RED on main. [R1] [R2] [R4] [R5] [dod arm 3]
  - 4. Same file. `git status --porcelain` of each checkout prints after every call of items 1 to 3 what it printed before it. [R1] [dod arm 3]
  - 5. `tests/surface/card-impact.test.ts`, `tests/surface/cards-validate-one.test.ts` and `tests/infra/cli-inprocess.test.ts` pass with no line changed. [R1] [dod arm 3]
  - 6. `docs/OPERATIONS.md` holds the paragraph of R6 with its six statements and no other sentence of the file changed (reviewer-verified against the diff), and the changelog fragment holds its one line. [R6] [R7] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-CARDS-IMPACT-CORE, T0-CARDS-VALIDATE-WORKTREE]
budget: 220
size_exception: "Owner, in session 2026-12-02 (ruling 1A): approved at the size Codex estimated before intake (about 220: about 160 test lines for the output, checkout and failure cases plus about 60 implementation and docs lines); the source-card cap is 150."
tdd: true
sweep: "Main at a993da0a (refreshed before intake). The `cards` group (`src/cli/main.ts:1081`) has `validate` and `project`; `validate` picks the checkout at `:1089` and loads its registry at `:1090`, which `impact` reuses; `cardMissing` (`:232`) gives the message `card <id> not found in <cardsDir>` and `fail` (`:135`) prints `aidlc: <message>` on stderr and exits 1. `cardImpact(card, registry.cards.map((p) => p.card), readers)` (`src/artifacts/card-impact.ts:57`) comes from card T0-CARDS-IMPACT-CORE (merged, PR 721) and the `--worktree` reading of a checkout from card T0-CARDS-VALIDATE-WORKTREE (merged, PR 726), whose OPERATIONS paragraph (`docs/OPERATIONS.md:91`) is the anchor of R6. The import of `src/artifacts/card-impact.ts` adds one module to the CLI start: the `cli.start` journey of `npm run bench` counts about 261 modules on main with the source entry (262 with this import; not run before intake, since the bench writes files) against `max(254 * 1.05, 254 + 10)` = 266.7 (`bench/ratchet.ts:69`), and CI runs that check. This card adds no file under `src/`, so the start file-call count (at its ceiling of 138 on main) does not move."
forbid: [network, "a new package dependency"]
non_goals:
  - "test files outside `tests/`, files that are not TypeScript, and the `hooks.testPathPatterns` of the configuration"
  - "the card drift section (card T0-CARD-DRIFT-REPORT) and the planner text that names the command (card T0-CARDS-IMPACT-WRITERS)"
  - "the command lists of `CLAUDE.md`, `templates/CLAUDE.aidlc.md` and `README.md`"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex; evidence in card T0-CARDS-IMPACT-CORE. The output must never read as complete: `complete` is false and the first text line says so. Before the first R3, run every test file that reads `docs/OPERATIONS.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE). One test per case an item asks a RED for (lesson of 2026-11-29, T0-HOOK-STDIN-EOF)."
doc_sync: none
---

# T0-CARDS-IMPACT-CLI

## Deliverable
`aidlc cards impact <id>` shows a card writer, once the draft card file is in the registry that is read and before the card runs, which test files refer to or name the files the card may change and which other open cards list them. It does by command the search of the tests that the lessons of 2026-11-26 and 2026-11-28 ask the card writer to make by hand.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/cards-impact.test.ts tests/surface/card-impact.test.ts tests/surface/cards-validate-one.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
