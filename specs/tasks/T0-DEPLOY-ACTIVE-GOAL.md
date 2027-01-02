---
id: T0-DEPLOY-ACTIVE-GOAL
title: "Check the active goal generation before a new deployment"
status: merged
branch: T0-DEPLOY-ACTIVE-GOAL
worktree: D:\wt\AIDLC\T0-DEPLOY-ACTIVE-GOAL
allow_paths:
  - src/loop/release-runner.ts
  - docs/DELIVERY-OPS.md
  - templates/docs/DELIVERY-OPS.md
  - tests/scenarios/release-reissue.test.ts
  - tests/scenarios/release-publication.test.ts
  - tests/infra/lock-order.test.ts
  - tests/scenarios/release-report-step.test.ts
  - tests/scenarios/release-lease.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-DEPLOY-ACTIVE-GOAL.md
  - specs/tasks/T0-DEPLOY-ACTIVE-GOAL.md
sweep: Traced issue in release-runner.ts to its three callers in STAGE, APPLY and RECOVER. Only the first two admit a new deploy. GoalStore.saveRelease writes independently. Each test file that builds a ReleaseRunner was run with a draft of this card on 3e006922; only release-publication and release-report-step need a fixture change.
resources:
  - release-admission
  - journal-lock-tests
dod_command: npm run typecheck && node --test tests/scenarios/release-reissue.test.ts tests/scenarios/release-publication.test.ts tests/infra/lock-order.test.ts tests/scenarios/release.test.ts tests/scenarios/release-report-step.test.ts tests/scenarios/release-lease.test.ts tests/infra/ops.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Under the goal record lock a missing goal, a stale writes counter, a terminal flag, DONE, STOP, or a stored goal whose ID, generation or target differs from the attempt's shall prevent new STAGE and APPLY intents and deploy calls.
  - R2. A STAGE or APPLY step shall compare the stored attempt with the caller's copy (a) after each read of the ledger that finds an operation of the attempt, and after a status lookup, before it acts on the result, and (b) under the locks of R3 before an intent. IF the stored attempt is missing or differs, THEN the step shall record no intent, run no command, save nothing and settle no recorded operation from that copy. The comparison covers ID, goal, generation, target, state, environment, digest, source, config, deadline, owner generation and recorded steps.
  - R3. The runner shall serialise goal replacement through intent creation in goal, attempt, environment order, leaving provider execution and recursive settlement outside those sections.
  - R4. Lost-lease waits, safe cleanup, valid current grants, ordinary recovery and the settlement of a recorded operation by a current copy, also after its goal has ended, shall remain available without duplicate commands or release of another owner’s lease.
  - R5. The guides shall document (a) admission order, (b) stale-owner handling, (c) the emergency exception and (d) remaining concurrent attempt-write risks.
  - R6. A refusal under R1 or R2 shall return a wait that names the reason and the next command. It shall give back the attempt's own environment leases, unless an operation is open there, when the stored attempt is missing, DONE or STOP, or its goal is missing, finished or not the attempt's. Else it shall keep them.
acceptance:
  - 1. tests/scenarios/release-reissue.test.ts :: stale and finished owners cannot admit deployment [R1] [dod arm 2]
  - 2. tests/scenarios/release-reissue.test.ts :: changed attempt requires reload before intent - one row per field of R2 and one for a missing attempt, each with an empty ledger, with a ledger that holds the step, and with an operation that appears after the first and after the second comparison; the stored attempt stays as it is [R2] [dod arm 2]
  - 3. tests/infra/lock-order.test.ts :: release admission observes the actual three lock files [R3] [dod arm 2]
  - 4. tests/scenarios/release-lease.test.ts :: rejected deployment preserves outstanding work - the lease is kept for a live stored attempt and for an open operation, given back for an ended attempt and an ended goal, a recorded step of an ended goal still settles, and an attempt that changes while its step is looked up is not overwritten [R2] [R4] [R6] [dod arm 2]
  - 5. tests/scenarios/release-report-step.test.ts :: a failed verification stops the attempt as a failed operation of its state does - its two staging controls run under a goal with target staging, and no expectation changes [R1] [R4] [dod arm 2]
  - 6. tests/scenarios/release-publication.test.ts :: one production record covers the actual effect - with the attempt stored, each covering grant still gives one command and one record, and no expectation changes [R4] [dod arm 2]
  - 7. The revised documentation covers each stated condition (reviewer-verified against the diff). [R5]
  - 8. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 9. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
  - 10. Reviewer-verified against the diff - in tests/scenarios/release-publication.test.ts the only change is the line in `admitted` that stores its attempt, and in release-report-step.test.ts the only change is the goal of the two staging controls. No existing assertion, expected value, grant or row of any test file changes. [R1] [R2]
depends_on:
  - T0-RELEASE-AUTH-RECHECK
  - T0-RELEASE-REPORT-OWNER
budget: 150
size_exception: "Growth from R3 repairs (118 lines before the first review). The owner's standing rule of 2026-12-14 allows it under 200 lines (recorded in T1-REVIEW-POLICY-PIN). Set to 150 by decision D22 under the owner's delegation of 2027-01-01T08:57Z."
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No general release-store locking, pre-transition write protection, forced DELIVER-only policy, new recovery rule or retraction of recorded operations.
  - The saves of an attempt outside the admission of a STAGE or APPLY step. These are the save that follows a settlement or a command, the saves of `next` before the admission, and the recovery step. After the comparisons of R2, two cases stay open. One is a save or a wait that is decided while the ledger holds no operation of the attempt, for example the STOP for an expired environment lease. The other is a write of another process between a comparison and the save that follows it. A status lookup that began before the attempt changed still records the status of the provider in the ledger. T0-RELEASE-REPORT-SECTION compares and serialises each save.
---

# T0-DEPLOY-ACTIVE-GOAL

## Deliverable

At fresh STAGE or APPLY admission, refuse a missing, finished or superseded owner and a mismatched stored attempt before a new intent.

## Decision

Option A of issue 1726, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.

Amended by decision agent D16, under the owner's delegation of 2027-01-01T08:57Z, before any code of the card:

- A missing stored attempt is refused (R2). `aidlc release next` always reads its attempt from the store, so only a test fixture ran one that is not stored. That fixture stores it now.
- A copy that differs from the stored attempt settles nothing. The next call reads the stored attempt and settles the recorded operation there, so no operation is lost.
- Acceptance 5 and 6 name tests that exist. They already hold the cases, so no second test repeats them.
- Structure: `attemptSection` takes the goal as an optional last argument and then runs inside `store.updateGoal`, which returns the record it received and writes nothing. `issue` passes the goal for a deploy only, and its block keeps its indentation. `store.withGoal` does not fit: it accepts a missing goal, and it throws on a changed one before a recorded step can settle.
- Order after the sections: lost lease, R2, settlement of a recorded step, R1, then the stops as before.
- The generation of the caller's goal copy needs no check of its own, because each write of a goal changes `writes`.
- No split. A draft has 107 changed lines without the guides and the changelog. Count again before the first review. Over 120, R2 with acceptance 2 becomes its own card, as decision D1 says. The count before the first review was 118.

Amended by decision agent D22, under the same delegation, after R3 decision 3:

- R2 names the places of the comparison. Before, its words and the second non-goal did not agree on the saves before the admission. No deploy starts on a path that stays open, because each intent of a deploy is recorded only after the comparison under the locks.
- The step reads the ledger, then compares, then acts. It does so once before the status lookup and once after it, and `issue` does it again under the locks.
- Budget 150. Over 150, stop and report.
