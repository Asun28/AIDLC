---
id: T0-TEXT-SEGMENT-NESTED
title: "`segment` of the text audit counts indented quote markers, setext underlines after a quote and fences in list items by their container"
status: merged
branch: T0-TEXT-SEGMENT-NESTED
worktree: D:\wt\AIDLC\T0-TEXT-SEGMENT-NESTED
plan_ref: plans/agent-text-audit.md#order-of-work
allow_paths:
  - eval/text-ablation/scripts/inventory.ts
  - tests/surface/text-inventory.test.ts
  - changelog.d/T0-TEXT-SEGMENT-NESTED.md
  - specs/tasks/T0-TEXT-SEGMENT-NESTED.md
dod_command: npm run typecheck && node --test tests/surface/text-inventory.test.ts tests/surface/changelog-fragments.test.ts && node eval/text-ablation/scripts/inventory.ts check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a line holds four or more spaces before a `>`, at the root or after the markers of a quote, `segment` shall read that `>` as text of the line, not as a quote marker.
  - R2. When a line of only `=` or only `-` follows a quoted paragraph at a lower quote depth, `segment` shall not read it as the setext underline of that paragraph.
  - R3. When a list marker is followed by a fence on the same line, `segment` shall count the fenced block as one unit through its closing fence.
  - R4. When a fence opens inside the content of a list item, `segment` shall end the fenced block at the first non-blank line indented less than that content, and a fence indented less than the content is not in the item.
  - R5. The doc comment of `segment` shall state (a) that the count of a nested construct no test fixture names is approximate and (b) that the count sizes batches only.
  - R6. `node eval/text-ablation/scripts/inventory.ts check` shall exit 0 with `eval/text-ablation/files.csv` unchanged.
  - R7. `changelog.d/T0-TEXT-SEGMENT-NESTED.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/text-inventory.test.ts`. `'    > First.\n    > Second.\n'` and `'>     > First.\n>     > Second.\n'` each give 1 unit. RED on main (2, 2). [R1] [dod arm 2]
  - 2. Same file. `'> First. Second.\n===\n'` gives 2 (RED on main, 0). `'> First. Second.\n---\n'` gives 2 and `'Title\n===\nBody.\n'` gives 1, so a thematic break and a root setext heading keep their count. [R2] [dod arm 2]
  - 3. Same file. `'- ~~~\n  code. More.\n  ~~~\nAfter.\n'` and `` '1. ```\n   code. More.\n   ```\nAfter.\n' `` each give 2. RED on main (3, 3). [R3] [dod arm 2]
  - 4. Same file. `'- Item.\n  ~~~\n  code\nOutside. More.\n'` gives 4 and `'- ~~~\n  code\nOutside. More.\n'` gives 3 (RED on main, 2 and 2). `` '- Item.\n```\ncode\n```\nAfter.\n' `` gives 3, so a fence at column 0 after an item keeps its count. `'- Item.\n   ~~~\n  code. More.\n  ~~~\nAfter.\n'` gives 3: the item's content indentation (2), not the fence's (3), ends the block. `'- Item.\n ~~~\ncode. More.\n~~~\nAfter.\n'` gives 3: a fence indented less than the content is outside the item. `'- ~~~\n  code\n  ~~~\n  ~~~\n  code\nOutside. More.\n'` gives 4: a fence on the marker line opens the item, so a second fence in it ends with the item. [R3] [R4] [dod arm 2]
  - 5. Same file. Every fixture of the `segment` tests of T1-TEXT-INVENTORY-FRAME passes with its line unchanged (reviewer-verified against the diff). [R1] [R2] [R3] [R4] [dod arm 2]
  - 6. `inventory.ts check` exits 0. `files.csv` is outside `allow_paths`, so arm 3 proves that the new `segment` gives every whole-file `units` value of `files.csv` at the audit base. Arm 3 does not prove a count of a part of a file. Span check (reviewer-verified against a run pasted in the attempt evidence): `segment` of bytes 0 to 6663 and of bytes 6663 to 11657 of `CLAUDE.md` at 183f90d4 gives 49 and 53, the `units` of T1-TEXT-CLASSIFY-01 and -02. [R6] [dod arm 3]
  - 7. Doc comment (reviewer-verified against the diff): it makes statements (a) and (b) of R5. [R5]
  - 8. `tests/surface/changelog-fragments.test.ts` passes, and the line states the deliverable (reviewer-verified). [R7] [dod arm 2]
  - 9. The typecheck is clean. [R1] [dod arm 1]
depends_on: []
budget: 65
tdd: true
sweep: "Main d9aa0ae6. Findings F8 (`blockquote-markup-miscount`, two forms) and F9 (`list-container-fence-loss`, two forms) of T1-TEXT-INVENTORY-FRAME R3 decision 4 (candidate dfcbaf7c), deferred to issue 936 by the owner on 2026-12-09. Their fixtures, as R3 gave them, are acceptance items 1, 3 and 4. R3's form `'> First.\\n===\\nAfter.\\n'` gives 1 under section Segment, not 2: CommonMark reads `===` and `After.` as lazy continuation, and `. ===` ends no sentence. Item 2 uses a form whose count R2 changes. A prototype of R1 to R4 (13 added and deleted lines of inventory.ts, `_local/T0-TEXT-SEGMENT-NESTED-consensus/proto-3.diff`) passes every fixture of items 1 to 5. Its `discover` at base 183f90d4 equals the committed `files.csv` byte for byte: 0 rows changed. It gives 49 and 53 for the two `CLAUDE.md` spans. A scan of the 914 counted files at the base found no list-marker fence, no `>` after four spaces and no `=` or `-` underline after a quote line."
forbid: [network, a change to an agent-facing file, a change under src/, a change to eval/text-ablation/files.csv]
non_goals:
  - "a CommonMark parser or any new dependency (the second option of issue 936)"
  - "constructs that no finding names, such as HTML blocks, link reference definitions, nested lists with mixed indentation and quotes inside list items; R5 states that their count is approximate"
  - "a change to `files.csv`, `STATE.md`, `inventory.csv`, `inventory.d/` or any T1-TEXT-CLASSIFY card"
  - "a check that compares classification rows with `units`"
hygiene: "If the lane's change moves any `units` value at the base, arm 3 fails and the card stops: `files.csv` is outside `allow_paths`. Do not widen `allow_paths`; report the moved rows as a follow-up for the owner, because the cut of the T1-TEXT-CLASSIFY batches rests on them."
---

# T0-TEXT-SEGMENT-NESTED

## Deliverable
`segment` in `eval/text-ablation/scripts/inventory.ts` counts four nested Markdown forms by their container, and its doc comment states that other nested forms are approximate. From issue 936.

## Context
`segment` strips `>` after any indentation (`inventory.ts:140`). It treats an unquoted underline after a quote as a setext underline (`:194`). It matches a fence before it removes a list marker, and a fence opened in a list item outlives the item (`:181`, `:188`). Issue 936 offers two options: state the count as approximate, or use a CommonMark parser. This card fixes the four forms R3 named and states the rest as approximate. No new dependency is added.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-inventory.test.ts tests/surface/changelog-fragments.test.ts && node eval/text-ablation/scripts/inventory.ts check
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass, every earlier test passes, and `check` prints no problem line.
- RED on main d9aa0ae6 with the draft tests of items 1 to 4 added and `inventory.ts` unchanged: 4 of 26 tests fail, `check` not reached, exit 1 (`_local/T0-TEXT-SEGMENT-NESTED-consensus/red-main.txt`). BUILD records its own RED receipt.

## Batch cards
T1-TEXT-CLASSIFY-01 to 10 read `files.csv` through `inventory.ts check` (their DoD arm 3). Rule 1 of `check` compares `files.csv` with a fresh `discover` at the audit base. This card keeps `files.csv` out of `allow_paths`, so its own arm 3 holds only when no whole-file `units` value moves. The prototype moved none. Batches 01 and 02 split `CLAUDE.md` at byte 6663 and quote a count for each part (49, 53). Whole-file equality does not prove those, so acceptance 6 adds a span check; the prototype gives 49 and 53. Every other batch row covers a whole file. The batch cards' `units`, `Rows (est.)` and DoDs therefore stay valid, whatever the merge order. The two sets of `allow_paths` are disjoint, so the cards can run in parallel. A batch lane that syncs its base after this card merges gets the new `inventory.ts` and the same `files.csv`.

## Budget
| Part | Lines |
|---|---|
| `inventory.ts`: R1 to R4 (prototype) | 13 |
| `inventory.ts`: R5 doc comment | 3 |
| `text-inventory.test.ts`: four tests | 16 |
| Changelog fragment | 1 |
| Margin | 17 |

Total 50: the prototype diff (13 lines of `inventory.ts`) and the draft tests (14 lines, 16 with the three fixtures Codex added) plus the doc comment and the changelog line, with a margin for the lane's own form of the fixes.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| RED at 7725f4fd (base f4368ee7) | the four new tests with `inventory.ts` unchanged | 4 fail: (2, 2), (0, 2, 1), (3, 3), (2, 2, 3, 3, 3, 3) |
| 1 | acceptance 1 test | pass |
| 2 | acceptance 2 test | pass |
| 3 | acceptance 3 test | pass |
| 4 | acceptance 4 test, with one added row: a blank line inside a list fence does not end it | pass |
| 5 | every T1-TEXT-INVENTORY-FRAME `segment` fixture, lines unchanged | pass |
| 6 | `inventory.ts check` exit 0, `files.csv` unchanged; span check of `CLAUDE.md` at 183f90d4, bytes 0-6663 and 6663-11657 | exit 0; 49 and 53 |
| 7 | doc comment of `segment` states (a) and (b) | in the diff |
| 8 | changelog-fragments test | pass |
| 9 | typecheck | clean |
| Guard `^ {0,3}>` loosened to `^\s*>` and to `^ {0,4}>` | acceptance 1 fails |
| Guard `!lazy` on the setext underline removed | acceptance 2 fails |
| Fence matched after the list marker, mutated to the whole line | acceptance 3 and 4 fail |
| Block end at the content indentation, mutated to the fence's indentation | acceptance 4 fails |
| Fence indented less than content is outside the item: `>= content` loosened to `>= 0` and `> content` | acceptance 4 fails |
| Block end `< indent` loosened to `<= indent` | acceptance 3, 4 and FRAME acceptance 4 fail |
| Blank line skip `inner.line.trim() &&` removed | acceptance 4 (blank-line row) fails |
| `content` set on a list item line removed; `list` not set by a marker fence | acceptance 4 fails |
| R3 decision 1 repair (stale list container): `list` cleared by a fence below the content, removed | acceptance 4 (R3 row 1) fails |
| R3 decision 1 repair: `list` cleared when a dedent ends an item fence, removed | acceptance 4 (R3 row 2) fails |
| R3 decision 2 repair: a heading, thematic break, table or dedented paragraph below the item content ends the list; its `startsBlock` clause removed, or `< content` mutated to `< 1` | acceptance 4 (R3 decision 2 rows) fails |
| Decision 2 repair: `line.trim()` clause removed | acceptance 4 (two blank lines row) fails; FRAME acceptance 4 fails when the whole guard is reduced to `line.trim()` |
| Decision 2 repair: table clause removed, or `>= content` mutated to `> content` | acceptance 4 (table rows) fails |
| Span check after each repair | 49 and 53 |
| RED for R3 decision 3 (F1, F3) at ea1b5296 | acceptance 4 with the three R3 rows added, `inventory.ts` unchanged | fails: 5, 3, 2 against 3, 2, 4 |
| Decision 3 repair, input forms: a table body row below the item content (F1); a tab before item content or a fence (F3); a tab after a list marker, on a fence line and on an item line | acceptance 4 rows 16 to 20 | pass |
| Decision 3 repair: row guard `list &&= ind(row.line) >= content` removed, or `>=` mutated to `>` | acceptance 4 fails |
| Decision 3 repair: `col` tab width mutated to 1 column, or to a fixed +4 | acceptance 4 fails |
| Decision 3 repair: `ind` mutated to count spaces only | acceptance 4 fails |
| Decision 3 repair: marker width `col(marker)` mutated to `marker.length`, on a fence line and on an item line | acceptance 4 fails |
| Budget | 57 lines outside the card file (budget 65, amended 2026-12-09); three one-assert tests written on one line each |

## PR summary

### What
`segment` of the text audit now counts four nested Markdown forms by their container. Its doc comment states that other nested forms are approximate.

### Why / Intent
R3 of T1-TEXT-INVENTORY-FRAME found these miscounts (issue 936). A CommonMark parser was the option not taken: it adds a dependency for a count that only sizes batches.

### How / Behaviour
A `>` after four or more spaces is text. An underline after a quoted lazy line is no setext underline. A fence after a list marker opens an item, and a fence in an item ends at the first non-blank line indented less than the item content. Indentation is measured in columns, and a tab moves to the next multiple of 4.

### System impact
The batch cards T1-TEXT-CLASSIFY keep their `units`, because `inventory.ts check` still passes with `files.csv` unchanged.
CLI/API/state compatibility: Not applicable: no interface change.
Performance and resource lifetime: Not applicable: no new resource.
Concurrency and locking: Not applicable: no lock.

### Security
Permissions and trust boundaries: Not applicable: an eval script run by hand.
Untrusted input: Markdown text only; the new regexes have no nested quantifiers.
Secrets and personal data: Not applicable: none handled.
Dependency changes: Not applicable: none.

### Tests and review
Four new tests in `tests/surface/text-inventory.test.ts` hold the fixtures of acceptance 1 to 4. Every earlier fixture passes unchanged.
Failure cases: each added guard was loosened in turn, and a test failed each time.
Evidence and verification limits: the DoD passed on Windows, Node 22. The full suite runs in CI only.

### Risk
Low: the change is in an eval script and moves no committed count.
Failure and detection: a moved count fails `inventory.ts check` with a problem line.
Rollback and state recovery: revert the commit; no state is left.

### Ownership
Card T0-TEXT-SEGMENT-NESTED, goal g-20261208222938-134d7d, issue 936.

### Docs
Not applicable: the doc comment of `segment` and the changelog fragment carry the change.
