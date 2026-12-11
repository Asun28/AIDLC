---
id: T1-RUNNER-SPLIT-COMMON-HOST
title: "The 12 review helpers that pre-review reaches and that read members of `CardRunner` move unchanged to `src/loop/card-review-common.ts`, taking a typed host object that the class builds"
status: merged
branch: T1-RUNNER-SPLIT-COMMON-HOST
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-COMMON-HOST
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-review-common.ts
  - src/loop/card-host.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - .claude/skills/verify-card-run-writes/SKILL.md
  - changelog.d/T1-RUNNER-SPLIT-COMMON-HOST.md
  - specs/tasks/T1-RUNNER-SPLIT-COMMON-HOST.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-review-common.ts:reviewCheckout,revalidateReloaded,recordResidualHandoff,reviewInputs,reviewPolicy,candidateDiff,collectDelta,refuseChangedCheckout,renewOwnLease,commitReviewed,refuseDirtyCandidate,pinnedCandidate --move-top src/loop/card-host.ts:CardDirective --move-top src/loop/card-review-common.ts:CommitReviewInput,CommitReviewStatus,discardedDecision --new CardHost,ReviewCommonDeps,CardRunner.host && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/t0-flow.test.ts tests/surface/templates.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-review-common.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules F1 to F11 of `specs/card-runner-split.md`.
  - R2. The class `CardRunner` shall declare none of the methods of section Manifest.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The host shall gain the 11 entries of section Host in the forms of rule F6, and no other entry.
  - R5. The declarations `CardDirective`, `CommitReviewInput`, `CommitReviewStatus`, `discardedDecision` shall move as section Manifest states, with `CardDirective` re-exported from `src/loop/card-runner.ts`.
  - R6. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R7. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-host.ts` holds, and what `src/loop/card-review-common.ts` holds after this card.
  - R8. Each doc line of section Docs shall name the moved code where it is after this card.
  - R9. The coverage record of the verify skill shall name `commitReviewed` on a line for `src/loop/card-review-common.ts` and hold no `CardRunner.` name of a method the class no longer declares.
  - R10. `changelog.d/T1-RUNNER-SPLIT-COMMON-HOST.md` shall state in one line that the 12 review helpers that pre-review reaches and that read members of the class moved unchanged to `src/loop/card-review-common.ts`.
  - R11. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-host.ts` in `FAMILY`, the functions of section Manifest in `MOVED`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 12 moved methods and the 4 moved declarations. [R3] [R5] [dod arm 2]
  - 3. The 6 test files of section Tests pass, with no line of them changed. [R6] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R7 and R8 (reviewer-verified against the diff). [R7] [R8] [dod arm 1]
  - 6. The coverage-record test and `T0-VERIFY-SYNC-CMD` of `tests/surface/templates.test.ts` pass, and the record states R9 (reviewer-verified against the diff). [R9] [dod arm 3]
  - 7. The changelog fragment states R10 (reviewer-verified against the diff). [R10]
  - 8. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R11. [R11] [dod arm 4]
depends_on: [T1-RUNNER-SPLIT-COMMON-PURE, T1-RUNNER-SPLIT-CHECK-HOST]
budget: 680
size_exception: "approved by the owner (asun28) in the session of 2026-12-10: the reply 'approve' to the planning session's report, which asked for the budgets of the ten move cards of plans/card-runner-split.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 330 and deleted 275 lines under src/. The budget 680 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10."
tdd: true
sweep: "Main c05c15a9, `src/loop/card-runner.ts` (4258 lines). The 12 methods of section Manifest hold 177 lines. Methods of the class on this card's candidate that call a moved one: applyShipResult, commitFormalResult, formalReview, movedHead, preReview, preReviewGate, publishRuled, recordAttempt, repairCanonical, ship, shipBindings, shipChangedLines. Doc lines that name the moved code: section Docs. `aidlc cards impact T1-RUNNER-SPLIT-COMMON-HOST` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-09. Cut and paste each method; do not retype it. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-COMMON-HOST`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map and the lines of section Docs); .claude/skills/verify-card-run-writes/SKILL.md (Coverage; the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-COMMON-HOST

Plan `plans/card-runner-split.md`, move card 2 of 10 (M2). Spec `specs/card-runner-split.md`, section Rules of a move.

## Deliverable
The 12 review helpers that pre-review reaches and that read members of the class move out of the class `CardRunner` into `src/loop/card-review-common.ts` as functions, with no token changed but the rewrites of rules F1 to F7. In the trial `src/loop/card-runner.ts` falls from 4110 to 3892 lines.

After this card `src/loop/card-review-common.ts` holds the review checkout, the review inputs, the candidate diff and the commit of a reviewed decision.

## Manifest
Lines of `src/loop/card-runner.ts` at main c05c15a9.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `reviewCheckout` | 378-381 | private method | function in `card-review-common.ts` |
| `revalidateReloaded` | 2128-2142 | private method | function in `card-review-common.ts` |
| `recordResidualHandoff` | 498-520 | private method | function in `card-review-common.ts` |
| `reviewInputs` | 538-550 | private method | function in `card-review-common.ts` |
| `reviewPolicy` | 471-476 | private method | function in `card-review-common.ts` |
| `candidateDiff` | 552-557 | private method | function in `card-review-common.ts` |
| `collectDelta` | 600-616 | private method | function in `card-review-common.ts` |
| `refuseChangedCheckout` | 2499-2507 | private method | function in `card-review-common.ts` |
| `renewOwnLease` | 900-906 | private method | function in `card-review-common.ts` |
| `commitReviewed` | 3042-3095 | private method | function in `card-review-common.ts` |
| `refuseDirtyCandidate` | 522-531 | private method | function in `card-review-common.ts` |
| `pinnedCandidate` | 457-469 | private method | function in `card-review-common.ts` |
| `CardDirective` | 83-93 | exported type alias | `card-host.ts`; re-exported from `card-runner.ts` |
| `CommitReviewInput` | 126-139 | interface | `card-review-common.ts` |
| `CommitReviewStatus` | 141-141 | type alias | `card-review-common.ts` |
| `discardedDecision` | 237-251 | function | `card-review-common.ts` |

## Host
Entries this card adds to the host literal and to `CardHost`, in this order after the base entries: `config: this.config`; `repo: this.repo`; `git: this.git`; `leases: this.leases`; `runner: this.runner`; `clock: () => this.clock()`; `callRunner: (...args) => this.runner(...args)`; `journal` as an arrow that passes its parameters to `this.journal`; `updateRun` as an arrow that passes its parameters to `this.updateRun`; `owe` as an arrow that passes its parameters to `this.owe`; `owedWith` as an arrow that passes its parameters to `this.owedWith`.

`ReviewCommonDeps` is new: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

The class gains `private readonly host: CardHost`, assigned by the last statement of the constructor. `collectDelta` calls `deps.callRunner(...)` at base `:609` and passes `deps.runner` on at `:614`; `candidateDiff` passes `deps.runner` on at `:554` (rule F7).

## Aliases
- `reviewPolicy` is imported as `reviewPolicyOf` (rule F5): formalReview and preReview bind a local `reviewPolicy`.

## Docs
- `docs/ARCHITECTURE.md:14` says the lease renewal is in `loop/card-runner.ts`: it is `renewOwnLease` in `loop/card-review-common.ts`.
- Coverage record: `CardRunner.commitReviewed` leaves the line of `src/loop/card-runner.ts` and `commitReviewed` goes on a line for `src/loop/card-review-common.ts`.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/candidate-withdraw.test.ts`, `tests/scenarios/review-rule-ship.test.ts`, `tests/scenarios/t0-flow.test.ts`: the scenario tests that execute the most functions of this card, and one for each function the fault-point test does not reach, the moved top-level functions included. The suite executes every function of this card. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `reviewCheckout` | `tests/scenarios/fault-points.test.ts` |
| `revalidateReloaded` | `tests/scenarios/fault-points.test.ts` |
| `recordResidualHandoff` | `tests/scenarios/candidate-withdraw.test.ts` |
| `reviewInputs` | `tests/scenarios/fault-points.test.ts` |
| `reviewPolicy` | `tests/scenarios/fault-points.test.ts` |
| `candidateDiff` | `tests/scenarios/fault-points.test.ts` |
| `collectDelta` | `tests/scenarios/candidate-withdraw.test.ts` |
| `refuseChangedCheckout` | `tests/scenarios/fault-points.test.ts` |
| `renewOwnLease` | `tests/scenarios/fault-points.test.ts` |
| `commitReviewed` | `tests/scenarios/fault-points.test.ts` |
| `refuseDirtyCandidate` | `tests/scenarios/fault-points.test.ts` |
| `pinnedCandidate` | `tests/scenarios/fault-points.test.ts` |
| `discardedDecision` | `tests/scenarios/fault-points.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-review-common.ts:reviewCheckout,revalidateReloaded,recordResidualHandoff,reviewInputs,reviewPolicy,candidateDiff,collectDelta,refuseChangedCheckout,renewOwnLease,commitReviewed,refuseDirtyCandidate,pinnedCandidate --move-top src/loop/card-host.ts:CardDirective --move-top src/loop/card-review-common.ts:CommitReviewInput,CommitReviewStatus,discardedDecision --new CardHost,ReviewCommonDeps,CardRunner.host && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/t0-flow.test.ts tests/surface/templates.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.
