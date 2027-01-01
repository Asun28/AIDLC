---
id: T1-OUTCOME-GOAL-CARD
title: "Reconcile one usage snapshot by goal and card"
status: merged
branch: T1-OUTCOME-GOAL-CARD
worktree: D:\wt\AIDLC\T1-OUTCOME-GOAL-CARD
allow_paths:
  - bench/outcome/goal-card.sql
  - bench/outcome/README.md
  - tests/surface/outcome-cohort.test.ts
  - changelog.d/T1-OUTCOME-GOAL-CARD.md
  - specs/tasks/T1-OUTCOME-GOAL-CARD.md
resources:
  - outcome-readme
dod_command: node -e "process.exit(require('node:child_process').spawnSync(process.env.DUCKDB_BIN||'duckdb',['--version']).status===0?0:1)" && npm run typecheck && node --test tests/surface/outcome-cohort.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. With repeated run keys and costs A=2, B=5 for one card plus 3 unassigned, the query shall yield 2, 5 and 3 respectively and a global priced subtotal of 10.
  - R2. Matched, null-key and orphan row counts and known amounts shall reconcile to eligible input within USD 0.000001, preserving zero, all-null, empty and no-usage groups separately.
  - R3. Ambiguous cross-goal log matches, missing owners in matched classes, unpriced rows, unobserved pairs and usage or ingest errors shall expose incomplete coverage even without detail rows.
  - R4. A non-skipped local DuckDB test shall verify the standalone query and exclusion counts with the legacy views, frozen reports and automatic loading unchanged.
  - R5. The README shall specify (a) a fresh usage-enabled output directory, (b) view load order, (c) inferred ownership, exclusion and coverage counts and (d) cost-row units.
acceptance:
  - 1. tests/surface/outcome-cohort.test.ts :: duplicate runs cannot multiply the shared card [R1] [dod arm 3]
  - 2. tests/surface/outcome-cohort.test.ts :: outer join preserves orphan and unobserved pairs [R2] [dod arm 3]
  - 3. tests/surface/outcome-cohort.test.ts :: coverage survives empty detail and ambiguous log exclusion [R3] [dod arm 3]
  - 4. tests/surface/outcome-cohort.test.ts :: the opt-in query reconciles one DuckDB snapshot [R4] [dod arm 3]
  - 5. The revised documentation covers each stated condition (reviewer-verified against the diff). [R5]
  - 6. Typecheck and tree checks pass. [R1] [dod arm 2]
  - 7. The local DuckDB executable responds to --version. [R1] [dod arm 1]
  - 8. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 3]
depends_on: []
budget: 106
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - Single snapshot only. No cross-snapshot deduplication, no inferred invoice and no remote usage query.
---

# T1-OUTCOME-GOAL-CARD

## Deliverable

Reconcile one usage-enabled snapshot by goal and card, retaining unmatched costs and unobserved pairs with explicit coverage counts.

## Decision

Option A of issue 1731, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.
