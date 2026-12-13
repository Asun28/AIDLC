---
id: T0-CLEANUP-LEFTOVER-CHECK
title: "card close --cleanup names why it keeps a folder git already unregistered, from GitProbe.leftoverFindings (issue 1044)"
status: merged
branch: T0-CLEANUP-LEFTOVER-CHECK
allow_paths:
  - src/loop/worktree-reclaim.ts
  - src/loop/card-closure.ts
  - tests/scenarios/card-close-cleanup.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-CLEANUP-LEFTOVER-CHECK.md
  - specs/tasks/T0-CLEANUP-LEFTOVER-CHECK.md
dod_command: npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When git lists no worktree at the card's expected path, and that path is a directory, no link, that `removeLeftover` refuses, the cleanup step shall call `leftoverReason` on it.
  - R2. `leftoverReason` shall pass `GitProbe.leftoverFindings` an index file in a new temporary directory under `os.tmpdir()`, and remove that temporary directory. If the resolved `os.tmpdir()` (links followed) is the directory, the repository or a path inside either, then `leftoverReason` shall create no temporary directory and call no git command.
  - R3. `leftoverReason` shall return `the temporary directory <t> is inside <tree>` in the case of R2, where `<t>` is the resolved `os.tmpdir()` and `<tree>` the directory or the repository root. Otherwise it shall return `<n> findings: <the first three>` when there are findings, the one-line error text when a git call fails, and undefined when there is none.
  - R4. If `leftoverReason` gives a reason, then the step shall throw main's text followed by `; it stays: <reason>`; otherwise it shall throw main's text. It shall remove nothing and record `closure.cleanup` false.
  - R5. After the T0-CLEANUP-LONG-PATHS sentence, `docs/OPERATIONS.md` (paragraph `Closure steps (card T0-CLOSE-CLEANUP-2)`) shall name the `; it stays: <reason>` ending and each kind of reason. `docs/ARCHITECTURE.md` (CLOSE item 5) shall name the refusal with findings. `changelog.d/T0-CLEANUP-LEFTOVER-CHECK.md` shall hold one line.
acceptance:
  - 1. `tests/scenarios/card-close-cleanup.test.ts`, new test, on the fixture `stopped` of T0-CLEANUP-LEFTOVER-FINDINGS. `leftoverReason` returns undefined and the directory is unchanged. RED on the base: the module has no export `leftoverReason`. [R2] [R3] [dod arm 2]
  - 2. Same file, one test per row on that leftover, through `markClosure`, in a table named `undecided`. (a) A changed tracked file. (b) No ref under `refs/remotes/origin/` holds the tip. (c) A runner that fails `read-tree` with exit 128. Each message starts with `cleanup: <path> exists and git lists no worktree of branch <id> there; it stays: ` and names the reason. The stored flag is false. The entries, links and file bytes of the path are the same before and after. [R1] [R3] [R4] [dod arm 2]
  - 3. Existing tests. No existing line of a test file changes. Every existing test of both scenario files passes, among them the refusal rows of T0-CLOSE-LEFTOVER-DIR and acceptance 11 and 14 of T0-CLOSE-CLEANUP-2. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R4] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant of the hygiene field is applied alone, the new tests run, the named tests fail, and the file is restored before the full DoD. [R2] [R3] [R4]
  - 5. `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` and the changelog fragment meet R5 and promise no `.git` or `.review` check (reviewer-verified against the diff). The pins at `tests/scenarios/card-close-cleanup.test.ts:703-749` pass unchanged. [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
  - 7. Same file, one test for each tree, on the leftover of acceptance 2 (a), through `markClosure`. The test points `os.tmpdir()` (TMPDIR, and TEMP and TMP on Windows) at a new folder inside the leftover, then at one inside the repository, and restores the variables after. The message ends with `it stays: the temporary directory <t> is inside <tree>` for that tree. No `aidlc-leftover-` folder is created, and the entries, links and file bytes of the leftover are the same before and after. Owner amendment 2026-12-14 for R3 decision 1, finding `temp-index-inside-worktree`. A further test calls `leftoverReason` directly with a GitProbe that records its calls, through a link (a junction on Windows, a symlink elsewhere): once with `os.tmpdir()` reached through a link into the leftover, once with the repository root given through a link to it. Each returns the inside reason with the link target resolved, creates no `aidlc-leftover-` folder and makes no `leftoverFindings` call. Owner amendment 2026-12-14 for R3 decision 2, finding `untested-temp-link-containment`. [R2] [R3] [R4] [dod arm 2]
depends_on: [T0-CLEANUP-LEFTOVER-FINDINGS]
budget: 145
size_exception: "Owner standing rule (session 462b5ede: growth below 200 lines for an R3 fix needs no further ask): R3 decision 1, P2 temp-index-inside-worktree, adds about 4 src and 16 test lines to the 99 used; budget 125. The owner chose the rule for a temporary directory inside a tree on 2026-12-14: a new reason, and the folder stays. R3 decision 2, P0 untested-temp-link-containment, adds about 16 test lines for the link cases to the 125 used; the owner chose on 2026-12-14 to amend; budget 145."
tdd: true
diagnosis:
  root_cause: "After a removal that failed part way, git no longer lists the worktree and the folder stays. On a retry, `findWorktree` finds no entry of the branch (`src/probes/git.ts:146`) and `leftover()` runs (`src/loop/card-closure.ts:445`). `removeLeftover` refuses a folder with more than one entry (`src/loop/worktree-reclaim.ts:84`). The step then throws at `src/loop/card-closure.ts:443` on every retry, with no reason. This card adds the reason from T0-CLEANUP-LEFTOVER-FINDINGS. T0-CLEANUP-LEFTOVER-REMOVE removes a folder with none."
  same_class: "The root-folder pass of `sweepWorktrees` (`src/loop/worktree-reclaim.ts:202-217`) skips the same leftover as `not empty and not only a node_modules link`; out of scope."
sweep: "Base: main 70cbf7c2 plus the sketch of T0-CLEANUP-LEFTOVER-FINDINGS. The refusal rows of T0-CLOSE-LEFTOVER-DIR (`tests/scenarios/card-close-cleanup.test.ts:923-937`, `:968-986`) and acceptance 11 and 14 of T0-CLOSE-CLEANUP-2 (`:342-360`, `:406-425`) match main's text as a prefix; their fixtures have no remote-tracking ref, so the message gains that reason, and they pass. `src/loop/card-closure.ts` matches the coverage pathspec of verify-card-run-writes; `reclaimWorktree` adds no card-run write and no journal append. `aidlc cards impact T0-CLEANUP-LEFTOVER-CHECK --worktree`, cards: T0-CLEANUP-LEFTOVER-FINDINGS comes before this card and T0-CLEANUP-LEFTOVER-REMOVE after it, by `depends_on`. These open cards are not ordered with this card, and the second card to merge syncs its base by a merge. `src/loop/card-closure.ts`: T0-CLOSE-RUN-RECORDS, T0-LESSON-DEFAULT-NONE. This test file: T0-CLOSE-RUN-RECORDS. `docs/OPERATIONS.md`: T0-AGENT-GIT-READONLY, T0-CLOSE-RUN-RECORDS, T0-FINDING-EVENTS-OWED, T0-LESSON-DEFAULT-NONE, T0-RELEASE-DEADLINE-EXTEND, T0-REVIEW-DIM6-SPECIAL-CASE, T0-SHIP-POOL-AFTER-MERGE, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-R3-PANEL-ON, T1-REVIEW-POLICY-PIN. `docs/ARCHITECTURE.md`: T0-LESSON-DEFAULT-NONE, T0-RELEASE-DEADLINE-EXTEND, T0-SHIP-POOL-AFTER-MERGE, T1-R3-PANEL, T1-RUNNER-SPLIT-ACT, T1-RUNNER-SPLIT-ASSESS, T1-RUNNER-SPLIT-ATTEMPT, T1-RUNNER-SPLIT-BYTES, T1-RUNNER-SPLIT-FINDINGS. Each of them edits other text; this card adds one sentence to the Closure steps paragraph and one to CLOSE item 5. Test files: `tests/scenarios/worktree-reclaim.test.ts` is in the DoD; `tests/surface/card-runner-family.test.ts` and `tests/surface/removed-surface.test.ts` name `src/loop/card-closure.ts` and pass on the sketch."
forbid:
  - network
  - "a removal of a directory with content: that is card T0-CLEANUP-LEFTOVER-REMOVE"
  - "a `.git` or `.review` check, or a promise of one in the docs or the changelog: that is card T0-CLEANUP-LEFTOVER-REMOVE"
  - "a change to an existing line of a test file"
  - "a new file under src/ or a new project import on the CLI start path"
non_goals:
  - "the removal, and the `.git` and `.review` entry guards before it: card T0-CLEANUP-LEFTOVER-REMOVE"
  - "the root-folder rows of `aidlc worktree reclaim` (follow-up issue)"
hygiene: "Issue 1044, issue 615 end state; owner chose the run on 2026-12-12; split on the orchestrator's instruction so no card needs a size exception. Codex round 2 (DISAGREE): the changelog and OPERATIONS text promised a `.git` repository check this card does not run; both now name only the findings of `leftoverFindings`, and the `.git` text moved to T0-CLEANUP-LEFTOVER-REMOVE. Codex round 3: the open-card overlaps are now listed in `sweep`, and row 2b names `refs/remotes/origin/`. Sketch: main 70cbf7c2 plus T0-CLEANUP-LEFTOVER-FINDINGS plus 77 added and 6 deleted lines in 6 files outside the card file (src 29, tests 49, docs and changelog 5; diff SHA-256 1086d30f...40ab); budget 104 = 125% of 83, rounded up. The new tests fail on the base: the module has no export `leftoverReason`. Mutants, each alone on the sketch, and the tests that fail: M1 a failing git call read as no reason (2c); M2 the temporary directory kept (1); M3 `leftoverReason` not called (2a, 2b, 2c); M4 the reason left out of the message (2a, 2b, 2c); M5 findings read as no reason (2a, 2b). Lessons checked (docs/LESSONS.md): T0-DIRTY-SUCCESS-2 (run the test file on Linux before the first R3), T0-CLOSE-LEFTOVER-DIR (read `git diff origin/main...HEAD -U0` of each protected test file). No CLI-start module is added: the two src files are already loaded by `goal list`, and `node:os` is a built-in. Owner amendment 2026-12-14 (R3 decision 1, `temp-index-inside-worktree`): R2, R3 and acceptance 7 add the reason for a temporary directory inside a tree; mutant M8, the inside check removed, fails both rows of acceptance 7. Owner amendment 2026-12-14 (R3 decision 2, `untested-temp-link-containment`): acceptance 7 adds the direct link test; mutant M9, the trees and `os.tmpdir()` resolved lexically instead of with links followed, fails it."
doc_sync: docs/OPERATIONS.md (Closure steps paragraph), docs/ARCHITECTURE.md (CLOSE item 5, CLAUDE.md Conventions), changelog.d/T0-CLEANUP-LEFTOVER-CHECK.md, .claude/skills/verify-card-run-writes/SKILL.md (in sync: `src/loop/card-closure.ts` changes, no write or its order; at CLOSE the coordinator moves the sync commit to the merge commit)
---

# T0-CLEANUP-LEFTOVER-CHECK

Issue: 1044

## Deliverable
When `card close --cleanup` refuses a folder that git already unregistered, the message names the findings of `GitProbe.leftoverFindings`. The folder always stays.

## Context
Card T0-CLEANUP-LONG-PATHS stops new "Filename too long" failures. A folder that an earlier failure left still refuses every retry, with no reason. Card T0-CLEANUP-LEFTOVER-FINDINGS gives the git check. This card reports its findings. Card T0-CLEANUP-LEFTOVER-REMOVE removes a folder with none.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass and fail on the base with T0-CLEANUP-LEFTOVER-FINDINGS; item 3 holds every existing test of both files.

## PR summary

### What
`card close --cleanup` now says why it keeps a folder that git no longer lists as a worktree. Before: `cleanup: <path> exists and git lists no worktree of branch <id> there`. After, for a changed file: the same text, then `; it stays: 1 findings: M app/Main.kt`.

### Why / Intent
Issue 1044: a removal that stops part way leaves a folder, and every retry refused it with no reason. This card reports the findings of `GitProbe.leftoverFindings`. The removal of a folder with no finding is card T0-CLEANUP-LEFTOVER-REMOVE.

### How / Behaviour
`leftoverReason` in `src/loop/worktree-reclaim.ts` first resolves `os.tmpdir()`. When it is inside the folder or the repository, it returns `the temporary directory <t> is inside <tree>` and runs no git call. Otherwise it runs `leftoverFindings` with an index in a new temporary directory and removes that directory. It returns the count and the first three findings, the one-line error of a failed git call, or nothing. The cleanup step of `src/loop/card-closure.ts` calls it only for a directory, no link, that git does not list and `removeLeftover` refuses.

### System impact
An operator sees why a folder stays and can act on it. The folder always stays and `closure.cleanup` stays false.
CLI/API/state compatibility: the refusal text gains an ending; no option, exit code, key or record changes.
Performance and resource lifetime: a refusal now runs the git calls of `leftoverFindings` once, and the temporary directory is removed on every path.
Concurrency and locking: Not applicable: no new lock; the step runs under the locks `card close` already holds.

### Security
Permissions and trust boundaries: the git calls run no hook and no filter, as `leftoverFindings` sets.
Untrusted input: the folder content goes only to git through `--work-tree`; findings are paths, printed as git lists them.
Secrets and personal data: the message names up to three paths of the folder, never file content.
Dependency changes: Not applicable: `node:os` is a built-in.

### Tests and review
`tests/scenarios/card-close-cleanup.test.ts` adds acceptance 1 (no finding, the index directory removed) and the `undecided` rows (a) to (c) and a guard row for the first three.
Acceptance 7 points `TMPDIR`, `TEMP` and `TMP` inside the leftover, then inside the repository.
A further test reaches each tree through a link: a junction on Windows, a symbolic link elsewhere.
Failure cases: a changed file, a tip on no `origin` ref, a failing `read-tree`, four findings, and a temporary directory inside each tree.
Evidence and verification limits: the DoD ran on Windows; the Attempt evidence holds the counts. The Linux run of the new tests was not done locally (no Node in WSL); CI runs Linux.

### Risk
Low. Only the text of a refusal changes, and nothing is removed.
Failure and detection: a failing git call shows its error after `; it stays: `.
Rollback and state recovery: revert the commit; the change leaves no state.

### Ownership
Card T0-CLEANUP-LEFTOVER-CHECK, issue 1044.

### Docs
`docs/OPERATIONS.md` (Closure steps) and `docs/ARCHITECTURE.md` (CLOSE item 5) name the ending and its reasons; `changelog.d/T0-CLEANUP-LEFTOVER-CHECK.md` holds the line.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-CLEANUP-LEFTOVER-CHECK acceptance 1`: undefined, one index under a new directory in the temporary directory, that directory empty after, `record(dir)` unchanged. RED on 5748a8c0: `does not provide an export named 'leftoverReason'` | pass |
| 2 | `acceptance 2(a)`, `2(b)`, `2(c)` and `2(guards a)` of the `undecided` table: exact message, `closure.cleanup` false, `state(dir)` unchanged. RED on 5748a8c0, the same import error | pass |
| 3 | `git diff origin/main...HEAD -U0 -- tests/` shows two import lines and the appended block only; both scenario files pass (counts below) | pass; reviewer reads the diff |
| 4 | Mutant sweep below, each alone, the file restored from its text before the next | pass |
| 5 | OPERATIONS and ARCHITECTURE sentences and the changelog line name the ending and the reasons, and no `.git` or `.review` check; the pins of T0-CLOSE-EVIDENCE-CHECK acceptance 11 and T0-CLOSE-CLEANUP-2 acceptance 8 pass | pass |
| 6 | `npm run typecheck`, `check:tree` included, in the DoD | pass |
| 7 | `acceptance 7 (leftover)` and `acceptance 7 (repository)`: exact message, no entry in the temporary directory, no `read-tree` call, `state(dir)` unchanged. RED on 092dc853: the message named findings (`?? leftover-check-*/aidlc-leftover-*/index` for the leftover row). `acceptance 7 (links)`: `leftoverReason` with a recording GitProbe, `os.tmpdir()` through a junction into the leftover, then the repository root given as a junction; exact reason with the resolved target, no folder made, no git call. RED on a4ace857 with M9 applied: the link test fails | pass |

Mutants (hygiene field, plus the guards of the repair), each run on the `LEFTOVER-CHECK` and `LEFTOVER-DIR` tests:
- M1 a failing git call read as no reason: 2(c) fails.
- M2 the temporary directory kept: 1 fails.
- M3 `leftoverReason` not called: 2(a), 2(b), 2(c), 2(guards a) fail.
- M4 the reason left out of the message: 2(a), 2(b), 2(c), 2(guards a) fail.
- M5 findings read as no reason: 2(a), 2(b), 2(guards a) fail.
- M6 guard `slice(0, 3)` loosened to every finding: 2(guards a) fails.
- M7 guard `if (held) throw` removed, so a link or a listed worktree reaches `removeLeftover`: T0-CLOSE-LEFTOVER-DIR 2(f) and 2(g) fail.
- M8 the inside check removed: 7 (leftover), 7 (repository) and 7 (links) fail.
- M9 the trees and `os.tmpdir()` resolved lexically (`path.resolve`): 7 (links) fails.
- G1 guard `rel !== '..'` removed (the default temporary directory is the parent of the fixture): 2(a), 2(b), 2(c), 2(guards a) fail.
- G2 guard `!rel.startsWith('..' + sep)` removed: 1, 2(a), 2(b), 2(c), 2(guards a), 7 (repository) fail.
- G3 guard `!path.isAbsolute(rel)` removed: no test fails. equivalent on one drive: `path.relative` gives an absolute path only across Windows drives, and the fixture has one drive.
- G4 the trees in the order repository, directory: 7 (leftover) and 7 (links) fail.
- G5 the tree not resolved: 7 (links) fails.
- G6 `os.tmpdir()` not resolved: 7 (leftover), 7 (repository) and 7 (links) fail.
- The redundant `rel === ''` test was removed: an empty `rel` passes the three other guards.

Repair 1 (R3 decision 1, `temp-index-inside-worktree`): diff 125 lines outside the card file, at the budget.
Repair 2 (R3 decision 2, `untested-temp-link-containment`): test only, 20 lines; diff 145 lines outside the card file, at the budget.
DoD on Windows (Node 22.23.1), after repair 2: exit 0; `check:tree` 466 pass, 0 fail; DoD test files 199 tests, 192 pass, 0 fail, 7 skipped (the same platform skips of main).
DoD on Windows (Node 22.23.1), before repair 1: exit 0; `check:tree` 466 pass, 0 fail; DoD test files 196 tests, 189 pass, 0 fail, 7 skipped (platform skips of main; the new tests skip none). The first DoD failed T0-TEST-TEMP-SWEEP acceptance 1: the test helper made its directory without `tmpDir`; it now uses `tmpDir` of `tests/infra/helpers.ts`, and the mutants were run again on that file.
Not done locally: the Linux run of the new tests (lesson T0-DIRTY-SUCCESS-2); WSL Ubuntu has no Node. CI runs Linux.
