---
id: T0-CLOSE-LEFTOVER-DIR
title: "The cleanup step of card close removes the directory git left of a removed worktree when it is empty or holds only the node_modules link"
status: merged
branch: T0-CLOSE-LEFTOVER-DIR
worktree: D:\wt\AIDLC\T0-CLOSE-LEFTOVER-DIR
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/worktree-reclaim.ts
  - tests/scenarios/card-close-cleanup.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CLOSE-LEFTOVER-DIR.md
  - specs/tasks/T0-CLOSE-LEFTOVER-DIR.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/fault-points.test.ts tests/infra/cli-inprocess.test.ts tests/scenarios/card-terminal-goal.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the cleanup step of `CardRunner.markClosure`, on a ship path other than `dry-run`, finds `<worktree root>/<card id>` to be a directory that is not itself a link, at which `git worktree list` of the main checkout places no worktree, and one listing of it shows no entry or exactly one entry that is named `node_modules` and is a symbolic link or a junction, the step shall remove that link itself, leaving what it points to, then the empty directory, and record the step.
  - R2. For any other content of that directory in that one listing (a file, a directory, a `node_modules` that is a real directory, a link of another name, the link beside any other entry), for a path that is a file or itself a link, and for a path at which git lists a worktree that is not of the card's branch, the step shall throw main's message `<path> exists and git lists no worktree of branch <id> there`, record `closure.cleanup` false and remove nothing.
  - R3. After its own `git worktree remove` has exited 0, the step shall apply R1 and R2 to a path that still exists, before it records anything, so it records `closure.cleanup` true only when the path no longer exists.
  - R4. `docs/OPERATIONS.md`, the paragraph that starts `Closure steps (card T0-CLOSE-CLEANUP-2)`, shall gain one sentence directly after the sentence that ends `records the step.`, which names this card and states which directory the step removes (R1), that the link is removed and not followed, that the step does so in the call that removed the worktree or in a later one (R3), and that any other content keeps the refusal and stays (R2), with every other sentence of the paragraph as on main.
  - R5. `changelog.d/T0-CLOSE-LEFTOVER-DIR.md` shall state R1 and R3 and that a directory with other content is still refused.
acceptance:
  - 1. `tests/scenarios/card-close-cleanup.test.ts`, two new tests at the end of the file, on the file's fixtures (`atClose`, `repository`, `worktreeRootOf`, `closingRunner`, `stored`), each for a card at CLOSE whose branch has no worktree. (a) An empty directory at the expected path. (b) A directory there whose one entry is a `node_modules` link made with `symlinkSync(target, link, 'junction')` (a junction on Windows, a symbolic link elsewhere; a creation error fails the test) to a directory under `fx.tmp` that holds one file. `markClosure` with `cleanup` returns `closure.cleanup` true, `existsSync` of the path is false and, in (b), the file under the target has its bytes. RED on main, where both calls throw `git lists no worktree`. [R1] [dod arm 3]
  - 2. Same file, one new test for each row, all passing on main as the guards of R2. (c) A file in the directory. (d) A `node_modules` that is a real directory holding a file. (e) The link of 1(b) beside a file. (f) The expected path itself a link to a directory whose one entry is a `node_modules` link. (g) A detached worktree added at the path whose directory is then emptied, so git still lists it. (h) One link named `dist`. Each call throws a message that matches `git lists no worktree`, the stored `closure.cleanup` is false, and a record of the path and of the link target taken before the call (entry names, which entries are links by `lstat`, file bytes) deep-equals the record taken after it. [R2] [dod arm 3]
  - 3. Same file, two new tests with a worktree of the branch at the path and a runner that passes every call to `runSync` and, after a `git worktree remove` that exits 0, puts the directory back holding (a) only the link of 1(b), (b) that link and a file. (a) returns `closure.cleanup` true with no directory at the path and the target file intact; RED on main, where the directory stays. (b) throws the message of R2 with the stored flag false and both entries in place; RED on main, which records true. [R3] [dod arm 3]
  - 4. In that file, acceptance 11 and acceptance 14 of T0-CLOSE-CLEANUP-2 make an empty directory at the expected path as the cause of a failed cleanup (lines 358 and 418 on main). Each of the two fixtures gets one entry in that directory, so the step still fails; with main's fixtures the two tests fail on the candidate. No assertion of an existing test changes, and the only other existing lines that may change are the `node:fs` import and the parameter list of `closingRunner` (reviewer-verified against the diff). [R1] [R2] [dod arm 3]
  - 5. `tests/scenarios/worktree-reclaim.test.ts`, `tests/scenarios/fault-points.test.ts`, `tests/infra/cli-inprocess.test.ts` and `tests/scenarios/card-terminal-goal.test.ts` pass unchanged, and `git diff origin/main...HEAD --stat -- tests/` (three dots, so a base that moved adds no file) lists only `tests/scenarios/card-close-cleanup.test.ts`. [R1] [R3] [dod arm 3]
  - 6. Guard sweep in the attempt evidence, each change made alone, `tests/scenarios/card-close-cleanup.test.ts` run and its assertion failure recorded, then restored before the full DoD. Other entries ignored once the link is found fails 2(e); the link test dropped fails 2(d); the name test dropped fails 2(h); the worktree-list test dropped fails 2(g); the test that the path is no link dropped fails 2(f); the call after `git worktree remove` dropped fails 3(a). The diff holds no recursive removal and no `--force` (reviewer-verified against the diff). [R1] [R2] [R3] [dod arm 3]
  - 7. `docs/OPERATIONS.md` holds the sentence of R4 at its place and `changelog.d/T0-CLOSE-LEFTOVER-DIR.md` holds one line in the form of `changelog.d/README.md` that states R5 (reviewer-verified against the diff); the pins of that paragraph at lines 708 to 711 and 731 to 735 of the test file pass unchanged. [R4] [R5] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 140
tdd: true
diagnosis:
  root_cause: "`reclaimWorktree` (`src/loop/card-runner.ts:4172-4183`) throws for every path that exists while git lists no worktree of the branch (`:4177-4178`), and after `retireWorktree` (`:4182`) it records the step on the exit code of `git worktree remove` alone (`src/probes/git.ts:106-110`). Git can drop the registration and keep the directory with either exit code."
  same_class: "`sweepWorktrees` (`src/loop/worktree-reclaim.ts:129`) calls the same removal and reports `removed` for a directory git kept; it stays as on main (non-goal). The temporary checkouts of `src/review/bench.ts` and `src/review/repro.ts` delete their own directory after a failed removal (issue 555)."
sweep: "Issue 615 (audit of 2026-11-29, index issue 600), main at c05e3368. Two cases leave a directory. Case 1, the Problem section of the issue: `git worktree remove` exits 255 (`failed to delete ...: Permission denied`) after it dropped the registration (journals g-20261111015137-446b96 and g-20261124185942-1f202e); the flag is false and every retry is refused at `:4178`. Case 2, the directories its cost section counts: git exits 0 and keeps the directory that holds the `node_modules` junction of the PREPARE directive (git 2.56.1.windows.1 in a scratch repository: exit 0, no worktree listed, the junction and its target intact); the flag is true, no retry follows, and 16 such directories lie under the worktree root on 2026-11-29. R1 and R2 cover a later call in both cases, R3 the first call of case 2. `git grep -n 'git lists no worktree' -- tests` finds lines 114 and 261 of `tests/scenarios/card-close-cleanup.test.ts`; its lines 358 and 418 pin an empty directory as a failure (item 4), and `:254-267` and `:667` hold as they are. `src/loop/card-runner.ts` is also changed by the open cards T1-SHIP-SCAN and T1-SHIP-PUBLISH-WIRE, in the ship and review methods; this card changes `reclaimWorktree` at the end of the class and may change the import at line 30: the second card to ship syncs its base and reruns its DoD."
forbid:
  - network
  - "a recursive or forced removal in the cleanup step of `src/loop/card-runner.ts` and `src/loop/worktree-reclaim.ts`: no `rmSync` with `recursive`, no `git worktree remove --force`"
non_goals:
  - "the sweep (`aidlc worktree reclaim`, `sweepWorktrees`): a worktree whose directory git kept is still reported `removed` and the directory stays"
  - "the directories closed cards left under the worktree root before this card: no run asks for their cleanup again, so a person deletes them"
  - "removing the `node_modules` link before `git worktree remove`, and a remedy named in the refusal text (alternatives A and B of the issue)"
  - "a dangling link at the expected path: `existsSync` reads it as absent and the step is recorded, as on main"
  - "an entry that appears in the directory after its listing: no removal is recursive, so the removal of the directory fails and the step fails with that error"
hygiene: "The link rows use `lstat`, `unlink` and `rmdir`, which differ between a Windows junction and a Linux symbolic link: run the test file on Linux before the first R3 (lesson of 2026-11-11, T0-DIRTY-SUCCESS-2). On Linux git removes a symbolic link with the worktree, so item 3 puts the directory back through the runner. The new tests go in the existing file: its fixtures are not exported and two of them change."
doc_sync: none
---

# T0-CLOSE-LEFTOVER-DIR

## Deliverable
Issue 615. `card close --cleanup` removes a directory git left at the card's worktree path when it is empty or holds only the `node_modules` link, in the call that removed the worktree or in a later one. The link is never followed, and a directory with any other content keeps the refusal of main.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/fault-points.test.ts tests/infra/cli-inprocess.test.ts tests/scenarios/card-terminal-goal.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary
### What
The cleanup step of `card close` now removes a directory that git left at the card's worktree path. It does so when the directory is empty or holds only the `node_modules` link.

### Why / Intent
Issue 615. Git can drop the worktree registration and keep the directory, with exit 0 or exit 255. Main then refused every retry, or recorded the step while the directory stayed.

### How / Behaviour
`reclaimWorktree` checks the path when git lists no worktree of the branch, and again after its own `git worktree remove`. It removes the `node_modules` link with `unlink`, then the empty directory with `rmdir`. A file, a link, a listed worktree or other content at the path keeps the refusal of main.

### System impact
Only the cleanup step of `card close` on a real ship path changes. The sweep `aidlc worktree reclaim` and the dry-run path stay as on main.

### Security
The step never follows the link, so the link target stays intact. No removal is recursive and no removal is forced.

### Tests and review
Ten new tests in `tests/scenarios/card-close-cleanup.test.ts` cover the removal, six refusals and the second check. Two existing fixtures get one file each, so their steps still fail. Each added guard was loosened alone and a test failed. The file passes on Windows and on Linux (Ubuntu 24.04 in WSL).

### Risk
Low. The change runs only after the merge, at the end of closure. A refusal leaves the path unchanged and the flag false, as on main.

### Ownership
The loop owns `src/loop/card-runner.ts` and `src/loop/worktree-reclaim.ts`. Card T0-CLOSE-LEFTOVER-DIR records the change.

### Docs
`docs/OPERATIONS.md` gains one sentence in the closure steps paragraph. `changelog.d/T0-CLOSE-LEFTOVER-DIR.md` records the change.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/card-close-cleanup.test.ts`, tests `acceptance 1(a)` and `acceptance 1(b)`. RED at 22ebd36b (main code): each threw `cleanup: <path> exists and git lists no worktree of branch T0-CLOSING there` | pass after the fix |
| 2 | Same file, the six tests `acceptance 2(c)` to `acceptance 2(h)`, each its own test; all six pass on main (RED run at 22ebd36b) and on the candidate | pass |
| 3 | Same file, tests `acceptance 3(a)` and `3(b)`. RED at 22ebd36b: (a) `existsSync` of the path was true (the directory stayed); (b) `Missing expected exception` (main recorded true) | pass after the fix |
| 4 | Same file, acceptance 11 and acceptance 14 of T0-CLOSE-CLEANUP-2: one added `writeFileSync` of `left.txt` after each `mkdirSync`; no assertion changed. Other changed existing lines: the `node:fs` import (`lstatSync`) and the `closingRunner` parameter list (`runSync: SyncRunner = passThrough`). Repair of R3 decision 1, F1: commit c153278a restores the acceptance 14 line `const append = t.mock.method(...` byte for byte. Check at c153278a: `git diff origin/main...HEAD -U0 -- tests/scenarios/card-close-cleanup.test.ts` shows two removed lines, the `node:fs` import (`@@ -4 +4 @@`) and the `closingRunner` parameter list (`@@ -72 +72 @@`); the other three hunks, `@@ -358,0 +359 @@`, `@@ -418,0 +420 @@` and `@@ -803,0 +806,187 @@`, are additions only | pass |
| 5 | DoD arms `worktree-reclaim`, `fault-points`, `cli-inprocess`, `card-terminal-goal` unchanged; `git diff origin/main...HEAD --stat -- tests/` lists only `tests/scenarios/card-close-cleanup.test.ts` | pass |
| 6 | Guard sweep below; the diff holds no `rmSync` and no `--force` | pass |
| 7 | `docs/OPERATIONS.md` sentence after `records the step.`; `changelog.d/T0-CLOSE-LEFTOVER-DIR.md`; pins at lines 708 to 711 and 731 to 735 pass; `tests/surface/changelog-fragments.test.ts` | reviewer-verified; pass |
| 8 | `npm run typecheck`, `npm run check:tree` (DoD arms 1 and 2) | pass |

Guard sweep, each change alone, `tests/scenarios/card-close-cleanup.test.ts` run, then restored:
- Other entries ignored once the `node_modules` link is found: fails `acceptance 2(e)` and `3(b)`.
- Link test dropped (`lstatSync(link).isSymbolicLink()`): fails `acceptance 2(d)`.
- Name test dropped (`names[0] !== 'node_modules'`): fails `acceptance 2(h)` (`Missing expected exception`).
- Worktree-list test dropped (`this.git.worktrees(...).some(...)`): fails `acceptance 2(g)` (`Missing expected exception`).
- Path-is-no-link test dropped (`!lstatSync(expected).isDirectory()`, which reads a link and a file as no directory): fails `acceptance 2(f)` (`Missing expected exception`).
- Call after `git worktree remove` dropped: fails `acceptance 3(a)` and `3(b)`.

Linux run (card hygiene), repair of R3 decision 1, F2: `node --test tests/scenarios/card-close-cleanup.test.ts` on Ubuntu 24.04.2 LTS (WSL), Node 24.3.0, git 2.43.0, fixtures in the Linux `/tmp`, at worktree HEAD c153278aab36812e7e1ee4904f6c121ebada9c10 (the source and test files of the candidate; the later card-file commit changes no tested file). Exit 0: 51 tests, 51 pass, 0 fail, 0 skipped; the ten T0-CLOSE-LEFTOVER-DIR tests pass. The script's own `git rev-parse` inside WSL failed, because the worktree's `.git` file holds a Windows path, so the HEAD comes from the Windows side at run time. These versions differ from CI: CI runs its own Linux image, Node version and git version, not these. The lead's run on bfa83a4a before R3 also gave 51 of 51.

Repair attempt 2: commit c153278a changes only the test file (F1); the commit after it changes only this card file.
