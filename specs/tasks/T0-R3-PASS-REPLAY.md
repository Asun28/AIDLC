---
id: T0-R3-PASS-REPLAY
title: "Refuse an extra manual review of an already passed candidate"
status: merged
branch: T0-R3-PASS-REPLAY
worktree: D:\wt\AIDLC\T0-R3-PASS-REPLAY
allow_paths:
  - src/loop/card-formal-gate.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - tests/scenarios/second-pass.test.ts
  - src/loop/card-formal-review.ts
  - tests/scenarios/ship-publish-wire.test.ts
  - changelog.d/T0-R3-PASS-REPLAY.md
  - specs/tasks/T0-R3-PASS-REPLAY.md
sweep: On b46cda8b formalAdmission has one definition in src/loop/card-formal-gate.ts (L183) and two calls in src/loop/card-formal-review.ts (L224 and L279), where the policy hash is already available (L190). T0-R3-STARTUP-HOLD changes the second file first, so its line numbers can move. The latest invocation by a configured reviewer comes from lastFormalInvocation in src/loop/card-review-common.ts. applyShipResult in src/loop/card-ship-result.ts is the one other writer of a pass, a hold or a no-verdict on a candidate, apart from the ruling.
dod_command: npm run typecheck && node --test tests/scenarios/second-pass.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/ship-publish-wire.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. With no second pass due and a latest configured pass matching SHA, digest, base, version and present policy hash, sequential replay shall create no publication, queue entry, reservation or reviewer call.
  - R2. After another matching pass lands during admission, the locked check shall cancel the slot without a reservation or reviewer call and preserve existing events, retained results and race diagnostics.
  - R3. A due second pass, fallback, base-sync, changed digest, changed or missing policy, dispute, quota recovery and no-verdict recovery shall retain their existing decisions, including allowance and ruling precedence.
  - R4. `docs/OPERATIONS.md` shall explain (a) the refusal before dispatch, (b) which second passes remain, (c) which earlier effects a race can leave and (d) the recovery after a ship that found no verdict.
  - R5. When the latest record on the candidate is a pass that a ship recorded, the refusal of R1 and R2 shall stay. When it is a quota hold, a no-verdict or a disputed block, by any recorder, the refusal shall not apply.
  - R6. `docs/ARCHITECTURE.md` shall name the check, its two places in `formalReview` and its agreement with `formalReviewGate`.
acceptance:
  - 1. tests/scenarios/ship-publish-wire.test.ts :: replay refuses before an enabled publisher [R1] [dod arm 2]
  - 2. tests/scenarios/second-pass.test.ts :: a pass arriving after admission releases the slot [R2] [dod arm 2]
  - 3. tests/scenarios/second-pass.test.ts :: only a standing pass in unchanged context prevents replay [R3] [R5] [dod arm 2]
  - 4. The revised documentation covers each stated condition (reviewer-verified against the diff). [R4] [R6]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 6. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
depends_on: []
budget: 112
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No change to decision accounting, fallback selection, model routing or eligibility for review.
  - No comparison of the command, model or effort behind a reviewer name. The gate before the ship accepts such a pass by its name today.
  - No change to the allowance for a ship that finds no verdict, or to the text of its directive.
---

# T0-R3-PASS-REPLAY

## Deliverable

Reject a fresh, redundant direct dispatch when the current configured reviewer set has a standing pass and no second pass is due. Never manufacture a new pass.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1727. Checked again by decision D24 on b46cda8b and by decision D28 on c12c77e3.

- The check is a function of its own, called after `formalAdmission`. The locked `formalAdmission` runs before the two race diagnostics, so a check inside it would hide them (R2).
- R5 comes from decision D28. A ship records a pass again under its own name when the pass has advisory notes. In the stored runs, 144 passes have such a record after them, and each of these records is a pass; no stored run holds a no-verdict or a hold of a ship. If any later record lifted the refusal, each of these passes could be paid for twice.
- A ship that found no verdict lifts the refusal, because `aidlc review r3` is then the only way to write a lost verdict again. After a no-verdict this can repeat a pass once in a run, since a second ship without a verdict stops the card.
- R6 and docs/ARCHITECTURE.md follow the rule in CLAUDE.md for a behaviour change that touches the loop. No sentence there becomes false.
- The budget rises from 93 to 112. The counted draft has 100 lines, and 12 are left for a condition with its test that the review asks for. The ceiling of the issue is 120.
- Before the first R3 the lane runs tests/scenarios/t0-flow.test.ts, r3-fallback.test.ts and fault-points.test.ts once. All three pass unchanged with the draft, so none is in `allow_paths`.
- PR text: `Closes #1727`.
