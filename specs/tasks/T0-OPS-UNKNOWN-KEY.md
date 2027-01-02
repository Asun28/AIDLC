---
id: T0-OPS-UNKNOWN-KEY
title: "Refuse a key that aidlc.ops.json does not know"
status: merged
branch: T0-OPS-UNKNOWN-KEY
worktree: D:\wt\AIDLC\T0-OPS-UNKNOWN-KEY
allow_paths:
  - src/delivery/ops.ts
  - tests/infra/ops.test.ts
  - docs/DELIVERY-OPS.md
  - templates/docs/DELIVERY-OPS.md
  - changelog.d/T0-OPS-UNKNOWN-KEY.md
  - specs/tasks/T0-OPS-UNKNOWN-KEY.md
dod_command: npm run typecheck && node --test tests/infra/ops.test.ts tests/scenarios/health-op.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/release-package-config.test.ts tests/scenarios/release-report-step.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF an object of `aidlc.ops.json` (the file itself, an environment, an operation, a health signal or its threshold) holds a key that its schema does not name, THEN `loadDeliveryOps` shall return `unreadable` with an error that holds the key.
  - R2. An environment name shall stay free. The name `__proto__` shall be dropped as before, so that it still counts as production.
  - R3. The report that a `health` operation prints shall be read as before, with its unknown keys dropped.
  - R4. Both copies of DELIVERY-OPS.md shall state R1 and shall list only the target selections that the schema accepts (`arg`, `env`, `none`).
acceptance:
  - 1. tests/infra/ops.test.ts :: a key the configuration does not know makes the file unreadable in each of its objects, and the error names it - one row per object of R1 and one for the key `__proto__` in an operation; `resolveRoles` then reports the problem `ops config unreadable`. [R1] [dod arm 2]
  - 2. tests/infra/ops.test.ts :: the same test loads an environment with an unusual name and drops the name `__proto__`. [R2] [dod arm 2]
  - 3. The assertions of tests/scenarios/health-op.test.ts on unknown report keys pass unchanged. [R3] [dod arm 2]
  - 4. tests/infra/ops.test.ts :: the template copy of DELIVERY-OPS.md is the repository's. The wording is reviewer-verified against the diff. [R4] [dod arm 2]
  - 5. `templates/aidlc.ops.example.json` still loads (tests/surface/templates.test.ts). [R1] [dod arm 2]
  - 6. Typecheck and tree checks pass, and the changelog fragment states the change in one line. [R1] [dod arm 1] [dod arm 2]
depends_on: []
budget: 60
tdd: true
sweep: "git grep -n 'loadDeliveryOps\\|DeliveryOpsConfig.parse\\|OperationBinding.parse' -- src tests. The callers in src (doctor, op reconcile, release roles, the release runner) already handle `unreadable`. No caller and no fixture passes an unknown key. The object schemas of src/delivery/ops.ts that stay as they are belong to the health report."
forbid: ["Weaker existing assertions", "A change of HealthReport", "Exceeding 60 changed lines"]
non_goals:
  - "Unknown keys of aidlc.config.json."
  - "A new stop reason or a change of the release runner."
  - "A spelling suggestion in the error."
diagnosis:
  root_cause: "The schemas are plain z.object, which drops an unknown key. A misspelled optional key then reads as not set and its default applies."
doc_sync: "docs/DELIVERY-OPS.md and its template copy. docs/OPERATIONS.md shows an example with known keys only and names the schema, and it already says that an unreadable configuration stops with `release-config`. All of it stays true."
---

# T0-OPS-UNKNOWN-KEY

## Deliverable

A misspelled key in `aidlc.ops.json` stops the release instead of being dropped.

## What a dropped key does today

| Misspelled key | Default that applies | Effect |
|---|---|---|
| `failurePattern` of a synchronous deploy | none | exit 0 alone reads as `succeeded` |
| `async` | `false` | exit 0 reads as `succeeded`, although the command only submitted the work |
| `production` of an environment | `false` | the environment does not count as production |
| `triggersPublication` | `false` | the publication check is skipped |
| `minSamples` of a signal | 1 | one sample is enough for PASS |

## Decisions

Decision D72 of 2027-01-02, under the owner's delegation of 2027-01-02T07:56Z.

- Refuse, do not warn. docs/DELIVERY-OPS.md already says that a configuration that cannot be read is a failure and never "off".
- The path exists: `unreadable` already stops a release with `release-config`, and `aidlc doctor` prints the error.
- Cost: a file with an extra key that loaded before stops after the upgrade, also for a release that runs at that time. The changelog line says so and names `aidlc doctor`.
- The guide named a target selection `config` that the schema never accepted. The text is corrected.
