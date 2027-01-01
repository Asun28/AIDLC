---
id: T0-GUARD-GIT-KNOWN
title: "`protect-git` knows the git subcommands and refuses the forms that lose work or history (issue 1548)"
status: todo
branch: T0-GUARD-GIT-KNOWN
worktree: D:\wt\AIDLC\T0-GUARD-GIT-KNOWN
allow_paths:
  - src/hooks/protect-git.ts
  - tests/surface/protect-git.test.ts
  - docs/OPERATIONS.md
  - README.md
  - changelog.d/T0-GUARD-GIT-KNOWN.md
  - specs/tasks/T0-GUARD-GIT-KNOWN.md
dod_command: npm run typecheck && node --test tests/surface/protect-git.test.ts tests/surface/hooks.test.ts tests/surface/settings-deny.test.ts tests/surface/command-lines.test.ts tests/surface/readme.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN main lets a git command through and the command, read without the words of a redirection, has a form of the list "The forms" below, `protect-git` shall refuse it with the text that main gives for a command that discards work or history, and name the subcommand alone, such as `git ... push ...`, because an argument can hold a secret. The name of a descriptor in braces in front of a redirection, such as `{fd}` in `{fd}>&2`, counts as a word of the command.
  - R2. WHEN main lets a git command through and its subcommand, read as in R1, is not on the list of known subcommands and is a word of lower-case letters, digits and `-` or begins with an expansion, `protect-git` shall refuse the command and say that the guard does not know the subcommand. It shall show no word of the command.
  - R3. Every other command shall get the answer of main, and each refusal of main shall keep its text.
  - R4. `docs/OPERATIONS.md` (Hooks) shall state each form of the list, the rule on an unknown subcommand and how a refusal names the command. `README.md` and `changelog.d/T0-GUARD-GIT-KNOWN.md` shall state the change with examples. All three shall name the three forms that still pass.
acceptance:
  - "1. tests/surface/protect-git.test.ts :: `T0-GUARD-GIT-KNOWN acceptance 1`: each row of `LOSING` and `UNKNOWN` is refused with its text, each row of `HARMLESS` passes, four rows run in PowerShell, four rows show that no argument is in the text, and a guarded setting keeps its text in front of `branch -D` and in a later command. One row holds the reading of a descriptor name in braces: `git checkout HEAD --pathspec-from-file {fd}>&2 --forc` is refused. Each cell of the list below has a row in `LOSING` or in an older test. [R1] [R2] [R3] [dod arm 2]"
  - "2. Every other test of the DoD passes with no line changed, except two rows: `eval git eval reset --hard` of `T0-GUARD-GIT-FIND-EVAL acceptance 1`, and `cmd /c 'git 2>(x) reset --hard'` of `T0-GUARD-BASH-WORDS acceptance 1`. They passed because git has no subcommand `eval` or `2`, and R2 now refuses them. The rows move to acceptance 1 with their refusal. [R2] [R3] [dod arm 2]"
  - "3. Attempt evidence: `corpus.mjs` of the lane folder gives both versions each of the 146,449 recorded commands and runs none. Every command with another answer is listed with the form that refuses it, and none goes from refused to passed. The draft has 44, all of a form below. [R1] [R2] [R3]"
  - "4. Attempt evidence: `table.mjs` of the lane folder judges each mutant by the rows of the test, in one process and in seconds. Each mutant of `LOSES`, `readArguments` and `losing` alone (a dropped entry, option, value or condition, a changed bound) fails acceptance 1, except the ones marked `equivalent:` with the reason. [R1] [R2] [R3]"
  - "5. tests/surface/readme.test.ts and changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R4. [R4] [dod arm 2]"
depends_on: [T0-GUARD-BASH-WORDS]
budget: 150
tdd: true
sweep: "`irreversible` stays as it is and answers first. `git --list-cmds=main,nohelpers` of git 2.56.1 names the subcommands. `KNOWN` holds the ones of them that lose nothing in common use or have an entry in `LOSES`, and `lfs`. Left out are: what rewrites or removes history or objects (`filter-branch`, `history`, `replay`, `prune`, `prune-packed`, `repack`, `replace`, `fast-import`, `multi-pack-index`, `subtree`); what another git command calls (`fetch-pack`, `send-pack`, `index-pack`, `pack-objects`, `pack-redundant`, `unpack-file`, `unpack-objects`, `mailsplit`, `merge-*` other than `merge-base`, `merge-file` and `merge-tree`, `credential*`, `remote-*`); servers and mail (`daemon`, `http-*`, `receive-pack`, `upload-*`, `imap-send`, `send-email`, `quiltimport`); graphical tools (`gui`, `citool`); and `for-each-repo`, `pickaxe` and `update`. A search of docs/, README.md, templates/ and .claude/ finds one refused command that a reader is told to run, `update-ref -d` in two places of docs/OPERATIONS.md; both now name the owner."
forbid:
  - "a refusal of `git worktree remove --force`, of `git restore`, or of a `git checkout` with paths and without a force option that main lets through"
  - "a change of `irreversible`, or of an existing test other than the two rows of acceptance 2"
non_goals:
  - "the three forms of `forbid`: lanes use them about 1,000 times in the record, and the owner decides on them"
  - "`checkout -B` and `switch -C`, which move a branch whose old commit stays in its reflog"
  - "a command that git itself runs for another one, such as `rebase --exec` or `bisect run`"
  - "a `fetch` with a forced refspec into a local branch, and `--shallow-file`, an option of git that its documentation does not name"
  - "a word with a capital letter as the subcommand: main lets it pass and a test holds it, though git can run an alias of that name"
  - "an option of git that takes a value and is not in `values`, when that value looks like an option or an operand of the list"
  - "the name of a descriptor in braces in front of a redirection, such as `{fd}>&2`: Bash removes it and the guard reads it as a word, so such a command can pass, or be refused, by that reading"
doc_sync: "docs/OPERATIONS.md, README.md (R4)."
---

# T0-GUARD-GIT-KNOWN

## Deliverable
A git command that loses work or history is refused in the forms that issue 1548 names, except three that the owner decides on, and a subcommand that the guard does not know does not run. The owner asked for this on 2026-12-24: a form that is not known to be safe must not run.

## The forms
This list is complete.

| Subcommand | Refused with |
|---|---|
| `push` | `--force`, `--force-with-lease`, `--mirror`, `--delete`, `--prune`, `-f`, `-d`, an operand that begins with `+`, `:`, `$` or a backtick |
| `branch` | `--force`, `-f`, `-D`, `-M`, `-C` |
| `tag` | `--force`, `--delete`, `-f`, `-d` |
| `stash` | `drop`, `clear` |
| `reflog` | `expire`, `delete`, `drop` |
| `gc` | `--prune` |
| `update-ref` | `-d`, `--stdin` |
| `symbolic-ref` | `-d`, `--delete` |
| `reset` | `--hard`, `--merge` |
| `read-tree` | `--reset` |
| `clean`, `checkout-index`, `mv` | `--force`, `-f` |
| `rm` without `--cached` | `--force`, `-f` |
| `checkout` | `--force`, `-f`, and the two path forms of main |
| `switch` | `--force`, `--discard-changes`, `-f` |
| `submodule` | `deinit`, `foreach`, `--force`, `-f` |
| `am` | `--no-verify`, `-n` |
| `commit` | `--no-verify`, `-n` |
| `merge`, `pull`, `push`, `rebase` | `--no-verify` |
| every other one | `--no-verify`, whole, as on main |

A long option counts whole and cut short, also where git calls the short form ambiguous. A short option counts in a cluster, up to a letter whose value is the rest. A word after `--` is no option. The value of an option in `values` is neither an option nor an operand, and neither is the signing key behind `-S` in the same word. The words of git before the subcommand are read as on main.

## Decisions
- Option B of the issue, a list of what is known, was decided on 2026-12-28 (Codex advised it, the orchestrator agreed). The trial list of the issue refuses 4,109 recorded git commands, mostly normal work. So the list here comes from the record: a known subcommand is refused only in a form that git documents as losing work or history.
- The new list is read in a third reading, when main refuses nothing. So each refusal of main keeps its text.
- A user's own alias is not known, so it is refused. The refusal says why, and the owner runs the command, or the session writes the full one.
- Amended on 2026-12-28 (R1, R2, the first `forbid` entry, the list): the texts now agree with each other. A `checkout` with paths and a force option in any spelling is refused, as main refuses `--force` and `-f` there. The first `forbid` entry covered such a spelling too, so it is narrower now. No recorded command has one. A `checkout` with paths and without a force option stays with the owner. `push --no-verify`, cut short, was in acceptance 1 and not in the list. A refusal of main comes first and keeps its text.
- Amended on 2027-01-01 (R1, R2, non_goals): review decisions 5 and 6 asked for the reading of Bash for a descriptor name in braces. The repair needed a second parser for array subscripts and changed answers of main. The guard keeps its reading. Decided under the owner's delegation of 2027-01-01T01:33Z.

## RED
On the base, the rows of `LOSING` that main lets through and all rows of `UNKNOWN` fail.

## PR text
`Refs #1548`, not a closing word: the three forms of `forbid` stay open there.
