---
id: T0-TEXT-INVENTORY-FRAGMENTS
title: "`inventory.ts check` reads one inventory file per batch card under eval/text-ablation/inventory.d, and `inventory.ts join` writes them to inventory.csv"
status: merged
branch: T0-TEXT-INVENTORY-FRAGMENTS
worktree: D:\wt\AIDLC\T0-TEXT-INVENTORY-FRAGMENTS
plan_ref: plans/agent-text-audit.md#order-of-work
allow_paths:
  - eval/text-ablation/scripts/inventory.ts
  - tests/surface/text-inventory.test.ts
  - specs/tasks/T0-TEXT-INVENTORY-FRAGMENTS.md
dod_command: npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `inventory.ts check` shall read as a fragment each regular file directly in `inventory.d/` of the audit directory whose name is one character or more followed by `.csv`, in byte order of the name, and none when `inventory.d/` does not exist.
  - R2. `check` shall report one problem line that names the entry for each other entry of `inventory.d/`, and for each fragment that `parseCsv` does not parse or whose first record is not `INVENTORY_HEADER`.
  - R3. While `inventory.d/` holds a fragment, `check` shall report one problem line when `inventory.csv` holds a row.
  - R4. `check` shall report each breach of Validator rules 2, 4, 5 and 6 by a fragment row in one problem line that names the fragment, the file and the rule.
  - R5. `check` shall report one problem line for each fragment row whose `start` and `end` are not decimal safe integers with `0 <= start < end <= bytes`, where `bytes` is the size of the row's file at the base SHA.
  - R6. `check` shall report one problem line for each gap and for each overlap between neighbouring rows of one file in one fragment, and none because those rows start after offset 0 or end before the file's end.
  - R7. `check` shall report one problem line that names the file and both fragments for each file and each pair of fragments whose rows of that file overlap, however many of those rows overlap.
  - R8. `inventory.ts check --complete` shall report, besides the problems of `check`, one line for each fragment and one for each `files.csv` row with an empty `copy_of` and a group other than `record` that has no row in `inventory.csv`.
  - R9. When `check` is clean, the fragment rows tile each file they name and each file `--complete` requires has rows, `inventory.ts join` shall write the rows to `inventory.csv` by `files.csv` row and then `start`, delete `inventory.d/` and exit 0.
  - R10. When `check` reports a problem, the fragment rows of a file do not tile it, or a file `--complete` requires has no row, `inventory.ts join` shall print one line for each problem, exit 1 and change no file.
  - R11. When `inventory.d/` holds no fragment, `inventory.ts join` shall print one line that says so, exit 1 and change no file.
  - R12. The test of the committed data shall assert, in place of its bare-header assertion and with its other assertions kept, that `inventory.csv` starts with its header line and holds a row only when `inventory.d/` holds no fragment.
acceptance:
  - 1. `tests/surface/text-inventory.test.ts`, on a temporary audit directory with fixture `files.csv` rows and a fixture view, without git. No `inventory.d/` gives no problem, and a regular file `b.csv` with the header and no row gives none. An entry `notes.txt`, a directory `sub.csv`, a file named `.csv`, a fragment with another header, an empty fragment and a fragment with an unclosed quote each give one problem line that names the entry. RED before the functions exist. [R1] [R2] [dod arm 2]
  - 2. Same file. With one valid fragment, an `inventory.csv` that holds a row gives one problem line. The same `inventory.csv` with no fragment gives none from this rule. [R3] [dod arm 2]
  - 3. Same file. One invalid form of each of rules 2, 4, 5 and 6 in a fragment row gives one problem line that names the fragment, the file and the rule. [R4] [dod arm 2]
  - 4. Same file. A fragment row with `start` `1e2`, one with `start` after `end`, one with `start` equal to `end`, and one whose `end` is past the file's bytes each give one problem line. A row from 0 to the file's bytes gives none. [R5] [dod arm 2]
  - 5. Same file. In one fragment a gap between two rows of a file gives one line and an overlap gives one line. A row that ends at 3 before a row that starts at 3 gives none, and rows that cover bytes 2 to 4 of a 6-byte file give none. [R6] [dod arm 2]
  - 6. Same file. Two fragments in which two rows of one file overlap two rows of the other give one line that names the file and both fragments. Two fragments with adjacent spans of one file give none. [R7] [dod arm 2]
  - 7. Same file. `--complete` with one fragment gives a line for it. With no fragment, a `files.csv` row of group `doc` without rows gives one line, and a row of group `record` and a row with `copy_of` set give none. [R8] [dod arm 2]
  - 8. Same file. Join of two fragments that together tile two files, one file split across both fragments, one claim holding a comma, a quote and a line break - `inventory.csv` then holds the rows in `files.csv` order and then `start` with equal field values, `inventory.d/` is gone, and the rules of `check --complete` give no problem for the result. [R9] [dod arm 2]
  - 9. Same file. Join is refused with its problem lines and exit 1, and every file keeps its bytes, in four cases - a fragment row with an unknown class, fragments that leave the last bytes of a file uncovered, a file `--complete` requires with no row, and no fragment at all. [R10] [R11] [dod arm 2]
  - 10. Same file, the committed data read without git. `inventory.csv` starts with its header line and holds a row only when `inventory.d/` holds no fragment. Mutation in the attempt evidence - a scratch fragment beside a scratch row in `inventory.csv` makes this test fail, then both are removed. The other assertions of that test are unchanged (reviewer-verified against the diff). [R12] [dod arm 2]
  - 11. `node eval/text-ablation/scripts/inventory.ts check` exits 0 on the candidate tree, which holds no fragment. [R1] [dod arm 3]
  - 12. The typecheck is clean. [R1] [dod arm 1]
depends_on: [T1-TEXT-INVENTORY-FRAME]
budget: 280
tdd: true
forbid: [network, a change to an agent-facing file, a change under src/]
non_goals:
  - "any classification row, and the run of `join` on the real data"
  - "a check that a fragment covers the span the cut list of issue 912 assigned to its card; a gap between two batch cards shows at the join"
  - "recovery from an interrupted join or from an I/O error while reading or writing; the command stops with Node's error and `git checkout` restores the files"
  - "a CSV grammar other than that of the existing `parseCsv`"
  - "the miscounts of `segment` (issue 936)"
  - "a change of Validator rule 3 for the rows of `inventory.csv`"
hygiene: "Replaces one assertion of T1-TEXT-INVENTORY-FRAME acceptance 6, that `inventory.csv` equals the bare header (`tests/surface/text-inventory.test.ts:269`), with the assertion of R12. The bare header stays required while a fragment exists, and the join ends it by design. The owner chose one inventory file per batch card on 2026-12-09 in the session."
---

# T0-TEXT-INVENTORY-FRAGMENTS

## Deliverable
The inventory validator accepts one inventory file per classification batch card, so those cards change different files and can run in parallel lanes, and one command joins the files into `inventory.csv`. Plan: `plans/agent-text-audit.md`, Order of work.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check
```
- Expected exit code: 0
- Assertion: the typecheck is clean, the test file passes, and `check` prints no problem line.

## Why
`inventory.ts check` reads the single file `eval/text-ablation/inventory.csv` (`inventory.ts:423`). Every classification batch card of issue 912 would list that path, so `aidlc orch` would run about 55 cards one after another. A committed test also holds `inventory.csv` to the bare header (`tests/surface/text-inventory.test.ts:269`). The repository already uses one file per card for the changelog (`changelog.d/`).

## Validator rules this card adds
The rules continue the numbered list of section Validator of T1-TEXT-INVENTORY-FRAME. A problem line of these rules names its rule by number in the form of the existing lines.

8. A fragment is a regular file directly in `inventory.d/` of the audit directory whose name is one character or more followed by the literal `.csv`. The existing `parseCsv` parses it, and its first record equals `INVENTORY_HEADER`. Any other entry of `inventory.d/` is a problem.
9. While a fragment exists, `inventory.csv` holds no row. Fragments and joined rows never stand side by side.
10. Rules 2, 4, 5 and 6 hold for each fragment row.
11. `start` and `end` of a fragment row are decimal safe integers with `0 <= start < end <= bytes` of its file at the base SHA. A row covers the bytes from `start` up to and not including `end`, so a row that ends where the next starts does not overlap it. A row that breaks this rule takes no part in rules 12 and 13.
12. The rows of one file in one fragment, sorted by `start`, are contiguous. They need not start at 0 or end at the file's bytes.
13. No two fragments hold overlapping rows of one file. One problem line stands for one file and one pair of fragments, however many of their rows overlap.
14. With `--complete`: no fragment exists, and each `files.csv` row with an empty `copy_of` and a group other than `record` has rows in `inventory.csv`.

Rule 3 is unchanged. It holds for the rows of `inventory.csv`.

## Join
`join` changes no file unless all of these hold: `check` reports no problem, the fragment rows together pass rule 3 for each file they name, and each file that rule 14 requires has rows among them. It checks all three before it writes or deletes. Then it writes the header and the rows to `inventory.csv`, ordered by the row order of `files.csv` and then by `start`, with the existing `toCsv`, and deletes the fragments and `inventory.d/`.

## Use by the later cards
A batch card of issue 912 adds exactly one file, `eval/text-ablation/inventory.d/<its card id>.csv`. It covers whole files, or one contiguous span of a file that the cut list assigns to it. The last card of phase 1 runs `node eval/text-ablation/scripts/inventory.ts join`, and its DoD runs `check --complete`.

## Testability
The rules of this card are exported as functions that take the audit directory, the `files.csv` rows and a base view, in the way `inventoryProblems` takes a view. The test runs them on a temporary directory without git, and `check` passes the git view.
