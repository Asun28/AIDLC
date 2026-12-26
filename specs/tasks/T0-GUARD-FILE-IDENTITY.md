---
id: T0-GUARD-FILE-IDENTITY
title: "`protect-paths` compares a guard file by the file that a path reaches, not by the text of the path"
status: todo
branch: T0-GUARD-FILE-IDENTITY
worktree: D:\wt\AIDLC\T0-GUARD-FILE-IDENTITY
allow_paths:
  - src/hooks/index.ts
  - tests/surface/guard-files.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-GUARD-FILE-IDENTITY.md
  - specs/tasks/T0-GUARD-FILE-IDENTITY.md
dod_command: npm run typecheck && node --test tests/surface/guard-files.test.ts tests/surface/hooks.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN an edit event names a guard file of the main checkout as T0-HOOK-GUARD-FILES defines it, `protect-paths` shall refuse the edit under each path that reaches the file by a link, by another name of the file or of its volume, or by a second mount of the repository, whether the file exists yet or not. The refusal shall name the file as it does on f6266552.
  - R2. An edit of every other file shall pass under each path that reaches it, as on f6266552.
  - R4. WHERE the system follows a link before the `..` part behind it, `protect-paths` shall refuse a path with such a part when its text or the path that the system reads reaches a guard file.
  - R3. `docs/OPERATIONS.md` (Hooks) and `changelog.d/T0-GUARD-FILE-IDENTITY.md` shall state the rule.
acceptance:
  - "1. tests/surface/guard-files.test.ts :: `T0-GUARD-FILE-IDENTITY acceptance 1`, on a real repository on Windows: guard files that exist and guard files that do not exist yet are refused with the whole text; five other files pass; a path that reaches nothing passes. The test is skipped where the system cannot run it. [R1] [R2] [dod arm 2]"
  - "2. Same file :: `T0-GUARD-FILE-IDENTITY acceptance 2`, on every system: a guard file that does not exist yet is refused under each of its paths; another file beside it passes. On Linux, one row for each reading of R4. [R1] [R2] [R4] [dod arm 2]"
  - "3. The four tests of T0-HOOK-GUARD-FILES and the other tests of the DoD files pass unchanged. [R1] [R2] [dod arm 2]"
  - "4. Attempt evidence: each mutant of the lane's list alone fails acceptance 1, 2 or 5, or a run on Linux that the evidence names, except the ones marked `equivalent:` with the reason. [R1] [R2] [R4]"
  - "5. Attempt evidence: `npm run build && npm run bench -- --check` exits 0; the edit event makes at most 33 file system calls. [R1]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R3. [R3] [dod arm 2]"
depends_on: [T0-HOOK-GUARD-FILES, T0-RED-TESTS-KEPT]
budget: 120
tdd: true
sweep: "`realPath` has one caller, `guardFiles`. `editPaths` also feeds the frozen paths and the test lock, which match a pattern anywhere in the path text; they stay as they are."
forbid:
  - "a change of the list of guard files, or of what passes for a linked worktree"
  - "a change of an existing test"
non_goals:
  - "issue 1552 and edits through a shell command"
  - "a system that CI does not run for a pull request"
  - "a mount of one file, or of a directory inside the repository"
doc_sync: "docs/OPERATIONS.md, one sentence in the paragraph about the guard files."
---

# T0-GUARD-FILE-IDENTITY

## Deliverable
Requirement R1 of T0-HOOK-GUARD-FILES holds for a guard file under every path that reaches it.

## Decisions
- The text of the path decides where it can, so an ordinary edit costs little more than before. The identity of the file decides the rest.

## RED
The two new tests fail on the base in their first assertion of a refusal.

## Order
After T0-RED-TESTS-KEPT, which holds `docs/OPERATIONS.md`.

## PR text
State the rule of R1 and R2 in the words of this card.
