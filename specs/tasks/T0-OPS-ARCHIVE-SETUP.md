---
id: T0-OPS-ARCHIVE-SETUP
title: "docs/archive/operations-setup-history.md keeps the dated probe, incidents and counts of the Setup section, docs/OPERATIONS.md states those Setup rules without them and indexes the file (issue 1342, archive card 4)"
status: todo
branch: T0-OPS-ARCHIVE-SETUP
worktree: D:\wt\AIDLC\T0-OPS-ARCHIVE-SETUP
allow_paths:
  - docs/OPERATIONS.md
  - docs/archive/operations-setup-history.md
  - docs/archive/operations-inventory.md
  - tests/surface/config.test.ts
  - tests/surface/card.test.ts
  - tests/infra/stray-processes.test.ts
  - specs/tasks/T0-OPS-ARCHIVE-SETUP.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/surface/config.test.ts tests/surface/card.test.ts tests/infra/stray-processes.test.ts tests/surface/templates.test.ts tests/surface/init-base-ci.test.ts tests/surface/budget-doc.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/archive/operations-setup-history.md` shall hold one line ``From section "Setup" of `docs/OPERATIONS.md` at <commit>`` and, after it, one list item per Design table row: the row's card, then its archived text as the guide at `<commit>` states it.
  - R2. `docs/OPERATIONS.md` shall state each paragraph of the Design table without its moved text, with the card parenthesis the table gives.
  - R3. The archive index of `docs/OPERATIONS.md` shall hold one list item that links `archive/operations-setup-history.md`, with one reading condition.
  - R4. The six Setup rows of the inventory that say `move: setup` shall say `moved: setup`.
  - R5. Each test that the Design table names as a pin shall check the guide for its paragraph without the moved text and the archive for the archived text.
acceptance:
  - 1. `tests/surface/ops-archive-inventory.test.ts` test `acceptance 2` passes with the six Setup rows at `moved: setup`. [R1] [R4] [dod arm 2]
  - 2. Inventory test `T0-OPS-ARCHIVE-QUOTA acceptance 2` passes with the Setup history item in the index. [R3] [dod arm 2]
  - 3. The three tests of the RED section pass. [R1] [R2] [R5] [dod arm 2]
  - 4. `tests/surface/templates.test.ts`, `tests/surface/init-base-ci.test.ts` and `tests/surface/budget-doc.test.ts` pass, unchanged. [R2] [dod arm 2]
  - 5. RED on the base with the test change alone: the three tests of the RED section fail at the assertions it names, not at module load. Attempt evidence holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R2] [R5]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4] [R5]
  - 7. Attempt evidence holds `wc -c -l` of the guide on the base and at the candidate, and the output that shows `git show <commit>:docs/OPERATIONS.md` holds each archived text. [R1]
  - 8. Reviewer-verified against the diff: the guide keeps every sentence of the six paragraphs that the Design table does not move. No other guide sentence, executable test, test name or file outside `allow_paths` changes. [R2] [R5]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OPS-ARCHIVE-QUOTA]
budget: 51
tdd: true
sweep: "On 63f21673 with the prototypes of cards T0-OPS-ARCHIVE-INVENTORY, -INVENTORY-2 and -QUOTA: the reader command of card 2 gives 87 files, the five that build the path from segments included. Each string literal of tests/ was compared with the six changed guide lines (pins.mjs): config, card and stray-processes lose one; templates, init-base-ci and budget-doc read those lines and keep theirs. All 87 readers pass on the prototype. A marker sweep of the Setup section (setup-sweep.mjs) found no past or dated sentence outside the inventory rows that is not a current rule."
forbid:
  - network
  - "a change to any file under src/"
  - "a change to an executable test, or to a test name that docs/reliability/test-audit.json lists"
non_goals:
  - "the Setup rows that say `keep`: the old worktree root, the old-card budget rule, the owner ruling, the 2026-11-10 count and the 17-32 seconds stay in the guide"
  - "a `## Setup` heading in the archive file: all Setup rows move in this card, so the file has one source section"
  - "a reword of a kept sentence beyond the card parentheses of the Design table"
  - "a changelog fragment: the card moves documentation and changes no behaviour"
hygiene: "Prototype on 63f21673 plus the prototypes of cards 1 to 3: 46 lines outside the card file (guide 13, archive 12, inventory 12, config test 3, card test 3, stray-processes test 3). Budget 51 is about 110% of 46."
doc_sync: "docs/OPERATIONS.md: the card moves a dated probe, two incidents, a past limit, its counts and two past behaviours out of Setup and adds a Setup item to the archive index; the new file docs/archive/operations-setup-history.md keeps them. docs/ARCHITECTURE.md and README.md name no changed text."
---

# T0-OPS-ARCHIVE-SETUP

Issue: 1342

## Deliverable
`docs/OPERATIONS.md` states the six Setup rules of the inventory's Setup move rows without their history. `docs/archive/operations-setup-history.md` keeps that history as the guide stated it, each item after its card. The archive index links the new file.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A13.txt`) is the decision under the owner's delegation: READY, a series of cards, no size exception. This card is item 3 of its series, `T0-OPS-ARCHIVE-SETUP`. It creates the setup history file and moves the confirmed incident narratives and dated measurements of Setup. The guide keeps the current instructions, configuration and recovery steps of each paragraph.

## Design
The inventory's Setup rows with `move: setup` quote passages of six paragraphs. Each row of this table moves one text:

| Paragraph opens | Text that moves | The guide then states | Card of the archive item | Tests that read it |
|---|---|---|---|---|
| "The investigator's `tools:` line grants" | the four sentences from "A probe with Claude Code 2.1.346 on 2026-12-13" to the paragraph's end | the paragraph up to "in any git command of any session." | Card T0-AGENT-GIT-READONLY, issue 628 | none |
| "Agent files name a model and an effort" | the sentence "The implementer's model is named since card T1-IMPLEMENTER-MODEL: before it the implementer took the model of the session that started it, so the coordinator's model was also the implementer's." | "and the implementer on `opus` at `medium` (card T1-IMPLEMENTER-MODEL)." | Card T1-IMPLEMENTER-MODEL | `init-base-ci` reads the paragraph's start |
| "A key that gates behaviour refuses" | the sentence "A whitespace-only `preReview.answerMarker` used to read the whole stdout as if no marker were set." | the sentences before and after it, joined | Card T1-PARSE-GUARD | `config` pins it |
| "Card size (card T0-CARD-SIZE)." | the sentences "The limit was 250 until card T0-CARD-SIZE-150." and "On the records of 2026-11-28, ...", through "in 62 of 178." | "(`MAX_CODE_CARD_BUDGET` in `src/artifacts/card.ts`, card T0-CARD-SIZE-150)" | Card T0-CARD-SIZE-150 | `card` pins it; `budget-doc` reads the paragraph's start |
| "Local base against origin" | the clause ": on 2026-10-07 local main was 53 commits ahead and 4 behind, and PR 146 had rewritten a plan section those commits also edited." | "... conflicts with it when main is next synced." | Card T0-DOCTOR-BASE-SYNC-2 | `templates` pins the sentence up to "next synced" |
| "Stray processes (card T0-DOCTOR-STRAY-PROCESSES-2)" | the clause ": on 2026-11-12 four `python -` processes left by implementer agents had each run at a full CPU core for 8.8 to 21.9 hours while doctor reported nothing about them." | "... and to leave no process running." | Card T0-DOCTOR-STRAY-PROCESSES-2 | `stray-processes` pins it |

The archived text of a row is its moved sentences. For a moved clause it is the whole sentence that held it, as card T0-OPS-ARCHIVE-QUOTA did. The card parenthesis keeps each moved card id in the guide. The probe row quotes only the first of its four sentences; the other three report that probe's result. The guide keeps the grant and the deny rules, and `docs/LESSONS.md` keeps the probe's lesson (2026-12-13, T0-AGENT-GIT-READONLY).

The archive file has a title, one line on what it holds, the `From section` line of R1, and the six items in the table's order. An item is `- <card>: "<archived text>"`, where `<card>` is the table's card cell: the card whose PR added that text to the guide. Four archived texts name no card, so the label keeps the reference. `<commit>` is 8 hex digits of the card's base, a revision that holds the six texts. The file has no `##` heading (non-goals).

The index item follows the review item: `- [Setup history](archive/operations-setup-history.md): read it when you need the dated probe, incident or count behind a Setup rule.`

The six rows change from `move: setup` to `moved: setup`, by the Series rule of card T0-OPS-ARCHIVE-INVENTORY. Every other row and the inventory text stay. The inventory test needs no change: card T0-OPS-ARCHIVE-QUOTA added its `moved:` branch and the index check.

The test change, names unchanged:
- `tests/surface/config.test.ts`, "docs/OPERATIONS.md and the CHANGELOG Unreleased section state the refused blank values and the doctor config error [R1] [R2]": the guide holds sentences 1 and 3 of `opsSentences` joined by a space, and the archive holds sentence 2.
- `tests/surface/card.test.ts`, "docs/OPERATIONS.md, the CHANGELOG Unreleased section and both card templates carry the rule [R5]": the paragraph literal is the guide's new line, and the archive holds the two moved sentences.
- `tests/infra/stray-processes.test.ts`, "the documents state the check [R12]": `P1` ends at "no process running.", and the archive holds the whole stray-process sentence.

Each test reads the archive after its guide assertion. No executable test changes. `tests/surface/prose.test.ts` caps the Sessions section only, and this card does not change it. The lane runs the reader command and `aidlc cards impact T0-OPS-ARCHIVE-SETUP` on its base and reads each new reader.

## RED
The RED commit changes the three test files only, on a base where card T0-OPS-ARCHIVE-QUOTA has merged. Each file loads, since each test reads the archive after its guide assertion. The config test fails at `docs/OPERATIONS.md states the rule without the answerMarker history`. The card test fails at `docs/OPERATIONS.md holds: <paragraph>`. The stray-processes test fails at `docs/OPERATIONS.md`, the `holdsP1` check. The inventory tests pass on the base, since no Setup row says `moved:` yet; the mutants prove their checks. No stand-in is needed.

## Mutants
Each is applied alone to the prototype.

| Id | Change | Fails |
|---|---|---|
| M1 | the guide keeps the probe passage | acceptance 2 |
| M2 | the archive leaves out the probe item | acceptance 2 |
| M3 | the guide keeps the answerMarker sentence | config, acceptance 2 |
| M4 | the archive leaves out the answerMarker item | config, acceptance 2 |
| M5 | the archive cuts the 2026-11-28 counts | card, acceptance 2 |
| M6 | the guide's card-size parenthesis names no T0-CARD-SIZE-150 | card |
| M7 | the guide keeps the 2026-10-07 clause | acceptance 2 |
| M8 | the guide keeps the 2026-11-12 clause | stray-processes, acceptance 2 |
| M9 | the archive's stray item quotes the clause only | stray-processes |
| M10 | the `From section` line names "Set up" | acceptance 2 |
| M11 | the `From section` line names `HEAD` | acceptance 2 |
| M12 | the 2026-10-07 row says `move: setup` | acceptance 2 |
| M13 | the 2026-10-07 row says `moved: loop` | acceptance 2 |
| M14 | the Setup keep row says `moved: setup` | acceptance 2 |
| M15 | no Setup index item | T0-OPS-ARCHIVE-QUOTA acceptance 2 |
| M16 | the Setup index item without its reading condition | T0-OPS-ARCHIVE-QUOTA acceptance 2 |

## Size
The guide on 63f21673 has 534,602 bytes and 1,159 lines. With the prototypes of cards 1 to 3 it has 534,704 bytes and 1,162 lines. With this card's prototype it has 533,505 bytes and 1,163 lines. The six moves take out 1,384 bytes, the index item adds 134 and the two card parentheses add 51.

The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 46 lines outside this file, which leaves 53 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/surface/config.test.ts tests/surface/card.test.ts tests/infra/stray-processes.test.ts tests/surface/templates.test.ts tests/surface/init-base-ci.test.ts tests/surface/budget-doc.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass. On the base with the test change alone, the tests of the RED section fail at its assertions.

## Draft evidence
In `_local/orch-2026-12-19/issue-1342/card4/`, on 63f21673 plus the prototypes of cards 1 to 3: `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (M1 to M16, run by `mutants4.mjs`), `proto.diff`, `red-tests.diff`, `numstat.txt`, `size.txt`, `held.txt` (by `held.mjs`), `readers.txt`, `readers-run.txt`, `pins-base.txt` (by `pins.mjs`), `setup-sweep.txt` (by `setup-sweep.mjs`), `impact.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary
### What
The Setup section of the guide states six rules without their dated probe, incidents and counts. A new archive file keeps those texts.
### Why / Intent
Issue 1342 moves history out of `docs/OPERATIONS.md`. This is archive card 4 of that series.
### How / Behaviour
The archive index links the new file. The six inventory rows say `moved: setup`, and two card parentheses keep the moved card ids.
### System impact
Documentation and tests only. No file under `src/` changes.
### Security
Not applicable: no code, input or secret changes.
### Tests and review
The inventory test checks each `moved:` row against the guide and the archive. Three pins check the guide and the archive text.
### Risk
Low. The guide keeps every current rule of the six paragraphs.
### Ownership
The aidlc maintainers own the guide and the archive.
### Docs
`docs/OPERATIONS.md`, `docs/archive/operations-inventory.md` and the new `docs/archive/operations-setup-history.md`.

## Attempt evidence
RED a6abc81e, test files only (`_local/lanes/T0-OPS-ARCHIVE-SETUP/red.txt`, typecheck exit 0):
- `not ok 19 - the documents state the check [R12]`: `error: 'docs/OPERATIONS.md'`
- `not ok 5 - docs/OPERATIONS.md, the CHANGELOG Unreleased section and both card templates carry the rule [R5]`: `` error: 'docs/OPERATIONS.md holds: Card size (card T0-CARD-SIZE). `aidlc cards validate` reports `[CARD-SIZE]` for a card whose `allow_paths` holds an entry that starts with a `codePaths` entry of `aidlc.config.json` (a list of non-blank strings, by default `src/` alone; an empty list checks no card; an entry is compared as text, so `lib/` reads `lib/foo.ts` and not `library/foo.ts`; backslashes read as slashes and a leading `./` removed on both sides) and whose `budget` is above 150 (`MAX_CODE_CARD_BUDGET` in `src/artifacts/card.ts`, card T0-CARD-SIZE-150): blocking on a card that is neither `merged` nor superseded and has no non-blank `size_exception`, a warning otherwise. `size_exception` is a front-matter line that records who approved the larger card and why, read from its own line as a YAML scalar (quote it): a value that does not parse alone or is not a non-blank string, such as a bare comment, an empty block scalar or a number, is no exception. Split the card instead where you can; the draft cards that `aidlc cards project` renders get `budget: 150` when none is given. A card with no entry under a `codePaths` prefix or no `budget` is not checked, and the ship paths read `budget` as before.' ``
- `not ok 6 - docs/OPERATIONS.md and the CHANGELOG Unreleased section state the refused blank values and the doctor config error [R1] [R2]`: `error: 'docs/OPERATIONS.md states the rule without the answerMarker history'`

| Item | Proof | Result |
|---|---|---|
| 1 to 4 | DoD: inventory, config, card, stray-processes, templates, init-base-ci, budget-doc tests | 316 pass, 0 fail |
| 5 | RED list above | 3 tests fail at the named assertions |
| 6 | `mutants.mjs` on the candidate | M1 to M16 each fail the named test |
| 7 | `wc -c -l` guide: base 9fe1fd28 543882 bytes 1177 lines; candidate 542683 bytes 1178 lines. `git show 9fe1fd28:docs/OPERATIONS.md` holds each of the six archived texts (`held.mjs`, lines below) | pass |
| 8 | Reviewer reads the diff | for R3 |
| 9 | `npm run typecheck` (check:tree included) | exit 0 |

Item 7, `held.txt`:
- `` held at 9fe1fd28: - Card T0-AGENT-GIT-READONLY, issue 628: "A probe ... (565 chars) ``
- `` held at 9fe1fd28: - Card T1-IMPLEMENTER-MODEL: "The implementer's mo... (193 chars) ``
- `` held at 9fe1fd28: - Card T1-PARSE-GUARD: "A whitespace-only `preRevi... (98 chars) ``
- `` held at 9fe1fd28: - Card T0-CARD-SIZE-150: "The limit was 250 until ... (234 chars) ``
- `` held at 9fe1fd28: - Card T0-DOCTOR-BASE-SYNC-2: "Card branches start... (318 chars) ``
- `` held at 9fe1fd28: - Card T0-DOCTOR-STRAY-PROCESSES-2: "CLAUDE.md (Ha... (378 chars) ``

Guard sweep: the three pins add an archive check each (M4, M5, M9 fail them) and a guide check without the moved text (M3, M6, M8 fail them).
