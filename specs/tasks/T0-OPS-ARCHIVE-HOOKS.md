---
id: T0-OPS-ARCHIVE-HOOKS
title: "docs/archive/operations-hook-history.md keeps the lazy-load measurement and three superseded hook failures of the Hooks section, docs/OPERATIONS.md states those Hooks rules without them and indexes the file (issue 1342, archive card 5, part 1 of 2)"
status: todo
branch: T0-OPS-ARCHIVE-HOOKS
worktree: D:\wt\AIDLC\T0-OPS-ARCHIVE-HOOKS
allow_paths:
  - docs/OPERATIONS.md
  - docs/archive/operations-hook-history.md
  - docs/archive/operations-inventory.md
  - tests/surface/hook-lazy.test.ts
  - tests/surface/notebook-edit-guards.test.ts
  - specs/tasks/T0-OPS-ARCHIVE-HOOKS.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/surface/hook-lazy.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/hooks.test.ts tests/surface/hook-git-prefetch.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/archive/operations-hook-history.md` shall hold one line ``From section "Hooks" of `docs/OPERATIONS.md` at <commit>`` and, after it, one list item per Design table row: the row's card, then its archived text as the guide at `<commit>` states it.
  - R2. `docs/OPERATIONS.md` shall state each paragraph of the Design table without its moved text, as the table's column "The guide then states" gives.
  - R3. The archive index of `docs/OPERATIONS.md` shall hold one list item that links `archive/operations-hook-history.md`, with one reading condition.
  - R4. The inventory shall mark the four Hooks rows of the Design table `moved: hook`, with every other Hooks row's disposition unchanged.
  - R5. Each test that the Design table names as a pin shall check the guide for its paragraph without the moved text and the archive for the archived text.
acceptance:
  - 1. `tests/surface/ops-archive-inventory.test.ts` test `acceptance 2` passes with the four rows at `moved: hook`. [R1] [R4] [dod arm 2]
  - 2. Inventory test `T0-OPS-ARCHIVE-QUOTA acceptance 2` passes with the Hook history item in the index. [R3] [dod arm 2]
  - 3. The two tests of the RED section pass. [R1] [R2] [R5] [dod arm 2]
  - 4. `tests/surface/hooks.test.ts` and `tests/surface/hook-git-prefetch.test.ts` pass, unchanged. [R2] [dod arm 2]
  - 5. RED on the base with the test change alone: the two tests of the RED section fail at the assertions it names, not at module load. Attempt evidence holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R2] [R5]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4] [R5]
  - 7. Attempt evidence holds `wc -c -l` of the guide on the base and at the candidate, and the output that shows `git show <commit>:docs/OPERATIONS.md` holds each archived text. [R1]
  - 8. Reviewer-verified against the diff: the guide keeps every sentence of the four paragraphs that the Design table does not move or rewrite. No other guide sentence, executable test, test name or file outside `allow_paths` changes. [R2] [R5]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OPS-ARCHIVE-SETUP]
budget: 44
tdd: true
sweep: "On 561e9e2b with the prototypes of cards T0-OPS-ARCHIVE-INVENTORY, -INVENTORY-2, -QUOTA and -SETUP: the reader command of card 2 gives 87 files, the five that build the path from segments included; all 87 pass on the prototype of both parts (readers-run.txt). A search of every file of tests/ for each 24-character window of the eight changed guide lines (windows.mjs) found two pins, hook-lazy and notebook-edit-guards; its other hits are comments and CHANGELOG literals. A marker sweep of the Hooks section (hooks-sweep.mjs) found no superseded failure outside the rows. A reading of the section found one, which this card keeps (non_goals)."
forbid:
  - network
  - "a change to any file under src/"
  - "a change to an executable test, or to a test name that docs/reliability/test-audit.json lists"
non_goals:
  - "the four Hooks move rows from \"A guard that throws (card T0-HOOK-FAIL-CLOSED)\" on, guide line 569 on 7c3f911d: card T0-OPS-ARCHIVE-HOOKS-2 moves them"
  - "the Hooks keep row: the 0.2 s and 1.4 s timings, the 0.1.0 upgrade step, the earlier patterns, the rewire of a repository wired before this card, the decision order, the lease released before that card and the 40 ms stay in the guide"
  - "the build paragraph's sentence \"Under `tsc` a hook could load a module emptied for its rewrite\": the inventory has no row for it, and a bare `tsc` still writes dist/ in place. Card T0-OPS-ARCHIVE-VERIFY or a REMAINDER card decides it."
  - "a `## Hooks` heading in the archive file: both parts move passages of one section"
  - "a reword of a kept sentence beyond the Design table"
  - "a changelog fragment: the card moves documentation and changes no behaviour"
hygiene: "Prototype on 561e9e2b plus the prototypes of cards 1 to 4: 40 lines outside the card file (guide 9, archive 10, inventory 8, hook-lazy test 10, notebook-edit-guards test 3). Budget 44 is about 110% of 40."
doc_sync: "docs/OPERATIONS.md: the card moves a measurement and three superseded hook failures out of Hooks and adds a Hooks item to the archive index; the new file docs/archive/operations-hook-history.md keeps them. docs/ARCHITECTURE.md and README.md name no changed text."
---

# T0-OPS-ARCHIVE-HOOKS

Issue: 1342

## Deliverable
`docs/OPERATIONS.md` states four Hooks rules of the inventory's Hooks move rows without their history. `docs/archive/operations-hook-history.md` keeps that history as the guide stated it, each item after its card. The archive index links the new file.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A13.txt`) is the decision under the owner's delegation: READY, a series of cards, no size exception. This card is part 1 of item 4 of its series, `T0-OPS-ARCHIVE-HOOKS`. It creates the hook history file and moves descriptions of superseded hook failures and the lazy-load measurement. The guide keeps the current failure behaviour, the guard order and the supported downstream refresh steps.

Card T0-OPS-ARCHIVE-INVENTORY-2 forecast about 54 lines for the eight Hooks move rows, with a split at guide line 569 on 7c3f911d if over. The prototype of all eight rows has 65 lines; with 35 to 45 lines of run records that passes 99. So the rows before that line are this card, and card T0-OPS-ARCHIVE-HOOKS-2 moves the four after it.

## Design
Each row of this table moves one text of one paragraph of Hooks:

| Paragraph opens | Text that moves | The guide then states | Card of the archive item | Tests that read it |
|---|---|---|---|---|
| "What a hook process loads (card T0-HOOK-LAZY-2)" | the sentence from "Measured on Windows in two interleaved runs of 15" to the paragraph's end | the paragraph's first two sentences | Card T0-HOOK-LAZY-2 | `hook-lazy` pins the paragraph |
| "Which GitHub and OpenAI token forms `secrets-guard` denies" | the sentence "Before that card the Anthropic, ... can now get the reason of an earlier entry." | "A text that holds tokens of several entries can get the reason of an earlier entry." in its place | Card T0-SECRET-PLACEHOLDER-READ, issue 649 | none |
| "A NotebookEdit tool call (card T0-NOTEBOOK-EDIT-GUARDS, issue 625)" | the sentence "Before this card the dispatcher selected no guard for a NotebookEdit, ..." | the sentences before and after it, joined; the upgrade step "`aidlc init` run again on a repository wired before this card" stays | Card T0-NOTEBOOK-EDIT-GUARDS, issue 625 | `notebook-edit-guards` pins the paragraph |
| "When the hook entry has started the early lookup" | the sentence "Before that card, on an event whose guards did not wait for the lookup, ..." | "(card T0-HOOK-EXIT-AFTER-LOOKUP, issue 645)" and the sentences before and after it, joined | Card T0-HOOK-EXIT-AFTER-LOOKUP, issue 645 | none |

The archived text of a row is its whole moved sentence. The token-forms sentence ends with a current rule. The guide keeps that rule as its own sentence, without "now", which only compared it with the past. The lookup sentence names issue 645, so its card parenthesis takes the issue, as in card T0-OPS-ARCHIVE-QUOTA.

The archive file has a title, one line on what it holds, the `From section` line of R1, and the four items in the table's order. An item is `- <card>: "<archived text>"`, where `<card>` is the table's card cell. `<commit>` is 8 hex digits of the card's base, a revision that holds the four texts. The text is that of the prototype (`proto.diff`). Card T0-OPS-ARCHIVE-HOOKS-2 adds its own `From section` line and items after them.

The index item follows the Setup item: `- [Hook history](archive/operations-hook-history.md): read it when you need the past failure or measurement behind a Hooks rule.`

The four rows that quote "Measured on Windows in two interleaved runs of 15", "Before that card the Anthropic", "Before this card the dispatcher selected no guard" and "Before that card, on an event whose guards did not wait" change from `move: hook` to `moved: hook`, by the Series rule of card T0-OPS-ARCHIVE-INVENTORY. Every other row and the inventory text stay. The inventory test needs no change.

The test change, names unchanged:
- `tests/surface/hook-lazy.test.ts`, "T0-HOOK-LAZY-2 acceptance 5: the docs carry every sentence this card adds, and removing any one of them fails [R4]": `HOOKS_PARAGRAPH` is the guide's new paragraph, and a constant `MEASURED` holds the moved sentence. `docsHold` takes the archive as an optional fifth argument and checks it for `MEASURED` after the paragraph check. A removal of `MEASURED` from the archive joins the removal list, so `REMOVALS` stays 8.
- `tests/surface/notebook-edit-guards.test.ts`, "acceptance 9: OPERATIONS has the NotebookEdit paragraph right after the T1-PS-GUARD-WIRE paragraph [R8]": the paragraph literal is the guide's new line, and the archive holds the moved sentence.

No executable test changes. `tests/surface/notebook-edit-guards.test.ts` builds the guide's path from segments, so `aidlc cards impact` does not list it; the reader command does. `tests/surface/prose.test.ts` caps the Sessions section only, and this card does not change it. The lane runs the reader command and `aidlc cards impact T0-OPS-ARCHIVE-HOOKS` on its base and reads each new reader.

## RED
The RED commit changes the two test files only, on a base where card T0-OPS-ARCHIVE-SETUP has merged. Each file loads, since each test reads the archive after its guide assertion. The hook-lazy test fails at `the doc texts this card adds are present whole`. The notebook-edit-guards test fails at the `assert.equal` of the NotebookEdit paragraph. The inventory tests pass on the base, since no Hooks row says `moved:` yet; the mutants prove their checks. No stand-in is needed.

## Mutants
Each is applied alone to the prototype.

| Id | Change | Fails |
|---|---|---|
| M1 | the guide keeps the measured sentence | hook-lazy, acceptance 2 |
| M2 | the archive leaves out the measured item | hook-lazy, acceptance 2 |
| M3 | the archive's measured item keeps its first clause only | hook-lazy |
| M4 | the guide keeps the placeholder sentence | acceptance 2 |
| M5 | the archive leaves out the placeholder item | acceptance 2 |
| M6 | the guide keeps the NotebookEdit sentence | notebook-edit-guards, acceptance 2 |
| M7 | the archive leaves out the NotebookEdit item | notebook-edit-guards, acceptance 2 |
| M8 | the guide also drops the NotebookEdit upgrade step | notebook-edit-guards, acceptance 2 |
| M9 | the guide keeps the lookup sentence | acceptance 2 |
| M10 | the archive leaves out the lookup item | acceptance 2 |
| M11 | the `From section` line names "Hook" | acceptance 2 |
| M12 | the `From section` line names `HEAD` | acceptance 2 |
| M13 | the measured row says `move: hook` | acceptance 2 |
| M14 | the measured row says `moved: setup` | acceptance 2 |
| M15 | the row "Before this card the entry exited 0" says `moved: hook` | acceptance 2 |
| M16 | the Hooks keep row says `moved: hook` | acceptance 2 |
| M17 | no Hook index item | T0-OPS-ARCHIVE-QUOTA acceptance 2 |
| M18 | the Hook index item without its reading condition | T0-OPS-ARCHIVE-QUOTA acceptance 2 |

## Size
The guide on 561e9e2b has 534,602 bytes and 1,159 lines. With the prototypes of cards 1 to 4 it has 533,505 bytes and 1,163 lines. With this card's prototype it has 532,789 bytes and 1,164 lines. The moves and the two rewrites take out 845 bytes, and the index item adds 129.

The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 40 lines outside this file, which leaves 59 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/surface/hook-lazy.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/hooks.test.ts tests/surface/hook-git-prefetch.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass. On the base with the test change alone, the tests of the RED section fail at its assertions.

## Draft evidence
In `_local/orch-2026-12-19/issue-1342/card5/`, on 561e9e2b plus the prototypes of cards 1 to 4: `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (M1 to M18, run by `mutants5.mjs`), `proto.diff`, `red-tests.diff`, `numstat-1.txt`, `size.txt`, `held.txt` (by `held5.mjs`), `readers.txt`, `readers-run.txt`, `windows.txt` (by `windows.mjs`), `hooks-sweep.txt` (by `hooks-sweep.mjs`), `impact.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary
### What
The Hooks section of the guide states four rules without a past measurement and three superseded failures. A new archive file keeps those texts.
### Why / Intent
Issue 1342 moves history out of `docs/OPERATIONS.md`. This card is part 1 of the Hooks moves.
### How / Behaviour
The archive index links the new file. The four inventory rows say `moved: hook`.
### System impact
Documentation and tests only. No file under `src/` changes.
### Security
Not applicable: no code, input or secret changes.
### Tests and review
The inventory test checks each `moved:` row against the guide and the archive. Two pins check the guide paragraph and the archive text.
### Risk
Low. The guide keeps every current rule of the four paragraphs.
### Ownership
The aidlc maintainers own the guide and the archive.
### Docs
`docs/OPERATIONS.md`, `docs/archive/operations-inventory.md` and the new `docs/archive/operations-hook-history.md`.

## Attempt evidence
RED 24ca178c, test files only (`_local/lanes/T0-OPS-ARCHIVE-HOOKS/red.txt`):
- `not ok 7 - T0-HOOK-LAZY-2 acceptance 5: the docs carry every sentence this card adds, and removing any one of them fails [R4]`: `error: 'the doc texts this card adds are present whole'`
- `not ok 6 - acceptance 9: OPERATIONS has the NotebookEdit paragraph right after the T1-PS-GUARD-WIRE paragraph [R8]`: `error: |-` then `Expected values to be strictly equal:`

| Item | Proof | Result |
|---|---|---|
| 1 to 4 | DoD: typecheck, inventory, hook-lazy, notebook-edit-guards, hooks, hook-git-prefetch tests | typecheck exit 0; 130 tests, 126 pass, 0 fail |
| 5 | RED list above | 2 tests fail at the named assertions |
| 6 | `mutants5.mjs` on the candidate | M1 to M18 each fail the named test |
| 7 | `wc -c -l` guide: base 7a118135 544214 bytes 1180 lines; candidate d2bc5361 543498 bytes 1181 lines, each read from `git show <sha>:docs/OPERATIONS.md`. `git show 7a118135:docs/OPERATIONS.md` holds each archived text once (lines below) | pass |
| 8 | Reviewer reads the diff | for R3 |
| 9 | `npm run typecheck` (check:tree included) | exit 0 |

Item 7, `size.txt` (`grep -cF` of each archived text in `git show 7a118135:docs/OPERATIONS.md`):
- Card T0-HOOK-LAZY-2, count 1: "Measured on Windows in two interleaved runs of 15: each hook event takes about 35 ms less (PreToolUse Bash 217 ms to 180 ms and 208 ms to 174 ms) and loads 109 to 113 modules instead of 189."
- Card T0-SECRET-PLACEHOLDER-READ, issue 649, count 1: "Before that card the Anthropic, `sk-`, AWS, `ghp_`, `github_pat_`, Slack and inline-assignment entries passed over a token that starts inside one of their placeholder matches; a text that holds tokens of several entries can now get the reason of an earlier entry."
- Card T0-NOTEBOOK-EDIT-GUARDS, issue 625, count 1: "Before this card the dispatcher selected no guard for a NotebookEdit, the matcher did not name it, and no guard read `notebook_path` or `new_source`."
- Card T0-HOOK-EXIT-AFTER-LOOKUP, issue 645, count 1: "Before that card, on an event whose guards did not wait for the lookup, the process could end while git was still running with the hook's working directory, which is the event's directory when the hook runs there, as its working directory; on Windows that directory then could not be removed for some tens of milliseconds (issue 645)."

Guard sweep: the two pins add an archive check each (M2, M3, M7 fail them) and a guide check without the moved text (M1, M6, M8 fail them).
