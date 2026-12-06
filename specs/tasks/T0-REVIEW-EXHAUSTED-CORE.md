---
id: T0-REVIEW-EXHAUSTED-CORE
title: "`reviewExhausted`, the review allowance predicate of the card runner, becomes a pure function of review-policy.ts that reads the allowance constants, with a unit test"
status: merged
branch: T0-REVIEW-EXHAUSTED-CORE
worktree: D:\wt\AIDLC\T0-REVIEW-EXHAUSTED-CORE
allow_paths:
  - src/core/review-policy.ts
  - src/loop/card-runner.ts
  - tests/core/review-exhausted.test.ts
  - changelog.d/T0-REVIEW-EXHAUSTED-CORE.md
  - specs/tasks/T0-REVIEW-EXHAUSTED-CORE.md
dod_command: npm run typecheck && node --test tests/core/review-exhausted.test.ts tests/core/card-machine.test.ts tests/core/review-policy.test.ts tests/scenarios/review-block.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/review-policy.ts` shall export the pure function `reviewExhausted` of the Function section, which returns the value of the predicate at `src/loop/card-runner.ts:1171-1174` on main for the same run, reviewer mode and admitted count.
  - R2. WHEN the card runner builds its card evidence, it shall take `reviewExhausted` from the function of R1, with `formalReview.command` not empty as `commandReviewer` and `admittedDecisions(run.continuations)` as `admitted`.
  - R3. Where the predicate on main compares a review counter with 2 or 1, the function of R1 shall compare it with `MAX_SUBSTANTIVE_REVIEW_DECISIONS` or `MAX_NO_VERDICT_RETRIES`, as the Function section names.
  - R4. With the constants at their values on main (2, 1 and 4), every card state, directive, stop detail and journal event shall be byte-identical to main.
  - R5. `changelog.d/T0-REVIEW-EXHAUSTED-CORE.md` shall state in one line that `reviewExhausted` moves to `src/core/review-policy.ts`, that the library exports it, and that no state or text changes.
acceptance:
  - 1. `tests/core/review-exhausted.test.ts`, new. `reviewExhausted` equals main's predicate, copied into the test with its literals, on every combination of the Input grid. The test reads the function from the module namespace, so on main it fails on an assertion, not on a link error. [R1] [dod arm 2]
  - 2. Same file, one table of literal results; an input a row does not name is 0, SHIP, `admitted` undefined or no stop. Ship-path reviewer, SHIP: 2 blocks true; 1 block, 1 decision false. Command reviewer, REVIEW_FIX, 1 block: 2 decisions false; 4 decisions true; 4 decisions with `admitted` 6 false. Each mode: 2 retries true, 1 retry false. An active recorded stop true, a lifted one false. [R1] [dod arm 2]
  - 3. The function reads the two constants where the Function section names them, and the lines removed from `card-runner.ts` hold no text but `'REVIEW_FIX'`, which the function keeps (reviewer-verified against the diff). [R2] [R3] [R4]
  - 4. The other DoD test files pass with no line changed: `git diff --numstat <base> -- tests` names only the new file. They reach the predicate with each reviewer mode and with a continuation's admitted count. [R2] [R4] [dod arm 2]
  - 5. Items 1 and 2 fail on main; the RED receipt quotes their failure lines. [dod arm 2]
  - 6. The changelog line states R5 (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R5] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Main 67b19790 (src/ as at fa5654eb apart from `src/loop/controller.ts`). Issue 564 cites fc3b8684, where the predicate was `:1150-1153`. The predicate is `src/loop/card-runner.ts:1171-1174`, its comment `:1167-1170`; `recordedStop` (`:1171`) is also read for `reviewStop` (`:1213`). `admittedDecisions` is `src/core/continuation.ts:94`; `recordReviewOutcome` already takes its value as an argument (`card-runner.ts:3032`). Constants: `src/core/types.ts:1351`, `:1353`, `:1354`; `card-runner.ts:24` already imports all three. `reviewExhausted` is read at `src/core/card-machine.ts:33`, `:109` and named without a location in `docs/ARCHITECTURE.md:245`, which stays true. `src/index.ts:13` re-exports review-policy, so the function is public. Tests that reach the predicate in the DoD: review-block (ship-path reviewer), t0-flow and r3-fallback (command reviewer), card-continue (admitted count). All nine DoD files passed on main 89977b50 (about 150 s, t0-flow 55 s)."
forbid: [network, credentials]
non_goals:
  - "the other literals of issue 564 (`card-runner.ts:3656`, `:3668`, `src/state/bounds.ts:59`, `:61`, `review-policy.ts:220`) and the guard test: card T0-REVIEW-ALLOWANCE-CONST"
  - "the denominator of `decisions N/2` (`src/cli/main.ts:1405`) and of the board review column (`src/state/board.ts:80`): issue 564 leaves it to an owner decision"
  - "a new constant, a changed constant value, or a changed stop or narration text"
  - "moving another review rule to `src/core/` (issue 564: a later decision)"
hygiene: "Guard sweep, each row alone in a scratch copy, anchored on text that occurs once: flip each comparison of `reviewExhausted`, drop each disjunct, swap the two modes, and drop the lifted-stop check; each fails item 1. A constant put back as its literal survives by design: the values are equal."
doc_sync: none
---

# T0-REVIEW-EXHAUSTED-CORE

## Deliverable
`reviewExhausted` is a pure function of `src/core/review-policy.ts` with the reviewer mode as an input, and the card runner calls it.

## Why
Issue 564 (audit index 532). The card runner restates the review allowance rule with bare numbers beside `MAX_SUBSTANTIVE_REVIEW_DECISIONS` and `MAX_NO_VERDICT_RETRIES` (`src/core/types.ts:1351`, `:1354`). A missed site still compiles, and the predicate has no unit test without a full fixture.

This card is the first of two. T0-REVIEW-ALLOWANCE-CONST, which depends on it, changes the other literals and adds the guard test. The guard counts every number literal, 0 included, as the issue asks. The two `substantiveBlocks > 0` of the predicate leave `src/loop/` only with this card.

## Function
`reviewExhausted(run: Pick<CardRun, 'review' | 'state'>, commandReviewer: boolean, admitted: number | undefined): boolean` returns true when one of these holds:
- an invocation of `run.review.invocations` holds `stopReview` and no `stopLifted`;
- `commandReviewer`, and `noVerdictRetriesUsed > MAX_NO_VERDICT_RETRIES`, or the state is `REVIEW_FIX` with `substantiveBlocks > 0` and `substantiveDecisions >= (admitted ?? MAX_R3_DECISIONS)`;
- not `commandReviewer`, and `substantiveBlocks >= MAX_SUBSTANTIVE_REVIEW_DECISIONS`, or `noVerdictRetriesUsed > MAX_NO_VERDICT_RETRIES`, or the state is `REVIEW_FIX` with `substantiveBlocks > 0` and `substantiveDecisions >= MAX_SUBSTANTIVE_REVIEW_DECISIONS`.

The runner keeps `recordedStop` (`card-runner.ts:1171`) for `reviewStop` (`:1213`).

## Input grid
Item 1 compares the function with main's predicate on each combination: `commandReviewer` false and true; state `REVIEW_FIX` and `SHIP`; `substantiveBlocks` 0 to 3; `substantiveDecisions` 0 to 5; `noVerdictRetriesUsed` 0 to 2; `admitted` undefined, 1, 3 and 6; no recorded stop, a lifted one and an active one.

## Budget
Estimated added plus deleted lines of the lane. The card text committed before the lane does not count; the sections the lane adds to this file do.

| Part | Lines |
|---|---|
| `src/core/review-policy.ts`: the function and a two-line comment | 12 |
| `src/loop/card-runner.ts`: the call in place of `:1172-1174`, the import | 6 |
| `tests/core/review-exhausted.test.ts`: oracle, grid test, row table | 45 |
| Changelog fragment | 1 |
| `## PR summary`, the size of the section in T0-TYPECHECK-TREE | 39 |
| `## Attempt evidence`: the acceptance table (9), the TAP summary lines of the RED run and of both DoD arms (22), the guard-sweep table (7) | 38 |
| Total | 141 |

## Acceptance
```powershell
npm run typecheck && node --test tests/core/review-exhausted.test.ts tests/core/card-machine.test.ts tests/core/review-policy.test.ts tests/scenarios/review-block.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new test file passes, and the other files pass with no line changed.

## PR summary

### What
`reviewExhausted`, the review allowance predicate of the card runner, moves to `src/core/review-policy.ts` as a pure function. The library now exports it. No state, directive or text changes.

### Why / Intent
Issue 564: the runner restated the allowance rule with bare numbers beside the allowance constants, and the predicate had no unit test. The other literals of the issue go to card T0-REVIEW-ALLOWANCE-CONST.

### How / Behaviour
`reviewExhausted(run, commandReviewer, admitted)` applies the rule of main and reads `MAX_SUBSTANTIVE_REVIEW_DECISIONS` and `MAX_NO_VERDICT_RETRIES` in place of 2 and 1. The runner calls it with `formalReview.command` not empty and `admittedDecisions(run.continuations)`.

### System impact
The card runner gives the same result for each run, so its states, directives and journal events stay the same.
CLI/API/state compatibility: the library gains one export; no command, option, key or stored record changes.
Performance and resource lifetime: Not applicable: the function reads only its arguments.
Concurrency and locking: Not applicable: the function takes no lock and writes nothing.

### Security
Permissions and trust boundaries: Not applicable: no new path runs or reaches anything.
Untrusted input: Not applicable: the function reads a parsed card run.
Secrets and personal data: Not applicable: nothing is logged or written.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/core/review-exhausted.test.ts` compares the function with main's predicate, copied with its literals, on 6912 enumerated combinations. A second test checks eleven literal rows.
Failure cases: both reviewer modes, the retry limit, the admitted count, and an active and a lifted recorded stop.
Evidence and verification limits: the DoD passed on Windows with Node 22. The full suite and the build run in CI.
Budget: 178 added plus deleted lines against budget 150, these two budget lines included. Source 18 as estimated, test 72 against 45, changelog 1, card sections 87. The test grew because the grid needs a run builder with an invocation fixture, seven nested loops and an eleven-row table.

### Risk
Low. The test proves equal results on the enumerated combinations, and the scenario tests pass unchanged.
Failure and detection: a wrong result changes a card state, and the scenario tests of the DoD fail.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-REVIEW-EXHAUSTED-CORE, goal g-20261202081829-ac9126, issue 564.

### Docs
Not applicable: the card sets `doc_sync: none`; `docs/ARCHITECTURE.md:245` names the predicate without a location.

## Attempt evidence

Attempt 1. Base 4481859d, RED commit 7b377022, GREEN commit 44f36d34.
Budget: 178 added plus deleted lines against budget 150, these two budget lines included. Source 18 as estimated, test 72 against 45, changelog 1, card sections 87. The test grew because the grid needs a run builder with an invocation fixture, seven nested loops and an eleven-row table.

| Item | Proof | Result |
|---|---|---|
| 1 | review-exhausted.test.ts, test 1 (6912 combinations) | pass; RED on main |
| 2 | review-exhausted.test.ts, test 2 (eleven rows) | pass; RED on main |
| 3 | diff of card-runner.ts: three predicate lines go, one call comes; the function reads both constants | reviewer to verify |
| 4 | `git diff --numstat 4481859d -- tests`: `72 0 tests/core/review-exhausted.test.ts` only; the other eight files pass | pass |
| 5 | RED below: `review-policy.ts exports reviewExhausted` fails both tests | fail on main |
| 6 | changelog line; changelog-fragments.test.ts 4/4 | pass |

RED on 7b377022 with main's src: `not ok 1 - equals main's predicate ...`, `not ok 2 - returns the literal result ...`, message `review-policy.ts exports reviewExhausted`.
```
# tests 2
# pass 0
# fail 2
# skipped 0
# duration_ms 300.032
```
DoD on 44f36d34, exit 0. Arm 1 (`npm run typecheck`), then arm 2 (the nine files):
```
# tests 176
# pass 176
# fail 0
# skipped 0
# duration_ms 6543.8109
# tests 289
# pass 289
# fail 0
# skipped 0
# duration_ms 54972.6833
```
Guard sweep, each row alone in a scratch copy of review-policy.ts, run of review-exhausted.test.ts:

| Loosened form | Fails |
|---|---|
| drop `!i.stopLifted`; drop the recorded-stop return | tests 1, 2 |
| `REVIEW_FIX` to `SHIP`; modes swapped | tests 1, 2 |
| `blocks > 0` to `>= 0`, or dropped | test 1 |
| command: retries `>` to `>=`, or disjunct dropped; decisions `>=` to `>`; fixing disjunct dropped; `admitted` ignored | tests 1, 2 |
| ship path: blocks `>=` to `>`, or disjunct dropped; retries `>` to `>=`, or disjunct dropped | tests 1, 2 |
| ship path: decisions `>=` to `>`; fixing disjunct dropped | test 1 |
| equivalent: `MAX_SUBSTANTIVE_REVIEW_DECISIONS` as `2` | none; the values are equal |
