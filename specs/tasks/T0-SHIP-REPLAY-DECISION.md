---
id: T0-SHIP-REPLAY-DECISION
title: "A replayed ship result decides a standing block with the core review rule, so one block after two decisions stops for review"
status: merged
branch: T0-SHIP-REPLAY-DECISION
worktree: D:\wt\AIDLC\T0-SHIP-REPLAY-DECISION
allow_paths:
  - src/loop/card-runner.ts
  - src/core/review-policy.ts
  - tests/scenarios/ship-replay-decision.test.ts
  - tests/core/review-policy-standing.test.ts
  - changelog.d/T0-SHIP-REPLAY-DECISION.md
  - specs/tasks/T0-SHIP-REPLAY-DECISION.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/ship-replay-decision.test.ts tests/core/review-policy-standing.test.ts tests/scenarios/review-block.test.ts tests/scenarios/fault-points.test.ts tests/core/review-policy.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `CardRunner.applyShipResult` finds a standing decision for the shipped artifact (`standingFor`, nothing new recorded) and that decision is a merge-blocking block, the decision it acts on shall be the one `decideFromLedger` in `src/core/review-policy.ts` gives for the stored ledger with a ship-path reviewer (no `repeated` list), reached through an exported function of `src/core/review-policy.ts`; `src/loop/card-runner.ts` shall hold no `as LedgerDecision`.
  - R2. For a stored ledger with one substantive block and at least two substantive decisions, that replay shall give `stop-review` with detail `a further required review exceeds the two-decision allowance`, where main gives `review-fix` with `remainingDecisions: 0`. This is the one changed result (owner approval of 2026-11-29, issue 581); exactly two decisions is the regression case.
  - R3. Every other result of `applyShipResult` shall be as on main: on a replay, two blocks give `stop-review`, one block with one decision gives `review-fix` with one decision left, and a standing pass or an advisory block gives `proceed-merge`; a fresh recording still acts on `rec.decision`; only the case with neither a fresh recording nor a standing decision leaves the decision unset. A replay records no new invocation, finding or `REVIEW_DECIDED` event.
acceptance:
  - 1. `tests/core/review-policy-standing.test.ts`, new file: the exported entry point the card chooses for R1 (a new function, or `recordReviewOutcome` replayed with the standing invocation's identity) gives, for ledgers built in the test, `stop-review` with the R2 detail for one block and two decisions, `stop-review` for two blocks, and `review-fix` with `remainingDecisions: 1` for one block and one decision. [R1] [R2] [R3] [dod arm 3]
  - 2. `tests/scenarios/ship-replay-decision.test.ts`, new file, through the scenario harness (`makeFixture`), the replay approach of `tests/scenarios/review-block.test.ts` test `T1-REVIEW-FINDINGS-4 acceptance 16`. Setup: a merge-blocking verdict, a ship result with `outcome === 'review-blocked'`, matching candidate and artifact digests, and a persisted ledger of one pass and one block (two decisions), with no STOP state or stop record on the run; the setup uses the fixture's store API, never raw state-file edits. Replay: `applyShipResult` called directly, not through `next()` (a second blocking decision recorded by `next()` already stops, and `finish` keeps that stop, so a test through `next()` passes on main). Asserts: the directive stops the card for review; the invocation and finding counts are unchanged; no second `REVIEW_DECIDED`. Behavioural RED on main: the same test gives a REVIEW_FIX directive there; the RED receipt names it. [R2] [R3] [dod arm 3]
  - 3. Same file, a replay of a standing block with one decision still routes to REVIEW_FIX, and a replay of a standing pass still returns the `close` directive, as on main. [R3] [dod arm 3]
  - 4. Same file, a test reads `src/loop/card-runner.ts` and asserts it does not contain `as LedgerDecision`. [R1] [dod arm 3]
  - 5. `tests/scenarios/review-block.test.ts`, `tests/scenarios/fault-points.test.ts` and `tests/core/review-policy.test.ts` pass unchanged; `git diff origin/main --stat -- tests/` lists only the two new files. The `verify-card-run-writes` skill check is run before SHIP and its result pasted in the attempt evidence. [R3] [dod arm 3]
  - 6. `changelog.d/T0-SHIP-REPLAY-DECISION.md` holds one line in the form of `changelog.d/README.md` naming the changed result of R2. The typecheck is clean. [R2] [dod arm 1] [dod arm 3]
depends_on: []
budget: 70
tdd: true
diagnosis:
  root_cause: "The replay branch of `applyShipResult` (`src/loop/card-runner.ts:3465`) restates the block rule of `decideFromLedger` (`src/core/review-policy.ts:212-216`) by hand with a cast and leaves out its two-decision branch."
  same_class: "Other hand-built `LedgerDecision` values in `src/`: checked by grep for `as LedgerDecision` and `action: 'review-fix'` outside `src/core/review-policy.ts`; the attempt evidence lists the result."
sweep: "Issue 581, audit index 532, main at 77a066c2. `decideFromLedger` is private (`review-policy.ts:181`); `recordReviewOutcome` already replays an existing invocation through it (`:137-141`). The standing decision is found by `standingFor` (`card-runner.ts:3434`), keyed by candidate and artifact digest. The ordinary `card next` stops earlier through `card-runner.ts:1150-1153`. Tests that drive `applyShipResult`: `tests/scenarios/review-block.test.ts`, `tests/scenarios/fault-points.test.ts`, `tests/surface/templates.test.ts` (text only)."
forbid: [network, changing the review allowance constants, changing a decision recorded for a new invocation, editing .aidlc state by hand]
non_goals:
  - "the other review-rule restatements of the card runner (issues 564, 562, 565), separate cards"
  - "a command reviewer's replay with a `repeated` list"
---

# T0-SHIP-REPLAY-DECISION

## Deliverable
Issue 581: the replay branch of `applyShipResult` uses the core review rule instead of a hand-built copy; one block after two decisions now stops for review.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/scenarios/ship-replay-decision.test.ts tests/core/review-policy-standing.test.ts tests/scenarios/review-block.test.ts tests/scenarios/fault-points.test.ts tests/core/review-policy.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
The replay branch of `applyShipResult` now decides a standing block with the core review rule. A new export, `decideStanding`, gives that rule.

### Why / Intent
Issue 581. The replay restated the block rule by hand and left out the two-decision branch. One block after two decisions routed to REVIEW_FIX with no decision left.

### How / Behaviour
`decideStanding` calls `decideFromLedger` with no `repeated` list, as a ship-path reviewer does. A replay of one block after two decisions now stops for review. All other replay results are as before.

### System impact
Only the replay of a standing merge-blocking block changes. A fresh recording still acts on its own decision.

### Security
No change to secrets, permissions or network use.

### Tests and review
New tests drive `applyShipResult` directly through the scenario harness and call `decideStanding` on ledgers built in the test. The review-block, fault-point and review-policy tests pass unchanged.

### Risk
Low. The owner approved the one changed result on 2026-11-29. The change is 10 source lines.

### Ownership
The aidlc review policy and card runner.

### Docs
A changelog fragment names the changed result. The loop documents need no change, because the rule they state is now the rule the replay applies.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/core/review-policy-standing.test.ts`: `decideStanding` gives stop-review with the R2 detail (pass + block), stop-review for two blocks, review-fix with `remainingDecisions: 1` for one block | pass (3/3) |
| 2 | `tests/scenarios/ship-replay-decision.test.ts` test 2: direct `applyShipResult` replay after a store-API ledger of one pass and one block gives a `stop` directive, same invocation and finding counts, no second REVIEW_DECIDED. RED at 4d2403c3: `expected: 'stop'`, `actual: 'review-fix'` | pass |
| 3 | Same file: one-block replay gives `review-fix`, standing pass replay gives `close` (both also passed on main) | pass |
| 4 | Same file test 4: `src/loop/card-runner.ts` holds no `as LedgerDecision` (failed on main) | pass |
| 5 | review-block, fault-points, review-policy pass unchanged; `git diff origin/main --stat -- tests/` lists only the two new files. verify-card-run-writes: covered file `src/loop/card-runner.ts` changed, no write or its order changed, `node --test tests/scenarios/fault-points.test.ts` 34 pass 0 fail: in sync (sync commit not moved, main only) | pass |
| 6 | `changelog.d/T0-SHIP-REPLAY-DECISION.md` one line; typecheck clean | pass |
| same_class | `grep -rn "as LedgerDecision\|action: 'review-fix'" src/` outside `src/core/review-policy.ts`: no match (exit 1) | none left |
| guard sweep | The change adds no guard (the `standing.outcome === 'block' && classified.mergeBlocking` condition is pre-existing). Mutation of the new call: `decideFromLedger(ledger, classified, [])` (command-reviewer branch) failed tests 1 (x3) and 2 of the new files, then restored | caught |
