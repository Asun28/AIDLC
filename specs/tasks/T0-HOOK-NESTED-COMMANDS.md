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
File: `tests/surface/hook-nested-commands.test.ts`, 40 tests, unless a row names another. On the base source 39 of them fail, and so does the changed row of tests/surface/ps-guard-read.test.ts. The test of item 4 passes there, as `## RED` says.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-HOOK-NESTED-COMMANDS acceptance 1`, 37 tests, 14 of them with an anchored pattern | pass |
| 2 | `T0-HOOK-NESTED-COMMANDS acceptance 2` | pass |
| 3 | `T0-HOOK-NESTED-COMMANDS acceptance 3` | pass |
| 4 | `T0-HOOK-NESTED-COMMANDS acceptance 4`; the two lines hold 105,605 and 100,005 characters | pass |
| 5 | tests/surface/ps-guard-read.test.ts, one changed row; tests/surface/hooks.test.ts is as on main | pass |
| 6 | 85 mutants of src/hooks/index.ts, each alone on a copy, against the new test file; the unchanged copy passes | each fails a test |
| 7 | tests/surface/changelog-fragments.test.ts; `changelog.d/T0-HOOK-NESTED-COMMANDS.md` | pass |
| 8 | docs/OPERATIONS.md, the paragraph "Nested commands" after the one on read-only segments | in the diff |

Mutants of item 6. The brackets hold the items whose tests fail:
- A place left out: `$(` [1, 2, 3], `<(`, `>(` [1], a backtick [1, 3]. A PowerShell backtick read as a place, in either guard [2, 3].
- Only the first or only the last nested command read, in either guard [1, 2, 3]. Every nested command tested, also a read-only one [2].
- Only the long text or only the short texts tested [1]. The long text cut at 200 characters [1]. The whole segment tested [1, 2].
- The quotes or blanks before a name kept, also after a prefix [2, 3], or before either tested text [1, 2]. The prefix dropped before the command is classified [1].
- The tested texts not read from the name after a prefix, or only from there. Each of `sudo`, `time`, `env`, quotes around the prefix and the assignments of `env` left out [1]. A prefix found inside a text [2].
- Each closing mark after a word kept [2, 3]. A mark inside a word read as its end [1]. A word of quotes alone dropped, as a name, as an argument or before a tested text [1, 2, 3]. The value of an assignment dropped [2, 3].
- Blanks not counted as one [1, 2]. The place taken from the text with the blanks joined [2].
- 199 or 201 characters in place of 200 [1, 2]. A cut word kept. A word that ends at character 200 dropped, before white space, a closing mark or the end of the text [1, 2, 3].
- A cut git command read as read-only [1] or not as a write [3]. A git command that fits read as cut [3]. The count of its words, an empty word, a missing name and any other name [1, 2, 3].
- The read left out of `production-gate` [1, 2] or of `protect-paths` [3]. The first pass changed in either [1, 3].
- A PowerShell line continuation not joined, or joined for some kinds of line break only [3].
