---
id: T0-LATER-REGISTER
title: "Register eight historical checks with enforcement disabled"
status: merged
branch: T0-LATER-REGISTER
worktree: D:\wt\AIDLC\T0-LATER-REGISTER
allow_paths:
  - docs/reliability/later-checks.json
  - specs/tasks/T0-LATER-REGISTER.md
dod_command: npm run typecheck && node --test tests/surface/prose.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The draft register shall list the eight issue 1680 promises once with source, cohort, original criterion, observed values and missing fields.
  - R2. The register shall separate partial observations from final results and record null for unknown numbers.
  - R3. The register shall keep enforcement disabled with eight open rows, unassigned historical clocks and the 2027-03-31 review date.
acceptance:
  - 1. Compare the seven listed sources and rule-retirement section 4 with eight distinct IDs (reviewer-verified against the diff) [R1]
  - 2. No old baseline or estimate is a new measurement and no open row contains a final disposition (reviewer-verified against the diff) [R2]
  - 3. No test, workflow or package script reads this draft (reviewer-verified against the diff) [R3]
depends_on: []
budget: 90
forbid:
  - Paid experiments or new model measurements
  - Publishing raw local records or credentials
non_goals:
  - Changing the product rule under observation
tdd: false
---

# T0-LATER-REGISTER

## Deliverable
Register eight historical checks with enforcement disabled.

Refs #1680. Priority P0. Limit 90 added plus deleted lines outside this card, including tests and docs.
Use the compact later-checks.json proposal. The historical IDs are R8, RULING, THROUGHPUT, SCOPE, CONTINUE, STE, TREE and DELIVERY. Never infer deadlines from the date of this audit.

## Acceptance
Run the DoD above on the candidate. Expect exit 0. Record missing evidence as unknown.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1707.

- Take the JSON of issue 1707. The values of `recommendation` are written in English: `collect evidence`, `keep the shards`, `keep the guidance`.
- Check each source line again on the base, because line numbers moved after 5ab6c8c6. A source that moved gets its new line.
