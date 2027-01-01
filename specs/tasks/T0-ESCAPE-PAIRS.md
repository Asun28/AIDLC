---
id: T0-ESCAPE-PAIRS
title: Retain individual outcome links before aggregation
status: merged
branch: T0-ESCAPE-PAIRS
worktree: D:\wt\AIDLC\T0-ESCAPE-PAIRS
allow_paths:
  - bench/outcome/views/30-github.sql
  - tests/surface/outcome-github.test.ts
  - changelog.d/T0-ESCAPE-PAIRS.md
  - specs/tasks/T0-ESCAPE-PAIRS.md
dod_command: npm run typecheck && node --test tests/surface/outcome-github.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
requirements:
  - R1. Given stored GitHub outcome tables, the detail view shall emit one link per distinct diagnosis and strictly earlier referenced merge or per revert and earlier full merge SHA match.
  - R2. Each row shall retain source keys, outcome kind, available card and PR identities on both sides, UTC times, separate head and merge SHAs and ambiguity status.
  - R3. For unresolved or repeated matches the view shall preserve triage evidence without asserting a defect or review verdict.
  - R4. The existing weekly summaries and the --no-github path shall remain unchanged.
acceptance:
  - "1. tests/surface/outcome-github.test.ts :: distinct earlier links preserve one weekly mention [R1] [R2] [R4] [dod arm 2]"
  - "2. tests/surface/outcome-github.test.ts :: full revert identity and unresolved cases stay unlabelled [R1] [R3] [dod arm 2]"
depends_on: []
budget: 120
tdd: true
forbid:
  - network access
  - credentials
  - paid model calls
  - GitHub writes
non_goals:
  - Exporting source text or private session data
  - Case admission and changes to historical summaries
---

# T0-ESCAPE-PAIRS

## Deliverable

Expose individual candidate links for offline triage while preserving the weekly aggregates.

## Decision

Option A of issue 1687, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.
