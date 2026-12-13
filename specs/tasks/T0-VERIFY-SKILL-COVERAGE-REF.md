---
id: T0-VERIFY-SKILL-COVERAGE-REF
title: "The text on the commands the fault-point check drives is a reference file beside SKILL.md of the verify-card-run-writes skill, and the Coverage section says when to read it"
status: merged
branch: T0-VERIFY-SKILL-COVERAGE-REF
worktree: D:\wt\AIDLC\T0-VERIFY-SKILL-COVERAGE-REF
allow_paths:
  - .claude/skills/verify-card-run-writes/SKILL.md
  - .claude/skills/verify-card-run-writes/references/commands-driven.md
  - tests/surface/templates.test.ts
  - tests/surface/agent-text-audit.test.ts
  - changelog.d/T0-VERIFY-SKILL-COVERAGE-REF.md
  - specs/tasks/T0-VERIFY-SKILL-COVERAGE-REF.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/agent-text-audit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `.claude/skills/verify-card-run-writes/references/commands-driven.md` shall hold the line `# Commands driven` and then the commands text of the base, byte for byte and with nothing after it.
  - R2. In `SKILL.md` the Coverage body shall hold, in this order and with nothing else, the coverage lines of the base, the pointer text and the sync line of the base.
  - R3. The pointer text shall hold at most 400 bytes and no code fence, say what the reference file holds, and carry one sentence made of `Read`, the code span `references/commands-driven.md`, `when` and the case in which to read the file.
  - R4. The pointer text shall say that the sentence of a new command, stage or test of the check goes into the reference file.
  - R5. Every line of `SKILL.md` outside the Coverage body shall stay as on the base.
  - R6. The reference file shall be ASCII and free of the four placeholder markers that acceptance 1 of `T1-VERIFY-SKILL` refuses in `SKILL.md`.
  - R7. The three tests of `tests/surface/agent-text-audit.test.ts` that read the Coverage section shall read that section followed by the reference file.
  - R8. `changelog.d/T0-VERIFY-SKILL-COVERAGE-REF.md` shall state the move, that the Coverage section says when to read the file, and the size of `SKILL.md` before and after.
acceptance:
  - 1. `tests/surface/templates.test.ts`, describe `T1-VERIFY-SKILL`, gains one test whose name begins with `T0-VERIFY-SKILL-COVERAGE-REF`. It asserts that the reference file exists beside `SKILL.md`, opens with its title line, is ASCII and carries none of the four placeholder markers. It asserts that the pointer text holds at most 400 bytes, holds no code fence in any form of the list `FENCED` of that describe, names the file as a code span and holds `Read`, that code span and `when` in that order once runs of white space are one space. RED on the base, where the file does not exist. [R1] [R3] [R6] [dod arm 2]
  - 2. In the existing test `acceptance 3` of that describe, the loop that checks that each path span of the Coverage body exists resolves a span that begins with `references/` beside `SKILL.md`. Its other lines stay as on the base, and it passes on the candidate. [R2] [dod arm 2]
  - 3. Every other existing test of the describe passes with no line changed, among them acceptance 1 (8000 bytes, ASCII, placeholders), the `T0-VERIFY-SYNC-CMD` test, the `T0-VERIFY-SKILL-REFS` test and acceptance 4. [R2] [R5] [dod arm 2]
  - 4. In `tests/surface/agent-text-audit.test.ts` the helper `coverage` returns the Coverage section followed by the reference file, and the names of the three tests that call it say so. Their assertions stay as on the base and pass: the text states where the `CARD_STATE` append of a ship to CLOSE is a fault point, and holds neither `since card` nor `instead of before`. On the base the three tests fail on the missing file. The three other tests of the file stay as on the base. [R7] [dod arm 2]
  - 5. Guard sweep G1 to G6 of this card: the Attempt evidence states, for each change, each test that failed. [R1] [R3] [R7]
  - 6. Reviewer-verified against the diff. The command of section Check of the move prints no difference. The coverage lines and the sync line are those of the base. `git diff origin/main...HEAD -- .claude/skills/verify-card-run-writes/SKILL.md` shows no changed line outside the Coverage body. The pointer text states R3 and R4. [R1] [R2] [R3] [R4] [R5]
  - 7. The typecheck reports no error, and its tree check passes; the tree check runs `tests/surface/mirror.test.ts` and `tests/surface/prose.test.ts`. `tests/surface/changelog-fragments.test.ts` passes, and the fragment states R8 (reviewer-verified against the diff) in the form of `changelog.d/README.md`. [R6] [R8] [dod arm 1] [dod arm 2]
depends_on: [T0-FINDING-EVENTS-OWED]
budget: 125
tdd: true
sweep: "Main 977eee94. `SKILL.md` holds 7694 bytes against the 8000-byte cap of `tests/surface/templates.test.ts` (acceptance 1). Its Coverage body holds 11 coverage lines (926 bytes), the commands text (lines 32 to 57, 1816 bytes) and the sync line. `git grep -n 'verify-card-run-writes' -- tests docs src templates README.md CLAUDE.md` finds four test files and one sentence of `docs/OPERATIONS.md`, which names the skill and its check only. `tests/surface/templates.test.ts` reads the coverage lines and the sync line from the Coverage section (acceptance 3, `T0-VERIFY-SYNC-CMD`, acceptance 4). `tests/surface/agent-text-audit.test.ts` pins one sentence of the commands text in that section. `tests/surface/mirror.test.ts` reads every file below a verify skill directory as part of that skill, which has no copy under `templates/claude/`. `tests/scenarios/fault-points.test.ts` names the record in one comment and reads no skill file. `git grep -n -i -E 'commands driven|Coverage section' -- docs README.md CLAUDE.md REVIEW.md templates .claude ':!.claude/skills/verify-card-run-writes'` finds nothing, so no document names the commands text. `eval/text-ablation/files.csv` holds the sizes of its own base commit, and `eval/text-ablation/scripts/inventory.ts` reads the files of that commit with git, so cards T1-TEXT-CLASSIFY-07B, T1-TEXT-CLASSIFY-07C and T1-TEXT-CLASSIFY-07D keep their rows. Cards with status `todo` that are not superseded and list `SKILL.md`: T0-FINDING-EVENTS-OWED, T1-RUNNER-SPLIT-FINDINGS, T1-RUNNER-SPLIT-ATTEMPT, T1-R3-PANEL and T1-R3-PANEL-FOLD. Trial on main 977eee94 with the prototype of card T0-FINDING-EVENTS-OWED, its sentence cut to 128 bytes: `SKILL.md` came to 6247 bytes (7879 before), with a pointer text of 314 bytes and a reference file of 1962 bytes. The new test failed without the reference file on `references/commands-driven.md missing beside SKILL.md`, and the DoD passed with the change. The same trial on main 977eee94 alone gave 6190 bytes."
forbid:
  - a copy of the skill or of a reference file under templates/claude/
  - weakening or skipping a test to go green
non_goals:
  - "moving a coverage line or the sync line: the card-loop rule, the closure commits and three tests read them in SKILL.md"
  - "a change to a sentence of the commands text: the text moves byte for byte"
  - "a change to the 8000-byte cap of acceptance 1, or a cap for a reference file"
  - "a test that the reference file names each command of COVERED"
  - "moving the sync commit: the card changes no file of the coverage record"
  - "a change to allow_paths of another card"
  - "a rule about reference files in card-loop.md, docs/OPERATIONS.md or CLAUDE.md: no document names the commands text"
hygiene: "The owner (asun28) decided this card on 2026-12-11. The orchestrator asked about the room left in the skill file, and the owner answered in the orchestrator's session: 'open a new card to move the coverage text to references/'. The planners read 'the coverage text' as the commands text; the coverage lines and the sync line stay. Model: card T0-VERIFY-SKILL-REFS (issue 430, PR 448). Lessons checked 2026-12-12: a test that keeps a Markdown construct out of a text asserts each form of it, so the new test reuses the lists `FENCE` and `FENCED` (T0-VERIFY-SKILL-REFS); a move is proved byte for byte with a diff of the base lines against the new file after its header (T0-RUN-RECORDS-MODULE); the Attempt evidence table and the PR summary are written before the final DoD run (T1-CONTEXT-PACK-POSIX). The skill has no copy under templates/claude/ (CLAUDE.md, Conventions), so the reference file exists under .claude/ only. This card lists `SKILL.md`: no other card that lists it may be in a run at the same time. RED, on the base with the two changed test files: the new test fails on its first assertion, and the three tests of acceptance 4 fail on the missing file."
doc_sync: changelog.d/T0-VERIFY-SKILL-COVERAGE-REF.md
---

# T0-VERIFY-SKILL-COVERAGE-REF

Owner's decision of 2026-12-11. Model: card T0-VERIFY-SKILL-REFS.

## Deliverable
The text on the commands the fault-point check drives moves, byte for byte, from the Coverage section of `.claude/skills/verify-card-run-writes/SKILL.md` to the reference file `references/commands-driven.md` beside it.
The section keeps its coverage lines and its sync line.
It gains a pointer text that says what the file holds and when to read it.

## Context
`SKILL.md` has a cap of 8000 bytes and holds 7694 on main 977eee94.
Three registered cards add to its Coverage section: T0-FINDING-EVENTS-OWED (57 bytes of names and one sentence), T1-RUNNER-SPLIT-FINDINGS (a line of 65 bytes) and T1-RUNNER-SPLIT-ATTEMPT (a line of 46 bytes).
With a sentence of 128 bytes the file then holds 7990 bytes, so the next name or sentence has no room.
The commands text loads on every use of the skill. A reader needs it only to tell what the check drives.
Card T0-VERIFY-SKILL-REFS moved two other sections of this file in the same way.

## Terms
- The base: the merge base of the candidate and `origin/main`.
- The Coverage body: the lines of `SKILL.md` after the heading `## Coverage`, up to the blank line before the next `## ` heading. The helper `section` of the describe `T1-VERIFY-SKILL` returns these lines.
- A coverage line: a line of the Coverage body that starts with a hyphen, a space and a backtick.
- The sync line: the line of the Coverage body that starts with `Sync commit:`.
- The commands text: every line of the Coverage body of the base between the last coverage line and the sync line, without the blank line after the former and the blank line before the latter.
- The pointer text: the Coverage body of the candidate without its coverage lines and its sync line. It is one paragraph with one blank line before it and one after it. The new test counts its bytes.
- The reference file: `.claude/skills/verify-card-run-writes/references/commands-driven.md`.
- The new test: the test that acceptance 1 adds to `tests/surface/templates.test.ts`.

## Rules that decide edge cases
- The coverage lines and the sync line stay in `SKILL.md`. The card-loop rule, the description of the skill, the closure commits and three tests of `tests/surface/templates.test.ts` read them there.
- The commands text is whatever the base holds. Card T0-FINDING-EVENTS-OWED adds one sentence to it, and that sentence moves with the rest.
- The Coverage body of the base has this form: the coverage lines, one blank line, the commands text, one blank line, the sync line. IF it has another form, THEN this card stops and reports the difference. The owner decides.
- The cap in the test stays 8000 bytes, and the card adds no cap for a reference file.
- After this card, a card that adds a command, a stage or a test to the check writes its sentence in the reference file, not in `SKILL.md`. Such a card lists the reference file in its `allow_paths`.
- No document names the commands text, so no document changes. The changelog fragment records the move.

## Pointer text
The planner's trial used this text. With its two blank lines it holds 314 bytes, and it meets R3 and R4.

```
The commands the check drives, and what each stage and each further test
checks, are in `references/commands-driven.md`. Read
`references/commands-driven.md` when deciding whether the check drives a
command, a stage or a write. Add the sentence of a new command, stage or
test to that file, not to this section.
```

## Check of the move
Run in Git Bash at the candidate. The command prints nothing when the reference file holds the commands text of the base after its title line.

```bash
B=$(git merge-base origin/main HEAD); F=.claude/skills/verify-card-run-writes
diff <(git show "$B:$F/SKILL.md" | sed -n '/^## Coverage$/,/^Sync commit:/p' | sed '1d;$d' | grep -v '^- `' | sed '1d;$d') <(tail -n +2 "$F/references/commands-driven.md")
```

## Guard sweep
Each change alone, on the candidate. The Attempt evidence names each test that failed.
- G1. The reference file is deleted: the new test and the three tests of acceptance 4 fail on the missing file, and `acceptance 3` fails on the path span.
- G2. The commands text is also put back into the Coverage body: the new test fails on the 400 bytes. In the planner's trial acceptance 1 of the describe failed too, on the 8000 bytes.
- G3. The pointer text holds `See` in place of `Read`: the new test fails on the sentence that says when to read the file.
- G4. The pointer text holds `references/commands.md`, a file that does not exist, in each place of the name of the reference file: `acceptance 3` fails on that path span, and the new test fails on the name.
- G5. The reference file loses the words in parentheses that begin with `ship to CLOSE`: acceptance 2 of `tests/surface/agent-text-audit.test.ts` fails.
- G6. The reference file gains the words `since card`: one test of acceptance 3 of `tests/surface/agent-text-audit.test.ts` fails.

## Steps
1. On the base, check the form of the Coverage body against the third rule of section Rules that decide edge cases. Record the bytes of `SKILL.md`.
2. Change the two test files (acceptance 1, 2 and 4). Run `node --test tests/surface/templates.test.ts tests/surface/agent-text-audit.test.ts`: the new test and the three tests of acceptance 4 fail on the missing file. That run is the RED receipt.
3. Write the reference file by script: the title line, then the commands text cut from `SKILL.md`. Do not retype the text.
4. Put the pointer text in the place of the commands text in `SKILL.md`.
5. Run the command of section Check of the move.
6. Write the changelog fragment with the two sizes of `SKILL.md`.
7. Run the guard sweep.
8. Write the Attempt evidence table and the PR summary.
9. Run the final DoD.

## Size estimate
The planner's prototype changed 98 counted lines on the base with the prototype of card T0-FINDING-EVENTS-OWED: 33 in `SKILL.md` (5 added, 28 deleted), 29 in the reference file (29 added, 0 deleted), 21 in `tests/surface/templates.test.ts` (20 added, 1 deleted), 14 in `tests/surface/agent-text-audit.test.ts` (8 added, 6 deleted) and 1 in the changelog fragment (1 added, 0 deleted). Budget 125.
The card file does not count (docs/OPERATIONS.md, Budget count).

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/agent-text-audit.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new test and the existing tests of the skill pass, the three tests of the Coverage text pass on the section with its reference file, and the tree check and the changelog fragment test pass.

## Attempt evidence
Base: main d0055a8a. The cited lines moved since the card was written, and each statement of the card still holds. `SKILL.md` held 7999 bytes, not 7694. The commands text is lines 34 to 63, not 32 to 57: cards T0-FINDING-EVENTS-OWED, T1-RUNNER-SPLIT-FINDINGS and T1-RUNNER-SPLIT-ATTEMPT added to it. The Coverage body of the base has the form of the third rule: 13 coverage lines, one blank line, the commands text, one blank line and the sync line `e1d7e3c5`. A script cut the commands text from `SKILL.md`; no line was retyped. `SKILL.md` now holds 6315 bytes, the pointer text 314 bytes and the reference file 2014 bytes. RED commit 84c74307: the new test failed on `references/commands-driven.md missing beside SKILL.md`, and the three tests of acceptance 4 failed on ENOENT for the reference file. Diff: 99 counted lines against the budget of 125.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-VERIFY-SKILL-COVERAGE-REF` test of `tests/surface/templates.test.ts` | RED on 84c74307 (file missing); pass on the candidate |
| 2 | `acceptance 3` of describe `T1-VERIFY-SKILL`; one line changed, `references/` spans resolve beside `SKILL.md` | pass |
| 3 | acceptance 1, 2, 4 and 5, `T0-VERIFY-SYNC-CMD` and `T0-VERIFY-SKILL-REFS`, no line changed | pass |
| 4 | three tests of `tests/surface/agent-text-audit.test.ts` read the section with the reference file; acceptance 1 and 4 tests unchanged | RED on 84c74307 (ENOENT); pass on the candidate |
| 5 | guard sweep below, each change alone, file restored with `git checkout` | each change failed as listed |
| 6 | command of section Check of the move | exit 0, no output |
| 7 | DoD: `npm run typecheck` (with its tree check) and the three test files | see the DoD run |

Guard sweep, each change alone, run on the two test files:
- G1, the reference file deleted: the new test (`missing beside SKILL.md`), `acceptance 3` (`references/commands-driven.md does not exist`) and the three tests of acceptance 4 of `agent-text-audit` (ENOENT) failed.
- G2, the commands text also put back after the pointer text: the new test failed on `the pointer text is 2311 bytes > 400`, and acceptance 1 failed on `SKILL.md is 8312 bytes > 8000`.
- G3, `See` in place of `Read`: the new test failed on `the pointer text says when to read references/commands-driven.md`.
- G4, `references/commands.md` in each place of the name: `acceptance 3` failed on `references/commands.md does not exist`, and the new test failed on `the pointer text names`.
- G5, the reference file without the words in parentheses from `ship to CLOSE`: acceptance 2 of `agent-text-audit` failed.
- G6, `since card` appended to the reference file: the acceptance 3 test that refuses `since card` failed.

## PR summary
### What
The text on the commands that the fault-point check drives moves to a reference file. The file is `references/commands-driven.md` beside the verify skill.

### Why / Intent
`SKILL.md` held 7999 bytes against its cap of 8000 bytes. The owner decided to move the commands text out on 2026-12-11.

### How / Behaviour
A script moved the text byte for byte. The Coverage section keeps its coverage lines and its sync line. A pointer text of 314 bytes says when to read the file.

### System impact
No code changes. `SKILL.md` goes from 7999 to 6315 bytes. A card that adds a command, stage or test of the check writes its sentence in the reference file.

### Security
Not applicable: the change moves skill text and changes tests only.

### Tests and review
A new test in `tests/surface/templates.test.ts` checks the reference file and the pointer text. Three tests of `tests/surface/agent-text-audit.test.ts` read the section with the file. The guard sweep G1 to G6 failed as the card says.

### Risk
Low. The move check prints no difference against the base.

### Ownership
The owner decided the card. The aidlc loop runs it.

### Docs
No document names the commands text. The changelog fragment records the move.
