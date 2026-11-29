---
id: T0-RECLAIM-LEFTOVER-DIR
title: "The worktree sweep removes the directory git left after a removal that exited 0 when it is empty or holds only the node_modules link, and reports any other path still there as failed"
status: merged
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
Commits: bbd78def (RED tests alone), d0b338d62bec2fce07e4e289241c78f2f86e9197 (source, docs, changelog; the source and test files of the candidate) and the card-file commits after it, which change only this card file. Every diff below is taken at d0b338d62bec2fce07e4e289241c78f2f86e9197; the card file is in none of them, so each output stays true at the candidate.

| Item | Proof | Result |
|---|---|---|
| 1 | Tests `acceptance 1(a)` and `1(b)` of `tests/scenarios/worktree-reclaim.test.ts`, each its own test; RED at bbd78def at the `lstat` assertion (line 866): block E1 | pass after the fix (block E2) |
| 2 | Tests `acceptance 2(c)` to `2(j)`, each its own test; RED at bbd78def at the row assertion (line 870), row `removed`: block E1 | pass after the fix (block E2) |
| 3 | Test `acceptance 3`; passes at bbd78def (block E1) and on the candidate (block E2) | pass |
| 4 | Block E3: one changed line (`@@ -4 +4 @@`, the `node:fs` import) and one hunk of added lines after line 771 | pass |
| 5 | Block E4 lists only the test file; block E2 holds the DoD counts with the 45 tests of main, `card-close-cleanup` and `cli-inprocess` | pass |
| 6 | Block E5 (guard sweep); block E6 (no `rmSync`, `recursive` or `--force` in the source diff) | pass |
| 7 | Block E7: one hunk, `@@ -863 +863 @@`; the added sentence states (a), (b) and (c) of R3. `changelog.d/T0-RECLAIM-LEFTOVER-DIR.md` is one line in the README form; the pins at lines 764 to 767 pass (block E2) | reviewer-verified; pass |
| 8 | `npm run typecheck` and `npm run check:tree`: block E2 | pass |

### E1. RED run on main's source (items 1 to 3)
The TAP output of the run is 744 lines; the command below prints from it every result line of this card's tests, the location of each failed assertion and the count lines.

Command, run on the source and test files of bbd78def193fcb463d0463250ba8904cbc5c153a, just before that commit (exit code of the run: 1):

```
node --test --test-reporter=tap tests/scenarios/worktree-reclaim.test.ts > red.log 2>&1
grep -E '^# (tests|pass|fail|cancelled|skipped) |^(not )?ok [0-9]+ - T0-RECLAIM-LEFTOVER-DIR|^ +TestContext\.<anonymous> .*worktree-reclaim\.test\.ts:' red.log
```

Output:

```
not ok 46 - T0-RECLAIM-LEFTOVER-DIR acceptance 1(a) an empty directory after the removal: is removed and the row is removed [R1]
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-RECLAIM-LEFTOVER-DIR/tests/scenarios/worktree-reclaim.test.ts:866:16)
not ok 47 - T0-RECLAIM-LEFTOVER-DIR acceptance 1(b) a directory holding only the node_modules link after the removal: is removed and the row is removed [R1]
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-RECLAIM-LEFTOVER-DIR/tests/scenarios/worktree-reclaim.test.ts:866:16)
not ok 48 - T0-RECLAIM-LEFTOVER-DIR acceptance 2(c) a file in the directory after the removal: is a failed row and nothing changes [R2]
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-RECLAIM-LEFTOVER-DIR/tests/scenarios/worktree-reclaim.test.ts:870:16)
not ok 49 - T0-RECLAIM-LEFTOVER-DIR acceptance 2(d) a node_modules that is a real directory holding a file after the removal: is a failed row and nothing changes [R2]
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-RECLAIM-LEFTOVER-DIR/tests/scenarios/worktree-reclaim.test.ts:870:16)
not ok 50 - T0-RECLAIM-LEFTOVER-DIR acceptance 2(e) the node_modules link beside a file after the removal: is a failed row and nothing changes [R2]
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-RECLAIM-LEFTOVER-DIR/tests/scenarios/worktree-reclaim.test.ts:870:16)
not ok 51 - T0-RECLAIM-LEFTOVER-DIR acceptance 2(f) one link named dist after the removal: is a failed row and nothing changes [R2]
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-RECLAIM-LEFTOVER-DIR/tests/scenarios/worktree-reclaim.test.ts:870:16)
not ok 52 - T0-RECLAIM-LEFTOVER-DIR acceptance 2(g) the path itself a link to a directory whose one entry is a node_modules link after the removal: is a failed row and nothing changes [R2]
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-RECLAIM-LEFTOVER-DIR/tests/scenarios/worktree-reclaim.test.ts:870:16)
not ok 53 - T0-RECLAIM-LEFTOVER-DIR acceptance 2(h) the path a file after the removal: is a failed row and nothing changes [R2]
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-RECLAIM-LEFTOVER-DIR/tests/scenarios/worktree-reclaim.test.ts:870:16)
not ok 54 - T0-RECLAIM-LEFTOVER-DIR acceptance 2(i) the path a link whose target does not exist after the removal: is a failed row and nothing changes [R2]
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-RECLAIM-LEFTOVER-DIR/tests/scenarios/worktree-reclaim.test.ts:870:16)
not ok 55 - T0-RECLAIM-LEFTOVER-DIR acceptance 2(j) a detached worktree added at the path and emptied, so git lists it after the removal: is a failed row and nothing changes [R2]
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-RECLAIM-LEFTOVER-DIR/tests/scenarios/worktree-reclaim.test.ts:870:16)
ok 56 - T0-RECLAIM-LEFTOVER-DIR acceptance 3: a removal that exits 255 is a failed row with the text git printed, and the directory it left stays [R1]
# tests 56
# pass 45
# fail 10
# cancelled 0
# skipped 1
```

### E2. DoD (items 1 to 3, 5, 7 and 8)
The `dod_command` ran at a26a4715, whose source, test, docs and changelog files are those of d0b338d62bec2fce07e4e289241c78f2f86e9197; it exited 0 and the typecheck printed no error. The command below prints the count lines of its two test arms, `check:tree` first.

Command, run at a26a47150317d90aab744c7fa20bdca521a5c81f (exit code 0):

```
(npm run typecheck && npm run check:tree && node --test tests/scenarios/worktree-reclaim.test.ts tests/scenarios/card-close-cleanup.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts) > dod.log 2>&1
grep -E '^# (tests|pass|fail|cancelled|skipped) ' dod.log
```

Output:

```
# tests 102
# pass 102
# fail 0
# cancelled 0
# skipped 0
# tests 124
# pass 121
# fail 0
# cancelled 0
# skipped 3
```

### E3. Existing lines of the test file (item 4)
Command, run at d0b338d62bec2fce07e4e289241c78f2f86e9197:

```
git diff origin/main...d0b338d6 -U0 -- tests/scenarios/worktree-reclaim.test.ts
```

Output:

```
diff --git a/tests/scenarios/worktree-reclaim.test.ts b/tests/scenarios/worktree-reclaim.test.ts
index c87db5b2..44c6b508 100644
--- a/tests/scenarios/worktree-reclaim.test.ts
+++ b/tests/scenarios/worktree-reclaim.test.ts
@@ -4 +4 @@ import { spawn, spawnSync } from 'node:child_process';
-import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
+import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
@@ -771,0 +772,127 @@ test('T0-WORKTREE-RECLAIM-2 acceptance 12: the guide, the architecture note and
+
+// T0-RECLAIM-LEFTOVER-DIR (issue 657): after a `git worktree remove` that exits 0 the sweep removes the directory git left
+// when it is empty or holds only the `node_modules` link, and never follows the link; any other path still there is a failed row.
+
+/** A runner that passes every call to `runSync` and, after a `git worktree remove` that exits 0, calls `after`. */
+function afterRemoval(after: () => void, exitCode = 0, stderr = ''): SyncRunner {
+  return (command, args, options) => {
+    const r = runSync(command, args, options);
+    if (command !== 'git' || args[0] !== 'worktree' || args[1] !== 'remove' || r.exitCode !== 0) return r;
+    after();
+    return { ...r, exitCode, stderr };
+  };
+}
+
+/** A directory under `fx.tmp` holding one file, which the links of these tests point to. */
+function linkTarget(fx: Fixture): string {
+  const target = path.join(fx.tmp, 'target');
+  mkdirSync(target, { recursive: true });
+  writeFileSync(path.join(target, 'kept.txt'), 'kept\n');
+  return target;
+}
+
+/** A link at `at` to `target`: a junction on Windows, a symbolic link elsewhere; a creation error fails the test. */
+function link(target: string, at: string): void {
+  symlinkSync(target, at, 'junction');
+}
+
+/** What is at `at`: whether it is a link by `lstat`, the bytes of a file, the entries of a directory; a link is not followed. */
+function record(at: string): unknown {
+  const s = lstatSync(at);
+  return { at, link: s.isSymbolicLink(), ...(s.isFile() ? { bytes: readFileSync(at, 'hex') } : {}), ...(s.isDirectory() ? { entries: readdirSync(at).sort().map((name) => record(path.join(at, name))) } : {}) };
+}
+
+/** What the runner puts at the worktree path after the removal, whether the sweep then removes it, and the other paths recorded. */
+const leftRows: Array<[string, boolean, (fx: Fixture, dir: string) => string[]]> = [
+  ['1(a) an empty directory', true, (_fx, dir) => (mkdirSync(dir), [])],
+  ['1(b) a directory holding only the node_modules link', true, (fx, dir) => {
+    mkdirSync(dir);
+    link(linkTarget(fx), path.join(dir, 'node_modules'));
+    return [path.join(fx.tmp, 'target')];
+  }],
+  ['2(c) a file in the directory', false, (_fx, dir) => {
+    mkdirSync(dir);
+    writeFileSync(path.join(dir, 'left.txt'), 'left\n');
+    return [];
+  }],
+  ['2(d) a node_modules that is a real directory holding a file', false, (_fx, dir) => {
+    mkdirSync(path.join(dir, 'node_modules'), { recursive: true });
+    writeFileSync(path.join(dir, 'node_modules', 'left.txt'), 'left\n');
+    return [];
+  }],
+  ['2(e) the node_modules link beside a file', false, (fx, dir) => {
+    mkdirSync(dir);
+    link(linkTarget(fx), path.join(dir, 'node_modules'));
+    writeFileSync(path.join(dir, 'left.txt'), 'left\n');
+    return [path.join(fx.tmp, 'target')];
+  }],
+  ['2(f) one link named dist', false, (fx, dir) => {
+    mkdirSync(dir);
+    link(linkTarget(fx), path.join(dir, 'dist'));
+    return [path.join(fx.tmp, 'target')];
+  }],
+  ['2(g) the path itself a link to a directory whose one entry is a node_modules link', false, (fx, dir) => {
+    const inner = path.join(fx.tmp, 'inner');
+    mkdirSync(inner);
+    link(linkTarget(fx), path.join(inner, 'node_modules'));
+    link(inner, dir);
+    return [inner, path.join(fx.tmp, 'target')];
+  }],
+  ['2(h) the path a file', false, (_fx, dir) => (writeFileSync(dir, 'left\n'), [])],
+  ['2(i) the path a link whose target does not exist', false, (fx, dir) => (link(path.join(fx.tmp, 'missing'), dir), [])],
+  ['2(j) a detached worktree added at the path and emptied, so git lists it', false, (fx, dir) => {
+    git(fx.tmp, ['worktree', 'add', '-q', '--detach', dir, 'main']);
+    for (const name of readdirSync(dir)) rmSync(path.join(dir, name), { recursive: true, force: true });
+    return [];
+  }],
+];
+
+for (const [name, goes, put] of leftRows) {
+  test(`T0-RECLAIM-LEFTOVER-DIR acceptance ${name} after the removal: ${goes ? 'is removed and the row is removed [R1]' : 'is a failed row and nothing changes [R2]'}`, () => {
+    const fx = makeFixture();
+    try {
+      const goalId = ended(fx, CARD, 'cancelled');
+      repository(fx);
+      const dir = linked(fx);
+      let others: string[] = [];
+      let before: unknown[] = [];
+      const runner = afterRemoval(() => {
+        others = put(fx, dir);
+        before = [dir, ...others].map(record);
+      });
+      const row = only(sweepWorktrees(deps(fx, [], { git: new GitProbe(runner) })));
+      assert.equal(before.length > 0, true, 'the runner put the content there');
+      if (goes) {
+        assert.equal(lstatSync(dir, { throwIfNoEntry: false }), undefined);
+        assert.deepEqual(row, { cardId: CARD, path: dir, action: 'removed', reason: `goal ${goalId} was cancelled` });
+        assert.deepEqual(others.map(record), before.slice(1));
+      } else {
+        assert.deepEqual(row, { cardId: CARD, path: dir, action: 'failed', reason: `git worktree remove exited 0 and ${dir} is still there; the sweep left it as it is` });
+        assert.deepEqual([dir, ...others].map(record), before);
+      }
+    } finally {
+      fx.cleanup();
+    }
+  });
+}
+
+test('T0-RECLAIM-LEFTOVER-DIR acceptance 3: a removal that exits 255 is a failed row with the text git printed, and the directory it left stays [R1]', () => {
+  const fx = makeFixture();
+  try {
+    ended(fx, CARD, 'cancelled');
+    repository(fx);
+    const dir = linked(fx);
+    const target = linkTarget(fx);
+    const put = () => {
+      mkdirSync(dir);
+      link(target, path.join(dir, 'node_modules'));
+    };
+    const stderr = `error: failed to delete '${dir}': Permission denied`;
+    const row = only(sweepWorktrees(deps(fx, [], { git: new GitProbe(afterRemoval(put, 255, stderr)) })));
+    assert.deepEqual(row, { cardId: CARD, path: dir, action: 'failed', reason: `git worktree remove ${dir} failed (exit 255): ${stderr}` });
+    assert.deepEqual(record(dir), { at: dir, link: false, entries: [{ at: path.join(dir, 'node_modules'), link: true }] });
+    assert.equal(readFileSync(path.join(target, 'kept.txt'), 'utf8'), 'kept\n');
+  } finally {
+    fx.cleanup();
+  }
+});
```

### E4. Test files changed (item 5)
Command, run at d0b338d62bec2fce07e4e289241c78f2f86e9197:

```
git diff origin/main...d0b338d6 --stat -- tests/
```

Output:

```
 tests/scenarios/worktree-reclaim.test.ts | 129 ++++++++++++++++++++++++++++++-
 1 file changed, 128 insertions(+), 1 deletion(-)
```

### E5. Guard sweep (item 6)
The script loosens each guard alone in `src/loop/worktree-reclaim.ts`, runs `node --test --test-reporter=tap tests/scenarios/worktree-reclaim.test.ts`, prints the failing test names cut to 60 characters, and restores the file; `cmp` against the green copy then printed nothing. G1 to G4 are the guards this card adds; G5 to G7 are the guards of `removeLeftover` that item 6 names. G3 replaces `lstat` with `existsSync`, which follows a link.

Command, run at the working tree of the source of d0b338d62bec2fce07e4e289241c78f2f86e9197 before its commit (exit code 0):

```
bash guard-sweep.sh
```

Output:

```
G1 the call after the removal dropped
  exit=1 # pass 45 # fail 10 
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 1(a) an empty directory a
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 1(b) a directory holding 
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(c) a file in the direct
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(d) a node_modules that 
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(e) the node_modules lin
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(f) one link named dist 
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(g) the path itself a li
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(h) the path a file afte
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(i) the path a link whos
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(j) a detached worktree 
G2 the path-is-a-directory-and-no-link test dropped
  exit=1 # pass 52 # fail 3 
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(g) the path itself a li
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(h) the path a file afte
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(i) the path a link whos
G3 lstat replaced by a check that follows a link
  exit=1 # pass 54 # fail 1 
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(i) the path a link whos
G4 the worktree-list test dropped
  exit=1 # pass 54 # fail 1 
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(j) a detached worktree 
G5 removeLeftover: other entries ignored once the link is found
  exit=1 # pass 54 # fail 1 
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(e) the node_modules lin
G6 removeLeftover: the link test dropped
  exit=1 # pass 54 # fail 1 
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(d) a node_modules that 
G7 removeLeftover: the name test dropped
  exit=1 # pass 54 # fail 1 
    FAIL: T0-RECLAIM-LEFTOVER-DIR acceptance 2(f) one link named dist 
```

### E6. No recursive or forced removal (item 6)
Command, run at d0b338d62bec2fce07e4e289241c78f2f86e9197 (grep exit code 1: no line matches):

```
git diff origin/main...d0b338d6 -- src | grep -n -E 'rmSync|recursive|--force'
```

Output:

```
(no output)
```

### E7. The docs paragraph (item 7)
Command, run at d0b338d62bec2fce07e4e289241c78f2f86e9197:

```
git diff origin/main...d0b338d6 -U0 -- docs/OPERATIONS.md
```

Output:

```
diff --git a/docs/OPERATIONS.md b/docs/OPERATIONS.md
index 476fb7d8..47e05167 100644
--- a/docs/OPERATIONS.md
+++ b/docs/OPERATIONS.md
@@ -863 +863 @@ Failures and recovery: a failed list or label call leaves nothing stored, and th
-Worktree sweep (card T0-WORKTREE-RECLAIM-2): `aidlc worktree reclaim` removes the clean worktrees of merged, superseded and cancelled cards, and `card close --cleanup`, `card close --all` and `goal cancel` run it; the branch stays and `.review/` goes to the evidence tree. A worktree goes when every goal that projects its card or holds a run of it is terminal and the card is merged, superseded or in a cancelled goal; a card stopped for a ruling stays. A worktree also stays while another session holds a live lease on the card, while it has an unresolved operation, while it is locked, with a modified or untracked file, with a `.review` that is not a directory, a committed link included, or with an ignored path other than `.review/`, `node_modules/` and `dist/`, because `git worktree remove` deletes ignored files without asking; the row names what held it, and a person removes or keeps those files. `--dry-run` reports the rows and changes nothing. A failure on one worktree is a `failed` row, the sweep goes on and the command exits nonzero; inside `card close`, which sweeps whether it succeeded or not, and `goal cancel`, its rows go to stderr and leave their stdout, error and exit code alone. The dry-run ship path runs no sweep. Limit: no lock spans the check and the removal, so a `goal resume` and `card next` in another session in that window can lose a clean worktree, and `card next` then starts it again on the branch.
+Worktree sweep (card T0-WORKTREE-RECLAIM-2): `aidlc worktree reclaim` removes the clean worktrees of merged, superseded and cancelled cards, and `card close --cleanup`, `card close --all` and `goal cancel` run it; the branch stays and `.review/` goes to the evidence tree. A worktree goes when every goal that projects its card or holds a run of it is terminal and the card is merged, superseded or in a cancelled goal; a card stopped for a ruling stays. A worktree also stays while another session holds a live lease on the card, while it has an unresolved operation, while it is locked, with a modified or untracked file, with a `.review` that is not a directory, a committed link included, or with an ignored path other than `.review/`, `node_modules/` and `dist/`, because `git worktree remove` deletes ignored files without asking; the row names what held it, and a person removes or keeps those files. After a `git worktree remove` that exited 0 (card T0-RECLAIM-LEFTOVER-DIR), the sweep removes the directory git left at the path when that directory is itself no link, git lists no worktree there, and it is empty or holds only a `node_modules` symbolic link or junction; it removes that link without following it, so the link target stays, then removes the directory, and the row is `removed`; any other path still there, such as a file, a link, a directory with other content or a directory where git lists a worktree, stays as it is and gives a `failed` row whose reason names the path. `--dry-run` reports the rows and changes nothing. A failure on one worktree is a `failed` row, the sweep goes on and the command exits nonzero; inside `card close`, which sweeps whether it succeeded or not, and `goal cancel`, its rows go to stderr and leave their stdout, error and exit code alone. The dry-run ship path runs no sweep. Limit: no lock spans the check and the removal, so a `goal resume` and `card next` in another session in that window can lose a clean worktree, and `card next` then starts it again on the branch.
```

### E8. Linux run (card hygiene)
Ubuntu 24.04.2 LTS in WSL, Node 24.3.0, git 2.43.0, fixtures in the Linux `/tmp`. These are not the versions CI runs: CI uses its own Linux image, Node version and git version. The script runs `~/.nvm/versions/node/v24.3.0/bin/node --test --test-reporter=tap tests/scenarios/worktree-reclaim.test.ts` in `/mnt/d/wt/AIDLC/T0-RECLAIM-LEFTOVER-DIR` and prints the versions, the exit code, the count lines and the number of this card's tests that pass. The commit comes from `git rev-parse HEAD` on the Windows side in the same shell call, because `git rev-parse` fails inside WSL on this worktree.

Command, run at d0b338d62bec2fce07e4e289241c78f2f86e9197:

```
git rev-parse HEAD && MSYS_NO_PATHCONV=1 wsl -e bash /mnt/c/Users/Admin/AppData/Local/Temp/claude/ba6303180ca8049b/305c8439-9d28-4f54-a681-aa785991826a/scratchpad/T0-RECLAIM-LEFTOVER-DIR/wsl-run-657.sh; echo wsl-exit=$?
```

Output:

```
d0b338d62bec2fce07e4e289241c78f2f86e9197
node v24.3.0, git version 2.43.0, tmp /tmp, PRETTY_NAME="Ubuntu 24.04.2 LTS"
exit=0
# tests 56 # pass 56 # fail 0 # cancelled 0 # skipped 0 
T0-RECLAIM-LEFTOVER-DIR ok: 11
wsl-exit=0
```

### E9. Full check (card hygiene)
The output of `npm run check` is 5413 lines (sha256 3e8449427c8a4996a157d86f44fcd71f288ae5213c3fe1a63e6bf3fbe0b258c2); the command below prints its count lines.

Command, run at d0b338d62bec2fce07e4e289241c78f2f86e9197, the card file not yet committed (exit code 0):

```
npm run check > check.log 2>&1
grep -E '^ℹ (tests|pass|fail|cancelled|skipped|todo) ' check.log
```

Output:

```
ℹ tests 4632
ℹ pass 4598
ℹ fail 0
ℹ cancelled 0
ℹ skipped 34
ℹ todo 0
```
