---
id: T0-DOC-TABLE-CELLS
title: "GitHub shows each table row of the docs in full (issue 1654)"
status: merged
branch: T0-DOC-TABLE-CELLS
worktree: D:\wt\AIDLC\T0-DOC-TABLE-CELLS
allow_paths:
  - .claude/skills/aidlc-loop/release.md
  - templates/claude/skills/aidlc-loop/release.md
  - docs/OPERATIONS.md
  - tests/surface/doc-tables.test.ts
  - tests/surface/command-lines.test.ts
  - changelog.d/T0-DOC-TABLE-CELLS.md
  - specs/tasks/T0-DOC-TABLE-CELLS.md
dod_command: npm run typecheck && node --test tests/surface/doc-tables.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts tests/surface/templates.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In `README.md`, `CLAUDE.md`, `REVIEW.md` and the Markdown files under `docs/`, `templates/` and `.claude/`, the header and each row of a table shall have as many cells as its delimiter line, read by "The rule" below.
  - R2. A test shall read these files by "The rule" below. It shall fail for each header and each row with another number of cells, and name its file and line.
acceptance:
  - "1. tests/surface/doc-tables.test.ts :: `T0-DOC-TABLE-CELLS acceptance 1`: at least one made-up text for each sentence of The rule, with a table that is reported and one that is not where the sentence allows both, then the files of R1. [R1] [R2] [dod arm 2]"
  - "2. tests/surface/command-lines.test.ts :: `T1-SWEEP2-FLAGS acceptance 5` holds the row with the two escaped pipes. No other line of it changes. [R1] [dod arm 2]"
depends_on: []
budget: 65
tdd: true
sweep: "The test of acceptance 1, run on the files of R1 of ed00dfff, names the row of `production-gate` in docs/OPERATIONS.md and three lines in each copy of the skill file release.md, and no other line."
forbid:
  - "a change of the words of the row"
non_goals:
  - "how GitHub or CommonMark reads a text. The rule reads a rare form in another way, such as a table in a list item, in an HTML block or in indented code, or a row without a first pipe that starts with `#`, `- ` or `<!--`. The files of R1 hold no fault of that kind on a998dd29"
  - "the Markdown files under specs/, plans/, intent/ and changelog.d/"
doc_sync: "docs/OPERATIONS.md (R1)."
---

# T0-DOC-TABLE-CELLS

## Deliverable
The row of `production-gate` holds two pipes inside a code span. GitHub divides a table row at each pipe that is not escaped, also inside a code span, and hides the cells behind the last column. So a reader did not see what a repository without a goal has to do.

In both copies of the `aidlc-loop` skill file `release.md`, three lines of text stand right below a table. GitHub shows them as rows of it. An empty line repairs that.

## The rule
A closed rule on the text alone. Lines end at CRLF, LF or CR. Spaces and tabs at both ends of a line are taken off. The sentences apply in this order.
1. Behind any run of `>`, spaces and tabs, three or more backticks or tildes in a row open a fence. A later line with at least as many of the same character at that place closes it, whatever follows them. The lines of a fence, both markers included, are not read, and they end a table. Without a closing marker the fence goes on to the end of the file.
2. An empty line ends a table.
3. In a table, a line that starts with `- `, `#` or `<!--` ends it. Each other line is a row, which is checked.
4. Outside a table, a line of only `|`, `-`, `:`, `>`, spaces and tabs, with at least one `-` and one `|`, is a delimiter line when the line just before it was read and is not empty. That line is the header, which is checked.

A line has one cell more than it has pipes without a backslash right before them, after one such pipe at each end is taken off.

## Decisions
- The owner's delegation of 2026-12-28 lets Codex advise on pending answers. Codex and the orchestrator chose this rule on 2026-12-28, after two R3 decisions blocked with Markdown forms that no file holds. The requirement was worded for every Markdown text, and the test had become a parser of Markdown blocks.
- The rule finds on a998dd29 the same seven lines as before, and no line after the repair.

## RED
On the base, acceptance 1 fails and names `docs/OPERATIONS.md`, line 554, with 5 cells for 3 columns, and lines 15 to 17 of both copies of `release.md`, with 1 cell for 3 columns.

## PR text
`Closes #1654`.
