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
`sweepWorktrees` lists the root and uses `lstat` to keep only real directories that git lists no worktree at. It compares resolved paths before any read, so a read that throws gives no directory row to a listed worktree that the root names by text. A directory of a merged card that is empty or holds only the `node_modules` link goes, with the row `removed`. Every other directory stays, with a `skipped` row and its reason. A read of one entry that throws gives that entry a `failed` row, and the sweep goes on.

### System impact
`aidlc worktree reclaim`, `card close --cleanup`, `card close --all` and `goal cancel` get the new rows. `--dry-run` gives the row `would remove` and removes nothing. `src/cli/main.ts` and `src/loop/card-runner.ts` do not change.

### Security
The sweep removes the link itself and never follows it, so the link target stays intact. No removal is recursive and no removal is forced.

### Tests and review
Forty-three new tests in `tests/scenarios/worktree-reclaim.test.ts` cover removals, refusals, links, an absent root, a broken goal record and read errors. Ten cover R3 decision 1, a read of one entry that throws. Thirteen cover R3 decision 2, the forms in which a root names a listed worktree. Each added guard was loosened alone, and a test failed for each guard but one equivalent form. The file passes on Windows and on Linux (Ubuntu 24.04 in WSL).

### Risk
Low to medium. The sweep now deletes directories that git does not list. It deletes only an empty directory, or one that holds only the `node_modules` link, of a card with status `merged`.

### Ownership
The loop owns `src/loop/worktree-reclaim.ts`. Card T0-RECLAIM-ROOT-FOLDERS records the change.

### Docs
`docs/OPERATIONS.md` gains one sentence in the worktree sweep paragraph. `changelog.d/T0-RECLAIM-ROOT-FOLDERS.md` records the change.

## Attempt evidence
Attempt 1: 3e41dd6861542ebd06154a4c6cb192b5138ce6a0 (RED tests alone), bb8f7025 (source, docs, changelog), 282f3c9b and 7254a0d0 (card file only). R3 decision 1 blocked candidate 7254a0d0 on finding F1 (class discovery-error-aborts-sweep). Attempt 2: ac665674bb82cafbb3f6fa6d4d61f83d3d68db3b (the RED tests of R3 decision 1 alone, on the source of 7254a0d0), 2f5667ef966b741ac9151c8f1f36b9c3f8b3cc40 (the repair), then ef88d147, b2332b10 and a8406583 (card file only). R3 decision 2 blocked candidate a8406583 on finding F2 (class listed-path-normalization). Attempt 3: c5ac9c33492d53221145b52fe5054fedca0d5f77 (the RED tests of R3 decision 2 alone, on the source of a8406583), 02a5fa111b939ca395ea5c333d91624d22d5a33b (the repair; the source, test, docs and changelog files of the candidate) and the card-file commits after it, which change only this card file. Every diff below is taken at 02a5fa111b939ca395ea5c333d91624d22d5a33b; the card file is in none of the diffs of a single file, so each output stays true at the candidate.

| Item | Proof | Result |
|---|---|---|
| 1 | Four tests `acceptance 1(a)` and `1(b)`, without and with dryRun, each its own test (generated at line 928); RED at 3e41dd68: each fails at the row assertion (line 940) with the actual value `[]`: block E1 | pass (block E9) |
| 2 | Twelve tests `acceptance 2(c)` to `2(h)`, without and with dryRun, each its own test; RED at 3e41dd68 with the actual value `[]`: block E1 | pass (block E9) |
| 3 | Test `acceptance 3` (line 952); passes on the base (block E1) and on the candidate (block E9) | pass |
| 4 | Test `acceptance 4` (line 972); passes on the base (block E1) and on the candidate (block E9) | pass |
| 5 | Test `acceptance 5` (line 984); RED on the base with the actual value `[]` (block E1); G12 of block E4 shows the rule | pass (block E9) |
| 6 | Test `acceptance 6` (line 998); RED on the base at the length assertion, `0 !== 2` (block E1); G13 of block E4 shows the rule | pass (block E9) |
| 7 | Block E2: two hunks and no removed line. `@@ -4,0 +5,2 @@` adds the two import lines `import fs from 'node:fs';` and `import { syncBuiltinESMExports } from 'node:module';`; `@@ -898,0 +901,252 @@` adds the new tests after the last line of the file, the tests of R3 decisions 1 and 2 included. No existing line changed, a whitespace change included, because the diff has no `-` line | reviewer-verified; pass |
| 8 | Block E3 lists only the test file under `tests/`; block E9 holds the DoD counts, in which the 56 tests of the base pass, among them the nine of acceptance 3 and acceptance 10 of T0-WORKTREE-RECLAIM-2, and `card-close-cleanup` and `cli-inprocess` pass | pass |
| 9 | Block E4 (guard sweep at 2f5667ef and, for the guards attempt 3 adds or moves, at 02a5fa11; each change alone, then restored); block E5 (no `rmSync`, `recursive` or `--force` in the source diff) | pass; reviewer-verified |
| 10 | Block E6: one hunk, `@@ -867 +867 @@`, that replaces the one line of the paragraph; attempts 2 and 3 did not change it. The added sentence starts `The sweep (card T0-RECLAIM-ROOT-FOLDERS)` and stands directly before the sentence that ends `reports the rows and changes nothing.`. It states (a) the row for each directory directly under the root, itself no link, at which git lists no worktree, also when no worktree is linked; (b) the removal of the directory of a `merged` card that is empty or holds only a `node_modules` symbolic link or junction, the link itself and never its target, row `removed`, or `would remove` and nothing removed under `--dry-run`; (c) the three reasons of R3 and that the directory stays as it is; (d) no row for a link or a file under the root. `changelog.d/T0-RECLAIM-ROOT-FOLDERS.md` is one line in the README form and states R1, R2 and the three reasons of R3. The pins of `T0-WORKTREE-RECLAIM-2 acceptance 12` (line 764) pass (block E9) | reviewer-verified; pass |
| 11 | `npm run typecheck` and `npm run check:tree`: block E9 | pass |
| R3 decision 1 | Ten tests `R3 decision 1: <read>, without/with dryRun` (generated at line 1062, assertion at line 1080); six RED on 7254a0d0, where the sweep throws and returns no row: block E1b. The class table below lists each read | pass (block E9) |
| R3 decision 2 | Twelve tests `R3 decision 2: <form>, without/with dryRun` and one case-twin test; six RED on a8406583, where the listed worktree got its base row and an extra `failed` directory row: block E1c. The path-form table below lists each form | pass (blocks E7 and E9) |
| hygiene | Linux run at 02a5fa11: block E7. Full check at 02a5fa11: block E8. The two `-U0` diffs (blocks E2 and E6) were read before this R3. Non-goal input forms: rows 2(g) and 2(h), and the test of main `T0-WORKTREE-RECLAIM-2 acceptance 8: a sweep that throws leaves the whole stdout and the exit code of goal cancel`, which passes (blocks E8 and E9). Every new test builds its root under `fx.tmp`; the throws are injected by replacing the `node:fs` function for one path, no ACL is changed | pass |

### R3 decision 1: the reads before and in the handling of one entry
At 7254a0d0 the discovery read each entry with `lstat` in a filter before any row loop, so one throw ended the sweep with no row. The repair moves that read, and the check against the paths git lists, into the per-entry `try` of the directory rows (`src/loop/worktree-reclaim.ts:191-192` at 02a5fa11), which already held the other reads; no new handler was added. Each read, in the order the sweep makes it:

| Read | On a throw at 02a5fa11 | Test |
|---|---|---|
| The listing of the root, `readdirSync(root)` (line 161) | The sweep throws before any row, as any read for all rows does (the worktree list, the goal records with a linked worktree). The root is not an entry of R1; R5 covers an absent root only, and no requirement covers a root that exists and cannot be listed. Reported to the lead, not decided here | none: no requirement |
| The check against the paths git lists (line 191, `listedAt` at line 37) | No read can make it throw; the resolved texts decide first. The path forms are in the R3 decision 2 table below. A listed worktree whose `lstat` and real path throw gets no directory row, and its worktree row is the one the base gives | `the lstat and the real path of the linked worktree throw EACCES`, both modes; RED on 7254a0d0 |
| The `lstat` of each entry, which tells a directory from a link or a file (line 192) | That entry's `failed` row, reason the error's message; the sibling and the linked worktree keep their rows | `the lstat of the directory throws EACCES`, both modes; RED on 7254a0d0 |
| The registry lookup for the name, `cards.get` | A `Map` lookup, which cannot throw for one entry. The registry is loaded once for all rows before them, as on the base for worktrees, and a card file that does not parse is no card, so the row is `no card file for <name>` | none: no input makes it throw for one entry |
| The listing of each directory, `readdirSync(dir)` in `removeLeftover` | That entry's `failed` row (inside the `try` already at 7254a0d0) | `the listing of the directory throws EACCES`, both modes; passes on 7254a0d0 |
| The read that tells the `node_modules` link from a directory, `lstat` of `<dir>/node_modules` | That entry's `failed` row (inside the `try` already) | `the lstat of its node_modules entry throws EACCES`, both modes; passes on 7254a0d0 |
| `unlink` and `rmdir` | That entry's `failed` row | `acceptance 6` |
| A thrown value that is no `Error` | That entry's `failed` row with the value as text; at 7254a0d0 `oneLine(undefined)` threw a `TypeError` out of the catch and the sweep returned no row. An `Error` keeps the reason it had, its message through `oneLine`, as for a failed worktree row | `the listing of the directory throws a value that is no Error`, both modes; RED on 7254a0d0 |

What the repair could newly break, read again: the rows keep their order (the worktree rows first, then one row per entry in the order of the root listing; each R3 decision 1 test asserts the first row is the worktree's); the reason of a `failed` row is the error's message through `oneLine`, unchanged for an `Error`; a non-Error value is now its text. The early return now counts the entries of the root, not the directories: with no linked worktree and only links or files under the root the registry is loaded and the result is `[]`, as G15 shows.

### R3 decision 2: the forms in which the root and git can name one listed worktree
At a8406583 the check was `path.resolve(e.path) === dir || sameDirectory(e.path, dir)`: `dir` is `path.join(root, name)`, which stays relative for a relative root, so the text never matched and the real-path read decided; when that read and the `lstat` threw, the listed worktree got an extra `failed` row. The repair adds `listedAt` (`src/loop/worktree-reclaim.ts:37`). It resolves both paths, then compares them with letter case folded, the rule `GitProbe.findWorktree` uses (`src/probes/git.ts:119`, `path.resolve(expectedPath).toLowerCase() !== entry.path.toLowerCase()`); `GitProbe.worktrees` already resolves each listed path (`src/probes/git.ts:92`). No helper of the file or of `src/probes/` compares two paths that way and returns a boolean, so `listedAt` reuses the rule, not a function. When the folded texts match, a real-path read checks the match, because `sameDirectory` (line 23) notes that a fold joins two directories of a case-sensitive file system; when that read throws, the match stands, so the decision never depends on a read that throws. When the folded texts differ, only the real path can match (`sameDirectory`, which returns false on its own error), and then the `lstat` and its R7 row follow. Each form, tests generated at line 1106, assertion at line 1127:

| Form | How it is handled at 02a5fa11 | Test |
|---|---|---|
| A relative root, `.` | `path.resolve` gives the absolute text git lists; folded match | `the relative root .`, both modes; RED on a8406583 |
| A relative root with a segment, `wt` | as above | `the relative root wt`, both modes; RED on a8406583 |
| A root with a trailing separator, `.` and `..` segments | `path.join` and `path.resolve` remove them; the text matches | `an absolute root with . and .. segments and a trailing separator`, both modes; passes on a8406583 |
| Forward slashes from git or in the root, backslashes from `path.join` | `GitProbe.worktrees` resolves the listed path and `path.resolve` the entry, so both use the separator of the platform | `an absolute root written with forward slashes`, both modes; passes on a8406583 |
| A drive letter or a path in another letter case, on Windows | folded match; the real-path read either confirms it or throws, and the match stands | `an absolute root in lower case, on a file system that folds case`, both modes, Windows only (skipped on Linux, where the lower-case path is another directory); RED on a8406583 |
| Two directories that differ in letter case alone, on a case-sensitive file system | folded match, but the real paths differ, so the unlisted one gets its row (R1) | `on a file system that keeps case, ...`, Linux only (block E7); G23 of block E4 fails it in WSL |
| A root reached through a link (or a Windows short 8.3 name) | the texts differ, so only the real paths match; listed, no directory row. When that real-path read throws, nothing but the file system tells the entry from an unlisted one: the `lstat` follows and gives a `failed` row (R7) if it throws as well, or the R1 to R3 row of the directory it reads. This residual is reported to the lead, not decided here | `a root reached through a link, which only the real path matches`, both modes; passes on a8406583 |

What the repair could newly break, read again: the row order is unchanged (each R3 decision 2 test asserts the worktree row comes first); the worktree rows come from `decide`, which the repair does not touch; `dryRun` changes no decision here; the tests of R3 decision 1 pass unchanged (block E9).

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

### E1c. RED run of R3 decision 2 on the source of a8406583
The test file of c5ac9c33 ran on the source of a8406583 just before that commit; exit code 1. The TAP output is 904 lines; the grep prints the result line of each R3 decision 2 test, each extra row line of a failed assertion and the count lines. The six RED tests (the relative roots `.` and `wt` and the lower-case root, both modes) fail because the listed worktree has an extra `failed` directory row: each failure shows one `+     action: 'failed',` line. The case-twin test is skipped on Windows.

Command, run at the source of a8406583 with the test file of c5ac9c33492d53221145b52fe5054fedca0d5f77:

```
node --test --test-reporter=tap tests/scenarios/worktree-reclaim.test.ts > red3.log 2>&1
grep -E "^# (tests|pass|fail|cancelled|skipped) |^(not )?ok [0-9]+ - T0-RECLAIM-ROOT-FOLDERS R3 decision 2|^    \+     (action|path|reason): " red3.log
```

Output:

```
not ok 87 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root ., without dryRun: the listed worktree has its base row alone [R4]
    +     action: 'failed',
    +     path: 'T0-FINISHED',
    +     reason: "EACCES: permission denied, lstat 'T0-FINISHED'"
not ok 88 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root ., with dryRun: the listed worktree has its base row alone [R4]
    +     action: 'failed',
    +     path: 'T0-FINISHED',
    +     reason: "EACCES: permission denied, lstat 'T0-FINISHED'"
not ok 89 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root wt, without dryRun: the listed worktree has its base row alone [R4]
    +     action: 'failed',
    +     path: 'wt\\T0-FINISHED',
    +     reason: "EACCES: permission denied, lstat 'wt\\T0-FINISHED'"
not ok 90 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root wt, with dryRun: the listed worktree has its base row alone [R4]
    +     action: 'failed',
    +     path: 'wt\\T0-FINISHED',
    +     reason: "EACCES: permission denied, lstat 'wt\\T0-FINISHED'"
ok 91 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root with . and .. segments and a trailing separator, without dryRun: the listed worktree has its base row alone [R4]
ok 92 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root with . and .. segments and a trailing separator, with dryRun: the listed worktree has its base row alone [R4]
ok 93 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root written with forward slashes, without dryRun: the listed worktree has its base row alone [R4]
ok 94 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root written with forward slashes, with dryRun: the listed worktree has its base row alone [R4]
not ok 95 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root in lower case, on a file system that folds case, without dryRun: the listed worktree has its base row alone [R4]
    +     action: 'failed',
    +     path: 'c:\\users\\admin\\appdata\\local\\temp\\aidlc-scn-fw1b0r\\wt\\T0-FINISHED',
    +     reason: "EACCES: permission denied, lstat 'c:\\users\\admin\\appdata\\local\\temp\\aidlc-scn-fw1b0r\\wt\\T0-FINISHED'"
not ok 96 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root in lower case, on a file system that folds case, with dryRun: the listed worktree has its base row alone [R4]
    +     action: 'failed',
    +     path: 'c:\\users\\admin\\appdata\\local\\temp\\aidlc-scn-utd70u\\wt\\T0-FINISHED',
    +     reason: "EACCES: permission denied, lstat 'c:\\users\\admin\\appdata\\local\\temp\\aidlc-scn-utd70u\\wt\\T0-FINISHED'"
ok 97 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: a root reached through a link, which only the real path matches, without dryRun: the listed worktree has its base row alone [R4]
ok 98 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: a root reached through a link, which only the real path matches, with dryRun: the listed worktree has its base row alone [R4]
ok 99 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: on a file system that keeps case, a directory whose name differs from a listed worktree in case alone gets its row [R1] [R4] # SKIP the file system folds case
# tests 99
# pass 91
# fail 6
# cancelled 0
# skipped 2
```

### E2. Existing lines of the test file (item 7)
Command, run at 02a5fa111b939ca395ea5c333d91624d22d5a33b:

```
git diff origin/main...02a5fa11 -U0 -- tests/scenarios/worktree-reclaim.test.ts
```

Output:

```
diff --git a/tests/scenarios/worktree-reclaim.test.ts b/tests/scenarios/worktree-reclaim.test.ts
index 44c6b508..4efb5391 100644
--- a/tests/scenarios/worktree-reclaim.test.ts
+++ b/tests/scenarios/worktree-reclaim.test.ts
@@ -4,0 +5,2 @@ import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSy
+import fs from 'node:fs';
+import { syncBuiltinESMExports } from 'node:module';
@@ -898,0 +901,252 @@ test('T0-RECLAIM-LEFTOVER-DIR acceptance 3: a removal that exits 255 is a failed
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
+
+// T0-RECLAIM-ROOT-FOLDERS R3 decision 2: a worktree git lists gets no directory row in every form the root can name it in.
+
+/**
+ * A form of the worktree root: the configured root, given the fixture's real directory, and whether the lstat and the real
+ * path of the listed worktree throw EACCES in every text the sweep can read them by. `only` names the platforms it runs on.
+ */
+const rootForms: Array<[string, (real: string) => string, boolean, NodeJS.Platform[]?]> = [
+  ['the relative root .', () => '.', true],
+  ['the relative root wt', () => 'wt', true],
+  ['an absolute root with . and .. segments and a trailing separator', (real) => `${path.join(real, 'wt')}${path.sep}..${path.sep}wt${path.sep}.${path.sep}`, true],
+  ['an absolute root written with forward slashes', (real) => path.join(real, 'wt').split(path.sep).join('/'), true],
+  ['an absolute root in lower case, on a file system that folds case', (real) => path.join(real, 'wt').toLowerCase(), true, ['win32']],
+  ['a root reached through a link, which only the real path matches', (real) => path.join(real, 'wtlink'), false],
+];
+
+for (const [name, rootFor, denied, only] of rootForms) {
+  for (const dryRun of [false, true]) {
+    test(`T0-RECLAIM-ROOT-FOLDERS R3 decision 2: ${name}, ${dryRun ? 'with' : 'without'} dryRun: the listed worktree has its base row alone [R4]`, { skip: only && !only.includes(process.platform) ? `runs on ${only.join(', ')}` : false }, () => {
+      const fx = makeFixture();
+      const cwd = process.cwd();
+      try {
+        const goalId = ended(fx, CARD, 'cancelled');
+        repository(fx);
+        const real = realpathSync.native(fx.tmp);
+        const root = rootFor(real);
+        const wt = path.join(root === '.' ? real : path.join(real, 'wt'), CARD);
+        mkdirSync(path.join(real, 'wt'), { recursive: true });
+        if (!denied) link(path.join(real, 'wt'), path.join(real, 'wtlink'));
+        git(fx.tmp, ['worktree', 'add', '-q', wt, CARD]);
+        process.chdir(real);
+        let rows: ReclaimRow[] = [];
+        const sweep = (): void => {
+          rows = sweepWorktrees(deps(fx, [], { config: { ...fx.config, shipPath: 'github', worktreeRoot: root } }), { dryRun });
+        };
+        const texts = [...new Set([wt, path.join(root, CARD), path.resolve(root, CARD)])];
+        const run = texts.reduce((body, at) => () => throwingAt(at, eacces('lstat', at), [fsSite('lstatSync'), [fs.realpathSync as unknown as Record<string, unknown>, 'native']], body), sweep);
+        (denied ? run : sweep)();
+        const base: ReclaimRow = denied ? { cardId: CARD, path: wt, action: 'skipped', reason: `not a card worktree at ${root}` } : { cardId: CARD, path: wt, action: dryRun ? 'would remove' : 'removed', reason: `goal ${goalId} was cancelled` };
+        assert.deepEqual(rows.filter((r) => r.cardId === CARD), [base]);
+        assert.equal(rows[0]?.cardId, CARD, 'the worktree row comes first, as on the base');
+      } finally {
+        process.chdir(cwd);
+        fx.cleanup();
+      }
+    });
+  }
+}
+
+test('T0-RECLAIM-ROOT-FOLDERS R3 decision 2: on a file system that keeps case, a directory whose name differs from a listed worktree in case alone gets its row [R1] [R4]', { skip: process.platform === 'win32' || process.platform === 'darwin' ? 'the file system folds case' : false }, () => {
+  const fx = makeFixture();
+  try {
+    const goalId = ended(fx, CARD, 'cancelled');
+    repository(fx);
+    const wt = linked(fx);
+    const twin = path.join(rootOf(fx), CARD.toLowerCase());
+    mkdirSync(twin);
+    assert.deepEqual(sweepWorktrees(deps(fx), { dryRun: true }), [
+      { cardId: CARD, path: wt, action: 'would remove', reason: `goal ${goalId} was cancelled` },
+      { cardId: CARD.toLowerCase(), path: twin, action: 'skipped', reason: `no card file for ${CARD.toLowerCase()}` },
+    ]);
+  } finally {
+    fx.cleanup();
+  }
+});
```

### E3. Files changed (item 8)
Command, run at 02a5fa111b939ca395ea5c333d91624d22d5a33b:

```
git diff origin/main...02a5fa11 --stat -- tests/
```

Output:

```
 tests/scenarios/worktree-reclaim.test.ts | 254 +++++++++++++++++++++++++++++++
 1 file changed, 254 insertions(+)
```

All files, for the line counts (this card file is in it with its content of attempt 2):

Command, run at 02a5fa111b939ca395ea5c333d91624d22d5a33b:

```
git diff origin/main...02a5fa11 --stat
```

Output:

```
 changelog.d/T0-RECLAIM-ROOT-FOLDERS.md   |   1 +
 docs/OPERATIONS.md                       |   2 +-
 specs/tasks/T0-RECLAIM-ROOT-FOLDERS.md   | 632 +++++++++++++++++++++++++++++++
 src/loop/worktree-reclaim.ts             |  58 ++-
 tests/scenarios/worktree-reclaim.test.ts | 254 +++++++++++++
 5 files changed, 936 insertions(+), 11 deletions(-)
```

### E4. Guard sweep (item 9 and R3 decisions 1 and 2)
The script loosens each guard alone in `src/loop/worktree-reclaim.ts`, runs `node --test --test-reporter=tap tests/scenarios/worktree-reclaim.test.ts`, prints the failing test names cut to 120 characters, and restores the file from a copy; `git status --short` at the end shows only this card file, which was being edited then, so the source is restored. Item 9 maps: G1 and G2 fail item 3; G3 fails the nine tests of acceptance 3 of T0-WORKTREE-RECLAIM-2 and six R3 decision 1 tests; G4 fails 2(f); G5 fails 2(g) and 2(h); G6 fails 2(c), 2(d) and 2(e); G7 to G10 fail the dryRun tests of 1(a) and 1(b); G11 fails item 4; G12 fails item 5; G13 fails item 6 and the eight R3 decision 1 tests of a read of the directory. G14 narrows the early return to linked worktrees and fails the new tests. G15, the early return dropped, is `equivalent:` with no entry under the root and no linked worktree both `rows` and `leftovers` are empty, so the sweep returns `[]` either way; the only difference is that the card registry is loaded and the default lease and operation stores are built, and none of these writes a file or changes a row. The guards of the repair: G16 (`lstat` before the listed check) and G17 (the text comparison dropped) fail the listed-worktree tests of R3 decision 1; G18 (a thrown value read as an `Error`) fails the non-Error tests; G19 (the `lstat` of each entry back before the rows, as on 7254a0d0) fails the `lstat` tests.

The first run is at 2f5667ef. Attempt 3 changed only the listed check of that code (G3 and G16 target it; G17 targeted the text comparison it replaced); the text every other guard mutates is the same at 02a5fa11, and the tests of attempt 3 only add cases. The second run, at 02a5fa11 in a scratch clone of the card worktree (so that the Linux run and the full check could read the worktree at the same time), repeats G3 and G16 on the new check and sweeps the guards of `listedAt`: G20 (case not folded) fails the lower-case root tests; G21 (a folded match whose real path cannot be read taken as no match) fails the relative-root and lower-case tests; G22 (differing texts never matched by real path) fails the link-root test with dryRun; without dryRun the sweep removes the worktree before it reads the entries, so no directory is left to give a row and that test cannot tell G22 apart; G24 (paths compared unresolved) fails the relative-root tests. In the second run G23 printed `MUTATION NOT APPLIED`, because its text also occurs in `sameDirectory`. G23 (a folded match not checked by real path) can only fail on a case-sensitive file system, so its run is the third block: `g23.sh` applies it in the clone with the text of `listedAt` alone, runs the test file in WSL and restores the file; the case-twin test fails.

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

Command, run at 02a5fa111b939ca395ea5c333d91624d22d5a33b:

```
bash guard-sweep4.sh > guard-sweep4.out 2>&1; cat guard-sweep4.out
```

Output:

```
at 02a5fa111b939ca395ea5c333d91624d22d5a33b (clone of the card worktree)
G3 a path git lists not left out
  exit=1 # pass 71 # fail 26 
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
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root ., without dryRun: the listed worktree has its base row alone [
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root ., with dryRun: the listed worktree has its base row alone [R4]
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root wt, without dryRun: the listed worktree has its base row alone 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root wt, with dryRun: the listed worktree has its base row alone [R4
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root with . and .. segments and a trailing separator, without dryRun:
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root with . and .. segments and a trailing separator, with dryRun: th
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root written with forward slashes, without dryRun: the listed worktre
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root written with forward slashes, with dryRun: the listed worktree h
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root in lower case, on a file system that folds case, without dryRun:
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root in lower case, on a file system that folds case, with dryRun: th
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: a root reached through a link, which only the real path matches, with dryRun: the
G16 the lstat read before the listed check
  exit=1 # pass 85 # fail 12 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, without dryRun: 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, with dryRun: the
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root ., without dryRun: the listed worktree has its base row alone [
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root ., with dryRun: the listed worktree has its base row alone [R4]
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root wt, without dryRun: the listed worktree has its base row alone 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root wt, with dryRun: the listed worktree has its base row alone [R4
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root with . and .. segments and a trailing separator, without dryRun:
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root with . and .. segments and a trailing separator, with dryRun: th
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root written with forward slashes, without dryRun: the listed worktre
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root written with forward slashes, with dryRun: the listed worktree h
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root in lower case, on a file system that folds case, without dryRun:
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root in lower case, on a file system that folds case, with dryRun: th
G20 (attempt 3) letter case not folded
  exit=1 # pass 95 # fail 2 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root in lower case, on a file system that folds case, without dryRun:
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root in lower case, on a file system that folds case, with dryRun: th
G21 (attempt 3) a folded match whose real path cannot be read taken as no match
  exit=1 # pass 85 # fail 12 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, without dryRun: 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 1: the lstat and the real path of the linked worktree throw EACCES, with dryRun: the
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root ., without dryRun: the listed worktree has its base row alone [
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root ., with dryRun: the listed worktree has its base row alone [R4]
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root wt, without dryRun: the listed worktree has its base row alone 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root wt, with dryRun: the listed worktree has its base row alone [R4
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root with . and .. segments and a trailing separator, without dryRun:
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root with . and .. segments and a trailing separator, with dryRun: th
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root written with forward slashes, without dryRun: the listed worktre
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root written with forward slashes, with dryRun: the listed worktree h
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root in lower case, on a file system that folds case, without dryRun:
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root in lower case, on a file system that folds case, with dryRun: th
G22 (attempt 3) texts that differ never matched by real path
  exit=1 # pass 96 # fail 1 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: a root reached through a link, which only the real path matches, with dryRun: the
G23 (attempt 3) a folded match not checked by real path: MUTATION NOT APPLIED
G24 (attempt 3) the paths compared unresolved
  exit=1 # pass 93 # fail 4 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root ., without dryRun: the listed worktree has its base row alone [
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root ., with dryRun: the listed worktree has its base row alone [R4]
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root wt, without dryRun: the listed worktree has its base row alone 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: the relative root wt, with dryRun: the listed worktree has its base row alone [R4
```

Command, run at 02a5fa111b939ca395ea5c333d91624d22d5a33b (scratch clone, G23 applied, then restored):

```
bash g23.sh > ev3-g23.txt 2>&1; cat ev3-g23.txt
```

Output:

```
at 02a5fa111b939ca395ea5c333d91624d22d5a33b (clone of the card worktree)
G23 (attempt 3) a folded match not checked by real path, run on Linux
node v24.3.0, git version 2.43.0, PRETTY_NAME="Ubuntu 24.04.2 LTS"
exit=1 # tests 99 # pass 96 # fail 1 # skipped 2 
    FAIL: T0-RECLAIM-ROOT-FOLDERS R3 decision 2: on a file system that keeps case, a directory whose name differs from a listed wo
```

### E5. No recursive or forced removal (item 9)
The grep exited 1: no line of the source diff matches.

Command, run at 02a5fa111b939ca395ea5c333d91624d22d5a33b:

```
git diff origin/main...02a5fa11 -- src | grep -n -E 'rmSync|recursive|--force'; echo "grep exit=$?"
```

Output:

```
grep exit=1
```

### E6. The docs paragraph (item 10)
Command, run at 02a5fa111b939ca395ea5c333d91624d22d5a33b:

```
git diff origin/main...02a5fa11 -U0 -- docs/OPERATIONS.md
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
Ubuntu 24.04.2 LTS in WSL, Node 24.3.0, git 2.43.0, fixtures in the Linux `/tmp`. These are not the versions CI runs: CI uses its own Linux image, Node version and git version. The script runs `~/.nvm/versions/node/v24.3.0/bin/node --test --test-reporter=tap tests/scenarios/worktree-reclaim.test.ts` in `/mnt/d/wt/AIDLC/T0-RECLAIM-ROOT-FOLDERS` and prints the versions, the exit code, the count lines and the number of this card's tests that pass. The commit comes from `git rev-parse HEAD` on the Windows side in the same shell call, because `git rev-parse` fails inside WSL on this worktree. The working tree then differed from 02a5fa11 only in this card file. On Linux the 99 tests give 97 pass and 2 skipped: the two lower-case root tests, which run on Windows only. The case-twin test runs there and passes; the relative-root, separator and link-root tests pass with the forward slash of Linux, where a forward-slash root is the same text as the joined path. The `ok` count of 43 includes the 2 skipped tests.

Command, run at 02a5fa111b939ca395ea5c333d91624d22d5a33b:

```
git rev-parse HEAD && MSYS_NO_PATHCONV=1 wsl -e bash /mnt/c/Users/Admin/AppData/Local/Temp/claude/ba6303180ca8049b/305c8439-9d28-4f54-a681-aa785991826a/scratchpad/T0-RECLAIM-ROOT-FOLDERS/wsl-run-661.sh; echo wsl-exit=$?
```

Output:

```
02a5fa111b939ca395ea5c333d91624d22d5a33b
node v24.3.0, git version 2.43.0, tmp /tmp, PRETTY_NAME="Ubuntu 24.04.2 LTS"
exit=0
# tests 99 # pass 97 # fail 0 # cancelled 0 # skipped 2 
T0-RECLAIM-ROOT-FOLDERS ok: 43
ok 95 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root in lower case, on a file system that folds case, without dryRun: the listed worktree has its base row alone [R4] # SKIP runs on win32
ok 96 - T0-RECLAIM-ROOT-FOLDERS R3 decision 2: an absolute root in lower case, on a file system that folds case, with dryRun: the listed worktree has its base row alone [R4] # SKIP runs on win32
wsl-exit=0
```

### E8. Full check (card hygiene)
The output of `npm run check` is 5590 lines (sha256 e17e130d096fe412a2b4b0f2f49c27a31ea8cbbeb7e2d7b4994180d278bf8d10); the command exited 0, and the grep prints its count lines. Windows 11, Node v22.23.1, git 2.56.1.windows.1.

Two earlier runs at 02a5fa11 each exited 1 with one failure outside this card, in `tests/surface/hook-entry-fail-closed.test.ts`, which this card does not touch: acceptance 4 in the first run, made while the guard sweep ran in the scratch clone, and acceptance 2 (R3 F1) in the second, made while the WSL run of G23 ran; both are `EBUSY: resource busy or locked, rmdir` of the test's own temporary directory in `withDir` (its line 31), the Windows flake the lesson of 2026-11-26 (T0-HOOK-LOAD-FAIL-CLOSED) describes. That file alone passed (5 tests, 5 pass). The run below, with nothing else running, is the recorded one; its counts are those of the two earlier runs but for that one test.

Command, run at 02a5fa111b939ca395ea5c333d91624d22d5a33b, the card file not yet committed (exit code 0):

```
npm run check > check5.log 2>&1; echo "check exit=$?"
grep -E '^ℹ (tests|pass|fail|cancelled|skipped|todo) ' check5.log
```

Output:

```
ℹ tests 4807
ℹ pass 4767
ℹ fail 0
ℹ cancelled 0
ℹ skipped 40
ℹ todo 0
```

### E9. DoD (items 1 to 6, 8, 10 and 11, and R3 decisions 1 and 2)
The `dod_command` ran at 3e572c33, whose source, test, docs and changelog files are those of 02a5fa111b939ca395ea5c333d91624d22d5a33b; the commit after it changes only this card file. It exited 0 and the typecheck printed no error. The grep prints the count lines of its two test arms, `check:tree` first; the second arm holds the 99 tests of `tests/scenarios/worktree-reclaim.test.ts` (2 skipped on Windows: the one of main and the case-twin test, which runs on Linux, block E7) and the tests of `card-close-cleanup`, `cli-inprocess` and `changelog-fragments`.

Command, run at 3e572c338bb41f0a317da7e70c8a06335e3b9f5d (exit code 0):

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
# tests 167
# pass 163
# fail 0
# cancelled 0
# skipped 4
```
