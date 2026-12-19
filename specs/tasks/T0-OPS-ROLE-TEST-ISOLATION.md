---
id: T0-OPS-ROLE-TEST-ISOLATION
title: "The resolveRoles test of ops.test.ts loads its own deploy-only ops file and names the missing package roles (issue 1229)"
status: todo
branch: T0-OPS-ROLE-TEST-ISOLATION
worktree: D:\wt\AIDLC\T0-OPS-ROLE-TEST-ISOLATION
allow_paths:
  - tests/infra/ops.test.ts
  - specs/tasks/T0-OPS-ROLE-TEST-ISOLATION.md
dod_command: npm run typecheck && node --test --test-name-pattern "resolveRoles reports" tests/infra/ops.test.ts && node --test tests/infra/ops.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The test `resolveRoles reports each required role ...` shall create its own `tmpDir`, write a deploy-only `OPS_CONFIG_FILE` there, load it, and assert that `load.status` is `configured`.
  - R2. The test shall assert that `resolveRoles` on a not-configured load for target `package` returns the roles `build` and `package`, in that order, each `NOT CONFIGURED`.
  - R3. The card shall keep the test's name and every assertion it has on main, and change no other test and no file under `src/`.
acceptance:
  - 1. The changed test passes when run alone (`--test-name-pattern`) on unchanged `src/`. [R1] [dod arm 2]
  - 2. Every test of `tests/infra/ops.test.ts` passes on unchanged `src/`. [R1] [R2] [dod arm 3]
  - 3. Mutant sweep, in the attempt evidence. Each mutant of the Mutants table, applied alone in a disposable checkout of the candidate, fails the changed test run alone at the assertion its row names. [R1] [R2]
  - 4. Reviewer-verified against the diff: R3. [R3]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-DEPLOY-LOOKUP-FAILURE-TESTS]
budget: 15
tdd: false
sweep: "Main f1f05e84. `REQUIRED_ROLES` src/delivery/ops.ts:113-118, `resolveRoles` :127-134, the test tests/infra/ops.test.ts:40-67: unchanged since the issue's commit 85278e07. Run alone, main's test fails: `deploy` reads `NOT CONFIGURED`."
forbid:
  - network
  - credentials
non_goals:
  - "the shared `dir` of the other tests of the suite: the issue names only the role test"
hygiene: "Issue 1229, from the test audit of 85278e07. Lessons T0-TEST-GIT-HELPER and T0-CARDS-VALIDATE-WORKTREE apply to the mutant anchors. No behaviour changes: no changelog fragment, no document change."
doc_sync: none
---

# T0-OPS-ROLE-TEST-ISOLATION

Issue: 1229

## Deliverable
The `resolveRoles` test of `tests/infra/ops.test.ts` passes alone and fails on mutants M1 and M2, which main's file passes.

## Mutants
Lines of `src/delivery/ops.ts` on f1f05e84. M1 is the issue's. Refuse a mutant unless its anchor occurs exactly once in its file.

| Id | Change | Fails at |
|---|---|---|
| M1 | `roles };` made `roles: load.status === 'configured' ? roles : [] };` (:133) | the package roles by name |
| M2 | `package: ['build', 'package']` made `['build']` (:114) | the package roles by name |
| M3 | `'environment', 'health'],` made `'environment'],` (:115) | the staging role vector |
| M4 | `'health', 'recover'],` made `'health'],` (:116) | the production roles |
| M5 | `return binding ?` made `return load.status === 'configured' ?` (:131) | `staging.ok` |
| M6 | `roles.every(` made `roles.some(` (:133) | `staging.ok` |
| M7 | the `unreadable` guard deleted (:128) | `unreadable.roles` empty |

## Mutation evidence replacing RED
The changed test passes on main's `src/`, so the card sets `tdd: false` and the loop asks no RED receipt. `aidlc card attempt` records the success with `--dod-receipt` alone. Run each mutant in a detached `git worktree add` of the candidate with a `node_modules` junction, never in the card worktree. Record each result in `## Attempt evidence`.

## Shared hunks
T0-DEPLOY-LOOKUP-FAILURE-TESTS runs first. Its prerequisites T0-RELEASE-ATTEMPT-LEASE and T0-RECONCILE-KEEP-TERMINAL do not change `tests/infra/ops.test.ts`. Hunks of that file on f1f05e84:
- This card changes lines 40-41 and adds one line after line 56.
- T0-DEPLOY-LOOKUP-FAILURE-TESTS adds a test after line 125.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. The card PR, run records included, stays at most 99 changed lines. The card is registered on main first, so the PR changes this file by run records only. The prototype has 9 lines outside the card file. That leaves 90 lines for run records and R3 repairs, or 84 at the budget of 15. Recent card PRs wrote 30 to 46 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test --test-name-pattern "resolveRoles reports" tests/infra/ops.test.ts && node --test tests/infra/ops.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 pass. The isolated run lists the changed test as `ok`; a pattern that matches no test also exits 0.

## Draft evidence
In `_local/orch-2026-12-19/issue-1229/`, Windows 11, Node 22.23.1, on f1f05e84. Main's test run alone fails at the staging role vector (`before-isolated.txt`). The prototype adds 7 lines and deletes 2 (`proto.diff`). DoD exit 0 in 39 s: `check:tree` 470 of 470, the isolated run 1 of 1, then 13 of 13 (`dod.txt`). Each of M1 to M7 typechecks and fails the changed test at its row's assertion (`mutants.txt`). G1: under M1, the test without the by-name assertion passes. `git merge-file` with the T0-DEPLOY-LOOKUP-FAILURE-TESTS prototype has no conflict; on the merge, the isolated run passes and the file passes 14 of 14 (`merge.txt`).

## PR summary

### What
The `resolveRoles` test of `tests/infra/ops.test.ts` loads its own deploy-only ops file and passes when run alone. It now names the missing package roles.

### Why / Intent
Issue 1229: the test loaded the ops file that an earlier test wrote, so it failed alone. It checked only that each package role is NOT CONFIGURED, so an empty role list passed.

### How / Behaviour
The test makes its own `tmpDir` and writes an ops file with one `deploy` binding. It asserts the load is `configured`. It asserts the roles `build` and `package`, in that order, for a not-configured load.

### System impact
Only one test changes; no file under `src/` changes.
CLI/API/state compatibility: Not applicable: no command, option or stored record changes.
Performance and resource lifetime: the test removes its temporary directory in `t.after`.
Concurrency and locking: Not applicable: the test uses its own directory and takes no lock.

### Security
Permissions and trust boundaries: Not applicable: test code only.
Untrusted input: Not applicable: the test writes a fixed synthetic ops file.
Secrets and personal data: Not applicable: no secret or personal data is used.
Dependency changes: Not applicable: no package changes.

### Tests and review
The test keeps its name and every assertion, and adds a load status assertion and a by-name role assertion.
Failure cases: seven mutants of `resolveRoles` and `REQUIRED_ROLES`, listed in the card, each fail the changed test.
Evidence and verification limits: the DoD passed on Windows 11, Node 22. CI runs the full suite on Linux.

### Risk
Low: test code only.
Failure and detection: a later change that drops a package role or the role list fails this test in CI.
Rollback and state recovery: revert the commit. The change leaves no state behind.

### Ownership
Card T0-OPS-ROLE-TEST-ISOLATION, goal g-20261219223129-f3ffea, issue 1229.

### Docs
Not applicable: no behaviour changes, so no changelog fragment and no document change.

## Attempt evidence
No RED: `tdd: false`. The test change is commit 1e3a3e7d; it equals the prototype on a68615c7. Main's file, run alone, fails at line 44, the staging role vector (`main-file.txt`). Mutant sweep on 1e3a3e7d in the detached worktree D:/wt/AIDLC/mut-ops-role with a `node_modules` junction, removed afterwards. Each anchor occurred once, and each mutant typechecks. The changed test, run alone, fails at line 61 (package roles by name) under M1 and M2, line 48 (staging role vector) under M3, line 58 (production roles) under M4, line 47 (`staging.ok`) under M5 and M6, and line 65 (`unreadable.roles` empty) under M7. Main's file run whole passes M1 and M2 (14 of 14). Evidence: `_local/lanes/T0-OPS-ROLE-TEST-ISOLATION/mutants.txt`, `main-file.txt`.
Guard sweep. G1, the by-name assertion: under M1, the test without it passes (1 of 1), and with it fails at line 61. G2, the load status assertion: equivalent for the sweep; with a configured load, M5 and M6 already fail at line 47, and it only reports a bad fixture earlier.

| Item | Proof | Result |
|---|---|---|
| 1 | DoD arm 2: `ok 1 - resolveRoles reports each required role ...`, tests 1, pass 1 | pass |
| 2 | DoD arm 3: tests 14, pass 14, fail 0 | pass |
| 3 | Mutant sweep above: M1 to M7 each fail at the row's assertion | pass |
| 4 | `git diff origin/main --stat`: one test and this card; name and assertions kept | reviewer |
| 5 | DoD arm 1: `tsc` clean, `check:tree` 470 of 470 | pass |
