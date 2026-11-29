---
id: T0-RECLAIM-ROOT-FOLDERS
title: "The worktree sweep also removes a directory under the worktree root that git lists no worktree for, when its card is merged and it is empty or holds only the node_modules link"
status: todo
branch: T0-RECLAIM-ROOT-FOLDERS
worktree: D:\wt\AIDLC\T0-RECLAIM-ROOT-FOLDERS
allow_paths:
  - src/loop/worktree-reclaim.ts
  - tests/scenarios/worktree-reclaim.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-RECLAIM-ROOT-FOLDERS.md
  - specs/tasks/T0-RECLAIM-ROOT-FOLDERS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/worktree-reclaim.test.ts tests/scenarios/card-close-cleanup.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. On a ship path other than `dry-run`, in a git repository, `sweepWorktrees` shall also give one row to each entry directly under the worktree root that `lstat` reads as a directory and at which the `git worktree list` the sweep reads places no worktree, whether or not a worktree is linked, with the entry's name as `cardId` and its path as `path`.
  - R2. For a directory of R1 whose name is the id of a card of the registry the sweep loads and whose card has status `merged`, when one listing of it shows no entry or exactly one entry that is named `node_modules` and is a symbolic link or a junction, the sweep shall remove that link itself, leaving what it points to, then the empty directory, and report `removed` with the reason `merged, no worktree listed`, or with `dryRun` remove nothing and report `would remove` with that reason.
  - R3. For any other directory of R1 the sweep shall remove nothing and report `skipped`, with and without `dryRun`, with the first reason that applies, which is `no card file for <name>` when the name is the id of no card, `card <name> is <status>, not merged` when the card's status is not `merged`, and `not empty and not only a node_modules link` when the listing shows more than one entry, one entry of another name, or a `node_modules` that is no link.
  - R4. R1 to R3 shall give no row to and change nothing at an entry under the worktree root that is a link or a file, or a path at which that `git worktree list` places a worktree, for which the rows of the base stay.
  - R5. When the worktree root does not exist, the sweep shall add no row, raise no error and not create it.
  - R6. When no worktree is linked, a goal record that cannot be read shall change no row of R1 to R3.
  - R7. An error thrown while one directory of R1 is handled shall be that directory's `failed` row, its reason made from the error's message as for a failed worktree row, and every other directory of R1 still gets its row.
  - R8. `docs/OPERATIONS.md`, the paragraph that starts `Worktree sweep (card T0-WORKTREE-RECLAIM-2)`, shall gain one sentence directly before the sentence that ends `reports the rows and changes nothing.`, which names this card and states (a) that the sweep also gives a row to each directory directly under the worktree root, itself no link, at which git lists no worktree, also when no worktree is linked, (b) that the one named as a card with status `merged` that is empty or holds only a `node_modules` symbolic link or junction is removed, the link itself and never its target, with the row `removed`, or `would remove` and nothing removed under `--dry-run`, (c) the three reasons of R3 for a `skipped` row and that such a directory stays as it is, and (d) that a link or a file under the root gets no row, with every other sentence of the paragraph as on the base.
  - R9. `changelog.d/T0-RECLAIM-ROOT-FOLDERS.md` shall state R1, R2 and the three reasons of R3.
acceptance:
  - 1. `tests/scenarios/worktree-reclaim.test.ts`, new tests after the last test of card T0-RECLAIM-LEFTOVER-DIR, on the file's fixtures (`repository` with no card branch, `rootOf`, `deps`, `writeCard` with a status) and the helpers that card adds for a link, a link target and a record. No worktree is linked, and one directory lies under `rootOf(fx)`. Two rows, each run without and with `dryRun`, four tests, each a test of its own. (a) An empty directory named as a card whose file has `status: merged`. (b) Such a directory whose one entry is the `node_modules` link to a directory under `fx.tmp` that holds one file. The rows deep-equal `[{ cardId, path, action, reason }]` with the reason `merged, no worktree listed`. Without `dryRun` the action is `removed`, `lstat` finds nothing at the path and the record of the link target is as before the sweep; with `dryRun` the action is `would remove` and the records of the directory and of the link target are as before the sweep. Each is RED on the base, where the sweep returns no row. [R1] [R2] [dod arm 3]
  - 2. Same file, six rows, each run without and with `dryRun`, twelve tests, each a test of its own, with a directory named and filled as follows. (c) A merged card, the link of 1(b) beside a file. (d) A merged card, a `node_modules` that is a real directory holding a file. (e) A merged card, one link named `dist`. (f) Empty, its name the id of no card. (g) Empty, a card with `status: todo`. (h) Empty, a card with `status: todo` and a `superseded_by` line. The rows deep-equal `[{ cardId, path, action: 'skipped', reason }]` with the reason written out, `not empty and not only a node_modules link` for (c), (d) and (e), `no card file for <name>` for (f) and `card <id> is todo, not merged` for (g) and (h), and the records of the directory and of the link target taken before the sweep deep-equal those taken after it. Each is RED on the base, where the sweep returns no row. [R1] [R3] [dod arm 3]
  - 3. Same file, one test that passes on the base. Under the root lie a link named as a merged card, to a directory whose one entry is a `node_modules` link, and a file named as a second merged card. The sweep returns no row, and the records of the root, of the linked directory and of the link target are as before the sweep. [R4] [dod arm 3]
  - 4. Same file, one test that passes on the base. `worktreeRoot` is a path under `fx.tmp` that does not exist; the sweep returns no row and `existsSync` of that path is false after it. [R5] [dod arm 3]
  - 5. Same file, one test. No worktree is linked, an empty directory of a merged card lies under the root and the goals directory holds a file `g-broken.json` with the one character `{`; the rows deep-equal the one `removed` row of 1(a). On the base it fails because the sweep returns no row there, so item 9 shows the rule. [R6] [dod arm 3]
  - 6. Same file, one test. Two empty directories of two merged cards lie under the root, and `fs.rmdirSync` is replaced, with `syncBuiltinESMExports` after the change and after the restore in a `finally` (the form of `tests/infra/bin-entry.test.ts:171-203`), by a function that throws an error with the message `EBUSY: resource busy or locked` for one of the two directories and calls the real function for the other. The sweep returns two rows, compared by `cardId` because the order of a directory listing is the file system's: for that directory a `failed` row with the message as its reason, for the other the `removed` row. On the base it fails because the sweep returns no row there, so item 9 shows the rule. [R7] [dod arm 3]
  - 7. No existing line of that file changes. Outside one hunk of added lines at the end of the file, the only added lines are the two import lines item 6 needs, the default import of `node:fs` and `syncBuiltinESMExports` of `node:module`. The Attempt evidence holds the output of `git diff origin/main...HEAD -U0 -- tests/scenarios/worktree-reclaim.test.ts`, which shows those hunks and no removed line (reviewer-verified against the diff). [R1] [R4] [dod arm 3]
  - 8. The tests the file has on the base, 45 of T0-WORKTREE-RECLAIM-2 and 11 of T0-RECLAIM-LEFTOVER-DIR, pass unchanged, among them the nine tests of acceptance 3 of T0-WORKTREE-RECLAIM-2 that expect exactly one row for a worktree git lists, and acceptance 10, which expects no row and no git call on the `dry-run` ship path and outside a git repository. `tests/scenarios/card-close-cleanup.test.ts` and `tests/infra/cli-inprocess.test.ts` pass unchanged, and `git diff origin/main...HEAD --stat -- tests/` (three dots, so a base that moved adds no file) lists only `tests/scenarios/worktree-reclaim.test.ts`. [R1] [R4] [dod arm 3]
  - 9. Guard sweep in the Attempt evidence, each change made alone, `tests/scenarios/worktree-reclaim.test.ts` run and the failing tests recorded, then restored before the full DoD. A link or a file under the root taken as a directory fails item 3; a path git lists not left out fails those nine tests of acceptance 3 of T0-WORKTREE-RECLAIM-2; a directory with no card taken as merged fails 2(f); the status test dropped fails 2(g) and 2(h); the content test dropped fails 2(c), 2(d) and 2(e); `dryRun` ignored by the removal fails the `dryRun` tests of 1(a) and 1(b); an absent root listed fails item 4; the goal records read with no linked worktree fails item 5; the catch of one directory made to throw again fails item 6. The diff holds no recursive removal and no `--force` (reviewer-verified against the diff). [R2] [R3] [R4] [R5] [R6] [R7] [dod arm 3]
  - 10. `docs/OPERATIONS.md` holds the sentence of R8 at its place with (a) to (d) each stated, and `changelog.d/T0-RECLAIM-ROOT-FOLDERS.md` holds one line in the form of `changelog.d/README.md` that states R9 (each reviewer-verified against the diff, point by point). The Attempt evidence holds the output of `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md`, one hunk that replaces the one line of the paragraph. The pins of that paragraph in the test `T0-WORKTREE-RECLAIM-2 acceptance 12` of the test file pass unchanged. [R8] [R9] [dod arm 3]
  - 11. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-RECLAIM-LEFTOVER-DIR]
budget: 150
tdd: true
sweep: "Issue 661, main at 9085a64b; the base of this card is main after card T0-RECLAIM-LEFTOVER-DIR. `sweepWorktrees` builds its rows from `git worktree list` alone (`src/loop/worktree-reclaim.ts:129`, `:139`) and returns no row when no worktree is linked (`:130`), so it never visits a directory git no longer lists. Read on 2026-11-29 without changing anything: the worktree root of this repository, `D:/wt/AIDLC`, holds 18 entries, which are 16 directories whose one entry is a `node_modules` junction, one linked worktree and one file `check.log`; each of the 16 names is a card with `status: merged` and no `superseded_by` at 9085a64b, and `git worktree list` names the main checkout and the one worktree. The lead measured at 45877575 that `aidlc worktree reclaim --dry-run` reports linked worktrees only and that `aidlc card close <card> --cleanup` on one of the 16 is refused, because its goal is DONE. A prototype of R1 to R7 in a scratch clone, on top of a prototype of T0-RECLAIM-LEFTOVER-DIR (33 changed lines in `src/loop/worktree-reclaim.ts`), with the twenty tests of items 1 to 6: on the base 18 fail and the tests of items 3 and 4 pass; with the prototype the file has 76 tests and 0 fail on Windows (Node 22.23.1, git 2.56.1; 1 skipped, as on main) and on WSL Ubuntu 24.04.2 (Node 24.3.0, git 2.43.0; 76 pass), and each change of item 9 failed the tests it names. The 97 test files that read `docs/OPERATIONS.md` or `docs/ARCHITECTURE.md` or run the sweep, and 26 more that close a card or cancel a goal, passed on the prototype with a sentence of R8 in place. Docs: `git grep -n -i -E 'worktree reclaim|Worktree sweep' -- docs README.md` finds `docs/OPERATIONS.md:87`, `:770` and `:863` and `docs/ARCHITECTURE.md:161`; none says that the sweep visits linked worktrees only, so R8 adds one sentence and no sentence becomes false. Tests: the pins of the paragraph are in the test `T0-WORKTREE-RECLAIM-2 acceptance 12` (lines 762 to 771 at 9085a64b), which R8 leaves whole. Readers of the rows: `sweepAfter` (`src/cli/main.ts:99-107`) prints every row that is not `skipped` to stderr after `card close` and `goal cancel`, so a `removed` directory row is printed there and a `skipped` one is not, and `aidlc worktree reclaim` (`:1676-1678`) prints every row and exits with a code other than 0 on a `failed` row; neither changes."
forbid:
  - network
  - "a recursive or forced removal in `src/loop/worktree-reclaim.ts`: no `rmSync` with `recursive`, no `git worktree remove --force`"
non_goals:
  - "removing the directory of a card whose status is not `merged`, a superseded or cancelled card included: its row is `skipped` and it stays (rows 2(g) and 2(h))"
  - "a goal record that cannot be read while a worktree is linked: the sweep throws before any row, as on main (the test of acceptance 8 of T0-WORKTREE-RECLAIM-2 named `a sweep that throws leaves the whole stdout and the exit code of goal cancel`)"
  - "the help text of `aidlc worktree reclaim` and any change of `src/cli/main.ts` or of `src/loop/card-runner.ts`: the call `removeLeftover(expected)` at `src/loop/card-runner.ts:4182` keeps compiling and keeps what it does, which `tests/scenarios/card-close-cleanup.test.ts` shows"
  - "a lock over the listing and the removal, as on main for a worktree: a directory that another process changes after the listing is handled by R3 or R7 with what is there then"
hygiene: "Linux run before the first R3 (lessons of 2026-11-11, T0-DIRTY-SUCCESS-2, and of 2026-11-29, T0-CLOSE-LEFTOVER-DIR): the rows use `lstat`, a directory listing with file types, `unlink`, `rmdir` and links, which differ between a Windows junction and a Linux symbolic link. On this machine, in WSL Ubuntu 24.04, from the card worktree under `/mnt/d/wt/AIDLC/T0-RECLAIM-ROOT-FOLDERS`, run `~/.nvm/versions/node/v24.3.0/bin/node --test --test-reporter=tap tests/scenarios/worktree-reclaim.test.ts`; the fixtures go to the Linux `/tmp`. Write the result into `## Attempt evidence` of this card file before the attempt is recorded: the commit (from `git rev-parse HEAD` on the Windows side, because the worktree's `.git` file holds a Windows path), the OS, Node and git versions, the counts of tests, pass, fail and skipped, and that these are not the versions CI runs. Read the two `-U0` diffs of items 7 and 10 before the first R3. Every test builds its worktree root under the fixture's temporary directory (`rootOf`, or a path under `fx.tmp`), and neither a test nor the card run reads or changes the worktree root of this repository. Each input form the non_goals name has a test, which are rows 2(g) and 2(h) and the test of main the second entry names (lesson of 2026-11-29, T0-REPLACES-LINK); the other two entries name no input form. Run `npm run check` once before the first R3, because this card changes what every `card close --cleanup` and `goal cancel` sweeps and more than 80 test files read `docs/OPERATIONS.md`."
doc_sync: none
---

# T0-RECLAIM-ROOT-FOLDERS

## Deliverable
Issue 661. The worktree sweep, which `aidlc worktree reclaim`, `card close --cleanup`, `card close --all` and `goal cancel` run, also visits the directories directly under the worktree root that git lists no worktree for. It removes the one of a merged card when it is empty or holds only the `node_modules` link, and never follows the link. Every other such directory stays and gets a `skipped` row with the reason. `--dry-run` reports the same rows and removes nothing.

After the merge, and not part of the card run: the sweep of the next `card close --cleanup` or `goal cancel` in this repository, or `aidlc worktree reclaim`, removes the directories that closed cards left under the worktree root (16 on 2026-11-29), and `aidlc worktree reclaim --dry-run` lists them first.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/scenarios/worktree-reclaim.test.ts tests/scenarios/card-close-cleanup.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary
### What
The worktree sweep now gives a row to each directory under the worktree root where git lists no worktree. It removes the directory of a merged card when the directory is empty or holds only the `node_modules` link.

### Why / Intent
Issue 661. Closed cards left 16 directories under the worktree root of this repository. Main ignored them, because the sweep read only the `git worktree list` output.

### How / Behaviour
`sweepWorktrees` lists the root and uses `lstat` to keep only real directories that git lists no worktree at. A directory of a merged card that is empty or holds only the `node_modules` link goes, with the row `removed`. Every other directory stays, with a `skipped` row and its reason. A read of one entry that throws gives that entry a `failed` row, and the sweep goes on.

### System impact
`aidlc worktree reclaim`, `card close --cleanup`, `card close --all` and `goal cancel` get the new rows. `--dry-run` gives the row `would remove` and removes nothing. `src/cli/main.ts` and `src/loop/card-runner.ts` do not change.

### Security
The sweep removes the link itself and never follows it, so the link target stays intact. No removal is recursive and no removal is forced.

### Tests and review
Thirty new tests in `tests/scenarios/worktree-reclaim.test.ts` cover removals, refusals, links, an absent root, a broken goal record and read errors. Ten of them cover R3 decision 1, a read of one entry that throws. Each added guard was loosened alone, and a test failed for each guard but one equivalent form. The file passes on Windows and on Linux (Ubuntu 24.04 in WSL).

### Risk
Low to medium. The sweep now deletes directories that git does not list. It deletes only an empty directory, or one that holds only the `node_modules` link, of a card with status `merged`.

### Ownership
The loop owns `src/loop/worktree-reclaim.ts`. Card T0-RECLAIM-ROOT-FOLDERS records the change.

### Docs
`docs/OPERATIONS.md` gains one sentence in the worktree sweep paragraph. `changelog.d/T0-RECLAIM-ROOT-FOLDERS.md` records the change.

## Attempt evidence
Attempt 1: 3e41dd6861542ebd06154a4c6cb192b5138ce6a0 (RED tests alone), bb8f7025 (source, docs, changelog), 282f3c9b and 7254a0d0 (card file only). R3 decision 1 blocked candidate 7254a0d0 on finding F1 (class discovery-error-aborts-sweep). Attempt 2: ac665674bb82cafbb3f6fa6d4d61f83d3d68db3b (the RED tests of R3 decision 1 alone, on the source of 7254a0d0), 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40 (the repair; the source, test, docs and changelog files of the candidate) and the card-file commits after it, which change only this card file. Every diff below is taken at 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40; the card file is in none of the diffs of a single file, so each output stays true at the candidate.

| Item | Proof | Result |
|---|---|---|
| 1 | Four tests `acceptance 1(a)` and `1(b)`, without and with dryRun, each its own test (generated at line 928); RED at 3e41dd68: each fails at the row assertion (line 940) with the actual value `[]`: block E1 | pass (block E9) |
| 2 | Twelve tests `acceptance 2(c)` to `2(h)`, without and with dryRun, each its own test; RED at 3e41dd68 with the actual value `[]`: block E1 | pass (block E9) |
| 3 | Test `acceptance 3` (line 952); passes on the base (block E1) and on the candidate (block E9) | pass |
| 4 | Test `acceptance 4` (line 972); passes on the base (block E1) and on the candidate (block E9) | pass |
| 5 | Test `acceptance 5` (line 984); RED on the base with the actual value `[]` (block E1); G12 of block E4 shows the rule | pass (block E9) |
| 6 | Test `acceptance 6` (line 998); RED on the base at the length assertion, `0 !== 2` (block E1); G13 of block E4 shows the rule | pass (block E9) |
| 7 | Block E2: two hunks and no removed line. `@@ -4,0 +5,2 @@` adds the two import lines `import fs from 'node:fs';` and `import { syncBuiltinESMExports } from 'node:module';`; `@@ -898,0 +901,187 @@` adds the new tests after the last line of the file, the ten tests of R3 decision 1 included. No existing line changed, a whitespace change included, because the diff has no `-` line | reviewer-verified; pass |
| 8 | Block E3 lists only the test file under `tests/`; block E9 holds the DoD counts, in which the 56 tests of the base pass, among them the nine of acceptance 3 and acceptance 10 of T0-WORKTREE-RECLAIM-2, and `card-close-cleanup` and `cli-inprocess` pass | pass |
| 9 | Block E4 (guard sweep at 2f5667ef, each change alone, then restored); block E5 (no `rmSync`, `recursive` or `--force` in the source diff) | pass; reviewer-verified |
| 10 | Block E6: one hunk, `@@ -867 +867 @@`, that replaces the one line of the paragraph; attempt 2 did not change it. The added sentence starts `The sweep (card T0-RECLAIM-ROOT-FOLDERS)` and stands directly before the sentence that ends `reports the rows and changes nothing.`. It states (a) the row for each directory directly under the root, itself no link, at which git lists no worktree, also when no worktree is linked; (b) the removal of the directory of a `merged` card that is empty or holds only a `node_modules` symbolic link or junction, the link itself and never its target, row `removed`, or `would remove` and nothing removed under `--dry-run`; (c) the three reasons of R3 and that the directory stays as it is; (d) no row for a link or a file under the root. `changelog.d/T0-RECLAIM-ROOT-FOLDERS.md` is one line in the README form and states R1, R2 and the three reasons of R3. The pins of `T0-WORKTREE-RECLAIM-2 acceptance 12` (line 764) pass (block E9) | reviewer-verified; pass |
| 11 | `npm run typecheck` and `npm run check:tree`: block E9 | pass |
| R3 decision 1 | Ten tests `R3 decision 1: <read>, without/with dryRun` (generated at line 1062, assertion at line 1080); six RED on 7254a0d0, where the sweep throws and returns no row: block E1b. The class table below lists each read | pass (block E9) |
| hygiene | Linux run at 2f5667ef: block E7. Full check at 2f5667ef: block E8. The two `-U0` diffs (blocks E2 and E6) were read before this R3. Non-goal input forms: rows 2(g) and 2(h), and the test of main `T0-WORKTREE-RECLAIM-2 acceptance 8: a sweep that throws leaves the whole stdout and the exit code of goal cancel`, which passes (blocks E8 and E9). Every new test builds its root under `fx.tmp`; the throws are injected by replacing the `node:fs` function for one path, no ACL is changed | pass |

### R3 decision 1: the reads before and in the handling of one entry
At 7254a0d0 the discovery read each entry with `lstat` in a filter before any row loop, so one throw ended the sweep with no row. The repair moves that read, and the check against the paths git lists, into the per-entry `try` of the directory rows (`src/loop/worktree-reclaim.ts:174-176`), which already held the other reads; no new handler was added. Each read, in the order the sweep makes it:

| Read | On a throw at 2f5667ef | Test |
|---|---|---|
| The listing of the root, `readdirSync(root)` (line 145) | The sweep throws before any row, as any read for all rows does (the worktree list, the goal records with a linked worktree). The root is not an entry of R1; R5 covers an absent root only, and no requirement covers a root that exists and cannot be listed. Reported to the lead, not decided here | none: no requirement |
| The check against the paths git lists (line 175) | It reads nothing at the path first: a listed path whose text equals the entry is left out by text, then `sameDirectory` compares real paths and returns false on its own error. A listed worktree whose `lstat` and real path throw gets no directory row, and its worktree row is the one the base gives | `the lstat and the real path of the linked worktree throw EACCES`, both modes; RED on 7254a0d0 |
| The `lstat` of each entry, which tells a directory from a link or a file (line 176) | That entry's `failed` row, reason the error's message; the sibling and the linked worktree keep their rows | `the lstat of the directory throws EACCES`, both modes; RED on 7254a0d0 |
| The registry lookup for the name, `cards.get` | A `Map` lookup, which cannot throw for one entry. The registry is loaded once for all rows before them, as on the base for worktrees, and a card file that does not parse is no card, so the row is `no card file for <name>` | none: no input makes it throw for one entry |
| The listing of each directory, `readdirSync(dir)` in `removeLeftover` | That entry's `failed` row (inside the `try` already at 7254a0d0) | `the listing of the directory throws EACCES`, both modes; passes on 7254a0d0 |
| The read that tells the `node_modules` link from a directory, `lstat` of `<dir>/node_modules` | That entry's `failed` row (inside the `try` already) | `the lstat of its node_modules entry throws EACCES`, both modes; passes on 7254a0d0 |
| `unlink` and `rmdir` | That entry's `failed` row | `acceptance 6` |
| A thrown value that is no `Error` | That entry's `failed` row with the value as text; at 7254a0d0 `oneLine(undefined)` threw a `TypeError` out of the catch and the sweep returned no row. An `Error` keeps the reason it had, its message through `oneLine`, as for a failed worktree row | `the listing of the directory throws a value that is no Error`, both modes; RED on 7254a0d0 |

What the repair could newly break, read again: the rows keep their order (the worktree rows first, then one row per entry in the order of the root listing; each R3 decision 1 test asserts the first row is the worktree's); the reason of a `failed` row is the error's message through `oneLine`, unchanged for an `Error`; a non-Error value is now its text. The early return now counts the entries of the root, not the directories: with no linked worktree and only links or files under the root the registry is loaded and the result is `[]`, as G15 shows.

### E1. RED run on the base source (items 1 to 6)
The test file of 3e41dd68 ran on the source of the base (origin/main at 0edba1c0) just before that commit; exit code 1. The TAP output is 1082 lines; the grep prints every result line of this card's tests, the actual-value line of each failed assertion and the count lines. Every RED test failed at its row assertion: 17 with the actual value `[]` (no row) and acceptance 6 with `0 !== 2` (no row). Acceptance 3 and 4 pass.

Command, run at the source of 0edba1c0 with the test file of 3e41dd6861542ebd06154a4c6cb192b5138ce6a0:

```
node --test tests/scenarios/worktree-reclaim.test.ts > red.log 2>&1
grep -E '^# (tests|pass|fail|cancelled|skipped) |^(not )?ok [0-9]+ - T0-RECLAIM-ROOT-FOLDERS|^    (\+ \[\]|0 !== 2)$' red.log
```

Output:

```
not ok 57 - T0-RECLAIM-ROOT-FOLDERS acceptance 1(a) an empty directory of a merged card, without dryRun: a removed row, and the link target stays [R2] [R1]
    + []
not ok 58 - T0-RECLAIM-ROOT-FOLDERS acceptance 1(a) an empty directory of a merged card, with dryRun: a would remove row, and it stays [R2] [R1]
    + []
not ok 59 - T0-RECLAIM-ROOT-FOLDERS acceptance 1(b) a directory of a merged card whose one entry is the node_modules link, without dryRun: a removed row, and the link target stays [R2] [R1]
    + []
not ok 60 - T0-RECLAIM-ROOT-FOLDERS acceptance 1(b) a directory of a merged card whose one entry is the node_modules link, with dryRun: a would remove row, and it stays [R2] [R1]
    + []
not ok 61 - T0-RECLAIM-ROOT-FOLDERS acceptance 2(c) a directory of a merged card with the node_modules link beside a file, without dryRun: a skipped row, and it stays [R3] [R1]
    + []
not ok 62 - T0-RECLAIM-ROOT-FOLDERS acceptance 2(c) a directory of a merged card with the node_modules link beside a file, with dryRun: a skipped row, and it stays [R3] [R1]
    + []
not ok 63 - T0-RECLAIM-ROOT-FOLDERS acceptance 2(d) a directory of a merged card whose node_modules is a real directory holding a file, without dryRun: a skipped row, and it stays [R3] [R1]
    + []
not ok 64 - T0-RECLAIM-ROOT-FOLDERS acceptance 2(d) a directory of a merged card whose node_modules is a real directory holding a file, with dryRun: a skipped row, and it stays [R3] [R1]
    + []
not ok 65 - T0-RECLAIM-ROOT-FOLDERS acceptance 2(e) a directory of a merged card whose one entry is a link named dist, without dryRun: a skipped row, and it stays [R3] [R1]
    + []
not ok 66 - T0-RECLAIM-ROOT-FOLDERS acceptance 2(e) a directory of a merged card whose one entry is a link named dist, with dryRun: a skipped row, and it stays [R3] [R1]
    + []
not ok 67 - T0-RECLAIM-ROOT-FOLDERS acceptance 2(f) an empty directory whose name is the id of no card, without dryRun: a skipped row, and it stays [R3] [R1]
    + []
not ok 68 - T0-RECLAIM-ROOT-FOLDERS acceptance 2(f) an empty directory whose name is the id of no card, with dryRun: a skipped row, and it stays [R3] [R1]
    + []
not ok 69 - T0-RECLAIM-ROOT-FOLDERS acceptance 2(g) an empty directory of a card with status todo, without dryRun: a skipped row, and it stays [R3] [R1]
    + []
not ok 70 - T0-RECLAIM-ROOT-FOLDERS acceptance 2(g) an empty directory of a card with status todo, with dryRun: a skipped row, and it stays [R3] [R1]
    + []
not ok 71 - T0-RECLAIM-ROOT-FOLDERS acceptance 2(h) an empty directory of a card with status todo and a superseded_by line, without dryRun: a skipped row, and it stays [R3] [R1]
    + []
not ok 72 - T0-RECLAIM-ROOT-FOLDERS acceptance 2(h) an empty directory of a card with status todo and a superseded_by line, with dryRun: a skipped row, and it stays [R3] [R1]
    + []
ok 73 - T0-RECLAIM-ROOT-FOLDERS acceptance 3: a link and a file under the root, each named as a merged card, get no row and stay [R4]
ok 74 - T0-RECLAIM-ROOT-FOLDERS acceptance 4: a worktree root that does not exist gives no row and is not created [R5]
not ok 75 - T0-RECLAIM-ROOT-FOLDERS acceptance 5: with no linked worktree a goal record that cannot be read changes no directory row [R6]
    + []
not ok 76 - T0-RECLAIM-ROOT-FOLDERS acceptance 6: an error while one directory is removed is its failed row, and the other directory goes [R7]
    0 !== 2
# tests 76
# pass 57
# fail 18
# cancelled 0
# skipped 1
```

### E1b. RED run of R3 decision 1 on the source of 7254a0d0
The test file of ac665674 ran on the source of 7254a0d0 just before that commit; exit code 1. The TAP output is 618 lines; the grep prints the result line of each R3 decision 1 test, the error line of each failure and the count lines. The three RED cases, six tests, throw out of the sweep, so the test fails on the thrown error and no row is returned: `EACCES` from the `lstat` of the directory or of the listed worktree, and `Cannot read properties of undefined (reading 'trim')` for the value that is no Error. The listing of the directory and the `lstat` of its `node_modules` pass, because those reads were inside the `try` already.

Command, run at the source of 7254a0d0 with the test file of ac665674bb82cafbb3f6fa6d4d61f83d3d68db3b:

```
node --test --test-reporter=tap tests/scenarios/worktree-reclaim.test.ts > red2.log 2>&1
grep -E "^# (tests|pass|fail|cancelled|skipped) |^(not )?ok [0-9]+ - T0-RECLAIM-ROOT-FOLDERS R3|^  error: " red2.log
```

Output:

```
not ok 77 - T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of the directory throws EACCES, without dryRun: the sibling and the linked worktree keep their rows [R7] [R4]
  error: "EACCES: permission denied, lstat 'C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-KnNPEW\\wt\\T0-DENIED'"
not ok 78 - T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of the directory throws EACCES, with dryRun: the sibling and the linked worktree keep their rows [R7] [R4]
  error: "EACCES: permission denied, lstat 'C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-48mcRa\\wt\\T0-DENIED'"
ok 79 - T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws EACCES, without dryRun: the sibling and the linked worktree keep their rows [R7] [R4]
ok 80 - T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws EACCES, with dryRun: the sibling and the linked worktree keep their rows [R7] [R4]
ok 81 - T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of its node_modules entry throws EACCES, without dryRun: the sibling and the linked worktree keep their rows [R7] [R4]
ok 82 - T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of its node_modules entry throws EACCES, with dryRun: the sibling and the linked worktree keep their rows [R7] [R4]
not ok 83 - T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws a value that is no Error, without dryRun: the sibling and the linked worktree keep their rows [R7] [R4]
  error: "Cannot read properties of undefined (reading 'trim')"
not ok 84 - T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws a value that is no Error, with dryRun: the sibling and the linked worktree keep their rows [R7] [R4]
  error: "Cannot read properties of undefined (reading 'trim')"
not ok 85 - T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, without dryRun: the sibling and the linked worktree keep their rows [R7] [R4]
  error: "EACCES: permission denied, lstat 'C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-moKve6\\wt\\T0-FINISHED'"
not ok 86 - T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, with dryRun: the sibling and the linked worktree keep their rows [R7] [R4]
  error: "EACCES: permission denied, lstat 'C:\\Users\\Admin\\AppData\\Local\\Temp\\aidlc-scn-PVfs6W\\wt\\T0-FINISHED'"
# tests 86
# pass 79
# fail 6
# cancelled 0
# skipped 1
```

### E2. Existing lines of the test file (item 7)
Command, run at 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40:

```
git diff origin/main...2f5667ef -U0 -- tests/scenarios/worktree-reclaim.test.ts
```

Output:

```
diff --git a/tests/scenarios/worktree-reclaim.test.ts b/tests/scenarios/worktree-reclaim.test.ts
index 44c6b508..cb3fde48 100644
--- a/tests/scenarios/worktree-reclaim.test.ts
+++ b/tests/scenarios/worktree-reclaim.test.ts
@@ -4,0 +5,2 @@ import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSy
+import fs from 'node:fs';
+import { syncBuiltinESMExports } from 'node:module';
@@ -898,0 +901,187 @@ test('T0-RECLAIM-LEFTOVER-DIR acceptance 3: a removal that exits 255 is a failed
+
+// T0-RECLAIM-ROOT-FOLDERS (issue 661): the sweep also gives a row to each directory directly under the worktree root at which
+// git lists no worktree, and removes the one of a merged card when it is empty or holds only the `node_modules` link.
+
+const MERGED = 'merged, no worktree listed';
+const HELD = 'not empty and not only a node_modules link';
+
+/** A directory under the root: the test name, the directory's name, its card (none, a status, or todo and superseded), what it holds, and the reason of a skipped row (none: it goes). */
+const rootRows: Array<[string, string, 'merged' | 'todo' | 'superseded' | undefined, (fx: Fixture, dir: string) => void, string | undefined]> = [
+  ['1(a) an empty directory of a merged card', CARD, 'merged', () => undefined, undefined],
+  ['1(b) a directory of a merged card whose one entry is the node_modules link', CARD, 'merged', (fx, dir) => link(linkTarget(fx), path.join(dir, 'node_modules')), undefined],
+  ['2(c) a directory of a merged card with the node_modules link beside a file', CARD, 'merged', (fx, dir) => {
+    link(linkTarget(fx), path.join(dir, 'node_modules'));
+    writeFileSync(path.join(dir, 'left.txt'), 'left\n');
+  }, HELD],
+  ['2(d) a directory of a merged card whose node_modules is a real directory holding a file', CARD, 'merged', (_fx, dir) => {
+    mkdirSync(path.join(dir, 'node_modules'));
+    writeFileSync(path.join(dir, 'node_modules', 'left.txt'), 'left\n');
+  }, HELD],
+  ['2(e) a directory of a merged card whose one entry is a link named dist', CARD, 'merged', (fx, dir) => link(linkTarget(fx), path.join(dir, 'dist')), HELD],
+  ['2(f) an empty directory whose name is the id of no card', 'T0-NO-CARD', undefined, () => undefined, 'no card file for T0-NO-CARD'],
+  ['2(g) an empty directory of a card with status todo', CARD, 'todo', () => undefined, `card ${CARD} is todo, not merged`],
+  ['2(h) an empty directory of a card with status todo and a superseded_by line', CARD, 'superseded', () => undefined, `card ${CARD} is todo, not merged`],
+];
+
+for (const [name, id, card, fill, skip] of rootRows) {
+  for (const dryRun of [false, true]) {
+    test(`T0-RECLAIM-ROOT-FOLDERS acceptance ${name}, ${dryRun ? 'with' : 'without'} dryRun: ${skip ? 'a skipped row, and it stays [R3]' : dryRun ? 'a would remove row, and it stays [R2]' : 'a removed row, and the link target stays [R2]'} [R1]`, () => {
+      const fx = makeFixture();
+      try {
+        repository(fx, []);
+        if (card) writeCard(fx, { id, title: 'closed', status: card === 'merged' ? 'merged' : 'todo' });
+        if (card === 'superseded') supersede(fx);
+        const dir = path.join(rootOf(fx), id);
+        mkdirSync(dir);
+        fill(fx, dir);
+        const target = linkTarget(fx);
+        const before = [dir, target].map(record);
+        const action = skip ? 'skipped' : dryRun ? 'would remove' : 'removed';
+        assert.deepEqual(sweepWorktrees(deps(fx), { dryRun }), [{ cardId: id, path: dir, action, reason: skip ?? MERGED }]);
+        if (action === 'removed') {
+          assert.equal(lstatSync(dir, { throwIfNoEntry: false }), undefined);
+          assert.deepEqual(record(target), before[1]);
+        } else assert.deepEqual([dir, target].map(record), before);
+      } finally {
+        fx.cleanup();
+      }
+    });
+  }
+}
+
+test('T0-RECLAIM-ROOT-FOLDERS acceptance 3: a link and a file under the root, each named as a merged card, get no row and stay [R4]', () => {
+  const fx = makeFixture();
+  try {
+    repository(fx, []);
+    for (const id of [CARD, NEXT]) writeCard(fx, { id, title: 'closed', status: 'merged' });
+    const inner = path.join(fx.tmp, 'inner');
+    mkdirSync(inner);
+    const target = linkTarget(fx);
+    link(target, path.join(inner, 'node_modules'));
+    link(inner, path.join(rootOf(fx), CARD));
+    writeFileSync(path.join(rootOf(fx), NEXT), 'a file\n');
+    const kept = [rootOf(fx), inner, target];
+    const before = kept.map(record);
+    assert.deepEqual(sweepWorktrees(deps(fx)), []);
+    assert.deepEqual(kept.map(record), before);
+  } finally {
+    fx.cleanup();
+  }
+});
+
+test('T0-RECLAIM-ROOT-FOLDERS acceptance 4: a worktree root that does not exist gives no row and is not created [R5]', () => {
+  const fx = makeFixture();
+  try {
+    repository(fx, []);
+    const absent = path.join(fx.tmp, 'no-root');
+    assert.deepEqual(sweepWorktrees(deps(fx, [], { config: { ...fx.config, shipPath: 'github', worktreeRoot: absent } })), []);
+    assert.equal(existsSync(absent), false);
+  } finally {
+    fx.cleanup();
+  }
+});
+
+test('T0-RECLAIM-ROOT-FOLDERS acceptance 5: with no linked worktree a goal record that cannot be read changes no directory row [R6]', () => {
+  const fx = makeFixture();
+  try {
+    repository(fx, []);
+    writeCard(fx, { id: CARD, title: 'closed', status: 'merged' });
+    writeFileSync(path.join(fx.paths.goals, 'g-broken.json'), '{');
+    const dir = path.join(rootOf(fx), CARD);
+    mkdirSync(dir);
+    assert.deepEqual(sweepWorktrees(deps(fx)), [{ cardId: CARD, path: dir, action: 'removed', reason: MERGED }]);
+  } finally {
+    fx.cleanup();
+  }
+});
+
+test('T0-RECLAIM-ROOT-FOLDERS acceptance 6: an error while one directory is removed is its failed row, and the other directory goes [R7]', () => {
+  const fx = makeFixture();
+  const real = fs.rmdirSync;
+  try {
+    repository(fx, []);
+    for (const id of [CARD, NEXT]) writeCard(fx, { id, title: 'closed', status: 'merged' });
+    const [busy, free] = [path.join(rootOf(fx), CARD), path.join(rootOf(fx), NEXT)];
+    mkdirSync(busy);
+    mkdirSync(free);
+    (fs as unknown as Record<string, unknown>)['rmdirSync'] = ((dir: fs.PathLike, ...rest: unknown[]) => {
+      if (String(dir) === busy) throw new Error('EBUSY: resource busy or locked');
+      return (real as unknown as (...a: unknown[]) => unknown)(dir, ...rest);
+    }) as typeof fs.rmdirSync;
+    syncBuiltinESMExports();
+    const rows = sweepWorktrees(deps(fx));
+    assert.equal(rows.length, 2);
+    assert.deepEqual(only(rows, CARD), { cardId: CARD, path: busy, action: 'failed', reason: 'EBUSY: resource busy or locked' });
+    assert.deepEqual(only(rows, NEXT), { cardId: NEXT, path: free, action: 'removed', reason: MERGED });
+  } finally {
+    (fs as unknown as Record<string, unknown>)['rmdirSync'] = real;
+    syncBuiltinESMExports();
+    fx.cleanup();
+  }
+});
+
+// T0-RECLAIM-ROOT-FOLDERS R3 decision 1: a read of one entry under the root that throws is that entry's row, and the sweep goes on.
+
+const DENIED = 'T0-DENIED';
+
+/** Runs `body` while each of `sites` throws `thrown` for the path `at` and passes every other call to the real function. */
+function throwingAt(at: string, thrown: unknown, sites: Array<[Record<string, unknown>, string]>, body: () => void): void {
+  const real = sites.map(([owner, key]) => owner[key] as (...a: unknown[]) => unknown);
+  try {
+    sites.forEach(([owner, key], i) => {
+      owner[key] = (p: unknown, ...rest: unknown[]) => {
+        if (String(p) === at) throw thrown;
+        return real[i]!(p, ...rest);
+      };
+    });
+    syncBuiltinESMExports();
+    body();
+  } finally {
+    sites.forEach(([owner, key], i) => (owner[key] = real[i]));
+    syncBuiltinESMExports();
+  }
+}
+
+const fsSite = (key: string): [Record<string, unknown>, string] => [fs as unknown as Record<string, unknown>, key];
+const eacces = (call: string, at: string) => Object.assign(new Error(`EACCES: permission denied, ${call} '${at}'`), { code: 'EACCES' });
+
+/** The read that throws: the path it throws at, the sites, the value thrown, and the reason of the denied directory's failed row (none: the read is of the worktree, and the directory goes). */
+const deniedReads: Array<[string, (child: string, wt: string) => { at: string; sites: Array<[Record<string, unknown>, string]>; thrown: unknown; reason?: string }]> = [
+  ['the lstat of the directory throws EACCES', (child) => ({ at: child, sites: [fsSite('lstatSync')], thrown: eacces('lstat', child), reason: `EACCES: permission denied, lstat '${child}'` })],
+  ['the listing of the directory throws EACCES', (child) => ({ at: child, sites: [fsSite('readdirSync')], thrown: eacces('scandir', child), reason: `EACCES: permission denied, scandir '${child}'` })],
+  ['the lstat of its node_modules entry throws EACCES', (child) => {
+    const at = path.join(child, 'node_modules');
+    return { at, sites: [fsSite('lstatSync')], thrown: eacces('lstat', at), reason: `EACCES: permission denied, lstat '${at}'` };
+  }],
+  ['the listing of the directory throws a value that is no Error', (child) => ({ at: child, sites: [fsSite('readdirSync')], thrown: 'EACCES as a string', reason: 'EACCES as a string' })],
+  ['the lstat and the real path of the linked worktree throw EACCES', (_child, wt) => ({ at: wt, sites: [fsSite('lstatSync'), [fs.realpathSync as unknown as Record<string, unknown>, 'native']], thrown: eacces('lstat', wt) })],
+];
+
+for (const [name, arrange] of deniedReads) {
+  for (const dryRun of [false, true]) {
+    test(`T0-RECLAIM-ROOT-FOLDERS R3 decision 1: ${name}, ${dryRun ? 'with' : 'without'} dryRun: the sibling and the linked worktree keep their rows [R7] [R4]`, () => {
+      const fx = makeFixture();
+      try {
+        const goalId = ended(fx, CARD, 'cancelled');
+        for (const id of [DENIED, NEXT]) writeCard(fx, { id, title: 'closed', status: 'merged' });
+        repository(fx);
+        const wt = linked(fx);
+        const [child, sibling] = [path.join(rootOf(fx), DENIED), path.join(rootOf(fx), NEXT)];
+        mkdirSync(child);
+        link(linkTarget(fx), path.join(child, 'node_modules'));
+        mkdirSync(sibling);
+        const { at, sites, thrown, reason } = arrange(child, wt);
+        let rows: ReclaimRow[] = [];
+        throwingAt(at, thrown, sites, () => (rows = sweepWorktrees(deps(fx), { dryRun })));
+        const worktreeRow: ReclaimRow = reason === undefined ? { cardId: CARD, path: wt, action: 'skipped', reason: `not a card worktree at ${rootOf(fx)}` } : { cardId: CARD, path: wt, action: dryRun ? 'would remove' : 'removed', reason: `goal ${goalId} was cancelled` };
+        const goes = { action: dryRun ? 'would remove' as const : 'removed' as const, reason: MERGED };
+        const expected: ReclaimRow[] = [worktreeRow, { cardId: DENIED, path: child, ...(reason === undefined ? goes : { action: 'failed' as const, reason }) }, { cardId: NEXT, path: sibling, ...goes }];
+        const byPath = (list: ReclaimRow[]) => [...list].sort((a, b) => a.path.localeCompare(b.path));
+        assert.deepEqual(byPath(rows), byPath(expected));
+        assert.equal(rows[0]?.cardId, CARD, 'the worktree rows come first, as on the base');
+      } finally {
+        fx.cleanup();
+      }
+    });
+  }
+}
```

### E3. Files changed (item 8)
Command, run at 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40:

```
git diff origin/main...2f5667ef --stat -- tests/
```

Output:

```
 tests/scenarios/worktree-reclaim.test.ts | 189 +++++++++++++++++++++++++++++++
 1 file changed, 189 insertions(+)
```

All files, for the line counts (this card file is in it with its attempt-1 content):

Command, run at 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40:

```
git diff origin/main...2f5667ef --stat
```

Output:

```
 changelog.d/T0-RECLAIM-ROOT-FOLDERS.md   |   1 +
 docs/OPERATIONS.md                       |   2 +-
 specs/tasks/T0-RECLAIM-ROOT-FOLDERS.md   | 488 +++++++++++++++++++++++++++++++
 src/loop/worktree-reclaim.ts             |  42 ++-
 tests/scenarios/worktree-reclaim.test.ts | 189 ++++++++++++
 5 files changed, 711 insertions(+), 11 deletions(-)
```

### E4. Guard sweep (item 9 and R3 decision 1)
The script loosens each guard alone in `src/loop/worktree-reclaim.ts`, runs `node --test --test-reporter=tap tests/scenarios/worktree-reclaim.test.ts`, prints the failing test names cut to 120 characters, and restores the file from a copy; `git status --short` at the end shows only this card file, which was being edited then, so the source is restored. Item 9 maps: G1 and G2 fail item 3; G3 fails the nine tests of acceptance 3 of T0-WORKTREE-RECLAIM-2 and six R3 decision 1 tests; G4 fails 2(f); G5 fails 2(g) and 2(h); G6 fails 2(c), 2(d) and 2(e); G7 to G10 fail the dryRun tests of 1(a) and 1(b); G11 fails item 4; G12 fails item 5; G13 fails item 6 and the eight R3 decision 1 tests of a read of the directory. G14 narrows the early return to linked worktrees and fails the new tests. G15, the early return dropped, is `equivalent:` with no entry under the root and no linked worktree both `rows` and `leftovers` are empty, so the sweep returns `[]` either way; the only difference is that the card registry is loaded and the default lease and operation stores are built, and none of these writes a file or changes a row. The guards of the repair: G16 (`lstat` before the listed check) and G17 (the text comparison dropped) fail the listed-worktree tests of R3 decision 1; G18 (a thrown value read as an `Error`) fails the non-Error tests; G19 (the `lstat` of each entry back before the rows, as on 7254a0d0) fails the `lstat` tests.

Command, run at 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40:

```
bash guard-sweep3.sh > guard-sweep3.out 2>&1; cat guard-sweep3.out
```

Output:

```
at 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40
G1 a link or a file under the root taken as a directory (lstat test dropped)
  exit=1 # pass 84 # fail 1 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 3: a link and a file under the root, each named as a merged card, get no row and stay
G2 a link under the root followed (lstat of the real path)
  exit=1 # pass 84 # fail 1 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 3: a link and a file under the root, each named as a merged card, get no row and stay
G3 a path git lists not left out
  exit=1 # pass 70 # fail 15 
    FAIL: T0-WORKTREE-RECLAIM-2 acceptance 3: a goal that is not terminal is skipped and stays [R1] [R2]
    FAIL: T0-WORKTREE-RECLAIM-2 acceptance 3: an older goal that is not terminal is skipped and stays [R1] [R2]
    FAIL: T0-WORKTREE-RECLAIM-2 acceptance 3: a live goal that projects the card and holds no run of it yet is skipped and stays [
    FAIL: T0-WORKTREE-RECLAIM-2 acceptance 3: a live goal that holds a run of a card it no longer projects is skipped and stays [R
    FAIL: T0-WORKTREE-RECLAIM-2 acceptance 3: a card stopped for a ruling is skipped and stays [R1] [R2]
    FAIL: T0-WORKTREE-RECLAIM-2 acceptance 3: a newer goal that stopped for a ruling before its run, after an older cancel is skip
    FAIL: T0-WORKTREE-RECLAIM-2 acceptance 3: no card file is skipped and stays [R1] [R2]
    FAIL: T0-WORKTREE-RECLAIM-2 acceptance 3: no run is skipped and stays [R1] [R2]
    FAIL: T0-WORKTREE-RECLAIM-2 acceptance 3: a detached worktree is not a card worktree, and stays [R1] [R2]
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of the directory throws EACCES, with dryRun: the sibling and the linked
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws EACCES, with dryRun: the sibling and the link
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of its node_modules entry throws EACCES, with dryRun: the sibling and t
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws a value that is no Error, with dryRun: the si
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, without dryRun: 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, with dryRun: the
G4 a directory with no card taken as merged
  exit=1 # pass 83 # fail 2 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(f) an empty directory whose name is the id of no card, without dryRun: a skipped ro
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(f) an empty directory whose name is the id of no card, with dryRun: a skipped row, 
G5 the status test dropped
  exit=1 # pass 81 # fail 4 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(g) an empty directory of a card with status todo, without dryRun: a skipped row, an
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(g) an empty directory of a card with status todo, with dryRun: a skipped row, and i
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(h) an empty directory of a card with status todo and a superseded_by line, without 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(h) an empty directory of a card with status todo and a superseded_by line, with dry
G6 the content test dropped
  exit=1 # pass 79 # fail 6 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(c) a directory of a merged card with the node_modules link beside a file, without d
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(c) a directory of a merged card with the node_modules link beside a file, with dryR
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(d) a directory of a merged card whose node_modules is a real directory holding a fi
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(d) a directory of a merged card whose node_modules is a real directory holding a fi
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(e) a directory of a merged card whose one entry is a link named dist, without dryRu
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(e) a directory of a merged card whose one entry is a link named dist, with dryRun: 
G7 dryRun ignored by the removal (argument dropped)
  exit=1 # pass 83 # fail 2 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 1(a) an empty directory of a merged card, with dryRun: a would remove row, and it sta
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 1(b) a directory of a merged card whose one entry is the node_modules link, with dryR
G8 removeLeftover: dryRun ignored by the unlink
  exit=1 # pass 84 # fail 1 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 1(b) a directory of a merged card whose one entry is the node_modules link, with dryR
G9 removeLeftover: dryRun ignored by the rmdir
  exit=1 # pass 82 # fail 3 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 1(a) an empty directory of a merged card, with dryRun: a would remove row, and it sta
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 1(b) a directory of a merged card whose one entry is the node_modules link, with dryR
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, with dryRun: the
G10 the would remove action dropped
  exit=1 # pass 78 # fail 7 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 1(a) an empty directory of a merged card, with dryRun: a would remove row, and it sta
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 1(b) a directory of a merged card whose one entry is the node_modules link, with dryR
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of the directory throws EACCES, with dryRun: the sibling and the linked
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws EACCES, with dryRun: the sibling and the link
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of its node_modules entry throws EACCES, with dryRun: the sibling and t
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws a value that is no Error, with dryRun: the si
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, with dryRun: the
G11 an absent root listed
  exit=1 # pass 84 # fail 1 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 4: a worktree root that does not exist gives no row and is not created [R5]
G12 the goal records read with no linked worktree
  exit=1 # pass 84 # fail 1 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 5: with no linked worktree a goal record that cannot be read changes no directory row
G13 the catch of one directory made to throw again
  exit=1 # pass 76 # fail 9 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 6: an error while one directory is removed is its failed row, and the other directory
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of the directory throws EACCES, without dryRun: the sibling and the lin
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of the directory throws EACCES, with dryRun: the sibling and the linked
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws EACCES, without dryRun: the sibling and the l
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws EACCES, with dryRun: the sibling and the link
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of its node_modules entry throws EACCES, without dryRun: the sibling an
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of its node_modules entry throws EACCES, with dryRun: the sibling and t
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws a value that is no Error, without dryRun: the
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws a value that is no Error, with dryRun: the si
G14 the early return narrowed back to linked worktrees only
  exit=1 # pass 67 # fail 18 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 1(a) an empty directory of a merged card, without dryRun: a removed row, and the link
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 1(a) an empty directory of a merged card, with dryRun: a would remove row, and it sta
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 1(b) a directory of a merged card whose one entry is the node_modules link, without d
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 1(b) a directory of a merged card whose one entry is the node_modules link, with dryR
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(c) a directory of a merged card with the node_modules link beside a file, without d
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(c) a directory of a merged card with the node_modules link beside a file, with dryR
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(d) a directory of a merged card whose node_modules is a real directory holding a fi
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(d) a directory of a merged card whose node_modules is a real directory holding a fi
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(e) a directory of a merged card whose one entry is a link named dist, without dryRu
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(e) a directory of a merged card whose one entry is a link named dist, with dryRun: 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(f) an empty directory whose name is the id of no card, without dryRun: a skipped ro
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(f) an empty directory whose name is the id of no card, with dryRun: a skipped row, 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(g) an empty directory of a card with status todo, without dryRun: a skipped row, an
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(g) an empty directory of a card with status todo, with dryRun: a skipped row, and i
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(h) an empty directory of a card with status todo and a superseded_by line, without 
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 2(h) an empty directory of a card with status todo and a superseded_by line, with dry
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 5: with no linked worktree a goal record that cannot be read changes no directory row
    FAIL: T0-RECLAIM-ROOT-FOLDERS acceptance 6: an error while one directory is removed is its failed row, and the other directory
G15 the early return dropped
  exit=0 # pass 85 # fail 0 
G16 (repair) the lstat read before the listed check
  exit=1 # pass 83 # fail 2 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, without dryRun: 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, with dryRun: the
G17 (repair) the text comparison of a listed path dropped
  exit=1 # pass 83 # fail 2 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, without dryRun: 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, with dryRun: the
G18 (repair) a thrown value that is no Error read as an Error
  exit=1 # pass 83 # fail 2 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws a value that is no Error, without dryRun: the
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the listing of the directory throws a value that is no Error, with dryRun: the si
G19 (repair) the lstat of each entry moved back before the rows, as on 7254a0d0
  exit=1 # pass 81 # fail 4 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of the directory throws EACCES, without dryRun: the sibling and the lin
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat of the directory throws EACCES, with dryRun: the sibling and the linked
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, without dryRun: 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, with dryRun: the
 M specs/tasks/T0-RECLAIM-ROOT-FOLDERS.md
```

### E5. No recursive or forced removal (item 9)
The grep exited 1: no line of the source diff matches.

Command, run at 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40:

```
git diff origin/main...2f5667ef -- src | grep -n -E 'rmSync|recursive|--force'; echo "grep exit=$?"
```

Output:

```
grep exit=1
```

### E6. The docs paragraph (item 10)
Command, run at 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40:

```
git diff origin/main...2f5667ef -U0 -- docs/OPERATIONS.md
```

Output:

```
diff --git a/docs/OPERATIONS.md b/docs/OPERATIONS.md
index b61ebbdd..15420a28 100644
--- a/docs/OPERATIONS.md
+++ b/docs/OPERATIONS.md
@@ -867 +867 @@ Failures and recovery: a failed list or label call leaves nothing stored, and th
-Worktree sweep (card T0-WORKTREE-RECLAIM-2): `aidlc worktree reclaim` removes the clean worktrees of merged, superseded and cancelled cards, and `card close --cleanup`, `card close --all` and `goal cancel` run it; the branch stays and `.review/` goes to the evidence tree. A worktree goes when every goal that projects its card or holds a run of it is terminal and the card is merged, superseded or in a cancelled goal; a card stopped for a ruling stays. A worktree also stays while another session holds a live lease on the card, while it has an unresolved operation, while it is locked, with a modified or untracked file, with a `.review` that is not a directory, a committed link included, or with an ignored path other than `.review/`, `node_modules/` and `dist/`, because `git worktree remove` deletes ignored files without asking; the row names what held it, and a person removes or keeps those files. After a `git worktree remove` that exited 0 (card T0-RECLAIM-LEFTOVER-DIR), the sweep removes the directory git left at the path when that directory is itself no link, git lists no worktree there, and it is empty or holds only a `node_modules` symbolic link or junction; it removes that link without following it, so the link target stays, then removes the directory, and the row is `removed`; any other path still there, such as a file, a link, a directory with other content or a directory where git lists a worktree, stays as it is and gives a `failed` row whose reason names the path. `--dry-run` reports the rows and changes nothing. A failure on one worktree is a `failed` row, the sweep goes on and the command exits nonzero; inside `card close`, which sweeps whether it succeeded or not, and `goal cancel`, its rows go to stderr and leave their stdout, error and exit code alone. The dry-run ship path runs no sweep. Limit: no lock spans the check and the removal, so a `goal resume` and `card next` in another session in that window can lose a clean worktree, and `card next` then starts it again on the branch.
+Worktree sweep (card T0-WORKTREE-RECLAIM-2): `aidlc worktree reclaim` removes the clean worktrees of merged, superseded and cancelled cards, and `card close --cleanup`, `card close --all` and `goal cancel` run it; the branch stays and `.review/` goes to the evidence tree. A worktree goes when every goal that projects its card or holds a run of it is terminal and the card is merged, superseded or in a cancelled goal; a card stopped for a ruling stays. A worktree also stays while another session holds a live lease on the card, while it has an unresolved operation, while it is locked, with a modified or untracked file, with a `.review` that is not a directory, a committed link included, or with an ignored path other than `.review/`, `node_modules/` and `dist/`, because `git worktree remove` deletes ignored files without asking; the row names what held it, and a person removes or keeps those files. After a `git worktree remove` that exited 0 (card T0-RECLAIM-LEFTOVER-DIR), the sweep removes the directory git left at the path when that directory is itself no link, git lists no worktree there, and it is empty or holds only a `node_modules` symbolic link or junction; it removes that link without following it, so the link target stays, then removes the directory, and the row is `removed`; any other path still there, such as a file, a link, a directory with other content or a directory where git lists a worktree, stays as it is and gives a `failed` row whose reason names the path. The sweep (card T0-RECLAIM-ROOT-FOLDERS) also gives a row to each directory directly under the worktree root, itself no link, at which git lists no worktree, also when no worktree is linked; such a directory named as a card with status `merged` that is empty or holds only a `node_modules` symbolic link or junction is removed, the link itself and never its target, and the row is `removed`, or `would remove` with nothing removed under `--dry-run`; any other such directory stays as it is and gets a `skipped` row with the reason `no card file for <name>`, `card <name> is <status>, not merged` or `not empty and not only a node_modules link`; a link or a file under the root gets no row. `--dry-run` reports the rows and changes nothing. A failure on one worktree is a `failed` row, the sweep goes on and the command exits nonzero; inside `card close`, which sweeps whether it succeeded or not, and `goal cancel`, its rows go to stderr and leave their stdout, error and exit code alone. The dry-run ship path runs no sweep. Limit: no lock spans the check and the removal, so a `goal resume` and `card next` in another session in that window can lose a clean worktree, and `card next` then starts it again on the branch.
```

### E7. Linux run (card hygiene)
Ubuntu 24.04.2 LTS in WSL, Node 24.3.0, git 2.43.0, fixtures in the Linux `/tmp`. These are not the versions CI runs: CI uses its own Linux image, Node version and git version. The script runs `~/.nvm/versions/node/v24.3.0/bin/node --test --test-reporter=tap tests/scenarios/worktree-reclaim.test.ts` in `/mnt/d/wt/AIDLC/T0-RECLAIM-ROOT-FOLDERS` and prints the versions, the exit code, the count lines and the number of this card's tests that pass. The commit comes from `git rev-parse HEAD` on the Windows side in the same shell call, because `git rev-parse` fails inside WSL on this worktree. The working tree then differed from 2f5667ef only in this card file.

Command, run at 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40:

```
git rev-parse HEAD && MSYS_NO_PATHCONV=1 wsl -e bash /mnt/c/Users/Admin/AppData/Local/Temp/claude/ba6303180ca8049b/305c8439-9d28-4f54-a681-aa785991826a/scratchpad/T0-RECLAIM-ROOT-FOLDERS/wsl-run-661.sh; echo wsl-exit=$?
```

Output:

```
2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40
node v24.3.0, git version 2.43.0, tmp /tmp, PRETTY_NAME="Ubuntu 24.04.2 LTS"
exit=0
# tests 86 # pass 86 # fail 0 # cancelled 0 # skipped 0 
T0-RECLAIM-ROOT-FOLDERS ok: 30
wsl-exit=0
```

### E8. Full check (card hygiene)
The output of `npm run check` is 5577 lines (sha256 9363ce29466a35a82ce30860c60054793c1bbba2cb66aaa587141b9d90d41410); the command exited 0, and the grep prints its count lines. Windows 11, Node v22.23.1, git 2.56.1.windows.1.

Command, run at 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40, the card file not yet committed (exit code 0):

```
npm run check > check2.log 2>&1; echo "check exit=$?"
grep -E '^ℹ (tests|pass|fail|cancelled|skipped|todo) ' check2.log
```

Output:

```
ℹ tests 4794
ℹ pass 4755
ℹ fail 0
ℹ cancelled 0
ℹ skipped 39
ℹ todo 0
```

### E9. DoD (items 1 to 6, 8, 10 and 11, and R3 decision 1)
The `dod_command` ran at b2332b10, whose source, test, docs and changelog files are those of 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40; the commit after it changes only this card file. It exited 0 and the typecheck printed no error. The grep prints the count lines of its two test arms, `check:tree` first; the second arm holds the 86 tests of `tests/scenarios/worktree-reclaim.test.ts` (1 skipped, as on main) and the tests of `card-close-cleanup`, `cli-inprocess` and `changelog-fragments`.

Command, run at b2332b101b0d9cd3c33a3abd835b6714e74d3a9b (exit code 0):

```
(npm run typecheck && npm run check:tree && node --test tests/scenarios/worktree-reclaim.test.ts tests/scenarios/card-close-cleanup.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts) > dod.log 2>&1; echo "dod exit=$?"
grep -E '^# (tests|pass|fail|cancelled|skipped) ' dod.log
```

Output:

```
# tests 102
# pass 102
# fail 0
# cancelled 0
# skipped 0
# tests 154
# pass 151
# fail 0
# cancelled 0
# skipped 3
```
