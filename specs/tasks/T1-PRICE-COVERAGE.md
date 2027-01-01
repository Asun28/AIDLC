---
id: T1-PRICE-COVERAGE
title: "Expose missing prices for active roles before comparing spend"
status: merged
branch: T1-PRICE-COVERAGE
worktree: D:\wt\AIDLC\T1-PRICE-COVERAGE
allow_paths:
  - bench/outcome/price-coverage.ts
  - bench/outcome/README.md
  - tests/surface/outcome-usage.test.ts
  - changelog.d/T1-PRICE-COVERAGE.md
  - specs/tasks/T1-PRICE-COVERAGE.md
resources:
  - outcome-readme
dod_command: npm run typecheck && node --test tests/surface/outcome-usage.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The helper shall flag claude-opus-5-6 and claude-sonnet-5-6 in the pinned fixture, report disabled R2 separately and distinguish the codex reviewer alias from gpt-6.3-astra.
  - R2. Observed coverage shall use frozen cost rows after exclusions, preserving zero and treating missing model or input tokens as unpriced in price fixtures.
  - R3. For 2 plus one unpriced row the helper shall show 2 observed, coverage 1/2 and unknown total, with null all-unknown subtotal, null empty coverage and no savings claim across gaps or errors.
  - R4. The README shall state (a) supported frozen inputs, (b) configured versus observed coverage and (c) why an incomplete period cannot support savings claims.
acceptance:
  - 1. tests/surface/outcome-usage.test.ts :: effective role and fallback IDs are distinct from aliases [R1] [dod arm 2]
  - 2. tests/surface/outcome-usage.test.ts :: price gaps stay distinct from zero usage [R2] [dod arm 2]
  - 3. tests/surface/outcome-usage.test.ts :: partial and empty coverage cannot imply savings [R3] [dod arm 2]
  - 4. The revised documentation covers each stated condition (reviewer-verified against the diff). [R4]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 6. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
depends_on: []
budget: 78
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No fetching prices, rewriting session logs, borrowing older model prices or equating list estimates with subscription spend.
---

# T1-PRICE-COVERAGE

## Deliverable

Before comparing periods, expose gaps in configured coverage and separately in observed rows. Keep known subtotal, eligible row count and unpriced count.

## Decision

Option A of issue 1642, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.
