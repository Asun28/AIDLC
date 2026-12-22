---
id: T0-OPS-ARCHIVE-QUOTA
title: "docs/archive/operations-review-history.md keeps the quota hold history of Pre-review (R2), docs/OPERATIONS.md states those rules without it and opens with the archive index; the inventory says how it counts (issue 1342 card 3, issue 1422)"
status: todo
branch: T0-OPS-ARCHIVE-QUOTA
worktree: D:\wt\AIDLC\T0-OPS-ARCHIVE-QUOTA
allow_paths:
  - docs/OPERATIONS.md
  - docs/archive/operations-review-history.md
  - docs/archive/operations-inventory.md
  - tests/surface/ops-archive-inventory.test.ts
  - tests/core/parse-guard.test.ts
  - specs/tasks/T0-OPS-ARCHIVE-QUOTA.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/surface/pre-review.test.ts tests/surface/pre-review-limit-reset.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/archive/operations-review-history.md` shall hold one line ``From section "Pre-review (R2)" of `docs/OPERATIONS.md` at <commit>`` and, after it, each sentence of the Design table as the guide at `<commit>` states it.
  - R2. `docs/OPERATIONS.md` shall state each sentence of the Design table without its past clause, with the card parenthesis the table gives.
  - R3. Before its first `##` heading, `docs/OPERATIONS.md` shall hold one list item for each `docs/archive/operations-<topic>-history.md` file, with one link to that file and one reading condition.
  - R4. The inventory's quota row shall say `moved: review`, and the inventory text shall state the `moved: <topic>` form.
  - R5. For each row that says `moved: <topic>`, the inventory test shall check that the guide holds none of its passages and that the topic's archive file holds each passage and names the row's section and a commit.
  - R6. Each parse-guard test of the Design section shall check the sentence without its past clause in the guide and the original sentence in the archive.
  - R7. The inventory text shall state (a) that the search splits each line of the guide into sentences independently; (b) that each hit is one sentence that matches; (c) the baseline count of 329 hits on 181 lines.
acceptance:
  - 1. `tests/surface/ops-archive-inventory.test.ts` test `acceptance 2` passes with the quota row at `moved: review`. [R1] [R4] [R5] [dod arm 2]
  - 2. The new test `T0-OPS-ARCHIVE-QUOTA acceptance 2` passes. [R3] [dod arm 2]
  - 3. The three parse-guard tests of the Design section pass; check:tree runs them. [R1] [R2] [R6] [dod arm 1]
  - 4. `tests/surface/pre-review.test.ts` and `tests/surface/pre-review-limit-reset.test.ts` pass, unchanged. [R2] [dod arm 2]
  - 5. RED on the base with the test change alone: the three parse-guard tests and `T0-OPS-ARCHIVE-QUOTA acceptance 2` fail at the assertions the RED section names, not at module load. Attempt evidence holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R2] [R3] [R6]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4] [R5]
  - 7. Attempt evidence holds `wc -c -l` of the guide on the base and at the candidate, and the output that shows `git show <commit>:docs/OPERATIONS.md` holds the three archived sentences. [R1]
  - 8. Reviewer-verified against the diff: the guide still states the unit parsing, the status rule, the billing hold, the reset-time reading, the delay bound and the 15-minute fallback. No other guide sentence, executable test or file outside `allow_paths` changes. [R2] [R6]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
  - 10. Reviewer-verified against the diff: the inventory text states the `moved: <topic>` form and the three statements of R7, and its baseline stays 0f41ac95. Attempt evidence holds the recount on the guide at 0f41ac95: 329 sentence hits on 181 lines split by line, 328 for the whole guide. [R4] [R7]
depends_on: [T0-OPS-ARCHIVE-INVENTORY-2]
budget: 57
tdd: true
sweep: "On 35557297 with the prototypes of cards T0-OPS-ARCHIVE-INVENTORY and T0-OPS-ARCHIVE-INVENTORY-2: the reader command of card 2 gives 87 files. Each sentence of the two changed lines was searched in tests/: parse-guard, pre-review and pre-review-limit-reset read them. No test reads the lines before `## Setup`. The three quota-row passages occur elsewhere only in CHANGELOG.md, changelog.d/ and the inventory. tests/surface/prose.test.ts caps only the Sessions section. On a972581b only tests/surface/ops-archive-inventory.test.ts names docs/archive/operations-inventory.md (git grep over tests/, src/ and scripts/)."
forbid:
  - network
  - "a change to any file under src/"
  - "a change to an executable test of tests/core/parse-guard.test.ts, or to a test name that docs/reliability/test-audit.json lists"
non_goals:
  - "the Pre-review row \"which no pattern matched before that card\": card T0-OPS-ARCHIVE-INVENTORY-2's Series forecast placed it here. It stays `move: review` for a later review card, so this card stays near 50 lines."
  - "the sentence \"A hold set by such a ship left its request in `retry-after`\" of the same section: the inventory has no row for it, and `tests/scenarios/t0-flow.test.ts` pins it. Card T0-OPS-ARCHIVE-VERIFY or a REMAINDER card decides it."
  - "a link to the inventory in the archive index: the index lists history topics only"
  - "a changelog fragment: the card moves documentation and changes no behaviour"
  - "a test of the R7 text or a recount on 0f41ac95 in CI: no program reads that text, and CI need not fetch that commit, so item 10 proves R7 by review and recount evidence"
hygiene: "Prototype on 35557297 plus the prototypes of cards 1 and 2: 52 lines outside the card file (guide 5, archive 11, inventory 4, inventory test 21, parse-guard test 11). The issue 1422 sentences go on the inventory line that R4 changes, so they add no line. Budget 57 is about 110% of 52."
doc_sync: "docs/OPERATIONS.md: the card removes three past clauses from Pre-review (R2) and adds the archive index; the new file docs/archive/operations-review-history.md keeps the clauses. docs/ARCHITECTURE.md and README.md name no changed text."
---

# T0-OPS-ARCHIVE-QUOTA

Issue: part of #1342 (archive card 3; the series keeps it open) and closes #1422.

## Deliverable
`docs/OPERATIONS.md` states the three quota hold rules of the inventory's quota row without their past clauses. `docs/archive/operations-review-history.md` keeps those sentences as the guide stated them. The guide opens with the archive index. The inventory text says how its search splits the guide and counts a hit, so its count of 329 reproduces.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A13.txt`) is the decision under the owner's delegation: READY, a series of cards, no size exception. This card is item 2 of its series, `T0-OPS-ARCHIVE-QUOTA`. It creates the review history file, moves the confirmed quota bug history and adds the short archive index. The guide keeps the unit parsing, the status rule, the billing hold, the reset-time reading, the delay bound and the 15-minute fallback.

Codex's solution for issue 1422 (`_local/orch-2026-12-19/solutions/answer-W3.txt`, section #1422) folds that fix into this card, since R4 already changes the inventory text. The count and the baseline stay.

## Design
The quota row of `docs/archive/operations-inventory.md` quotes three passages of section Pre-review (R2). Each passage ends one sentence of the guide:

| Sentence opens | Past clause the guide drops | Card parenthesis in the guide |
|---|---|---|
| "The word rule reads the delay of a" | " where it used to wait 30 minutes" | `(card T0-PARSE-GUARD-FOLLOWUPS)`, unchanged |
| "The word rule also holds on a billing state" | ", where the round used to be a `tool_error` no-verdict round (issue #92)" | `(card T0-R2-BILLING-HOLD, issue #92)` |
| "The word rule also holds on the phrase" | ", where it was a `tool_error` no-verdict review that spent the no-verdict retry (issue 385)" | `(card T0-CLI-LIMIT-HOLD, issue 385)` |

The issue number moves into the card parenthesis, as in "(card T0-CLI-LIMIT-RESET, issue 394)". So the guide still names each issue.

The archive file has a title, one line on what it holds, and a section `## Quota holds`. The section opens with the `From section` line of R1. `<commit>` is 8 hex digits of the card's base, a revision that holds the three sentences. Each list item quotes one whole sentence, its card id and issue included. A later review card adds its own section and `From section` line.

The archive index follows the guide's opening paragraph: one lead line, then one list item per history file, in the form `- [<name>](archive/operations-<topic>-history.md): read it when <condition>.` The lead line says current procedures are in this guide (Codex round 1, optional note). The index has no heading, so the guide's anchors and inventory test `acceptance 3` do not change. Each later card that creates a history file adds its item. The text is that of the prototype (`proto.diff`).

The inventory's quota row changes from `move: review` to `moved: review`. The sentence of the inventory text on row changes names the `moved: <topic>` form. Every other row stays.

Issue 1422: on 0f41ac95 the search gives 329 sentence hits with each line split independently. Split as one text, the guide gives 328. No sentence end lies between the hits of the `tool` and `release-health` rows of STOP reasons, so they form one sentence. The inventory text gains two sentences around its sentence-end rule: `The search splits each line of the guide into sentences independently.` before it, and `Each hit is one sentence that matches.` after it. The second sentence separates the 329 sentence hits from the 431 regex matches.

The test change:
- Inventory test `acceptance 2`: a `moved: <topic>` row's passages are in no line of the guide and each is in `docs/archive/operations-<topic>-history.md`. That file holds a line that starts ``From section "<heading>" of `docs/OPERATIONS.md` at `` and 8 hex digits. Other rows keep their check.
- New test `T0-OPS-ARCHIVE-QUOTA acceptance 2`: the lines before the first `##` heading hold at least one `](archive/` link. Each such line is one list item of the index form. The linked files are exactly the `docs/archive/operations-*-history.md` files.
- `tests/core/parse-guard.test.ts`: the tests "docs/OPERATIONS.md states how the word rule reads a retry-after unit (T0-PARSE-GUARD-FOLLOWUPS) [R6]", "docs/OPERATIONS.md and the CHANGELOG Unreleased section state the billing hold [R3]" and "docs/OPERATIONS.md names the hit your <name> limit phrase and issue 385 [R4]". Each keeps its name, since `docs/reliability/test-audit.json` names it. Each checks the guide for the sentence of the table and the archive for the original sentence. The third adds the original sentence as a literal and keeps its `/issue 385/` check. A lazy `archive()` reader keeps the file loadable on the base. No executable test changes.

Readers: the reader command of card T0-OPS-ARCHIVE-INVENTORY-2 gives 87 files on the prototype's base. Three read the changed paragraph: `parse-guard`, `pre-review` and `pre-review-limit-reset`. The DoD runs all three; check:tree runs `parse-guard`. No test reads the guide's opening lines. `tests/surface/prose.test.ts` caps the Sessions section only, and this card does not change it. The lane runs the reader command and `aidlc cards impact T0-OPS-ARCHIVE-QUOTA` on its base and reads each new reader.

## RED
The RED commit changes the two test files only, on a base where card T0-OPS-ARCHIVE-INVENTORY-2 has merged. Both files load: each test reads the archive after its guide assertion. The three parse-guard tests fail at `docs/OPERATIONS.md states the rule without its past clause`. `T0-OPS-ARCHIVE-QUOTA acceptance 2` fails at `the guide indexes the archive before its first section`. Inventory `acceptance 2` passes on the base, since no row says `moved:` yet; mutants M6 to M10 prove its new branch. No stand-in is needed.

## Mutants
Each is applied alone to the prototype.

| Id | Change | Fails |
|---|---|---|
| M1 | the archive leaves out the 30-minute sentence | parse-guard retry-after unit, acceptance 2 |
| M2 | the guide keeps " where it used to wait 30 minutes" | parse-guard retry-after unit, acceptance 2 |
| M3 | the guide's limit rule names no issue 385 | parse-guard hit your limit |
| M4 | the guide's billing rule names no issue #92 | parse-guard billing hold |
| M5 | the archive cuts "(issue 385)" from its sentence | parse-guard hit your limit, acceptance 2 |
| M6 | the `From section` line names "Pre-review" | acceptance 2 |
| M7 | the `From section` line names `HEAD` | acceptance 2 |
| M8 | the quota row says `move: review` | acceptance 2 |
| M9 | the quota row says `moved: hook` | acceptance 2 |
| M10 | the row "which no pattern matched before that card" says `moved: review` | acceptance 2 |
| M11 | no archive index | T0-OPS-ARCHIVE-QUOTA acceptance 2 |
| M12 | the index item after `## Setup` | T0-OPS-ARCHIVE-QUOTA acceptance 2 |
| M13 | the index item without its reading condition | T0-OPS-ARCHIVE-QUOTA acceptance 2 |
| M14 | an index item links `archive/operations-hook-history.md`, which does not exist | T0-OPS-ARCHIVE-QUOTA acceptance 2 |
| M15 | one index item with a second link | T0-OPS-ARCHIVE-QUOTA acceptance 2 |
| M16 | a history file that the index does not link | T0-OPS-ARCHIVE-QUOTA acceptance 2 |

## Size
The guide on 35557297 has 534,066 bytes and 1,159 lines. With the prototype it has 534,168 bytes and 1,162 lines. The index adds 276 bytes, the three clauses take out 196 and the two issue numbers add 22. The series cards after this one move the larger passages.

The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 52 lines outside this file, which leaves 47 for run records and R3 repairs. The issue 1422 sentences add no line. Card PRs 1420, 1425, 1427 and 1429 wrote 39 to 48 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/surface/pre-review.test.ts tests/surface/pre-review-limit-reset.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass. On the base with the test change alone, the tests of the RED section fail at its assertions.

## Draft evidence
In `_local/orch-2026-12-19/issue-1342/card3/`, on 35557297 plus the prototypes of cards 1 and 2: `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (M1 to M16, run by `mutants3.mjs`), `proto.diff`, `numstat.txt`, `size.txt`, `readers.txt`, `impact.txt`, `validate.txt`, and the Codex round `prompt-1.md` and `answer-1.txt` (AGREE).

Issue 1422 part, in `_local/orch-2026-12-19/issue-1422/` on a972581b: `recount.txt` (by `count.mjs` and `merge.mjs`), `validate.txt` and the Codex rounds. `proto.diff` also holds a literal test of the sentences, with its `red.txt`, `green.txt`, `dod.txt` and `mutants.txt`. Codex round 1 dropped that test: no program reads the text, so item 10 proves it by review.

## PR summary
### What
The guide states three quota hold rules of Pre-review (R2) without their past clauses. A new archive file keeps the original sentences.
### Why / Intent
Issue 1342 moves history out of `docs/OPERATIONS.md`. Issue 1422 asks the inventory to say how it counts hits.
### How / Behaviour
The guide opens with an archive index. The inventory quota row says `moved: review`, and its text states the line split and the hit unit.
### System impact
Documentation and tests only. No file under `src/` changes.
### Security
Not applicable: no code, input or secret changes.
### Tests and review
The inventory test checks each `moved:` row against the guide and its archive file. Three parse-guard tests check both texts.
### Risk
Low. The guide keeps each rule, its card and its issue.
### Ownership
The aidlc maintainers own the guide and the archive.
### Docs
`docs/OPERATIONS.md`, `docs/archive/operations-inventory.md` and the new `docs/archive/operations-review-history.md`.

## Attempt evidence
RED c753eca3, test files only (`_local/lanes/T0-OPS-ARCHIVE-QUOTA/red.txt`):
- `not ok 7 - docs/OPERATIONS.md states how the word rule reads a retry-after unit (T0-PARSE-GUARD-FOLLOWUPS) [R6]`: `error: 'docs/OPERATIONS.md states the rule without its past clause'`
- `not ok 3 - docs/OPERATIONS.md and the CHANGELOG Unreleased section state the billing hold [R3]`: `error: 'docs/OPERATIONS.md states the rule without its past clause'`
- `not ok 3 - docs/OPERATIONS.md names the hit your <name> limit phrase and issue 385 [R4]`: `error: 'docs/OPERATIONS.md states the rule without its past clause'`
- `not ok 13 - T0-OPS-ARCHIVE-QUOTA acceptance 2: before its first section the guide links each archive history file once, with a reading condition [R3]`: `error: 'the guide indexes the archive before its first section'`

| Item | Proof | Result |
|---|---|---|
| 1, 2, 4 | DoD: inventory, pre-review and pre-review-limit-reset tests | 84 pass, 0 fail |
| 3, 9 | `npm run typecheck` (check:tree runs parse-guard); `node --test tests/core/parse-guard.test.ts` | exit 0; 29 pass |
| 5 | RED list above | 4 tests fail at the named assertions |
| 6 | `mutants3.mjs` on the candidate | M1 to M16 each fail the named test |
| 7 | `wc -c -l` guide: base a833ce6c 542637 bytes 1172 lines; candidate 542739 bytes 1175 lines. `git show a833ce6c:docs/OPERATIONS.md` holds each archived sentence: held, held, held | pass |
| 8, 10 | Reviewer reads the diff. Recount on 0f41ac95: per line 329 sentences on 181 lines (431 matches); whole guide 328 | for R3 |

Guard sweep: the inventory test adds the `moved:` branch (M6 to M10 fail it) and the index test (M11 to M16 fail it).
