---
id: T0-PLAN-CASING-MACOS
title: "On a case-insensitive filesystem, a plan file whose real path differs from its reference only in letter case is read when no component of its path is a link (issue 870)"
status: merged
branch: T0-PLAN-CASING-MACOS
worktree: D:\wt\AIDLC\T0-PLAN-CASING-MACOS
allow_paths:
  - src/loop/context-pack.ts
  - tests/scenarios/context-pack.test.ts
  - changelog.d/T0-PLAN-CASING-MACOS.md
  - specs/tasks/T0-PLAN-CASING-MACOS.md
dod_command: npm run typecheck && node --test tests/scenarios/context-pack.test.ts tests/scenarios/context-pack-one-process.test.ts tests/core/context-pack.test.ts tests/surface/lesson-retired.test.ts tests/surface/changelog-fragments.test.ts tests/surface/bench.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7" tests/surface/review-bench.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the real path of the plan file fails `isPlan`, equals `path.resolve(root, <plan file>)` under `toLowerCase()`, and no component of that path below the root is a link, `loadContextPack` shall read the plan.
  - R2. WHEN the two paths of R1 are equal under `toLowerCase()` only and a component of `path.resolve(root, <plan file>)` below the root is a link, `loadContextPack` shall throw `Context plan source resolves outside its allowed location`.
  - R3. WHEN the real path of the plan file passes `isPlan`, or differs from `path.resolve(root, <plan file>)` under `toLowerCase()`, `loadContextPack` shall check the plan as on main.
  - R4. The plan check of R1 and R2 shall call the function that the lesson check of T0-LESSON-CASING-MACOS calls for its letter-case and link comparison, with no second copy of that comparison.
  - R5. `changelog.d/T0-PLAN-CASING-MACOS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/context-pack.test.ts`, new test `T0-PLAN-CASING-MACOS acceptance 1`; it skips on a case-sensitive filesystem. The plan is stored as `Plans/plan.md`; the card names `plans/plan.md` with the default `plansDir`. `path.relative` is replaced by a case-sensitive one: the saved `path.posix.relative` of both paths with `/` separators, its result with `path.sep` separators. `planSection` is the plan text. RED on main (the R2 message). [R1] [dod arm 2]
  - 2. Same file, `T0-PLAN-CASING-MACOS acceptance 2`, on every host. Under the same replacement, `plans/sub` is a junction or directory link to a directory of the repository, and `fs.realpathSync.native` returns `<root>/Plans/sub/plan.md` for `<root>/plans/sub/plan.md`. `loadContextPack` throws the whole R2 message. Passes on main. [R2] [dod arm 2]
  - 3. Every other test that the DoD selects passes with no line changed, among them the plan link tests (`context-pack.test.ts:103-137` and `:146-152` at a230896a), the `plansDir` test (:229-242) and the tests of the two cards in `depends_on`. [R3] [dod arm 2] [dod arm 3]
  - 4. One function serves the comparison of R4 for both checks (reviewer-verified against the diff). [R4]
  - 5. The fragment of R5 states the deliverable (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R5] [dod arm 2]
depends_on: [T0-LESSON-CASING-MACOS]
budget: 60
tdd: true
diagnosis:
  root_cause: "`isPlan(resolved)` (src/loop/context-pack.ts:117, :131) compares the real path from `realpathSync.native` (:124), in on-disk letter case, with the configured plan directory through `path.relative` (:116). POSIX `path.relative` keeps letter case and win32 does not, so macOS refuses a plan under `Plans/` that the card names under `plans/`, and Windows reads it."
  same_class: "The lesson check at :131 has the same fault; T0-LESSON-CASING-MACOS fixes it and lists `isPlan` as a non-goal. `isPlan(target)` (:122) compares two configured strings; non_goals."
sweep: "Main a230896a. T0-LESSON-CASING-MACOS adds to the lesson check a comparison (equal under `toLowerCase()`, no link component of the reference below the root) and names no function, so this card calls it or moves it into one function. Probe, Windows, Node 22.23.1: with `Plans/plan.md` on disk, `realpathSync.native('<root>/plans/plan.md')` is `<root>/Plans/plan.md`; `path.win32.relative('<root>/plans', <that>)` is `plan.md`; the posix form with `/` is `../Plans/plan.md`. Readers of the whole src or tests tree outside check:tree: bench.test.ts and review-bench.test.ts acceptance 7, in the DoD. Estimate: context-pack.ts 8, test 40, changelog 1; 49."
non_goals:
  - "a plan reference whose directory differs from `plansDir` or `docs/plans` in letter case: refused on macOS and Linux at :122, as on main"
  - "docs/OPERATIONS.md:127: unchanged, since a case variant of the plan directory on a case-insensitive volume is that directory"
  - "the macOS CI job, which stays not required"
hygiene: "Issue 870. Line numbers are from a230896a; both cards in `depends_on` change these files first, so read them again at PREPARE. Lessons (twenty newest, 2026-12-08): replace `path` and node:fs functions on the default import with `syncBuiltinESMExports` and a `finally` restore (T0-WORKTREE-PATH-ONE); one assertion per clause (T1-SHIP-SCAN); rerun the sweep greps at PREPARE (T1-SHIP-PUBLISH). Guard sweep: link check dropped (item 2 fails); comparison of the real path with the root instead of the plan path (item 1 fails). DoD tests on main, without typecheck: 14 s for the context-pack files, 48 s for bench.test.ts."
---

# T0-PLAN-CASING-MACOS

From issue 870.

## Deliverable
A plan file under a case variant of `plansDir` or `docs/plans` is read on a case-insensitive macOS volume, as on Windows; when the case-only match holds but a component of the plan path is a link, the plan is still refused.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/context-pack.test.ts tests/scenarios/context-pack-one-process.test.ts tests/core/context-pack.test.ts tests/surface/lesson-retired.test.ts tests/surface/changelog-fragments.test.ts tests/surface/bench.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7" tests/surface/review-bench.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on main and passes after; item 2 and every other DoD test pass.

## PR summary
### What
On a case-insensitive filesystem such as macOS, the context pack now reads a plan file whose real path differs from its reference only in letter case. Before, `loadContextPack` refused it with `Context plan source resolves outside its allowed location`.

### Why / Intent
Issue 870. A card that names `plans/plan.md` failed on macOS when the folder on disk is `Plans/`. Windows read it, because win32 `path.relative` ignores letter case. The option not taken was a case-insensitive `isPlan`, which would also accept a plan directory that differs in case on a case-sensitive host.

### How / Behaviour
In `src/loop/context-pack.ts`, the plan check and the lesson check now call one closure, `caseVariant`. It accepts the real path when it equals the resolved reference under `toLowerCase()` (`sameIgnoringCase`) and no component of the resolved reference below the root is a link (`linkBelow`). The walk uses the normalised path, so an absolute or dot-segment reference walks the real components. A plan whose real path passes `isPlan` is checked as before.

### System impact
Callers of `loadContextPack` get a plan section where macOS refused it. Linux and Windows behaviour does not change.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: a plan that fails `isPlan` and matches under `toLowerCase()` now gets one lstat for each path component. No process or file stays open.
Concurrency and locking: Not applicable: no lock is taken; the read after the check is unchanged.

### Security
Permissions and trust boundaries: a case-only match through a link below the root is still refused, so a link cannot redirect the plan read.
Untrusted input: the plan reference from the card is the input; the root, `isPlan` and link checks still apply.
Secrets and personal data: Not applicable: no new log or record content.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/context-pack.test.ts` adds acceptance 1 and 2 under a case-sensitive `path.relative`. Acceptance 1 reads a plan under `Plans/` named as `plans/plan.md`. Two more acceptance 1 tests read an absolute reference and `plans/missing/../plan.md` (R3 decision 1). Acceptance 2 refuses a case-only match through a junction or directory link.
Failure cases: the link case and a real path with another name (the lesson test row `docs/other.md`) have tests.
Evidence and verification limits: the DoD ran on Windows; acceptance 1 skips on a case-sensitive filesystem. Not verified: no macOS host ran it; the macOS CI job is not required.

### Risk
Low. The change only accepts a path that the case-insensitive filesystem treats as the same file.
Failure and detection: a wrong refusal shows the error `Context plan source resolves outside its allowed location`.
Rollback and state recovery: revert the commit; the change leaves no state.

### Ownership
Card T0-PLAN-CASING-MACOS, issue 870.

### Docs
`changelog.d/T0-PLAN-CASING-MACOS.md`. Not applicable for `docs/OPERATIONS.md`: a case variant of the plan directory on such a volume is that directory.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-PLAN-CASING-MACOS acceptance 1`. RED at 5e63723f: `Context plan source resolves outside its allowed location`. The absolute and dot-segment tests (R3 decision 1): RED at 1fcb150a, `ENOENT` from lstat of `<root>/<root>` and `<root>/plans/missing` | pass after the fix |
| 2 | `T0-PLAN-CASING-MACOS acceptance 2` (passes on main) | pass |
| 3 | DoD, exit 0 in 50 s on Windows (246 + 50 + 1 tests, 0 failed, 1 skipped: POSIX acceptance 5): every other test, no line changed, including both `T0-LESSON-CASING-MACOS` tests | pass |
| 4 | One closure `caseVariant` calls `sameIgnoringCase` and `linkBelow` for both checks | reviewer-verified |
| 5 | `changelog.d/T0-PLAN-CASING-MACOS.md`; `changelog-fragments.test.ts` | pass |

Guards: each loosened in turn against `tests/scenarios/context-pack.test.ts`. G1 link check dropped: plan and lesson acceptance 2 fail. G2 compare with the root, not the reference: plan and lesson acceptance 1 fail. G3 plan check without `caseVariant`: plan acceptance 1 fails. G4 `sameIgnoringCase` dropped: lesson acceptance 1 (`docs/other.md` row) fails; the plan tests do not catch it alone. G5 `&&` to `||` in the plan check: eight tests fail. G6 walk of the raw reference instead of the normalised path: the absolute and dot-segment tests fail.

Repair of R3 decision 1 (F1, raw-plan-reference-walk): the one site is `caseVariant`, which serves both checks. Input forms of the walk, each with its test: a relative normalised plan reference (acceptance 1); an absolute plan reference and a dot-segment plan reference (the two added acceptance 1 tests); a plan reference through a junction or directory link (acceptance 2); a lesson reference, plain and through a link (`T0-LESSON-CASING-MACOS` acceptance 1 and 2). Failure path: lstat runs only on components of a target that `realpathSync.native` resolved, so it does not raise `ENOENT` for these forms.
