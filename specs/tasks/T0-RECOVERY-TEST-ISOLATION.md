---
id: T0-RECOVERY-TEST-ISOLATION
title: "The recover() test of goal-store.test.ts builds its own state tree and checks all six cleanup directories and the durable bytes (issue 1232)"
status: todo
branch: T0-RECOVERY-TEST-ISOLATION
worktree: D:\wt\AIDLC\T0-RECOVERY-TEST-ISOLATION
allow_paths:
  - tests/infra/goal-store.test.ts
  - specs/tasks/T0-RECOVERY-TEST-ISOLATION.md
dod_command: npm run typecheck && node --test --test-name-pattern "removes interrupted temporary writes across" tests/infra/goal-store.test.ts && node --test tests/infra/goal-store.test.ts tests/infra/store.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The test `recover() removes interrupted temporary writes across the state tree` shall create its own `tmpDir`, `ensureStatePaths` and `GoalStore`, and save goal `goal-a`, card run `T1-ALPHA` and release `rel-1` itself.
  - R2. The test shall write one temporary sibling in each of goals, `cards/goal-a`, releases, operations, leases and reviewQueue, and assert that `recover()` returns exactly those six paths and removes each.
  - R3. The test shall assert that the goal, card-run and release files keep the bytes read before recovery, while the sibling of each holds that record without its last newline.
  - R4. The card shall keep the test's name and its five assertions from main, and change no other test and no file under `src/`.
acceptance:
  - 1. The changed test passes when run alone (`--test-name-pattern`) on unchanged `src/`. [R1] [dod arm 2]
  - 2. The changed test and every other test of both DoD files pass on unchanged `src/`. [R2] [R3] [dod arm 3]
  - 3. Mutant sweep, in the attempt evidence. Each mutant of the Mutants table, applied alone in a disposable checkout of the candidate, fails the changed test at the assertion its row names. [R2] [R3]
  - 4. Reviewer-verified against the diff: R4. [R4]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 25
tdd: false
sweep: "Main 55edbaa5. `GoalStore.recover` src/state/goal-store.ts:151-161, `recoverInterruptedWrites` src/state/store.ts:183-193, the test tests/infra/goal-store.test.ts:79-93: unchanged since the issue's commit 85278e07. Run alone, main's test fails with ENOENT."
forbid:
  - network
  - credentials
non_goals:
  - "`interruptedWritesReport` of `aidlc doctor`, a separate reader the issue does not name"
hygiene: "Issue 1232, from the test audit of 85278e07. Lessons T0-TEST-GIT-HELPER and T0-CARDS-VALIDATE-WORKTREE apply to the mutant anchors. The verify-card-run-writes coverage names goal-store.ts and store.ts; this card changes neither and no write, so its check does not apply. No behaviour changes: no changelog fragment, no document change."
doc_sync: none
---

# T0-RECOVERY-TEST-ISOLATION

Issue: 1232

## Deliverable
The `recover()` test of `tests/infra/goal-store.test.ts` passes alone and fails when `recover()` skips operations, leases or reviewQueue, which main's two DoD files pass.

## Mutants
Lines on 55edbaa5. M1 is the issue's. Refuse a mutant unless its anchor occurs exactly once in its file.

| Id | Change | Fails at |
|---|---|---|
| M1 | `this.paths.operations` dropped from `dirs` (goal-store.ts:152) | the six-path assertion |
| M2 | `this.paths.leases` dropped (:152) | the six-path assertion |
| M3 | `this.paths.reviewQueue` dropped (:152) | the six-path assertion |
| M4 | `this.paths.goals` dropped (:152) | the six-path assertion |
| M5 | `this.paths.releases` dropped (:152) | the six-path assertion |
| M6 | the cards loop made `void readDirNames(this.paths.cards);` (:153) | the six-path assertion |
| M7 | `recoverInterruptedWrites(d)` made `found` (:157) | the removal assertion |
| M8 | `unlinkSync(file)` made `renameSync(file, file.replace(/\.tmp-\d+-[a-f0-9]{8}$/, ''))` (store.ts:187) | the byte assertion |

Main's two files pass M1 to M3. Under M8 the changed test's id assertions pass, so only its byte assertion fails. No cleanup mutant reaches the second-recovery assertion once every sibling is removed.

## Mutation evidence replacing RED
The changed test passes on main's `src/`, so the card sets `tdd: false` and the loop asks no RED receipt. `aidlc card attempt` records the success with `--dod-receipt` alone. Run each mutant in a detached `git worktree add` of the candidate with a `node_modules` junction, never in the card worktree. Record each result in `## Attempt evidence`.

## Shared hunks
None: no open card lists `tests/infra/goal-store.test.ts` (`aidlc cards impact`).

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. The card PR, run records included, stays at most 99 changed lines. The card is registered on main first, so the PR changes this file by run records only. The prototype has 18 lines outside the card file. That leaves 81 lines for run records and R3 repairs, or 74 at the budget of 25. Recent card PRs wrote 30 to 46 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test --test-name-pattern "removes interrupted temporary writes across" tests/infra/goal-store.test.ts && node --test tests/infra/goal-store.test.ts tests/infra/store.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 pass. The isolated run lists the changed test as `ok`; a pattern that matches no test also exits 0.

## Draft evidence
In `_local/orch-2026-12-19/issue-1232/`, Windows 11, Node 22.23.1, on 55edbaa5. Main's test run alone fails with ENOENT (`before-isolated.txt`). The prototype adds 16 lines and deletes 2 (`proto.diff`). DoD exit 0 in 35 s: `check:tree` 470 of 470, the isolated run 1 of 1, then 33 pass and 2 POSIX-only skips (`dod.txt`). Each of M1 to M8 fails the changed test at its row's assertion (`mutants.txt`). G1: under M8, the test without the byte assertion passes.

## PR summary

### What
The `recover()` test of `tests/infra/goal-store.test.ts` builds its own state tree and passes when run alone. It now checks all six cleanup directories and the bytes of the durable records.

### Why / Intent
Issue 1232: the test used records that earlier tests saved, so it failed alone with ENOENT. It checked three of six directories, so `recover()` could skip operations, leases or reviewQueue and pass.

### How / Behaviour
The test makes its own `tmpDir`, `GoalStore`, goal, card run and release. It writes one temporary sibling in each of the six directories. A durable record's sibling holds that record without its last newline. So a `recover()` that adopts the sibling, not removes it, changes the record's bytes.

### System impact
Only one test changes; no file under `src/` changes.
CLI/API/state compatibility: Not applicable: no command, option or stored record changes.
Performance and resource lifetime: the test removes its temporary directory in `t.after`.
Concurrency and locking: Not applicable: the test uses its own directory and takes no lock.

### Security
Permissions and trust boundaries: Not applicable: test code only.
Untrusted input: Not applicable: the test writes fixed synthetic records.
Secrets and personal data: Not applicable: no secret or personal data is used.
Dependency changes: Not applicable: no package changes.

### Tests and review
The test keeps its name and its five assertions, adds three sibling paths and one byte assertion.
Failure cases: eight mutants of `recover()` and `recoverInterruptedWrites`, listed in the card, each fail the changed test.
Evidence and verification limits: the DoD passed on Windows 11, Node 22. CI runs the full suite on Linux.

### Risk
Low: test code only.
Failure and detection: a later change that skips a cleanup directory fails this test in CI.
Rollback and state recovery: revert the commit. The change leaves no state behind.

### Ownership
Card T0-RECOVERY-TEST-ISOLATION, goal g-20261219183158-c8a0b3, issue 1232.

### Docs
Not applicable: no behaviour changes, so no changelog fragment and no document change.

## Attempt evidence
No RED: `tdd: false`. The test change is commit 3cf847fc; it equals the prototype. Mutant sweep on 3cf847fc in the detached worktree D:/k/m1232 with a `node_modules` junction, removed afterwards. Each anchor occurred once. M1 to M3 pass main's two files (33 pass, 2 skips). The changed test fails at line 100 (six paths) under M1 to M6, at line 101 (removal) under M7 and at line 105 (bytes) under M8. Evidence: `_local/lanes/T0-RECOVERY-TEST-ISOLATION/mutants.txt`.
Guard sweep. G1, the byte assertion: under M8, the test without it passes (17 of 17), and with it fails at line 105. The sibling content `bytes[i]?.subarray(0, -1)`: loosened to `'{'`, M8 still fails, but at a read with MALFORMED_JSON (main's form, `mutants.txt` M8 (a)); the truncated record keeps the id assertions passing, so only the byte assertion catches M8.

| Item | Proof | Result |
|---|---|---|
| 1 | DoD arm 2: `ok 1 - recover() removes interrupted temporary writes across the state tree`, tests 1, pass 1 | pass |
| 2 | DoD arm 3: tests 35, pass 33, fail 0, 2 POSIX-only skips | pass |
| 3 | Mutant sweep above: M1 to M8 each fail at the row's assertion | pass |
| 4 | `git diff origin/main --stat`: one test and this card; name and five assertions kept | reviewer |
| 5 | DoD arm 1: `tsc` clean, `check:tree` 470 of 470 | pass |
