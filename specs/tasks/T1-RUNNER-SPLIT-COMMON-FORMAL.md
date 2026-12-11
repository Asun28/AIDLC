---
id: T1-RUNNER-SPLIT-COMMON-FORMAL
title: "The 12 helpers that the formal review, the ship path and the class share move unchanged to `src/loop/card-review-common.ts`"
status: merged
branch: T1-RUNNER-SPLIT-COMMON-FORMAL
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-COMMON-FORMAL
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-review-common.ts
  - src/loop/card-host.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T1-RUNNER-SPLIT-COMMON-FORMAL.md
  - specs/tasks/T1-RUNNER-SPLIT-COMMON-FORMAL.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-review-common.ts:findingIdentities,pinDecided,preReviewEligibility,classRepairNote,invocationBlocking,withContest,formalReviewerNames,lastFormalInvocation,formalAllowance,secondPassDue,admitReview,mutantEvidence --move-top src/loop/card-review-common.ts:pinFailure --changed CardHost,ReviewCommonDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/review-block.test.ts tests/scenarios/narration-quote.test.ts tests/scenarios/candidate-pins.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-review-common.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules F1 to F11 of `specs/card-runner-split.md`.
  - R2. The class `CardRunner` shall declare none of the methods of section Manifest.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The host shall gain the 1 entries of section Host in the forms of rule F6, and no other entry.
  - R5. The declaration `pinFailure` shall move as section Manifest states.
  - R6. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R7. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-review-common.ts` holds after this card.
  - R8. Each doc line of section Docs shall name the moved code where it is after this card.
  - R9. `changelog.d/T1-RUNNER-SPLIT-COMMON-FORMAL.md` shall state in one line that the 12 helpers that the formal review, the ship path and the class share moved unchanged to `src/loop/card-review-common.ts`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-review-common.ts` already in `FAMILY`, the functions of section Manifest in `MOVED`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 12 moved methods and the 1 moved declaration. [R3] [R5] [dod arm 2]
  - 3. The 6 test files of section Tests pass, with no line of them changed. [R6] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R7 and R8 (reviewer-verified against the diff). [R7] [R8] [dod arm 1]
  - 6. The changelog fragment states R9 (reviewer-verified against the diff). [R9]
depends_on: [T1-RUNNER-SPLIT-PRE-RUN]
budget: 510
size_exception: "approved by the owner (asun28) in the session of 2026-12-10: the reply 'approve' to the planning session's report, which asked for the budgets of the ten move cards of plans/card-runner-split.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 227 and deleted 220 lines under src/. The budget 510 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10."
tdd: true
sweep: "Main c05c15a9, `src/loop/card-runner.ts` (4258 lines). The 12 methods of section Manifest hold 157 lines. Methods of the class on this card's candidate that call a moved one: act, applyShipResult, assess, commitFormalResult, formalAdmission, formalReview, formalReviewGate, movedHead, ship, shipDrift, withdrawalRefusal. Doc lines that name the moved code: section Docs. `aidlc cards impact T1-RUNNER-SPLIT-COMMON-FORMAL` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-09. Cut and paste each method; do not retype it. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-COMMON-FORMAL`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map and the lines of section Docs); .claude/skills/verify-card-run-writes/SKILL.md (the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-COMMON-FORMAL

Plan `plans/card-runner-split.md`, move card 5 of 10 (M5). Spec `specs/card-runner-split.md`, section Rules of a move.

## Deliverable
The 12 helpers that the formal review, the ship path and the class share move out of the class `CardRunner` into `src/loop/card-review-common.ts` as functions, with no token changed but the rewrites of rules F1 to F7. In the trial `src/loop/card-runner.ts` falls from 3579 to 3402 lines.

After this card `src/loop/card-review-common.ts` holds finding identities, the pinned decision, the review allowance and the review admission.

## Manifest
Lines of `src/loop/card-runner.ts` at main c05c15a9.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `findingIdentities` | 383-415 | private method | function in `card-review-common.ts` |
| `pinDecided` | 442-455 | private method | function in `card-review-common.ts` |
| `preReviewEligibility` | 478-496 | private method | function in `card-review-common.ts` |
| `classRepairNote` | 578-581 | private method | function in `card-review-common.ts` |
| `invocationBlocking` | 659-664 | private method | function in `card-review-common.ts` |
| `withContest` | 672-676 | private method | function in `card-review-common.ts` |
| `formalReviewerNames` | 2390-2394 | private method | function in `card-review-common.ts` |
| `lastFormalInvocation` | 2441-2445 | private method | function in `card-review-common.ts` |
| `formalAllowance` | 2253-2267 | private method | function in `card-review-common.ts` |
| `secondPassDue` | 2408-2420 | private method | function in `card-review-common.ts` |
| `admitReview` | 3315-3328 | private method | function in `card-review-common.ts` |
| `mutantEvidence` | 417-440 | private method | function in `card-review-common.ts` |
| `pinFailure` | 263-270 | function | `card-review-common.ts` |

## Host
Entries this card adds to the host literal and to `CardHost`, in this order after the base entries: `queue: this.queue`.

`ReviewCommonDeps` grows: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

`findingIdentities` calls `deps.callRunner(...)` at base `:401` (rule F7); `callRunner` is in the host since card T1-RUNNER-SPLIT-COMMON-HOST.

## Aliases
- `mutantEvidence` is imported as `mutantEvidenceOf` (rule F5): formalReview binds a local `mutantEvidence`.

## Docs
- `docs/ARCHITECTURE.md:248` names `CardRunner.secondPassDue`: it becomes the function of `src/loop/card-review-common.ts`.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/card-continue.test.ts`, `tests/scenarios/review-block.test.ts`, `tests/scenarios/narration-quote.test.ts`, `tests/scenarios/candidate-pins.test.ts`: the scenario tests that execute the most functions of this card, and one for each function the fault-point test does not reach, the moved top-level functions included. The suite executes every function of this card. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `findingIdentities` | `tests/scenarios/card-continue.test.ts` |
| `pinDecided` | `tests/scenarios/fault-points.test.ts` |
| `preReviewEligibility` | `tests/scenarios/fault-points.test.ts` |
| `classRepairNote` | `tests/scenarios/card-continue.test.ts` |
| `invocationBlocking` | `tests/scenarios/card-continue.test.ts` |
| `withContest` | `tests/scenarios/card-continue.test.ts` |
| `formalReviewerNames` | `tests/scenarios/fault-points.test.ts` |
| `lastFormalInvocation` | `tests/scenarios/fault-points.test.ts` |
| `formalAllowance` | `tests/scenarios/fault-points.test.ts` |
| `secondPassDue` | `tests/scenarios/fault-points.test.ts` |
| `admitReview` | `tests/scenarios/fault-points.test.ts` |
| `mutantEvidence` | `tests/scenarios/fault-points.test.ts` |
| `pinFailure` | `tests/scenarios/candidate-pins.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-review-common.ts:findingIdentities,pinDecided,preReviewEligibility,classRepairNote,invocationBlocking,withContest,formalReviewerNames,lastFormalInvocation,formalAllowance,secondPassDue,admitReview,mutantEvidence --move-top src/loop/card-review-common.ts:pinFailure --changed CardHost,ReviewCommonDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/review-block.test.ts tests/scenarios/narration-quote.test.ts tests/scenarios/candidate-pins.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.
