---
id: T0-REVIEW-GIT-BOUNDS
title: "The four git reads of the review diff collector and the mutant run ask for a 60 s timeout with process-tree cleanup"
status: merged
branch: T0-REVIEW-GIT-BOUNDS
worktree: D:\wt\AIDLC\T0-REVIEW-GIT-BOUNDS
allow_paths:
  - src/review/pre-review.ts
  - src/review/mutants.ts
  - tests/surface/review-git-bounds.test.ts
  - changelog.d/T0-REVIEW-GIT-BOUNDS.md
  - specs/tasks/T0-REVIEW-GIT-BOUNDS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/review-git-bounds.test.ts tests/surface/pre-review.test.ts tests/surface/review-diff-delete.test.ts tests/surface/mutants.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/mutants-review.test.ts tests/infra/git.test.ts tests/infra/exec-sync-tree.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The two git calls of `collectCandidateDiff` (`src/review/pre-review.ts`) and the git calls of `diffOf` and `regularFiles` (`src/review/mutants.ts`) shall pass `timeoutMs: 60_000` and `killTree: true` to their runner, with the argv and `cwd` of main.
  - R2. When the receipt of one of the four calls has `timedOut` true, its function shall throw an error that names the git command and the words `timed out`, and shall return no diff, path list or file set.
  - R3. `changelog.d/T0-REVIEW-GIT-BOUNDS.md` shall state the two runner options and that a git read which times out is followed by no reviewer dispatch and no mutant DoD.
acceptance:
  - 1. `tests/surface/review-git-bounds.test.ts`, new file, with a recording runner. `collectCandidateDiff` makes its two calls with `options.timeoutMs` 60000 and `options.killTree` true, and `runMutants` makes its `diff` and `ls-tree` calls with the same two options; the argv of each call equals main's. RED on main, where the two options are undefined. [R1] [dod arm 3]
  - 2. Same file. Each of the four reads in turn answers with empty stderr and `timedOut` true, once with `exitCode` null and once with `exitCode` 0, the reads before it succeeding. Its function throws a message that holds `timed out` and the command, and makes no later read and starts no mutant DoD. RED on main: the null row throws `failed ... exit null` with no `timed out`, and the zero row returns a result. [R2] [dod arm 3]
  - 3. `tests/surface/pre-review.test.ts`, `tests/surface/review-diff-delete.test.ts`, `tests/surface/mutants.test.ts`, `tests/scenarios/pre-existing.test.ts`, `tests/scenarios/mutants-review.test.ts`, `tests/infra/git.test.ts` and `tests/infra/exec-sync-tree.test.ts` pass unchanged, and `git diff origin/main --stat -- tests/` lists only the new file. [R1] [dod arm 3]
  - 4. `changelog.d/T0-REVIEW-GIT-BOUNDS.md` holds one line in the form of `changelog.d/README.md` that states R3 (reviewer-verified against the diff). [R3] [dod arm 3]
  - 5. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 100
tdd: true
diagnosis:
  root_cause: "`src/review/pre-review.ts:1016` and `:1022` and `src/review/mutants.ts:126` and `:137` call the runner with `{ cwd }` alone. The default runner is `runSync` (`src/loop/card-runner.ts:335`), whose `spawnSync` then waits without end, so a git that does not exit holds `aidlc review r3` before the reviewer's own timeout starts."
  same_class: "Every call of `GitProbe` passes `timeoutMs` (`src/probes/git.ts:67`, `:78`, `:104`), and the doctor and hook lookups were bounded by issues 371 and 456. `git grep -n \"runner('git'\" -- src` on main at 71e98577 finds these four calls without a bound and no other. `runSync` with `timeoutMs` alone ends only the root process (`src/probes/exec.ts:180-188`), which is why `killTree` is asked for."
forbid: [network, a change of the review diff options or of the mutant diff options]
non_goals:
  - "moving the reads behind `GitProbe` methods, or an async runner"
  - "a retry of a read that timed out"
hygiene: "Issue 617 (audit of 2026-11-29, index issue 600), found by Codex and confirmed by Claude. Lesson of 2026-11-26 (T0-REVIEW-DIFF-DELETE): the option list of the review diff is shared by the collector and the command a repository-reading reviewer is given; this card adds runner options only and leaves that list as it is. `pre-review.ts` is also changed by the open audit items on the review input steps (issue 562), so run this card alone on that file."
doc_sync: none
---

# T0-REVIEW-GIT-BOUNDS

## Deliverable
Issue 617. The last four git reads in `src/` with no time bound pass `timeoutMs: 60_000` and `killTree: true`, which runs them under the existing synchronous tree helper. A read that times out throws an error that says so, and no reviewer dispatch or mutant DoD follows it.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/review-git-bounds.test.ts tests/surface/pre-review.test.ts tests/surface/review-diff-delete.test.ts tests/surface/mutants.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/mutants-review.test.ts tests/infra/git.test.ts tests/infra/exec-sync-tree.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
