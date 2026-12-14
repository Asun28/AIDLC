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
