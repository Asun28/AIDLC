---
id: T0-RELEASE-REPORT-OWNER
title: "Bind release reports to the stored goal, generation and target"
status: merged
branch: T0-RELEASE-REPORT-OWNER
worktree: D:\wt\AIDLC\T0-RELEASE-REPORT-OWNER
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/release.test.ts
  - tests/scenarios/release-terminal-replay.test.ts
  - tests/scenarios/goal-update.test.ts
  - tests/scenarios/release-lease.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-RELEASE-REPORT-OWNER.md
  - specs/tasks/T0-RELEASE-REPORT-OWNER.md
sweep: Searched controller.ts for decideReport and found report preflight, locked re-read and delivery replay at L701, L705 and L558.
resources:
  - release-admission
dod_command: npm run typecheck && node --test tests/scenarios/release.test.ts tests/scenarios/release-terminal-replay.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/release-lease.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. At both report reads the controller shall reject a mismatched stored ID, goal, generation or target without modifying either goal, attempt or journal, even for a foreign DONE.
  - R2. Both flat and nested patches shall reject id, goalId, generation, target and the four existing protected fields by presence, including identical, undefined and mixed-shape values.
  - R3. The controller shall accept the same-owner PREPARE environment update and reject later raw changes to candidateDigest, sourceSha, configDigest or environment.
  - R4. A conflicting target in the same generation shall cause an audit stop without attempt changes, release credit or replacement, while ordinary empty reports and valid terminal replay still apply once.
  - R5. An invalid migration target patch shall fail before writes while valid migration completion still stops for missing capability and a valid staging report still observes the goal lock.
  - R6. `docs/OPERATIONS.md` shall distinguish (a) a refused report that writes nothing, (b) a recorded audit stop and (c) a binding update that only PREPARE accepts. The list of refused patch keys there shall name all of them.
acceptance:
  - 1. tests/scenarios/release.test.ts :: foreign ownership and stale locked reads preserve records [R1] [dod arm 2]
  - 2. tests/scenarios/release.test.ts :: raw patches cannot supply owned fields [R2] [dod arm 2]
  - 3. tests/scenarios/release.test.ts :: candidate binding survives later reports [R3] [dod arm 2]
  - 4. tests/scenarios/release-terminal-replay.test.ts :: a staging result never credits production [R4] [dod arm 2]
  - 5. tests/scenarios/release-lease.test.ts :: migration capability survives target refusal [R5] [dod arm 2]
  - 6. tests/scenarios/goal-update.test.ts :: the staging report waits for the goal record lock [R5] [dod arm 2]
  - 7. The revised documentation covers each stated condition (reviewer-verified against the diff). [R6]
  - 8. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 9. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
depends_on: []
budget: 149
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No rewrite of legacy records, no new report schema and no change to the issuer of production grants.
---

# T0-RELEASE-REPORT-OWNER

## Deliverable

A report must reference an attempt already owned by the same goal, generation and delivery target. An input patch cannot select its owner.

## Owner decision of 2027-01-01

The owner accepts 149 changed lines for this card, above the 120-line ceiling of issue 1723. The owner defers the two open review findings (F4 `stale-release-binding`, F5 `occupied-release-id`) to issue 1778. One card after T0-DEPLOY-ACTIVE-GOAL repairs both.

## Decision

Option A of issue 1723, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.
