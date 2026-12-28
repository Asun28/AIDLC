---
id: T0-GUARD-FILE-FORMS
title: "`protect-paths` knows a guard file under three more names (after issue 1551)"
status: todo
branch: T0-GUARD-FILE-FORMS
worktree: D:\wt\AIDLC\T0-GUARD-FILE-FORMS
allow_paths:
  - src/hooks/index.ts
  - tests/surface/guard-files.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-GUARD-FILE-FORMS.md
  - specs/tasks/T0-GUARD-FILE-FORMS.md
dod_command: npm run typecheck && node --test tests/surface/guard-files.test.ts tests/surface/hooks.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN an edit event names a guard file of the main checkout under a name of the list "The names" below, `protect-paths` shall refuse the edit with the text that main gives for the file under its own name.
  - R2. Every other edit event shall get the answer of main. A mounted name of a guard file may get the refusal of R1 instead.
  - R3. `docs/OPERATIONS.md` (Hooks) and `changelog.d/T0-GUARD-FILE-FORMS.md` shall state the names.
acceptance:
  - "1. tests/surface/guard-files.test.ts :: `T0-GUARD-FILE-FORMS acceptance 1`, on every system: a hard link to each of the six single guard files is refused from the main checkout and from a linked worktree. A hard link to another file passes, and a hard link inside `.git/` stays refused. A guard file that shares its data with another one keeps its own name in the refusal. A config that git does not track and a message file of git are refused when they are a hard link to a guard file. A name with a NUL passes. [R1] [R2] [dod arm 2]"
  - "2. Same file :: `T0-GUARD-FILE-FORMS acceptance 2`, on Windows: five guard files are refused through the share of the disk, files that do not exist yet among them, and so is a file of `node_modules/aidlc/` behind a junction that leaves the checkout. An edit from a working directory in the share is refused. Four files pass. Three stream names of the config are refused. The part with the share is skipped where the computer does not share its disk. [R1] [R2] [dod arm 2]"
  - "3. The four tests of T0-HOOK-GUARD-FILES and the other tests of the DoD pass with no line changed. [R2] [dod arm 2]"
  - "4. Attempt evidence: `npm run build && npm run bench -- --check` exits 0. [R2]"
  - "5. Attempt evidence: each mutant of `localPath`, `sameFile` and the hard-link search in `guardFiles` alone (a dropped condition, a dropped comparison, a changed bound) fails acceptance 1, 2 or a test of item 3, except the ones marked `equivalent:` with the reason. [R1] [R2]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R3. [R3] [dod arm 2]"
depends_on: [T0-HOOK-GUARD-FILES]
budget: 95
tdd: true
sweep: "`realPath` in src/hooks/index.ts has two callers, both in `guardFiles`. Both stay; the one for the edited file gets its path from the new `localPath`. `editPaths` also feeds the frozen paths and the test lock, which match a pattern anywhere in the path text; they stay."
forbid:
  - "a change of the list of guard files, or of what passes for a linked worktree"
  - "a change of an existing test"
non_goals:
  - "every name that the list does not hold: a mount, a volume that is mounted in a directory, a drive letter of `subst` or of the network, a link whose target does not exist yet, a hard link to a file in `.git/`, `node_modules/aidlc/`, `src/hooks/`, `dist/hooks/` or the state directory, and a stream of a directory"
  - "a state directory outside the checkout under another name of its volume"
  - "an edit through a shell command (issue 1552)"
doc_sync: "docs/OPERATIONS.md (R3)."
---

# T0-GUARD-FILE-FORMS

## Deliverable
The guard of the files that hold the guards knows three more names of such a file. This card takes the place of T0-GUARD-FILE-IDENTITY, whose rule "each path that reaches the file" had no end: seven formal reviews each found one more path.

## The names
This list is complete. The files are the guard files of T0-HOOK-GUARD-FILES.

| Name | Systems |
|---|---|
| a hard link to a single guard file: the config, the two settings files and the three hook files of `bin/` | all |
| a path through a share of the disk that holds the main checkout, such as `\\localhost\D$\...`, whether the file exists yet or not | Windows |
| the name of a stream at the end of the path, such as `aidlc.config.json::$DATA` | Windows |

## Decisions
- The owner approved a new, smaller card on 2026-12-26. Codex advised the closed list on 2026-12-28. The guard is a reminder of a written rule and no security boundary, so a name that nobody writes by accident may stay out.
- The code does not come from the branch of T0-GUARD-FILE-IDENTITY. That code needs about 80 lines for its open rule; the closed list needs about 20.
- An ordinary edit that names no guard file costs one identity check for each place of the list, at most 22 more `stat` calls. The benchmark does not count them.
- Amended on 2026-12-28 (R2): a mount has the device, the file number and the link count of its file, as a hard link has. So the guard may refuse a mounted guard file too. That does no harm, because the edit would change the guard file. The guard needs no code that tells the two apart.

## RED
On the base, both acceptance tests fail in their first assertion of a refusal.

## PR text
"After issue 1551", which is closed. No closing word.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-GUARD-FILE-FORMS acceptance 1` in tests/surface/guard-files.test.ts | Fails on the base in its first assertion of a refusal, passes on the candidate. |
| 2 | `T0-GUARD-FILE-FORMS acceptance 2` | The same. The part with the share ran on the build computer, with `\\localhost\` only. |
| 3 | The four tests of T0-HOOK-GUARD-FILES and the other tests of the DoD, with no line changed | All pass. |
| 4 | `npm run build && npm run bench -- --check` | Exit 0; every count is within its ceiling. |
| 5 | 45 mutants, each alone on a copy of eb6fae2b, one run of guard-files.test.ts for each | 43 fail a test, 2 are equivalent (table below). The control passes. Later commits change only texts. |
| 6 | tests/surface/changelog-fragments.test.ts; the texts read against R3 | Passes. Both texts state the three names. |

Comparison with main for R2, on eb6fae2b: 20,000 generated edits in four seeds, each from a working directory on the disk or in the share. The names hold a NUL, a colon in the middle or at the end, a trailing dot, blank or separator, both letter cases, both separators, relative and absolute paths, links, a linked worktree and files that do not exist. 2,359 edits get another answer than on main; each names a guard file under a name of the list. All others get the answer of main, byte for byte, and no edit that main refuses passes. The same check with main in place of the first candidate reported 151 of 1,500 edits, so it sees a missing refusal. It found two faults of earlier commits, which are repaired, and one of its own reading of a trailing dot behind `\\.\UNC\`, which is corrected.

The draft was changed in these points. A path through a share is put on the local disk before links are resolved, so a guard file outside the checkout and a link are found there too. Only the six single guard files are searched for a hard link, and only for a file that has more than one. Only a stream name that Windows accepts is removed, and not from a directory. The name as it is is tested too, so what main refuses stays refused.

Limit: a mount and a hard link of one file give the same device, file number and link count (tried with a bind mount in Linux). So a mounted guard file keeps the answer of main while it has one link, and is refused when it has more: R1 asks for that refusal, and nothing that Node reads tells the two names apart.

| Guard | Loosened forms | Failing test |
|---|---|---|
| `statOf`: a file that cannot be read | the error thrown | acceptance 1 and 2, and the older tests |
| `sameFile`: missing file, device, file number | each dropped | acceptance 1 |
| `localPath`: Windows only | dropped | acceptance 1 |
| `localPath`: the long form of a share | not read; `?` only; `.` only; one letter case | acceptance 2 |
| `localPath`: a share on one side, the same disk | condition dropped; the root ignored; the file ignored; the disk not compared | acceptance 2 |
| the stream name: the character in front | dropped; a colon allowed; a separator allowed | acceptance 2 |
| the stream name: its text | empty; with a separator; with a colon; with a NUL | acceptance 2 |
| the stream name: its type | none or any after a name; always needed; none or any without a name; one letter case | acceptance 2 |
| the stream name: the end of the path | not anchored | acceptance 2 |
| `localPath`: a directory; the three names and their order | not checked; each name dropped; the order changed | acceptance 2 |
| `guardFiles`: more than one hard link | dropped; from 1; from 3 | acceptance 1 |
| `guardFiles`: the search | directories too; the config and settings only; links not resolved; every guard file; none; the first only; before the own name; without the own name | acceptance 1 |
| `^` of the long form of a share | dropped | equivalent: `path.resolve` leaves two separators together only at the start of a path |
| `Set` in `localPath` | dropped | equivalent: the same name is then tested twice with the same answer; it only saves time |
