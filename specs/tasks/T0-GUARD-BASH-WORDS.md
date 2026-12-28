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
  - R4. The time for the spellings of R1 and R2 shall stay in proportion to their length, also in a long `eval` chain of otherwise plain words. Other `eval` chains shall be read one by one, as on main.
  - R5. `docs/OPERATIONS.md` (the paragraphs of `protect-git`) and `changelog.d/T0-GUARD-BASH-WORDS.md` shall state the change.
acceptance:
  - "1. tests/surface/protect-git.test.ts :: `T0-GUARD-BASH-WORDS acceptance 1`: ten commands that set a guarded setting and six that discard work are refused, and no refusal shows an argument. Eight commands that do neither pass, one of them in PowerShell too. [R1] [R2] [dod arm 2]"
  - "2. Same file :: `T0-GUARD-BASH-WORDS acceptance 2`: nine long lines with these spellings pass in under 5 seconds together. [R4] [dod arm 2]"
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
  - "the time for a chain of `eval` that main reads one by one (issue 1668)"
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
- Amended on 2026-12-28: a faster reading of the other `eval` chains left this card (issue 1668). In each of four reviews it changed an answer or the time for some text, and issue 1643 does not ask for it.

## RED
On the base, 15 of the 24 Bash commands of acceptance 1 fail.

## PR text
`Closes #1643`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-GUARD-BASH-WORDS acceptance 1` in tests/surface/protect-git.test.ts | On the source of main, 15 of the 24 Bash commands fail. On the candidate all pass. The same test holds 69 more commands: 17 whose refusal shows no argument, and 52 that give the same answer on main. |
| 2 | `T0-GUARD-BASH-WORDS acceptance 2` | The nine lines pass in about 0.5 s together. |
| 3 | The other tests of the DoD, with no line changed | All pass. |
| 4 | `fuzz.mjs` of the draft folder, seeds 7 and 11 | Main misses 6 of 75 and 7 of 74 commands that Bash reads as refused. The candidate misses none. The script first shows that no git program can be found. Its random numbers repeat, so only 419 and 380 of the 1,500 commands are different ones. The same script with a better generator and quoted marks (seed 21) gives 307 commands to refuse: main misses 69, the candidate none. |
| 5 | `corpus.mjs` of the draft folder on 146,449 recorded commands, 223 of them refused | No command gets another decision. One gets another text: record 28768, a Bash command of 1,981 characters. It holds a process substitution in front of a `git checkout`, so its refusal names the subcommand alone. |
| 6 | tests/surface/changelog-fragments.test.ts; the texts read against R1 to R3 | Passes. Both texts name the word, the redirection, `cmd`, and each case of the short refusal. |

All these results are from one run on the final source. The candidate refuses some commands of the seeds without need, and so does main. In the ones that were read, a substitution without output stands where Bash gives git no word. The guard does not know the output of a command, so it counts such a substitution as a word (non-goal).

The amendment moved three long `eval` chains out of acceptance 2 to issue 1668. The test held them on this branch only: a backtick span, a text of pattern characters, and `eval --` with `$()`. No test of main changed.

Properties against main, checked without running a command:

1. Secret: a refusal that shows an argument has exactly the text of main for the same input.
2. Same answer: an input without a process substitution and without a continued line in an operator gets the decision and the text of main. So does every input for PowerShell or `cmd` that holds no Bash text.
3. Quoted marks: `<()`, `-<()`, `#()` or a no-break space as quoted text in the words of `cmd`, `git`, `bash`, `sh`, `find`, `trap` or `eval` change no decision of main.

- Generated inputs, seeds 1 and 2: 148,060 inputs, of which main refuses 53,834, and 160,000 more with quoted marks. They combine line ends, blanks, control characters, quoted texts, nested shells, and chains of 1 to 70 `eval` with several refused commands. No input breaks a property. The same generator finds the first fault of R3 decision 4 in the source of that decision.
- All 1,508,597 sequences of one to five of 16 characters and marks in front of two git commands: no sequence breaks a property.

R3 decisions 1 to 4 had twelve findings, and all were real. The guard now marks a process substitution apart from its text, so no typed word is taken for one. It reads a chain of `eval` as main does, and only plain words and process substitutions are read at once. From the first place on where the guard divides the input in another way than main did, no refusal shows an argument.

Guard sweep: 73 mutants of the change, each alone on a copy, fail a test of the file; the control passes. 6 of them, all of a chain of `eval`, run past the limit of 45 s in place of the 5 s of acceptance 2. They cover these guards.

| Guard | Loosened forms | Failing test |
|---|---|---|
| a process substitution in a word: `<`, `>`, not in PowerShell, not in `cmd` | each part dropped | acceptance 1; for PowerShell a row of main |
| the mark of a substitution alone: made by `scan` only, compared by identity, for the subcommand, `trap` and `cmd` | never, for a longer word, for any word of three characters, by its text, for none of the three | acceptance 1 |
| the operator: continued lines with LF and CR LF, more than one, more than one character, not before a substitution, PowerShell and `cmd` apart | each part dropped | acceptance 1 |
| the `-` of `>&-`: blank, tab, continued lines with LF and CR LF, sticky, only after `&`, only in the second reading, PowerShell and `cmd` apart, the 63 blanks of main in `cmd` | each part dropped | acceptance 1 and 2; rows of main |
| the short refusal: after a substitution, after a joined operator, from a backtick span, for the later texts, for `<()` as text, not in PowerShell or `cmd`, not for other words | each part dropped, or always | acceptance 1; rows of main |
| a chain of `eval` read at once: plain words, each substitution with a `#` behind it, `--`, `cmd` apart | each dropped or widened | acceptance 1 and 2 |
| the `cmd` flag: set, passed on, in a backtick span, in `eval` | each dropped | acceptance 1 |

One more mutant passes every test, and no input can tell it apart: the operator expression with a global flag, since the character at its start always matches.
