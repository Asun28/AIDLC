---
id: T0-GUARD-GIT-SETTINGS
title: "`protect-git` refuses a command that sets one of six settings of git, which turn the git hooks off or give a refused command another form (issue 1549, first part)"
status: todo
branch: T0-GUARD-GIT-SETTINGS
worktree: D:\wt\AIDLC\T0-GUARD-GIT-SETTINGS
allow_paths:
  - src/hooks/protect-git.ts
  - tests/surface/protect-git.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-GUARD-GIT-SETTINGS.md
  - specs/tasks/T0-GUARD-GIT-SETTINGS.md
dod_command: npm run typecheck && node --test tests/surface/protect-git.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/readme.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The guarded names are these six, in any letter case, `core.hooksPath`, `alias.<name>`, `include.path`, `includeIf.<condition>.path`, `remote.<name>.push` and `remote.<name>.mirror`. WHEN a git command, as `protect-git` reads one, has one of the forms A to C of "The forms" below, `protect-git` shall refuse it.
  - R2. WHEN a command has form D, `protect-git` shall refuse it.
  - R3. The refusal shall exit 2, name the command as the other refusals do, and say that it sets what can turn the git hooks off, or give a refused command another form. The refusals of main shall keep their text.
  - R4. Every command that has none of the forms A to D shall get the decision that main gives it. The words of a redirection are no words of a form, so `git config core.hooksPath 2>/dev/null` reads, and passes.
  - R5. `docs/OPERATIONS.md` (the row and the paragraphs of `protect-git`) and `changelog.d/T0-GUARD-GIT-SETTINGS.md` shall state R1 and R2.
acceptance:
  - "1. tests/surface/protect-git.test.ts :: `T0-GUARD-GIT-SETTINGS acceptance 1`, one subtest for each command: at least 35 that set are refused, with the whole text of the refusal, and at least 37 that read or that set another name pass. [R1] [R2] [R3] [R4] [dod arm 2]"
  - "2. The other tests of the DoD pass with no line changed. [R3] [R4] [dod arm 2]"
  - "3. Attempt evidence: each mutant of `mut.mjs` of the draft folder, at least 55, alone fails acceptance 1. [R1] [R2] [R3]"
  - "4. Attempt evidence: `corpus-run.mjs` of the draft folder gives the decision of main and of the candidate on each recorded shell command of the local sessions. Only commands of the forms A to D differ. [R4]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R5. [R5] [dod arm 2]"
depends_on: []
budget: 150
tdd: true
sweep: "`irreversible` has one caller, `refusedGit`, and `refusedGit` has one, `protectGit`, which calls it twice. The loop over the options of git moves into `subcommandAt`, which both readers use. `scan` is called by `refusedGit` and, for a backtick span, by itself."
forbid:
  - "a second shell reader: `scan` is used (issue 135)"
  - "a change of an existing test, or of the deny rules of the settings files"
non_goals:
  - "every way to change a setting of git, or to turn a hook off, that is not one of the forms A to D"
  - "a `gh` command and a request to the API of GitHub: the second part of issue 1549, a card of its own"
  - "the summary row of README.md, which tests/surface/readme.test.ts quotes"
doc_sync: "docs/OPERATIONS.md (R5)."
---

# T0-GUARD-GIT-SETTINGS

## Deliverable
A session cannot turn the git hooks off, or give a refused command another form, with one of the listed forms. The issue stays open for its second part.

## The forms
This list is complete. `<guarded>` is a name of R1. A word is one that `scan` lists, without the words of a redirection: the target, and an unquoted number (in PowerShell also `*`) that touches the operator.

| Form | Command |
|---|---|
| A | git with `-c <guarded>`, `-c <guarded>=<value>`, `--config-env <guarded>=<variable>` or `--config-env=<guarded>=<variable>` before its subcommand; the name ends at the first `=` of `-c`, and at the last `=` of `--config-env`, as in git |
| B | `git config`, with or without `set`, whose first word that is no option is `<guarded>`, with a word after it |
| C | `git config` whose first word that is no option is `<guarded>`, after `unset`, `--unset` or `--unset-all`, in exactly these spellings, with or without a word after it |
| D | the assignment of `GIT_CONFIG_COUNT`, `GIT_CONFIG_PARAMETERS` or `GIT_CONFIG_KEY_<n>`, in any letter case: in front of a git command, as a word of `export`, or as `$env:<variable> =` in PowerShell |

An option of `git config` that takes a value, `-f`, `--file`, `--blob`, `--type`, `--default`, `--comment`, `--value` or `--url`, takes the next word. A `git config` with an option that starts `--get` before the name reads, and passes.

## Decisions
- The list is closed, so that a review can decide each command. Another form is a new card.
- `GIT_CONFIG_GLOBAL` and `GIT_CONFIG_SYSTEM` pass. Of 146,449 recorded commands, 92 set the first one, all to run tests with an empty file of settings.
- Eight recorded commands get another decision. Each sets `core.hooksPath`.
- The operations that main refuses are read with the words of a redirection, as before: an accepted test refuses `git switch main < '--force'`. So `scan` gets a parameter, and `refusedGit` runs a second time for the settings, without the words of a redirection, also in the command of a shell. A refusal of main comes first and keeps its text.
- `scan` lists no word for a process substitution such as `<(echo)`, or for a bare bracket of PowerShell such as `(Get-Location)`. This card does not change that.
- Quoted text of PowerShell is read as before: a word of the forms is the word that `scan` lists on main, also where PowerShell itself divides the text in another way.
- `unset` and `set` count once, as the first word of `git config` that is no option.
- `git config <guarded>` with one word after it can be a read of git with a pattern only behind an option that starts `--get`. So a word after the name is a value.

## RED
On the base, the commands that set pass, so acceptance 1 fails.

## PR text
State the forms and the names in the words of this card. The pull request does not close issue 1549.

## Attempt evidence
RED commit 6ce8648f (tests alone): the 35 commands that set fail on an assertion, the 37 others pass. RED commit f28b241f holds the rows for the findings of the first formal review: 14 fail on an assertion. RED commit a695a975 holds the rows for the message after the second one: 31 fail on an assertion. RED commit c313024a holds the rows for the third one: 20 fail on an assertion. RED commit 65bc39c6 holds the rows for the name of the command in form D: 7 fail on an assertion. RED commit a67032cb holds the rows for the fourth one: 7 fail on an assertion. The GREEN commit adds 5 further rows, which the mutants need.

| Item | Proof | Result |
|---|---|---|
| 1 | tests/surface/protect-git.test.ts, `T0-GUARD-GIT-SETTINGS acceptance 1`, 45 commands that set and 50 that pass, and one refusal of main that keeps its text | fails at RED, passes now |
| 2 | the DoD | passes; no line of an earlier test changed |
| 3 | the 81 mutants of `mut.mjs` as adapted to the repairs, each alone on a copy outside the worktree | control passes; 81 of 81 fail acceptance 1 |
| 4 | `corpus-run.mjs` on 146,449 recorded shell commands | 8 decisions differ; each sets `core.hooksPath` with form A or B |
| 5 | tests/surface/changelog-fragments.test.ts; the texts of R5 in the diff | passes; for the reviewer to read |

Guard sweep: item 3 changes each of these guards and sees a test fail.

| Guard | Changed forms |
|---|---|
| the names | each of the six left out; one letter case; a line separator in a name; the start or the end of a name is enough; a dot is any character |
| `-c` and `--config-env` | each left out; no value in the next word; the other `=` ends the name; the value of an option is read as an option |
| `git config` | no `set`, `unset`, `--unset` or `--unset-all`; any `--unset`; a second `set`; option values as names; `--get` no read; a read refused; `unset` with a value only |
| the variables | each left out; one letter case; `$env:` in Bash, in one letter case or after a path cut; a name over two words; any first word of PowerShell; no space before `=`; `export` left out or in any letter case; in front of any program; after git |
| the redirections | read as words, also in a backtick span; the target or the number read; the words after a target lost; a number that is quoted, in whole or in part, stands before `&>`, or has two digits, in each shell; a number before a process substitution, and a target in brackets of PowerShell; `*` in each shell; the number of a heredoc; text directly behind a process substitution, as a target and on its own; `>&-` of Bash, with and without a blank, and `>&1` of PowerShell, each with text directly behind it; any target of `>&`, or a `-` behind any operator, taken as one of these two |
| the two runs | one text for both reasons; the first run without redirections, or with `>&-` read as whole |
| the message | the number or the letter case of a variable shown; no `git`, no `export` or no `$env:`; `git` named for a value that looks like its path |

R3, the message, as this change reads it: the message has the place and the form of the other refusals, `Blocked: the git command "<command>" ...`, and names the command with `...` for the words left out. Examples are `git ... core.hooksPath ...`, `GIT_CONFIG_COUNT=... git ...`, `export GIT_CONFIG_KEY_<n>=...` and `$env:GIT_CONFIG_COUNT=...`. The words are left out because one of them can be a credential, which CLAUDE.md forbids to echo and which formal reviews 1 to 3 showed. The refusals of main keep their text. The reviewer can judge this reading.

The row `git config core.hooksPath 12>f` in PowerShell moved to the commands that pass. The forms count an unquoted number that touches the operator as a word of the redirection, so the first expectation was wrong.
