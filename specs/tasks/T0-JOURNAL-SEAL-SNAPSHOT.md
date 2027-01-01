---
id: T0-JOURNAL-SEAL-SNAPSHOT
title: "Validate a journal snapshot at seal append time"
status: merged
branch: T0-JOURNAL-SEAL-SNAPSHOT
worktree: D:\wt\AIDLC\T0-JOURNAL-SEAL-SNAPSHOT
allow_paths:
  - src/state/journal.ts
  - tests/infra/journal.test.ts
  - tests/infra/lock-order.test.ts
  - changelog.d/T0-JOURNAL-SEAL-SNAPSHOT.md
  - specs/tasks/T0-JOURNAL-SEAL-SNAPSHOT.md
resources:
  - journal-lock-tests
dod_command: npm run typecheck && node --test tests/infra/journal.test.ts tests/infra/lock-order.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The seal method shall reject blank or mismatched goal IDs and missing, empty, malformed, mixed-goal, unbound or chain-invalid histories before calling the predicate, including earlier edits with an unchanged tail.
  - R2. Under the append lock, only synchronous true shall append one seal to the validated head, retaining any intervening event and writing nothing for false, a throw or a Promise.
  - R3. Ordinary append, genesis, verify, failure cleanup and exports shall remain unchanged, with no other lock inside journal validation and no lock left on refusal.
acceptance:
  - 1. tests/infra/journal.test.ts :: only a verified history for one goal reaches the predicate [R1] [dod arm 2]
  - 2. tests/infra/journal.test.ts :: seal decisions use one locked snapshot [R2] [dod arm 2]
  - 3. tests/infra/lock-order.test.ts :: the journal stays innermost on both outcomes [R3] [dod arm 2]
  - 4. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 5. The changelog fragment states the deliverable in one line (reviewer-verified against the diff). [R1] [dod arm 2]
depends_on: []
budget: 190
size_exception: "approved under the owner's standing word of 2026-12-13 (growth below 200 lines for R3 repairs) and the owner's delegation of 2027-01-01T01:33Z, decision D4: raised from 92 to 190 after R3 decision 4; the repair gives 179 changed lines, 56 in src/state/journal.ts, 122 in the two test files, 1 in the changelog"
tdd: true
forbid:
  - Live services or paid experiments
  - Changing review budgets or granting new authority
non_goals:
  - No journal migration, background export or general change to ordinary event acceptance.
---

# T0-JOURNAL-SEAL-SNAPSHOT

## Deliverable

Provide a seal-specific append path that validates a nonempty snapshot and checks the sealing preconditions against that same snapshot before writing.

## Decision

Option A of issue 1729, decided on 2027-01-01 under the owner's delegation of 2027-01-01T01:33Z.
