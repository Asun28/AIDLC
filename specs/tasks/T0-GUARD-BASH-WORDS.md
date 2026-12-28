---
id: T0-GUARD-BASH-WORDS
title: "`protect-git` divides a Bash command into words where Bash does (issue 1643)"
status: todo
branch: T0-GUARD-BASH-WORDS
worktree: D:\wt\AIDLC\T0-GUARD-BASH-WORDS
allow_paths:
  - src/hooks/protect-git.ts
  - tests/surface/protect-git.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-GUARD-BASH-WORDS.md
  - specs/tasks/T0-GUARD-BASH-WORDS.md
dod_command: npm run typecheck && node --test tests/surface/protect-git.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `scan` shall end a word of a Bash command only where Bash ends it, in the spellings that the tests of acceptance 1 hold. A command inside such a word stays read on its own.
  - R2. `scan` shall end a redirection of a Bash command only where Bash ends it, in the spellings that the tests of acceptance 1 hold.
  - R3. A command that `scan` divides as on main, and each text that PowerShell itself reads, shall get the answer of main. A Bash text in a PowerShell command, such as the one of `bash -c`, is read as R1 says. The refusal of a git operation whose words hold `<()` or `>()` in Bash names the subcommand or `--no-verify` alone, as T0-GUARD-GIT-FIND-EVAL does for its second reading, because an argument can hold a secret.
  - R4. The time to read a command shall stay in proportion to its length.
  - R5. `docs/OPERATIONS.md` (the paragraphs of `protect-git`) and `changelog.d/T0-GUARD-BASH-WORDS.md` shall state the change.
acceptance:
  - "1. tests/surface/protect-git.test.ts :: `T0-GUARD-BASH-WORDS acceptance 1`: ten commands that set a guarded setting and six that discard work are refused, and no refusal shows an argument. Eight commands that do neither pass, one of them in PowerShell too. [R1] [R2] [dod arm 2]"
  - "2. Same file :: `T0-GUARD-BASH-WORDS acceptance 2`: eleven long lines with these spellings pass in under 5 seconds together. [R4] [dod arm 2]"
  - "3. Every other test of the DoD passes with no line changed. [R3] [dod arm 2]"
  - "4. Attempt evidence: `fuzz.mjs` of the draft folder compares the guard with the real Bash on 1,500 generated commands for each of two seeds, on main and on the candidate. The candidate misses none that Bash reads as a refused command, and main misses some. In that run no git program can be found: the script shows it before the first command. [R1] [R2]"
  - "5. Attempt evidence: `corpus.mjs` of the draft folder counts the recorded commands with another answer than on main, and names each of them. [R3]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R5. [R5] [dod arm 2]"
depends_on: [T0-GUARD-GIT-FIND-EVAL]
budget: 100
tdd: true
sweep: "`scan` in src/hooks/protect-git.ts is the only reader of words of this guard, and `refusedGit` its only caller outside the function. `subcommandAt` has two callers, `guardedSetting` and `irreversible`."
forbid:
  - "a change of the lists of refused commands and settings"
  - "a command text from the owner's local records, or a form that the guard still passes, in the card, the pull request or an issue"
  - "a comparison with a real shell in which a git program can be found"
non_goals:
  - "the words of PowerShell commands"
  - "what a variable or the output of a command holds"
doc_sync: "docs/OPERATIONS.md (R5)."
---

# T0-GUARD-BASH-WORDS

## Deliverable
The guard reads a few rare spellings of a Bash command as Bash does. Until now it ended a word or a redirection too early in them, so it did not see a refused command, or it refused one that only reads.

## Decisions
- The issue names the causes in general words, and so does this card: the guard passes these spellings until the merge. The tests of the pull request show them together with the repair.
- The first choice of the issue: `scan` divides the commands as Bash does. The second choice, a refusal of what cannot be divided with certainty, would refuse normal commands.
- A refusal of main goes where Bash gives git another word than the one that main read. Such a command does nothing that the guard refuses.
- Main refuses a command with a word that git cannot take as its subcommand, and a test holds it. The search for the subcommand passes over such a word, so the refusal stays.
- The reader looked at a fixed length of text for the end of a redirection. Now two sticky expressions read from the operator on, so nothing is copied and no length is fixed.

## RED
On the base, 15 of the 24 Bash commands of acceptance 1 fail.

## PR text
`Closes #1643`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-GUARD-BASH-WORDS acceptance 1` in tests/surface/protect-git.test.ts | On the source of main, 15 of the 24 Bash commands fail. On the candidate all pass. A table of eleven more commands holds answers that stay as on main; each gives the same answer on main. |
| 2 | `T0-GUARD-BASH-WORDS acceptance 2` | The eleven lines pass in about 1 s together. Every new expression was also timed on 100 KB and 400 KB of one repeated character or spelling: at most 0.3 s and 0.7 s, in proportion to the length, and close to main. |
| 3 | The other tests of the DoD, with no line changed | All pass. |
| 4 | `fuzz.mjs` of the draft folder, seeds 7 and 11 | Main misses 6 of 75 and 7 of 74 commands that Bash reads as refused. The candidate misses none. The script first shows that no git program can be found. Its random numbers repeat, so only 419 and 380 of the 1,500 commands are different ones. The same script with a better generator (seed 21) gives 294 commands to refuse: main misses 70, the candidate none. |
| 5 | `corpus.mjs` of the draft folder on 146,449 recorded commands, 223 of them refused | No command gets another decision or another text than on main, so there is none to name. |
| 6 | tests/surface/changelog-fragments.test.ts; the texts read against R1 to R3 | Passes. Both texts name the word, the redirection, and the short refusal for `<()` or `>()`, also as quoted text. |

The candidate refuses 16 and 18 commands of the two seeds without need, and main 10 and 13. In the ones that were read, a substitution without output stands where Bash gives git no word. The guard does not know the output of a command, so it counts such a substitution as a word (non-goal).

Two parts of the draft were changed. The text of `cmd` keeps the reading of main, because there `>(x)` names a file and the git command runs. A chain of `eval` with a variable is now read at once, because it took a time that grew with the square of its length.

Guard sweep: 45 mutants of the change, each alone on a copy, fail a test of the file; the control passes. They cover these guards.

| Guard | Loosened forms | Failing test |
|---|---|---|
| a process substitution in a word: `<`, `>`, not in PowerShell, not in `cmd` | each part dropped | acceptance 1; for PowerShell a row of main |
| the mark of one that starts its word | never, or always | acceptance 1 |
| the operator: continued lines with LF and CR LF, more than one, more than one character, not before a bracket, sticky, its fallback, PowerShell apart | each part dropped | acceptance 1 |
| the `-` of `>&-`: blank, tab, continued lines with LF and CR LF, sticky, only after `&`, only in the second reading, PowerShell apart | each part dropped | acceptance 1 and 2; rows of main |
| a substitution alone is no subcommand: `<`, `>`, marked, whole word, not in PowerShell | each part dropped | acceptance 1 |
| the short refusal: `<`, `>`, not in PowerShell, not for other words | each part dropped, or always | acceptance 1 |
| `eval` read at once: quote, double quote, backslash | each dropped; `$`, a backtick or the class of main added | acceptance 1 and 2; a row of main |
| the `cmd` flag | not set, or not passed | acceptance 1 |
| `^` of the substitution test in `scan` | none | equivalent: it reads two characters, so the match can only start at the first |
| `^` of the subcommand test | none | equivalent: `scan` sets the mark only where a word starts |
