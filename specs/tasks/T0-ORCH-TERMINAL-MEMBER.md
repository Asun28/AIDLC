---
id: T0-ORCH-TERMINAL-MEMBER
title: "`aidlc orch` and `aidlc orch claim` count no claim member bound to a terminal goal as busy, so it blocks no disjoint ready card"
status: todo
branch: T0-ORCH-TERMINAL-MEMBER
worktree: D:\wt\AIDLC\T0-ORCH-TERMINAL-MEMBER
allow_paths:
  - src/core/orch.ts
  - src/cli/main.ts
  - tests/core/orch-groups.test.ts
  - tests/core/orch-select.test.ts
  - tests/surface/orch-cli.test.ts
  - changelog.d/T0-ORCH-TERMINAL-MEMBER.md
  - specs/tasks/T0-ORCH-TERMINAL-MEMBER.md
dod_command: npm run typecheck && node --test tests/core/orch-groups.test.ts tests/core/orch-select.test.ts tests/core/orch-contract.test.ts tests/core/orch.test.ts tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a member of a live claim is bound to a goal whose status is `terminal`, `selectOrch` and `admitClaim` shall not count that member as a busy card.
  - R2. When a member of a live claim is unbound, or bound to a goal whose status is `open`, `missing` or absent, `selectOrch` and `admitClaim` shall count that member as a busy card.
  - R3. The input that `aidlc orch`, `aidlc orch claim` and `aidlc orch agree` build shall carry the goal statuses that `liveClaims` already receives.
  - R4. The `aidlc orch agree` prompt shall name no member of another live claim that is bound to a terminal goal as a running card.
  - R5. `changelog.d/T0-ORCH-TERMINAL-MEMBER.md` shall hold one line that states the deliverable.
acceptance:
  - 1. Row T of `tests/core/orch-groups.test.ts` has claim members bound to a terminal goal, unbound, bound to an open goal and bound to an absent goal. A ready card shares the paths of each. `selectOrch` dispatches only the card beside the terminal member and gives a reason for each other card. `admitClaim` returns `ok` for that card and `disjoint` for the others. The row fails on the base. [R1] [R2] [dod arm 2]
  - 2. A new directive row of `tests/surface/orch-cli.test.ts` runs `aidlc orch` on a group claim. Its member T1-GA is bound to a terminal goal and T1-GB is unbound. The directive dispatches T1-QA, on the paths of T1-GA, and not T1-QB, on the paths of T1-GB. The row fails on the base. [R1] [R2] [R3] [dod arm 2]
  - 3. A new agree test of `tests/surface/orch-cli.test.ts` runs beside a group claim whose member T1-C is bound to a terminal goal. The prompt names T1-B as the only running card. On the base it also names T1-C. [R3] [R4] [dod arm 2]
  - 4. The other tests of the DoD pass. Existing tests change only in the `status: {}` default of the two `input` helpers and the `paths` option of the CLI `fixture`. [R1] [R2] [dod arm 2]
  - 5. `tests/surface/changelog-fragments.test.ts` passes with the fragment. Its text is reviewer-verified against the diff. [R5] [dod arm 2]
depends_on: []
budget: 68
tdd: true
sweep: "grep -n claims over src/core/orch.ts and src/cli/main.ts on 0b3d7587. Claim cards feed `busyCards` (orch.ts:69), `readyItems` (:54), the lane count (:100) and the agree prompt (main.ts:1619)."
diagnosis:
  root_cause: "`busyCards` (src/core/orch.ts:69) adds every card of every live claim. `liveClaims` (:77) keeps a group claim live while one member runs. `OrchInput` carries no goal status, so `busyCards` cannot leave out a finished member."
  same_class: "`admitClaim` (:88) and the `selectOrch` reasons (:109) read `busyCards`. The agree prompt (src/cli/main.ts:1619) names every card of other live claims as running; R4 fixes it. `readyItems` and the lane count stay (non_goals)."
non_goals:
  - "the lane count: a live claim stays one running lane (spec R8)"
  - "`readyItems`: a member of a live claim stays not ready, whatever its goal status"
  - "docs/OPERATIONS.md and specs/orchestrator.md: doc_sync changes them after merge, so this card stays disjoint with the ready cards that hold docs/OPERATIONS.md"
hygiene: "Checked against the ten newest lessons of docs/LESSONS.md on 2026-12-14. The RED receipt is the complete TAP output (T0-SWEEP3-METHODS). TEMP and TMP lie outside the user profile (T0-SHIP-SKIPRED-DECLARED) and outside every git checkout, where `aidlc orch` would read that checkout's state."
doc_sync: "docs/OPERATIONS.md, Orchestrator: Claims, The directive and Agreement name the members of a live claim not bound to a terminal goal as running. specs/orchestrator.md: R6 gains the goal statuses; R13, R21 and R30 leave out a member bound to a terminal goal."
---

# T0-ORCH-TERMINAL-MEMBER

From issue 1079.

## Deliverable
`aidlc orch` and `aidlc orch claim` treat a claim member bound to a terminal goal as finished, so it blocks no ready card. `OrchInput` gains `status`, the goal statuses the CLI already computes. A new `runningMembers` of `src/core/orch.ts` holds the rule for `busyCards`, `liveClaims` and the agree prompt.

## Why
On 2026-12-14 the group `T0-BASE-SYNC-CLEAN-MERGE-2+T0-REVIEW-RULE-RERAISE` merged its first member (PR 1078). `aidlc orch` then refused 10 ready cards with `not resourcesDisjoint with T0-BASE-SYNC-CLEAN-MERGE-2`. That member's changes were on main. The block lasts until the last member of a group ends.

## Guard sweep
Six mutants of the draft each turned a DoD test red. `busyCards` read every claim card. `runningMembers` kept every member, read an absent goal as finished, or dropped unbound members. The CLI passed `status: {}`. The agree prompt read every claim card.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/orch-groups.test.ts tests/core/orch-select.test.ts tests/core/orch-contract.test.ts tests/core/orch.test.ts tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: row T, the new directive row and the new agree test pass; the other orch tests pass.
