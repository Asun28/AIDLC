---
id: T0-RELEASE-ATTEMPT-LEASE
title: "`aidlc release next` makes a release attempt wait while another attempt of the same session holds the environment lease (issue 1210)"
status: todo
branch: T0-RELEASE-ATTEMPT-LEASE
worktree: D:\wt\AIDLC\T0-RELEASE-ATTEMPT-LEASE
allow_paths:
  - src/coordination/lease.ts
  - src/loop/release-runner.ts
  - tests/scenarios/release-lease.test.ts
  - tests/scenarios/release-report-step.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-RELEASE-ATTEMPT-LEASE.md
  - specs/tasks/T0-RELEASE-ATTEMPT-LEASE.md
dod_command: npm run typecheck && node --test tests/scenarios/release-lease.test.ts tests/scenarios/release.test.ts tests/scenarios/release-report-step.test.ts tests/infra/lease.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `LeaseStore.claim` gets `sameOperation: true` and the caller's unreleased lease names another operation, the lease store shall return `held`, or `expired` after it expires.
  - R2. WHEN `LeaseStore.claim` gets no `sameOperation`, the lease store shall renew the caller's unreleased lease whatever its operation.
  - R3. The environment claim of `release next` shall pass `sameOperation: true` inside the existing claim.
  - R4. WHILE this session's live lease names attempt A, `release next` of attempt B on that environment shall wait on `environment:<name>` with no intent, command or lease change.
  - R5. WHEN that lease has expired, `release next` of attempt B shall stop B with STOP/ownership.
  - R6. `release next` of attempt A shall renew A's own lease and continue A.
  - R7. WHEN attempt A has ended and released the lease, `release next` of attempt B shall acquire it and deploy once.
  - R8. `release next` of an attempt on another environment shall claim that environment's lease whatever A holds.
  - R9. docs/OPERATIONS.md, after the `No command takes over` bullet, shall state (a) `release next` renews its session's lease only for `release:<attemptId>`; (b) while that live lease names another attempt, `release next` waits on `environment:<name>`, records no intent, runs no command and leaves the lease unchanged; (c) once that lease expires, the attempt stops with STOP/ownership; (d) other environments and other claims are unaffected; (e) this card.
  - R10. docs/ARCHITECTURE.md, after the release runner's ledger sentence, shall state (a) the environment claim passes `sameOperation` to `LeaseStore.claim`; (b) it renews a lease of the same session only for `release:<attemptId>`; (c) this card.
  - R11. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. New test `T0-RELEASE-ATTEMPT-LEASE: a second attempt of this session waits on the environment until the first releases it`: A and B on staging and C on production deploy dep1, dep2, dep3. After A, B and C step, B waits on `environment:staging` with no record, the lease is unchanged and 2 deploys ran. RED on d57eb72e. [R1] [R3] [R4] [R8] [dod arm 2]
  - 2. Same test: once A's lookup succeeds, A's step returns `stage` and A ends DONE. B's step then deploys once: A holds `[dep1, succeeded]`, B `[dep3, running]`. [R6] [R7] [dod arm 2]
  - 3. `T0-RELEASE-STOP-ONE acceptance 1`, new row 2: this session's lease for `release:rel-other`, expired, stops the STAGE attempt with STOP/ownership. RED on d57eb72e. [R1] [R5] [dod arm 2]
  - 4. `tests/infra/lease.test.ts` test Q23 passes unchanged: the same owner renews from `ship` to `review`. [R2] [dod arm 2]
  - 5. Every other DoD test passes. Reviewer-verified against the diff: existing tests change only as Test setup changes lists. [R4] [dod arm 2]
  - 6. Attempt evidence: each mutant fails the item named. `sameOperation` clause removed: 1 and 3. Runner option removed: 1 and 3. An expired same-owner lease renews: 3. Match on every claim: 4. No renewal under the option: 2. [R1] [R2] [R5] [R6]
  - 7. Reviewer-verified against the diff: the claim adds no lease read, and R9, R10 and R11 hold. [R3] [R9] [R10] [R11] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 53
tdd: true
diagnosis:
  root_cause: "`LeaseStore.claim` (src/coordination/lease.ts:81-82) renews any unreleased lease of the same session and replaces its operation. Attempt B thus renews attempt A's environment lease (src/loop/release-runner.ts:311) and deploys."
  same_class: "Only the release runner claims an `env:` key. The goal and card claims rename one owner's operation by design."
sweep: "Issue lines unchanged from eb96133a to 1c83ce22. The 16 test files `cards impact` lists for release-runner.ts and three lease test files pass."
forbid:
  - network
  - "a real deploy, migration or rollback command"
  - "a change to what needs recorded owner authority"
non_goals:
  - "issue 1209, migration evidence: it waits for an owner decision"
  - "a takeover of this session's expired lease of an ended attempt: it stops with STOP/ownership, as for another session"
hygiene: "Prototype: 48 lines; RED and mutants on d57eb72e, DoD on 1c83ce22. Neither src file is in the verify-card-run-writes coverage."
doc_sync: "docs/OPERATIONS.md after line 313. docs/ARCHITECTURE.md after line 20."
---

# T0-RELEASE-ATTEMPT-LEASE

Issue: 1210

## Deliverable
Two release attempts of one session no longer deploy to one environment at once. The second waits until the first releases the lease.

## Test setup changes
These tests had a second attempt of the session renew the first attempt's lease:
- release-lease.test.ts lines 670, 690 and 824: `hold` names `release:${b.id}`. The comment line 667 says so.
- release-report-step.test.ts after line 297: `plain` ends DONE before `carrying` steps.

## Shared hunks
Issues 1223 and 1231 follow in that order. Hunks on 1c83ce22:
- src/coordination/lease.ts lines 72, 73 and 81. src/loop/release-runner.ts line 311; issue 1223 changes lines 289-291.
- tests/scenarios/release-lease.test.ts lines 70-73 and 667-690, line 824, a test before line 140 and a row after line 917. tests/scenarios/release-report-step.test.ts after line 297. Neither later issue lists these files.

## Size estimate
The card PR changes this file by run records only and leaves 46 lines for them at the budget. IF it exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/release-lease.test.ts tests/scenarios/release.test.ts tests/scenarios/release-report-step.test.ts tests/infra/lease.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 pass; on d57eb72e items 1 and 3 fail.

## PR summary
### What
Two release attempts of one session no longer deploy to one environment at once. The second attempt waits until the first releases the environment lease.
### Why / Intent
Issue 1210: `LeaseStore.claim` renewed any lease of the same session, so attempt B renewed attempt A's lease and deployed. A takeover of an expired lease of an ended attempt stays out of scope.
### How / Behaviour
`LeaseStore.claim` takes an optional `sameOperation` flag and then renews a same-owner lease only for the same operation. Only the environment claim of `release next` passes it.
### System impact
CLI/API/state compatibility: no command, option, exit code or record changes; other lease claims renew as before.
Performance and resource lifetime: the claim adds no lease read and no process.
Concurrency and locking: the check runs inside the existing locked lease update.
### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.
### Tests and review
A new test in `release-lease.test.ts` runs attempts A and B on staging and C on another environment. A new stop row covers an expired same-session lease. Three existing tests change setup only.
Failure cases: B waits on the live lease, and stops with STOP/ownership on the expired lease.
Evidence and verification limits: the DoD ran on Windows with scripted runners; CI runs the full suite.
### Risk
Low: one condition on an opt-in flag with one caller.
Failure and detection: a wrong wait shows as a `wait` directive on `environment:<name>`.
Rollback and state recovery: revert the commit; no stored state changes.
### Ownership
Card T0-RELEASE-ATTEMPT-LEASE, goal g-20261219211124-5a30b3, issue 1210.
### Docs
docs/OPERATIONS.md and docs/ARCHITECTURE.md, and a changelog fragment.

## Attempt evidence
RED: fb868a4e, items 1 and 3 fail (B runs dep2; the expired row renews the lease).
| Item | Proof | Result |
|---|---|---|
| 1, 2 | `T0-RELEASE-ATTEMPT-LEASE: a second attempt of this session waits ...` | pass |
| 3 | `T0-RELEASE-STOP-ONE acceptance 1`, row 2 | pass |
| 4 | `tests/infra/lease.test.ts` Q23, unchanged | pass |
| 5 | the DoD command | exit 0 |
| 6 | guard sweep below | each mutant fails as named |
| 7 | the diff: no new lease read; R9 to R11 text | for R3 |
| 8 | `npm run typecheck` in the DoD | clean |
Guard sweep (`sameOperation` clause): clause removed and runner option removed fail items 1 and 3. Expired lease renews fails 3. Match on every claim fails Q23 (4). No renewal under the option fails the test of items 1 and 2 and 20 other tests.
