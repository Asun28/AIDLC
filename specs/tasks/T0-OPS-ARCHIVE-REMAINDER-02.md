---
id: T0-OPS-ARCHIVE-REMAINDER-02
title: "docs/archive/operations-review-history.md keeps a past clause, a fixed ship-hold failure and a rule retirement of Pre-review (R2) and Findings and dispositions, docs/OPERATIONS.md states those rules without them (issue 1342, archive card 7, part 1 of 2)"
status: todo
branch: T0-OPS-ARCHIVE-REMAINDER-02
worktree: D:\wt\AIDLC\T0-OPS-ARCHIVE-REMAINDER-02
allow_paths:
  - docs/OPERATIONS.md
  - docs/archive/operations-review-history.md
  - docs/archive/operations-inventory.md
  - tests/surface/pre-review.test.ts
  - tests/scenarios/t0-flow.test.ts
  - tests/scenarios/repair-check.test.ts
  - specs/tasks/T0-OPS-ARCHIVE-REMAINDER-02.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/surface/pre-review.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/dispute-running-attempt.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Under a new heading `## Other review passages`, `docs/archive/operations-review-history.md` shall hold one ``From section "<section>" of `docs/OPERATIONS.md` at <commit>`` line per Design table section, then one item per row of that section: its card, then its archived text as the guide at `<commit>` states it.
  - R2. `docs/OPERATIONS.md` shall state each paragraph of the Design table without its moved text, as the table's column "The guide then states" gives.
  - R3. The Review history item of the archive index shall keep its link and state one reading condition that covers Pre-review (R2) and the sections under it.
  - R4. The inventory shall mark the two review rows of the Design table `moved: review` and hold a new `moved: review` row for the passage "A hold set by such a ship left its request in `retry-after`".
  - R5. Each test that the Design table names as a pin shall check the guide for its paragraph without the moved text and the archive for the archived text.
acceptance:
  - 1. `tests/surface/ops-archive-inventory.test.ts` test `acceptance 2` passes with the three rows at `moved: review`. [R1] [R4] [dod arm 2]
  - 2. Inventory test `T0-OPS-ARCHIVE-QUOTA acceptance 2` passes with the changed Review history item. [R3] [dod arm 2]
  - 3. The three tests of the RED section pass. [R1] [R2] [R5] [dod arm 2]
  - 4. `tests/scenarios/dispute-running-attempt.test.ts` passes, unchanged. [R2] [dod arm 2]
  - 5. RED on the base with the test change alone: the three tests of the RED section fail at the assertions it names, not at module load. Attempt evidence holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R2] [R5]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4] [R5]
  - 7. Attempt evidence holds `wc -c -l` of the guide on the base and at the candidate, and the output that shows `git show <commit>:docs/OPERATIONS.md` holds each archived text whole. [R1]
  - 8. Reviewer-verified against the diff: the guide keeps every sentence of the two paragraphs that the Design table does not move or rewrite. The Pre-review `From section` line of R1 names a revision that holds both of its texts. Each guide literal that the test change replaces stays, as that test's archive check. No other guide sentence, inventory row, executable test, test name or file outside `allow_paths` changes. [R1] [R2] [R4] [R5]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OPS-ARCHIVE-REMAINDER-01-2]
budget: 37
tdd: true
sweep: "On c5f4aac5 with the prototypes of cards 1 to 6: a search of every file of tests/ for each 24-character window of the three changed guide lines (card 6 windows.mjs, windows-1.txt) found the three pins pre-review, t0-flow and repair-check. Its other hits, in card-continue-auth, review-block and edge-scope, are common phrases. A 40-character window search of the whole changed lines (line-readers.mjs) gave one more reader, dispute-running-attempt. A marker sweep of Pre-review (R2) and the sections under it (sweep7.mjs, sweep7-strong.txt) found gap (a) as the one past-tense sentence without a row. The reader command gives 88 files; all pass on the prototype of both parts (readers-run.txt)."
forbid:
  - network
  - "a change to any file under src/"
  - "a change to an executable test, or to a test name that docs/reliability/test-audit.json lists"
non_goals:
  - "the Formal review (R3) as a command and Reviewer bench move rows: card T0-OPS-ARCHIVE-REMAINDER-02-2 moves them"
  - "every keep row, the current reviewer, fallback, quota and ruling text of Pre-review (R2) and its sections included"
  - "the two Hooks sentences the inventory has no row for, gaps (b) and (c): card T0-OPS-ARCHIVE-VERIFY decides them"
  - "the CHANGELOG.md entries of T0-SHIP-HOLD-OUTCOME and T0-QUOTA-FALSE-HOLD-2: they stay, and t0-flow and pre-review still check them"
  - "a changelog fragment: the card moves documentation and changes no behaviour"
hygiene: "Prototype on c5f4aac5 plus the prototypes of cards 1 to 6: 34 lines outside the card file (guide 6, archive 11, inventory 5, pre-review test 4, t0-flow test 3, repair-check test 5). Budget 37 is about 110% of 34."
doc_sync: "docs/OPERATIONS.md: the card moves a past clause, a fixed ship-hold failure and a rule retirement out of Pre-review (R2) and Findings and dispositions, and widens the reading condition of the Review history index item. docs/archive/operations-review-history.md keeps them. docs/ARCHITECTURE.md and README.md name no changed text."
---

# T0-OPS-ARCHIVE-REMAINDER-02

Issue: 1342

## Deliverable
`docs/OPERATIONS.md` states the rules of three review passages without their history. `docs/archive/operations-review-history.md` keeps that history as the guide stated it, each item after its card. The Review history index item gets a reading condition for every section the file covers.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A13.txt`) is the decision under the owner's delegation: READY, a series of cards, no size exception. This card is part 1 of `T0-OPS-ARCHIVE-REMAINDER-02`, the second successor of item 5 of that series. The inventory has five review move rows and one review passage with no row. The prototype of all six has 64 lines, over the 54 that leave 45 for run records. So this card moves the Pre-review (R2) and Findings and dispositions passages. Card T0-OPS-ARCHIVE-REMAINDER-02-2 moves the Formal review (R3) as a command and Reviewer bench passages.

## Inventory gap (a)
The inventory has no row for the sentence "A hold set by such a ship left its request in `retry-after` after the card had closed; once the hold passed, the pool admitted that request as running, and nothing completed it." It is in Pre-review (R2), and `tests/scenarios/t0-flow.test.ts` pins it. This card moves it to the review topic.

By the inventory's rules, a card id alone does not make a passage historical. Here the sentence states, in the past tense, the failure that card T0-SHIP-HOLD-OUTCOME fixed. `src/loop/card-ship-result.ts` holds the pool only for a `review-no-verdict` outcome with a quota message. It completes every other request, or marks it lost on a timeout. Tests T0-SHIP-HOLD-OUTCOME acceptance 1, acceptance 2 and R1 of `t0-flow` prove that. No current rule reads the sentence, and it gives no recovery step. The inventory moved the superseded hook failures, such as "Before this card the entry exited 0", by the same reading. The new row is `moved: review`, after the separators row:

```text
| Pre-review (R2) | "A hold set by such a ship left its request in `retry-after`" | moved: review | The failure card T0-SHIP-HOLD-OUTCOME fixed: only a `review-no-verdict` ship outcome holds the pool (`src/loop/card-ship-result.ts`), as the sentence before it states. | `tests/scenarios/t0-flow.test.ts` (the sentence) |
```

## Design
Each row of this table moves one text of one paragraph:

| Section | Paragraph opens | Text that moves | The guide then states | Card of the archive item | Tests that read it |
|---|---|---|---|---|---|
| Pre-review (R2) | "A review whose process returns no verdict that counts" | the clause ", which no pattern matched before that card" | "The same separators make `retryAfter`, `tooManyRequests`, `usageLimit` and the `_` forms such as `rate_limit` and `too_many_requests` hold." | Card T0-QUOTA-FALSE-HOLD-2 | `pre-review` pins the sentence; `t0-flow` reads the paragraph |
| Pre-review (R2) | the same paragraph | the sentence of gap (a) | the paragraph up to "whatever quota message its receipt carries." | Card T0-SHIP-HOLD-OUTCOME | `t0-flow` pins the sentence |
| Findings and dispositions | "Repair check (card T0-REPAIR-CHECK)" | the sentence "Card T0-REPAIR-FORMS-RETIRE removed a third sentence, from card T0-REPAIR-FORMS, that asked for each input form and failure path of the repair hunks with its test; the recount and the decision are section 2 of `docs/reliability/rule-retirement.md`." | the paragraph up to "does not carry it." | Card T0-REPAIR-FORMS-RETIRE | `repair-check` pins the paragraph; `dispute-running-attempt` reads its kept text |

The archived text of a row is its moved sentence. For a moved clause it is the whole sentence that held it, as card T0-OPS-ARCHIVE-QUOTA did. The clause only compares the word rule with the code before card T0-QUOTA-FALSE-HOLD-2. `REPAIR_CHECK` (`src/loop/card-act.ts`) holds the two current sentences of the Repair check. The archive keeps the pointer to section 2 of `docs/reliability/rule-retirement.md`.

The archive file keeps its title, its first line and its Quota holds part. After them it gets the heading `## Other review passages`. Then, for each section in guide order, it gets the `From section` line of R1 and that section's items in the table's order. Each `From section` line ends ", each passage as the guide stated it, after the card that added it." The Pre-review line adds "The guide keeps each rule and its card." An item is `- <card>: "<archived text>"`. `<card>` is the table's card cell: the card whose PR added that text to the guide. `<commit>` is 8 hex digits of the card's base, a revision that holds the three texts. The prototype names fdc70181, its draft base, which holds the texts too. The text is that of the prototype (`proto.diff`).

The Review history index item becomes `- [Review history](archive/operations-review-history.md): read it when you need the past behaviour, incident or measurement behind a rule of Pre-review (R2) or of a section under it.` Card T0-OPS-ARCHIVE-REMAINDER-02-2 then needs no index change.

The two rows that quote "which no pattern matched before that card" and "Card T0-REPAIR-FORMS-RETIRE removed a third sentence" change from `move: review` to `moved: review`, by the Series rule of card T0-OPS-ARCHIVE-INVENTORY. The row of gap (a) is added. Every other row and the inventory text stay. The inventory test needs no change.

The test change, names unchanged:
- `tests/surface/pre-review.test.ts`, "T0-QUOTA-FALSE-HOLD acceptance 4: ...": the sixth entry of `docSentences` is the guide's new sentence. A constant `archived` holds the whole sentence, and the test checks the archive for it after the guide check.
- `tests/scenarios/t0-flow.test.ts`, "T0-SHIP-HOLD-OUTCOME acceptance 4: ...": `docSentences` drops the sentence of gap (a). A constant `archived` holds it, and the test checks the archive for it after the guide check.
- `tests/scenarios/repair-check.test.ts`, "T0-REPAIR-FORMS acceptance 3: ...": `OPS_PARAGRAPH` ends at "does not carry it.". A constant `RETIREMENT` holds the moved sentence, and the test checks the archive for it.

No executable test changes. `tests/surface/prose.test.ts` caps the Sessions section only, and this card does not change it. The lane runs the reader command and `aidlc cards impact T0-OPS-ARCHIVE-REMAINDER-02` on its base and reads each new reader.

## RED
The RED commit changes the three test files only, on a base where card T0-OPS-ARCHIVE-REMAINDER-01-2 has merged. Each file loads, since each test reads the archive after its guide assertion. No stand-in is needed.
- `pre-review` fails at `docs/OPERATIONS.md states: The same separators make ... hold.`
- `t0-flow` fails at `docs/archive/operations-review-history.md keeps the failure (issue 1342)`.
- `repair-check` fails at `docs/OPERATIONS.md holds: Repair check (card T0-REPAIR-CHECK). ...`.

The inventory tests pass on the base, since its three rows are not changed yet; the mutants prove their checks.

## Mutants
Each is applied alone to the prototype.

| Id | Change | Fails |
|---|---|---|
| R1 | the guide keeps the separators clause | pre-review, acceptance 2 |
| R2 | the archive leaves out the separators item | pre-review, acceptance 2 |
| R3 | the archive cuts the separators item before its clause | pre-review, acceptance 2 |
| R4 | the guide keeps the sentence of gap (a) | acceptance 2 |
| R5 | the archive leaves out the item of gap (a) | t0-flow, acceptance 2 |
| R6 | the guide also drops the T0-SHIP-HOLD-OUTCOME rule sentence | t0-flow |
| R7 | the guide keeps the retirement sentence | repair-check, acceptance 2 |
| R8 | the archive leaves out the retirement item | repair-check, acceptance 2 |
| R9 | the Findings `From section` line names "Findings And Dispositions" | acceptance 2 |
| R10 | the Findings `From section` line names `HEAD` | acceptance 2 |
| R11 | the separators row says `move: review` | acceptance 2 |
| R12 | the row of gap (a) says `keep` | acceptance 2 |
| R13 | the Findings row says `moved: setup` | acceptance 2 |
| R14 | the R3 incident row says `moved: review` | acceptance 2 |
| R15 | the Pre-review keep row says `moved: review` | acceptance 2 |
| R16 | no Review history index item | T0-OPS-ARCHIVE-QUOTA acceptance 2 |
| R17 | the Review history index item without its reading condition | T0-OPS-ARCHIVE-QUOTA acceptance 2 |
| R18 | the T0-SHIP-HOLD-OUTCOME rule sentence names no card | t0-flow |

The Pre-review `From section` line of this card has no mutant. The Quota holds line before it also names Pre-review (R2) and satisfies the test. Item 7's output and item 8 check that line.

## Size
The guide on c5f4aac5 has 535,311 bytes and 1,159 lines. With the prototypes of cards 1 to 6 it has 532,557 bytes and 1,166 lines. With this card's prototype it has 532,132 bytes and 1,166 lines. The moves take out 470 bytes, and the index item gains 45.

The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 34 lines outside this file, which leaves 65 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/surface/pre-review.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/dispute-running-attempt.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass. On the base with the test change alone, the tests of the RED section fail at its assertions.

## Draft evidence
In `_local/orch-2026-12-19/issue-1342/card7/`, on c5f4aac5 plus the prototypes of cards 1 to 6: `red.txt` (`red-tests.diff` is the RED change), `green.txt`, `dod.txt`, `mutants.txt` (run by `mutants7.mjs`), `proto.diff`, `numstat-1.txt`, `size.txt`, `held.txt` (by card 6 `held6.mjs`), `readers.txt`, `readers-run.txt`, `windows-1.txt` and `windows-1-other.txt` (by `hitwin.mjs`), `line-readers-1.txt`, `impact.txt`, `validate.txt`, `sweep7-base.txt` and `sweep7-strong.txt` (by `sweep7.mjs`), and the Codex rounds `prompt-1.md`, `answer-1.txt`, `prompt-2.md` and `answer-2.txt` (AGREE on both cards in each round, no required change). `proto-all.diff` is the prototype of both parts before the split.

## PR summary
### What
Three review passages of the operations guide lose their history. The review history file keeps the three texts as the guide stated them.
### Why / Intent
Issue 1342 moves history out of `docs/OPERATIONS.md`, so that a reader of the guide gets current rules only. A second card moves the other review passages, because one card for all of them passed the size limit.
### How / Behaviour
One clause and two sentences leave two paragraphs. The inventory marks each passage `moved: review`, and the index item says when to read the history.
### System impact
Documentation and three documentation tests change. No file under `src/` changes.
CLI/API/state compatibility: Not applicable: no command, option, key or record changes.
Performance and resource lifetime: Not applicable: no runtime code changes.
Concurrency and locking: Not applicable: no runtime code changes.
### Security
Permissions and trust boundaries: Not applicable: no code path changes.
Untrusted input: Not applicable: no input is added.
Secrets and personal data: Not applicable: the moved text holds none.
Dependency changes: Not applicable: no package changes.
### Tests and review
Three tests now check the guide for the shorter text and the archive for the moved text.
Failure cases: 18 mutants of the guide, the archive and the inventory each fail a test.
Evidence and verification limits: the card's DoD command exits 0 on Windows. The full suite was not run locally; CI runs it.
### Risk
Low. The guide keeps every current rule of the two paragraphs.
Failure and detection: a lost or changed archive text fails the inventory test or the test that reads it.
Rollback and state recovery: revert the merge commit. The change leaves no state.
### Ownership
Card T0-OPS-ARCHIVE-REMAINDER-02, goal g-20261222174546-18d32a, issue 1342.
### Docs
`docs/OPERATIONS.md`, `docs/archive/operations-inventory.md` and `docs/archive/operations-review-history.md`.

## Attempt evidence
RED 858bfef3, the three test files only (complete TAP: `_local/lanes/T0-OPS-ARCHIVE-REMAINDER-02/red.tap`):
- `not ok 1 - T0-REPAIR-FORMS acceptance 3: docs/OPERATIONS.md holds the Repair check paragraph and the CHANGELOG Unreleased section the entry, each as exact text [R3]`: `` error: 'docs/OPERATIONS.md holds: Repair check (card T0-REPAIR-CHECK). The `build` directive of a formal repair carries one more instruction, after the repair text and before the defect class list: `Before adding code, check whether removing the code the finding names fixes the defect at every site, and remove it if so. After the repair, read the repair hunks again for what they newly break: most later findings sit on or next to those lines.` It is directive text, so it reaches whoever makes the repair, the main thread or an implementer. It changes no effort level, attempt count or persisted record, no gate reads it, and the pre-review (R2) repair directive does not carry it.' ``
- `not ok 2 - T0-SHIP-HOLD-OUTCOME acceptance 4: docs/OPERATIONS.md and the CHANGELOG Unreleased section state that only a review-no-verdict ship outcome holds the review pool`: `` error: 'docs/archive/operations-review-history.md keeps the failure (issue 1342)' ``
- `not ok 3 - T0-QUOTA-FALSE-HOLD acceptance 4: docs/OPERATIONS.md and the CHANGELOG Unreleased section state the stderr-only quota rule for a process that exited 0 and the whole-word patterns`: `` error: 'docs/OPERATIONS.md states: The same separators make `retryAfter`, `tooManyRequests`, `usageLimit` and the `_` forms such as `rate_limit` and `too_many_requests` hold.' ``

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3, 4, 9 | DoD: typecheck and the five test files | exit 0; check:tree 481 pass; 220 tests, 220 pass, 0 fail |
| 5 | RED lines above | fail at the named assertions, after module load |
| 6 | `mutants7.mjs <worktree> 1` on the candidate text | R1 to R18 each fail the tests the Mutants table names |
| 7 | sizes and held texts below | pass |
| 8 | Reviewer reads the diff | for R3 |

Item 7: `wc -c -l docs/OPERATIONS.md` (lines, bytes): base 0caf0da5 `1183 543253`; candidate `1183 542828`. `held6.mjs <worktree> review` on the candidate text, for the new part:
- From section "Pre-review (R2)" at 0caf0da5: 543253 bytes
- Card T0-QUOTA-FALSE-HOLD-2: held at 0caf0da5: true; in the candidate guide: false; 182 chars
- Card T0-SHIP-HOLD-OUTCOME: held at 0caf0da5: true; in the candidate guide: false; 177 chars
- From section "Findings and dispositions" at 0caf0da5: 543253 bytes
- Card T0-REPAIR-FORMS-RETIRE: held at 0caf0da5: true; in the candidate guide: false; 248 chars

Guard sweep: the card adds no code guard. Mutants R1 to R18 loosen each archived text, row and index item, and each fails its test.
