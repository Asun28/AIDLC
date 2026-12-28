---
id: T0-DOC-TABLE-CELLS
title: "GitHub shows each table row of the docs in full (issue 1654)"
status: todo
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
  - R1. Every table row of `README.md`, `CLAUDE.md`, `REVIEW.md` and the Markdown files under `docs/`, `templates/` and `.claude/` shall have as many cells as the header of its table. An escaped pipe divides no cell.
  - R2. A test shall fail for a row with another number of cells and name its file and line.
acceptance:
  - "1. tests/surface/doc-tables.test.ts :: `T0-DOC-TABLE-CELLS acceptance 1`: ten made-up texts (a pipe in a cell, too few cells, no pipes at the ends, no first pipe, a header with another number of cells, fences of two lengths and kinds, text right below a table, a cell that starts as a tag does, blocks that end a table, no table), then the files of R1. [R1] [R2] [dod arm 2]"
  - "2. tests/surface/command-lines.test.ts :: `T1-SWEEP2-FLAGS acceptance 5` holds the row with the two escaped pipes. No other line of it changes. [R1] [dod arm 2]"
depends_on: []
budget: 65
tdd: true
sweep: "The test of acceptance 1, run on the files of R1 of ed00dfff, names the row of `production-gate` in docs/OPERATIONS.md and three lines in each copy of the skill file release.md, and no other line."
forbid:
  - "a change of the words of the row"
non_goals:
  - "the Markdown files under specs/, plans/, intent/ and changelog.d/"
doc_sync: "docs/OPERATIONS.md (R1)."
---

# T0-DOC-TABLE-CELLS

## Deliverable
The row of `production-gate` holds two pipes inside a code span. GitHub divides a table row at each pipe that is not escaped, also inside a code span, and hides the cells behind the last column. So a reader did not see what a repository without a goal has to do.

In both copies of the `aidlc-loop` skill file `release.md`, three lines of text stand right below a table. GitHub shows them as rows of it. An empty line repairs that.

## RED
On the base, acceptance 1 fails and names `docs/OPERATIONS.md`, line 554, with 5 cells for 3 columns, and lines 15 to 17 of both copies of `release.md`, with 1 cell for 3 columns.

## PR text
`Closes #1654`.
