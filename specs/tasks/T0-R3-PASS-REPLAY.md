---
id: T0-R3-PASS-REPLAY
title: "Refuse an extra manual review of an already passed candidate"
status: todo
branch: T0-R3-PASS-REPLAY
worktree: D:\wt\AIDLC\T0-R3-PASS-REPLAY
allow_paths:
  - src/loop/card-formal-gate.ts
  - docs/OPERATIONS.md
  - tests/scenarios/second-pass.test.ts
  - src/loop/card-formal-review.ts
  - tests/scenarios/ship-publish-wire.test.ts
  - changelog.d/T0-R3-PASS-REPLAY.md
  - specs/tasks/T0-R3-PASS-REPLAY.md
sweep: On b46cda8b formalAdmission has one definition in src/loop/card-formal-gate.ts (L183) and two calls in src/loop/card-formal-review.ts (L224 and L279), where the policy hash is already available (L190). T0-R3-STARTUP-HOLD changes the second file first, so its line numbers can move.
dod_command: npm run typecheck && node --test tests/scenarios/second-pass.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/ship-publish-wire.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. With no second pass due and a latest configured pass matching SHA, digest, base, version and present policy hash, sequential replay shall create no publication, queue entry, reservation or reviewer call.
  - R2. After another matching pass lands during admission, the locked check shall cancel the slot without a reservation or reviewer call and preserve existing events, retained results and race diagnostics.
  - R3. A due second pass, fallback, base-sync, changed digest, changed or missing policy, dispute, quota recovery and no-verdict recovery shall retain their existing decisions, including allowance and ruling precedence.
  - R4. `docs/OPERATIONS.md` shall explain (a) the refusal before dispatch, (b) which second passes remain and (c) which earlier effects a race can leave.
acceptance:
  - 1. tests/scenarios/ship-publish-wire.test.ts :: replay refuses before an enabled publisher [R1] [dod arm 2]
  - 2. tests/scenarios/second-pass.test.ts :: a pass arriving after admission releases the slot [R2] [dod arm 2]
  - 3. tests/scenarios/second-pass.test.ts :: only a standing pass in unchanged context prevents replay [R3] [dod arm 2]
  - 4. The revised documentation covers each stated condition (reviewer-verified against the diff). [R4]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 6. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
depends_on: []
budget: 93
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No change to decision accounting, fallback selection, model routing or eligibility for review.
---

# T0-R3-PASS-REPLAY

## Deliverable

Reject a fresh, redundant direct dispatch when the current configured reviewer set has a standing pass and no second pass is due. Never manufacture a new pass.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1727. Checked again by decision D24 on b46cda8b.

- PR text: `Closes #1727`.
