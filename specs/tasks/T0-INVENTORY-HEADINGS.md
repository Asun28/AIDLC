---
id: T0-INVENTORY-HEADINGS
title: "The inventory test looks up the heading of a row in one list, the level two to four headings of the guide outside a code block (issue 1499)"
status: todo
branch: T0-INVENTORY-HEADINGS
worktree: D:\wt\AIDLC\T0-INVENTORY-HEADINGS
allow_paths:
  - tests/surface/ops-archive-inventory.test.ts
  - specs/tasks/T0-INVENTORY-HEADINGS.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `heads` in `tests/surface/ops-archive-inventory.test.ts` shall hold the headings of level two to four of `docs/OPERATIONS.md`, as the Terms section defines a heading and its text.
  - R2. IF no heading of `heads` has the section name of an inventory row as its text, THEN `acceptance 2` and `T0-OPS-ARCHIVE-VERIFY acceptance 1` shall both fail.
  - R3. IF the section of the first such heading, as the Terms section defines it, does not hold a quoted passage of a `keep` row, THEN `acceptance 2` shall fail.
  - R4. The `From section` lines and the guide links shall still be checked against `headings`, which holds the headings of level one to six.
acceptance:
  - "1. tests/surface/ops-archive-inventory.test.ts :: `T0-INVENTORY-HEADINGS acceptance 1` (a copy of the inventory with the row `Demo`; accepted: `### Demo` with its passage, also with two spaces after `Demo`, and with `#### Part` and `# Other` before the passage; refused: both only in a code block with `##### Demo`, `# Demo` or an empty `### Demo` after it, and two `### Demo` with the passage in the second; `headings` holds the title) [R1] [R2] [R3] [R4] [dod arm 2]"
  - "2. The other nine tests of the file pass on the present guide, inventory and archive files. Only one assertion of them changes its list: `T0-OPS-ARCHIVE-VERIFY acceptance 1` reads the heading that `acceptance 2` found, no longer `headings`. Replaced code: the separate parse of `heads` and the parse of `headings`; one parse now gives both. [R1] [R2] [R4] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails a test of the file: the headings read with the code blocks; level one, or five and six, in `heads`; the lines of a code block removed, which moves the later line numbers; `T0-OPS-ARCHIVE-VERIFY acceptance 1` with `headings` or with no check; the passage looked up in the whole guide; `headings` with level two to four only; the spaces at the end of a heading kept in its text; the last of two headings with one name used; a section ended by a level one heading or by its first subsection. [R1] [R2] [R3] [R4]"
  - "4. Attempt evidence: with `##### Demo` in the guide, a `From section` line that names it and a README link to `#demo` pass, as before. [R4]"
depends_on: [T0-OPS-ARCHIVE-VERIFY]
budget: 49
tdd: true
sweep: "`heads` and what is derived from it (`end`, `rowHeads`) are read by `acceptance 2`, `acceptance 3`, `T0-OPS-ARCHIVE-QUOTA acceptance 2` and, new, `T0-OPS-ARCHIVE-VERIFY acceptance 1`; `headings` by `T0-OPS-ARCHIVE-VERIFY acceptance 3` and `acceptance 4`. No other file reads either."
forbid:
  - network
  - "a change to `docs/OPERATIONS.md`, the inventory or an archive file"
non_goals:
  - "other forms of a code block than that of the Terms section, as before: indented backticks, `~~~` lines and an opening line with no closing one hide no heading; the guide has none of them"
  - "a passage in a code block inside the section of its row: it counts, as before"
  - "a changelog line: only a test changes"
diagnosis:
  root_cause: "`acceptance 2` read a list with the headings in code blocks and `T0-OPS-ARCHIVE-VERIFY acceptance 1` a list with every level, so each check could find a different heading for the same row."
  same_class: "`acceptance 3` and `T0-OPS-ARCHIVE-QUOTA acceptance 2` read `heads` too: a `##` line in a code block of the guide no longer needs a row, ends a section or ends the index."
---

# T0-INVENTORY-HEADINGS

Issue: 1499

## Deliverable
Both checks of a row use the same heading. They refuse a row when no heading of level two to four outside a code block has its name, also when a heading of level one, five or six has it.

## Terms
- Code block: the lines of the guide from one that starts with three backticks to the next one that starts with three backticks, both included.
- Heading: a line outside a code block that starts with one to six `#`, one space and at least one more character. Its text is the rest of the line without the spaces at its end.
- Section: the lines from a heading of `heads` to the line before the next heading of `heads` with the same or a smaller level, or to the end of the guide. So its subsections belong to it, and a level one heading does not end it, as before.

Two cases of the earlier definition in T0-OPS-ARCHIVE-VERIFY:
- A row can now name a heading with spaces at its end, by its text without them. Before, `acceptance 2` refused it.
- A heading of spaces only has an empty text. As before, a test fails on a row, a `From section` line or a link that names it. As before, such a `##` section fails `acceptance 3` unless a row names one of its subsections.

## RED
On 5818f0ef acceptance 1 fails at its second guide, `### Demo` with the passage in a code block and `##### Demo` after it: both checks pass there. They also pass there with `# Demo`, and with a `### Demo` that does not hold the passage.

## Order
This card changes one test file and no doc, so it shares no file with the open cards of issues 1494 to 1498 and 1500.

## Attempt evidence
RED: commit 1d1d6cb9 holds the new test and the earlier code. `node --test tests/surface/ops-archive-inventory.test.ts` exits 1: 9 pass, acceptance 1 fails at its second guide, where both checks pass and two failures are expected.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-INVENTORY-HEADINGS acceptance 1` | pass: the three accepted and four refused guides, and the title in `headings` |
| 2 | the other nine tests in `node --test tests/surface/ops-archive-inventory.test.ts` | 10 tests, 10 pass; one parse gives `headings`, and `heads` filters it |
| 3 | each mutant alone in a copy of the repository, whole test file run | each of the 12 mutants fails a test, listed below |
| 4 | the item in a copy of the files, tests of the base and of the candidate run | a `From section "Demo"` line and a README link to `#demo` pass with `##### Demo` in the guide, on both |

Item 3 and the guard sweep. "New" is `T0-INVENTORY-HEADINGS acceptance 1`.

| Mutant | Fails |
|---|---|
| headings read with the code blocks | New |
| level one in `heads` | New, `T0-OPS-ARCHIVE-QUOTA acceptance 2` |
| levels five and six in `heads` | New |
| lines of a code block removed | New, `acceptance 2` |
| `T0-OPS-ARCHIVE-VERIFY acceptance 1` with `headings` | New |
| `T0-OPS-ARCHIVE-VERIFY acceptance 1` with no check | New |
| passage looked up in the whole guide | New |
| `headings` with level two to four only | New |
| spaces at the end of a heading kept, or one space only cut | New |
| last of two headings with one name used | New |
| section ended by a level one heading | New |
| section ended by its first subsection | New, `acceptance 2` |
| heading that starts inside a line (`^` removed) | `acceptance 2`, `acceptance 3` |
| heading with no text (`.*` for `.+`) | New |
| heading of seven `#` (`{1,7}`) | none: the limit of six is unchanged from the earlier parse of `headings`, and the guide has no such line |

Repairs after R3 decisions 1 to 3, all findings accepted. The results above are from the repaired test.

| Finding | Repair | Check |
|---|---|---|
| A linked inventory file could be written through | the test writes each file of the copy as a new file; `cpSync` is gone | by reading: Windows refused to create a symbolic link here, so the case was not run |
| A `### Demo` in the real guide, its rows, or a row that quotes one, breaks the test (decisions 1 to 3) | the copy uses no text of the real guide: its guide is written in the test, and its inventory keeps the real lines around the rows but holds only the two `Hooks` rows that `T0-OPS-ARCHIVE-VERIFY acceptance 1` needs and the row `Demo` | all ten tests pass with each of these in the real files: `### Demo` with `keep` rows, with a `moved` row, with `# Other`, and a `Hooks` row that quotes `### Demo` in a code block or as a heading; the last two failed before decision 3 |
| A second level one heading in the guide fails the test | the test asserts that `headings` holds the title | with `# Other` in the guide, all ten tests pass |
