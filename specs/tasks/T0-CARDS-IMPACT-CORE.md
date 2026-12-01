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

## PR summary
### What
A new pure function, `cardImpact`, lists for each file of a card's `allow_paths` the test files and open cards that touch it.

### Why / Intent
Card writers missed tests and documents on main that pin what a card changes. Those misses caused many owner amendments.

### How / Behaviour
Each item becomes an entry with a kind: `file`, `missing` or `not-expanded`. A `file` entry lists the test files with a relative `.ts` string that resolves to it, and the other test files that hold its path as text. Every entry lists the other todo cards that list the same path.

### System impact
No command uses the function yet; card T0-CARDS-IMPACT-CLI adds the command. The lists are candidates read from text, not an import graph.

### Security
The function reads only through three injected readers and writes nothing. It adds no input, secret, process or network call.

### Tests and review
`tests/surface/card-impact.test.ts` has 39 tests with readers in memory. A guard sweep loosened each rule in turn and saw a test fail. R3 reviews the candidate.

### Risk
Low. The module is new and nothing calls it outside its test.

### Ownership
The artifact chain (`src/artifacts/`).

### Docs
`docs/ARCHITECTURE.md`, Module map: one sentence at the end of the `src/artifacts/` paragraph.

## Attempt evidence
Windows, Node v22.23.1, base d9876ff9.

RED at 4bcd34f1 (the new test file on main's code, where the module does not exist): `node --test tests/surface/card-impact.test.ts` exit 1, `ERR_MODULE_NOT_FOUND: Cannot find module '...\src\artifacts\card-impact.ts'`. Raw summary:
```
not ok 1 - tests\\surface\\card-impact.test.ts
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 426.1907
```
Attempt 2, repair of R3 decision 1, F1 (`trailing-slash-erased`): the lexical rules of R1 read the item after the leading `./` was removed, so `./` became the empty path, a `file` or `missing` entry with a kind-reader call. RED at the attempt-1 code with the new test `the items ./ and .\ end in a slash before the leading ./ is removed, so they are not expanded and read nothing`: `node --test tests/surface/card-impact.test.ts` exit 1; the failure shows `'file'` for `'not-expanded'`, the mention `tests/a.test.ts`, and the calls `kind `, `text tests/a.test.ts`, `kind `. Raw summary:
```
not ok 4 - the items ./ and .\\ end in a slash before the leading ./ is removed, so they are not expanded and read nothing
# tests 39
# suites 0
# pass 38
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 494.1696
```
The repair (ac84264b) makes `lexicallyExcluded` read the item with backslashes as slashes and the leading `./` still there; `path` keeps the R1 reading. Input forms the repair hunks handle, each with its test:
- `./` and `.\`: not expanded, no kind or text call: the new test above.
- `src/lib/`, `src/*.ts`, `src/a?.ts`, `src/[ab].ts`, `/etc/a.ts`, `C:\src\a.ts`, `src/../a.ts`: not expanded: the Acceptance 1 tests of each.
- `.\src\b.ts` and `src/a.ts`: one kind call each with the path read as in R1: `the readers are called for the list once, ...`; `.\src\a.ts` read as `src/a.ts`: `backslashes read as slashes and one leading ./ is removed`.
- The lexical rules of other cards' items are not read (R4 compares paths only): `another card item .\src\a.ts matches src/a.ts`.

DoD at ac84264b, exit 0. Raw output lines (typecheck, then `npm run check:tree`, then arm 3):
```
> tsc -p tsconfig.test.json --noEmit
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 9556.9593
# tests 39
# suites 0
# pass 39
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 412.8257
```
`git diff --stat d9876ff9...ac84264b -- src tests docs`:
```
 docs/ARCHITECTURE.md              |   2 +-
 src/artifacts/card-impact.ts      |  75 ++++++++++++++++++++
 tests/surface/card-impact.test.ts | 143 ++++++++++++++++++++++++++++++++++++++
 3 files changed, 219 insertions(+), 1 deletion(-)
```
`git diff --stat 96b9b7cf ac84264b` (the repair):
```
 src/artifacts/card-impact.ts      | 16 +++++++++++-----
 tests/surface/card-impact.test.ts |  5 +++++
 2 files changed, 16 insertions(+), 5 deletions(-)
```
The 143 test lines hold the 39 cases acceptance items 1 to 5 name; `src/` changes 75 lines.

ARCHITECTURE readers (lesson of 2026-11-11): every test file under `tests/` that reads `docs/ARCHITECTURE.md`, run together at 2e10c071; the repair leaves `docs/` unchanged. Raw summary:
```
# tests 1091
# pass 1082
# fail 0
# skipped 9
(exit 0; the run kept only these four lines and any `not ok` line, of which there were none)
```

### Acceptance table
| Item | Proof | Result |
|---|---|---|
| 1 [R1] | `card-impact.test.ts`, the 11 tests under `Acceptance 1` (file, directory by reader, trailing `/`, `./` and `.\`, `*`, `?`, `[`, absolute, `..` segment, absent, `.\src\a.ts`) | pass (RED at 4bcd34f1; `./` RED in attempt 2) |
| 2 [R2] [R5] | the 12 tests under `Acceptance 2` | pass |
| 3 [R3] | the 4 tests under `Acceptance 3` | pass |
| 4 [R4] [R5] | the 6 tests under `Acceptance 4` | pass |
| 5 [R1] [R5] [R6] | the 6 tests under `Acceptance 5` (order and sort, a name listed twice, three throwing readers, the call record) | pass |
| 6 | guard sweep table below | every rule caught |
| 7 [R7] | `docs/ARCHITECTURE.md` diff: one sentence after `cover stages 1-3.`; `tests/surface/module-map.test.ts` inside `npm run check:tree` | pass (102/102) |
| 8 | DoD arms 1 and 2 | exit 0 |

### Guard sweep
At ac84264b, each rule loosened in `src/artifacts/card-impact.ts`, `node --test tests/surface/card-impact.test.ts` run, file restored (script output, verbatim):

| Rule loosened | Tests that failed | Result |
|---|---|---|
| R1 backslash read as slash | the items ./ and .\\ end in a slash before the leading ./ is removed, so they are not expanded and read nothing; backslashes read as slashes and one leading ./ is removed; another card item .\\src\\a.ts matches src/a.ts; the readers are called for the list once, one text per test file at most and one kind per item no lexical rule excludes | exit 1, # fail 4 |
| R1 one leading ./ removed | backslashes read as slashes and one leading ./ is removed; another card item .\\src\\a.ts matches src/a.ts; the readers are called for the list once, one text per test file at most and one kind per item no lexical rule excludes | exit 1, # fail 3 |
| R1 absolute | an absolute item is not expanded; the readers are called for the list once, one text per test file at most and one kind per item no lexical rule excludes | exit 1, # fail 2 |
| R1 .. segment | an item with a .. segment is not expanded, a name that starts with .. is not such a segment; the readers are called for the list once, one text per test file at most and one kind per item no lexical rule excludes | exit 1, # fail 2 |
| R1 ends in / | an item ending in a slash is not expanded; the items ./ and .\\ end in a slash before the leading ./ is removed, so they are not expanded and read nothing; cards is filled for missing and not-expanded entries, whose references and mentions are empty; the readers are called for the list once, one text per test file at most and one kind per item no lexical rule excludes | exit 1, # fail 4 |
| R1 holds * | an item holding * is not expanded; the readers are called for the list once, one text per test file at most and one kind per item no lexical rule excludes | exit 1, # fail 2 |
| R1 holds ? | an item holding ? is not expanded; the readers are called for the list once, one text per test file at most and one kind per item no lexical rule excludes | exit 1, # fail 2 |
| R1 holds [ | an item holding [ is not expanded; the readers are called for the list once, one text per test file at most and one kind per item no lexical rule excludes | exit 1, # fail 2 |
| R1 directory by reader | an item the reader reports as a directory is not expanded | exit 1, # fail 1 |
| R6 no kind call for a lexically excluded item | the items ./ and .\\ end in a slash before the leading ./ is removed, so they are not expanded and read nothing; the readers are called for the list once, one text per test file at most and one kind per item no lexical rule excludes | exit 1, # fail 2 |
| R1 lexical rules read the item before ./ removal (F1) | the items ./ and .\\ end in a slash before the leading ./ is removed, so they are not expanded and read nothing | exit 1, # fail 1 |
| R2 ${ exclusion | a string holding ${ is not a reference | exit 1, # fail 1 |
| R2 start ./ or ../ | a string that starts with neither ./ nor ../ is not a reference | exit 1, # fail 1 |
| R2 end .ts | a string ending in .tsx is not a reference | exit 1, # fail 1 |
| R2 one line (line breaks excluded) | a quote left open on one line does not take in a reference on the next line | exit 1, # fail 1 |
| R2/R3 test file name ends in .ts | a file under tests/ whose name does not end in .ts is neither a reference nor a mention; the readers are called for the list once, one text per test file at most and one kind per item no lexical rule excludes | exit 1, # fail 2 |
| R3 references excluded from mentions | a file that is a reference of a path is not also its mention; entries follow the card order and every list is sorted by code unit; a file the reader lists twice is listed once | exit 1, # fail 3 |
| R4 card itself excluded | the card itself is not listed | exit 1, # fail 1 |
| R4 status todo | a merged card is not listed | exit 1, # fail 1 |
| R4 no superseded_by | a card with superseded_by is not listed | exit 1, # fail 1 |
| R4 other card item read as in R1 | another card item .\\src\\a.ts matches src/a.ts | exit 1, # fail 1 |
| R5 sort | entries follow the card order and every list is sorted by code unit | exit 1, # fail 1 |
| R5 removal of repeats | a file the reader lists twice is listed once | exit 1, # fail 1 |
| R6 one text per file (cache) | the readers are called for the list once, one text per test file at most and one kind per item no lexical rule excludes | exit 1, # fail 1 |

A separate check `p.startsWith('/')` was removed before the sweep: `path.win32.isAbsolute` is true for any item that starts with `/`, so the two conditions could not be told apart (`equivalent:` no input separates them).
