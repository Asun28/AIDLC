---
id: T0-INIT-MERGE-INPUTS
title: "`aidlc init` checks each file that it merges into before its first write, and refuses one that it would damage or cannot merge (issue 1577)"
status: todo
branch: T0-INIT-MERGE-INPUTS
worktree: D:\wt\AIDLC\T0-INIT-MERGE-INPUTS
allow_paths:
  - src/scaffold/init.ts
  - tests/infra/init.test.ts
  - tests/surface/init-no-package.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-INIT-MERGE-INPUTS.md
  - specs/tasks/T0-INIT-MERGE-INPUTS.md
dod_command: npm run typecheck && node --test tests/infra/init.test.ts tests/surface/init-no-package.test.ts tests/infra/init-cli-path.test.ts tests/surface/init-base-ci.test.ts tests/surface/init-ci-dependency.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF `CLAUDE.md`, `.gitignore`, `.claude/settings.json` or `.claude/settings.local.json` holds a NUL byte or is not UTF-8, THEN `aidlc init` shall refuse it, unless R5 or R6 applies.
  - R2. IF a settings file is not a JSON object, THEN `aidlc init` shall refuse it, unless R6 applies.
  - R3. IF the `permissions` of `.claude/settings.json` is not an object, or its `deny` is not a list, THEN `aidlc init` shall refuse the file. An absent or null `permissions` or `deny` is accepted.
  - R4. IF the top-level `hooks` of a settings file is not an object of lists of entries, each an object with a `hooks` list of objects whose `command` is absent or text, THEN `aidlc init` shall refuse the file, unless R6 applies. An absent or null top-level `hooks` is accepted.
  - R5. IF a `CLAUDE.md` holds the ASCII bytes `## AI-native SDLC (aidlc)`, THEN `aidlc init` shall leave it as it is, with any encoding of the rest.
  - R6. WHERE `--no-hooks` is given, `aidlc init` shall check no `hooks` and shall not read `.claude/settings.local.json`. R11 still compares that file and does not read it.
  - R7. WHEN `aidlc init` refuses a file, also with `--force` or `--dry-run`, it shall exit 1 before its first write and name the file, the reason and the next step.
  - R8. WHEN `aidlc init` adds to a `CLAUDE.md` or `.gitignore`, it shall keep the existing text, a byte order mark included, up to the line ends that close it.
  - R9. `docs/OPERATIONS.md`, Setup, shall state (a) the four files and that the check comes before the first write, (b) each reason of R1 to R4 and R11, with the accepted absent or null values, (c) R5, R6 and R7, and (d) that a write that fails later can leave a part of the files.
  - R10. `changelog.d/T0-INIT-MERGE-INPUTS.md` shall hold one line that states the deliverable.
  - R11. IF two of the four files of R1 are one file through a link, THEN `aidlc init` shall refuse them, also with `--no-hooks`.
acceptance:
  - "1. tests/infra/init.test.ts :: `T0-INIT-MERGE-INPUTS acceptance 1`, 17 rows, each without an option, with `force` and with `dryRun`. `CLAUDE.md`: UTF-16, UTF-16 that is valid UTF-8, Windows-1252. `.gitignore`: Windows-1252. Shared settings: Windows-1252, a comment, a list, a permissions list, a deny text, a hooks list, a null entry, an entry without `hooks`, a null hook, a command list, a command object. Local settings: a byte order mark, an event that is no list. Each checks the message, the names in the directory and the bytes of the file. One more test does so for each of the six pairs of the four files as one hard link, also with `--no-hooks`. [R1] [R2] [R3] [R4] [R7] [R11] [dod arm 2]"
  - "2. Same file :: `T0-INIT-MERGE-INPUTS acceptance 2`: a Windows-1252 `CLAUDE.md` with the section; a `CLAUDE.md` of a byte order mark alone; a `.gitignore` that ends with an escaped space; a local file with a permissions list and a hook without a command; `--no-hooks` with an entry without `hooks` and a local file that is no JSON. [R3] [R4] [R5] [R6] [R8] [dod arm 2]"
  - "3. tests/surface/init-no-package.test.ts :: `T1-INIT-HOOK-LOCAL acceptance 6`, with one changed line (`## Contract change`). The other tests of the DoD pass with no line changed. [R2] [R7] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 to 3: no NUL check; no UTF-8 check; a check of the `CLAUDE.md` of R5; a byte order mark that is dropped; `trimEnd` for either text; the bare parse error; another error type for a parse error and for a form error; each form check of R2 to R4 left out; a hook that must have a command; the permissions of the local file checked; the hooks checked, or the local file read, with `--no-hooks`; the check after the first write; no check for one file; the local file not compared, with or without `--no-hooks`. [R1] [R2] [R3] [R4] [R5] [R6] [R7] [R8] [R11]"
  - "5. Attempt evidence: the CLI refuses a file of R1, R2, R3 and R4, each without an option, with `--force` and with `--dry-run`: exit 1, the message, the same bytes and no new file. [R7]"
  - "6. reviewer-verified against the diff: the texts of R9 and R10. [R9] [R10]"
depends_on: []
budget: 150
tdd: true
sweep: "`git grep -n 'readFileSync' -- src/scaffold/init.ts` on a07eb669: of the files that exist in the target, `init` writes back only the four of R1. It reads `package.json` and `aidlc.config.json` and writes neither from what it read."
forbid:
  - network
non_goals:
  - "a conversion of a file to UTF-8, or a merge that keeps another encoding: `init` refuses the file"
  - "a `.gitignore` in another encoding that already holds each entry: it is refused too"
  - "a file that cannot be read: the error of Node ends `init`, now before the first write"
  - "a settings file that parses and that Node cannot write as JSON, such as 20,000 nested lists: the error of Node ends `init` after its first write"
  - "a rollback of a write that fails, and a file that changes between the check and the write"
  - "a link from one of the four files to any other file, such as `CLAUDE.md` to `AGENTS.md`: `init` merges into it as before"
diagnosis:
  root_cause: "`init` decodes the texts that it writes back with replacement characters, and reads the settings after it has written the skills and agents."
  repro: "In a new repository with a `CLAUDE.md` in Windows-1252, `init` exits 0 and `f6 df` becomes `efbfbd efbfbd`. With a comment in `.claude/settings.json` it exits 1 after 21 new files."
  same_class: "The sweep: no other file of the target is written back."
doc_sync: "docs/OPERATIONS.md, Setup, is part of the card. No text under `.claude/` or `templates/` states this behaviour."
---

# T0-INIT-MERGE-INPUTS

Issue: 1577

## Deliverable
`aidlc init` refuses a file that it would damage or cannot merge, before it writes anything.

## Decisions
- `init` reads and parses the four files before its first write, so a refusal writes nothing. It reads a file again when it merges into it.
- Two of the four names that are one file through a link are refused, with one rule for all six pairs (amended 2026-12-24, in place of the second read that kept both additions). On the base five of the six pairs lose an addition or leave settings that do not parse. The sixth, `CLAUDE.md` with `.gitignore`, works there and is refused too, because no project needs it and an exception costs more code.
- A `.gitignore` that links to a missing file is refused before the first write (amended 2026-12-24).
- UTF-16 text in ASCII letters is valid UTF-8 with NUL bytes. So a NUL byte is a reason of its own.
- `--dry-run` refuses the same files, since it reports what `init` would do.
- A comment line in `src/` names no card: CI refuses a new card id there.

## Contract change
T1-INIT-HOOK-LOCAL acceptance 6 expects the whole message `.claude/settings.local.json is not a JSON object`, without a next step. The message now continues with `. init wrote nothing: correct it, then run aidlc init again`. Its error is now a `TypeError`, as for the shared file. The test keeps its cases, and its expected value also names the type.

## RED
On the base each test of acceptance 1 and 2 fails. In acceptance 1, ten rows fail with `Missing expected exception`, and seven throw an error without the file and the next step. T1-INIT-HOOK-LOCAL acceptance 6 fails on its changed message.

## Order
T0-HOOK-NESTED-COMMANDS and T0-REVIEWER-ENV-NAMES change other lines of docs/OPERATIONS.md, and both are stopped. T0-MOVE-CHECK-CREATE-REQUIRE shares no file. This card waits for none of them.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/infra/init.test.ts`: 17 rows of acceptance 1 | Pass. On 53c5a78a, with the tests alone, ten fail with `Missing expected exception` and seven on another error. The `.gitignore` row also holds the section text, so the exception of R5 stays with `CLAUDE.md`. Each row now compares the whole message: it quotes no text of a settings file, and it escapes the control characters of an event name (RED: 23157468). One more test gives `init` a `.gitignore` that is a link to itself (RED: 0ee70df4) or to a missing file (R3 decision 4; RED: c4258ca3): the error of Node ends it before the first write. |
| 2 | Same command: acceptance 2 | Pass; it fails on 53c5a78a on the byte order mark that is lost. It also gives a null `deny` with a null `hooks`, and a `CLAUDE.md` that ends with a space before CRLF. Two more tests hold two names of one file, each with a portable and an absolute hook command (R3 decision 4). `CLAUDE.md` and `.gitignore` keep the section and the ignore entries. The two settings files keep the deny list and one dispatcher. Both fail on 02d07b74. |
| 3 | `node --test tests/surface/init-no-package.test.ts`: T1-INIT-HOOK-LOCAL acceptance 6 | Pass with the one changed line; it fails on 53c5a78a on the old message. |
| 4 | 43 mutants of `src/scaffold/init.ts`, each alone in a clone, with the tests of items 1 to 3 | 42 fail a test: each mutant that item 4 names, null values refused, the exception of R5 for each file, and four other forms of the two line-end expressions. Two survived on 78cfbafc and fail with the rows of 316cc611. Four more came with the repair of R3 decision 1: the message of Node shown, the position left out, and the event name raw or only as JSON. Eight more came with the repair of R3 decision 4: `statSync` or `existsSync` in place of `lstatSync`; `.gitignore`, `CLAUDE.md` or the local settings read before the first merge; no check for one file, only its device, or only its inode. The last one passes: the two differ only for files with one inode number on two volumes, which no test here makes. The unchanged source passes. The sweep ran on 67f2a857. `CLAUDE.md` read before the first merge passed there and fails with the assertion of the commit after it. |
| 5 | `aidlc init` as a process on eight files of R1 to R4, with no option, `--force` and `--dry-run` | 24 of 24 on 67f2a857: exit 1, the message, the same names and the same bytes. |
| 6 | `docs/OPERATIONS.md`, Setup, and `changelog.d/T0-INIT-MERGE-INPUTS.md` | For the reviewer. |

Links, by a script on 67f2a857: each pair of the four files as one hard link, with six option sets; each file, and `.claude`, as a junction to itself, to a missing path and to a folder.
- `CLAUDE.md` with `.gitignore`, and the two settings files, keep both additions, and a second run changes nothing.
- A link that cannot be read stops `init` with no new file. A `.claude` that is a junction to a folder is merged into.

Not covered:
- A `CLAUDE.md` or a `.gitignore` that is one file with a settings file. `init` exits 0 and adds text to the JSON, so the settings no longer parse, or the ignore entries are lost. No requirement names this case. The base does the same.
- A file that changes between the check and the merge (`non_goals`).
- Symbolic links to files. Windows refused them to this user, so the tests use hard links and junctions.
