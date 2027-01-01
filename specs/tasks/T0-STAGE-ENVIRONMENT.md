---
id: T0-STAGE-ENVIRONMENT
title: "Keep staging deploys off known production targets"
status: merged
branch: T0-STAGE-ENVIRONMENT
worktree: D:\wt\AIDLC\T0-STAGE-ENVIRONMENT
allow_paths:
  - src/loop/release-runner.ts
  - docs/DELIVERY-OPS.md
  - templates/docs/DELIVERY-OPS.md
  - tests/scenarios/release-lease.test.ts
  - tests/scenarios/release.test.ts
  - changelog.d/T0-STAGE-ENVIRONMENT.md
  - specs/tasks/T0-STAGE-ENVIRONMENT.md
sweep: Searched release-runner.ts for stage-deploy dispatch and found one issue call at L345 and one shared admission at L502–506.
resources:
  - release-admission
dod_command: npm run typecheck && node --test tests/scenarios/release-lease.test.ts tests/scenarios/release.test.ts tests/infra/ops.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For a new STAGE deploy, the runner shall stop with release-config before any intent, intent event or command for literal production or any production-marked target, including case and slash aliases.
  - R2. Even with a custom production default, staging approval or a conflicting staging alias, the runner shall block the same targets from PREPARE and release its own lease when safe.
  - R3. The runner shall preserve same-target waiting, concurrent distinct staging targets, custom unmapped staging names, the separate production checkpoint, migration refusal and reconciliation without reissue.
  - R4. `docs/DELIVERY-OPS.md` shall state (a) which environment names count as production, (b) that two names of one lease file are one environment and (c) that a name no configuration marks as production needs a limit at the provider.
acceptance:
  - 1. tests/scenarios/release-lease.test.ts :: restored STAGE blocks reserved and second flagged names [R1] [dod arm 2]
  - 2. tests/scenarios/release.test.ts :: staging approval cannot override production identity [R2] [dod arm 2]
  - 3. tests/scenarios/release-lease.test.ts :: two staging targets progress while a contender waits [R3] [dod arm 2]
  - 4. tests/scenarios/release.test.ts :: the production checkpoint remains separate [R3] [dod arm 2]
  - 5. The revised documentation covers each stated condition (reviewer-verified against the diff). [R4]
  - 6. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 7. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
depends_on: []
budget: 88
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No new provider discovery. An unmapped environment or a command that ignores its target is still unverified.
---

# T0-STAGE-ENVIRONMENT

## Deliverable

Before recording a new stage-deploy, stop with release-config if its environment resolves to a known production target, including a resumed STAGE.

## Decision

Option A of issue 1721, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.
