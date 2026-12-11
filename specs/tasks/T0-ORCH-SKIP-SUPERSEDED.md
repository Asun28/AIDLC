---
id: T0-ORCH-SKIP-SUPERSEDED
title: "`aidlc orch` offers no superseded card: `readyItems` leaves out a card with `superseded_by` set"
status: merged
branch: T0-ORCH-SKIP-SUPERSEDED
worktree: D:\wt\AIDLC\T0-ORCH-SKIP-SUPERSEDED
allow_paths:
  - src/core/orch.ts
  - tests/core/orch-groups.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-ORCH-SKIP-SUPERSEDED.md
  - specs/tasks/T0-ORCH-SKIP-SUPERSEDED.md
dod_command: npm run typecheck && node --test tests/core/orch-groups.test.ts tests/core/orch-select.test.ts tests/core/orch-contract.test.ts tests/core/orch.test.ts tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a card has `superseded_by` set, `readyItems` shall place that card in no item, neither alone nor in a small-bug group.
  - R2. When an item id names a card that has `superseded_by` set, `admitClaim` shall fail with `ready`.
  - R3. `docs/OPERATIONS.md`, paragraph "Ready cards", shall state (a) that a card with `superseded_by` set is not ready.
  - R4. `changelog.d/T0-ORCH-SKIP-SUPERSEDED.md` shall hold one line that states the deliverable.
acceptance:
  - 1. A new test in `tests/core/orch-groups.test.ts` gives `readyItems` small bugs T0-S1, T0-SUP (`superseded_by` set), T0-S2, T0-S3 and T0-S4 of one group key, and a plain card T0-PSUP with `superseded_by` set. It asserts the items `group:T0-S1+T0-S2+T0-S3` and `T0-S4`, and the same ids from `selectOrch`. The test fails on the base. [R1] [dod arm 2]
  - 2. The same test asserts that `admitClaim` of `T0-PSUP` and of `group:T0-S1+T0-S2+T0-SUP` each returns `{ ok: false, failed: 'ready' }`. On the base both are admitted. [R2] [dod arm 2]
  - 3. The other tests of the DoD pass with no line changed. [R1] [dod arm 2]
  - 4. Doc text (reviewer-verified against the diff). `docs/OPERATIONS.md` makes statement (a) of R3. [R3]
  - 5. `tests/surface/changelog-fragments.test.ts` passes with the fragment. Its text is reviewer-verified against the diff. [R4] [dod arm 2]
depends_on: []
budget: 30
tdd: true
diagnosis:
  root_cause: "Spec R7 (specs/orchestrator.md) and `readyItems` (src/core/orch.ts:55) define a ready card without `superseded_by`. A replaced card keeps `status: todo`. The registry holds 128 such cards, early in registry order."
  same_class: "src/artifacts/card-impact.ts:64 leaves superseded cards out of its open cards. board.ts:73 marks them, worktree-reclaim.ts:144 reads them as finished, and card.ts:151 lowers some findings to warnings. `selectArc` (src/core/arc.ts:104) picks only the cards of a goal, so it stays out of scope. `selectOrch` and `admitClaim` both call `readyItems`, so one filter covers both."
non_goals:
  - "the holds on superseded cards: a held card is already left out, and an unhold is the owner's act"
  - "a card whose `depends_on` names a superseded card that never merged: it stays not ready"
  - "R7 of specs/orchestrator.md: a plan commit changes it (doc_sync)"
hygiene: "Checked against the ten newest lessons of docs/LESSONS.md on 2026-12-06. The test uses the namespace import (T1-ORCH-SELECT). The RED receipt is the complete TAP output, with TEMP and TMP outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED). No test pins the OPERATIONS.md Orchestrator section (T0-BOARD-SUPERSEDED)."
doc_sync: "specs/orchestrator.md R7: add the `superseded_by` condition after merge"
---

# T0-ORCH-SKIP-SUPERSEDED

From issue 795.

## Deliverable
`aidlc orch` and `aidlc orch claim` treat a card with `superseded_by` set as not ready.

## Why
On 2026-12-06 the first dispatch offered four cards. Three of them have merged successors. A session that follows such a dispatch spends one `aidlc orch agree` call on each item that holds a superseded card.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/orch-groups.test.ts tests/core/orch-select.test.ts tests/core/orch-contract.test.ts tests/core/orch.test.ts tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new superseded test passes; the other orch tests pass unchanged.
