---
id: T0-OPS-ARCHIVE-REMAINDER-02-2
title: "docs/archive/operations-review-history.md keeps an R2 incident, two second-pass measurements and a bench count, docs/OPERATIONS.md states those rules of Formal review (R3) as a command and Reviewer bench without them (issue 1342, archive card 7, part 2 of 2)"
status: todo
branch: T0-OPS-ARCHIVE-REMAINDER-02-2
worktree: D:\wt\AIDLC\T0-OPS-ARCHIVE-REMAINDER-02-2
allow_paths:
  - docs/OPERATIONS.md
  - docs/archive/operations-review-history.md
  - docs/archive/operations-inventory.md
  - tests/surface/r2-pass-notes.test.ts
  - tests/surface/review-bench.test.ts
  - specs/tasks/T0-OPS-ARCHIVE-REMAINDER-02-2.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/review-bench.test.ts tests/surface/pre-review.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. After the lines of card T0-OPS-ARCHIVE-REMAINDER-02, `docs/archive/operations-review-history.md` shall hold one ``From section "<section>" of `docs/OPERATIONS.md` at <commit>`` line per Design table section, then one item per row of that section: its card, then its archived text as the guide at `<commit>` states it.
  - R2. `docs/OPERATIONS.md` shall state each paragraph of the Design table without its moved text, as the table's column "The guide then states" gives.
  - R3. The inventory shall mark the three review rows of Formal review (R3) as a command and Reviewer bench `moved: review`, leaving no row marked `move: review`.
  - R4. Each test that the Design table names as a pin shall check the guide for its paragraph without the moved text and the archive for the archived text.
acceptance:
  - 1. `tests/surface/ops-archive-inventory.test.ts` test `acceptance 2` passes with the three rows at `moved: review`. [R1] [R3] [dod arm 2]
  - 2. Inventory test `T0-OPS-ARCHIVE-QUOTA acceptance 2` passes with the index unchanged. [R1] [dod arm 2]
  - 3. The two tests of the RED section pass. [R1] [R2] [R4] [dod arm 2]
  - 4. `tests/surface/pre-review.test.ts` passes, unchanged. [R2] [dod arm 2]
  - 5. RED on the base with the test change alone: the two tests of the RED section fail at the assertions it names, not at module load. Attempt evidence holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R2] [R4]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4]
  - 7. Attempt evidence holds `wc -c -l` of the guide on the base and at the candidate, and the output that shows `git show <commit>:docs/OPERATIONS.md` holds each archived text whole. [R1]
  - 8. Reviewer-verified against the diff: the guide keeps every sentence of the three paragraphs that the Design table does not move or rewrite, the `secondPass` recount rule "After 15 cards with it on" included. Each guide literal that the test change replaces stays, as that test's archive check. No other guide sentence, executable test, test name or file outside `allow_paths` changes. [R2] [R4]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OPS-ARCHIVE-REMAINDER-02]
budget: 33
tdd: true
sweep: "On c5f4aac5 with the prototypes of cards 1 to 6 and of card T0-OPS-ARCHIVE-REMAINDER-02: a search of every file of tests/ for each 24-character window of the three changed guide lines (card 6 windows.mjs, windows-2.txt) found the two pins r2-pass-notes and review-bench. Its third hit, second-pass, holds kept text and reads no guide. A 40-character window search of the whole changed lines (line-readers.mjs) gave pre-review as the one other reader. A marker sweep of Pre-review (R2) and the sections under it (sweep7.mjs, sweep7-strong.txt) found no historical sentence without a row but gap (a), which card T0-OPS-ARCHIVE-REMAINDER-02 moves. The reader command gives 88 files; all pass on the prototype of both parts (readers-run.txt)."
forbid:
  - network
  - "a change to any file under src/"
  - "a change to an executable test, or to a test name that docs/reliability/test-audit.json lists"
non_goals:
  - "the Pre-review (R2) and Findings and dispositions rows and the archive index: card T0-OPS-ARCHIVE-REMAINDER-02"
  - "every keep row, the current reviewer, fallback and `secondPass` text of Formal review (R3) as a command included"
  - "the two Hooks sentences the inventory has no row for, gaps (b) and (c): card T0-OPS-ARCHIVE-VERIFY decides them"
  - "a changelog fragment: the card moves documentation and changes no behaviour"
hygiene: "Prototype on c5f4aac5 plus the prototypes of cards 1 to 6 and of card T0-OPS-ARCHIVE-REMAINDER-02: 30 lines outside the card file (guide 6, archive 10, inventory 6, r2-pass-notes test 3, review-bench test 5). Budget 33 is about 110% of 30."
doc_sync: "docs/OPERATIONS.md: the card moves an R2 incident, two second-pass measurements and a bench count at one commit out of Formal review (R3) as a command and Reviewer bench. docs/archive/operations-review-history.md keeps them. docs/ARCHITECTURE.md and README.md name no changed text."
---

# T0-OPS-ARCHIVE-REMAINDER-02-2

Issue: 1342

## Deliverable
`docs/OPERATIONS.md` states the rules of three review paragraphs without their incident, measurements and count. `docs/archive/operations-review-history.md` keeps them as the guide stated them, each item after its card. After this card the inventory has no `move:` row.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A13.txt`) is the decision under the owner's delegation: READY, a series of cards, no size exception. This card is part 2 of `T0-OPS-ARCHIVE-REMAINDER-02`, the second successor of item 5 of that series. The prototype of all six review passages has 64 lines, over the 54 that leave 45 for run records. So card T0-OPS-ARCHIVE-REMAINDER-02 moves the Pre-review (R2) and Findings and dispositions passages, and this card moves the rest.

## Design
Each row of this table moves one text of one paragraph:

| Section | Paragraph opens | Text that moves | The guide then states | Card of the archive item | Tests that read it |
|---|---|---|---|---|---|
| Formal review (R3) as a command | "Every review prompt also says that a pass that carries notes" | the sentence "The R2 edge-cases angle twice returned a pass that wrote each note in both places, on one line of about 1,800 characters that ended one closing brace short, so the document did not parse and the round had no verdict (issue #82)." | the sentences before and after it, joined | Card T0-R2-PASS-NOTES, issue 82 | `r2-pass-notes` pins the sentence; `pre-review` reads the paragraph's prompt text |
| Formal review (R3) as a command | "Second pass (card T1-R3-SECOND-PASS)" | the sentence "Between 2026-10-22 and 2026-11-11, 7 second passes ran after a first pass at decision 3: 4 passed and 3 blocked, and each of the 3 stopped its card (T0-CARD-LEASE-HEARTBEAT, T1-OUTCOME-USAGE, T1-OUTCOME-GITHUB)." | the sentences before and after it, joined | Card T0-R3-SECOND-PASS-ROOM | none |
| Formal review (R3) as a command | the same paragraph | the sentence "The replay of 2026-11-07, codex on 30 confirmed cases, found 9 to 10 of 20 known defects with one pass and 13 to 14 with two, and blocked 1 of 10 clean cases with one pass and 2 with two." | the sentences before and after it, joined | Card T1-R3-SECOND-PASS | none |
| Reviewer bench | "`aidlc review bench export --card <id> [--goal <id>] [--clean] [--dir <path>]`" | the clause "; at 597e9a2 that selects 49 of 157 card runs, so `--clean` over every goal drafts 47 and skips the 2 that record no `candidateSha`" | "... or over every card run of the selected goals when `--card` is left out." | Card T1-REVIEW-BENCH-EXPORT-3 | `review-bench` pins the paragraph |

The archived text of a row is its moved sentence. For a moved clause it is the whole sentence that held it, as card T0-OPS-ARCHIVE-QUOTA did. The prompt rule before the incident and the reader rule after it stay. `secondPass` (`aidlc.config.json`), its decision 3 and 4 rule and its recount rule stay. The bench selection rule before the count stays.

The archive file keeps every line card T0-OPS-ARCHIVE-REMAINDER-02 wrote. After them it gets, for each section in guide order, the `From section` line of R1 and that section's items in the table's order. Each `From section` line ends ", each passage as the guide stated it, after the card that added it." An item is `- <card>: "<archived text>"`. `<card>` is the table's card cell: the card whose PR added that text to the guide. `<commit>` is 8 hex digits of the card's base, a revision that holds the four texts. The prototype names fdc70181, its draft base, which holds the texts too. The text is that of the prototype (`proto-2.diff`).

The archive index stays: card T0-OPS-ARCHIVE-REMAINDER-02 gave the Review history item a reading condition for Pre-review (R2) and every section under it.

The three rows that quote "The R2 edge-cases angle twice returned a pass", "Between 2026-10-22 and 2026-11-11" and "at 597e9a2 that selects 49 of 157 card runs" change from `move: review` to `moved: review`, by the Series rule of card T0-OPS-ARCHIVE-INVENTORY. Every other row and the inventory text stay. The inventory test needs no change.

The test change, names unchanged:
- `tests/surface/r2-pass-notes.test.ts`, "docs/OPERATIONS.md and the CHANGELOG Unreleased section state the two prompt lines and the unchanged reader [R3]": `opsSentences` drops the incident sentence. A constant `incident` holds it, and the test checks the archive for it after the guide check.
- `tests/surface/review-bench.test.ts`, "T1-REVIEW-BENCH acceptance 9: ...": the export entry of `OPERATIONS_SECTION` is the guide's new paragraph. A constant `CLEAN_COUNT` holds the whole sentence, and the test checks the archive for it after `docsHold`.

No executable test changes. `tests/surface/prose.test.ts` caps the Sessions section only, and this card does not change it. The lane runs the reader command and `aidlc cards impact T0-OPS-ARCHIVE-REMAINDER-02-2` on its base and reads each new reader.

## RED
The RED commit changes the two test files only, on a base where card T0-OPS-ARCHIVE-REMAINDER-02 has merged. Each file loads. No stand-in is needed.
- `r2-pass-notes` fails at `docs/archive/operations-review-history.md keeps the incident (issue 1342)`.
- `review-bench` acceptance 9 fails at `the doc texts this card adds are present whole`.

The inventory tests pass on the base, since its three rows are not changed yet; the mutants prove their checks.

## Mutants
Each is applied alone to the prototype.

| Id | Change | Fails |
|---|---|---|
| M1 | the guide keeps the incident sentence | acceptance 2 |
| M2 | the archive leaves out the incident item | r2-pass-notes, acceptance 2 |
| M3 | the guide also drops the reader sentence after the incident | r2-pass-notes |
| M4 | the guide keeps the decision 3 count | acceptance 2 |
| M5 | the archive leaves out the decision 3 count item | acceptance 2 |
| M6 | the guide keeps the replay sentence | acceptance 2 |
| M7 | the archive leaves out the replay item | acceptance 2 |
| M8 | the guide keeps the count at 597e9a2 | review-bench acceptance 9, acceptance 2 |
| M9 | the archive leaves out the count item | review-bench acceptance 9, acceptance 2 |
| M10 | the R3 `From section` line names "Formal review (R3)" | acceptance 2 |
| M11 | the Reviewer bench `From section` line names `HEAD` | acceptance 2 |
| M12 | the incident row says `move: review` | acceptance 2 |
| M13 | the measurements row says `moved: hook` | acceptance 2 |
| M14 | the bench row says `moved: loop` | acceptance 2 |
| M15 | the Loop benchmark keep row says `moved: review` | acceptance 2 |

## Size
The guide on c5f4aac5 has 535,311 bytes and 1,159 lines. With the prototypes of cards 1 to 6 and of card T0-OPS-ARCHIVE-REMAINDER-02 it has 532,132 bytes and 1,166 lines. With this card's prototype it has 531,372 bytes and 1,166 lines. The moves take out 760 bytes.

The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 30 lines outside this file, which leaves 69 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/review-bench.test.ts tests/surface/pre-review.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass. On the base with the test change alone, the tests of the RED section fail at its assertions.

## Draft evidence
In `_local/orch-2026-12-19/issue-1342/card7/`, on c5f4aac5 plus the prototypes of cards 1 to 6 and of card T0-OPS-ARCHIVE-REMAINDER-02: `red-2.txt` (`red-2-tests.diff` is the RED change), `green-2.txt`, `dod-2.txt`, `mutants-2.txt` (run by `mutants7.mjs`), `proto-2.diff`, `numstat-2.txt`, `size.txt`, `held.txt` (by card 6 `held6.mjs`), `readers.txt`, `readers-run.txt`, `windows-2.txt`, `line-readers-2.txt`, `impact-2.txt`, `validate-2.txt`, `sweep7-base.txt` and `sweep7-strong.txt` (by `sweep7.mjs`), and the Codex rounds `prompt-1.md`, `answer-1.txt`, `prompt-2.md` and `answer-2.txt` (AGREE on both cards in each round, no required change).

## PR summary
### What
Two sections of the operations guide lose their history. The review history file keeps the four texts as the guide stated them.
### Why / Intent
Issue 1342 moves history out of `docs/OPERATIONS.md`, so that a reader of the guide gets current rules only. This card moves the last review passages. No inventory row is left to move.
### How / Behaviour
Three sentences and one clause leave three paragraphs. The inventory marks their three rows `moved: review`. The archive index does not change.
### System impact
Documentation and two documentation tests change. No file under `src/` changes.
CLI/API/state compatibility: Not applicable: no command, option, key or record changes.
Performance and resource lifetime: Not applicable: no runtime code changes.
Concurrency and locking: Not applicable: no runtime code changes.
### Security
Permissions and trust boundaries: Not applicable: no code path changes.
Untrusted input: Not applicable: no input is added.
Secrets and personal data: Not applicable: the moved text holds none.
Dependency changes: Not applicable: no package changes.
### Tests and review
Two tests now check the guide for the shorter text and the archive for the moved text.
Failure cases: 15 mutants of the guide, the archive and the inventory each fail a test.
Evidence and verification limits: the card's DoD command exits 0 on Windows. The full suite was not run locally; CI runs it.
### Risk
Low. The guide keeps every current rule of the three paragraphs.
Failure and detection: a lost or changed archive text fails the inventory test or the test that reads it.
Rollback and state recovery: revert the merge commit. The change leaves no state.
### Ownership
Card T0-OPS-ARCHIVE-REMAINDER-02-2, goal g-20261222182420-ca4914, issue 1342.
### Docs
`docs/OPERATIONS.md`, `docs/archive/operations-inventory.md` and `docs/archive/operations-review-history.md`.

## Attempt evidence
RED 2f0e2d0d, the two test files only (complete TAP: `_local/lanes/T0-OPS-ARCHIVE-REMAINDER-02-2/red.tap`):
- `not ok 4 - docs/OPERATIONS.md and the CHANGELOG Unreleased section state the two prompt lines and the unchanged reader [R3]`: `` error: 'docs/archive/operations-review-history.md keeps the incident (issue 1342)' ``
- `not ok 88 - T1-REVIEW-BENCH acceptance 9: the docs carry the reviewer bench whole, and removing any sentence of it fails [R11] [R12]`: `` error: 'the doc texts this card adds are present whole' ``

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3, 4, 9 | DoD: typecheck and the four test files | exit 0; check:tree 481 pass; 133 tests, 133 pass, 0 fail |
| 5 | RED lines above | fail at the named assertions, after module load |
| 6 | `mutants7.mjs <worktree> 2` on the candidate text | M1 to M15 each fail the tests the Mutants table names |
| 7 | sizes and held texts below | pass |
| 8 | Reviewer reads the diff | for R3 |

Item 7: `wc -c -l docs/OPERATIONS.md` (lines, bytes): base d955ffa7 `1183 542828`; candidate `1183 542068`. `held6.mjs <worktree> review` on the candidate text, for the new part:
- From section "Formal review (R3) as a command" at d955ffa7: 542828 bytes
- Card T0-R2-PASS-NOTES, issue 82: held at d955ffa7: true; in the candidate guide: false; 228 chars
- Card T0-R3-SECOND-PASS-ROOM: held at d955ffa7: true; in the candidate guide: false; 211 chars
- Card T1-R3-SECOND-PASS: held at d955ffa7: true; in the candidate guide: false; 187 chars
- From section "Reviewer bench" at d955ffa7: 542828 bytes
- Card T1-REVIEW-BENCH-EXPORT-3: held at d955ffa7: true; in the candidate guide: false; 400 chars

Guard sweep: the card adds no code guard. Mutants M1 to M15 loosen each archived text and row, and each fails its test.
