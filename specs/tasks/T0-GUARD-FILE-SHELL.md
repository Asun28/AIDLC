---
id: T0-GUARD-FILE-SHELL
title: "`protect-paths` refuses a shell command that may write a guard file of the main checkout (issue 1552, option B)"
status: todo
branch: T0-GUARD-FILE-SHELL
worktree: D:\wt\AIDLC\T0-GUARD-FILE-SHELL
allow_paths:
  - src/hooks/index.ts
  - src/hooks/protect-git.ts
  - tests/surface/guard-files.test.ts
  - docs/OPERATIONS.md
  - README.md
  - changelog.d/T0-GUARD-FILE-SHELL.md
  - specs/tasks/T0-GUARD-FILE-SHELL.md
dod_command: npm run typecheck && node --test tests/surface/guard-files.test.ts tests/surface/hooks.test.ts tests/surface/protect-git.test.ts tests/surface/readme.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a Bash or PowerShell command may write a guard file, git data or loop state of the main checkout, as T0-HOOK-GUARD-FILES defines them, `protect-paths` shall refuse it. A command may write a file that is the target of a `>` redirection, and each file named in the arguments of a program that is not a known reader or that has an option that writes.
  - R2. A command that names such a file only as the argument of a known reader, in quoted text of a reader, in the body of a heredoc or in a comment shall pass, and so shall every command that names none. A `cd` to a literal path shall be followed.
  - R3. The refusal shall name the file and say how to read it. The refusal of an edit shall stay as on main. A refusal of another guard shall stay.
  - R4. `docs/OPERATIONS.md` (Hooks), `README.md` and `changelog.d/T0-GUARD-FILE-SHELL.md` shall state the rule. `docs/OPERATIONS.md` shall also name what the guard does not see, which is a file that only a variable, a pattern, the name of its directory or a script names.
acceptance:
  - "1. tests/surface/guard-files.test.ts :: `T0-GUARD-FILE-SHELL acceptance 1`, on a real repository: the 37 Bash and 4 PowerShell commands that may write are refused, each with the advice of R3. [R1] [R3] [dod arm 2]"
  - "2. Same file :: `T0-GUARD-FILE-SHELL acceptance 2`: the commands that read, one in a linked worktree and one after a `cd` into it pass the whole dispatcher. [R2] [dod arm 2]"
  - "3. The other tests of the DoD files pass unchanged: the whole text of the refusal of an edit, and every decision of `protect-git`, whose reader now also gives the targets. [R3] [dod arm 2]"
  - "4. Attempt evidence: each mutant of `mut.mjs` of the draft folder alone fails acceptance 1 or 2. [R1] [R2] [R3]"
  - "5. Attempt evidence: `npm run build && npm run bench -- --check` exits 0. [R2]"
  - "6. tests/surface/changelog-fragments.test.ts and readme.test.ts, and reviewer-verified against the diff: the texts of R4. [R4] [dod arm 2]"
depends_on: [T0-GUARD-FILE-IDENTITY]
budget: 150
tdd: true
sweep: "`scan` has one caller, `refusedGit`, which now reads through `shellCommands`. The frozen paths keep `WRITE_VERBS`."
forbid:
  - "a second shell reader: the one of `protect-git` is used (issue 135)"
  - "a change of an existing test, or of a decision of `production-gate`, `protect-git` or `stdin-script`"
non_goals:
  - "the test files of a fix task: issue 1553"
  - "a git command that another program starts: issue 1550"
  - "what a variable, a pattern, a directory name or a script names"
doc_sync: "docs/OPERATIONS.md: the row and the paragraph of the guard files. README.md: one sentence."
---

# T0-GUARD-FILE-SHELL

## Deliverable
The protection of the guard files holds for a shell command as it does for an edit.

## Decision between the options of the issue
Option B, the recommended one: every word of a command that is no known reader. The trial split the command text at `;`, `|` and line breaks and did not read quotes. This card reads the command with the scanner that `protect-git` has. That needs no new reader, follows a `cd`, and does not take the text of a heredoc or a commit message for a command.

| Measured on 65,196 different shell commands of earlier sessions in this checkout | Refused |
|---|---|
| option B as in the trial | 1.70 % |
| this card | 0.57 % |

Most of the refused ones are inline programs that open loop state themselves. They pass when `cat` feeds the program.

## RED
`acceptance 1` fails on the base with its first command. `acceptance 2` passes there: it holds what must stay.

## Contract change
A session can no longer run a program on loop state by its path. It uses `aidlc`, a listed reader or a pipe.

## Order
After T0-GUARD-FILE-IDENTITY, whose code it extends. T0-SMALL-ISSUES-1618-1620 changes another paragraph of `docs/OPERATIONS.md`: one after the other.

## PR text
Closes #1552
