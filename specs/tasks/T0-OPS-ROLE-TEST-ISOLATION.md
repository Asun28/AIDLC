---
id: T0-OPS-ROLE-TEST-ISOLATION
title: "The resolveRoles test of ops.test.ts loads its own deploy-only ops file and names the missing package roles (issue 1229)"
status: merged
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
