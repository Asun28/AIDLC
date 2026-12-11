---
id: T0-RUN-RECORDS-STRIP
title: "`scripts/strip-run-records.ts` counts the sections `Attempt evidence` and `PR summary` of the merged cards of a checkout, and removes them with `--write`"
status: merged
branch: T0-RUN-RECORDS-STRIP
worktree: D:\wt\AIDLC\T0-RUN-RECORDS-STRIP
allow_paths:
  - scripts/strip-run-records.ts
  - tests/infra/strip-run-records.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-RUN-RECORDS-STRIP.md
  - specs/tasks/T0-RUN-RECORDS-STRIP.md
dod_command: npm run typecheck && node --test tests/infra/strip-run-records.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `scalar` reads the `status` of a card text as `merged`, `stripRunRecords` shall remove each section that starts at a body line reading `## Attempt evidence` or `## PR summary`, trailing white space ignored, outside a fenced code block.
  - R2. A removed section shall run to the next level 1 or level 2 ATX heading outside a fenced code block, or to the end of the text. A boundary heading may have zero to three leading spaces and a space or tab after its opening hashes, or no text after them.
  - R3. WHEN a removed section ends the text, `stripRunRecords` shall also remove the blank lines directly before it and end a text that keeps a line with one line feed.
  - R4. `stripRunRecords` shall keep the front matter byte for byte and keep every line outside a removed section byte for byte, in order, except for the terminal blank-line removal and line-feed rule of R3.
  - R5. WHEN the `status` is not `merged`, the text has no front matter, or no section starts, `stripRunRecords` shall return the text unchanged.
  - R6. Run with no argument, the script shall print one JSON line with `cards`, `changed`, `lines`, `bytes` and `written` for the tracked `.md` files under `cardsDir` and `archiveDir`, and write no file.
  - R7. WHEN run with `--write` alone, the script shall write each tracked card that `stripRunRecords` changes and no other file.
  - R8. IF the arguments are neither empty nor `--write` alone, a git command fails, or the project configuration cannot be read, THEN the script shall print one line to standard error, print nothing to standard output, write no file and exit 2.
  - R9. `docs/OPERATIONS.md` shall state (a) the rule of R1 to R5, including terminal whitespace and line-feed handling, (b) that the loop does not run the script and closure keeps both sections, (c) how to read a removed section from Git, and (d) that an owner-authorized write operation requires a clean checkout and independent verification that every input equals its blob in a recorded, reachable parent commit; the script does not enforce these preconditions.
  - R10. `changelog.d/T0-RUN-RECORDS-STRIP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/infra/strip-run-records.test.ts` loads the script in each test. Fixed cases, each compared with a text written out in the test - both sections in either order, a repeated section, a section between two kept ones, level 1 and level 2 headings after a section, including tab-separated heading text, trailing white space on the heading, a text with no last line feed, a kept end with no line feed, a body of sections only, CRLF line ends, and a status line with a comment after the value, with a space before the colon and with spaces after the value. RED on main, where the script does not exist. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Same file. A heading line inside a backtick fence, a tilde fence, a fence with an info string, a four-backtick fence that holds a three-backtick line and a fence indented three spaces starts no section and ends none. A fence line followed by text closes no fence. A line indented four spaces opens no fence. A backtick line whose text holds a backtick opens no fence. A heading indented three spaces ends a section and is not removed. Returned unchanged - `## Attempt evidence form`, `## Attempt evidence, attempt 2`, a level 3 `PR summary` heading, a card with `status` `todo` or `superseded`, a text with no front matter, a merged card with neither section, the empty text. [R1] [R2] [R5] [dod arm 2]
  - 3. Same file. 20,000 seeded bodies of one to five blocks, each a heading with text lines and fenced groups that hold heading lines, with LF or CRLF line ends. Each result equals the text the test rebuilds from the blocks that are not run records. A second run changes nothing. Between 5,000 and 19,000 cases lose a section. [R1] [R2] [R3] [R4] [dod arm 2]
  - 4. Same file. For every `.md` file of `specs/tasks` of the repository, and fixed cards with LF and CRLF front matter, `status : merged`, a commented merged status and a non-merged status, the result's lines are an ordered subsequence of the input's lines, the complete front-matter prefix including its closing delimiter and line ending is unchanged, and a second run changes nothing. Line comparison excludes only the final empty split element representing an existing terminal line feed; every other line must match an input line in order. Eligibility uses `splitFrontMatter` plus `scalar`; every input whose status does not read `merged` is returned unchanged. [R4] [R5] [dod arm 2]
  - 5. Same file. A temporary git repository holds a tracked merged card with a section, a tracked `todo` card with a section, a tracked merged card under `specs/archive/tasks` with no last line feed and a two-byte letter in its section, a tracked merged card text under `docs`, a tracked `.txt` file under `specs/tasks` and an untracked merged card. Run from a subdirectory with no argument, the script prints `{"cards":3,"changed":2,"lines":6,"bytes":40,"written":false}` and leaves every file as it was. With `--write` it prints the same counts with `written` true, and only the two tracked merged cards of the two card directories change, to the texts written out in the test. A second `--write` prints `changed` 0. Repeat the fixture with non-default `cardsDir` and `archiveDir`, including a space in a directory name; assert the same counts and exact changed files, and that tracked merged decoys in both default directories stay unchanged. [R6] [R7] [dod arm 2]
  - 6. Same file. Outside a git work tree `--write` exits 2. In a work tree `--all`, `--write --write` and an invalid argument containing a line break exit 2. A Git process that cannot start, a failed `rev-parse` and a failed `ls-files` also exit 2; include a Git failure with multiline diagnostic text. A project configuration that is not JSON also exits 2. Every refusal prints nothing on standard output, prints exactly one newline-terminated line starting `strip-run-records:` on standard error, and leaves the card unchanged. The same valid repository accepts `--write` alone with exit 0. [R8] [dod arm 2]
  - 7. The attempt evidence gives the JSON line `node scripts/strip-run-records.ts` prints in the card worktree, and the output of `git status --short -- specs` after it, which lists no file but this card. The candidate diff holds no card file but this card. [R6]
  - 8. Reviewer-verified against the diff. `docs/OPERATIONS.md` makes statements (a) to (d) of R9, and the fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R9] [R10]
  - 9. The typecheck and `npm run check:tree` pass. [R1] [R6] [dod arm 1]
depends_on: []
budget: 290
tdd: true
sweep: "Main cb84c5e4. `git grep -n -E 'Attempt evidence|PR summary' -- src scripts bin bench` gives `src/delivery/github-ship.ts:253-270` and `:585`, which read the summary of the active card in its worktree before the merge, and `src/loop/card-runner.ts:85` and `:88`, the two build instructions. Neither reads a merged card. Nine test files name the sections and each uses a synthetic card or the build narration. The full suite passes on a copy of the tree with the sections removed from every merged card."
forbid: [network, credentials, a change to a card file other than this card, a run of the script with --write in the card worktree]
non_goals:
  - "the removal from the merged cards of this repository: a separate operation on the owner's instruction, after this card merges; this card removes nothing"
  - "closure: `writeMergedStatus` (`src/loop/card-closure.ts:452`) is unchanged, so a card merged later keeps both sections until a removal runs"
  - "`src/delivery/github-ship.ts` and its reading of `## PR summary` of the active card: unchanged"
  - "other heading texts and other sections, such as `## Attempt evidence form`, `## Attempt evidence, attempt 2`, `## Repair 1` and `## Closure`: kept"
  - "setext headings, a fence inside a list item or a block quote, and HTML blocks: not read; no merged card of main d1b5b8d9 holds one that changes a section"
  - "a check of an applied removal against its parent commit: made at the operation, outside this card"
  - "a test that no merged card of the registry holds a section: a card merged later holds both"
hygiene: "Prototype on a copy of the tree at cb84c5e4, `git diff --numstat` and `wc -l`: scripts/strip-run-records.ts 85 lines, tests/infra/strip-run-records.test.ts 166 lines, docs/OPERATIONS.md 4 added, the fragment 1; the estimate is 256 and budget 290 adds 13%. The card changes no file under `src/`: an exported value of a `src/` module needs an importer outside tests (`tests/surface/export-importers.test.ts`), and the loop does not call this function. Mutants the prototype test catches, 38 of 38. Of the function: the status not read, fences not read, a fence closed by any fence line, a fence closed by a fence line with text, a heading that only starts with a named one, a level 1 heading that ends no section, a level 3 heading that ends one, an indented heading not read, the blank lines before a last section kept, blank lines at the end always removed, no line feed after a last section of a text without one, a line feed always written, trailing white space not ignored, no heading read after the first section, a tilde fence not read, a fence at four spaces read, a tab after the hashes not read as a heading, hashes with no text not read as a heading, a backtick line with a backtick in its text read as a fence, a longer fence line that closes no fence, a fence closed by a fence line of the other character. Of the script: every extension read, the archive directory not read, untracked files read, a write with no argument, no write with `--write`, a second argument accepted, a git command that fails ignored, a last line with no line feed not counted, unchanged cards counted, the configured directories not read, an error text with its line breaks kept, the working directory used as the root, an invalid configuration read as the defaults, an error thrown and not reported, a refusal on standard output, a refusal with exit 1, bytes counted as characters."
doc_sync: docs/OPERATIONS.md
---

# T0-RUN-RECORDS-STRIP

## Deliverable
A tracked script counts the two run-record sections of the merged cards of a checkout and removes them with `--write`. The loop does not call it.

## Context
The owner decided on 2026-12-11 to remove the sections `Attempt evidence` and `PR summary` from merged cards (`_local/four-goals-consensus/consensus.md`, owner decision 1). A lane writes both sections in its candidate: R3 reads them in the diff, and the pull request text is the summary. After the merge no code reads them.

On main cb84c5e4 the registry holds 679 merged cards. 532 of them hold one of the two sections: 80,253 lines and 5,354,335 bytes, 23.6% of the 340,288 tracked lines when an unterminated last line counts as a line.

The removal cannot be the candidate of a card. Its diff is 5.7 MB in the review form, and R3 refuses a diff above `formalReview.maxDiffBytes`, 800,000 bytes (`docs/OPERATIONS.md`, Review inputs). So this card ships the rule as a reviewed script with its tests. The removal itself is a later operation that runs this script and needs the owner's instruction.

The rule reads fenced code blocks. In 150 merged cards the section holds a TAP line such as `# tests 102` inside a fence, and the boundary rule of `src/delivery/github-ship.ts:272` would end the section there.

The script holds the function. An exported value of a `src/` module needs an importer outside tests, and the loop does not call this function.

A removed section stays in Git: `git show <merge commit>:specs/tasks/<id>.md` prints the card as its pull request merged it.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/strip-run-records.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 6 pass, and the candidate changes no card file but this card.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test on a copy of the tree at cb84c5e4, without the script | 6 of 6 tests fail |
| Prototype test with the prototype script | 6 of 6 pass |
| Mutant sweep of the prototype script | 38 of 38 caught |
| Prototype script, no argument, on main cb84c5e4 | `{"cards":829,"changed":532,"lines":80253,"bytes":5354335,"written":false}` |
| The rule applied to a copy of the tree at d1b5b8d9 (`git diff --numstat`) | 530 files, 0 lines added, 80,027 deleted, every path under `specs/tasks/` |
| Zero-context hunks of that diff | 541; each starts, after blank lines, at one of the two headings |
| A second implementation, written another way | the same text for 829 of 829 card files and for 200,000 generated bodies |
| Codex, with the `markdown_it` CommonMark parser as boundary reader | no difference on the 677 merged cards of d1b5b8d9 |
| `aidlc cards validate` before and after the removal | the same bytes; 0 blocking, 0 errors |
| Full suite on the tree with the sections removed | 8,430 tests: 8,384 pass, 0 fail, 46 skipped (`_local/four-goals-consensus/suite-run-records.txt`) |
| Codex agreement | round 5 AGREE on the rule and on exact headings, AMEND on the status reader (applied); round 6 AGREE on the split, AMEND on the card with five prototype defects (every amendment applied, every defect corrected); round 7 AGREE, "Agreed for registration as written" (`_local/four-goals-consensus/codex-round7.md`) |
