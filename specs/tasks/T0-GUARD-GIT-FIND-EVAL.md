---
id: T0-GUARD-GIT-FIND-EVAL
title: "`protect-git` reads the command that `find`, `eval` or `trap` runs, and a git command with a redirection between its words (issue 1550, first part)"
status: merged
branch: T0-GUARD-GIT-FIND-EVAL
worktree: D:\wt\AIDLC\T0-GUARD-GIT-FIND-EVAL
allow_paths:
  - src/hooks/protect-git.ts
  - tests/surface/protect-git.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-GUARD-GIT-FIND-EVAL.md
  - specs/tasks/T0-GUARD-GIT-FIND-EVAL.md
dod_command: npm run typecheck && node --test tests/surface/protect-git.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/readme.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a command that `protect-git` refuses on its own, once the words of its redirections are taken out, stands at a place of the forms A to D of "The forms" below, `protect-git` shall refuse the whole text and name that command. A text with more than one refused command names one of them. A git command that also sets a guarded setting is named by the setting where main does so.
  - R2. The forms shall hold inside each other and inside `bash -c`, at any depth. The guard shall decide the seven lines of acceptance 2, of about 100 KB each, in under 5 seconds together.
  - R3. Every command in which no refused command stands at such a place shall get the decision and the text that main gives it.
  - R4. `docs/OPERATIONS.md` (the paragraphs of `protect-git`) and `changelog.d/T0-GUARD-GIT-FIND-EVAL.md` shall state the forms.
acceptance:
  - "1. tests/surface/protect-git.test.ts :: `T0-GUARD-GIT-FIND-EVAL acceptance 1`, one subtest for each command: at least 45 commands are refused, with a git operation, a setting of git and a `gh` command among them, and at least 34 pass. [R1] [R2] [R3] [dod arm 2]"
  - "2. tests/surface/protect-git.test.ts :: `T0-GUARD-GIT-FIND-EVAL acceptance 2`: seven long lines pass in under 5 seconds. [R2] [dod arm 2]"
  - "3. The other tests of the DoD pass with no line changed. [R3] [dod arm 2]"
  - "4. Attempt evidence: each mutant of `mut-fe.mjs` of the draft folder alone fails an `acceptance 1` test of the file. [R1] [R2] [R3]"
  - "5. Attempt evidence: `corpus-fe.mjs` of the draft folder gives the decision of main and of the candidate on each recorded shell command of the local sessions. Only commands with a refused command at a place of the forms differ. [R3]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R4. [R4] [dod arm 2]"
depends_on: [T0-GUARD-GH-RULES]
budget: 100
tdd: true
sweep: "`refusedGit` has one caller, `protectGit`, which calls it twice: with the words of redirections, for the operations of git, and without them, for the settings and for `gh`. The second call now looks for the operations too, and it alone reads the forms."
forbid:
  - "a second shell reader: `scan` is used (issue 135)"
  - "a change of an existing test, or of the deny rules of the settings files"
non_goals:
  - "every other way to start a program: `timeout`, `nice`, `xargs`, an option of `sudo` or `env`, `git rebase --exec`, `git submodule foreach`, `git bisect run`"
  - "a program file or a script: the second part of issue 1550"
  - "a text that Bash builds when it runs, such as `eval \"$x\"`"
  - "the cost of a long line of nested command texts, such as a chain of `cmd /c` or of `eval` with a quote in it, which grows with the square of its length on main too"
  - "the time that main takes for a text that stands alone, such as a here-document with many continued lines or a long option of `pwsh`: a form reads its text in about that time"
  - "the summary row of README.md, which tests/surface/readme.test.ts quotes"
doc_sync: "docs/OPERATIONS.md (R4)."
---

# T0-GUARD-GIT-FIND-EVAL

## Deliverable
A command that the guard refuses is refused also when `find`, `eval` or `trap` runs it. Issue 1550 stays open for the other launchers and for its second part.

## The forms
This list is complete. A word is one that `scan` lists without the words of a redirection. The program is the first word after the wrappers of main, such as `sudo`, read as main reads the name of `git`.

| Form | Where the command stands |
|---|---|
| A | `find`, in Bash and in PowerShell: the words from `-exec`, `-execdir`, `-ok` or `-okdir` to the next word `;`, or to a word `+` directly behind the word `{}`. These words are one command. Without that end `find` runs nothing. The first end closes the first `find`, so a `find` in these words has none of its own. The guard compares words only: a `-exec` that is the value of another option, as in `find . -name -exec`, counts as the start too. |
| B | `eval`, in Bash: its words without a first `--`, joined with blanks, are a text of Bash |
| C | `trap`, in Bash: its first word that does not start with `-` is a text of Bash |
| D | each place where main reads a git command, read without the words of redirections, those of a shell with a command text among them. The rows of acceptance 1 hold the examples |

The text of `cmd /c` and `cmd /k` counts as Bash here, as on main. So `cmd /c eval git reset --hard` is refused, although `cmd` has no `eval`.
A file name or a number of a redirection never makes a command refused in the forms A to C: `eval 'git push >--force'` passes. Main refuses `git push >--force` alone, and that stays.
`eval` and `trap` are builtins, so B and C need exactly these words: `/bin/eval`, `EVAL` and `trap.exe` are other programs.

## Decisions
- This card replaces T0-GUARD-GIT-LAUNCHERS, which the review blocked four times. That card read the new forms in the pass that keeps the words of redirections, as main does for `git checkout main < -f`. The name of a file then counted as a program. Here the pass without redirections reads the forms, so the first pass stays as on main.
- Form D comes with this order at no cost: the second pass looks for the operations in all of its commands.
- A git operation that only the second pass finds is named without the words of a redirection.
- Of 146,449 recorded commands of the local sessions, none gets another decision.

## RED
On the base, the commands that acceptance 1 refuses pass, so acceptance 1 fails. Three rows keep a refusal of main and pass on the base: `git push 2>log --force`, `git >log -c alias.x=secret reset --hard`, and the `eval` with a setting behind it. Acceptance 2 passes on the base.

## PR text
`Refs #1550`: the other launchers and the script files stay open there.
