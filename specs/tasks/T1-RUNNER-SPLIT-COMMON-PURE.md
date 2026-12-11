---
id: T1-RUNNER-SPLIT-COMMON-PURE
title: "The 15 review helpers of `CardRunner` that read no member move unchanged to `src/loop/card-review-common.ts` as functions"
status: merged
branch: T1-RUNNER-SPLIT-COMMON-PURE
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-COMMON-PURE
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-review-common.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T1-RUNNER-SPLIT-COMMON-PURE.md
  - specs/tasks/T1-RUNNER-SPLIT-COMMON-PURE.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --move src/loop/card-review-common.ts:refuseStopped,priorFindingsFor,findingsSnapshot,lastReviewedSha,keepReceipt,blockAnswered,sameCandidateRefusal,reviewNextAction,contractChanged,refuseAmendedContract,contractGate,ruledPass,refuseReplacedCandidate,inFlight,ofCurrentCandidate --move-top src/loop/card-review-common.ts:quotedList && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/card-amend.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-block.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-review-common.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules F1 to F11 of `specs/card-runner-split.md`.
  - R2. The class `CardRunner` shall declare none of the methods of section Manifest.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. Each function of section Manifest shall take no `deps` parameter.
  - R5. The declaration `quotedList` shall move as section Manifest states, with `quotedList` re-exported from `src/loop/card-runner.ts`.
  - R6. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R7. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-review-common.ts` holds after this card.
  - R8. Each doc line of section Docs shall name the moved code where it is after this card.
  - R9. `changelog.d/T1-RUNNER-SPLIT-COMMON-PURE.md` shall state in one line that the 15 review helpers that read no member of the class moved unchanged to `src/loop/card-review-common.ts`.
  - R10. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-review-common.ts` in `FAMILY`, the functions of section Manifest in `MOVED`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 15 moved methods and the 1 moved declaration. [R3] [R5] [dod arm 2]
  - 3. The 6 test files of section Tests pass, with no line of them changed. [R6] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R7 and R8 (reviewer-verified against the diff). [R7] [R8] [dod arm 1]
  - 6. The changelog fragment states R9 (reviewer-verified against the diff). [R9]
  - 7. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R10. [R10] [dod arm 4]
depends_on: [T1-RUNNER-SPLIT-CHECK, T1-RUNNER-SPLIT-PINS, T1-RUNNER-SPLIT-FAMILY, T1-RUNNER-SPLIT-BENCH, T0-BENCH-START-CEILING]
budget: 500
size_exception: "approved by the owner (asun28) in the session of 2026-12-10: the reply 'approve' to the planning session's report, which asked for the budgets of the ten move cards of plans/card-runner-split.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 224 and deleted 213 lines under src/. The budget 500 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10."
tdd: true
sweep: "Main c05c15a9, `src/loop/card-runner.ts` (4258 lines). The 15 methods of section Manifest hold 127 lines. Methods of the class on this card's candidate that call a moved one: act, amendmentRefusal, applyShipResult, assess, commitFormalResult, formalAdmission, formalReview, formalReviewGate, movedHead, preReview, preReviewAdmission, preReviewGate, recordAttempt, reusableReceipt, reviewInputs, secondPassDue, shipBindings, shipDrift, withdrawalRefusal. Doc lines that name the moved code: section Docs. `aidlc cards impact T1-RUNNER-SPLIT-COMMON-PURE` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-09. Cut and paste each method; do not retype it. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-COMMON-PURE`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map and the lines of section Docs); .claude/skills/verify-card-run-writes/SKILL.md (the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-COMMON-PURE

Plan `plans/card-runner-split.md`, move card 1 of 10 (M1). Spec `specs/card-runner-split.md`, section Rules of a move.

## Deliverable
The 15 review helpers that read no member of the class move out of the class `CardRunner` into `src/loop/card-review-common.ts` as functions, with no token changed but the rewrites of rules F1 to F7. In the trial `src/loop/card-runner.ts` falls from 4258 to 4110 lines.

After this card `src/loop/card-review-common.ts` holds checks and reads of a card run that take every input as an argument.

## Manifest
Lines of `src/loop/card-runner.ts` at main c05c15a9.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `refuseStopped` | 533-536 | private method | function in `card-review-common.ts` |
| `priorFindingsFor` | 559-576 | private method | function in `card-review-common.ts` |
| `findingsSnapshot` | 583-586 | private method | function in `card-review-common.ts` |
| `lastReviewedSha` | 588-598 | private method | function in `card-review-common.ts` |
| `keepReceipt` | 623-627 | private method | function in `card-review-common.ts` |
| `blockAnswered` | 648-657 | private method | function in `card-review-common.ts` |
| `sameCandidateRefusal` | 666-670 | private method | function in `card-review-common.ts` |
| `reviewNextAction` | 678-686 | private method | function in `card-review-common.ts` |
| `contractChanged` | 839-847 | private method | function in `card-review-common.ts` |
| `refuseAmendedContract` | 849-856 | private method | function in `card-review-common.ts` |
| `contractGate` | 858-863 | private method | function in `card-review-common.ts` |
| `ruledPass` | 2422-2429 | private method | function in `card-review-common.ts` |
| `refuseReplacedCandidate` | 2486-2497 | private method | function in `card-review-common.ts` |
| `inFlight` | 2509-2517 | private method | function in `card-review-common.ts` |
| `ofCurrentCandidate` | 3122-3130 | private method | function in `card-review-common.ts` |
| `quotedList` | 4218-4225 | exported function | `card-review-common.ts`; re-exported from `card-runner.ts` |

## Host
None. No function of this card reads a member of the class, so none takes `deps`.

## Aliases
- `inFlight` is imported as `inFlightOf` (rule F5): formalAdmission and preReviewAdmission bind a local `inFlight`.

## Docs
- `docs/ARCHITECTURE.md:249` names `CardRunner.ruledPass` and `:254` names private `CardRunner.contractChanged`, `contractGate` and `refuseAmendedContract`: each becomes the function of `src/loop/card-review-common.ts`.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/card-continue.test.ts`, `tests/scenarios/card-amend.test.ts`, `tests/scenarios/t0-flow.test.ts`, `tests/scenarios/review-block.test.ts`: the scenario tests that execute the most functions of this card, and one for each function the fault-point test does not reach, the moved top-level functions included. The suite executes every function of this card. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `refuseStopped` | `tests/scenarios/fault-points.test.ts` |
| `priorFindingsFor` | `tests/scenarios/fault-points.test.ts` |
| `findingsSnapshot` | `tests/scenarios/fault-points.test.ts` |
| `lastReviewedSha` | `tests/scenarios/fault-points.test.ts` |
| `keepReceipt` | `tests/scenarios/card-continue.test.ts` |
| `blockAnswered` | `tests/scenarios/card-continue.test.ts` |
| `sameCandidateRefusal` | `tests/scenarios/card-amend.test.ts` |
| `reviewNextAction` | `tests/scenarios/card-continue.test.ts` |
| `contractChanged` | `tests/scenarios/fault-points.test.ts` |
| `refuseAmendedContract` | `tests/scenarios/fault-points.test.ts` |
| `contractGate` | `tests/scenarios/fault-points.test.ts` |
| `ruledPass` | `tests/scenarios/fault-points.test.ts` |
| `refuseReplacedCandidate` | `tests/scenarios/fault-points.test.ts` |
| `inFlight` | `tests/scenarios/fault-points.test.ts` |
| `ofCurrentCandidate` | `tests/scenarios/card-continue.test.ts` |
| `quotedList` | `tests/scenarios/card-continue.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --move src/loop/card-review-common.ts:refuseStopped,priorFindingsFor,findingsSnapshot,lastReviewedSha,keepReceipt,blockAnswered,sameCandidateRefusal,reviewNextAction,contractChanged,refuseAmendedContract,contractGate,ruledPass,refuseReplacedCandidate,inFlight,ofCurrentCandidate --move-top src/loop/card-review-common.ts:quotedList && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/card-amend.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-block.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.
