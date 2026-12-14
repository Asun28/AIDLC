---
id: T0-ORCH-TERMINAL-MEMBER
title: "`aidlc orch` and `aidlc orch claim` count no claim member bound to a terminal goal as busy, so it blocks no disjoint ready card"
status: merged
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

## PR summary

### What
`aidlc orch` and `aidlc orch claim` no longer count a claim member bound to a terminal goal as busy. That member blocks no ready card on its paths. The `aidlc orch agree` prompt no longer names it as a running card.

### Why / Intent
Issue 1079: after PR 1078 merged the first member of a group, `aidlc orch` refused 10 ready cards as `not resourcesDisjoint` with it. The block lasted until the last member ended. The lane count and `readyItems` stay as they are, because a live claim is still one running lane.

### How / Behaviour
`OrchInput` gains `status`, the goal statuses that `orchInput` already computed for `liveClaims`. The new `runningMembers` in `src/core/orch.ts` keeps the members that are unbound or bound to a goal not read `terminal`. `busyCards`, `liveClaims` and the agree prompt in `src/cli/main.ts` use it.

### System impact
Callers of `selectOrch` and `admitClaim` must give `status`; the CLI is the only caller.
CLI/API/state compatibility: No command, option, exit code, key or record changes. The ledger keeps its form.
Performance and resource lifetime: The CLI reads the same goal records and starts no new process.
Concurrency and locking: Not applicable: no lock changes, and the reads stay outside every ledger section.

### Security
Permissions and trust boundaries: Not applicable: the same commands read the same state.
Untrusted input: Not applicable: no new input; goal ids come from the parsed ledger.
Secrets and personal data: Not applicable: no secret or personal data reaches any output.
Dependency changes: Not applicable: no package changes.

### Tests and review
Row T of `tests/core/orch-groups.test.ts` covers members bound to terminal, open and absent goals and an unbound member. A new directive row and a new agree test in `tests/surface/orch-cli.test.ts` cover the CLI.
Failure cases: an unbound member, a member bound to an open goal and a member bound to an absent goal each still block a card on their paths.
Evidence and verification limits: The DoD passed on Windows 11 and Node 22 with TEMP outside every checkout. CI runs the full suite and the build.

### Risk
Low: the rule only drops members whose goal ended, and an absent goal still reads as running.
Failure and detection: A wrong read dispatches a card beside a running member, so two lanes edit the same paths. A merge conflict of the later pull request shows it.
Rollback and state recovery: Revert the commit. The change writes no state.

### Ownership
Card T0-ORCH-TERMINAL-MEMBER, goal g-20261214045358-83f217, issue 1079.

### Docs
Not applicable in this PR: doc_sync updates `docs/OPERATIONS.md` and `specs/orchestrator.md` after merge, as the card says.

## Attempt evidence

RED commit 4e3dd39e: `node --test tests/core/orch-groups.test.ts tests/surface/orch-cli.test.ts` exit 1; tests 81, pass 78, fail 3. Row T reports `T0-R-DONE: not resourcesDisjoint with T0-M1`; the directive row reports kind `idle` and no item; the agree test reports `== running T1-C ==`.

| Item | Proof | Result |
|---|---|---|
| 1 | row T of `tests/core/orch-groups.test.ts` | RED on 4e3dd39e, then pass |
| 2 | `busy cards: a group member bound to a terminal goal blocks no ready card on its paths, an unbound member does` | RED on 4e3dd39e, then pass |
| 3 | `agree names no running group member bound to a terminal goal` | RED on 4e3dd39e, then pass |
| 4 | the other DoD tests; existing lines change only in the `status: {}` defaults and the fixture `paths` option | pass |
| 5 | `tests/surface/changelog-fragments.test.ts` with the fragment | pass |

Guard sweep (`_local/lanes/T0-ORCH-TERMINAL-MEMBER/mutants.txt`; each mutant run on the orch-groups, orch-select and orch-cli test files, then restored):

| Guard | Loosened form | Failing test |
|---|---|---|
| `runningMembers` in `busyCards` | every claim card is busy | row T; busy cards directive row |
| `status[goal] !== 'terminal'` | every member runs | rows C1 to C6; row T; goal statuses row; busy cards row; agree terminal test; DONE-goal orch and claim tests |
| `!== 'terminal'` over an absent goal | an absent goal reads as finished (`=== 'open'`) | rows C1 to C6; row T; goal statuses row |
| `goal === undefined` | an unbound member is dropped | rows C1 to C6; row T; rows D1 and D2; busy cards row; claim T1-E; agree tests |
| `status` in `orchInput` | the CLI passes `status: {}` | busy cards row; agree terminal test |
| `runningMembers` in the agree prompt | the prompt names every claim card | agree terminal test |
| `Object.hasOwn(claim.goals, id)` | `claim.goals[id]` | equivalent: an inherited key such as `constructor` gives a value that `status` does not read `terminal`, so the member runs either way |
