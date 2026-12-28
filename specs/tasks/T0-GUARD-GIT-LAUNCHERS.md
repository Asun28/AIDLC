---
id: T0-GUARD-GIT-LAUNCHERS
title: "`protect-git` reads a git command that another program starts, in one of six forms (issue 1550, first part)"
status: todo
branch: T0-GUARD-GIT-LAUNCHERS
worktree: D:\wt\AIDLC\T0-GUARD-GIT-LAUNCHERS
allow_paths:
  - src/hooks/protect-git.ts
  - tests/surface/protect-git.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-GUARD-GIT-LAUNCHERS.md
  - specs/tasks/T0-GUARD-GIT-LAUNCHERS.md
dod_command: npm run typecheck && node --test tests/surface/protect-git.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/readme.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a git command that `protect-git` refuses on its own stands at a place of the forms A to F of "The forms" below, `protect-git` shall refuse it, with the text and the name that the git command alone gets.
  - R2. The forms shall hold inside each other at any depth, as `bash -c` does on main. The guard shall decide the five lines of acceptance 2, of about 100 KB each, in under 5 seconds together.
  - R3. Every command in which no refused git command stands at such a place shall get the decision that main gives it.
  - R4. `docs/OPERATIONS.md` (the paragraphs of `protect-git`) and `changelog.d/T0-GUARD-GIT-LAUNCHERS.md` shall state the forms.
acceptance:
  - "1. tests/surface/protect-git.test.ts :: `T0-GUARD-GIT-LAUNCHERS acceptance 1`, one subtest for each command: at least 33 are refused, 4 of them for a setting of git, and at least 24 pass. A refusal has the whole text. [R1] [R2] [R3] [dod arm 2]"
  - "2. tests/surface/protect-git.test.ts :: `T0-GUARD-GIT-LAUNCHERS acceptance 2`: five long lines pass in under 5 seconds. [R2] [dod arm 2]"
  - "3. The other tests of the DoD pass with no line changed. [R3] [dod arm 2]"
  - "4. Attempt evidence: each mutant of `mut.mjs` of the draft folder, at least 41, alone fails acceptance 1. [R1] [R2] [R3]"
  - "5. Attempt evidence: `corpus-run.mjs` of the draft folder gives the decision of main and of the candidate on each recorded shell command of the local sessions. Only commands with a refused git command at a place of the forms differ. [R3]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R4. [R4] [dod arm 2]"
depends_on: [T0-GUARD-GIT-SETTINGS]
budget: 110
tdd: true
sweep: "`innerCommand` has one caller, `refusedGit`. The name of a program is read in one place, `programOf`."
forbid:
  - "a second shell reader: `scan` is used (issue 135)"
  - "a change of an existing test, or of the deny rules of the settings files"
non_goals:
  - "every other way to start a program, and a command that an option or a pipe gives to a program"
  - "a program file or a script: the second part of issue 1550, a card of its own"
  - "a variable of git settings in front of a launcher"
  - "the cost of a long line of nested command texts, which grows with the square of its length on main too"
  - "the summary row of README.md, which tests/surface/readme.test.ts quotes"
  - "the text of the refusals: a refused operation prints the words of its git command, as on main, and a setting has the fixed form of T0-GUARD-GIT-SETTINGS. A shorter text for the operations changes accepted tests and is a card of its own"
doc_sync: "docs/OPERATIONS.md (R4)."
---

# T0-GUARD-GIT-LAUNCHERS

## Deliverable
A refused git command is refused also when one of the listed programs or git subcommands starts it. The issue stays open for its second part.

## The forms
This list is complete. A word is one that `scan` lists. A wrapper is a word of `WRAPPERS` on main, such as `sudo` or `env`.

| Form | Where a git command stands |
|---|---|
| A | behind `timeout`, `nice`, `ionice`, `stdbuf`, `setsid`, `doas` or `xargs`, or behind a wrapper and its first option, a word that starts with `-`: at each of the next 16 words |
| B | in the words of `find` from `-exec`, `-execdir`, `-ok` or `-okdir` to the next `;` or `{} +`: these words are a command of their own. Without that end `find` runs no command. |
| C | in the text of `eval`: its words joined with blanks, without a `--` in front |
| D | in the text of `trap`: its first word that is no option |
| E | in each text of `git rebase`: the word after `-x` or `--exec`, and the rest of `-x<text>` and `--exec=<text>` |
| F | in the command of `git submodule foreach` and `git bisect run`: the words after it and its options. One word is a text. More words are the words of one command. |

At a place of A a command text can stand too, that of `bash -c` and the other shells of main, or of C to F, and `find` with its commands of B. The reading of A ends at the first of these, because the words after it are its arguments.

## Decisions
- The list is closed, so that a review can decide each command. Another form is a new card.
- The guard reads no option of a launcher. So a word `git` within the 16 words counts as the start of a command, also where the program takes it as data.
- The recorded commands of the local sessions (146,449) hold about 5,300 uses of the listed programs. None gets another decision through this card.
- The refusals keep their two texts. The words of a refused operation are the ones that main prints for the same git command, for example in `bash -c`.
- The limit of 16 keeps the time of a long line in step with its length.

## RED
On the base, the commands that acceptance 1 refuses pass, so acceptance 1 fails.

## PR text
State the forms in the words of this card. The pull request does not close issue 1550.
