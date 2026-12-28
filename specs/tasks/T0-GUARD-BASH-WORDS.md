---
id: T0-GUARD-BASH-WORDS
title: "`protect-git` divides a Bash command into words where Bash does (issue 1643)"
status: merged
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
