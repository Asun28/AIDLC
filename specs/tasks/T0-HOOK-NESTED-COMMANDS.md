---
id: T0-HOOK-NESTED-COMMANDS
title: "`production-gate` and `protect-paths` read the commands nested in a command by a substitution (part of issue 135)"
status: todo
branch: T0-HOOK-NESTED-COMMANDS
worktree: D:\wt\AIDLC\T0-HOOK-NESTED-COMMANDS
allow_paths:
  - src/hooks/index.ts
  - tests/surface/hook-nested-commands.test.ts
  - tests/surface/hooks.test.ts
  - tests/surface/ps-guard-read.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-HOOK-NESTED-COMMANDS.md
  - specs/tasks/T0-HOOK-NESTED-COMMANDS.md
dod_command: npm run typecheck && node --test --test-concurrency=2 tests/surface/hook-nested-commands.test.ts tests/surface/hooks.test.ts tests/surface/ps-guard-read.test.ts tests/surface/hook-gh-read.test.ts tests/surface/guard-sweep.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a command starts at a place that `## Places` lists, inside a segment, `production-gate` shall read that command as read-only only in the spellings that `## Decision` names.
  - R2. `production-gate` shall test the text from the first such command that is not read-only to the end of the segment, in the two forms that `## Decision` names. WHEN every nested command is read-only, it shall decide on the segment as before this card.
  - R3. WHEN the text after the first place in a segment holds `git worktree` with `add`, `remove`, `move` or `prune`, `protect-paths` shall read the command as a write.
  - R4. WHEN `production-gate` reads the two lines of acceptance 4 under the default patterns, it shall pass both in under 5 seconds.
  - R5. `changelog.d/T0-HOOK-NESTED-COMMANDS.md` shall hold one line that states the deliverable.
  - R6. `docs/OPERATIONS.md` shall state R1, R2 and R3 in a paragraph of its own after the one on read-only segments.
acceptance:
  - 1. tests/surface/hook-nested-commands.test.ts :: `T0-HOOK-NESTED-COMMANDS acceptance 1`, one test for each refused command; each also shows that the first pass decides as before. [R1] [R2] [dod arm 2]
  - 2. Same file :: `T0-HOOK-NESTED-COMMANDS acceptance 2`, nested commands that only read, three PowerShell commands, and a table of commands and patterns: a command that a guard stops alone is stopped in each place. [R1] [R2] [R3] [dod arm 2]
  - 3. Same file :: `T0-HOOK-NESTED-COMMANDS acceptance 3`, each nested `git worktree` change with and without the first pass, nested commands that write nothing, a PowerShell backtick and a PowerShell line continuation. [R3] [dod arm 2]
  - 4. Same file :: `T0-HOOK-NESTED-COMMANDS acceptance 4`, a line of 6,600 backtick pairs and a line of 12,500 `$(date)`, each about 100 KB. [R4] [dod arm 2]
  - "5. tests/surface/ps-guard-read.test.ts: one row expects a refusal in place of a pass, by the ruling of the owner of 2026-12-24. It is `Write-Output $( ... )` on Bash. No other existing test changes. [R1] [dod arm 2]"
  - "6. Attempt evidence: each mutant alone fails a test of 1 to 5: each place left out; a PowerShell backtick read as a place; a PowerShell line continuation not joined; only the first or the last nested command read; only one of the two forms tested; the blanks after a place kept; blanks not counted as one; a quote or any other character read as the end of a read-only command; `git remote` or `git worktree` read as read-only; a place, a backtick or a `)` left out of the second form; `^` or `$` not matched there; the tested text cut short; the read left out of either guard; the first pass changed. [R1] [R2] [R3]"
  - 7. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R5. [R5] [dod arm 2]
  - 8. Reviewer-verified against the diff: the text of R6. [R6]
depends_on: []
budget: 120
tdd: true
sweep: "`git grep -n commandSegments -- src` on 56539ec7: `writesFiles`, `mutatingSegments` and `powerShellSegments`, all in src/hooks/index.ts. The last one already splits at every bracket and stays."
forbid:
  - network
  - "a shell parser (the design rule of issue 135)"
non_goals:
  - "the other forms of issue 135, which stays open: `find -exec`, awk programs, `sed` scripts, and options that write a file"
  - "a command that the guards already decide in the same way when it is not nested, with its quotes, escapes, prefixes and options"
  - "the first pass of `dispatchHook` and the decision under a config that cannot be used"
  - "the paragraph of card T0-HOOK-CLASSIFIER-3 in docs/OPERATIONS.md, which tests/surface/hooks.test.ts quotes"
doc_sync: "docs/OPERATIONS.md (R6)"
---

# T0-HOOK-NESTED-COMMANDS

Issue: 135 (a part; the issue stays open)

## Deliverable
The two guards read a command inside a substitution as they read any other command.

## Places
- After `$(`, `<(` and `>(`.
- After a backtick, on Bash only, and a closing backtick counts too. In PowerShell a backtick is an escape.

## Decision
- Issue 135 forbids a shell parser. Quotes, escapes and the end of a nested command are not read, so a doubt adds a refusal and never removes one.
- A nested command is read-only only when it is spelled, after optional white space, as a name of the read-only list in lower case, as `git` with a word of its list except `remote` and `worktree`, or as `gh` with two words of its list. White space, a `)`, a backtick or the end of the segment follows. Any other spelling is not read-only: a quote, a path, or a prefix such as `sudo` or `env`. No length limits this.
- `protect-paths` searches the text for the words of R3, as it does for its other write words, so a harmless text that holds them is refused too. One quote can follow `git`.
- R4 covers its two lines only. The time that a release pattern takes on other text is not part of this card.
- The text is tested in two forms. The first is the text as written. In the second, a run of white space is one blank, and a line separator (U+2028) replaces each place, each backtick and each `)`, with a blank beside it. There `^` and `$` match at each separator, and `.` matches the separator. So `^` reads a nested command as it reads a segment: a quote or a prefix is part of the text. A pattern that names a bracket or a backtick can match in the first form only.

## Effect on a user
Under the default patterns, and with no release authorization, a read-only command that holds both a nested command that is not read-only by the rule above and the words of a release can be refused, such as `echo "$(date) deploy to production is next"`. Reading the date in a separate command avoids it.

## Amendment of 2026-12-24
The owner chose the smaller form after the fourth review: substitutions only. `find -exec` and awk programs go to a later card.
The owner accepted 127 changed lines in place of the budget, and two more reviews.
`tests/surface/hooks.test.ts` stays in `allow_paths`, because the branch changed it before and takes that change back.
After the sixth review, an agent decided under the delegation of the owner: exact spellings and a text search replace the reading of the first 200 characters. The limit of 127 lines stays, with two more reviews. IF both block, THEN the card stops.

## RED
On the base, acceptance 1, 2 and 3 fail, and so does the changed row of acceptance 5. Acceptance 4 passes and guards the time.

## Attempt evidence
File: `tests/surface/hook-nested-commands.test.ts`, 37 tests, unless a row names another. On the base source 36 of them fail, and so does the changed row of tests/surface/ps-guard-read.test.ts. The test of item 4 passes there, as `## RED` says.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-HOOK-NESTED-COMMANDS acceptance 1`, 33 tests, 10 of them with a pattern of their own | pass |
| 2 | `T0-HOOK-NESTED-COMMANDS acceptance 2`, 2 tests: the commands that pass, and the table of commands, patterns and places | pass |
| 3 | `T0-HOOK-NESTED-COMMANDS acceptance 3` | pass |
| 4 | `T0-HOOK-NESTED-COMMANDS acceptance 4`; the two lines hold 105,605 and 100,005 characters | pass |
| 5 | tests/surface/ps-guard-read.test.ts, one changed row; tests/surface/hooks.test.ts is as on main | pass |
| 6 | 64 mutants of src/hooks/index.ts, each alone on a copy, against the new test file; the unchanged copy passes | 63 fail a test, 1 is equivalent |
| 7 | tests/surface/changelog-fragments.test.ts; `changelog.d/T0-HOOK-NESTED-COMMANDS.md` | pass |
| 8 | docs/OPERATIONS.md, the paragraph "Nested commands" after the one on read-only segments | in the diff |

Mutants of item 6:
- Places: `$(`, `<(`, `>(` or the backtick left out; the blanks after a place kept; a PowerShell backtick read as a place, in either guard.
- Read-only spellings: a quote or any other character read as the end; the blank, the `)`, the backtick or the end of the segment not read as the end; `git remote` or `git worktree` read as read-only; upper case read; one blank only in `git` or `gh`; the list of names or the `gh` words left out.
- Which command: only the first or only the last nested command read; every nested command tested, also a read-only one.
- Tested text: only one of the two forms; the text cut at 200 characters; the whole segment.
- Second form: blanks not counted as one; `$(`, `<(`, `>(`, `<(` and `>(` together, the backtick or the `)` left out; the blank before or after one of them kept; a line feed in place of the separator; the flag `i`, `m` or `s` left out.
- `protect-paths`: the whole segment searched; the quote, `.exe`, the word end, upper case or a longer run of blanks not read; each of `add`, `remove`, `move` and `prune` left out.
- Guards: the read left out of either guard; the first pass changed in either; PowerShell left out of `production-gate`; a line continuation not joined, joined with no blank, or joined for some kinds of line break only; the other PowerShell backticks kept.
- `equivalent:` the test `place >= 0` left out of `nestedWrites`. With no place, `slice(-1)` gives one character, and the pattern needs more, so no input can tell the two apart.

Comparison with the source of main, outside the tests:
- Generated commands, 240,000 decisions of the two guards: main refuses 9,248, and the candidate refuses each of them. It refuses 8,927 more, all of them with a nested command.
- Generated commands that a guard stops alone, 6,029 cases: each is also stopped in a nested place.
- Commands recorded in the sessions of this repository, 152,748: main refuses 530, and the candidate refuses each of them. It refuses 2 more. Both hold a nested command and the words of a release in a script or a search text.
