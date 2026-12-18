---
id: T0-ASYNC-DEPLOY-NO-ID
title: "An asynchronous release step whose output names no provider operation id is UNKNOWN, and from the attempt deadline a release operation still running waits with the reconcile commands until the grace ends, then stops the attempt for time (issue 1114)"
status: todo
branch: T0-ASYNC-DEPLOY-NO-ID
worktree: D:\wt\AIDLC\T0-ASYNC-DEPLOY-NO-ID
allow_paths:
  - src/loop/release-runner.ts
  - tests/scenarios/release-async-no-id.test.ts
  - changelog.d/T0-ASYNC-DEPLOY-NO-ID.md
  - specs/tasks/T0-ASYNC-DEPLOY-NO-ID.md
dod_command: npm run typecheck && node --test tests/scenarios/release-async-no-id.test.ts tests/scenarios/release.test.ts tests/scenarios/release-reissue.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the command of a deploy or recover step reports `issued` and names no provider operation id, THEN the release runner shall record the operation as UNKNOWN with the error `issued with no provider operation id; the status lookup cannot run`.
  - R2. WHEN the operation of a step that `release next` has just issued is not `running`, `release next` shall continue in the same call as after a recorded outcome, so an UNKNOWN operation gets the `unknown:<ids>` wait that names `aidlc ops reconcile` for each operation.
  - R3. WHILE an operation of the attempt is `issued` or `running` and the time is at or after the attempt deadline, `release next` shall wait on `unknown:<ids>` with `until` the end of the grace and the reconcile commands, as for an UNKNOWN operation.
  - R4. At or after the attempt deadline plus the goal's `deadlines.graceMs`, `release next` shall stop the attempt with STOP/time and the open operations in `unresolvedOperations`, and the ledger record shall stay open.
  - R5. Before the attempt deadline, an `issued` or `running` operation shall keep the `operations:<ids>` wait. The runner shall never issue the step's command again.
  - R6. `changelog.d/T0-ASYNC-DEPLOY-NO-ID.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/release-async-no-id.test.ts`, new, T0-ASYNC-DEPLOY-NO-ID acceptance 1. A staging goal in DELIVER with candidate c1 and staging approval binds the asynchronous deploy of `opsConfigured`. The deploy exits 0 with stdout `accepted`. The ledger record is UNKNOWN with no provider id and the R1 error. The issuing call and the next call each wait on `unknown:<op>` and name `aidlc ops reconcile <op> --status`. A call 1 ms after the grace ends gives `stop`, STOP/time with `unresolvedOperations` [op] and the record still UNKNOWN. One deploy command ran and no status lookup. RED on 0190a1ef: the record is `running` with no error. [R1] [R2] [R4] [R5] [dod arm 2]
  - 2. Same file, new, T0-ASYNC-DEPLOY-NO-ID acceptance 2. The deploy prints `ok id=dep1`, and every status lookup prints `running`. At 1 ms before the attempt deadline the call waits on `operations:<op>` with no `until`. At the deadline and at 1 ms before the grace ends it waits on `unknown:<op>` until the grace end and names `aidlc ops reconcile`. A call 1 ms after the grace ends gives STOP/time with [op]; the record stays `running` with `dep1`. One deploy command ran. RED on 0190a1ef: the call at the deadline waits on `operations:<op>` with no `until`. [R3] [R4] [R5] [dod arm 2]
  - 3. Same file, new, T0-ASYNC-DEPLOY-NO-ID acceptance 3, three rows. No `statusLookup` bound, with `id=dep1`: the lookup records UNKNOWN, and a call after the grace gives STOP/time with the record UNKNOWN `dep1`. A lookup that prints `succeeded` before the deadline gives `stage`. No provider id, then `ops.reconcile` records `running` with `dep1`: the next call, by a new runner, looks it up and gives `stage`, with one deploy and the record `succeeded`. Each call builds a new runner, as each `aidlc release next` does. Passes on the base. [R2] [R5] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and its named tests fail. M1 `issued` maps to `running` without an id: item 1. M2 no deadline check on running operations: item 2. M3 only `succeeded` and `failed` continue after the issue: item 1. M4 the check only after the grace ends: item 2. M5 `>` in place of `>=` at the deadline: item 2. M6 the record keeps the error of the command: item 1. [R1] [R2] [R3] [R4]
  - 5. Existing tests. No existing line of a test file changes. Every test of `tests/scenarios/release.test.ts` and `tests/scenarios/release-reissue.test.ts` passes. [R5] [dod arm 2]
  - 6. The changelog fragment meets R6, and `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 137
tdd: true
diagnosis:
  root_cause: "`executeOperation` returns `issued` for an asynchronous binding whether or not `operationIdPattern` matched (src/delivery/ops.ts:162, :166). `issue` maps `issued` to `running` without an id (src/loop/release-runner.ts:539) and returns a wait (:546-547). `step` skips the lookup of an operation without a provider id (:288). It then waits on every `issued` or `running` operation (:302-303) before any deadline check, so the grace check of `unknownOutcome` (:456-460) is never reached. The same wait holds a valid id whose lookup answers `running` forever."
  same_class: "Every path that waits on an open release operation. `settleStep` (src/loop/release-runner.ts:472) sends any open record under the step's key, `running` included, to `unknownOutcome` (:478), which already enforces the grace. An `intended` or UNKNOWN operation goes there too (:305-306). The goal-level reconcile (src/loop/controller.ts:301-305) waits on unresolved operations until the goal deadline plus grace and then stops the goal; it is unchanged. `aidlc goal reconcile` (src/cli/main.ts:601-607) lists an operation without a provider id as `manual: aidlc ops reconcile`, which matches R1. Card-level operations (src/loop/card-assess.ts:185-186) are merges, not release steps."
sweep: "Base: main 0190a1ef; main 0b15ce5c changes only specs/tasks/T1-TEXT-PILOT-HARNESS.md. Lines read with `grep -n` on the base. The prototype ran the 20 test files that name OBSERVE, ReleaseRunner, `opsConfigured`, `executeOperation` or `lookupOperation`, tests/infra/ops, tests/scenarios/release, release-lease, release-reissue, release-report-step and health-op among them: 275 pass, 3 skipped, 0 fail. The DoD passed in the prototype, exit 0. `aidlc cards impact` also lists tests/surface/grace-once, ledger-open-sets and removed-surface for release-runner.ts: 28 pass. It lists one open card on these paths: T0-HEALTH-SAMPLE-WINDOW also changes src/loop/release-runner.ts (OBSERVE only), so the two run in separate lanes. The four running lanes (T0-AUDIT-TEST-GAPS, T0-REPRO-EVIDENCE-BIND, T0-SHIP-REQUEST-STAGE, T0-SHIP-CI-NARRATIVE) share no path with this card."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/"
non_goals:
  - "option B of the issue: no lookup by the idempotency key"
  - "`executeOperation` (src/delivery/ops.ts): it still returns `issued` with no id; the release runner decides the status"
  - "the goal-level reconcile of `aidlc next`, which keeps the goal deadline plus grace"
hygiene: "Issue 1114, option A. Prototype on 0190a1ef: 109 changed lines outside the card file (src/loop/release-runner.ts 10, the test file 98, the fragment 1). Budget 137 is 125% of 109, rounded up. RED, Windows, Node 22.23.1: `node --test tests/scenarios/release-async-no-id.test.ts` exits 1, 2 of 3 tests fail. Item 1: deepStrictEqual gets ['running', undefined, undefined], expected ['UNKNOWN', undefined, 'issued with no provider operation id; the status lookup cannot run']. Item 2: the second wait gets ['operations:<op>', undefined, false], expected ['unknown:<op>', '2026-09-11T03:05:00.000Z', true]. Item 3 passes on the base. Each mutant of item 4 failed its named test in the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test `cards impact` lists for release-runner.ts before R3); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T0-BASE-SYNC-CLEAN-MERGE (the new tests spawn no git process). Older: T0-BOARD-OWNER-WAIT (each same_class reader is changed or shown to agree)."
doc_sync: "docs/OPERATIONS.md, the release rules after `async: true means exit zero is only issued and the outcome comes from statusLookup`: state that an asynchronous step whose output names no provider id is UNKNOWN, and that from the attempt deadline a running operation waits on `unknown:<ids>` with the reconcile commands until the grace ends, then stops the attempt with STOP/time. changelog.d/T0-ASYNC-DEPLOY-NO-ID.md."
---

# T0-ASYNC-DEPLOY-NO-ID

Issue: 1114

## Deliverable
A release whose asynchronous deploy lost its provider id, or whose provider reports `running` forever, ends in a bounded handoff. It waits with the `aidlc ops reconcile` commands, stops with STOP/time when the grace ends and keeps the open ledger record. The deploy command runs once.

## Context
An asynchronous deploy whose output does not match `operationIdPattern` is recorded `running` with no id. `release next` cannot look it up and waits on it with no deadline. A known id whose lookup always answers `running` waits the same way. The issue's option A records an unqueryable submission as UNKNOWN and reuses the reconcile instructions of `unknownOutcome`. It also applies the attempt deadline plus grace to the operations still open.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/release-async-no-id.test.ts tests/scenarios/release.test.ts tests/scenarios/release-reissue.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on main 0190a1ef they fail as each states. Item 3 and every test of the other DoD files pass.

## PR summary

### What
An asynchronous deploy or recover step whose output names no provider operation id is now UNKNOWN, not `running`. From the attempt deadline, an issued or running release operation waits with the `aidlc ops reconcile` commands until the grace ends. After the grace, `release next` stops the attempt with STOP/time.

### Why / Intent
Issue 1114: such a release waited for ever, because the runner could not look the operation up. A lookup that always answers `running` waited the same way. Option B, a lookup by the idempotency key, was not taken.

### How / Behaviour
`issue` in `src/loop/release-runner.ts` maps `issued` with no provider id to UNKNOWN with a fixed error. When the step's operation is not `running`, or the command ended at or after the attempt deadline, `issue` continues in the same call. An UNKNOWN operation then gets the `unknown:<ids>` wait. `step` reads the clock again after the provider lookups, so a slow command or lookup is judged at the time it ends. It keeps the `operations:<ids>` wait only before the attempt deadline; from the deadline, every open operation goes to `unknownOutcome`.

### System impact
CLI/API/state compatibility: `aidlc release next` gives a new wait and stop for these cases. An older ledger record stays readable; a `running` record without an id now ends at the grace.
Performance and resource lifetime: Not applicable: no new process, file or lock.
Concurrency and locking: Not applicable: the change uses the existing sections and does not issue a step again.

### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: provider output is read as before.
Secrets and personal data: Not applicable: the new error text is a fixed string.
Dependency changes: Not applicable: no package changes.

### Tests and review
The new file `tests/scenarios/release-async-no-id.test.ts` covers acceptance items 1, 2 and 3. Items 1 and 2 failed on the base as the card states.
Failure cases: no provider id, a lookup that answers `running` past the deadline and the grace, a deploy or a lookup that crosses either time, and no `statusLookup` bound.
Evidence and verification limits: the DoD passed on Windows, Node 22. Ten mutants each failed their named test. CI runs the full suite.

### Risk
Low: one source file, and only release operations that were already open change.
Failure and detection: a stopped attempt shows STOP/time with `unresolvedOperations` in `aidlc release next`.
Rollback and state recovery: revert the commit. An operation recorded UNKNOWN is settled with `aidlc ops reconcile`.

### Ownership
Card T0-ASYNC-DEPLOY-NO-ID, goal g-20261218061153-d3bb3f, issue 1114.

### Docs
`changelog.d/T0-ASYNC-DEPLOY-NO-ID.md`. The loop writes the `docs/OPERATIONS.md` text of `doc_sync` at CLOSE.

## Attempt evidence

Base origin/main 515252ae. RED commit ddd826a7: items 1 and 2 failed as the card states, item 3 passed.

| Item | Proof | Result |
|---|---|---|
| 1 | release-async-no-id.test.ts acceptance 1 | pass; RED on base: record `running`, no error |
| 2 | release-async-no-id.test.ts acceptance 2, and two table tests of acceptance 2 where a `status-cmd` (R3 decision 2 repair) or a `deploy-cmd` (R3 decision 3 repair) ends at the deadline or after the grace | pass; RED on base: `operations:<op>` at the deadline; M8 fails the `status-cmd` row, M9 and M10 fail the `deploy-cmd` row |
| 3 | release-async-no-id.test.ts acceptance 3, three subtests | pass on base and candidate |
| 4 | mutants M1-M10 on the candidate after the decision 3 repair, each in a `git archive` copy with a node_modules junction | M1, M3, M6 fail item 1; M2, M4, M5, M7, M8, M9, M10 fail item 2 |
| 5 | release.test.ts and release-reissue.test.ts in the DoD; no existing test line changed | pass |
| 6 | changelog-fragments.test.ts in the DoD | pass |
| 7 | `npm run typecheck` with `check:tree` | pass |

Guard sweep, each guard the change adds:
- `exec.providerOperationId ? 'running' : 'UNKNOWN'`; loosened to `'running'` (M1): item 1 fails.
- `Date.parse(now) < Date.parse(attempt.deadline)` on the `operations:` wait; removed (M2), plus grace (M4), `<=` (M5): item 2 fails.
- `status !== 'running'` continues in the same call; loosened to only `succeeded` or `failed` (M3): item 1 fails.
- The fixed R1 error; loosened to the command's detail (M6): item 1 fails.
- The unknown filter widened to `OPEN_OPERATION_STATUSES`; loosened to `intended` and `UNKNOWN` (M7): item 2 fails.
- R3 decision 2 repair: `settledAt`, the clock read after the lookups, replaces the `now` read before them for the deadline check and `unknownOutcome`; loosened back to `now` (M8): the `status-cmd` row of item 2 fails.
- R3 decision 3 repair: `issue` continues into `step` when the clock after the command is at or after the attempt deadline; check removed (M9) or `>` for `>=` (M10): the `deploy-cmd` row of item 2 fails.

Other tests that `aidlc cards impact` lists for `src/loop/release-runner.ts` ran on the candidate: checkpoint-packet, health-op, journal-lock-refusal, op-clock, ops-cwd, release-lease, release-publication, release-report-step, grace-once, ledger-open-sets and removed-surface; exit 0, 117 tests, 114 pass, 3 skipped, 0 fail. Both runs repeated on the repaired candidate with the same counts. The DoD by hand after the decision 3 repair: exit 0, typecheck clean, 52 of 52 tests pass. Changed lines outside the card file after the decision 3 repair: 131 of budget 137.
