---
id: T0-ATTEMPT-PROBE-REQUIRED
title: "Refuse success when a fresh worktree probe fails with a prior candidate"
status: merged
branch: T0-ATTEMPT-PROBE-REQUIRED
worktree: D:\wt\AIDLC\T0-ATTEMPT-PROBE-REQUIRED
allow_paths:
  - src/loop/card-attempt.ts
  - tests/scenarios/dirty-success.test.ts
  - tests/scenarios/dod-receipt-required.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-ATTEMPT-PROBE-REQUIRED.md
  - specs/tasks/T0-ATTEMPT-PROBE-REQUIRED.md
sweep: Searched recordAttempt for git.candidate and loopDod and found one probe at L93 and one DoD execution at L145. The receipt assertion is pinned at dod-receipt-required.test.ts L466–479.
dod_command: npm run typecheck && node --test tests/scenarios/dirty-success.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/dod-record.test.ts tests/scenarios/base-sync-clean-merge.test.ts tests/scenarios/base-sync-review.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. With a prior clean or dirty candidate and either command gate, a thrown probe shall refuse success even with a supplied SHA, including status exit 128 or a timeout with exit zero.
  - R2. After older owed events are delivered, refusal shall leave the run, pending repair and evidence unchanged, with no new attempt event, DoD invocation or artifact write.
  - R3. Retry with a clean B shall bind B to its own gates and retain the existing clean-merge exception only for its eligible candidate.
  - R4. Existing no-prior, missing-receipt, dirty, summary and withdrawn-candidate errors shall keep precedence while dry-run, skipped and ungated probes retain their current behaviour.
  - R5. `docs/OPERATIONS.md` and the pinned text shall state (a) that a gated success is refused when the probe fails, (b) that the missing-receipt refusal comes first and (c) that a retry after a fresh read is accepted. The sentence that a failed probe "refuses nothing itself and keeps the prior candidate" shall hold only for the cases that R4 keeps.
acceptance:
  - 1. tests/scenarios/dirty-success.test.ts :: R2 only and R3 only reject prior evidence after a probe failure [R1] [dod arm 2]
  - 2. tests/scenarios/dirty-success.test.ts :: probe failure leaves the repair open without new evidence [R2] [dod arm 2]
  - 3. tests/scenarios/dirty-success.test.ts :: a clean retry binds the fresh candidate [R3] [dod arm 2]
  - 4. tests/scenarios/dod-receipt-required.test.ts :: receipt refusal precedes the failed-probe guard [R4] [dod arm 2]
  - 5. tests/scenarios/dirty-success.test.ts :: skipped probes and no-prior errors retain their contracts [R4] [dod arm 2]
  - 6. The revised documentation covers each stated condition (reviewer-verified against the diff). [R5]
  - 7. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 8. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
  - 9. Reviewer-verified against the diff: in `tests/scenarios/dirty-success.test.ts` only the expectations for a prior clean and a prior dirty candidate (L371-385 on 5ab6c8c6) change, from success to refusal. This is the contract change of R1, decided on 2027-01-01. No other existing expectation changes, except text that R5 pins. [R1] [R5]
depends_on: []
budget: 94
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No additional review credit, no automatic retry, no new proof for the dry-run path.
---

# T0-ATTEMPT-PROBE-REQUIRED

## Deliverable

A real, attempted probe that fails must not carry an old candidate forward as proof of a successful, review-gated attempt.

## Decision

Option A of issue 1724, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.
