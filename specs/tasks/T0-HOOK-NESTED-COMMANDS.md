---
id: T0-HOOK-NESTED-COMMANDS
title: "`production-gate` and `protect-paths` read the commands nested in a read-only command: a substitution, `find -exec` and `system(` of awk (part of issue 135)"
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
  - R1. WHEN a command starts at a place that `## Places` lists, inside a segment whose first word only reads, `production-gate` shall classify that command by its own first words, with the lists it uses for a segment.
  - R2. `production-gate` shall test the text from the first such command that is not read-only to the end of the segment. WHEN those lists name every nested command as read-only, it shall not test the segment.
  - R3. WHEN a nested command is `git worktree` with `add`, `remove`, `move` or `prune`, `protect-paths` shall read the command as a write.
  - R4. WHEN `production-gate` reads the two lines of acceptance 4 under the default patterns, it shall pass both in under 5 seconds.
  - R5. `changelog.d/T0-HOOK-NESTED-COMMANDS.md` shall hold one line that states the deliverable.
  - R6. `docs/OPERATIONS.md` shall state R1, R2 and R3 in a paragraph of its own after the one on read-only segments.
acceptance:
  - 1. tests/surface/hook-nested-commands.test.ts :: `T0-HOOK-NESTED-COMMANDS acceptance 1`, one test for each refused command; each also shows that the first pass decides as before. [R1] [R2] [dod arm 2]
  - 2. Same file :: `T0-HOOK-NESTED-COMMANDS acceptance 2`, nested commands that only read, and two PowerShell commands. [R1] [R2] [dod arm 2]
  - 3. Same file :: `T0-HOOK-NESTED-COMMANDS acceptance 3`, each nested `git worktree` change with and without the first pass, a nested listing, and a PowerShell backtick. [R3] [dod arm 2]
  - 4. Same file :: `T0-HOOK-NESTED-COMMANDS acceptance 4`, a line of 6,600 backtick pairs and a line of 12,500 `$(date)`, each of 100 KB. [R4] [dod arm 2]
  - "5. tests/surface/hooks.test.ts and tests/surface/ps-guard-read.test.ts: five rows expect a refusal in place of a pass, by the ruling of the owner of 2026-12-24. They are two `find` rows, two `awk` rows, and `Write-Output $( ... )` on Bash. No other existing test changes. [R1] [dod arm 2]"
  - "6. Attempt evidence: each mutant alone fails a test of 1 to 5: each place left out; `-exec` read without `find`; `system(` read without `awk`; a PowerShell backtick read as a place; only the first or the last nested command read; the quotes before a name, the brackets after a word or a cut word kept; a word that ends at character 200 dropped, before a space, a bracket or a quote; a bracket inside a word read as its end; the tested text cut short; the read left out of either guard; the first pass changed. [R1] [R2] [R3]"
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
  - "the other forms of issue 135, which stays open: options that write a file, `sed` scripts, and the pipes of awk"
  - "the first pass of `dispatchHook` and the decision under a config that cannot be used"
  - "the paragraph of card T0-HOOK-CLASSIFIER-3 in docs/OPERATIONS.md, which tests/surface/hooks.test.ts quotes"
doc_sync: "docs/OPERATIONS.md (R6)"
---

# T0-HOOK-NESTED-COMMANDS

Issue: 135 (a part; the issue stays open)

## Deliverable
The two guards read a command inside a substitution, after `find -exec` or in `system(` of awk as they read any other command.

## Places
- After `$(`, `<(` and `>(`.
- After a backtick, on Bash only, and a closing backtick counts too. In PowerShell a backtick is an escape.
- After `-exec`, `-execdir`, `-ok` or `-okdir`, in a segment that holds the word `find`.
- After `system(`, in a segment that holds the word `awk`.

## Decision
- Issue 135 forbids a shell parser. Quotes, escapes and the end of a nested command are not read, so a doubt adds a refusal and never removes one.
- The words in the first 200 characters of a nested command classify it. A word that goes on after character 200 is dropped. White space ends a word, and closing brackets and quotes before the white space are not part of it. After character 200 the guard looks past eight of them at most.
- A word with a quote before it is on no list, except the name of the command.
- R4 covers its two lines only. The time that a release pattern takes on other text is not part of this card.
- One text for each segment is tested: from the first nested command that is not read-only. The later ones are part of it.

## Effect on a user
Under the default patterns, and with no release authorization, a read-only command that holds both a nested command outside the read-only lists and the words of a release can be refused, such as `echo "$(date) deploy to production is next"`. Reading the date in a separate command avoids it.

## RED
On the base, acceptance 1, 2 and 3 fail, and so do the changed rows of acceptance 5. Acceptance 4 passes and guards the time.

## Attempt evidence
File: `tests/surface/hook-nested-commands.test.ts` unless a row names another. On the base source, 46 of its 47 tests fail; the test of item 4 passes there, as `## RED` says.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-HOOK-NESTED-COMMANDS acceptance 1`, 39 tests of a refused command and 5 of an anchored pattern | pass |
| 2 | `T0-HOOK-NESTED-COMMANDS acceptance 2` | pass |
| 3 | `T0-HOOK-NESTED-COMMANDS acceptance 3` | pass |
| 4 | `T0-HOOK-NESTED-COMMANDS acceptance 4`; the two lines hold 105,605 and 100,005 characters | pass |
| 5 | tests/surface/hooks.test.ts and tests/surface/ps-guard-read.test.ts; the five rows are the only changed ones | pass |
| 6 | Mutants of src/hooks/index.ts, each alone on a copy, against the new test file; the unchanged copy passes | see below |
| 7 | tests/surface/changelog-fragments.test.ts; `changelog.d/T0-HOOK-NESTED-COMMANDS.md` | pass |
| 8 | docs/OPERATIONS.md, the paragraph "Nested commands" after the one on read-only segments | in the diff |

Mutants of item 6. Each named one fails a test of the item in brackets:
- A place left out: `$(` [1, 2, 3], `<(`, `>(`, a backtick, `-exec`, `-ok`, the `dir` forms, `system(` [1]. A quote beside `-exec`, or the space of `system (`, not read [1, 2].
- A place read too widely: `-exec` without `find`, `system(` without `awk`, a PowerShell backtick, a longer word in place of `-exec`, `system`, `find` or `awk` [2]. `find` or `awk` read in lower case only [1]. A place that takes the mark after it, so that the next place is not read [3].
- Only the first or only the last nested command read [1, 3]. The last one that is not read-only in place of the first [1].
- Quotes or blanks before a name kept, also after a prefix [2, 3]. The prefix dropped [1]. A word of quotes alone dropped, as a name or an argument [1]. The value of an assignment such as `A=''` dropped [2, 3]. Each closing mark after a word kept [2, 3]. A bracket or quote inside a word read as its end [1].
- An argument of `system(` that is not one whole string read by its first words [1]. A whole string not read [2].
- A cut word kept [1]. A word that ends at character 200 dropped: before a space, a bracket or a quote [2, 3]. Seven or nine closing marks in place of eight [2, 1]. 199 characters in place of 200 [2, 3]. No limit on the characters [4].
- The tested text cut short, or blanks or quotes before it kept [1]. The whole segment tested [2].
- The read left out of `production-gate` [1] or of `protect-paths` [3]. The shell not passed to either [2, 3]. The first pass changed in either [1, 3].
- A PowerShell line continuation not joined, joined for some kinds of line break only, or joined for a command that is not nested, in either guard [2, 3].

Two changed bounds are equivalent: no input can tell them apart.
- 201 characters in place of 200 for the words, with the look past them still at character 200. The extra character is white space, or a closing mark that is removed, or a part of a word that is dropped. With both moved, the row with nine closing marks fails [1].
- The look past character 200 without its own end. The pattern reads at most nine characters there.
