---
id: T0-LESSON-CASING-MACOS
title: "On a case-insensitive filesystem, a lesson source whose real path differs from docs/LESSONS.md only in letter case is read when no component of its path is a link (issue 819)"
status: merged
branch: T0-LESSON-CASING-MACOS
worktree: D:\wt\AIDLC\T0-LESSON-CASING-MACOS
allow_paths:
  - src/loop/context-pack.ts
  - tests/scenarios/context-pack.test.ts
  - changelog.d/T0-LESSON-CASING-MACOS.md
  - specs/tasks/T0-LESSON-CASING-MACOS.md
dod_command: npm run typecheck && node --test tests/scenarios/context-pack.test.ts tests/scenarios/context-pack-one-process.test.ts tests/core/context-pack.test.ts tests/surface/lesson-retired.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the real path of a lesson source and `path.join(root, ref)` are not equal under `path.relative` but are equal under `toLowerCase()`, and no component of `ref` below the root is a link, `loadContextPack` shall read that source.
  - R2. WHEN the two paths are equal under `toLowerCase()` only and a component of `ref` below the root is a link, `loadContextPack` shall throw `Context lesson source resolves outside its allowed location` before any source is read.
  - R3. WHEN the two paths are equal under `path.relative`, or differ under `toLowerCase()`, `loadContextPack` shall check the lesson source as on main.
  - R4. `changelog.d/T0-LESSON-CASING-MACOS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/context-pack.test.ts`, new test `T0-LESSON-CASING-MACOS acceptance 1`. It writes `docs/lessons.md`, replaces `path.relative` by one that returns a non-empty path for two paths that differ only in letter case (POSIX `path.relative` on macOS), and loads the pack; `lessons` holds the line. RED on main. [R1] [dod arm 2]
  - 2. Same file, `acceptance 2`. Under the same replacement, `docs/LESSONS.md` is a junction or directory link, and `fs.realpathSync.native` returns `<root>/docs/lessons.md` for it. `loadContextPack` throws the R2 message. [R2] [dod arm 2]
  - 3. Every other test of the DoD files passes with no line changed, among them the casing test at `context-pack.test.ts:245` and the lesson-link refusals at `:63` and `:154`. [R3] [dod arm 2]
  - 4. The fragment of R4 states the deliverable (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R4] [dod arm 2]
depends_on: []
budget: 50
tdd: true
diagnosis:
  root_cause: "`resolve` in `loadContextPack` (src/loop/context-pack.ts:131) requires `path.relative(resolved, path.join(root, ref))` to be empty. `resolved` comes from `realpathSync.native` (:124), which returns the on-disk letter case. POSIX `path.relative` keeps letter case and win32 `path.relative` does not, so on a case-insensitive macOS volume `docs/lessons.md` is refused and on Windows it is read."
  same_class: "`isPlan(resolved)` (:117, :131) compares the real path of a plan with the configured `plansDir` through the same `path.relative`, so a plan under a case variant of that directory is refused on macOS and read on Windows; non_goals. `within(resolved, root)` (:130) compares two real paths. evals/runner.ts:85, review/bench.ts:353 and loop/worktree-reclaim.ts:26 compare two real paths, so letter case agrees."
sweep: "git grep at main 14d0be5a for `realpathSync.native` and `path.relative` in src/: context-pack.ts:114, :116, :117, :124, :131; evals/runner.ts:85, :210; review/bench.ts:338, :353, :468, :640, :729; loop/worktree-reclaim.ts:26, :36; state/paths.ts:216. Only context-pack.ts compares a real path with a path built from a fixed name: the lesson check at :131 and the plan check `isPlan` (:117), which same_class names. Tests: context-pack.test.ts:63, :154 (lesson links refused), :245 (casing, failing on macOS in CI runs 47640664538 and 47779059914)."
non_goals:
  - "a plan file under a case variant of `plansDir` or `docs/plans`: refused on macOS as on main; a follow-up issue"
  - "a change to the macOS CI job, which stays not required: as on main"
hygiene: "Issue 819. Decision: fix the code, not the test. The casing test came with the context pack (PR 146) and states the intended behaviour, and Windows already reads that file. The link check stays, so a case-sensitive filesystem still refuses `docs/LESSONS.md` as a link to `docs/lessons.md`. Fifteen newest lessons of docs/LESSONS.md checked on 2026-12-07: replace node:fs functions on the default import and call syncBuiltinESMExports, restore in a finally (T0-WORKTREE-PATH-ONE); guard-sweep the case comparison and the link check on items 1 and 2 (T0-JOURNAL-PAYLOAD-AUDIT); keep each clause its own assertion (T1-SHIP-SCAN); wait for the DoD exit and check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL); the rest do not apply. DoD tests on main 14d0be5a, without typecheck: 11 s, 36 tests, 0 fail, 1 skipped. No new module or export. No verify-card-run-writes file; no busy file. After merge, check the check-macos job of the push run on main; close issue 819 when the test at :245 passes there. Estimate: context-pack.ts 8, test 35, changelog 1; 44."
---

# T0-LESSON-CASING-MACOS

From issue 819.

## Deliverable
A lesson source stored as `docs/lessons.md` on a case-insensitive filesystem is read on macOS as it is on Windows, and a link at `docs/LESSONS.md` is still refused.

## Cause
macOS CI run 47640664538: the test at `tests/scenarios/context-pack.test.ts:245` throws `Context lesson source resolves outside its allowed location` at `src/loop/context-pack.ts:131`. `path.posix.relative('/r/docs/lessons.md', '/r/docs/LESSONS.md')` is `../LESSONS.md`. `path.win32.relative` of the same two paths is empty.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/context-pack.test.ts tests/scenarios/context-pack-one-process.test.ts tests/core/context-pack.test.ts tests/surface/lesson-retired.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on main and passes after; item 2 and every other DoD test pass.

## Attempt evidence
Build attempt 1 on Windows 11, base origin/main f6be4afc. RED receipt `bc984b23:T0-LESSON-CASING-MACOS acceptance 1`: it threw `Context lesson source resolves outside its allowed location` on main. Acceptance 1 then gained a second row, a real path `docs/other.md` that differs in more than letter case; the first row still fails on main.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-LESSON-CASING-MACOS acceptance 1` in `tests/scenarios/context-pack.test.ts` | pass (failed at RED) |
| 2 | `T0-LESSON-CASING-MACOS acceptance 2`, rows `docs/LESSONS.md` junction and `docs` junction | pass |
| 3 | every other test of the DoD files, no line changed, among them `:245`, `:63` and `:154` | pass, 37 of 38, 1 skipped (Windows short-name test) |
| 4 | `changelog.d/T0-LESSON-CASING-MACOS.md`; `tests/surface/changelog-fragments.test.ts` | pass |

Guard sweep (each loosened form run against `tests/scenarios/context-pack.test.ts`, then restored):

| Guard | Loosened form | Failing test |
|---|---|---|
| `sameIgnoringCase` letter-case comparison | always true | acceptance 1, row `docs/other.md` |
| `linkBelow` link check | always false | acceptance 2 |
| `linkBelow` checks every component below the root | checks the last component only | acceptance 2, row `docs` |
| the case branch in `resolve` | removed (check as on main) | acceptance 1 |

## PR summary

### What
On a case-insensitive filesystem, the context pack now reads a lesson file stored as `docs/lessons.md`. Before, macOS refused it with `Context lesson source resolves outside its allowed location`, and Windows read it.

### Why / Intent
Issue 819: the casing test at `tests/scenarios/context-pack.test.ts:245` fails on the macOS CI job. The card fixes the code, not the test, because the test states the intended behaviour.

### How / Behaviour
`resolve` in `loadContextPack` keeps its `path.relative` check. When that check fails, the source is still read if the two paths differ only in letter case (`sameIgnoringCase`) and no component of the reference below the root is a link (`linkBelow`).
`sameIgnoringCase` is a module function, so a later card can call it for the plan check.

### System impact
CLI/API/state compatibility: No command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: The case branch adds at most two `lstat` calls for each lesson source. It runs only when the first check fails.
Concurrency and locking: Not applicable: no lock is taken; the read of the opened handle still checks its path.

### Security
Permissions and trust boundaries: A link at `docs/LESSONS.md` or at `docs` is still refused. A real path that differs in more than letter case is still refused.
Untrusted input: The references are fixed names; the real path comes from `realpathSync.native`.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
Acceptance 1 replaces `path.relative` by a case-keeping form, as on macOS, and expects the lesson line. Acceptance 2 expects the refusal for a link at the file and at its directory.
Failure cases: a link at the file, a link at its directory, and a real path with another name.
Evidence and verification limits: The DoD passed on Windows 11. The macOS job runs in CI and is not a required check.

### Risk
Low: the change adds one accepted case and keeps the link refusal.
Failure and detection: A wrong acceptance reads the lesson file into the pack; a wrong refusal throws the message above.
Rollback and state recovery: Revert the commit. The change writes no state.

### Ownership
Card T0-LESSON-CASING-MACOS, goal g-20261207202900-7e3087, issue 819.

### Docs
Not applicable: no documented behaviour changes; the changelog fragment records the fix.
