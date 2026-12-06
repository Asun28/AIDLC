---
id: T0-LEDGER-OPEN-SETS
title: "`src/coordination/reconcile.ts` exports the two open-status sets of the operation ledger, and its own check and the six sites of `src/loop/card-runner.ts` read them"
status: merged
branch: T0-LEDGER-OPEN-SETS
worktree: D:\wt\AIDLC\T0-LEDGER-OPEN-SETS
allow_paths:
  - src/coordination/reconcile.ts
  - src/loop/card-runner.ts
  - tests/surface/ledger-open-sets.test.ts
  - tests/scenarios/t0-flow.test.ts
  - changelog.d/T0-LEDGER-OPEN-SETS.md
  - specs/tasks/T0-LEDGER-OPEN-SETS.md
dod_command: npm run typecheck && node --test tests/surface/ledger-open-sets.test.ts tests/infra/reconcile.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/card-amend.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/coordination/reconcile.ts` shall export `OPEN_OPERATION_STATUSES`, a frozen array of `intended`, `issued`, `running` and `UNKNOWN` in that order.
  - R2. `src/coordination/reconcile.ts` shall export `OPEN_PAST_INTENT_STATUSES`, a frozen array of `issued`, `running` and `UNKNOWN` in that order.
  - R3. Each site of the Sites table shall test an operation status against the constant that the table names, in place of its array literal.
  - R4. Each site of the Sites table shall give an operation of each status the outcome it gives on the base.
  - R5. `changelog.d/T0-LEDGER-OPEN-SETS.md` shall state in one line that `src/coordination/reconcile.ts` exports `OPEN_OPERATION_STATUSES` and `OPEN_PAST_INTENT_STATUSES`.
acceptance:
  - 1. `tests/surface/ledger-open-sets.test.ts`, new, its one test. The two exports equal the arrays of R1 and R2, and both are frozen. Fails on the base. [R1] [R2] [dod arm 2]
  - 2. `tests/scenarios/t0-flow.test.ts`, test `R6: a replacement session reclaims the card lease in CLOSE ...`. Before the reclaim, the test records an `intended` merge operation of the card in the goal, and it marks that operation `cancelled` after the reclaim. The reclaim still answers `close`. The test passes on the base and on the candidate. [R4] [dod arm 2]
  - 3. Guard sweep in the attempt evidence. For each site in turn, the constant swapped for the other fails the test file that the Sites table names. [R3] [R4]
  - 4. The other DoD files pass with no line changed. The candidate changes no test file other than the new file and `tests/scenarios/t0-flow.test.ts` (reviewer-verified against the diff). [R4] [dod arm 2]
  - 5. Each changed line under `src/` differs from its base line only by a constant in place of an array literal, an added import name or a declaration of R1 or R2 (reviewer-verified against the diff). [R3] [R4]
  - 6. The changelog line states R5 (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes. [R5] [dod arm 2]
depends_on: [T0-REVIEW-EXHAUSTED-CORE, T0-REVIEW-ALLOWANCE-CONST]
budget: 150
tdd: true
sweep: "Main 89c4d2bb, after T0-REVIEW-EXHAUSTED-CORE (PR 755) and T0-REVIEW-ALLOWANCE-CONST (PR 758); every cited line holds at 34eb9b52. `git grep -n -E \"\\[('(intended|issued|running|UNKNOWN)',? ?)+\\]\" -- src`, then a scan of every `.ts` file under `src/` for an array literal of string literals with the members of either set: ten sites. This card takes the seven of the Sites table. T0-LEDGER-OPEN-SETS-GUARD takes the other three, `src/loop/release-runner.ts:273`, `:308` and `:508`, and the scan test. The grep also finds three other sets, out of scope: `src/audit/verifier.ts:92` (`intended`, `issued`, `running`), `release-runner.ts:325` (`issued`, `running`) and `:328` (`intended`, `UNKNOWN`). `card-runner.ts:1165-1166` compare statuses with `===` and stay. Since 3124f0ff the card-runner sites from `:1438` on moved up 2 lines; their text is unchanged. Issue 536 cites fc3b8684 (`:779`, `:1417`, `:1786`, `:1855`, `:3803`, `:3861`). Tests write the four-status set inline at `tests/infra/reconcile.test.ts:101`, `tests/scenarios/adopt-merge.test.ts:139`, `tests/scenarios/card-amend.test.ts:133`, `tests/scenarios/release-lease.test.ts:26` and `tests/scenarios/release-reissue.test.ts:21`; they stay. Probe of 2026-12-02 on 89c4d2bb: a prototype of this card passed `tsc` and the DoD test files (292 tests); each site's constant swapped for the other failed the file of the Sites table. Without the two lines of acceptance 2, the swap at `card-runner.ts:3825` passed t0-flow (111 tests, 89c4d2bb), and two-windows, foreign-dispatch, takeover-done-race, goal-owed, goal-update, ownership-wait, card-close-cleanup, merge-unconfirmed and unresolved-narration (3124f0ff, same site text). `src/index.ts:32` re-exports `reconcile.ts` whole, so the two constants join the library surface."
forbid: [network, credentials]
non_goals:
  - "T0-LEDGER-OPEN-SETS-GUARD: the three sites of `src/loop/release-runner.ts` and the scan of `src/` that refuses either set written inline"
  - "part 2 of issue 536: the strict enumeration of `ReleaseRunner.strictLedger` (`src/loop/release-runner.ts:200-223`) moved into `OperationLedger`"
  - "the owner decision of issue 536: whether the takeover in `close` (`card-runner.ts:3825`, which ignores `intended` operations and other goals) and `takeover` (`:1436`) use one rule; acceptance 2 pins today's rule"
  - "the sets of one site each (`release-runner.ts:325`, `:328`), the set of `src/audit/verifier.ts:92`, the `===` comparisons of `card-runner.ts:1165-1166`, and the sets written inline in tests"
  - "a change of any status, refusal text, wait or stop"
hygiene: "The constants are typed `readonly OperationStatus[]`, so `.includes(o.status)` type-checks; an `as const` tuple does not accept an `OperationStatus` argument. The test reads the exports through the module namespace, so on the base it fails on its assertion, not on a missing named import. Guard sweep, each row a pattern edit at one site, anchored on text that occurs once in the file, the named file run alone, then restored. `card-runner.ts:800` and `:3883` hold the same text and differ in indent (4 and 6 spaces), so each anchor includes the line break and the indent."
doc_sync: none
---

# T0-LEDGER-OPEN-SETS

## Deliverable
`src/coordination/reconcile.ts` exports the two open-status sets of the operation ledger, and the seven sites of the Sites table read them with no change of set.

## Why
Issue 536, part 1 (audit index 532). Ten sites write a set as an array literal. A new operation status needs up to ten edits, and a missed site lets a ship, a close or a takeover go ahead with an open operation.

This card is the first of two. T0-LEDGER-OPEN-SETS-GUARD changes the three sites of `src/loop/release-runner.ts` and adds the scan of `src/`, which can pass only after both cards.

## Sites
Line numbers at main 89c4d2bb.

| Site | Method | Constant | Test that fails when the other constant is used |
|---|---|---|---|
| `src/coordination/reconcile.ts:100` | `OperationLedger.unresolved` | `OPEN_OPERATION_STATUSES` | `tests/infra/reconcile.test.ts`, `tests/scenarios/unresolved-narration.test.ts` |
| `src/loop/card-runner.ts:800` | `amendmentRefusal` | `OPEN_OPERATION_STATUSES` | `tests/scenarios/card-amend.test.ts` |
| `src/loop/card-runner.ts:1436` | `takeover` | `OPEN_OPERATION_STATUSES` | `tests/scenarios/two-windows.test.ts` |
| `src/loop/card-runner.ts:1806` | `withdrawalRefusal` | `OPEN_OPERATION_STATUSES` | `tests/scenarios/candidate-withdraw.test.ts` |
| `src/loop/card-runner.ts:1875` | `ship`, the earlier merge intent | `OPEN_PAST_INTENT_STATUSES` | `tests/scenarios/op-intent-dup.test.ts` |
| `src/loop/card-runner.ts:3825` | `close`, an expired card lease | `OPEN_PAST_INTENT_STATUSES` | `tests/scenarios/t0-flow.test.ts` (acceptance 2) |
| `src/loop/card-runner.ts:3883` | `adoptMerge` | `OPEN_OPERATION_STATUSES` | `tests/scenarios/adopt-merge.test.ts` |

## Budget
Estimated added plus deleted lines of the lane. The card text committed before the lane does not count; the sections the lane adds to this file do.

| Part | Lines |
|---|---|
| `src/coordination/reconcile.ts`: two constants with one comment line each, a blank line, `:100` | 7 |
| `src/loop/card-runner.ts`: six sites and the import | 14 |
| `tests/surface/ledger-open-sets.test.ts`: header, imports, the sets, one test | 12 |
| `tests/scenarios/t0-flow.test.ts`: the operation and its result | 2 |
| The changelog fragment | 1 |
| `## PR summary`: nine headings and the labelled lines of `PR-TEMPLATE.md` | 42 |
| `## Attempt evidence`: the attempt line, one text block with the raw five-line TAP summaries of the RED run and both DoD arms, the acceptance table (9), the guard-sweep table (11), blank lines | 44 |
| Total | 122 |

The rows above the changelog are the line counts of a prototype on 89c4d2bb. It passed `tsc` and the DoD test files. On the base, the new test failed, and the changed t0-flow test passed. The card sections follow T0-REVIEW-ALLOWANCE-CONST (41 and 63 lines) and T0-STORE-LOCK-SECTION (29 and 33 lines).

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/ledger-open-sets.test.ts tests/infra/reconcile.test.ts tests/scenarios/unresolved-narration.test.ts tests/scenarios/card-amend.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new test passes, and the other files pass with only the change of acceptance 2.

## PR summary

### What
`src/coordination/reconcile.ts` exports `OPEN_OPERATION_STATUSES` and `OPEN_PAST_INTENT_STATUSES`. Seven ledger checks read them in place of an array literal. No status changes its outcome.

### Why / Intent
Issue 536, part 1. Ten sites wrote an open-status set inline, so a new status needed up to ten edits. The three sites of `src/loop/release-runner.ts` and a scan of `src/` follow in T0-LEDGER-OPEN-SETS-GUARD.

### How / Behaviour
`reconcile.ts` declares the two frozen arrays, typed `readonly OperationStatus[]`, and `OperationLedger.unresolved` reads the four-status set.
`src/loop/card-runner.ts` imports both and changes six sites, as the card's Sites table names.

### System impact
No behaviour changes: each site keeps its members.
CLI/API/state compatibility: the library gains two exports through `src/index.ts`. No command, option or stored record changes.
Performance and resource lifetime: Not applicable: the checks read a module constant in place of a new array.
Concurrency and locking: Not applicable: no lock or shared state changes.

### Security
Permissions and trust boundaries: Not applicable: no boundary changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none is read or written.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/ledger-open-sets.test.ts` checks the two arrays, their order and that both are frozen. It fails on the base.
Failure cases: the R6 test of `tests/scenarios/t0-flow.test.ts` now records an `intended` merge before the close takeover. The takeover still answers `close`.
Evidence and verification limits: the DoD and the full suite passed on Windows with Node 22. The build runs in CI.

### Risk
Low. Each changed `src/` line differs only by a constant name or an import name.
Failure and detection: a wrong set at a site fails the test file that the Sites table names. The guard sweep shows each one.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-LEDGER-OPEN-SETS, goal g-20261202100231-64813a, issue 536.

### Docs
Not applicable: the card sets `doc_sync: none`. The changelog fragment records the two exports.

## Attempt evidence

Attempt 1. RED commit ff27033b, GREEN commit 4f90b8d4, base c305fd67.

RED on the base `src/`, `node --test tests/surface/ledger-open-sets.test.ts` (assertion failure), then `node --test tests/scenarios/t0-flow.test.ts`:
```
# tests 1
# pass 0
# fail 1
# skipped 0
# duration_ms 253.5296
# tests 111
# pass 111
# fail 0
# skipped 0
# duration_ms 47225.4252
```

DoD on the tree of 4f90b8d4, exit 0. Arm 1, `npm run typecheck`, then arm 2, the eleven files in one run:
```
# tests 181
# pass 181
# fail 0
# skipped 0
# duration_ms 6768.3033
# tests 296
# pass 296
# fail 0
# skipped 0
# duration_ms 81980.461
```
Full suite, `node --test "tests/**/*.test.ts"`, same tree: `# tests 7011`, `# pass 6969`, `# fail 0`, `# skipped 42`.

`git diff --numstat c305fd67 4f90b8d4`:
```
1	0	changelog.d/T0-LEDGER-OPEN-SETS.md
6	1	src/coordination/reconcile.ts
7	7	src/loop/card-runner.ts
2	0	tests/scenarios/t0-flow.test.ts
13	0	tests/surface/ledger-open-sets.test.ts
```

| Item | Proof | Result |
|---|---|---|
| 1 | ledger-open-sets.test.ts: fails on the base, passes on 4f90b8d4 | pass |
| 2 | t0-flow.test.ts R6 test: passes on the base and on 4f90b8d4 | pass |
| 3 | Guard sweep below: each swap fails its file | pass |
| 4 | DoD arm 2; numstat names only the two test files under `tests` | pass |
| 5 | `git diff c305fd67 4f90b8d4 -- src`: seven constant swaps, one import line, two declarations | reviewer to verify |
| 6 | changelog-fragments.test.ts in DoD arm 2 | pass |

Guard sweep: each site's constant swapped for the other, the named file run alone, then restored.

| Site | Swap | File: result |
|---|---|---|
| reconcile.ts:100 | OPEN to PAST_INTENT | reconcile.test.ts: exit 1, # fail 2; unresolved-narration.test.ts: exit 1, # fail 11 |
| card-runner.ts:800 | OPEN to PAST_INTENT | card-amend.test.ts: exit 1, # fail 1 |
| card-runner.ts:1436 | OPEN to PAST_INTENT | two-windows.test.ts: exit 1, # fail 2 |
| card-runner.ts:1806 | OPEN to PAST_INTENT | candidate-withdraw.test.ts: exit 1, # fail 1 |
| card-runner.ts:1875 | PAST_INTENT to OPEN | op-intent-dup.test.ts: exit 1, # fail 11 |
| card-runner.ts:3825 | PAST_INTENT to OPEN | t0-flow.test.ts: exit 1, # fail 1 (the R6 test) |
| card-runner.ts:3883 | OPEN to PAST_INTENT | adopt-merge.test.ts: exit 1, # fail 1 |
