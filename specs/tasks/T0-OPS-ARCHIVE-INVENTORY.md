---
id: T0-OPS-ARCHIVE-INVENTORY
title: "docs/archive/operations-inventory.md records the baseline size of docs/OPERATIONS.md and names, by heading and quoted text, each Setup passage the archive cards move or keep (issue 1342, inventory part 1 of 2)"
status: todo
branch: T0-OPS-ARCHIVE-INVENTORY
worktree: D:\wt\AIDLC\T0-OPS-ARCHIVE-INVENTORY
allow_paths:
  - docs/archive/operations-inventory.md
  - tests/surface/ops-archive-inventory.test.ts
  - specs/tasks/T0-OPS-ARCHIVE-INVENTORY.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/archive/operations-inventory.md` shall hold one line ``Baseline: `docs/OPERATIONS.md` at <commit>, <bytes> bytes, <lines> lines.``, where `<commit>` is 8 hex digits of the card's base and the counts are the guide's in that commit.
  - R2. Each table row shall name a `##`, `###` or `####` heading of `docs/OPERATIONS.md` in its first cell and quote, in double quotes, one or more passages that the heading's section holds, subsections included.
  - R3. Each row's third cell shall be `move: <topic>` or `keep`.
  - R4. Each row's fourth cell shall name the code, configuration, test or ruling that shows its passages historical or current.
  - R5. Each `##` heading of the guide shall have a row in its section, or be quoted on the `No candidate:` line or on the `Not yet inventoried (card T0-OPS-ARCHIVE-INVENTORY-2):` line.
  - R6. The `Setup` rows shall give (a) `move: setup` for the passages that start "A probe with Claude Code 2.1.346", "before it the implementer took", "A whitespace-only `preReview.answerMarker` used to", "The limit was 250 until card", "On the records of 2026-11-28", "on 2026-10-07 local main" and "on 2026-11-12 four"; (b) `keep` for "Before this rule the empty default", "Either set `worktreeRoot` to the old root", "A Budget section of an older card", "(owner ruling 2026-12-05)", "Measured on 2026-11-10" and "the first doctor of a Windows CI job"; (c) each test that pins a quoted passage.
  - R7. The text before the table shall state (a) the search regex and its hit count; (b) that a card id or "before this card" proves nothing alone; (c) the archive path of `move: <topic>`; (d) that the lines before `## Setup` hold no candidate.
acceptance:
  - 1. `tests/surface/ops-archive-inventory.test.ts` test `acceptance 1` passes. Attempt evidence holds the output of `git show <commit>:docs/OPERATIONS.md | wc -c -l` for the commit the line names. [R1] [dod arm 2]
  - 2. The new test `acceptance 2` passes. [R2] [R3] [dod arm 2]
  - 3. The new test `acceptance 3` passes. [R5] [dod arm 2]
  - 4. RED on the base with the stand-in of the RED section: each of the three tests fails at its first assertion, not at module load. Attempt evidence holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R1] [R2] [R5]
  - 5. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R5]
  - 6. Reviewer-verified against the diff: R4, R6 and R7 hold, and no file outside `allow_paths` changes, `docs/OPERATIONS.md` included. [R4] [R6] [R7]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CARD-CI-OBSERVATION, T0-SCOPE-STOP-RESUME-GUIDANCE, T0-RECOVERY-AUTH-EXAMPLE]
budget: 60
tdd: true
sweep: "On 1fb6d8aa the search regex of the inventory gives 339 sentence hits on 181 lines of docs/OPERATIONS.md (sweep.txt), each read against src/ and tests/. The Setup section was also read for past tense outside the regex. The hits give 34 rows in the full variant, 7 in Setup. 86 test files hold a quoted path that ends in OPERATIONS.md; 82 read the guide, and 4 only name the path."
forbid:
  - network
  - "a change to docs/OPERATIONS.md or to any file under src/"
non_goals:
  - "moving or rewording a passage: the extraction cards of the Series section do that"
  - "rows of the sections after Setup, the `No candidate:` line and the list of the tests that read the guide: card T0-OPS-ARCHIVE-INVENTORY-2"
  - "a changelog fragment: the card adds a planning file and changes no behaviour"
  - "the test in check:tree: `aidlc cards impact` lists it for a card that changes docs/OPERATIONS.md, that card puts it in its DoD, and CI runs it with the full suite"
hygiene: "Prototype on 1fb6d8aa: 54 lines (inventory 17, test 37). Budget 60 is about 111% of 54; the 99-line PR cap binds first."
doc_sync: "none: the card adds docs/archive/operations-inventory.md and changes no documented behaviour."
---

# T0-OPS-ARCHIVE-INVENTORY

Issue: 1342

## Deliverable
`docs/archive/operations-inventory.md` records the size of `docs/OPERATIONS.md` before the archive series and names each Setup passage that a later card moves or keeps. It moves nothing.

## Decision
The owner filed issue 1342 on 2026-12-20 at 20:20Z, inside the standing delegation the owner re-sent at 09:17Z that day. Codex's solution (`_local/orch-2026-12-19/solutions/answer-A13.txt`) is the decision: READY, a series of cards, no owner question, no size exception. This card is its first card, `T0-OPS-ARCHIVE-INVENTORY`. Codex forecast 70 to 90 lines for the whole inventory. The prototype shows it does not fit one card (Size and split), so this card holds part 1.

## Design
A row is `| <heading> | "<passage>"; "<passage>" | <disposition> | <evidence> | <tests that pin it> |`. A passage is a short quote, so a later card finds it after other cards move lines. The test reads the guide's `##` to `####` lines as headings, because its `#` lines sit in a code block as shell comments. A section runs to the next heading of the same or a higher level. A row may name a subsection, and that row covers the `##` section around it.

The rows and their text are those of the prototype (`proto.diff`). The lane may correct a row when the code shows a reason, and states the reason in the attempt evidence. The test proves the rows' form and the coverage of sections, not that the search found every passage; R4 and R6 are for the reviewer.

## RED
The RED commit adds the test and, as a stand-in, `docs/archive/operations-inventory.md` with its title line only. Without the stand-in the test fails at module load with ENOENT, a fake RED (docs/LESSONS.md, NOTE of 2026-12-20). With it, acceptance 1 fails at its baseline match, acceptance 2 at `the inventory has rows`, and acceptance 3 at its `deepEqual`, which lists all 22 `##` headings.

## Mutants
Each is applied alone to the inventory.

| Id | Change | Fails |
|---|---|---|
| M1 | no `Baseline:` line | acceptance 1 |
| M2 | `at HEAD` in place of the commit | acceptance 1 |
| M3 | a row names `Set up` | acceptance 2 |
| M4 | a Setup row quotes "Before that card the Anthropic" (Hooks) | acceptance 2 |
| M5 | a row quotes text the guide does not hold | acceptance 2 |
| M6 | a row quotes no passage | acceptance 2 |
| M7 | disposition `moved` | acceptance 2 |
| M8 | `"Hooks"` left off the pending line | acceptance 3 |
| M9 | the pending line names no card | acceptance 3 |
| M10 | the pending line names `T0-UNRELATED` | acceptance 3 |

## Series
The cards run in this order: T0-OPS-ARCHIVE-INVENTORY, T0-OPS-ARCHIVE-INVENTORY-2, T0-OPS-ARCHIVE-QUOTA, T0-OPS-ARCHIVE-SETUP, T0-OPS-ARCHIVE-HOOKS, T0-OPS-ARCHIVE-REMAINDER-01 and numbered successors as needed, then T0-OPS-ARCHIVE-VERIFY. Each extraction card changes the rows of the passages it moves in the same PR. Its test then checks each moved passage in its archive file. It keeps every row it does not resolve and removes no assertion. Its forecast counts source deletions and replacements, archive lines, index entries, inventory and test changes, and run records.

## Order with other cards
This card depends on the three registered cards that end the four cards Codex ordered before the series. T0-CHECKPOINT-RESUME-GUIDANCE runs before T0-SCOPE-STOP-RESUME-GUIDANCE, which depends on it. T0-RECOVERY-AUTH-EXAMPLE has no `depends_on`, so naming it alone would not order this card after the other two. No file overlaps: their prototypes change other sections of `docs/OPERATIONS.md` (Ship gates, T2 system, Standalone release, STOP reasons) and add no heading. The order matters for the baseline only: the series compares sizes against it.

## Size and split
The whole inventory does not fit one card. With all 34 rows the inventory has 44 lines and the test 37; the list of the 82 tests that read the guide and its check add about 12. That is about 93 lines before run records. Card T0-OPS-ARCHIVE-INVENTORY-2 adds the 27 rows of the other sections, the `No candidate:` line in place of the pending line, the test list and its check: about 45 lines.

The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 54 lines outside this file, which leaves 45 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on the base with the title-only stand-in each of the three tests fails at its first assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1342/`, on 1fb6d8aa: `red.txt`, `red-no-standin.txt`, `green.txt`, `dod.txt`, `mutants.txt` (M1 to M10, run by `tools/mutants.mjs`), `proto.diff`, `numstat.txt`, `sweep.txt`, `impact.txt` and `validate.txt`. `part2-rows.md`, `inventory-full.md` and `green-full.txt` hold the 27 rows drafted for part 2, checked by this test.
## PR summary
### What
`docs/archive/operations-inventory.md` records the size of `docs/OPERATIONS.md` at 0f41ac95 and names each Setup passage that the archive cards move or keep. A new test checks its form.
### Why / Intent
Issue 1342 asks to trim the guide and move old guidance to `docs/archive/`. Later cards measure against this baseline and resolve these rows. It moves no text.
### How / Behaviour
Each row names a guide heading, quotes passages of that section, and gives `move: <topic>` or `keep` with its evidence. The test checks the baseline line, each row, and that every `##` section is covered or listed as pending.
### System impact
CLI/API/state compatibility: Not applicable: a new document and a test only.
Performance and resource lifetime: Not applicable: the test reads two files.
Concurrency and locking: Not applicable: no shared state.
### Security
Permissions and trust boundaries: Not applicable: no new path runs.
Untrusted input: Not applicable: the test reads repository files only.
Secrets and personal data: Not applicable: none.
Dependency changes: Not applicable: none.
### Tests and review
`tests/surface/ops-archive-inventory.test.ts` has three tests, one for each of acceptance items 1 to 3.
Failure cases: mutants M1 to M10 of the card each fail the test they name.
Evidence and verification limits: the DoD ran on Windows on the candidate; CI runs the full suite and the build.
### Risk
Low: a planning document and a test.
Failure and detection: a later guide edit that removes a quoted passage or a `##` heading fails the test.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-OPS-ARCHIVE-INVENTORY, goal g-20261221034957-3923a0, issue 1342.
### Docs
`docs/archive/operations-inventory.md` is new. Not applicable for other documents: no behaviour changes.
## Attempt evidence
```tap
not ok 1 - acceptance 1: the inventory records the size of the guide at its baseline commit [R1]
  error: |-
    The input did not match the regular expression /^Baseline: `docs\/OPERATIONS\.md` at [0-9a-f]{8}, [\d,]+ bytes, [\d,]+ lines\.$/m. Input:
not ok 2 - acceptance 2: each row names a heading of the guide, quotes passages of its section and says move or keep [R2] [R3]
  error: 'the inventory has rows'
not ok 3 - acceptance 3: each \#\# section of the guide holds a row or is listed without one [R5]
  error: |-
    Expected values to be strictly deep-equal:
```
| Item | Proof | Result |
|---|---|---|
| 1 | `git show 0f41ac95:docs/OPERATIONS.md \| wc -c -l`: `1159  535412`; the drafter's 1fb6d8aa had 533,010 bytes, 1,159 lines. DoD | pass |
| 2 | DoD. One row corrected: R6 names the passage start "A whitespace-only `preReview.answerMarker` used to", so the row quotes it from there | pass |
| 3 | DoD; the pending line lists the same 21 headings as on 1fb6d8aa | pass |
| 4 | RED c8ce1da7, title-only stand-in: above, the `not ok` line and first error line of each test, verbatim. The complete 131-line TAP is `_local/lanes/T0-OPS-ARCHIVE-INVENTORY/red.txt`; acceptance 3 lists all 22 `##` headings | fail as planned |
| 5 | M1 to M10 each fail the test they name. Guard sweep: loosened [0-9a-f]{8} lets M2 pass, no ^ anchor lets "See Baseline:" pass, passage count >= 0 lets M6, whole-guide search and level < let M4, disposition anchors off lets "keep later", any pending label lets M9, M10; rows >= 0 is caught by the RED run; a missing heading throws at h.text (equivalent); no level-2 filter fails the green inventory | all killed |
| 6 | `git diff --stat origin/main`: only the two allow_paths files and this card. Regex hits on 0f41ac95, a sentence ending at `.`, `!` or `?`: 329 on 181 lines; the drafter's split gave 339 on the same 181 lines | reviewer |
| 7 | DoD: `npm run typecheck`, `check:tree` included | pass |
