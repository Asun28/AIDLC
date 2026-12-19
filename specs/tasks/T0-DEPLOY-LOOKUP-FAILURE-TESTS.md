---
id: T0-DEPLOY-LOOKUP-FAILURE-TESTS
title: "Ops and release tests check that a status lookup that exits 1 or times out while printing success stays UNKNOWN and the staging attempt waits (issue 1231)"
status: todo
branch: T0-DEPLOY-LOOKUP-FAILURE-TESTS
worktree: D:\wt\AIDLC\T0-DEPLOY-LOOKUP-FAILURE-TESTS
allow_paths:
  - tests/infra/ops.test.ts
  - tests/scenarios/release.test.ts
  - specs/tasks/T0-DEPLOY-LOOKUP-FAILURE-TESTS.md
dod_command: npm run typecheck && node --test tests/infra/ops.test.ts tests/scenarios/release.test.ts tests/scenarios/release-async-no-id.test.ts tests/scenarios/ops-cwd.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. A new test of `tests/infra/ops.test.ts` shall assert that `lookupOperation` with stdout `state: SUCCEEDED` gives status `UNKNOWN` and detail `status lookup failed` at exit 1, and at exit 0 with `timedOut: true`.
  - R2. The test of R1 shall assert that `lookupOperation` at exit 0 with stdout lines `state: SUCCEEDED` and `state: FAILED` gives status `failed`.
  - R3. A new test of `tests/scenarios/release.test.ts` shall drive an async staging deploy to `running`, make only the status command exit 1 with stdout `succeeded`, and assert that the next `release next` waits on `unknown:<deploy id>`.
  - R4. The test of R3 shall assert that the ledger holds one deploy, UNKNOWN; the stored attempt's only step is `stage-deploy`, UNKNOWN; the goal's staging stage is `pending`; and the runner ran `deploy-cmd`, then `status-cmd`, and nothing else.
  - R5. The card shall leave every existing line of both test files, Q18 included, and every file under `src/` unchanged.
acceptance:
  - 1. The new test `T0-DEPLOY-LOOKUP-FAILURE-TESTS acceptance 1` passes on unchanged `src/`. [R1] [R2] [dod arm 2]
  - 2. The new test `T0-DEPLOY-LOOKUP-FAILURE-TESTS acceptance 2` passes on unchanged `src/`. [R3] [R4] [dod arm 2]
  - 3. Mutant sweep, in the attempt evidence. Each mutant of the Mutants table, applied alone in a disposable checkout of the candidate, fails each test that its row names. [R1] [R2] [R3] [R4]
  - 4. Every existing test of the four DoD files passes. No existing line of either test file changes (reviewer-verified). [R5] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-RECONCILE-KEEP-TERMINAL]
budget: 47
tdd: false
sweep: "Main 9a68f5cb. `src/delivery/ops.ts`: `lookupOperation` :228-240, its exit guard :234, its pattern order :236-237. `src/loop/release-runner.ts`: the step sync :298. These files, both test files and `tests/scenarios/_harness.ts` are unchanged since the issue's commit 85278e07. Open cards on them: see Shared hunks."
forbid:
  - network
  - credentials
  - "a real deploy, migration or rollback command"
non_goals:
  - "issue 1209, migration evidence: it waits for an owner decision"
  - "the mutants `lookupOperation` exit guard deleted (:234) and an UNKNOWN lookup reconciled as `running` (release-runner.ts:290): main's ops-cwd and release-async-no-id tests already fail on them"
hygiene: "Issue 1231, from the test audit of 85278e07. Lessons T0-TEST-GIT-HELPER and T0-CARDS-VALIDATE-WORKTREE apply to the mutant anchors. No behaviour of aidlc changes, so no changelog fragment and no document change."
doc_sync: none
---

# T0-DEPLOY-LOOKUP-FAILURE-TESTS

Issue: 1231

## Deliverable
`tests/infra/ops.test.ts` and `tests/scenarios/release.test.ts` fail on four one-line mutants of the status lookup path that main's four DoD files pass.

## Mutants
Lines on 9a68f5cb. M1 and M2 are the issue's. Each anchor occurs once in its file. Each row names the assertion that fails first.

| Id | Change | Fails |
|---|---|---|
| M1 | `receipt.exitCode !== 0` made `receipt.exitCode === null` (src/delivery/ops.ts:234) | acceptance 1, exit 1 row; acceptance 2, the wait |
| M2 | `receipt.timedOut` dropped from the same guard (:234) | acceptance 1, `timedOut` row |
| M3 | the `successPattern` check moved above the `failurePattern` check (:236-237) | acceptance 1, row with both patterns |
| M4 | `op.status === 'UNKNOWN' ? 'UNKNOWN' : 'running'` made `'running'` (src/loop/release-runner.ts:298) | acceptance 2, the stored step |

## Mutation evidence replacing RED
The new tests pass on main, so the card sets `tdd: false` and the loop asks no RED receipt. `aidlc card attempt` records the success with `--dod-receipt` alone. Run each mutant in a detached `git worktree add` of the candidate with a `node_modules` junction, never in the card worktree. Refuse a mutant whose anchor is absent. Record each result in `## Attempt evidence`.

## Shared hunks
T0-RELEASE-ATTEMPT-LEASE and T0-RECONCILE-KEEP-TERMINAL run first, in that order. Issue 1229 follows in ops.test.ts. Hunks on 9a68f5cb:
- ops.test.ts: a test after the `lookupOperation` test, which ends at line 125. Issue 1229 changes the `resolveRoles` test, lines 40-53.
- release.test.ts: a test after the last test, which ends at line 584. T0-RECONCILE-KEEP-TERMINAL adds an import after line 7 and a test after line 131. This card wraps `opsRunner` and needs neither.
- No src hunk. T0-RECONCILE-KEEP-TERMINAL changes release-runner.ts lines 290-291, not M4's line 298.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. The card PR, run records included, stays at most 99 changed lines. The card is registered on main first, so the PR changes this file by run records only. The prototype has 41 lines outside the card file. That leaves 58 lines for run records and R3 repairs, or 52 at the budget of 47. Recent card PRs wrote 30 to 46 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/ops.test.ts tests/scenarios/release.test.ts tests/scenarios/release-async-no-id.test.ts tests/scenarios/ops-cwd.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 4 pass, and the typecheck is clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1231/`, Windows 11, on 9a68f5cb. The prototype adds 41 lines and deletes none (`proto.diff`). It passes the four files, 51 of 51 (`green-main.txt`). `git merge-file` onto 9a68f5cb with both earlier prototypes applied has no conflict (`merge.txt`). There, DoD exit 0: `check:tree` 470 of 470, then 52 of 52 (`dod.txt`). Each of M1 to M4 typechecks and passes every existing test of the four files. Each fails the tests its row names on both bases (`mutants.txt`, `mutants-main.txt`). On the stacked base, each fails first at the assertion its row names (`mutants-rows.txt`).

## PR summary
### What
Two new tests pin the deploy status lookup path. Only test files and this card change.
### Why / Intent
Issue 1231: no test failed when a lookup that exits 1 or times out but prints success was read as success. No test failed when an UNKNOWN operation synced to a running step.
### How / Behaviour
`ops.test.ts` checks `lookupOperation` on three scripted receipts. `release.test.ts` wraps `opsRunner` so only `status-cmd` exits 1, then checks the wait, ledger, attempt step, stage and runner calls.
### System impact
CLI/API/state compatibility: Not applicable: `src/` does not change.
Performance and resource lifetime: Not applicable: tests only, with scripted runners.
Concurrency and locking: Not applicable: no new lock or process.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.
### Tests and review
Four one-line mutants of `src/` each fail a new test at the assertion the card names. No real deploy, migration or rollback runs.
Failure cases: exit 1 and timeout with success output; success and failure lines together; an UNKNOWN step sync.
Evidence and verification limits: the DoD and the sweep ran on Windows; CI runs the full suite.
### Risk
Low: the change adds tests and changes no existing line.
Failure and detection: a regression of the four mutants fails CI.
Rollback and state recovery: revert the commit; no stored state changes.
### Ownership
Card T0-DEPLOY-LOOKUP-FAILURE-TESTS, goal g-20261219220442-c32cac, issue 1231.
### Docs
Not applicable: no behaviour change.

## Attempt evidence
`tdd: false`; the mutant sweep replaces RED. Candidate tests at 498b47a3 on d79939da.
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-DEPLOY-LOOKUP-FAILURE-TESTS acceptance 1` | pass |
| 2 | `T0-DEPLOY-LOOKUP-FAILURE-TESTS acceptance 2` | pass |
| 3 | sweep below, detached worktree of 498b47a3, removed after | each mutant fails as named |
| 4 | the rest of the four DoD files; `git diff` adds lines only | 52 of 52 pass |
| 5 | `npm run typecheck` with `check:tree` | clean, 470 of 470 |
Sweep: M1 fails item 1 at the exit 1 row and item 2 at the wait. M2 fails item 1 at the `timedOut` row. M3 fails item 1 at the row with both patterns. M4 fails item 2 at the stored step, `running` for `UNKNOWN`. Each passes every existing test of the four files.
