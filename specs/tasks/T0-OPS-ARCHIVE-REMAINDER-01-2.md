---
id: T0-OPS-ARCHIVE-REMAINDER-01-2
title: "docs/archive/operations-ship-history.md keeps two past incidents and an obsolete statement of Ship gates, docs/OPERATIONS.md states those rules without them and indexes the file (issue 1342, archive card 6, part 2 of 2)"
status: todo
branch: T0-OPS-ARCHIVE-REMAINDER-01-2
worktree: D:\wt\AIDLC\T0-OPS-ARCHIVE-REMAINDER-01-2
allow_paths:
  - docs/OPERATIONS.md
  - docs/archive/operations-ship-history.md
  - docs/archive/operations-inventory.md
  - specs/tasks/T0-OPS-ARCHIVE-REMAINDER-01-2.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/t0-flow.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/archive/operations-ship-history.md` shall hold one line ``From section "Ship gates (GitHub ship path)" of `docs/OPERATIONS.md` at <commit>`` and, after it, one list item per Design table row: the row's card, then its archived text as the guide at `<commit>` states it.
  - R2. `docs/OPERATIONS.md` shall state each paragraph of the Design table without its moved text, as the table's column "The guide then states" gives.
  - R3. The archive index of `docs/OPERATIONS.md` shall hold one list item that links `archive/operations-ship-history.md`, with one reading condition.
  - R4. The inventory shall mark the three Ship gates rows of the Design table `moved: ship`, leaving no row marked `move: ship`.
acceptance:
  - 1. `tests/surface/ops-archive-inventory.test.ts` test `acceptance 2` passes with the three rows at `moved: ship`. [R1] [R4] [dod arm 2]
  - 2. Inventory test `T0-OPS-ARCHIVE-QUOTA acceptance 2` passes with the Ship history item in the index. [R3] [dod arm 2]
  - 3. `tests/infra/github-ship.test.ts`, `tests/infra/github-ship-merge-refused.test.ts`, `tests/scenarios/base-sync-review.test.ts`, `tests/scenarios/dispute-running-attempt.test.ts` and `tests/scenarios/t0-flow.test.ts` pass, unchanged. [R2] [dod arm 2]
  - 4. RED on the base with the inventory rows and the stand-in of the RED section: `acceptance 2` and `T0-OPS-ARCHIVE-QUOTA acceptance 2` fail at the assertions it names, not at module load. Attempt evidence holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R1] [R3] [R4]
  - 5. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4]
  - 6. Attempt evidence holds `wc -c -l` of the guide on the base and at the candidate, and the output that shows `git show <commit>:docs/OPERATIONS.md` holds the three archived texts whole. [R1]
  - 7. Reviewer-verified against the diff: the guide keeps every sentence of the three paragraphs that the Design table does not move or rewrite, the instruction "scan a closure commit with gitleaks before pushing it" included. No test, no other guide sentence and no file outside `allow_paths` changes. [R2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OPS-ARCHIVE-REMAINDER-01]
budget: 25
tdd: true
sweep: "On b8e09d4c with the prototypes of cards 1 to 5 and of card T0-OPS-ARCHIVE-REMAINDER-01: all 88 files of the reader command pass on the prototype of both parts (readers-run.txt). A search of every file of tests/ for each 24-character window of the three changed guide lines (windows.mjs) found no pin; its one hit is kept base-sync text in a github-ship literal. The five tests of the DoD after the inventory test hold kept text of the base-sync paragraph (line-readers.mjs). A marker sweep of Ship gates (sweep6.mjs) found no historical passage outside the rows."
forbid:
  - network
  - "a change to any file under src/ or tests/"
non_goals:
  - "the four loop move rows and the Loop index item: card T0-OPS-ARCHIVE-REMAINDER-01"
  - "the sentences of the three paragraphs that state current behaviour with \"as before\", such as \"When the last call allowed fails, the ship ends as before with the output of that call\""
  - "a test change: no test reads the changed text (sweep)"
  - "a changelog fragment: the card moves documentation and changes no behaviour"
hygiene: "Prototype on b8e09d4c plus the prototypes of cards 1 to 5 and of card T0-OPS-ARCHIVE-REMAINDER-01: 22 lines outside the card file (guide 7, archive 9, inventory 6). Budget 25 is about 110% of 22."
doc_sync: "docs/OPERATIONS.md: the card moves two past incidents and an obsolete statement out of Ship gates and adds a Ship item to the archive index; the new file docs/archive/operations-ship-history.md keeps them. docs/ARCHITECTURE.md and README.md name no changed text."
---

# T0-OPS-ARCHIVE-REMAINDER-01-2

Issue: 1342

## Deliverable
`docs/OPERATIONS.md` states the three Ship gates rules of the inventory's ship move rows without their history. `docs/archive/operations-ship-history.md` keeps that history as the guide stated it, each item after its card. The archive index links the new file.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A13.txt`) is the decision under the owner's delegation: READY, a series of cards, no size exception. This card is part 2 of item 5 of its series, `T0-OPS-ARCHIVE-REMAINDER-01`. Card T0-OPS-ARCHIVE-INVENTORY-2 forecast a split of that item into loop and ship if its prototype passed 54 lines. The prototype of all seven rows has 62 lines. So card T0-OPS-ARCHIVE-REMAINDER-01 moves the four loop rows, and this card moves the three ship rows. The guide keeps the current rule of each paragraph.

## Design
Each row of this table moves one text of one paragraph of Ship gates (GitHub ship path):

| Paragraph opens | Text that moves | The guide then states | Card of the archive item |
|---|---|---|---|
| "A finding of the history scan that is verified not to be a secret" | the clause ", which is how that line was merged with the scan red" | "A closure commit reaches `main` by a direct push, outside the required checks: scan a closure commit with gitleaks before pushing it." | Card T0-GITLEAKS-LESSON-FP |
| "Base sync (cards T0-SHIP-BASE-SYNC and T0-SHIP-BASE-SYNC-2)" | the sentence "Before this sync a branch that conflicted with its base became a PR GitHub ran no `pull_request` workflow on, and the CI gate timed out after `ciTimeoutMs` into STOP/ci (PR #15)." | the sentences before and after it, joined | Card T0-SHIP-BASE-SYNC-2 |
| "Draft pull requests (card T1-SHIP-PUBLISH)" | the sentence "Nothing calls `publish` until card T1-SHIP-PUBLISH-WIRE." | the paragraph up to "never thrown." | Card T1-SHIP-PUBLISH |

The archived text of a row is its moved sentence. For a moved clause it is the whole sentence that held it, as card T0-OPS-ARCHIVE-QUOTA did. The next paragraph of the guide, "Publish at the R3 request (card T1-SHIP-PUBLISH-WIRE)", states that `aidlc review r3` calls `publish` (`src/loop/card-formal-review.ts`). So the moved publish sentence is obsolete.

The archive file has a title, one line on what it holds, the `From section` line of R1, and the three items in the table's order. An item is `- <card>: "<archived text>"`, where `<card>` is the table's card cell: the card whose PR added that text to the guide. `<commit>` is 8 hex digits of the card's base, a revision that holds the three texts. The text is that of the prototype (`proto-2.diff`).

The index item follows the Loop item: `- [Ship history](archive/operations-ship-history.md): read it when you need the past incident or statement behind a Ship gates rule.`

The three rows that quote "which is how that line was merged with the scan red", "Before this sync a branch that conflicted" and "Nothing calls `publish` until card T1-SHIP-PUBLISH-WIRE." change from `move: ship` to `moved: ship`, by the Series rule of card T0-OPS-ARCHIVE-INVENTORY. Every other row and the inventory text stay. No test changes: no test reads the changed text (sweep). `tests/surface/prose.test.ts` caps the Sessions section only, and this card does not change it. The lane runs the reader command and `aidlc cards impact T0-OPS-ARCHIVE-REMAINDER-01-2` on its base and reads each new reader.

## RED
The RED commit runs on a base where card T0-OPS-ARCHIVE-REMAINDER-01 has merged. It changes the three inventory rows. As a stand-in, it adds `docs/archive/operations-ship-history.md` with its title line only. Without the stand-in, `acceptance 2` stops at the read of the missing file (ENOENT), not at an assertion. With it, `acceptance 2` fails at `moved: ship: no line From section "Ship gates (GitHub ship path)" of ...`. `T0-OPS-ARCHIVE-QUOTA acceptance 2` fails at `one link to each history file, and only to files that exist`.

## Mutants
Each is applied alone to the prototype.

| Id | Change | Fails |
|---|---|---|
| S1 | the guide keeps the scan-red clause | acceptance 2 |
| S2 | the archive leaves out the closure item | acceptance 2 |
| S3 | the guide keeps the PR #15 sentence | acceptance 2 |
| S4 | the archive leaves out the PR #15 item | acceptance 2 |
| S5 | the guide keeps the publish sentence | acceptance 2 |
| S6 | the archive leaves out the publish item | acceptance 2 |
| S7 | the `From section` line names "Ship gates" | acceptance 2 |
| S8 | the `From section` line names `HEAD` | acceptance 2 |
| S9 | the PR #15 row says `move: ship` | acceptance 2 |
| S10 | the publish row says `moved: loop` | acceptance 2 |
| S11 | the Upgrading keep row says `moved: ship` | acceptance 2 |
| S12 | no Ship index item | T0-OPS-ARCHIVE-QUOTA acceptance 2 |
| S13 | the Ship index item without its reading condition | T0-OPS-ARCHIVE-QUOTA acceptance 2 |

## Size
The guide on b8e09d4c has 535,219 bytes and 1,159 lines. With the prototypes of cards 1 to 5 and of card T0-OPS-ARCHIVE-REMAINDER-01 it has 532,621 bytes and 1,165 lines. With this card's prototype it has 532,465 bytes and 1,166 lines. The moves take out 289 bytes, and the index item adds 133.

The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 22 lines outside this file, which leaves 77 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/t0-flow.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass. On the base with the rows and the stand-in, the tests of the RED section fail at its assertions.

## Draft evidence
In `_local/orch-2026-12-19/issue-1342/card6/`, on b8e09d4c plus the prototypes of cards 1 to 5 and of card T0-OPS-ARCHIVE-REMAINDER-01: `red-2.txt` (`red-2.diff` is the RED change; `red-2-no-standin.txt` is the rows alone), `green-2.txt`, `dod-2.txt`, `mutants-2.txt` (run by `mutants6.mjs`), `proto-2.diff`, `numstat-2.txt`, `size.txt`, `held-2.txt` (by `held6.mjs`), `readers.txt`, `readers-run.txt`, `windows-ship.txt` (by `windows.mjs`), `line-readers.txt` (by `line-readers.mjs`), `sweep6.txt` (by `sweep6.mjs`), `impact-2.txt`, `validate-2.txt`, and the Codex round `prompt-1.md` and `answer-1.txt` (AGREE; its optional notes are applied).

## PR summary
### What
Three Ship gates paragraphs lose two past incidents and one obsolete statement. A new ship history file keeps the three moved texts.
### Why / Intent
Issue 1342 moves history out of `docs/OPERATIONS.md`. This card is part 2 of the loop and ship moves.
### How / Behaviour
One clause and two sentences leave three paragraphs. The three inventory rows say `moved: ship`, and the index links the new file.
### System impact
Documentation only. No file under `src/` or `tests/` changes.
### Security
Not applicable: no code, input or secret changes. The guide keeps the gitleaks instruction for closure commits.
### Tests and review
The inventory tests check the rows, the archive and the index. Five ship and scenario tests pass unchanged.
### Risk
Low. The guide keeps every current rule of the three paragraphs.
### Ownership
The aidlc maintainers own the guide and the archive.
### Docs
`docs/OPERATIONS.md`, `docs/archive/operations-inventory.md` and `docs/archive/operations-ship-history.md`.

## Attempt evidence
RED 83567d1d, the three inventory rows and a title-only archive stand-in (complete TAP: `_local/lanes/T0-OPS-ARCHIVE-REMAINDER-01-2/red.tap`):
- `not ok 2 - acceptance 2: each row names a heading of the guide, quotes passages of its section and says move or keep [R2] [R3]`: `` error: 'moved: ship: no line From section "Ship gates (GitHub ship path)" of `docs/OPERATIONS.md` at <commit>' ``
- `not ok 5 - T0-OPS-ARCHIVE-QUOTA acceptance 2: before its first section the guide links each archive history file once, with a reading condition [R3]`: `error: |-`, then `one link to each history file, and only to files that exist`.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3, 8 | DoD: typecheck and the six test files | exit 0; check:tree 481 pass; 319 tests, 319 pass, 0 fail |
| 4 | RED lines above | fail at the named assertions, after module load |
| 5 | `mutants.mjs <worktree>` on the candidate | S1 to S13 each fail the test the Mutants table names |
| 6 | sizes and `held.txt` below | pass |
| 7 | Reviewer reads the diff | for R3 |

Item 6: `wc -c -l docs/OPERATIONS.md` on a clean tree: base 2775e776 `1182 543409`; candidate `1183 543253`. `git show 2775e776:docs/OPERATIONS.md | grep -cF "<text>"` gives 1 for each of the three archived texts, and the candidate guide holds none of the moved texts (0 each).

Guard sweep: the card adds no code guard. Mutants S1 to S13 loosen each archived text, row and index item, and each fails its test.
