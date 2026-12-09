---
slug: card-runner-split
title: Split src/loop/card-runner.ts into nine files of at most 2000 lines by ten token-exact move cards, after four preparation cards that make each move checkable
spec: specs/card-runner-split.md
size: T1
status: approved
created: 2026-12-09T11:30:00Z
---

# Plan: split src/loop/card-runner.ts (from intent/card-runner-split.md)

Agreed by Claude Fable 5.2 and Codex gpt-6-astra on 2026-12-10, in consensus round 4. The owner approved the budgets of the ten move cards (decision D1 of the intent) and the bench ceiling of card T1-RUNNER-SPLIT-BENCH in the session of 2026-12-10. The registration commit of step 6 set the status to `approved`.

## 1. Goal and boundaries
- `src/loop/card-runner.ts` falls from 4258 lines to about 1477. Its code moves to eight new files. No file directly under `src/loop/` stays above 2000 lines.
- No behaviour changes. A move card changes no token of a moved method but the rewrites of the spec's rules F1 to F7.
- The class `CardRunner` keeps its 19 public methods, its 11 exports and its constructor arguments. It keeps the run store, owed-event delivery and the per-dispatch state.
- The class remainder is about 1477 lines and about 115182 bytes. A second stage that splits it is the owner's decision after this plan.
- Measurements are from main c05c15a9, whose `src/`, `tests/`, `bench/` and `scripts/` equal 72ffe41c, the base of the trial.

Facts of the base: 124 methods, 19 public and 105 private; 15 fields set by the constructor and 2 mutable fields; 42 import declarations; 30 top-level declarations. The plan moves 79 methods and 14 top-level declarations.

## 2. Minimal acceptable loop
The four preparation cards and the first four move cards are the smallest useful result: pre-review lives in its own file (decision D3), and the check, the family test and the host object are proven on real moves. Each later move card is useful alone.

## Files that change
- src/loop/card-runner.ts
- src/loop/card-host.ts (new)
- src/loop/card-review-common.ts (new)
- src/loop/card-pre-review.ts (new)
- src/loop/card-formal-gate.ts (new)
- src/loop/card-formal-review.ts (new)
- src/loop/card-closure.ts (new)
- src/loop/card-ship-result.ts (new)
- src/loop/card-ship.ts (new)
- scripts/move-check.ts (new)
- tests/infra/move-check.test.ts (new)
- tests/infra/card-family.ts (new)
- tests/infra/card-family.test.ts (new)
- tests/surface/card-runner-family.test.ts (new)
- tests/scenarios/card-runner-host.test.ts (new)
- tests/core/card-machine.test.ts
- tests/scenarios/card-state-stored.test.ts
- tests/scenarios/op-clock.test.ts
- tests/scenarios/ship-replay-decision.test.ts
- tests/surface/base-sync-jsdoc.test.ts
- tests/surface/enum-once.test.ts
- tests/surface/lease-ttl-once.test.ts
- tests/surface/path-match-core.test.ts
- tests/surface/review-allowance-literals.test.ts
- tests/surface/review-ids-once.test.ts
- tests/surface/templates.test.ts
- tests/surface/removed-surface.test.ts
- tests/surface/check-tree.test.ts
- package.json
- .claude/skills/verify-card-run-writes/SKILL.md
- .claude/skills/verify-card-run-writes/references/shown-failing.md
- docs/ARCHITECTURE.md
- docs/OPERATIONS.md
- docs/REQUIREMENTS-TRACEABILITY.md
- bench/baseline.json
- specs/tasks/T1-R3-PANEL.md
- specs/tasks/T1-R3-PANEL-FOLD.md
- specs/tasks/T1-REVIEW-POLICY-PIN.md
- changelog.d/T1-RUNNER-SPLIT-CHECK.md (new)
- changelog.d/T1-RUNNER-SPLIT-CHECK-HOST.md (new)
- changelog.d/T1-RUNNER-SPLIT-PINS.md (new)
- changelog.d/T1-RUNNER-SPLIT-FAMILY.md (new)
- changelog.d/T1-RUNNER-SPLIT-COMMON-PURE.md (new)
- changelog.d/T1-RUNNER-SPLIT-COMMON-HOST.md (new)
- changelog.d/T1-RUNNER-SPLIT-PRE-SELECT.md (new)
- changelog.d/T1-RUNNER-SPLIT-PRE-RUN.md (new)
- changelog.d/T1-RUNNER-SPLIT-COMMON-FORMAL.md (new)
- changelog.d/T1-RUNNER-SPLIT-FORMAL-GATE.md (new)
- changelog.d/T1-RUNNER-SPLIT-FORMAL-RUN.md (new)
- changelog.d/T1-RUNNER-SPLIT-CLOSURE.md (new)
- changelog.d/T1-RUNNER-SPLIT-SHIP-RESULT.md (new)
- changelog.d/T1-RUNNER-SPLIT-SHIP.md (new)

## Order of work
1. Planning commit. It holds this plan, the spec, the intent update, the four preparation cards in `specs/tasks/`, the ceiling card and the ten move cards in `specs/tasks/_staged/`, and the re-pointed cards T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-REVIEW-POLICY-PIN. The registry does not read `_staged/`. The commit sets the two status declarations of the spec to `accepted`, and records the date of the planners' agreement in the intent, the spec and this plan. Decision D4 authorizes the new paths and the sweep text of T1-REVIEW-POLICY-PIN. The commit does not resume the old BUILD record of that card: a session that reuses the run first records the amendment, on the owner's instruction.
2. T1-RUNNER-SPLIT-CHECK: `scripts/move-check.ts`, checks C1 to C4, C8 and C9 of the spec.
3. T1-RUNNER-SPLIT-PINS: the 13 tests that read the runner's source follow the code to every `src/loop/card-*.ts`; the verify skill's sync command watches that pathspec. It can run beside step 2.
4. T1-RUNNER-SPLIT-CHECK-HOST: checks C5 to C7, for delegates, the constructor and the forwarding callbacks.
5. T1-RUNNER-SPLIT-FAMILY: the family test in `check:tree`, which refuses each construct outside its stated supported syntax, and the scenario test of injected calls and public overrides. It can run beside step 4.
6. The owner approves the budgets of section 7 and the ceiling raise of step 7. A session then registers the ceiling card and each move card: it moves the file from `specs/tasks/_staged/` to `specs/tasks/`, adds to a move card the `size_exception` that records the approval, and runs `aidlc cards validate`. The same commit sets the status of this plan to `approved`.
7. T1-RUNNER-SPLIT-BENCH: `bench/baseline.json` sets the `modules` ceiling of journey `cli.start` to the count on main. It runs after T0-BENCH-START-CEILING, which changes the same file.
8. M1, T1-RUNNER-SPLIT-COMMON-PURE, to `src/loop/card-review-common.ts` (new): `refuseStopped`, `priorFindingsFor`, `findingsSnapshot`, `lastReviewedSha`, `keepReceipt`, `blockAnswered`, `sameCandidateRefusal`, `reviewNextAction`, `contractChanged`, `refuseAmendedContract`, `contractGate`, `ruledPass`, `refuseReplacedCandidate`, `inFlight`, `ofCurrentCandidate`; and `quotedList`.
9. M2, T1-RUNNER-SPLIT-COMMON-HOST, to `src/loop/card-review-common.ts`, with `src/loop/card-host.ts` (new) and the host object: `reviewCheckout`, `revalidateReloaded`, `recordResidualHandoff`, `reviewInputs`, `reviewPolicy`, `candidateDiff`, `collectDelta`, `refuseChangedCheckout`, `renewOwnLease`, `commitReviewed`, `refuseDirtyCandidate`, `pinnedCandidate`; `CardDirective` to `card-host.ts`; `CommitReviewInput`, `CommitReviewStatus`, `discardedDecision`.
10. M3, T1-RUNNER-SPLIT-PRE-SELECT, to `src/loop/card-pre-review.ts` (new): `preReviewerNow`, `preReviewAdmission`.
11. M4, T1-RUNNER-SPLIT-PRE-RUN, to `src/loop/card-pre-review.ts`: `preReviewGate`, `preReview`; `DispatchWriter` to `card-host.ts`. Delegate: `preReview`.
12. M5, T1-RUNNER-SPLIT-COMMON-FORMAL, to `src/loop/card-review-common.ts`: `findingIdentities`, `pinDecided`, `preReviewEligibility`, `classRepairNote`, `invocationBlocking`, `withContest`, `formalReviewerNames`, `lastFormalInvocation`, `formalAllowance`, `secondPassDue`, `admitReview`, `mutantEvidence`; and `pinFailure`.
13. M6, T1-RUNNER-SPLIT-FORMAL-GATE, to `src/loop/card-formal-gate.ts` (new): `allowanceName`, `formalPool`, `baseSyncDue`, `formalReviewerFor`, `formalReviewerNow`, `formalAdmission`, `publishRuled`, `repairCanonical`, `formalReviewGate`; and `FormalReviewer`.
14. M7, T1-RUNNER-SPLIT-FORMAL-RUN, to `src/loop/card-formal-review.ts` (new): `advisoryNotesFor`, `cancelOtherReviewerRequest`, `settlePoolRequest`, `classifyFormal`, `retainedFormalResult`, `releaseFailedReservation`, `releaseReservation`, `commitFormalResult`, `formalReview`; `ReviewPoolWaitError`, `FormalResult`, `RetainedFormalResult`. Delegate: `formalReview`.
15. M8, T1-RUNNER-SPLIT-CLOSURE, to `src/loop/card-closure.ts` (new): `ciReconcile`, `close`, `adoptMerge`, `markClosure`, `recordClosure`, `writeClosure`, `writeFollowups`, `recordFollowups`, `checkRetained`, `reclaimWorktree`, `writeMergedStatus`; and `FOLLOWUP_LABEL`. Delegates: `ciReconcile`, `adoptMerge`, `markClosure`.
16. M9, T1-RUNNER-SPLIT-SHIP-RESULT, to `src/loop/card-ship-result.ts` (new): `shipChangedLines`, `applyShipResult`; `hasConflictDiagnostic`, `reopenEpisode`. Delegate: `applyShipResult`.
17. M10, T1-RUNNER-SPLIT-SHIP, to `src/loop/card-ship.ts` (new): `movedHead`, `ship`, `settleThrownShip`, `shipBindings`, `shipDrift`. Delegate: `shipBindings`.
18. Closure. After integrated acceptance of the three outcomes of the intent, a planning commit sets the intent to `closed`.

Each move card merges before the next starts (decision D4). After each merge a session confirms the fault-point check on the merge commit; the closure commit on main then moves the sync commit of the verify skill to it. M1 and M2 hold exactly what the four pre-review methods reach and the class does not keep, so pre-review moves first among the groups (decision D3). No move calls a function of a later move.

The host grows by need: M2 adds 11 entries, M4 adds 9, M5 adds 1, M7 adds 3, M8 adds 3 and M10 adds 2, to 29. The card of each move lists its entries.

## Risks
- A reviewer finds a defect in a moved line. Under `REVIEW.md` a finding on a line of a changed hunk blocks, though the line is old. A move card does not fix it. The owner rules on that finding, or a separate card changes the behaviour first and the move card continues after it.
- The move check has a defect and accepts a changed line. Its two cards test each check on a counterexample, and `tsc`, the suite and the reviewer still see the candidate. `git diff --color-moved=zebra` shows a moved block to the reviewer.
- Another card changes `src/loop/card-runner.ts` while a move card is open. Decision D4 applies: one of them finishes first. Each move card reruns `aidlc cards impact` before dispatch, and the three held cards list the new files, so the orchestrator sees the overlap.
- A new file raises two bench counts. `bin/resolve-entry.js` stats every file under `src/`, so each new file adds 1 to `startFsCalls` of each journey. Main is at its limit of 143, so M1 depends on T0-BENCH-START-CEILING, which gives a limit of 168; eight files give 151. Each new file that holds code also adds 1 to `modules` of journey `cli.start`: main counts 264 against a limit of 266, and seven files give 271. T1-RUNNER-SPLIT-BENCH sets that ceiling to the count on main, which gives a limit of 277, and the owner approves the raise. The trial's end state counts 151 and 271.
- Three move cards change about 1000 lines each. Splitting one would put a public method and its private helpers on two sides of a card boundary, with a half-moved group on main in between. The owner approves each budget (decision D1).
- The DoD of a move card runs `tests/scenarios/fault-points.test.ts`, the longest test of its list. In two runs on the trial the test files of one card took 34 to 118 seconds on a loaded machine; `node --test` runs them in parallel.
- A moved function that no test executes: none. The move check compares each of them token by token, and the reviewer reads them.
- The receiver of an injected function or a subclass override changes without a type error. Rules F3, F6 and F7 keep both, and `tests/scenarios/card-runner-host.test.ts` records both before the first move.

## Proof
- Each move card: `npm run typecheck`, which runs the family test and the module-map test; the move check against the merge base with the card's manifest; the fault-point test, the host test and the scenario tests of its card, with no line changed; `npm run build && npm run bench -- --check` when it adds a file. CI runs the full suite and the build on each candidate.
- Each move card has one test that fails on its base: the family test with the card's file and names in its lists.
- The trial. A codemod applied the ten moves in this order to a clone of main 72ffe41c, which equals c05c15a9 under `src/`, `tests/`, `bench/` and `scripts/`. After each step `npm run typecheck` passed with its 269 tests, and eleven further test files passed with 219 tests. At each step the test files of that step's card passed; the trial holds no `tests/scenarios/card-runner-host.test.ts`, no `tests/surface/card-runner-family.test.ts` and no `scripts/move-check.ts`. The preparation cards have still to show the acceptance cases and the guard sweeps of those three files. At the end state `npm test` ran 7994 tests: 7948 passed, 46 were skipped and none failed.
- The move check. The planner's prototype ran on each step of the trial with the command of that step's card. Each of the ten steps exits 0. Eight runs with one flag or one base changed, and six runs with one line of the head changed, exit 1, each on the changed thing.
- Coverage. Each test file ran alone with V8 coverage on main c05c15a9. 209 of the 416 test files execute a function of the file. Of the 79 moved methods, the suite executes 79 and the fault-point test alone 56. Each move card names a test for each function it moves. `tests/surface/review-bench.test.ts` exceeded the 240-second limit of that run; alone it passes its 41 tests in 259 seconds.
- Tests that read the source: the 13 tests of card T1-RUNNER-SPLIT-PINS, and `tests/surface/removed-surface.test.ts:102`, which pins a traceability row that M8 edits.
- Docs that name moved code as `CardRunner.<private method>` or by file: `docs/ARCHITECTURE.md:14`, `:165`, `:248`, `:249`, `:254`, `:256`; `docs/REQUIREMENTS-TRACEABILITY.md`, rows R25-R27 and Q7; the coverage record of the verify skill. Each move card lists its lines. Intents, plans, `CHANGELOG.md` and `docs/LESSONS.md` are records and stay.

## 7. Task split (dependencies and parallel windows)
Budgets count added plus deleted lines outside the card file. The four preparation cards change no file under `src/`, so the 150-line rule does not apply to them. Their budgets are estimates with a margin, from the planner's prototype and the case counts of each card; each card states its estimate. Each move card needs a `size_exception` (decision D1). Its budget is the lines the trial added and deleted under `src/` for that step, plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10.

| Card | Depends on | Parallel window | Budget | Changed in the trial | `card-runner.ts` after |
|---|---|---|---|---|---|
| T1-RUNNER-SPLIT-CHECK | none | with T1-RUNNER-SPLIT-PINS | 1150 | not trialled | 4258 |
| T1-RUNNER-SPLIT-PINS | none | with T1-RUNNER-SPLIT-CHECK | 340 | not trialled | 4258 |
| T1-RUNNER-SPLIT-CHECK-HOST | T1-RUNNER-SPLIT-CHECK | with T1-RUNNER-SPLIT-FAMILY | 420 | not trialled | 4258 |
| T1-RUNNER-SPLIT-FAMILY | T1-RUNNER-SPLIT-PINS | with T1-RUNNER-SPLIT-CHECK-HOST | 1200 | not trialled | 4258 |
| T1-RUNNER-SPLIT-BENCH | T0-BENCH-START-CEILING | none | 10 | one value | 4258 |
| T1-RUNNER-SPLIT-COMMON-PURE | T1-RUNNER-SPLIT-CHECK, T1-RUNNER-SPLIT-PINS, T1-RUNNER-SPLIT-FAMILY, T1-RUNNER-SPLIT-BENCH, T0-BENCH-START-CEILING | none: one move at a time | 500 | 224 added, 213 deleted | 4110 |
| T1-RUNNER-SPLIT-COMMON-HOST | T1-RUNNER-SPLIT-COMMON-PURE, T1-RUNNER-SPLIT-CHECK-HOST | none: one move at a time | 680 | 330 added, 275 deleted | 3892 |
| T1-RUNNER-SPLIT-PRE-SELECT | T1-RUNNER-SPLIT-COMMON-HOST | none: one move at a time | 180 | 69 added, 57 deleted | 3841 |
| T1-RUNNER-SPLIT-PRE-RUN | T1-RUNNER-SPLIT-PRE-SELECT | none: one move at a time | 690 | 327 added, 289 deleted | 3579 |
| T1-RUNNER-SPLIT-COMMON-FORMAL | T1-RUNNER-SPLIT-PRE-RUN | none: one move at a time | 510 | 227 added, 220 deleted | 3402 |
| T1-RUNNER-SPLIT-FORMAL-GATE | T1-RUNNER-SPLIT-COMMON-FORMAL | none: one move at a time | 630 | 288 added, 265 deleted | 3149 |
| T1-RUNNER-SPLIT-FORMAL-RUN | T1-RUNNER-SPLIT-FORMAL-GATE | none: one move at a time | 1250 | 595 added, 555 deleted | 2608 |
| T1-RUNNER-SPLIT-CLOSURE | T1-RUNNER-SPLIT-FORMAL-RUN | none: one move at a time | 1020 | 486 added, 440 deleted | 2187 |
| T1-RUNNER-SPLIT-SHIP-RESULT | T1-RUNNER-SPLIT-CLOSURE | none: one move at a time | 1050 | 495 added, 464 deleted | 1734 |
| T1-RUNNER-SPLIT-SHIP | T1-RUNNER-SPLIT-SHIP-RESULT | none: one move at a time | 650 | 303 added, 272 deleted | 1477 |

End state of the trial:

| File | Lines | Bytes |
|---|---|---|
| `src/loop/card-closure.ts` | 462 | 32336 |
| `src/loop/card-formal-gate.ts` | 276 | 21849 |
| `src/loop/card-formal-review.ts` | 577 | 47899 |
| `src/loop/card-host.ts` | 75 | 4334 |
| `src/loop/card-pre-review.ts` | 343 | 34272 |
| `src/loop/card-review-common.ts` | 572 | 38755 |
| `src/loop/card-runner.ts` | 1477 | 115182 |
| `src/loop/card-ship-result.ts` | 484 | 48053 |
| `src/loop/card-ship.ts` | 286 | 20932 |
