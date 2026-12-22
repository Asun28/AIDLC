---
id: T0-MARKDOWN-CONTAINER-PREFIX
title: "`markdownContainers` reads the list items and block quotes of Markdown lines in order and gives each line its text after the container prefixes (issue 1418, part 1 of 2)"
status: todo
branch: T0-MARKDOWN-CONTAINER-PREFIX
worktree: D:\wt\AIDLC\T0-MARKDOWN-CONTAINER-PREFIX
allow_paths:
  - src/artifacts/markdown-containers.ts
  - tests/infra/markdown-containers.test.ts
  - tests/surface/export-importers.test.ts
  - docs/ARCHITECTURE.md
  - specs/tasks/T0-MARKDOWN-CONTAINER-PREFIX.md
dod_command: npm run typecheck && node --test tests/infra/markdown-containers.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The reader shall expand each tab of a line to the next multiple of four columns, counted from the line start, before it reads the line.
  - R2. The reader shall read as a block quote marker up to three spaces, then `>`, then one space when one follows.
  - R3. The reader shall read as a list marker up to three spaces, then `-`, `+`, `*` or one to nine digits and `.` or `)`, then spaces or the line end, unless the text is a thematic break.
  - R4. The width of a list item shall be its marker indentation, marker and padding, with the padding counted as one column when no text follows the marker or more than four spaces precede the text.
  - R5. A line shall continue a block quote WHEN its text starts with a block quote marker, and a list item WHEN its text is blank (spaces only) or starts with the item's width in spaces.
  - R6. WHEN a line does not continue an open container, the reader shall end that container and each container inside it.
  - R7. Unless R8 applies, the reader shall open a block quote or list item for each marker that starts the rest of the line after the containers it continues, outermost first.
  - R8. WHEN `literal` is set and the line continued every open container, the reader shall open no container.
  - R9. `markdownContainers()` shall return a reader `(bare: string, literal: boolean)` whose result holds `content`, the line after each prefix it read, and `continued`, true when the line continued every container open before it.
  - R10. The module map of `docs/ARCHITECTURE.md` shall state that `markdown-containers.ts` (a) reads the list items and block quotes of Markdown lines in order; (b) gives each line its text after the container prefixes; (c) is pure.
acceptance:
  - 1. `tests/infra/markdown-containers.test.ts` test `T0-MARKDOWN-CONTAINER-PREFIX acceptance 1` passes. It covers tab stops after a list marker, in an indentation and after `>`; zero to three and four spaces before a marker; one, four and five spaces of padding; an empty item; each bullet and both ordered delimiters; ten digits and no space after a marker; thematic breaks alone and in an item. [R1] [R2] [R3] [R4] [R9] [dod arm 2]
  - 2. The same file's test `T0-MARKDOWN-CONTAINER-PREFIX acceptance 2` passes. It covers nested items that end inner first; the parent content column after the child ends (issue 1418, decision 2 item 5); nested quotes; a blank line that ends a quote; an item in a quote; a quote in an item; a sibling item. [R5] [R6] [R7] [R9] [dod arm 2]
  - 3. The same file's test `T0-MARKDOWN-CONTAINER-PREFIX acceptance 3` passes. In an item, a literal marker line, blank line and indented line open nothing; at the top level a literal `>` or `-` line opens nothing; a literal line that ends a quote opens an item. [R8] [R9] [dod arm 2]
  - 4. Attempt evidence: on the RED commit, with a stand-in `markdownContainers` that returns each line unchanged and `continued: true`, tests 1 to 3 fail at their first `deepEqual`, not at load. [R1] [R5] [R8]
  - 5. Attempt evidence: each mutant P1 to P22 of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4] [R5] [R6] [R7] [R8] [R9]
  - 6. Reviewer-verified against the diff: no existing `src/` line changes, so `lineKinds` and its callers are unchanged. `tests/surface/export-importers.test.ts` gains one `TEST_ONLY` entry for `markdownContainers` with a reason that names issue 1418, and no other line. [R9]
  - 7. Reviewer-verified against the diff: `docs/ARCHITECTURE.md` changes only the `src/artifacts/` paragraph, by one sentence that meets R10. [R10]
  - 8. The typecheck is clean, `check:tree` included, with `module-map.test.ts` and `export-importers.test.ts`. [R10] [dod arm 1]
depends_on: [T0-CARD-SIZE-ADVISORY]
budget: 108
tdd: true
forbid: [network]
non_goals:
  - "a caller: `lineKinds` and its callers stay as they are; T0-MARKDOWN-CONTAINER-FENCES connects them"
  - "lazy continuation lines (CommonMark 0.31.2, sections 5.1 and 5.2): a line that does not continue a container ends it, like any other line"
  - "the paragraph rules of list items: an ordered list that starts at a number other than 1, or an empty item, opens an item after a paragraph line too; an empty item followed by a blank line stays open"
  - "leaf blocks: fenced code (the caller sets `literal`), indented code, HTML blocks, setext headings, link reference definitions and tables are not read"
  - "a Markdown parser package or other dependency"
  - "a changelog fragment: no behaviour of aidlc changes; the fragment of T0-MARKDOWN-CONTAINER-FENCES records the change"
hygiene: "Prototype: 98 changed lines outside the card file. Each mutant P1 to P22 fails the test it names."
doc_sync: "docs/ARCHITECTURE.md module map (R10), which module-map.test.ts checks. docs/OPERATIONS.md and README.md stay: no command, output or rule changes."
---

# T0-MARKDOWN-CONTAINER-PREFIX

Issue: 1418 (follow-up of issue 1387), part 1 of 2.

## Deliverable
`src/artifacts/markdown-containers.ts` exports `markdownContainers()`, a reader of Markdown lines in order. For each line it returns the text after the prefixes of its list items and block quotes, and whether the line continued every container open before it.

## Decision
Codex's solution is the decision under the owner's standing delegation: `_local/orch-2026-12-19/solutions/answer-W3.txt`, section `#1418`, READY, card 1 of 2. It keeps the streaming `lineKinds()` and adds no parser dependency: the callers need physical lines and their raw bytes. T0-MARKDOWN-CONTAINER-FENCES connects the reader to `lineKinds`. The reader has no caller here, so `export-importers.test.ts` lists it as test-only until then. A new `src/` comment cites issue 1418 and names no card id.

## RED
The RED commit holds the three tests and the stand-in of acceptance 4. Each test fails at its first row, not at load.

## Mutants
Each is applied alone to `src/artifacts/markdown-containers.ts`; the column names the failing acceptance test.

| Id | Change | Fails |
|---|---|---|
| P1 | a tab is four spaces, no tab stop | 1 |
| P2 | four spaces before a quote marker | 1 |
| P3 | a quote marker takes no space | 1, 2, 3 |
| P4 | four spaces before a list marker | 1 |
| P5 | any number of digits | 1 |
| P6 | no space after a list marker | 1 |
| P7 | no `)` delimiter | 1 |
| P8 | no `+` bullet | 1 |
| P9 | a thematic break opens items | 1 |
| P10 | no five-space padding rule | 1 |
| P11 | the padding rule from four spaces | 1 |
| P12 | the padding rule from six spaces | 1 |
| P13 | no empty-item rule | 1 |
| P14 | a blank line ends a list item | 1, 2, 3 |
| P15 | one space continues any item | 1, 2 |
| P16 | a container not continued is skipped; inner ones still read | 2 |
| P17 | containers not continued stay open | 2 |
| P18 | `literal` ignored | 3 |
| P19 | a literal line opens nothing, continued or not | 3 |
| P20 | the item width leaves out the marker indentation | 1 |
| P21 | a blank line continues a block quote | 2 |
| P22 | `continued` is always true | 1, 2, 3 |

## Size
IF the card PR, run records included, exceeds 155 changed lines by `git diff --numstat` THEN the lane stops before ship and reports.

## Attempt evidence
RED commit 78b5f706 (stand-in returns each line unchanged, `continued: true`); `node --test tests/infra/markdown-containers.test.ts` exits 1, each test at its first `deepEqual` row:
- `not ok 1 - T0-MARKDOWN-CONTAINER-PREFIX acceptance 1: tab stops, marker indentation, list padding, list markers and thematic breaks [R1] [R2] [R3] [R4] [R9]`; first error line `a tab after a marker and in an indentation goes to the next multiple of four columns`
- `not ok 2 - T0-MARKDOWN-CONTAINER-PREFIX acceptance 2: nested items and quotes keep each ancestor content column; a line ends the first container it does not continue and every one inside it [R5] [R6] [R7] [R9]`; first error line `nested items, then the inner one ends, then the outer one`
- `not ok 3 - T0-MARKDOWN-CONTAINER-PREFIX acceptance 3: a literal line that continues every container opens none; one that does not opens them [R8] [R9]`; first error line `in an item: a marker, a blank line, an indented line`

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-MARKDOWN-CONTAINER-PREFIX acceptance 1` | pass |
| 2 | `T0-MARKDOWN-CONTAINER-PREFIX acceptance 2` | pass |
| 3 | `T0-MARKDOWN-CONTAINER-PREFIX acceptance 3` | pass |
| 4 | RED run above; the rows added later fail the same way against the stand-in | fail at row 1 of each test, not at load |
| 5 | P1 to P22, each alone, by a script that restores the file (P1 on the new tab line) | 22 of 22 fail each test the Mutants table names |
| 6 | `git diff 25a36828 -- src tests/surface`: one new src file, one `TEST_ONLY` line | reviewer |
| 7 | `docs/ARCHITECTURE.md`: one sentence in the `src/artifacts/` paragraph | reviewer |
| 8 | `npm run typecheck`, `module-map.test.ts`, `export-importers.test.ts` | pass |

Guard sweep, each loosened alone: `(?: +\|$)` to `(?: +)`, a quote marker taking any spaces, no `*` bullet and no `.` delimiter fail test 1. A thematic break of two marks and one with text after it survived, so test 1 gained the row `two marks, or three marks and text, are no thematic break`; both now fail it. One or two spaces dropped from either marker indentation and a tab counted in UTF-16 units fail test 1. Equivalent: `BREAK` with any indentation, because `ITEM` already refuses four spaces; `BREAK` without `_`, because `_` opens no item; the tab pattern without `y`, which gives the same text but rescans the text after the last tab from each of its characters.

R3 decision 1 (block): the rows for one and two spaces before a list and a quote marker and for a supplementary-plane character before a tab were added. Against the decision 1 candidate, `not ok 1 - T0-MARKDOWN-CONTAINER-PREFIX acceptance 1: tab stops, marker indentation, list padding, list markers and thematic breaks [R1] [R2] [R3] [R4] [R9]`, first error line `a character outside the Basic Multilingual Plane takes one column before a tab`. The tab width now counts code points. Advisory: the performance claim below is corrected.

## PR summary
### What
Adds `markdownContainers()`, a reader of Markdown lines in order. For each line it gives the text after its list item and block quote prefixes, and whether the line continued every open container. Nothing calls it yet.
### Why / Intent
Issue 1418, part 1 of 2: `lineKinds` misses fences inside list items and block quotes. The fence card connects this reader to `lineKinds`. A Markdown parser package was not taken: the callers need physical lines and their raw bytes.
### How / Behaviour
Tabs go to four-column stops, counted in code points. Each open container is continued by its marker (quote) or by its width in spaces or a blank line (item); the first one not continued ends with those inside it. The rest of the line then opens quotes and items, unless the caller marks it literal and it continued every container.
### System impact
CLI/API/state compatibility: Not applicable: a new export with no caller; no command, option, record or output changes.
Performance and resource lifetime: tab expansion is linear; a line that opens k items is scanned up to k times for a thematic break. The reader holds one array of open containers.
Concurrency and locking: Not applicable: a pure function with no shared state.
### Security
Permissions and trust boundaries: Not applicable: no file, process or network access.
Untrusted input: Markdown line text; the regular expressions are anchored and bounded.
Secrets and personal data: Not applicable: no output beyond the returned text.
Dependency changes: Not applicable: none added.
### Tests and review
`tests/infra/markdown-containers.test.ts` holds acceptance 1 to 3. `export-importers.test.ts` lists the reader as test-only until the fence card.
Failure cases: four-space indentation, ten digits, no space after a marker, thematic breaks, literal lines and containers that end.
Evidence and verification limits: the DoD passed on Windows; 22 named mutants fail. CI runs the full suite and the build.
### Risk
Low: no caller reads the new module.
Failure and detection: a wrong container reading shows only after the fence card, in its tests.
Rollback and state recovery: revert the commit; no state is written.
### Ownership
Card T0-MARKDOWN-CONTAINER-PREFIX, goal g-20261222000257-327359, issue 1418 (stays open until the fence card merges).
### Docs
`docs/ARCHITECTURE.md` module map names `markdown-containers.ts`.
