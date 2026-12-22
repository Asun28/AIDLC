---
id: T0-OPS-ARCHIVE-HOOKS-2
title: "docs/archive/operations-hook-history.md also keeps the superseded failures of the four fail-closed paragraphs of Hooks, and docs/OPERATIONS.md states those rules without them (issue 1342, archive card 5, part 2 of 2)"
status: todo
branch: T0-OPS-ARCHIVE-HOOKS-2
worktree: D:\wt\AIDLC\T0-OPS-ARCHIVE-HOOKS-2
allow_paths:
  - docs/OPERATIONS.md
  - docs/archive/operations-hook-history.md
  - docs/archive/operations-inventory.md
  - specs/tasks/T0-OPS-ARCHIVE-HOOKS-2.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/surface/hooks.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. After the items of card T0-OPS-ARCHIVE-HOOKS, `docs/archive/operations-hook-history.md` shall hold one line ``From section "Hooks" of `docs/OPERATIONS.md` at <commit>`` and one item per Design table row: its card, then its text as the guide at `<commit>` states it.
  - R2. `docs/OPERATIONS.md` shall state each paragraph of the Design table without its moved text, as the table's column "The guide then states" gives.
  - R3. The inventory shall mark the four Hooks rows of the Design section `moved: hook`, leaving no Hooks row marked `move: hook`.
acceptance:
  - 1. `tests/surface/ops-archive-inventory.test.ts` test `acceptance 2` passes with the four rows at `moved: hook`. [R1] [R3] [dod arm 2]
  - 2. Inventory test `T0-OPS-ARCHIVE-QUOTA acceptance 2` and `tests/surface/hooks.test.ts` pass, unchanged. [R2] [dod arm 2]
  - 3. RED on the base with the inventory rows alone: `acceptance 2` fails at `"Before this card the entry exited 0" left the guide for moved: hook`, not at module load. Attempt evidence holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R2] [R3]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3]
  - 5. Attempt evidence holds `wc -c -l` of the guide on the base and at the candidate, and the output that shows `git show <commit>:docs/OPERATIONS.md` holds all six archived texts whole, `<commit>` read from this card's own `From section` line. [R1]
  - 6. Reviewer-verified against the diff: the guide keeps every sentence of the four paragraphs that the Design table does not move or rewrite, the `Stop` and `UserPromptSubmit` behaviour included. No test, no other guide sentence and no file outside `allow_paths` changes. [R2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OPS-ARCHIVE-HOOKS]
budget: 28
tdd: true
sweep: "On 561e9e2b with the prototypes of cards T0-OPS-ARCHIVE-INVENTORY, -INVENTORY-2, -QUOTA, -SETUP and -HOOKS: all 87 files of the reader command pass on this card's prototype (readers-run.txt). A search of every file of tests/ for each 24-character window of the four changed guide lines (windows.mjs) found no pin; its hits are kept text of the fail-closed paragraph in literals of hook-lazy and a code comment of hook-stdin-eof. tests/surface/hook-cwd-fail-closed.test.ts acceptance 5, which runs on POSIX only, shows that bin/aidlc-hook.js blocks the removed-directory case with the line the rewritten sentence names."
forbid:
  - network
  - "a change to any file under src/ or tests/"
non_goals:
  - "the four Hooks rows that card T0-OPS-ARCHIVE-HOOKS moved, and the archive index item it added"
  - "the Hooks keep row: its passages stay in the guide"
  - "the sentences that say \"as before\" in the four paragraphs, such as \"On any other event such a throw behaves as before\": each states current behaviour, and the inventory has no row for them"
  - "a test change: no test reads the changed text (sweep)"
  - "a changelog fragment: the card moves documentation and changes no behaviour"
hygiene: "Prototype on the prototype of card T0-OPS-ARCHIVE-HOOKS: 25 lines outside the card file (guide 8, archive 9, inventory 8). Budget 28 is about 110% of 25."
doc_sync: "docs/OPERATIONS.md: the card moves the superseded failures of four fail-closed paragraphs out of Hooks; docs/archive/operations-hook-history.md keeps them. docs/ARCHITECTURE.md and README.md name no changed text."
---

# T0-OPS-ARCHIVE-HOOKS-2

Issue: 1342

## Deliverable
`docs/OPERATIONS.md` states the four fail-closed rules of the inventory's last Hooks move rows without their history. `docs/archive/operations-hook-history.md` keeps that history as the guide stated it, each item after its card.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A13.txt`) is the decision under the owner's delegation: READY, a series of cards, no size exception. This card is part 2 of item 4 of its series, `T0-OPS-ARCHIVE-HOOKS`. Card T0-OPS-ARCHIVE-INVENTORY-2 forecast a split of that item at guide line 569 on 7c3f911d if its prototype passed 54 lines. The prototype of all eight Hooks rows has 65 lines. So card T0-OPS-ARCHIVE-HOOKS moves the four rows before that line, and this card moves the four from it. The guide keeps the current failure behaviour of each paragraph.

## Design
Each row of this table moves one text of one paragraph of Hooks:

| Paragraph opens | Text that moves | The guide then states | Card of the archive item |
|---|---|---|---|
| "A guard that throws (card T0-HOOK-FAIL-CLOSED)" | the sentence "Before this card the entry exited 0 and `aidlc hook` exited 1, and Claude Code runs the tool on both." | the sentences before and after it, joined | Card T0-HOOK-FAIL-CLOSED |
| the same paragraph | the clause "; before this card the entry read for at most 2 s, a cut event did not parse and the tool call ran" | the sentence "The three entries, ..." up to "still reaches the guards." | Card T0-HOOK-STDIN-EOF |
| "A config load that throws under `aidlc hook <name>`" | the sentence "Before this card the throw reached `bin/aidlc.js`, which exited 1, and Claude Code ran the tool call." | the sentences before and after it, joined | Card T0-HOOK-NAME-FAIL-CLOSED, issue 597 |
| "A process directory that cannot be read under `aidlc hook <name>`" | the sentence "Before this card the command exited 1, and Claude Code ran the tool call." | the sentences before and after it, joined | Card T0-HOOK-CWD-FAIL-CLOSED, issue 660 |
| the same paragraph | the clause "before this card," of the sentence "`bin/aidlc-hook.js` blocked this case before this card, with the same line." | "`bin/aidlc-hook.js` blocks this case with the same line." | Card T0-HOOK-CWD-FAIL-CLOSED, issue 660 |
| "A dispatcher that cannot start (card T0-HOOK-START-BLOCK, issue 622)" | the sentence "Before this card such a failure let the tool call run." | the sentences before and after it, joined | Card T0-HOOK-START-BLOCK, issue 622 |

The archived text of a row is its moved sentence. For a moved clause it is the whole sentence that held it, as card T0-OPS-ARCHIVE-QUOTA did. Every card id and issue stays in the guide in its paragraph's parenthesis. The inventory's row "Before this card the command exited 1" names the rewrite of the `bin/aidlc-hook.js` sentence in its evidence. `tests/surface/hook-cwd-fail-closed.test.ts` acceptance 5 shows the present tense holds on POSIX; it skips on Windows.

After the items of card T0-OPS-ARCHIVE-HOOKS, the archive file gets a blank line, the `From section` line of R1, a blank line and the six items. The items follow the table's order. An item is `- <card>: "<archived text>"`. `<commit>` is 8 hex digits of this card's base, a revision that holds the six texts. The text is that of the prototype (`proto-2.diff`). The title, the line on what the file holds and the index item of card T0-OPS-ARCHIVE-HOOKS cover these items, so they stay.

The four rows that quote "Before this card the entry exited 0", "Before this card the throw reached", "Before this card the command exited 1" and "Before this card such a failure let the tool call run." change from `move: hook` to `moved: hook`, by the Series rule of card T0-OPS-ARCHIVE-INVENTORY. Every other row and the inventory text stay. No test changes: no test reads the changed text (sweep). `tests/surface/prose.test.ts` caps the Sessions section only, and this card does not change it. The lane runs the reader command and `aidlc cards impact T0-OPS-ARCHIVE-HOOKS-2` on its base and reads each new reader.

## RED
The RED commit changes the four inventory rows only, on a base where card T0-OPS-ARCHIVE-HOOKS has merged. The rows are the inventory test's expectations, and the test loads. `acceptance 2` fails at `"Before this card the entry exited 0" left the guide for moved: hook`. No stand-in is needed.

## Mutants
Each is applied alone to the prototype.

| Id | Change | Fails |
|---|---|---|
| N1 | the guide keeps the exit 0 sentence | acceptance 2 |
| N2 | the guide keeps the 2 s stdin clause | acceptance 2 |
| N3 | the archive leaves out the stdin item | acceptance 2 |
| N4 | the guide keeps the throw sentence | acceptance 2 |
| N5 | the archive leaves out the throw item | acceptance 2 |
| N6 | the guide keeps the removed-directory exit 1 sentence | acceptance 2 |
| N7 | the archive leaves out that exit 1 item | acceptance 2 |
| N8 | the guide keeps the `onFailure` sentence | acceptance 2 |
| N9 | the archive leaves out the `onFailure` item | acceptance 2 |
| N10 | the `onFailure` row says `move: hook` | acceptance 2 |
| N11 | the throw row says `moved: review` | acceptance 2 |
| N12 | the Hooks keep row says `moved: hook` | acceptance 2 |

The inventory test checks the quoted passages, not whole archived sentences, and accepts card T0-OPS-ARCHIVE-HOOKS's `From section` line. So acceptance 5 checks this card's own `From section` line and all six whole items.

## Size
The guide on 561e9e2b has 534,602 bytes and 1,159 lines. With the prototypes of cards 1 to 4 and of card T0-OPS-ARCHIVE-HOOKS it has 532,789 bytes and 1,164 lines. With this card's prototype it has 532,339 bytes and 1,164 lines: the moves take out 450 bytes.

The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 25 lines outside this file, which leaves 74 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/surface/hooks.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass. On the base with the inventory rows alone, `acceptance 2` fails at the assertion of the RED section.

## Draft evidence
In `_local/orch-2026-12-19/issue-1342/card5/`, on 561e9e2b plus the prototypes of cards 1 to 4 and of card T0-OPS-ARCHIVE-HOOKS: `red-2.txt` (`red-2-rows.diff` is the RED change), `green-2.txt`, `dod-2.txt`, `mutants-2.txt` (N1 to N12, run by `mutants5.mjs`), `proto-2.diff`, `numstat-2.txt`, `size.txt`, `held.txt` (by `held5.mjs`), `readers.txt`, `readers-run.txt`, `windows-2.txt` (by `windows.mjs`), `impact-2.txt`, `validate-2.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary
### What
The Hooks section of the guide states four fail-closed rules without their superseded failures. The hook history file keeps the six moved texts.
### Why / Intent
Issue 1342 moves history out of `docs/OPERATIONS.md`. This card is part 2 of the Hooks moves.
### How / Behaviour
Six sentences or clauses leave four paragraphs. The four inventory rows say `moved: hook`.
### System impact
Documentation only. No file under `src/` or `tests/` changes.
### Security
Not applicable: no code, input or secret changes.
### Tests and review
The inventory test checks each `moved:` row against the guide and the archive. No test changes.
### Risk
Low. The guide keeps every current rule of the four paragraphs.
### Ownership
The aidlc maintainers own the guide and the archive.
### Docs
`docs/OPERATIONS.md`, `docs/archive/operations-inventory.md` and `docs/archive/operations-hook-history.md`.

## Attempt evidence
RED 5e07100a, the four inventory rows only (complete TAP: `_local/lanes/T0-OPS-ARCHIVE-HOOKS-2/red.tap`):
- `not ok 2 - acceptance 2: each row names a heading of the guide, quotes passages of its section and says move or keep [R2] [R3]`: `error: '"Before this card the entry exited 0" left the guide for moved: hook'`

| Item | Proof | Result |
|---|---|---|
| 1, 2 | DoD: typecheck, inventory and hooks tests | exit 0; check:tree 481 pass; 56 tests, 52 pass, 0 fail, 4 skipped (POSIX only) |
| 3 | RED line above | fails at the named assertion |
| 4 | `mutants5.mjs <worktree> 2` on the candidate | N1 to N12 each fail acceptance 2 |
| 5 | sizes and `held5.mjs` below | pass |
| 6 | Reviewer reads the diff | for R3 |
| 7 | `npm run typecheck` (check:tree included) | exit 0 |

Item 5: `wc -c -l docs/OPERATIONS.md` on a clean tree: base 2f87a387 `1181 543498`; candidate `1181 543048`. `held5.mjs` reads `git show 2f87a387:docs/OPERATIONS.md` (543498 bytes), the commit of this card's `From section` line, and finds each item whole there and absent from the candidate guide:
- Card T0-HOOK-FAIL-CLOSED: held true, candidate false, 101 chars
- Card T0-HOOK-STDIN-EOF: held true, candidate false, 340 chars
- Card T0-HOOK-NAME-FAIL-CLOSED, issue 597: held true, candidate false, 101 chars
- Card T0-HOOK-CWD-FAIL-CLOSED, issue 660 (exit 1 sentence): held true, candidate false, 73 chars
- Card T0-HOOK-CWD-FAIL-CLOSED, issue 660 (`bin/aidlc-hook.js` sentence): held true, candidate false, 75 chars
- Card T0-HOOK-START-BLOCK, issue 622: held true, candidate false, 54 chars

Guard sweep: the card adds no guard; the four `moved: hook` rows engage the existing inventory check, and N1 to N10 loosen each side of it.
