---
id: T0-AUDIT-FULL-EXIT
title: "Return an inconclusive status for unsupported full-audit claims"
status: merged
branch: T0-AUDIT-FULL-EXIT
worktree: D:\wt\AIDLC\T0-AUDIT-FULL-EXIT
allow_paths:
  - src/cli/main.ts
  - docs/OPERATIONS.md
  - tests/scenarios/audit.test.ts
  - changelog.d/T0-AUDIT-FULL-EXIT.md
  - specs/tasks/T0-AUDIT-FULL-EXIT.md
resources:
  - audit-cli
dod_command: npm run typecheck && node --test tests/scenarios/audit.test.ts tests/surface/verifier.test.ts tests/surface/verifier-binding.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For --claim-full without blocking findings, only a nonempty set of verified claims shall exit 0, with missing capability, missing required facts and empty --all exiting 2.
  - R2. Across distinct goals the command shall return 2 for mixed verified and inconclusive claims and 1 if any blocking finding exists.
  - R3. JSON and human output shall preserve the existing reports and warnings, including empty JSON arrays, while plain verify retains its exit contract.
  - R4. Operations guidance shall specify (a) exit values and precedence, (b) plain verify compatibility and (c) migration for scripts checking only process success.
acceptance:
  - 1. tests/scenarios/audit.test.ts :: verified and inconclusive claims have different status [R1] [dod arm 2]
  - 2. tests/scenarios/audit.test.ts :: a blocking finding wins across goals [R2] [dod arm 2]
  - 3. tests/scenarios/audit.test.ts :: both output modes preserve the claim evidence [R3] [dod arm 2]
  - 4. The revised documentation covers each stated condition (reviewer-verified against the diff). [R4]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 6. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
  - 7. Reviewer-verified against the diff: the helper `verify` of `tests/scenarios/audit.test.ts` (acceptance 4 of T1-AUDIT-FACTS) takes the expected exit code. It is 2 for the claims that report `BLOCKED/capability` and 0 for every other call there. No other expectation changes. [R1]
depends_on: []
budget: 72
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No new audit level. The asserted host boundary and current git or gh fact coverage remain visible limitations.
---

# T0-AUDIT-FULL-EXIT

## Deliverable

For an explicit --claim-full request, use 1 for a blocking finding, 2 for an empty or inconclusive result without a block, and 0 only for a non-empty set of verified claims. Keep plain verify compatible.

## Decision

Option A of issue 1728, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.
