---
id: T0-OPS-ARCHIVE-VERIFY
title: "docs/archive/operations-inventory.md keeps the last two Hooks passages in the guide and records the final size of docs/OPERATIONS.md, and its test checks that no row waits, each archive item cites its section and revision and each link into the guide names a heading (issue 1342, archive card 8, the last)"
status: merged
branch: T0-OPS-ARCHIVE-VERIFY
worktree: D:\wt\AIDLC\T0-OPS-ARCHIVE-VERIFY
allow_paths:
  - docs/archive/operations-inventory.md
  - tests/surface/ops-archive-inventory.test.ts
  - specs/tasks/T0-OPS-ARCHIVE-VERIFY.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. After the Hooks keep row, `docs/archive/operations-inventory.md` shall hold one `keep` row for each passage of the Gaps section, with the evidence and the pins that section gives.
  - R2. Each row of the inventory shall say `keep` or `moved: <topic>` in its third cell. A row names a section of the guide and is one line `| <section> | <passages> | <disposition> | <evidence> | <pins> |`. Each cell starts one space after a `|` and ends with a space before the next `|`. No cell is blank or holds a `|`. The passages cell holds at least one text in double quotes. The rows stand directly below the table rule. Every other line is one of the eight named lines of the Design section, each once and in that order, or a blank line between two parts. The test shall fail on a line of any other form, such as a row without its first `|` or a cell without its space.
  - R3. After the `Baseline:` line, the inventory shall hold one line ``Final: `docs/OPERATIONS.md` at <commit>, <bytes> bytes, <lines> lines. The archive cards changed it by <bytes> bytes and <lines> lines; other cards made the rest of the change since the baseline.``, as the Size record section gives.
  - R4. Each `docs/archive/operations-<topic>-history.md` shall hold a title `# <text>`, one line `This file keeps <text>`, and one or more groups. A group is an optional `## <text>` line, one ``From section "<heading>" of `docs/OPERATIONS.md` at <commit>`` line, and one or more items. The heading is a heading of the guide. The commit is eight lowercase hex digits, and the line ends there or goes on with `, <text>`. An item is one line `- "<text>"` or `- Card <label>: "<text>"`. The label holds no `:` and no double quote, the quoted text holds no double quote, and each starts with a character other than white space. The test shall fail on a line of any other form, such as an item in a blockquote, an indented item or a `*` item.
  - R5. `docs/OPERATIONS.md` shall not hold the archived text of any item of an archive history file, which is the text between the two double quotes of the item. A line break in the guide is not a space.
  - R6. Each guide link of `README.md`, of `docs/*.md` and of the archive history files shall name the anchor of the guide's title or of a heading of the guide, and `README.md` shall hold at least one guide link. A guide link is each text `](<path>` with a `#` or `?` directly after it. `<path>` is the relative path from the file to `docs/OPERATIONS.md`, with or without a leading `./`, and in the guide also the empty path. Its form is `[<label>](<path>#<anchor>)` or `[<label>](<path>#<anchor> "<title>")` on one line. The label is not blank and holds no bracket, and the title holds no `)` and no double quote. The test shall fail on a guide link of any other form, such as one with a query, an empty anchor, a `(` in the anchor, no `)`, or no `[` on its line. It leaves out the text of code blocks and code spans, as the Design section defines them. It also leaves out every other form: a reference link and its definition, an HTML link, a destination in angle brackets or after white space, any other path or URL, and a link to the whole guide, without `#` or `?`. None of these files, nor the inventory, shall hold U+0085, U+2028, U+2029, U+FEFF or a CR without an LF after it, and the test reads CR LF as LF.
  - R7. The inventory's sentence on the second search shall also state that the sweeps of the extraction cards found three more passages.
acceptance:
  - 1. `tests/surface/ops-archive-inventory.test.ts` test `T0-OPS-ARCHIVE-VERIFY acceptance 1` passes. [R1] [R2] [dod arm 2]
  - 2. The new test `T0-OPS-ARCHIVE-VERIFY acceptance 2` passes. The review proof holds the measurements of the Size record section. [R3] [dod arm 2]
  - 3. The new tests `T0-OPS-ARCHIVE-VERIFY acceptance 3` and `T0-OPS-ARCHIVE-VERIFY acceptance 4` pass. The review proof holds the output that shows `git show <commit>:docs/OPERATIONS.md` holds each archived text whole, in the section its `From section` line names. [R4] [R5] [R6] [dod arm 2]
  - 4. The five tests that the file held before this card pass unchanged, `T0-OPS-ARCHIVE-QUOTA acceptance 2` (one index link to each history file) included. [R2] [dod arm 2]
  - 5. RED on the base with the test change alone: `T0-OPS-ARCHIVE-VERIFY acceptance 1` and `T0-OPS-ARCHIVE-VERIFY acceptance 2` fail at the assertions the RED section names, not at module load. The review proof holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R1] [R3]
  - 6. Review proof: each mutant of the Mutants table, applied alone, fails the test it names, and each positive case passes. [R1] [R2] [R3] [R4] [R5] [R6]
  - 7. Reviewer-verified against the diff: R7 holds, and the two new rows hold the text of the Gaps section. The inventory's second-search sentence is the one replaced text, kept whole with its new clause. Every other row, line, test and assertion stays. No file outside `allow_paths` changes, `docs/OPERATIONS.md` included. [R1] [R7]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OPS-ARCHIVE-REMAINDER-02-2]
budget: 45
tdd: true
sweep: "On 5e5ec9cc, a scratch commit of twelve prototypes on 94e79553 (T0-SCOPE-STOP-RESUME-GUIDANCE, the ten archive cards and T0-AGENT-RELEASE-EVIDENCE): the inventory has 28 `moved:` rows, 10 `keep` rows and no `move:` row. Of the three gaps the extraction cards named, (a) is a `moved: review` row of T0-OPS-ARCHIVE-REMAINDER-02, and (b) and (c) have no row. The inventory regex finds no candidate in the Evals paragraph of T0-AGENT-RELEASE-EVIDENCE (evals-sweep.txt). README.md holds 14 links to sections of the guide, the guide one `](#hooks)`, and docs/*.md and the archive files none. Each of the 33 archive items is whole at its cited revision, in its cited section (archive-commits.txt). Only ops-archive-inventory.test.ts reads the inventory."
forbid:
  - network
  - "a change to docs/OPERATIONS.md or to any file under src/"
non_goals:
  - "moving gap (b) or gap (c): the inventory's rules give `keep` for both (Gaps section)"
  - "splitting current guidance into topic files: that is outside the acceptance criteria of issue 1342 and is the owner's decision (the size projection comment on the issue)"
  - "a test that each `From section` revision holds its text: CI checks out one commit, so the review proof holds that check"
  - "a Markdown parser in the test: R2, R4 and R6 name the forms the test reads, the forms it refuses and the link forms it leaves out"
  - "anchor links in cards, changelog entries and plans: they record past work, and R6 covers the guides"
  - "bytes that are not UTF-8: the test reads each file as UTF-8, so two different invalid bytes read as the same U+FFFD"
  - "a changelog fragment: the card changes a planning file and its test, and no behaviour"
  - "the test in check:tree: `aidlc cards impact` lists it for a card that changes docs/OPERATIONS.md, and this card does not"
hygiene: "Prototype of the amended card on b888b216: 42 lines outside the card file (inventory 5, test 37). Budget 45 is about 107% of 42."
doc_sync: "none: the card changes docs/archive/operations-inventory.md, a planning file, and its test, and no documented behaviour. docs/OPERATIONS.md, docs/ARCHITECTURE.md and README.md do not change."
---

# T0-OPS-ARCHIVE-VERIFY

Issue: 1342

## Deliverable
The inventory of issue 1342 resolves every passage, and records the guide's final size. Its test checks that no row waits for a move. It checks that each archive item cites a section and a revision. It checks that each guide link, as R6 defines it, names an anchor. This card closes issue 1342.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A13.txt`) is the decision under the owner's delegation: READY, a series of cards, no size exception. This card is its item 6, `T0-OPS-ARCHIVE-VERIFY`, the last card of the series. Item 6 asks to complete the inventory dispositions, verify the archive links and incoming anchors, record the final size comparison, and add focused coverage for the index and link destinations.

The cards before it run on main in order: T0-OPS-ARCHIVE-INVENTORY, -INVENTORY-2, -QUOTA, -SETUP, -HOOKS, -HOOKS-2, -REMAINDER-01, -REMAINDER-01-2, -REMAINDER-02 and -REMAINDER-02-2. With all their prototypes applied, no row says `move:`. So the series needs no REMAINDER-03 card.

Amendment, 2026-12-23, on the owner's ruling "amend the card": R2, R4 and R6 are limited to the Markdown forms that the repository uses. Five review decisions each named one more Markdown form that the tests misread. On b888b216 with this card's inventory change, the forms in use are:
- 40 inventory rows, each of the form of R2.
- 11 `From section` lines and 33 items in five history files, each of the form of R4. 30 items name a card before the quoted text, and 3 do not. No quoted text holds a double quote.
- 14 guide links in README.md and one in the guide, `](#hooks)`. README.md also has one link to the whole guide. The other files of R6 have no link to the guide. Each link stands on one line, and none has a title.

## Gaps
Card T0-OPS-ARCHIVE-REMAINDER-01 named three guide sentences with no row and left them to this card. Card T0-OPS-ARCHIVE-REMAINDER-02 moved gap (a). The inventory's rules decide gaps (b) and (c). A card id, "before this card" or the past tense alone makes nothing historical. A dated measurement moves unless a current rule reads it or it measures the current code. By these rules both gaps stay in the guide.

Gap (b), Hooks: "Under `tsc` a hook could load a module emptied for its rewrite: a PreToolUse guard then exited 1 with no deny and the routing guard printed nothing." It is no measurement. It states the hazard of a bare `tsc`, and the next sentence says that a bare `tsc` still writes dist/ in place. A probe (`probe-emptied.mjs`) emptied one module of a copy of `src/` and ran `bin/aidlc-hook.js`:
- With `hooks/entry.ts` empty, a PreToolUse event exits 1 with no stdout. `bin/aidlc-hook.js` calls `main` outside its load catch.
- With `hooks/index.ts` empty, a PreToolUse event exits 2 with the block line of card T0-HOOK-LOAD-FAIL-CLOSED.
- A UserPromptSubmit event exits 1 with no stdout in both cases: `bin/hook-load-failure.js` rethrows on any event but PreToolUse.

So the sentence states a current outcome. `tests/infra/build-atomic.test.ts` pins its paragraph, which stays unchanged.

Gap (c), Hooks: "a scan of 429 lease files cost 72 to 88 ms". It has no date. It is the reason for the rule of its sentence: a session scans once per UTC minute window (`HEARTBEAT_WINDOW_MS`, `src/hooks/index.ts`). Card T0-CARD-LEASE-HEARTBEAT-2 measured it. Since then four refactors touched `renewSessionCardLeases`: an env-name constant, `sameLeaseOwner`, `heartbeatMarkerPath` and the TTL constant (`scan-history.txt`). The scan still lists `leases/` and parses each file. No test pins the passage.

The two rows follow the Hooks keep row, in guide order:

```text
| Hooks | "Under `tsc` a hook could load a module emptied for its rewrite" | keep | The current hazard of a bare `tsc`, which the next sentence names. `bin/aidlc-hook.js` calls `main` of an emptied entry module outside its load catch, so a PreToolUse event exits 1 with no deny. `bin/hook-load-failure.js` rethrows a load failure on a prompt event, so the routing guard prints nothing. | `tests/infra/build-atomic.test.ts` (the paragraph) |
| Hooks | "a scan of 429 lease files cost 72 to 88 ms" | keep | The measured reason for the current rule of one scan per UTC minute window (`HEARTBEAT_WINDOW_MS`, `src/hooks/index.ts`). It has no date, and `renewSessionCardLeases` still reads each lease file as it did when measured. | none |
```

The inventory's second-search sentence ends ", and the sweeps of the extraction cards found three more." The three are gaps (a), (b) and (c).

## Design
The test file gets four tests after its last one. They share the constant `GAPS`, the two quoted passages, the list of archive history files, and the headings of the guide outside its code blocks.
- `T0-OPS-ARCHIVE-VERIFY acceptance 1`: exactly two rows hold a passage of `GAPS`, in its order. Each is a Hooks `keep` row that quotes its one passage alone. One match over the whole inventory proves the form of R2. The eight named lines are the title `# <text>`, `This inventory <text>`, `Baseline: <text>`, `Final: <text>`, the table head, the table rule, `No candidate: <text>` and `Tests that <text>`. The rows stand between the table rule and `No candidate:`. One blank line stands before each of `This inventory`, `Baseline:`, the table head, `No candidate:` and `Tests that`, and no other line is blank. The file ends with one line feed. No row has `Section`, the first word of the table head, as its section. A topic is one word of the letters a to z.
- `T0-OPS-ARCHIVE-VERIFY acceptance 2`: the `Final:` line of R3 is present, with a revision of eight lowercase hex digits, counts in decimal digits with a comma at each thousand, and signed changes.
- `T0-OPS-ARCHIVE-VERIFY acceptance 3`: one match over the whole of each history file proves the form of R4, so no item stands without its `From section` line. One blank line stands before each part: the `This file keeps` line, a `##` line, a `From section` line and the first item of a group. No other line is blank. The file ends with one line feed. The heading of each `From section` line is a heading of the guide outside a code block, and the archived text of each item is not in the guide.
- `T0-OPS-ARCHIVE-VERIFY acceptance 4`: the anchors are those of the title, `# Operations`, and of each other `#` to `######` heading of the guide outside a code block. In this card a heading is each line of the guide outside a code block that starts with one to six `#` and one space and has a character other than a space after them. Its text is the rest of the line as written, without the spaces at its end. So a `###` line in an HTML comment or a `~~~` block is a heading, and an indented one is none. Headings with the same text share one anchor, and a repeat adds no number to it. The section that a row of R2 names is the text of a heading of two to four `#` with no space at its end. An anchor is the text in lower case, without the characters other than letters, digits, spaces, `_` and `-`, with each space as `-`. That is GitHub's rule for these headings, `#operations` included. A heading with an empty anchor gives none. No two headings of the guide are the same, so no anchor has a number at its end for a repeat. The path of a guide link is `docs/OPERATIONS.md` in README.md, `OPERATIONS.md` in `docs/*.md` and `../OPERATIONS.md` in the history files. A code block runs from a line that starts with three backticks to the next such line. A code span runs from a run of backticks to the next run of the same length on its line. The test removes each code block and puts one backtick in the place of each code span before it reads links. So an example is no guide link, and a code span in an anchor makes the anchor wrong. The test reads each guide link on its own, one in the title of another link included. README.md must hold at least one guide link.

The tests prove form and absence. The revision of each `From section` line holding its text is in the review proof (acceptance item 3). `T0-OPS-ARCHIVE-QUOTA acceptance 2` already proves that the index links each history file once, with a reading condition. Acceptance 2 of card T0-OPS-ARCHIVE-INVENTORY already proves that each moved row's passages are in its archive file and in no line of the guide. This card changes neither test.

## Size record
The lane measures the guide with `git show <commit>:docs/OPERATIONS.md | wc -c -l` at its base and at the commit of the `Baseline:` line. The `Final:` line names the base, as 8 hex digits, and its counts. The lane lists the first-parent commits of main after the `Baseline:` commit, up to its base, whose subject holds `[T0-OPS-ARCHIVE-` and that change the guide. It measures the guide at each and at its first parent, so each change counts once. The sum of those changes, with its sign, is the archive cards' change. The review proof holds each measurement. The prototype names its scratch base; the lane writes its own.

On the prototype stack the archive cards change the guide as follows (`size.txt`):

| Card | Bytes | Lines |
|---|---|---|
| T0-OPS-ARCHIVE-QUOTA | +102 | +3 |
| T0-OPS-ARCHIVE-SETUP | -1,199 | +1 |
| T0-OPS-ARCHIVE-HOOKS | -716 | +1 |
| T0-OPS-ARCHIVE-HOOKS-2 | -450 | 0 |
| T0-OPS-ARCHIVE-REMAINDER-01 | -335 | +1 |
| T0-OPS-ARCHIVE-REMAINDER-01-2 | -156 | +1 |
| T0-OPS-ARCHIVE-REMAINDER-02 | -425 | 0 |
| T0-OPS-ARCHIVE-REMAINDER-02-2 | -760 | 0 |
| Sum | -3,939 | +7 |

The two inventory cards change no guide line. The added lines are the archive index. Main at 94e79553 has 535,311 bytes and 1,159 lines. T0-SCOPE-STOP-RESUME-GUIDANCE adds 101 bytes, and T0-AGENT-RELEASE-EVIDENCE adds 1,531 bytes and 2 lines. The final guide then has 533,004 bytes and 1,168 lines. That is 2,307 bytes under main and 749 bytes over the 532,255 bytes the issue names at 2055cc61.

## RED
The RED commit changes the test file only, on a base where card T0-OPS-ARCHIVE-REMAINDER-02-2 has merged. The inventory exists there, so the file loads and needs no stand-in.
- `T0-OPS-ARCHIVE-VERIFY acceptance 1` fails at `a Hooks keep row quotes each gap`.
- `T0-OPS-ARCHIVE-VERIFY acceptance 2` fails at its `Final:` match.

`T0-OPS-ARCHIVE-VERIFY acceptance 3` and `acceptance 4` pass on the base. They check what the earlier cards made, and this card changes no archive file, guide or README. Mutants M10 to M19 and M25 to M40 and M43 to M54 prove them.

## Mutants
Each is applied alone to the prototype. A mutant must fail the test it names; a positive case must pass.

| Id | Change | Fails |
|---|---|---|
| M1 | the gap (b) row left out | VERIFY 1 |
| M2 | the gap (c) row says `move: hook` | VERIFY 1 |
| M3 | the Loop benchmark keep row says `move: review` | VERIFY 1 |
| M4 | the gap (b) row names `Setup` | acceptance 2, VERIFY 1 |
| M5 | the gap (c) row says `moved: hook` | acceptance 2, VERIFY 1 |
| M6 | no `Final:` line | VERIFY 1, VERIFY 2 |
| M7 | the `Final:` line names `HEAD` | VERIFY 2 |
| M8 | the byte change without its sign | VERIFY 2 |
| M9 | the `Final:` line without the archive cards' change | VERIFY 2 |
| M10 | a ship item and a blank line before its `From section` line | VERIFY 3 |
| M11 | the second Hooks `From section` line names `HEAD` | VERIFY 3 |
| M12 | a `From section` line names "Hook" | VERIFY 3 |
| M13 | the guide holds again an archived sentence that no row quotes whole (`bin/aidlc-hook.js` blocked this case before this card) | VERIFY 3 |
| M14 | an archive item without its double quotes | VERIFY 3 |
| M15 | a README link names `#hook` | VERIFY 4 |
| M16 | the guide links `#hooks-table` | VERIFY 4 |
| M17 | docs/ARCHITECTURE.md links `OPERATIONS.md#sessionz` | VERIFY 4 |
| M18 | the `This file keeps` line of an archive file links `../OPERATIONS.md#setupz` | VERIFY 4 |
| M19 | README.md links no section of the guide | VERIFY 4 |
| M20 | a second gap (c) row ends `\|move: hook \| keep \| none \|`, with no space before `move` | VERIFY 1 |
| M21 | a row without its first `\|` says `move: hook` | VERIFY 1 |
| M22 | a row of six cells says `move: hook` and then `keep` | VERIFY 1 |
| M23 | one `keep` row quotes both gaps | VERIFY 1 |
| M24 | the `Final:` line twice | VERIFY 1 |
| M25 | `> - "Uncited item"` at the end of an archive file | VERIFY 3 |
| M26 | a `*` item at the end of an archive file | VERIFY 3 |
| M27 | an item with two quoted texts | VERIFY 3 |
| M28 | an item whose text before the quote does not start with `Card` | VERIFY 3 |
| M29 | a `From section` line names `2f87a387~1` | VERIFY 3 |
| M30 | the guide links `?plain=1#hook` | VERIFY 4 |
| M31 | README.md links `docs/OPERATIONS.md?plain=1#hook` | VERIFY 4 |
| M32 | README.md links `docs/OPERATIONS.md#hooks(bad)` | VERIFY 4 |
| M33 | README.md links `docs/OPERATIONS.md#` | VERIFY 4 |
| M34 | README.md links `./docs/OPERATIONS.md#hook` | VERIFY 4 |
| M35 | each guide link of README.md names `other/OPERATIONS.md` | VERIFY 4 |
| M36 | README.md has reference links to the guide only | VERIFY 4 |
| M37 | the guide has a heading `### !!!` and links `#` | VERIFY 4 |
| M38 | README.md links `docs/OPERATIONS.md#hooks` with no `)` on the line | VERIFY 4 |
| M39 | the only guide link of README.md stands in a code span | VERIFY 4 |
| M40 | the guide links `#example`, a `###` line of a code block | VERIFY 4 |
| M41 | a second gap (c) row | VERIFY 1 |
| M42 | a `keep` row with the section `Section` | VERIFY 1 |
| M43 | a `From section` line names the text of a `#` line in a code block of the guide | VERIFY 3 |
| M44 | README.md also holds `- [Home](README.md)` and, on the next line, `- Hooks](docs/OPERATIONS.md#hooks)`, with no `[` | VERIFY 4 |
| M45 | README.md links `docs/OPERATIONS.md#hooks` with the code span `x` inside the anchor | VERIFY 4 |
| M46 | README.md holds `- [unfinished` and, on the next line, `- Hooks](docs/OPERATIONS.md#hooks)` | VERIFY 4 |
| M47 | README.md holds `[x](docs/OPERATIONS.md#hooks "See [bad](docs/OPERATIONS.md#none")` | VERIFY 4 |
| M48 | a second gap (c) row on the same line as the first, after a CR without an LF | VERIFY 1, VERIFY 4 |
| M49 | a `From section` line names a guide heading with U+2028 in the place of its tab | VERIFY 3, VERIFY 4 |
| M50 | an archive item holds a guide text with U+2028 in the place of its tab | VERIFY 4 |
| M51 | an archive file ends with a CR in the place of its last LF | VERIFY 3, VERIFY 4 |
| M52 | the label of a README.md guide link holds U+0085, or holds U+FEFF | VERIFY 4 |
| M53 | the guide has two headings `### Zxq` and links `#zxq-1` | VERIFY 4 |
| M54 | the guide links `#zxq`, and its only heading for it is an indented `### Zxq`, or has a tab or two spaces after `###`, or is `### Zxq ###`, `### [Zxq](a.md)` or `### _Zxq_` | VERIFY 4 |
| P1 | positive case: README.md links `docs/OPERATIONS.md#operations`, the title | passes |
| P2 | positive case: the guide also links `](#operations)` and `](#pre-review-r2)` | passes |
| P3 | positive case: each guide link of README.md names `./docs/OPERATIONS.md` | passes |
| P4 | positive case: README.md also links `other/OPERATIONS.md#none` and `https://example.com/docs/OPERATIONS.md#none` | passes |
| P5 | positive case: a guide link has a Markdown title after its anchor | passes |
| P6 | positive case: README.md also holds a reference definition of `docs/OPERATIONS.md#hook` in a blockquote, which R6 leaves out | passes |
| P7 | positive case: README.md also holds `[x](docs/OPERATIONS.md#none)` in a code span and in a code block | passes |
| P8 | positive case: an archive file gets one more group, with a `##` line | passes |
| P9 | positive case: the inventory gets one more Hooks `keep` row after the gap rows | passes |
| P10 | positive case: README.md, the guide, the inventory and an archive file have CR LF line ends | passes |
| P11 | positive case: the guide links `#zxq`, and `### Zxq` stands in it twice, or in an HTML comment, or in a `~~~` block | passes |

`VERIFY <n>` is test `T0-OPS-ARCHIVE-VERIFY acceptance <n>`. `acceptance 2` is the test of card T0-OPS-ARCHIVE-INVENTORY.

## Size
The card PR stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered and amended on main first. Since PR 1482 a lane passes its proof with `card attempt --evidence` and its PR text with `--pr-summary`, not in the card. So the PR does not change this file, and the lane removes the run records that the branch holds. The prototype has 42 lines, which leaves 57 for R3 repairs. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass. On the base with the test change alone, `T0-OPS-ARCHIVE-VERIFY acceptance 1` and `acceptance 2` fail at the assertions of the RED section.

## Draft evidence
In `_local/orch-2026-12-19/issue-1342/card8/`, on 5e5ec9cc (`all12-cumulative.diff` on 94e79553): `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (run by `mutants8.mjs`), `proto.diff` (inventory change by `edit-inventory.mjs`), `numstat.txt`, `size.txt`, `archive-commits.txt` (by `archive-commits.mjs`), `probe-emptied.txt` (by `probe-emptied.mjs`), `scan-history.txt`, `evals-sweep.txt` (by `evals-sweep.mjs`), `impact.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`. The amendment: `_local/lanes/T0-OPS-ARCHIVE-VERIFY/amend/`.
