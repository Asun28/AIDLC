---
id: T0-OPS-ARCHIVE-VERIFY
title: "docs/archive/operations-inventory.md keeps the last two Hooks passages in the guide and records the final size of docs/OPERATIONS.md, and its test checks that no row waits, each archive item cites its section and revision and each link into the guide names a heading (issue 1342, archive card 8, the last)"
status: todo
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
  - R2. Each row of the inventory shall say `keep` or `moved: <topic>`.
  - R3. After the `Baseline:` line, the inventory shall hold one line ``Final: `docs/OPERATIONS.md` at <commit>, <bytes> bytes, <lines> lines. The archive cards changed it by <bytes> bytes and <lines> lines; other cards made the rest of the change since the baseline.``, as the Size record section gives.
  - R4. Each item of each `docs/archive/operations-<topic>-history.md` shall follow a ``From section "<heading>" of `docs/OPERATIONS.md` at <commit>`` line that names a heading of the guide.
  - R5. `docs/OPERATIONS.md` shall not hold the archived text of any item of an archive history file.
  - R6. Each link of `README.md`, of `docs/*.md` and of the archive history files into the guide shall name the anchor of the guide's title or of a heading of the guide.
  - R7. The inventory's sentence on the second search shall also state that the sweeps of the extraction cards found three more passages.
acceptance:
  - 1. `tests/surface/ops-archive-inventory.test.ts` test `T0-OPS-ARCHIVE-VERIFY acceptance 1` passes. [R1] [R2] [dod arm 2]
  - 2. The new test `T0-OPS-ARCHIVE-VERIFY acceptance 2` passes. Attempt evidence holds the measurements of the Size record section. [R3] [dod arm 2]
  - 3. The new tests `T0-OPS-ARCHIVE-VERIFY acceptance 3` and `T0-OPS-ARCHIVE-VERIFY acceptance 4` pass. Attempt evidence holds the output that shows `git show <commit>:docs/OPERATIONS.md` holds each archived text whole, in the section its `From section` line names. [R4] [R5] [R6] [dod arm 2]
  - 4. The five tests that the file held before this card pass unchanged, `T0-OPS-ARCHIVE-QUOTA acceptance 2` (one index link to each history file) included. [R2] [dod arm 2]
  - 5. RED on the base with the test change alone: `T0-OPS-ARCHIVE-VERIFY acceptance 1` and `T0-OPS-ARCHIVE-VERIFY acceptance 2` fail at the assertions the RED section names, not at module load. Attempt evidence holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R1] [R3]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names, and each positive case passes. [R1] [R2] [R3] [R4] [R5] [R6]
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
  - "a test that each `From section` revision holds its text: CI checks out one commit, so attempt evidence holds that check"
  - "anchor links in cards, changelog entries and plans: they record past work, and R6 covers the guides"
  - "a changelog fragment: the card changes a planning file and its test, and no behaviour"
  - "the test in check:tree: `aidlc cards impact` lists it for a card that changes docs/OPERATIONS.md, and this card does not"
hygiene: "Prototype on 5e5ec9cc: 41 lines outside the card file (inventory 5, test 36). Budget 45 is about 110% of 41."
doc_sync: "none: the card changes docs/archive/operations-inventory.md, a planning file, and its test, and no documented behaviour. docs/OPERATIONS.md, docs/ARCHITECTURE.md and README.md do not change."
---

# T0-OPS-ARCHIVE-VERIFY

Issue: 1342

## Deliverable
The inventory of issue 1342 resolves every passage, and records the guide's final size. Its test checks that no row waits for a move. It checks that each archive item cites a section and a revision. It checks that each link into the guide names an anchor. This card closes issue 1342.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A13.txt`) is the decision under the owner's delegation: READY, a series of cards, no size exception. This card is its item 6, `T0-OPS-ARCHIVE-VERIFY`, the last card of the series. Item 6 asks to complete the inventory dispositions, verify the archive links and incoming anchors, record the final size comparison, and add focused coverage for the index and link destinations.

The cards before it run on main in order: T0-OPS-ARCHIVE-INVENTORY, -INVENTORY-2, -QUOTA, -SETUP, -HOOKS, -HOOKS-2, -REMAINDER-01, -REMAINDER-01-2, -REMAINDER-02 and -REMAINDER-02-2. With all their prototypes applied, no row says `move:`. So the series needs no REMAINDER-03 card.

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
The test file gets four tests after its last one. They share the constant `GAPS`, the two quoted passages, and the list of archive history files.
- `T0-OPS-ARCHIVE-VERIFY acceptance 1`: a Hooks `keep` row quotes each passage of `GAPS`, and each row says `keep` or `moved: <topic>`.
- `T0-OPS-ARCHIVE-VERIFY acceptance 2`: the `Final:` line of R3 is present, with an 8-hex revision and signed changes.
- `T0-OPS-ARCHIVE-VERIFY acceptance 3`: in each history file, each `- ` item follows a `From section` line whose heading is a heading of the guide and whose revision has 8 hex digits. The text in the item's double quotes is not in the guide. A `From section` line of another form clears the heading.
- `T0-OPS-ARCHIVE-VERIFY acceptance 4`: the anchors are those of the title, the guide's first line `# Operations`, and of each `##` to `####` heading. The test reads no other `#` line, since those are shell comments in code blocks. An anchor is the text in lower case, without the characters other than letters, digits, spaces, `_` and `-`, with each space as `-`. That is GitHub's rule for these headings, `#operations` included. Each `](docs/OPERATIONS.md#<a>)`, `](OPERATIONS.md#<a>)` or `](../OPERATIONS.md#<a>)` of `README.md`, `docs/*.md` and the history files, and each `](#<a>)` of the guide, names such an anchor. README.md must hold at least one.

The tests prove form and absence. The revision of each `From section` line holding its text is attempt evidence (acceptance item 3). `T0-OPS-ARCHIVE-QUOTA acceptance 2` already proves that the index links each history file once, with a reading condition. Acceptance 2 of card T0-OPS-ARCHIVE-INVENTORY already proves that each moved row's passages are in its archive file and in no line of the guide. This card changes neither test.

## Size record
The lane measures the guide with `git show <commit>:docs/OPERATIONS.md | wc -c -l` at its base and at the commit of the `Baseline:` line. The `Final:` line names the base, as 8 hex digits, and its counts. The lane lists the first-parent commits of main after the `Baseline:` commit, up to its base, whose subject holds `[T0-OPS-ARCHIVE-` and that change the guide. It measures the guide at each and at its first parent, so each change counts once. The sum of those changes, with its sign, is the archive cards' change. Attempt evidence holds each measurement. The prototype names its scratch base; the lane writes its own.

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

`T0-OPS-ARCHIVE-VERIFY acceptance 3` and `acceptance 4` pass on the base. They check what the earlier cards made, and this card changes no archive file, guide or README. Mutants M10 to M19 prove them.

## Mutants
Each is applied alone to the prototype. A mutant must fail the test it names; a positive case must pass.

| Id | Change | Fails |
|---|---|---|
| M1 | the gap (b) row left out | VERIFY 1 |
| M2 | the gap (c) row says `move: hook` | VERIFY 1 |
| M3 | the Loop benchmark keep row says `move: review` | VERIFY 1 |
| M4 | the gap (b) row names `Setup` | acceptance 2, VERIFY 1 |
| M5 | the gap (c) row says `moved: hook` | acceptance 2, VERIFY 1 |
| M6 | no `Final:` line | VERIFY 2 |
| M7 | the `Final:` line names `HEAD` | VERIFY 2 |
| M8 | the byte change without its sign | VERIFY 2 |
| M9 | the `Final:` line without the archive cards' change | VERIFY 2 |
| M10 | a ship item before its `From section` line | VERIFY 3 |
| M11 | the second Hooks `From section` line names `HEAD` | VERIFY 3 |
| M12 | a `From section` line names "Hook" | VERIFY 3 |
| M13 | the guide holds again an archived sentence that no row quotes whole (`bin/aidlc-hook.js` blocked this case before this card) | VERIFY 3 |
| M14 | an archive item without its double quotes | VERIFY 3 |
| M15 | a README link names `#hook` | VERIFY 4 |
| M16 | the guide links `#hooks-table` | VERIFY 4 |
| M17 | docs/ARCHITECTURE.md links `OPERATIONS.md#sessionz` | VERIFY 4 |
| M18 | an archive file links `../OPERATIONS.md#setupz` | VERIFY 4 |
| M19 | README.md links no section of the guide | VERIFY 4 |
| P1 | positive case: README.md links `docs/OPERATIONS.md#operations`, the title | passes |
| P2 | positive case: the guide also links `](#operations)` and `](#pre-review-r2)` | passes |

`VERIFY <n>` is test `T0-OPS-ARCHIVE-VERIFY acceptance <n>`. `acceptance 2` is the test of card T0-OPS-ARCHIVE-INVENTORY.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 41 lines outside this file, which leaves 58 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass. On the base with the test change alone, `T0-OPS-ARCHIVE-VERIFY acceptance 1` and `acceptance 2` fail at the assertions of the RED section.

## Draft evidence
In `_local/orch-2026-12-19/issue-1342/card8/`, on 5e5ec9cc (`all12-cumulative.diff` on 94e79553): `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (run by `mutants8.mjs`), `proto.diff` (inventory change by `edit-inventory.mjs`), `numstat.txt`, `size.txt`, `archive-commits.txt` (by `archive-commits.mjs`), `probe-emptied.txt` (by `probe-emptied.mjs`), `scan-history.txt`, `evals-sweep.txt` (by `evals-sweep.mjs`), `impact.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.
