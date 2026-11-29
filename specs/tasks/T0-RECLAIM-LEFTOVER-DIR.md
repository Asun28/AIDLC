---
id: T0-RECLAIM-LEFTOVER-DIR
title: "The worktree sweep removes the directory git left after a removal that exited 0 when it is empty or holds only the node_modules link, and reports any other path still there as failed"
status: todo
branch: T0-RECLAIM-LEFTOVER-DIR
worktree: D:\wt\AIDLC\T0-RECLAIM-LEFTOVER-DIR
allow_paths:
  - src/loop/worktree-reclaim.ts
  - tests/scenarios/worktree-reclaim.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-RECLAIM-LEFTOVER-DIR.md
  - specs/tasks/T0-RECLAIM-LEFTOVER-DIR.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/worktree-reclaim.test.ts tests/scenarios/card-close-cleanup.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. After a `git worktree remove` that `sweepWorktrees` ran has exited 0, when `lstat` still finds the worktree's path as a directory that is not itself a link, one `git worktree list` of the main checkout made after that removal places no worktree at it, and one listing of it shows no entry or exactly one entry that is named `node_modules` and is a symbolic link or a junction, the sweep shall remove that link itself, leaving what it points to, then the empty directory, and report the row `removed` with the reason main gives it.
  - R2. After such a removal, when `lstat` still finds the path and R1 does not apply (the path is a file or a link, with or without a target; that `git worktree list` places a worktree at it; or its listing shows more than one entry, one entry of another name, or a `node_modules` that is no link), the sweep shall remove nothing and report the row `failed` with the reason `git worktree remove exited 0 and <path> is still there; the sweep left it as it is`, where `<path>` is the path of the row.
  - R3. `docs/OPERATIONS.md`, the paragraph that starts `Worktree sweep (card T0-WORKTREE-RECLAIM-2)`, shall gain one sentence directly after the sentence that ends `a person removes or keeps those files.`, which names this card and states (a) which directory the sweep removes after a `git worktree remove` that exited 0 (R1, a path still there as a directory, itself no link, with no worktree listed at it, empty or holding only a `node_modules` symbolic link or junction), (b) that the link is removed and not followed, so its target stays, and that the row is then `removed`, and (c) that a path still there in a form of R2 stays as it is and gives a `failed` row whose reason names the path, with every other sentence of the paragraph as on main.
  - R4. `changelog.d/T0-RECLAIM-LEFTOVER-DIR.md` shall state R1 and that a path still there in a form of R2 stays and gives a `failed` row.
acceptance:
  - 1. `tests/scenarios/worktree-reclaim.test.ts`, new tests after the last test of main (line 771), on the file's fixtures (`ended` with `cancelled`, `repository`, `linked`, `deps`, `only`), each with a `GitProbe` whose runner passes every call to `runSync` and, after a `git worktree remove` that exits 0, puts content at the worktree's path. Two tests, each a test of its own. (a) An empty directory. (b) A directory whose one entry is a `node_modules` link made with `symlinkSync(target, link, 'junction')` (a junction on Windows, a symbolic link elsewhere; a creation error fails the test) to a directory under `fx.tmp` that holds one file. In each the row deep-equals `{ cardId, path, action: 'removed', reason }` with the reason `goal <goal id> was cancelled`, `lstat` finds nothing at the path and, in (b), a record of the link target taken right after the runner made the link (entry names, which entries are links by `lstat`, file bytes) deep-equals the record taken after the sweep. Each is RED on main at the `lstat` assertion, where the row is `removed` and the directory stays. [R1] [dod arm 3]
  - 2. Same file, eight tests, one for each row and each a test of its own, in which the runner puts at the path (c) a directory with one file, (d) a directory with a `node_modules` that is a real directory holding a file, (e) a directory with the link of 1(b) beside a file, (f) a directory with one link named `dist`, (g) a link to a directory whose one entry is a `node_modules` link, (h) a file, (i) a link whose target does not exist, (j) a detached worktree added there with `git worktree add --detach` and then emptied, so git lists it. In each the row deep-equals `{ cardId, path, action: 'failed', reason }` with the reason of R2 written out with the path, and a record of the path, of the linked directory of (g) and of the link target of (e), (f) and (g) (whether each is a link by `lstat`, entry names, file bytes), taken by the runner right after it put the content there, deep-equals the record taken after the sweep. Each is RED on main, where the row is `removed`. [R2] [dod arm 3]
  - 3. Same file, one test that passes on main, for the removal the non_goals leave out. The runner lets `git worktree remove` run, puts back the directory of 1(b) and answers with exit code 255 and the stderr `error: failed to delete '<path>': Permission denied`. The row deep-equals `{ cardId, path, action: 'failed', reason }` with the reason `git worktree remove <path> failed (exit 255): ` followed by that stderr, and the directory, its link and the file under the link target are still there. [R1] [dod arm 3]
  - 4. The only existing line of that file that may change is line 4, the `node:fs` import; no existing test and no existing helper changes. The Attempt evidence holds the output of `git diff origin/main...HEAD -U0 -- tests/scenarios/worktree-reclaim.test.ts`, which shows at most that one changed line and one hunk of added lines after line 771 (reviewer-verified against the diff). [R1] [R2] [dod arm 3]
  - 5. The 45 tests the file has on main, `tests/scenarios/card-close-cleanup.test.ts` and `tests/infra/cli-inprocess.test.ts` pass unchanged, and `git diff origin/main...HEAD --stat -- tests/` (three dots, so a base that moved adds no file) lists only `tests/scenarios/worktree-reclaim.test.ts`. [R1] [R2] [dod arm 3]
  - 6. Guard sweep in the Attempt evidence, each change made alone, `tests/scenarios/worktree-reclaim.test.ts` run and the failing tests recorded, then restored before the full DoD. The call after the removal dropped fails 1(a), 1(b) and every row of 2; the test that the path is a directory and no link dropped fails 2(g), 2(h) and 2(i); `lstat` replaced by a check that follows a link fails 2(i); the worktree-list test dropped fails 2(j); in `removeLeftover`, other entries ignored once the link is found fails 2(e), the link test dropped fails 2(d) and the name test dropped fails 2(f). The diff holds no recursive removal and no `--force` (reviewer-verified against the diff). [R1] [R2] [dod arm 3]
  - 7. `docs/OPERATIONS.md` holds the sentence of R3 at its place with (a), (b) and (c) each stated, and `changelog.d/T0-RECLAIM-LEFTOVER-DIR.md` holds one line in the form of `changelog.d/README.md` that states R4 (each reviewer-verified against the diff, point by point). The Attempt evidence holds the output of `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md`, one hunk that replaces the one line of the paragraph. The pins of that paragraph at lines 764 to 767 of the test file pass unchanged. [R3] [R4] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "`sweepWorktrees` reports a row `removed` as soon as `retireWorktree` returns (`src/loop/worktree-reclaim.ts:146-147`), and `GitProbe.removeWorktree` throws only on an exit code other than 0 (`src/probes/git.ts:106-110`). Git can exit 0, drop the registration and keep the directory."
  same_class: "The cleanup step of `card close` had the same defect and checks the path after its own removal since card T0-CLOSE-LEFTOVER-DIR (`src/loop/card-runner.ts:4178-4187`), through `removeLeftover` (`src/loop/worktree-reclaim.ts:51-61`), which this card calls and does not change. The two readers of the rows, `sweepAfter` (`src/cli/main.ts:99-107`) and `aidlc worktree reclaim` (`:1676-1678`), stay as on main: a `failed` row goes to stderr and makes the command exit with a code other than 0, which the tests of acceptance 7 and 8 of T0-WORKTREE-RECLAIM-2 in the test file show."
sweep: "Issue 657, main at 9085a64b; the two source files and the test file are as at 45877575, where the checks below ran. Reproduced in a scratch repository with git 2.56.1.windows.1: for a worktree that holds a `node_modules` junction `git worktree remove` exits 0, `git worktree list` no longer names it, the directory and the junction stay and the junction target is intact. A prototype of R1 and R2 in a scratch clone (13 lines in `src/loop/worktree-reclaim.ts`) with the eleven tests of items 1 to 3: on main's source the ten of items 1 and 2 fail as those items say and the test of item 3 passes; with the prototype the file has 56 tests and 0 fail on Windows (Node 22.23.1, git 2.56.1; 1 skipped, as on main) and on WSL Ubuntu 24.04.2 (Node 24.3.0, git 2.43.0; 56 pass), and each change of item 6 failed the tests it names. Docs: `git grep -n -i -E 'worktree reclaim|Worktree sweep' -- docs README.md` finds the paragraph at `docs/OPERATIONS.md:863`, one clause on the copy directory at `:770`, one mention at `:87` and `docs/ARCHITECTURE.md:161`; none says what a row reports when git keeps the directory, so R3 adds one sentence and no sentence becomes false, and `docs/ARCHITECTURE.md:161` names the sweep and its file and needs none. `git grep -n -E 'Worktree sweep|worktree reclaim|no lock spans' -- tests` finds a comment at `tests/scenarios/evidence-id.test.ts:106` and two pins of the paragraph at `tests/scenarios/worktree-reclaim.test.ts:764` and `:766`, in a test that also pins the words `ignored path` at `:767`; R3 leaves all three whole. The 97 test files that read `docs/OPERATIONS.md` or `docs/ARCHITECTURE.md` or run the sweep passed on the prototype with a sentence of R3 in place (2231 tests, 0 fail). An error thrown inside the new step (by `lstat`, the listing, `git worktree list`, `unlink` or `rmdir`) reaches the catch at `:148-150`, which reports a `failed` row with the error text, as for every error of the sweep on main. No open card changes `src/loop/worktree-reclaim.ts` or the test file; card T0-RECLAIM-ROOT-FOLDERS (issue 661) depends on this card and changes the same three files after it."
forbid:
  - network
  - "a recursive or forced removal in `src/loop/worktree-reclaim.ts`: no `rmSync` with `recursive`, no `git worktree remove --force`"
non_goals:
  - "a `git worktree remove` that exits with a code other than 0: the row is `failed` with git's text, as on main, and a directory git left stays (item 3)"
  - "a pass over the worktree root for directories that git does not list, such as those left by cards that closed before this card (issue 661, card T0-RECLAIM-ROOT-FOLDERS)"
  - "a new value of `ReclaimRow.action`, and any change of `src/cli/main.ts`, of `src/loop/card-runner.ts` or of `removeLeftover`"
  - "a lock over the listing and the removals: no removal is recursive, so an entry added after the listing makes `rmdir` throw, and the catch of the sweep reports that row as `failed` with the error text"
hygiene: "Linux run before the first R3 (lessons of 2026-11-11, T0-DIRTY-SUCCESS-2, and of 2026-11-29, T0-CLOSE-LEFTOVER-DIR): the rows use `lstat`, `unlink`, `rmdir` and links, which differ between a Windows junction and a Linux symbolic link. On this machine, in WSL Ubuntu 24.04, from the card worktree under `/mnt/d/wt/AIDLC/T0-RECLAIM-LEFTOVER-DIR`, run `~/.nvm/versions/node/v24.3.0/bin/node --test --test-reporter=tap tests/scenarios/worktree-reclaim.test.ts`; the fixtures go to the Linux `/tmp`, and without the reporter option Node 24 writes no `# tests` line to a file. Write the result into `## Attempt evidence` of this card file before the attempt is recorded: the commit (from `git rev-parse HEAD` on the Windows side, because the worktree's `.git` file holds a Windows path), the OS, Node and git versions, the counts of tests, pass, fail and skipped, and that these are not the versions CI runs. Read the two `-U0` diffs of items 4 and 7 before the first R3. Every test builds its worktree root under the fixture's temporary directory (`rootOf`), and none names the worktree root of this repository. Of the non_goals only the removal that exits with another code is an input form, and item 3 tests it (lesson of 2026-11-29, T0-REPLACES-LINK); the lock entry is a race no test input can hold. Run `npm run check` once before the first R3, because more than 80 test files read `docs/OPERATIONS.md`."
doc_sync: none
---

# T0-RECLAIM-LEFTOVER-DIR

## Deliverable
Issue 657. `aidlc worktree reclaim`, and the sweep that `card close --cleanup`, `card close --all` and `goal cancel` run, no longer report `removed` for a worktree whose directory git kept. After a `git worktree remove` that exits 0 the sweep removes a directory that is empty or holds only the `node_modules` link, and never follows the link. Any other path still there stays as it is and its row is `failed` with the path in its reason.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/scenarios/worktree-reclaim.test.ts tests/scenarios/card-close-cleanup.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary
### What
The worktree sweep now checks the worktree path after a `git worktree remove` that exits 0. It removes a directory git left there when that directory is empty or holds only the `node_modules` link.

### Why / Intent
Issue 657. Git can exit 0, drop the worktree registration and keep the directory. Main then reported the row `removed` while the directory stayed.

### How / Behaviour
After the removal, `sweepWorktrees` reads the path with `lstat`. A directory that is no link, has no listed worktree and passes `removeLeftover` goes, and the row is `removed`. Any other path stays, and the row is `failed` with a reason that names the path.

### System impact
`aidlc worktree reclaim`, `card close --cleanup`, `card close --all` and `goal cancel` run the sweep and get the new rows. `removeLeftover`, `src/cli/main.ts` and `src/loop/card-runner.ts` stay as on main.

### Security
The sweep removes the link itself and never follows it, so the link target stays intact. No removal is recursive and no removal is forced.

### Tests and review
Eleven new tests in `tests/scenarios/worktree-reclaim.test.ts` cover two removals, eight refusals and a removal that exits 255. Each added guard was loosened alone and a test failed. The file passes on Windows and on Linux (Ubuntu 24.04 in WSL).

### Risk
Low. The new step runs only after a removal that exited 0. A refusal changes nothing on disk and gives a `failed` row, which makes the command exit nonzero.

### Ownership
The loop owns `src/loop/worktree-reclaim.ts`. Card T0-RECLAIM-LEFTOVER-DIR records the change.

### Docs
`docs/OPERATIONS.md` gains one sentence in the worktree sweep paragraph. `changelog.d/T0-RECLAIM-LEFTOVER-DIR.md` records the change.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/worktree-reclaim.test.ts`, tests `acceptance 1(a)` and `acceptance 1(b)`, each its own test. RED at bbd78def (main source): each failed at the `lstat` assertion (line 866), `lstat` found the directory; the row was `removed` | pass after the fix |
| 2 | Same file, the eight tests `acceptance 2(c)` to `acceptance 2(j)`, each its own test. RED at bbd78def: each failed at the row assertion (line 870) with `action: 'removed'` and `reason: 'goal <id> was cancelled'` in place of the `failed` row of R2 | pass after the fix |
| 3 | Same file, test `acceptance 3: a removal that exits 255 ...`; passes at bbd78def (main source) and on the candidate | pass |
| 4 | `git diff origin/main...HEAD -U0 -- tests/scenarios/worktree-reclaim.test.ts`, output below: one changed line, the `node:fs` import (`@@ -4 +4 @@`), and one hunk of added lines after line 771 (`@@ -771,0 +772,127 @@`) | pass |
| 5 | The 45 tests of main in the test file, `tests/scenarios/card-close-cleanup.test.ts` and `tests/infra/cli-inprocess.test.ts` pass in the DoD; `git diff origin/main...HEAD --stat -- tests/` lists only `tests/scenarios/worktree-reclaim.test.ts` (128 insertions, 1 deletion) | pass |
| 6 | Guard sweep below; `git diff origin/main...HEAD -- src` holds no `rmSync`, no `recursive` and no `--force` | pass |
| 7 | `docs/OPERATIONS.md` sentence directly after `a person removes or keeps those files.`: (a) the directory git left after a `git worktree remove` that exited 0, itself no link, no worktree listed there, empty or holding only a `node_modules` symbolic link or junction; (b) the link is removed without following it, the target stays, the row is `removed`; (c) any other path stays as it is and gives a `failed` row whose reason names the path. `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md` is one hunk, `@@ -863 +863 @@`. `changelog.d/T0-RECLAIM-LEFTOVER-DIR.md` is one line in the README form; `tests/surface/changelog-fragments.test.ts` passes. The pins at lines 764 to 767 pass (acceptance 12 of T0-WORKTREE-RECLAIM-2) | reviewer-verified; pass |
| 8 | `npm run typecheck`, `npm run check:tree` (DoD arms 1 and 2) | pass |

Output of `git diff origin/main...HEAD -U0 -- tests/scenarios/worktree-reclaim.test.ts`, the added lines after the hunk header left out:
```
@@ -4 +4 @@ import { spawn, spawnSync } from 'node:child_process';
-import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
+import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
@@ -771,0 +772,127 @@ test('T0-WORKTREE-RECLAIM-2 acceptance 12: the guide, the architecture note and
```

Guard sweep, each change alone in `src/loop/worktree-reclaim.ts`, `tests/scenarios/worktree-reclaim.test.ts` run, then the file restored (byte compare against the green copy):
- G1, the call after the removal dropped: fails 1(a), 1(b), 2(c), 2(d), 2(e), 2(f), 2(g), 2(h), 2(i), 2(j).
- G2, the test that the path is a directory and no link dropped: fails 2(g), 2(h), 2(i).
- G3, `lstat` replaced by `existsSync`, which follows a link: fails 2(i).
- G4, the worktree-list test dropped: fails 2(j).
- G5, `removeLeftover` ignores other entries once `node_modules` is there: fails 2(e).
- G6, `removeLeftover` link test dropped: fails 2(d).
- G7, `removeLeftover` name test dropped: fails 2(f).

Linux run (card hygiene): `node --test --test-reporter=tap tests/scenarios/worktree-reclaim.test.ts` on Ubuntu 24.04.2 LTS (WSL), Node 24.3.0, git 2.43.0, fixtures in the Linux `/tmp`, at commit d0b338d62bec2fce07e4e289241c78f2f86e9197 (taken from the Windows side, because `git rev-parse` fails inside WSL on this worktree; the source and test files of the candidate, the later commit changes only this card file). Exit 0: 56 tests, 56 pass, 0 fail, 0 skipped, 0 cancelled; the eleven T0-RECLAIM-LEFTOVER-DIR tests pass. These are not the versions CI runs: CI uses its own Linux image, Node version and git version. On Windows the file gives 56 tests, 55 pass, 0 fail, 1 skipped (the `.review` link test, EPERM, as on main).

Full run (card hygiene): `npm run check` on Windows at d0b338d6, exit 0: 4632 tests, 4598 pass, 0 fail, 34 skipped.
