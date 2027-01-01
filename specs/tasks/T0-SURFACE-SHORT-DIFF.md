---
id: T0-SURFACE-SHORT-DIFF
title: "Keep strict export checks while shortening failure output"
status: merged
branch: T0-SURFACE-SHORT-DIFF
worktree: D:\wt\AIDLC\T0-SURFACE-SHORT-DIFF
allow_paths:
  - tests/surface/public-surface.test.ts
  - changelog.d/T0-SURFACE-SHORT-DIFF.md
  - specs/tasks/T0-SURFACE-SHORT-DIFF.md
dod_command: npm run typecheck && node --test tests/surface/public-surface.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For missing or extra exports the failure shall name the file, every differing name, both counts and the first mismatch index without dumping either array or unchanged neighbours.
  - R2. The check shall accept identical lists and reject replacement, duplicate, swap, either strict prefix and long-name differences while preserving parse and sort failures.
  - R3. On matched same-Node fixtures the change shall preserve exit status and the failing TAP test name while reducing bytes for one missing export among 1000.
acceptance:
  - 1. tests/surface/public-surface.test.ts :: a middle removal from 1000 names omits the 999 unchanged names [R1] [dod arm 2]
  - 2. tests/surface/public-surface.test.ts :: order and prefix failures survive scalar comparison [R2] [dod arm 2]
  - 3. tests/surface/public-surface.test.ts :: a single missing export retains an identifiable failure [R3] [dod arm 2]
  - 4. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 5. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
depends_on: []
budget: 48
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No sampling of changed names, global truncation, pass-output changes, reporter installation or conversion of bytes to token savings.
---

# T0-SURFACE-SHORT-DIFF

## Deliverable

Keep the exact ordered export check and every changed name while removing the automatic dump of both complete arrays.

## Decision

Option A of issue 1657, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.
