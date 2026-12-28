---
id: T0-GUARD-SHELL-WRITES
title: "`protect-paths` refuses a shell command that writes a guard file in a listed form (issue 1552)"
status: todo
branch: T0-GUARD-SHELL-WRITES
worktree: D:\wt\AIDLC\T0-GUARD-SHELL-WRITES
allow_paths:
  - src/hooks/written-paths.ts
  - src/hooks/protect-git.ts
  - src/hooks/index.ts
  - tests/surface/guard-files.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - bench/baseline.json
  - changelog.d/T0-GUARD-SHELL-WRITES.md
  - specs/tasks/T0-GUARD-SHELL-WRITES.md
dod_command: npm run typecheck && node --test tests/surface/guard-files.test.ts tests/surface/protect-git.test.ts tests/surface/hooks.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a Bash or PowerShell command writes a guard file of the main checkout in a form of the list "The forms" below, `protect-paths` shall refuse it with the text that main gives for an edit of that file.
  - R2. Every other command and every edit event shall get the answer of main.
  - R3. `docs/OPERATIONS.md` (Hooks) shall state each form of the list and the limits. `changelog.d/T0-GUARD-SHELL-WRITES.md` shall state the change with examples and the limits, and name the place of the whole list.
acceptance:
  - "1. tests/surface/guard-files.test.ts :: `T0-GUARD-SHELL-WRITES acceptance 1`: a row for each form of the list is refused under the name of the file. Commands that read a guard file, that write another file, or whose folder only the shell knows pass. A write in a linked worktree passes, and a write from there to the main checkout is refused. Commands with 130,000 names or redirections, or 20,000 changes of the folder, pass. [R1] [R2] [dod arm 2]"
  - "2. Every other test of the DoD passes with no line changed. [R2] [dod arm 2]"
  - "3. Attempt evidence: `replay.mjs` of the lane folder gives the guard each of the 146,449 recorded commands and runs none. Each refusal is listed; the draft has none. [R1] [R2]"
  - "4. Attempt evidence: each mutant of `written-paths.ts` and of the new lines of `scan` alone (a dropped name, form or condition) fails acceptance 1, except the ones marked `equivalent:` with the reason. [R1] [R2]"
  - "5. Attempt evidence: `npm run build && npm run bench -- --check` exits 0. A ceiling that the new module moves is named with its old and new count. [R2]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R3. [R3] [dod arm 2]"
depends_on: [T0-GUARD-FILE-FORMS, T0-GUARD-BASH-WORDS]
budget: 150
tdd: true
sweep: "`scan` in src/hooks/protect-git.ts divides the words. Its new last parameter collects the file of each output redirection; without it the result is the one of main. `guardFiles` keeps its rules and gets the written paths beside the edited ones. Because a command can name thousands of files, it now asks the disk for the identity of each file once: `fileId` takes the place of `sameFile`, which is removed."
forbid:
  - "a change of the list of guard files, or of an answer of `protect-git`"
  - "a change of an existing test"
non_goals:
  - "another program, an inline program (`node -e`), a script file, the `w` command of `sed`, `chmod`, and a command in `bash -c`, `eval`, `find -exec` or `xargs`"
  - "the removal of a folder above a guard file, such as `rm -rf .claude`"
  - "a path with a variable or a pattern such as `*`; `git -C <dir> rm`; `cp -t`; and a named parameter of PowerShell that stands in another order than the operands"
  - "a `cd` inside a bracketed group counts for the commands after the group"
  - "a write of a test file during a fix task (issue 1553)"
doc_sync: "docs/OPERATIONS.md (R3), docs/ARCHITECTURE.md (the paragraph that names the files of src/hooks/)."
---

# T0-GUARD-SHELL-WRITES

## Deliverable
The guard files are refused to the edit tools. This card refuses them to the usual shell commands too.

## The forms
This list is complete.

| Form | Which operand is the written file |
|---|---|
| `>`, `>>`, `>\|`, `&>`, `>&`, with or without a number | the word after it |
| `rm`, `mv`, `tee`, `truncate`, `touch`, `unlink`, `rmdir`, `shred`, `git rm`, `git mv` | each |
| `prettier --write` or `-w`, also behind `npx` | each |
| `sed -i`, `sed --in-place`, `perl -i` | each but the first, which is the script; each when an option holds the script in the same word |
| `cp`, `ln`, `install`, `rsync` | the last, and the last as a folder with the names of the others in it (also for `mv`) |
| `dd of=`; `-o` and `--output` of `sort` and `curl` | the value, in the same word or the next |
| `Clear-Content`, `Out-File`, `Tee-Object`, `New-Item`, `Remove-Item`, `Move-Item`, and their aliases | each, also in a list with commas |
| `Set-Content`, `Add-Content`, and their aliases | the first |
| `Rename-Item` and its aliases | the first, and the last in the folder of the first |
| `Copy-Item` and its aliases | the last |

The value of an option that names a file to read or a text, such as `touch -r` or `-Value`, is no written file.
A command that `protect-git` refuses too, such as `git reset --hard && rm .claude/settings.json`, gets the text of `protect-paths`, because that guard is asked first.

## Decisions
- The issue recommends to take every program that is no listed reader for a writer. On 2026-12-28 that was measured on the recorded commands: it refuses 2,099 of them, nearly all of which read a file or quote its name. The list of write forms refuses none, and catches 16 of 19 tried writes. Codex and the orchestrator chose the list.
- After a folder that only the shell knows, a relative path passes. A refusal there would stop normal work in a worktree.

## RED
On the base, each row that must be refused passes.

## PR text
`Closes #1552`, with one sentence: the list is closed, and what it leaves out is in the docs.
