---
id: T0-RELEASE-AUTH-RECHECK
title: "Recheck production authority at admission of each new effect"
status: merged
branch: T0-RELEASE-AUTH-RECHECK
worktree: D:\wt\AIDLC\T0-RELEASE-AUTH-RECHECK
allow_paths:
  - src/loop/release-runner.ts
  - docs/DELIVERY-OPS.md
  - templates/docs/DELIVERY-OPS.md
  - tests/scenarios/release-publication.test.ts
  - tests/scenarios/release-reissue.test.ts
  - tests/scenarios/release-lease.test.ts
  - changelog.d/T0-RELEASE-AUTH-RECHECK.md
  - specs/tasks/T0-RELEASE-AUTH-RECHECK.md
sweep: Searched release-runner.ts for production decisions and found checkpoint at L153–157 and the environment-only publication test at L490 feeding admit at L506.
resources:
  - release-admission
dod_command: npm run typecheck && node --test tests/scenarios/release-publication.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/release.test.ts tests/infra/ops.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For a new APPLY or publication, the runner shall refuse missing identity, wrong digest, environment or role, conflicting supplied config digests, or expiry at admission without recording intent or executing a command.
  - R2. At CHECKPOINT and dispatch, only production grants of the goal generation shall qualify, treating an absent grant generation as zero and preserving prior records.
  - R3. A lease wait shall invalidate an expired grant, preserve validity at exact expiry and allow an authorised interrupted APPLY to reconcile without reissue or fresh permission.
  - R4. Resumed publishing recovery shall require recovery authority and production coverage of recover, failing with rollback-auth or release-auth respectively, while non-publishing recovery and migration refusal remain intact.
  - R5. For a publishing binding without a production grant naming its environment, the runner shall preserve the original release-auth message and pending disposition even with a missing working directory.
  - R6. `docs/DELIVERY-OPS.md` shall state (a) generation, expiry and effect binding, (b) what the recovery of a publication requires and (c) that the emergency exception is unchanged.
acceptance:
  - 1. tests/scenarios/release-publication.test.ts :: one production record covers the actual effect [R1] [dod arm 2]
  - 2. tests/scenarios/release-lease.test.ts :: old grants do not authorise a later generation [R2] [dod arm 2]
  - 3. tests/scenarios/release-reissue.test.ts :: APPLY expiry is checked again after waiting [R3] [dod arm 2]
  - 4. tests/scenarios/release-lease.test.ts :: publishing recovery needs both grants independently [R4] [dod arm 2]
  - 5. tests/scenarios/release-publication.test.ts :: publication refusal precedes the missing directory [R5] [dod arm 2]
  - 6. tests/scenarios/release-lease.test.ts :: the expiry boundary is inclusive when a lease clears [R3] [dod arm 2]
  - 7. The revised documentation covers each stated condition (reviewer-verified against the diff). [R6]
  - 8. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 9. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
depends_on:
  - T0-STAGE-ENVIRONMENT
budget: 118
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No change to the authority issuer, no new clock tolerance and no claim of atomic revocation at the provider.
---

# T0-RELEASE-AUTH-RECHECK

## Deliverable

A new apply-deploy or publication needs a matching production record for the actual candidate, environment and operation at admission.

## Decision

Option A of issue 1722, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.
