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
  - R3. The reading of PowerShell commands, and every refusal of main, shall stay.
  - R4. The time to read a command shall stay in proportion to its length.
  - R5. `docs/OPERATIONS.md` (the paragraphs of `protect-git`) and `changelog.d/T0-GUARD-BASH-WORDS.md` shall state the change.
acceptance:
  - "1. tests/surface/protect-git.test.ts :: `T0-GUARD-BASH-WORDS acceptance 1`: ten commands that set a guarded setting and four that discard work are refused. Six commands that only read pass. [R1] [R2] [dod arm 2]"
  - "2. Every other test of the DoD passes with no line changed. [R3] [dod arm 2]"
  - "3. Attempt evidence: `fuzz.mjs` of the draft folder compares the guard with the real Bash on 1,500 generated commands for each of two seeds, on main and on the candidate. The candidate misses none that Bash reads as a refused command, and main misses some. In that run no git program can be found: the script shows it before the first command. [R1] [R2]"
  - "4. Attempt evidence: `corpus.mjs` of the draft folder counts the recorded commands with another answer than on main, and names each of them. [R3]"
  - "5. Attempt evidence: the time for a command of 100,000 characters that repeats an operator, a continued line or an open substitution, on main and on the candidate. [R4]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R5. [R5] [dod arm 2]"
depends_on: [T0-GUARD-GIT-FIND-EVAL]
budget: 60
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
- Main refuses a command with a word that git cannot take as its subcommand, and a test holds it. The search for the subcommand passes over such a word, so the refusal stays.
- The reader looked at a fixed length of text for the end of a redirection. Now two sticky expressions read from the operator on, so nothing is copied and no length is fixed.

## RED
On the base, 12 of the 20 commands of acceptance 1 fail.

## PR text
`Closes #1643`.
