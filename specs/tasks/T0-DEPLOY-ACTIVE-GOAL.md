---
id: T0-DEPLOY-ACTIVE-GOAL
title: "Check the active goal generation before a new deployment"
status: todo
branch: T0-DEPLOY-ACTIVE-GOAL
worktree: D:\wt\AIDLC\T0-DEPLOY-ACTIVE-GOAL
allow_paths:
  - src/loop/release-runner.ts
  - docs/DELIVERY-OPS.md
  - templates/docs/DELIVERY-OPS.md
  - tests/scenarios/release-reissue.test.ts
  - tests/infra/lock-order.test.ts
  - tests/scenarios/release-report-step.test.ts
  - tests/scenarios/release-lease.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-DEPLOY-ACTIVE-GOAL.md
  - specs/tasks/T0-DEPLOY-ACTIVE-GOAL.md
sweep: Traced issue in release-runner.ts to STAGE L345, APPLY L377 and RECOVER L417. Only the first two admit a new deploy. GoalStore.saveRelease at L133 writes independently.
resources:
  - release-admission
  - journal-lock-tests
dod_command: npm run typecheck && node --test tests/scenarios/release-reissue.test.ts tests/scenarios/release-publication.test.ts tests/infra/lock-order.test.ts tests/scenarios/release.test.ts tests/scenarios/release-report-step.test.ts tests/scenarios/release-lease.test.ts tests/infra/ops.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Under the goal record lock a missing owner, stale writes counter, terminal flag, DONE, STOP, wrong goal, generation or target shall prevent new STAGE and APPLY intents and deploy calls.
  - R2. A changed or missing attempt shall prevent admission without writing a stale stop, comparing ID, goal, generation, target, state, environment, digest, source, config, deadline, owner generation and recorded steps.
  - R3. The runner shall serialise goal replacement through intent creation in goal, attempt, environment order, leaving provider execution and recursive settlement outside those sections.
  - R4. Lost-lease waits, safe cleanup, existing-operation reconciliation, valid current grants and ordinary recovery shall remain available without duplicate commands or release of another owner’s lease.
  - R5. The guides shall document (a) admission order, (b) stale-owner handling, (c) the emergency exception and (d) remaining concurrent attempt-write risks.
acceptance:
  - 1. tests/scenarios/release-reissue.test.ts :: stale and finished owners cannot admit deployment [R1] [dod arm 2]
  - 2. tests/scenarios/release-reissue.test.ts :: changed attempt requires reload before intent [R2] [dod arm 2]
  - 3. tests/infra/lock-order.test.ts :: release admission observes the actual three lock files [R3] [dod arm 2]
  - 4. tests/scenarios/release-lease.test.ts :: rejected deployment preserves outstanding work [R4] [dod arm 2]
  - 5. tests/scenarios/release-report-step.test.ts :: staging controls use a staging owner [R4] [dod arm 2]
  - 6. tests/scenarios/release-publication.test.ts :: current production authority still permits publication [R4] [dod arm 2]
  - 7. The revised documentation covers each stated condition (reviewer-verified against the diff). [R5]
  - 8. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 9. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
depends_on:
  - T0-RELEASE-AUTH-RECHECK
  - T0-RELEASE-REPORT-OWNER
budget: 119
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No general release-store locking, pre-transition write protection, forced DELIVER-only policy, new recovery rule or retraction of recorded operations.
---

# T0-DEPLOY-ACTIVE-GOAL

## Deliverable

At fresh STAGE or APPLY admission, refuse a missing, finished or superseded owner and a mismatched stored attempt before a new intent.

## Decision

Option A of issue 1726, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.
