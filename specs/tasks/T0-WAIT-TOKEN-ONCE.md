---
id: T0-WAIT-TOKEN-ONCE
title: "The seven direct WAIT sequences of the card runner store WAIT through one private method that takes the wait token once, as the directive's `on` and the `CARD_STATE` reason"
status: merged
branch: T0-WAIT-TOKEN-ONCE
worktree: D:\wt\AIDLC\T0-WAIT-TOKEN-ONCE
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/_harness.ts
  - tests/scenarios/card-state-stored.test.ts
  - tests/scenarios/op-intent-dup.test.ts
  - tests/scenarios/r2-fallback.test.ts
  - tests/scenarios/r3-fallback.test.ts
  - changelog.d/T0-WAIT-TOKEN-ONCE.md
  - specs/tasks/T0-WAIT-TOKEN-ONCE.md
dod_command: npm run typecheck && node --test tests/scenarios/card-state-stored.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/review-admit-foreign.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-STORE-CAS-2: the ship" tests/scenarios/two-windows.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `CardRunner` shall store each direct WAIT through one private method that takes the token once and uses it as the stored reason and as the directive's `on`.
  - R2. Each site of section Sites shall store its WAIT through the R1 method, with its base token, poll seconds and narration.
  - R3. For the same state, clock, configuration and pool, each site shall store the run, return the directive and append the journal events, with their order and data, that it does on the base.
  - R4. When a `card next` call returns a wait directive and stores WAIT from another state, the `CARD_STATE` to WAIT that the call appends shall carry the directive's `on` as its reason.
  - R5. The text of `src/loop/card-runner.ts` shall hold `this.save({ ...run, state: 'WAIT' })` once, in the R1 method.
  - R6. `changelog.d/T0-WAIT-TOKEN-ONCE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/card-state-stored.test.ts`, new test `T0-WAIT-TOKEN-ONCE acceptance 1`: in `src/loop/card-runner.ts` the matched texts of `/this\.save\(\{ \.\.\.run, state: 'WAIT' \}\)/g` are one, and those of `/The CARD_STATE of this WAIT carries/g` at most one. RED on the base. [R1] [R2] [R5] [dod arm 2]
  - 2. `tests/scenarios/_harness.ts` exports a reader of the `CARD_STATE` reasons to WAIT of one card in a list of events. At each test of section Guard tests, the `card next` call that stores the named WAIT from another state gains one assertion: the reasons the call appended are `[directive.on]`. A call that finds the run already stored as WAIT asserts `[]`. Passes on the base. [R3] [R4] [dod arm 2]
  - 3. The base tests of the DoD files pass with no other line changed, among them the whole directives of `r2-fallback.test.ts:259`, `:315`, `:356` and `review-admit-foreign.test.ts:138`, the reason of T0-CARD-STATE-STORED acceptance 2 (`ci-rerun`) and R3 decisions 2 and 3, `two-windows.test.ts` T1-STORE-CAS-2 (`operation:<id>` from the lease section, third DoD arm), and `fault-points.test.ts`. [R2] [R3] [dod arm 2] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of items 1 and 2 on the base. Item 1 fails; item 2 passes. [R4] [R5]
  - 5. Guard sweep in the attempt evidence, each row alone in a scratch copy, the named test file run alone: the rows of section Guard sweep. [R1] [R3] [R4]
  - 6. Reviewer-verified against the diff: each site keeps its token, poll seconds and narration; the lines a site computed after the save (`until` at `:1946`, the poll seconds and the held text at `:2214-2215` and `:2303-2309`) are pure and now run before it; no `finish` closure changes. [R2] [R3]
  - 7. The changelog line states R6 (reviewer-verified against the diff), and `changelog-fragments.test.ts` passes. [R6] [dod arm 2]
depends_on: []
budget: 90
tdd: true
sweep: "Main a230896a; issue 566 cites fc3b8684, every site moved. `git grep -n \"state: 'WAIT'\" -- src/loop/card-runner.ts`: the seven sites below, then `:3076` (`commitFormalResult`, the WAIT of a formal `wait-quota` decision), `:3629`, `:3702`, `:3734` (the `finish` closures of `applyShipResult`); the issue keeps these transactional paths unchanged. `storedReason` (`:923-925`) keeps its other callers (`:1555`, `:2199`, `:2289`, `:3615`, `:3628`, `:3645`, `:3653`, `:3688`, `:3702`, `:3733`). Tests that reach each site through `card next`: `ci-rerun` T0-CARD-STATE-STORED acceptance 2 (already asserts the reason); `operation:<id>` `op-intent-dup.test.ts:255`; `review:<key>` and `review-pool:default:busy` its acceptance 5 table `:289-300`; `pre-review:<id>` `r2-fallback.test.ts:315`; `pre-review-quota` `:259`, `:356`; `review-quota` `r3-fallback.test.ts:151`, a WAIT to WAIT call (the `formalReview` before it stores WAIT through `commitFormalResult` `:3075-3076`), so the guard adds a call from SHIP; `operation:<id>` also `two-windows.test.ts:1153-1180`. A WAIT to WAIT call appends no `CARD_STATE`, so R4 and item 2 take the call's own events, not the last `CARD_STATE` of the journal as the issue words it. Estimate (added plus deleted): card-runner.ts 41 (method 6, seven sites 35); _harness.ts 4; op-intent-dup.test.ts 8; r2-fallback.test.ts 7; r3-fallback.test.ts 8; card-state-stored.test.ts 6; changelog 1; total 75."
forbid: [network, credentials]
non_goals:
  - "the `finish` closures of `applyShipResult` and the other `storedReason` callers (issue 566)"
  - "the `selectCardState` reason copies: card T0-CARD-REASONS-ONCE"
  - "replacing the `storedState.next` field: the transactional paths still set it"
  - "a change of a token, a poll time, a narration, a write or a journal event"
hygiene: "Issue 566 (audit index 532), part 2 of 2; part 1 is T0-CARD-REASONS-ONCE (`:2289` there is 11 lines above site `:2300` here, no shared line). Lessons checked 2026-12-08: assert `CARD_STATE` events and compare whole event data in the storedState branch (T0-SHIP-CI-WAIT-RESUME, T0-SHIP-CI-WAIT-RESULTS); assert on matched lists (T0-TEMP-CHECKOUT-BENCH); read back regex literals (T0-REVIEW-EVIDENCE-IDS); fault-points in the DoD (T0-LEASE-RULES-LOOP); no git checkout of a probe (T1-DOD-GATE-FIXTURES-SCAFFOLD); own TEMP and TMP (T0-BUDGET-COUNT-RULE); check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL). verify-card-run-writes covers `CardRunner.next`, `ship` and `save`: each site makes the same write in the same order, in sync. The whole DoD on main, 2026-12-08, with other card lanes running: 120 s (typecheck 37 s, arm 2 83 s, arm 3 1 s)."
doc_sync: none
---

# T0-WAIT-TOKEN-ONCE

From issue 566 (audit index 532), part 2 of 2.

## Deliverable
Each direct WAIT of the card runner names its token once, and one private method stores the WAIT with that token as the `CARD_STATE` reason and the directive's `on`.

## Sites
`src/loop/card-runner.ts` at main a230896a. Each site is the comment, `storedReason`, `save` and `return` sequence.

| Site | Method | Token | Poll seconds |
|---|---|---|---|
| `:1851-1854` | `ship` | `ci-rerun` | 90 |
| `:1913-1916` | `ship` | `operation:<id>` | 60 |
| `:1934-1937` | `ship` | `review:<key>` | 60 |
| `:1943-1947` | `ship` | `review-pool:<pool>:<status>` | 120 |
| `:2141-2144` | the pre-review gate | `pre-review:<reservation or request time>` | 60 |
| `:2211-2216` | the pre-review gate | `pre-review-quota` | computed |
| `:2300-2310` | the formal gate | `review-quota` | computed |

## Guard tests
Acceptance 2, one assertion each.
- `op-intent-dup.test.ts` acceptance 4: `operation:<id>`.
- `op-intent-dup.test.ts` acceptance 5, both rows of the table loop: `review-pool:default:busy` and `review:<key>`.
- `r2-fallback.test.ts`: the waits at `:259` (`pre-review-quota`) and `:315` (`pre-review:<id>`).
- `r3-fallback.test.ts`, the test of the wait at `:151` (`review-quota`): that call finds the run stored as WAIT and asserts `[]`; the test then stores the held run as SHIP, as T0-CARD-STATE-STORED R3 decisions 2 and 3 do, and the next `card next` asserts `['review-quota']`.

## Guard sweep
- G1. The R1 method sets the stored reason to `wait`: every assertion of item 2 that expects `[directive.on]` fails, the `review-quota` call from SHIP among them.
- G2. Site `:1943-1947` passes `review-pool:<pool>` without the status: `op-intent-dup.test.ts` acceptance 5 fails.
- G3. The R1 method writes `pollSeconds: 60` whatever it receives: `r2-fallback.test.ts:356` (900) fails.
- G4. Site `:2141-2144` passes the request time where a reservation id exists: `r2-fallback.test.ts:315` fails.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/card-state-stored.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/review-admit-foreign.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-STORE-CAS-2: the ship" tests/scenarios/two-windows.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; item 2 and every base test pass on both. The third arm runs one test of `two-windows.test.ts` (1 s), not the whole file.

## PR summary

### What
The card runner stores each of its seven direct WAIT states through one private method, `waitOn`. Each site names its wait token once. Directives, writes and journal events stay the same.

### Why / Intent
Issue 566, part 2 of 2. Each site wrote its token twice: as the stored `CARD_STATE` reason and as the directive's `on`. A change to one copy could split the journal from the directive. Part 1 was card T0-CARD-REASONS-ONCE.

### How / Behaviour
`waitOn(run, card, on, pollSeconds, narration)` sets the stored reason to `on`, saves the run as WAIT and returns the wait directive on `on`. Three sites computed pure values after the save; they now compute them before it. The `finish` closures of `applyShipResult` and the formal `wait-quota` WAIT do not change.

### System impact
CLI/API/state compatibility: Not applicable: no command, option, exit code, key or record changes.
Performance and resource lifetime: Not applicable: no process, file or loop changes.
Concurrency and locking: Not applicable: each site makes the same write in the same order.

### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: the tokens and texts are the same as before.
Dependency changes: Not applicable: none.

### Tests and review
`card-state-stored.test.ts` acceptance 1 reads `card-runner.ts`: it holds one save of WAIT. `_harness.ts` exports `waitReasons`; the guard tests of `op-intent-dup`, `r2-fallback` and `r3-fallback` assert that a `card next` WAIT journals the directive's `on` as its reason.
Failure cases: the guard sweep changed the reason, a token, the poll seconds and the pre-review token in turn; a test failed each time.
Evidence and verification limits: the DoD passed on Windows; CI runs the full suite and the build.

### Risk
Low: a refactor of seven sites to one method, with the same values.
Failure and detection: a changed token or reason fails the guard tests or the whole-directive tests of `r2-fallback` and `review-admit-foreign`.
Rollback and state recovery: revert the commit; no state is written differently.

### Ownership
Card T0-WAIT-TOKEN-ONCE, issue 566.

### Docs
`changelog.d/T0-WAIT-TOKEN-ONCE.md`. Not applicable for `docs/`: the loop behaviour does not change.

## Attempt evidence
Build attempt 1. RED commit `de00d48f`. RED receipt (raw TAP of the four test files on the base sources): item 1 failed with seven saves of WAIT; every item 2 assertion passed (107 of 108 passed).

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-WAIT-TOKEN-ONCE acceptance 1` in `tests/scenarios/card-state-stored.test.ts` | pass (failed at RED) |
| 2 | `waitReasons` assertions: `op-intent-dup` acceptance 4 and both acceptance 5 rows; `r2-fallback` `pre-review-quota` and `pre-review:<id>` (`assertExpiry`); `r3-fallback` WAIT to WAIT `[]` and from SHIP `['review-quota']` | pass (passed at RED) |
| 3 | every other test of the DoD files, no line changed; third arm `T1-STORE-CAS-2: the ship` | pass, DoD exit 0 |
| 4 | raw TAP of items 1 and 2 on the base | item 1 not ok, item 2 ok |
| 5 | guard sweep below | each row fails its named test |
| 6 | `git diff` of `src/loop/card-runner.ts`: one method, seven sites, `until`, poll seconds and held text moved before the save | reviewer-verified |
| 7 | `changelog-fragments.test.ts` | pass |

Guard sweep, each row alone in a scratch copy of the worktree, the named file run alone:

| Row | Mutant | Test that failed |
|---|---|---|
| G1 | `waitOn` stores the reason `wait` | `op-intent-dup` acceptance 4 and acceptance 5 (both rows); `r2-fallback` acceptance 4 (both held) and every `assertExpiry` test; `r3-fallback` "both reviewers held", the call from SHIP |
| G2 | site `review-pool:<pool>` without the status | `op-intent-dup` acceptance 5 (pool default busy, both tests) |
| G3 | `waitOn` writes `pollSeconds: 60` | `r2-fallback` T0-R2-FALLBACK acceptance 5 (900 expected) |
| G4 | site `pre-review:<request time>` with a reservation id | `r2-fallback` acceptance 4 (pending round expiry) and every `assertExpiry` test |
