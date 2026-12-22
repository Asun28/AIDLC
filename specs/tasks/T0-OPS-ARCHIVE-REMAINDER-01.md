---
id: T0-OPS-ARCHIVE-REMAINDER-01
title: "docs/archive/operations-loop-history.md keeps the comparisons with past behaviour and the superseded card lineage of T0 bugfix and Goal writes, docs/OPERATIONS.md states those rules without them and indexes the file (issue 1342, archive card 6, part 1 of 2)"
status: todo
branch: T0-OPS-ARCHIVE-REMAINDER-01
worktree: D:\wt\AIDLC\T0-OPS-ARCHIVE-REMAINDER-01
allow_paths:
  - docs/OPERATIONS.md
  - docs/archive/operations-loop-history.md
  - docs/archive/operations-inventory.md
  - tests/scenarios/merge-unconfirmed.test.ts
  - tests/infra/dod-shell.test.ts
  - specs/tasks/T0-OPS-ARCHIVE-REMAINDER-01.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/infra/dod-shell.test.ts tests/surface/loop-evidence-docs.test.ts tests/scenarios/review-no-run.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For each of T0 bugfix and Goal writes, `docs/archive/operations-loop-history.md` shall hold one line ``From section "<section>" of `docs/OPERATIONS.md` at <commit>`` and, after it, one item per Design table row of that section: its card, then its text as the guide at `<commit>` states it.
  - R2. `docs/OPERATIONS.md` shall state each paragraph of the Design table without its moved text, as the table's column "The guide then states" gives.
  - R3. The archive index of `docs/OPERATIONS.md` shall hold one list item that links `archive/operations-loop-history.md`, with one reading condition.
  - R4. The inventory shall mark the four rows of the Design table `moved: loop`, with every other row's disposition unchanged.
  - R5. Each test that the Design table names as a pin shall check the guide for its paragraph without the moved text and the archive for the archived text.
acceptance:
  - 1. `tests/surface/ops-archive-inventory.test.ts` test `acceptance 2` passes with the four rows at `moved: loop`. [R1] [R4] [dod arm 2]
  - 2. Inventory test `T0-OPS-ARCHIVE-QUOTA acceptance 2` passes with the Loop history item in the index. [R3] [dod arm 2]
  - 3. The two tests of the RED section pass. [R1] [R2] [R5] [dod arm 2]
  - 4. `tests/surface/loop-evidence-docs.test.ts` and `tests/scenarios/review-no-run.test.ts` pass, unchanged. [R2] [dod arm 2]
  - 5. RED on the base with the test change alone: the two tests of the RED section fail at the assertions it names, not at module load. Attempt evidence holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R2] [R5]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4] [R5]
  - 7. Attempt evidence holds `wc -c -l` of the guide on the base and at the candidate, and the output that shows `git show <commit>:docs/OPERATIONS.md` holds each archived text whole. [R1]
  - 8. Reviewer-verified against the diff: the guide keeps every sentence of the four paragraphs that the Design table does not move or rewrite. No other guide sentence, executable test, test name or file outside `allow_paths` changes. [R2] [R5]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OPS-ARCHIVE-HOOKS-2]
budget: 44
tdd: true
sweep: "On b8e09d4c with the prototypes of cards T0-OPS-ARCHIVE-INVENTORY, -INVENTORY-2, -QUOTA, -SETUP, -HOOKS and -HOOKS-2: all 88 files of the reader command pass on the prototype of both parts (readers-run.txt). A search of every file of tests/ for each 24-character window of the four changed guide lines (windows.mjs) found two pins, merge-unconfirmed and dod-shell; its third hit is a test name in ship.test.ts. A 40-character window search of the whole changed lines (line-readers.mjs) gave the DoD's two other readers. A marker sweep of Running a goal, Goal writes and Ship gates (sweep6.mjs) found no historical passage outside the rows."
forbid:
  - network
  - "a change to any file under src/"
  - "a change to an executable test, or to a test name that docs/reliability/test-audit.json lists"
non_goals:
  - "the three Ship gates move rows: card T0-OPS-ARCHIVE-REMAINDER-01-2 moves them"
  - "the review move rows, the Pre-review row \"which no pattern matched before that card\" included: card T0-OPS-ARCHIVE-REMAINDER-02 moves them"
  - "the Running a goal keep row and the sentences of the four paragraphs that state current behaviour with \"as before\", such as \"the DoD inherits the loop's environment as before\""
  - "the three sentences the inventory has no row for, in Pre-review (R2) and Hooks (Design): card T0-OPS-ARCHIVE-VERIFY decides them"
  - "a changelog fragment: the card moves documentation and changes no behaviour"
hygiene: "Prototype on b8e09d4c plus the prototypes of cards 1 to 5: 40 lines outside the card file (guide 9, archive 13, inventory 8, merge-unconfirmed test 5, dod-shell test 5). Budget 44 is about 110% of 40."
doc_sync: "docs/OPERATIONS.md: the card moves a before-and-now frame, two comparisons with past behaviour and a superseded card lineage out of T0 bugfix and Goal writes and adds a Loop item to the archive index; the new file docs/archive/operations-loop-history.md keeps them. docs/ARCHITECTURE.md and README.md name no changed text."
---

# T0-OPS-ARCHIVE-REMAINDER-01

Issue: 1342

## Deliverable
`docs/OPERATIONS.md` states the four rules of the inventory's loop move rows without their history. `docs/archive/operations-loop-history.md` keeps that history as the guide stated it, each item after its card. The archive index links the new file.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A13.txt`) is the decision under the owner's delegation: READY, a series of cards, no size exception. This card is part 1 of item 5 of its series, `T0-OPS-ARCHIVE-REMAINDER-01`. Card T0-OPS-ARCHIVE-INVENTORY-2 forecast about 54 lines for the seven loop and ship move rows, with a split into loop and ship if over. The prototype of all seven rows has 62 lines; with 35 to 45 lines of run records that can pass 99. So this card moves the four loop rows, and card T0-OPS-ARCHIVE-REMAINDER-01-2 moves the three ship rows.

## Design
Each row of this table moves one text of one paragraph:

| Section | Paragraph opens | Text that moves | The guide then states | Card of the archive item | Tests that read it |
|---|---|---|---|---|---|
| T0 bugfix | "A ship is `merged` only on its adapter's merge contract" | the frame "Every exit-0 receipt that was read as merged before is now either `merged` or `merge-unconfirmed`, and every receipt that was read as a failure keeps its failure class (card T0-EXIT-ZERO-NOT-MERGED-3):" | "On an exit 0 (card T0-EXIT-ZERO-NOT-MERGED-3)," then the rest of the sentence, unchanged | Card T0-EXIT-ZERO-NOT-MERGED-3 | `merge-unconfirmed` pins the sentence |
| T0 bugfix | "DoD virtualenv (card T0-DOD-VENV, issue 450)" | the sentence "A worker whose DoD passed with the repository's virtualenv active and a loop-run DoD that used the system `python` no longer disagree on the interpreter." | the sentences before and after it, joined | Card T0-DOD-VENV, issue 450 | `loop-evidence-docs` and `review-no-run` read the paragraph, not the sentence |
| T0 bugfix | "DoD shell on the scaffold ship path" | the clause ", replaces T0-DOD-SCAFFOLD-SHELL-3, which replaced T0-DOD-SCAFFOLD-SHELL-2 and T0-DOD-SCAFFOLD-SHELL" | "DoD shell on the scaffold ship path (card T0-DOD-SCAFFOLD-SHELL-4, issue 348)." | Card T0-DOD-SCAFFOLD-SHELL-4, issue 348 | `dod-shell` pins the paragraph |
| Goal writes | "Card T0-STORE-RENAME-RETRY (issue 619)" | the sentence "On POSIX a lasting `EACCES` or `EPERM` on a rename now fails after 2 s, not at once." | the paragraph up to "get `LOCKED`." | Card T0-STORE-RENAME-RETRY, issue 619 | none |

The archived text of a row is its moved sentence. For a moved frame or clause it is the whole sentence that held it, as card T0-OPS-ARCHIVE-QUOTA did. The frame only compares the rule with the code before card T0-EXIT-ZERO-NOT-MERGED-3. The list after its colon keeps every exit-0 case of the merge contract in `classifyShipOutput` (`src/delivery/ship.ts`). Each of the three superseded cards names its successor in `superseded_by`. `RENAME_RETRY_MS` (`src/state/store.ts`) bounds the retry with no platform check, as the sentences before the POSIX sentence state.

The archive file has a title and one line on what it holds. Then, for each section in guide order, it has the `From section` line of R1 and that section's items in the table's order. The inventory test asks each moved row's own heading, so the file has two `From section` lines. An item is `- <card>: "<archived text>"`, where `<card>` is the table's card cell: the card whose PR added that text to the guide. `<commit>` is 8 hex digits of the card's base, a revision that holds the four texts. The text is that of the prototype (`proto.diff`).

The index item follows the Hook item: `- [Loop history](archive/operations-loop-history.md): read it when you need the past behaviour or the superseded cards behind a T0 bugfix or Goal writes rule.`

The four rows that quote "Every exit-0 receipt that was read as merged before is now", "no longer disagree on the interpreter", "replaces T0-DOD-SCAFFOLD-SHELL-3, which replaced" and "now fails after 2 s, not at once" change from `move: loop` to `moved: loop`, by the Series rule of card T0-OPS-ARCHIVE-INVENTORY. Every other row and the inventory text stay. The inventory test needs no change.

The test change, names unchanged:
- `tests/scenarios/merge-unconfirmed.test.ts`, "T0-EXIT-ZERO-NOT-MERGED acceptance 5: docs/OPERATIONS.md, docs/ARCHITECTURE.md and CHANGELOG.md Unreleased state the rule [R4]": the second entry of `OPERATIONS_SENTENCES` is the guide's new sentence. A constant `ARCHIVED_SENTENCE` holds the moved sentence, and the test checks the archive for it after the guide check.
- `tests/infra/dod-shell.test.ts`, "OPERATIONS.md: each sentence of the DoD shell paragraph, its place, and the mutants sentence after the platform-shell sentence": the first entry of `OPS` is the guide's new sentence. A constant `LINEAGE` holds the moved sentence, and the test checks the archive for it after its other checks.

No executable test changes. `tests/surface/prose.test.ts` caps the Sessions section only, and this card does not change it. Gaps: the inventory has no row for three sentences, and none is in T0 bugfix, Goal writes or Ship gates. They are "A hold set by such a ship left its request in `retry-after`" (Pre-review (R2), pinned by `tests/scenarios/t0-flow.test.ts`), "Under `tsc` a hook could load a module emptied for its rewrite" (Hooks, pinned by `tests/infra/build-atomic.test.ts`) and "a scan of 429 lease files cost 72 to 88 ms" (Hooks, no pin). Card T0-OPS-ARCHIVE-VERIFY decides them. The lane runs the reader command and `aidlc cards impact T0-OPS-ARCHIVE-REMAINDER-01` on its base and reads each new reader.

## RED
The RED commit changes the two test files only, on a base where card T0-OPS-ARCHIVE-HOOKS-2 has merged. Each file loads, since each test reads the archive after its guide assertion. The merge-unconfirmed test fails at `docs/OPERATIONS.md states: On an exit 0 (card T0-EXIT-ZERO-NOT-MERGED-3), ...`. The dod-shell test fails at `OPERATIONS.md holds once: DoD shell on the scaffold ship path (card T0-DOD-SCAFFOLD-SHELL-4, issue 348).` The inventory tests pass on the base, since no loop row says `moved:` yet; the mutants prove their checks. No stand-in is needed.

## Mutants
Each is applied alone to the prototype.

| Id | Change | Fails |
|---|---|---|
| L1 | the guide keeps the before-and-now sentence | merge-unconfirmed, acceptance 2 |
| L2 | the archive leaves out the before-and-now item | merge-unconfirmed, acceptance 2 |
| L3 | the archive cuts the before-and-now item at its colon | merge-unconfirmed |
| L4 | the guide keeps the virtualenv sentence | acceptance 2 |
| L5 | the archive leaves out the virtualenv item | acceptance 2 |
| L6 | the guide keeps the card lineage | dod-shell, acceptance 2 |
| L7 | the archive leaves out the card lineage item | dod-shell, acceptance 2 |
| L8 | the DoD shell parenthesis names no issue 348 | dod-shell |
| L9 | the guide keeps the POSIX sentence | acceptance 2 |
| L10 | the archive leaves out the POSIX item | acceptance 2 |
| L11 | the `From section` line names "T0 Bugfix" | acceptance 2 |
| L12 | the Goal writes `From section` line names `HEAD` | acceptance 2 |
| L13 | the before-and-now row says `move: loop` | acceptance 2 |
| L14 | the virtualenv row says `moved: hook` | acceptance 2 |
| L15 | the Goal writes row says `moved: setup` | acceptance 2 |
| L16 | a Ship gates row says `moved: ship` | acceptance 2, at the read of the missing ship history file |
| L17 | the Running a goal keep row says `moved: loop` | acceptance 2 |
| L18 | no Loop index item | T0-OPS-ARCHIVE-QUOTA acceptance 2 |
| L19 | the Loop index item without its reading condition | T0-OPS-ARCHIVE-QUOTA acceptance 2 |

## Size
The guide on b8e09d4c has 535,219 bytes and 1,159 lines. With the prototypes of cards 1 to 5 it has 532,956 bytes and 1,164 lines. With this card's prototype it has 532,621 bytes and 1,165 lines. The moves and the rewrite take out 494 bytes, and the index item adds 159.

The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 40 lines outside this file, which leaves 59 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/infra/dod-shell.test.ts tests/surface/loop-evidence-docs.test.ts tests/scenarios/review-no-run.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass. On the base with the test change alone, the tests of the RED section fail at its assertions.

## Draft evidence
In `_local/orch-2026-12-19/issue-1342/card6/`, on b8e09d4c plus the prototypes of cards 1 to 5: `red.txt` (`red-tests.diff` is the RED change), `green.txt`, `dod.txt`, `mutants.txt` (run by `mutants6.mjs`), `proto.diff`, `numstat-1.txt`, `size.txt`, `held.txt` (by `held6.mjs`), `readers.txt`, `readers-run.txt`, `windows-loop.txt` (by `windows.mjs`), `line-readers.txt` (by `line-readers.mjs`), `sweep6.txt` (by `sweep6.mjs`), `impact.txt`, `validate.txt`, and the Codex round `prompt-1.md` and `answer-1.txt` (AGREE; its optional notes are applied).

## PR summary
### What
Three T0 bugfix paragraphs and one Goal writes paragraph lose their history. A new loop history file keeps the four moved texts.
### Why / Intent
Issue 1342 moves history out of `docs/OPERATIONS.md`. This card is part 1 of the loop and ship moves.
### How / Behaviour
One frame, one clause and two sentences leave four paragraphs. The four inventory rows say `moved: loop`, and the index links the new file.
### System impact
Documentation only. No file under `src/` changes, and no executable test changes.
### Security
Not applicable: no code, input or secret changes.
### Tests and review
Two doc pins read the new guide text and the archive. The inventory tests check the rows and the index.
### Risk
Low. The guide keeps every current rule of the four paragraphs.
### Ownership
The aidlc maintainers own the guide and the archive.
### Docs
`docs/OPERATIONS.md`, `docs/archive/operations-inventory.md` and `docs/archive/operations-loop-history.md`.

## Attempt evidence
RED 9916bb1e, the two test files only (complete TAP: `_local/lanes/T0-OPS-ARCHIVE-REMAINDER-01/red.tap`):
- `not ok 28 - T0-EXIT-ZERO-NOT-MERGED acceptance 5: docs/OPERATIONS.md, docs/ARCHITECTURE.md and CHANGELOG.md Unreleased state the rule [R4]`: `` error: 'docs/OPERATIONS.md states: On an exit 0 (card T0-EXIT-ZERO-NOT-MERGED-3), `[SAGA-DONE]` beside a failure marker, a failure sentinel without `[SAGA-FAIL]`, and a merge word (MERGED, 合并, `merged_pr=`) beside `[SAGA-FAIL]` are all `merge-unconfirmed`, since the words only route a receipt to verification, while an exit 0 that reports `[SAGA-FAIL]` with no merge word or `[SAGA-DONE]` keeps its failure class, or stays `unclassified`.' ``
- `not ok 1 - OPERATIONS.md: each sentence of the DoD shell paragraph, its place, and the mutants sentence after the platform-shell sentence`: `error: |-`, then `OPERATIONS.md holds once: DoD shell on the scaffold ship path (card T0-DOD-SCAFFOLD-SHELL-4, issue 348).`

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3, 4 | DoD: typecheck and the five test files | exit 0; check:tree 481 pass; 53 tests, 53 pass, 0 fail |
| 5 | RED lines above | fail at the named assertions, after module load |
| 6 | `mutants6.mjs <worktree> loop` on the candidate | L1 to L19 each fail the tests the Mutants table names; the unmutated candidate exits 0 |
| 7 | sizes and `held6.mjs` below | pass |
| 8 | Reviewer reads the diff | for R3 |
| 9 | `npm run typecheck` (check:tree included) | exit 0 |

Item 7: `wc -c -l docs/OPERATIONS.md` on a clean tree: base 99c38f35 `1181 543048`; candidate `1182 542713`. `held6.mjs` reads `git show 99c38f35:docs/OPERATIONS.md` (543048 bytes), the commit of both `From section` lines, and finds each item whole there and absent from the candidate guide:
- Card T0-EXIT-ZERO-NOT-MERGED-3: held true, candidate false, 559 chars
- Card T0-DOD-VENV, issue 450: held true, candidate false, 153 chars
- Card T0-DOD-SCAFFOLD-SHELL-4, issue 348: held true, candidate false, 178 chars
- Card T0-STORE-RENAME-RETRY, issue 619: held true, candidate false, 84 chars

Guard sweep: the card adds two archive assertions; mutants L2, L3 and L7 remove or cut each archived text and fail them.

Repair 1 (R3 decision 2, archive-wrong-base): both `From section` lines name the card base 99c38f35, not the prototype revision b8e09d4c; `held6.mjs` finds each item whole there.
