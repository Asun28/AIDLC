---
id: T0-CLEANUP-LEFTOVER-REMOVE
title: "card close --cleanup removes a folder git already unregistered when the git check gives no reason, no .git entry names a repository and no entry is a link (issue 1044)"
status: todo
branch: T0-CLEANUP-LEFTOVER-REMOVE
allow_paths:
  - src/loop/worktree-reclaim.ts
  - src/loop/card-closure.ts
  - tests/scenarios/card-close-cleanup.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-CLEANUP-LEFTOVER-REMOVE.md
  - specs/tasks/T0-CLEANUP-LEFTOVER-REMOVE.md
dod_command: npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `leftoverReason` of T0-CLEANUP-LEFTOVER-CHECK, R2 and R3 give no reason, the cleanup step shall copy the files directly under `.review/` to `<evidence>/<goal>/review/<card>/`, remove the directory, and record the step.
  - R2. If lstat finds a `.git` entry in the directory, then the step shall give `<path>/.git names a repository` as the reason, without reading the entry's contents or resolving any `gitdir:` target.
  - R3. If an entry at any depth of the directory is a link, then the step shall give `<entry path> is a link` as the reason. It shall read each entry with lstat and enter no link.
  - R4. If R2, R3 or `leftoverReason` gives a reason, then the step shall copy nothing, remove nothing, record `closure.cleanup` false, and throw main's text followed by `; it stays: <reason>`.
  - R5. If the copy or the removal throws, then the step shall record `closure.cleanup` false and throw main's text followed by `; it stays: <error text>`.
  - R6. After the T0-CLEANUP-LEFTOVER-CHECK sentence, `docs/OPERATIONS.md` (paragraph `Closure steps (card T0-CLOSE-CLEANUP-2)`) shall state when the directory is removed, which `.git` entry names a repository, and what a throw records. `docs/ARCHITECTURE.md` (CLOSE item 5) shall state when it is removed.
  - R7. `changelog.d/T0-CLEANUP-LEFTOVER-REMOVE.md` shall hold one line.
acceptance:
  - 1. `tests/scenarios/card-close-cleanup.test.ts`, new test, on the leftover of the fixture `stopped` of T0-CLEANUP-LEFTOVER-FINDINGS. `markClosure` with `cleanup` records true, the path is gone, and the evidence tree holds `a.json` with its bytes. RED on the base by the refusal. [R1] [dod arm 2]
  - 2. Twelve rows added to the table `undecided` of T0-CLEANUP-LEFTOVER-CHECK, and one line added to its test loop. (a) A `.git` directory. (b) A `.git` link whose target does not exist. (c) A `.review` link to a directory outside. (i) A link to a directory outside, in the ignored `app/build/`. End to end with the removal in place. (d) A file only `.git/info/exclude` names. (e) A file only `core.excludesFile` names. (f) An untracked `notes/.gitignore` with `*` and `notes/a.txt`. (g) `build/out.class` at the top, which only `app/.gitignore` names. (h) A repository with an untracked file at a gitlink of the tip. (j) `elsewhere/.env`, which the committed rule `elsewhere/` ignores. (k) Only `refs/remotes/fork/<card>` holds the tip. (l) A `.git` file whose `gitdir:` target does not exist. Each message ends with its reason, the flag is false, and the entries, links and bytes of the path stay the same. The added line asserts that no row leaves `<evidence>/<goal>/review/<card>`. Rows a, b, c, i and l are RED on the base by the message. The other rows pass on the base; each fails under a mutant of the hygiene field. [R2] [R3] [R4] [dod arm 2]
  - 3. Same file, one new test per row of a table `throwing`. (a) A file stands where the `.review/` copy goes; the message names `EEXIST` or `ENOTDIR`. (b) `rmSync` of the directory throws `EBUSY`; the test replaces the `node:fs` export and restores it with `syncBuiltinESMExports`. Each message starts with main's text and `; it stays: `. The flag is false and the path is unchanged. RED on the base by the message. [R5] [dod arm 2]
  - 4. Existing tests. No existing line of a test file changes; the additions of item 2 are insertions. Every existing test of both scenario files passes, among them the rows of T0-CLEANUP-LEFTOVER-FINDINGS and T0-CLEANUP-LEFTOVER-CHECK, the refusal rows of T0-CLOSE-LEFTOVER-DIR and acceptance 11 and 14 of T0-CLOSE-CLEANUP-2. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R4] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence. Each mutant of the hygiene field is applied alone, the named tests run and fail, and the file is restored before the full DoD. [R1] [R2] [R3] [R4] [R5]
  - 6. `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` and the changelog fragment meet R6 and R7 (reviewer-verified against the diff). The pins at `tests/scenarios/card-close-cleanup.test.ts:703-749` pass unchanged. [R6] [R7] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CLEANUP-LEFTOVER-CHECK, T0-CLEANUP-LEFTOVER-BYTES]
budget: 150
tdd: true
diagnosis:
  root_cause: "With T0-CLEANUP-LEFTOVER-CHECK, a retry names why a folder stays, but it never removes a folder with content. `removeLeftover` (`src/loop/worktree-reclaim.ts:82-92`) removes only an empty folder or one that holds the `node_modules` link, and card T0-CLOSE-LEFTOVER-DIR forbade a recursive removal. So a folder with no reason still stops the goal in CLOSE until the owner removes it by hand, as on 7 MyInspection closures."
  same_class: "The root-folder pass of `sweepWorktrees` (`src/loop/worktree-reclaim.ts:202-217`) skips the same leftover; out of scope. `retireWorktree` keeps its behaviour: its `.review/` copy moves into `keepReview` unchanged. Node 22 `readdirSync` with `recursive: true` enters a junction (local check), so the link scan is a walk of its own that enters no link."
sweep: "Base: main 70cbf7c2 plus the sketches of T0-CLEANUP-LEFTOVER-FINDINGS and T0-CLEANUP-LEFTOVER-CHECK. Both callers of `retireWorktree` (`reclaimWorktree` and `sweepWorktrees`) keep the copy before `git worktree remove`. `reclaimWorktree` calls `leftoverReason` first and `removeCheckedLeftover` only when it gives none, so `leftoverReason` keeps its importer (`tests/surface/export-importers.test.ts`). The path itself is never a link here: `reclaimWorktree` refuses one that lstat does not read as a directory. `src/loop/card-closure.ts` matches the coverage pathspec of verify-card-run-writes; `reclaimWorktree` adds no card-run write and no journal append. `aidlc cards impact T0-CLEANUP-LEFTOVER-REMOVE --worktree`, cards: T0-CLEANUP-LEFTOVER-FINDINGS and T0-CLEANUP-LEFTOVER-CHECK come before this card by `depends_on`. These open cards are not ordered with this card, and the second card to merge syncs its base by a merge. `src/loop/card-closure.ts`: T0-CLOSE-RUN-RECORDS, T0-LESSON-DEFAULT-NONE. This test file: T0-CLOSE-RUN-RECORDS. `docs/OPERATIONS.md`: T0-AGENT-GIT-READONLY, T0-CLOSE-RUN-RECORDS, T0-FINDING-EVENTS-OWED, T0-LESSON-DEFAULT-NONE, T0-RELEASE-DEADLINE-EXTEND, T0-REVIEW-DIM6-SPECIAL-CASE, T0-SHIP-POOL-AFTER-MERGE, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-R3-PANEL-ON, T1-REVIEW-POLICY-PIN. `docs/ARCHITECTURE.md`: T0-LESSON-DEFAULT-NONE, T0-RELEASE-DEADLINE-EXTEND, T0-SHIP-POOL-AFTER-MERGE, T1-R3-PANEL, T1-RUNNER-SPLIT-ACT, T1-RUNNER-SPLIT-ASSESS, T1-RUNNER-SPLIT-ATTEMPT, T1-RUNNER-SPLIT-BYTES, T1-RUNNER-SPLIT-FINDINGS. Each of them edits other text; this card adds one sentence to the Closure steps paragraph and one to CLOSE item 5. Test files: `tests/scenarios/worktree-reclaim.test.ts` is in the DoD; `tests/surface/card-runner-family.test.ts` and `tests/surface/removed-surface.test.ts` name `src/loop/card-closure.ts` and pass on the sketch."
forbid:
  - network
  - "`git worktree remove --force`, and any removal of a directory before R2, R3 and `leftoverReason` give no reason"
  - "a copy or a read through a link at any depth, and a walk that enters a link"
  - "a change to an existing line of a test file"
  - "a new file under src/ or a new project import on the CLI start path"
non_goals:
  - "the root-folder rows of `aidlc worktree reclaim` (follow-up issue)"
  - "a second removal inside the call whose `git worktree remove` failed: the next `card close --cleanup` runs the check"
  - "a removal that throws part way: the next `card close --cleanup` checks what is left"
  - "a file written into the directory between the check and the removal: the card lease of the closing session is the only guard"
  - "a row for a link that git tracks: Git for Windows checks a link out as a plain file, so no fixture works on every host; the scan reads entries, not git, so rows c and i cover such a link"
hygiene: "Issue 1044, issue 615 end state; owner chose the run on 2026-12-12; split on the orchestrator's instruction so no card needs a size exception. Codex round 1 (DISAGREE): `existsSync` missed a dangling `.git` link (row b), and the copy followed a `.review` directory link (row c); both guards read the entry with lstat. Codex round 2 (DISAGREE): an untracked `.gitignore` and submodule content reached the removal; T0-CLEANUP-LEFTOVER-FINDINGS now reports both, and rows d to h prove end to end that such folders and their bytes stay. Codex round 3 (DISAGREE): a link below the top reached the removal (now a scan at every depth, row i); no test made the removal throw (now acceptance 3b); the overlaps of the open cards are now in `sweep`; rows j and k carry the FINDINGS fixes end to end. Sketch: main 70cbf7c2 plus T0-CLEANUP-LEFTOVER-FINDINGS and T0-CLEANUP-LEFTOVER-CHECK plus 112 added and 8 deleted lines in 6 files outside the card file (src 49, tests 66, docs and changelog 5; diff SHA-256 f5625e88...dfd6); budget 150 = 125% of 120. On the base, rows a, b, c and i and items 1, 3a and 3b fail; rows d to h, j and k pass, because the check of T0-CLEANUP-LEFTOVER-CHECK already keeps those folders. Mutants, each alone, and the tests that fail: R1 `.review/` not kept (1, 3a); R2 no `.git` guard (2a, 2b); R3 no link scan (2c, 2i); R4 the scan reads the top level only (2i); R5 the check left out (2d to 2h, 2j, 2k, CHECK 2a to 2c); R6 the removal before the check (1, 2d to 2h, 2j, 2k, CHECK 2a to 2c); R7 the directory not removed (1, 3b); R8 a held path not refused (T0-CLOSE-LEFTOVER-DIR 2f, 2g); R9 a copy or removal that throws not caught (3a, 3b); R10 `.review/` copied before the guards (2a, 2b, 2c, 2i); in `src/probes/git.ts`, R11 the round 2 ignore reading (2d, 2e, 2f), R12 nested rules not anchored (2g), R13 gitlinks dropped (2h), R14 any ignored directory counted as output (2j), R15 any remote counted (2k). This card supersedes the forbid of T0-CLOSE-LEFTOVER-DIR on a recursive removal, for a directory with no reason only. Lessons checked (docs/LESSONS.md): T0-DIRTY-SUCCESS-2 (run the test file on Linux before the first R3), T0-RECLAIM-LEFTOVER-DIR (paste each command and its whole output into the attempt evidence), T0-CARDS-IMPACT-CLI (lstat the root of a walk). No CLI-start module is added. Owner 2026-12-14 (session 462b5ede): depends_on adds T0-CLEANUP-LEFTOVER-BYTES (issue 1070), because without it a name that is not UTF-8 goes unreported and this card removes a folder that has no findings. Amendment 2026-12-14 under the owner delegation \"any decission disscuss with codex and go\" (session 462b5ede): R3 decision 2 blocked the `gitdir:` target lookup (a link outside the leftover; a UNC target reaches the network). Codex chose option B: R2 reads no `.git` content, so any `.git` entry keeps the folder and a `.git` file with a missing target is no longer removed. Mutant R2b: the `.git` file read for its target (2l)."
doc_sync: docs/OPERATIONS.md (Closure steps paragraph), docs/ARCHITECTURE.md (CLOSE item 5, CLAUDE.md Conventions), changelog.d/T0-CLEANUP-LEFTOVER-REMOVE.md, .claude/skills/verify-card-run-writes/SKILL.md (in sync: `src/loop/card-closure.ts` changes, no write or its order; at CLOSE the coordinator moves the sync commit to the merge commit)
---

# T0-CLEANUP-LEFTOVER-REMOVE

Issue: 1044

## Deliverable
A retry of `card close --cleanup` removes a folder that git already unregistered, when the git check gives no reason. A `.git` repository, or a link at any depth, keeps the folder.

## Context
T0-CLEANUP-LEFTOVER-CHECK names why a leftover folder stays, and never removes one. The owner removed 7 folders by hand with `rd /s /q` after the same check. This card does that removal, after the check, a `.git` guard and a link scan. The `.review/` files go to the evidence tree first.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass and fail on the base with T0-CLEANUP-LEFTOVER-CHECK; item 4 holds every existing test of both files.

## PR summary

### What
`aidlc card close --cleanup` now removes a leftover folder that git no longer lists as a worktree. It does this only when no check gives a reason to keep the folder. Before, such a folder always stopped the goal in CLOSE until the owner removed it by hand.

### Why / Intent
Issue 1044: the owner removed 7 leftover folders by hand after the check of T0-CLEANUP-LEFTOVER-CHECK. A `git worktree remove --force` was not used, because git no longer knows the folder.

### How / Behaviour
Read `src/loop/worktree-reclaim.ts`, then `src/loop/card-closure.ts`. `repositoryOrLink` gives a reason for a `.git` directory or link, a link at any depth, or a `.git` file whose `gitdir:` target exists. Then `leftoverReason` runs git, and `removeCheckedLeftover` copies `.review/` to the evidence tree and removes the folder.
The scan reads each entry with `lstat` by its name bytes and enters no link. It reads the `gitdir:` target only after the scan.

### System impact
The cleanup step removes more folders than before; every other step is unchanged.
CLI/API/state compatibility: no command, option, exit code or configuration key changes. A refusal message now always ends with `; it stays: <reason>`.
Performance and resource lifetime: the scan reads every entry of the folder once. It starts no process before git.
Concurrency and locking: no new lock. The card lease of the closing session is the only guard against a write between the check and the removal.

### Security
Permissions and trust boundaries: the step removes only the expected card worktree path, after the guards and the git check.
Untrusted input: folder entries and the `.git` file are read as bytes; no link is followed, and the copy reads no link.
Secrets and personal data: messages name paths and git findings only. No file content reaches a message.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/card-close-cleanup.test.ts` gains acceptance 1 and 3, eleven `undecided` rows, five guard rows and one Linux test for byte names.
Failure cases: a `.git` directory, link or file; a link at any depth; each git finding; a copy and a removal that throw.
Evidence and verification limits: the DoD passed on Windows; both scenario files and a mutant sweep passed on WSL Ubuntu too. The full suite runs in CI.

### Risk
Medium: the step deletes a folder. The guards keep it on any doubt.
Failure and detection: a kept folder makes `card close` exit nonzero with `; it stays: <reason>`.
Rollback and state recovery: revert the merge commit. A removed folder cannot be restored, but its `.review/` files are in the evidence tree.

### Ownership
Card T0-CLEANUP-LEFTOVER-REMOVE, goal g-20261214043939-09671c, issue 1044.

### Docs
`docs/OPERATIONS.md` (Closure steps), `docs/ARCHITECTURE.md` (CLOSE item 5) and `changelog.d/T0-CLEANUP-LEFTOVER-REMOVE.md`.

## Attempt evidence

Base: main 0b3d7587, which holds T0-CLEANUP-LEFTOVER-CHECK (PR 1075), T0-CLEANUP-LEFTOVER-PATHS (PR 1083) and T0-CLEANUP-LEFTOVER-BYTES (PR 1088). No prototype was applied; the target lines were read on that base. RED commit c4220731 holds the new tests on unchanged src.
Each run below sets `GIT_CONFIG_GLOBAL` to an empty file and `GIT_CONFIG_NOSYSTEM=1`. Windows: Node 22.23.1, git 2.56.1. WSL Ubuntu: Node 22.23.1, git 2.43.0, a copy of the worktree files.

The checks run in this order: the empty-or-`node_modules` removal of T0-CLOSE-LEFTOVER-DIR, then `repositoryOrLink` (R2, R3), then `leftoverReason`, then `removeCheckedLeftover` (copy, then `rmSync`). The guards come before git, so git never reads through a link in the leftover.

| Item | Proof | Result |
|---|---|---|
| 1 | RED c4220731, `T0-CLEANUP-LEFTOVER-REMOVE acceptance 1` | fails on both by the refusal `... git lists no worktree of branch T0-CLOSING there` |
| 2 | RED c4220731, rows (remove a), (remove b), (remove c), (remove i) | fail on both: the message has no `; it stays:` ending |
| 2 | rows (remove d) to (remove h), (remove j), (remove k) on the base | pass on both; each fails under R5, R6 and its git.ts mutant below |
| 3 | RED c4220731, `acceptance 3(a)` and `3(b)` | fail on both by the message |
| 1 to 3 | the candidate | pass on both |
| 4 | `git diff origin/main...HEAD -U0 -- tests/` | 0 removed lines; every existing test of both scenario files passes |
| 5 | mutant sweep below | each named test fails |
| 6 | the doc sentences and `changelog.d/T0-CLEANUP-LEFTOVER-REMOVE.md`; the pins of T0-CLOSE-CLEANUP-2 acceptance 8 and T0-CLOSE-EVIDENCE-CHECK acceptance 11 | pass unchanged |
| 7 | `npm run typecheck` (with `check:tree`) in the DoD | clean |

RED, `tests/scenarios/card-close-cleanup.test.ts` on c4220731: Windows 94 tests, 87 pass, 7 fail; WSL 99 tests, 92 pass, 7 fail. The same 7 tests fail on both.
Both scenario files, WSL: 219 tests, 213 pass, 0 fail, 6 skipped on a590645d; the repair tests on c7a9094b pass on WSL and Windows. Windows: the DoD below.
The 92 test files that `aidlc cards impact T0-CLEANUP-LEFTOVER-REMOVE --worktree` lists, `tests/scenarios/fault-points.test.ts` of verify-card-run-writes among them, on a590645d, Windows: 2828 tests, 2804 pass, 0 fail, 24 skipped. `src/loop/card-closure.ts` changes no card-run write and no journal append.
Guard rows added beside the card's rows, in `undecided`: (guards remove a) a `.git` file whose relative `gitdir:` target exists, with CR LF; (guards remove b) a `.git` file whose target is missing, with a changed `app/Main.kt`; (guards remove c) a `.git` file whose target is below a link `l` in the leftover; (guards remove d) a target `../../t<FF><space>` (`../../t` on Windows); (guards remove e) an absolute target. `acceptance 2 (guards bytes)`, WSL only, because the shared `record` helper reads names as strings: a link named `l<FF>` keeps the leftover; with the link gone, `.review/a<FF>` and `.review/a<U+FFFD>` both reach the evidence tree.

R3 decision 1 (block) and its repair, c7a9094b:
- F1 lossy-review-filenames: `keepReview` read `.review/` names as UTF-8. It now reads them as bytes, for `retireWorktree` too. (guards bytes) fails on b19da87e on WSL.
- F2 gitdir-target-normalization: the target was decoded as UTF-8 and trimmed. It is now the bytes after `gitdir: `, less the CR and LF at the end. (guards remove d) fails on b19da87e on WSL.
- F3 gitdir-probe-follows-link: the target was looked up before the link scan. It is now looked up after the scan. (guards remove c) fails on b19da87e on Windows and WSL.
The WSL proof is the current tests on the src of b19da87e: (guards remove c), (guards remove d) and (guards bytes) fail, the other guard rows pass.

Input forms and failure paths of the repair hunks, each with its test:

| Input or path | Test |
|---|---|
| no `.git` entry | every `stopped` row, acceptance 1; G12 makes each such leftover a repository |
| `.git` directory, `.git` dangling link | (remove a), (remove b) |
| `.git` file, relative target that exists, CR LF end | (guards remove a) |
| `.git` file, target missing | (guards remove b) |
| `.git` file, target below a link in the leftover | (guards remove c) |
| `.git` file, target with byte FF and a trailing space | (guards remove d), WSL |
| `.git` file, absolute target | (guards remove e) |
| `.review/` names that decode alike | (guards bytes), WSL |
| a copy that throws, a removal that throws | 3a, 3b |
| a `.git` file or a folder entry that cannot be read | not tested: the read throws, and the catch keeps the folder with the error text |

Guard sweep (acceptance 5) on c7a9094b. Each mutant is applied alone in its own copy and runs `tests/scenarios/card-close-cleanup.test.ts`; the worktree files are never mutated. C is a row of `undecided`, D a test of T0-CLOSE-LEFTOVER-DIR, F a row of T0-CLEANUP-LEFTOVER-FINDINGS. WSL ran all 28 mutants. Windows ran the 14 that the repair touches or that read the removal; the first sweep on 933b620a ran R1 to R15 and G1 to G6 on Windows, and each failed as on WSL except G5.

| Mutant | Loosened form | Failing tests, WSL Ubuntu | Failing tests, Windows |
|---|---|---|---|
| R1 | `.review/` not kept | 1, 3a, 2 (guards bytes) | 1, 3a |
| R2 | no `.git` directory or link guard | C remove a, remove b | the same |
| R3 | no link scan | C remove c, remove i, guards remove c, 2 (guards bytes) | 933b620a: C remove c, remove i |
| R4 | the scan reads the top level only | C remove i | 933b620a: C remove i |
| R5 | `leftoverReason` left out | C a, b, c, guards a, remove d to h, j, k, guards remove b; CHECK 7 (both); D 2c, 2d; CLEANUP-2 11, 14 | 933b620a: the same |
| R6 | the removal before `leftoverReason` | as R5 without CLEANUP-2 11 and 14, plus 1 and 2 (guards bytes) | as R5 without CLEANUP-2 11 and 14, plus 1 |
| R7 | the directory not removed | 1, 3b | 1, 3b |
| R8 | a held path not refused | D 2f, 2g | 933b620a: D 2f, 2g |
| R9 | a copy or removal that throws not caught | 3a, 3b | 933b620a: 3a, 3b |
| R10 | `.review/` copied before the guards | every C row, 3a | every C row, 3a |
| R11 | `--exclude-standard` added (git.ts) | F f, g, h, guards; C remove d, e, f | 933b620a: the same |
| R12 | nested rules not anchored (git.ts) | F i, guards, n, guards n, o; C remove g; BYTES a | 933b620a: the same without F o (skips) |
| R13 | gitlinks dropped (git.ts) | F j; C remove h; PATHS 1; BYTES b | 933b620a: F j; C remove h; PATHS 1 |
| R14 | any ignored directory counted as output (git.ts) | F l, guards, n, guards n, o; C remove j | 933b620a: the same without F o |
| R15 | any remote counted (git.ts) | F k; C remove k | 933b620a: F k; C remove k |
| G1 | `.git` guard: `isDirectory()` for `!isFile()` | C remove b | C remove b |
| G2 | `.git` file: no target lookup | C guards remove a, d, e | the same |
| G3 | any `.git` file is a repository | C guards remove b | C guards remove b |
| G4 | the target resolved from the process folder | C guards remove a, d | the same |
| G5 | the walk reads names as strings | 2 (guards bytes) | 933b620a: none, equivalent: Windows names are UTF-16, so a string read loses no byte |
| G6 | no return after the removal | 1, 2 (guards bytes) | 1 |
| G7 | the target looked up before the scan (b19da87e order) | C guards remove c | C guards remove c |
| G8 | the target decoded as UTF-8 | C guards remove d | not run: equivalent on Windows, the row uses `t` |
| G9 | the target trimmed of all white space | C guards remove d | not run: equivalent on Windows, the row uses `t` |
| G10 | no CR or LF strip | C guards remove a, d, e | the same |
| G11 | an absolute target joined to the folder | C guards remove e | C guards remove e |
| G12 | no `gitdir: ` prefix check | 17 tests: every leftover with no `.git` entry becomes a repository | 16 tests, the same rows |
| G13 | `.review/` names read as strings | 2 (guards bytes) | not run: equivalent on Windows, names are UTF-16 |

Equivalent: `oneLine` of the copy or removal error, because both errors are one line. Not tested: a `.git` entry that is neither a file, a directory nor a link (a FIFO); the guard counts it as a repository.
