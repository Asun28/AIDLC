---
id: T1-RUNNER-SPLIT-FORMAL-RUN
title: "The formal review run and its commit move unchanged to `src/loop/card-formal-review.ts`, and `CardRunner.formalReview` stays as a delegate"
status: merged
branch: T1-RUNNER-SPLIT-FORMAL-RUN
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-FORMAL-RUN
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-formal-review.ts
  - src/loop/card-host.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - .claude/skills/verify-card-run-writes/SKILL.md
  - changelog.d/T1-RUNNER-SPLIT-FORMAL-RUN.md
  - specs/tasks/T1-RUNNER-SPLIT-FORMAL-RUN.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-formal-review.ts:advisoryNotesFor,cancelOtherReviewerRequest,settlePoolRequest,classifyFormal,retainedFormalResult,releaseFailedReservation,releaseReservation,commitFormalResult,formalReview --move-top src/loop/card-formal-review.ts:ReviewPoolWaitError,FormalResult,RetainedFormalResult --new FormalReviewDeps --changed CardHost && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/repair-check.test.ts tests/surface/templates.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-formal-review.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules F1 to F11 of `specs/card-runner-split.md`.
  - R2. The class `CardRunner` shall declare no method of section Manifest but `formalReview`, kept as a delegate of rule F3.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The host shall gain the 3 entries of section Host in the forms of rule F6, and no other entry.
  - R5. The declarations `ReviewPoolWaitError`, `FormalResult`, `RetainedFormalResult` shall move as section Manifest states, with `ReviewPoolWaitError` re-exported from `src/loop/card-runner.ts`.
  - R6. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R7. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-formal-review.ts` holds after this card.
  - R8. The coverage record of the verify skill shall name `formalReview`, `commitFormalResult` on a line for `src/loop/card-formal-review.ts`, keep `CardRunner.formalReview`, and hold no `CardRunner.` name of a method the class no longer declares.
  - R9. `changelog.d/T1-RUNNER-SPLIT-FORMAL-RUN.md` shall state in one line that the formal (R3) review run and the commit of its result moved unchanged to `src/loop/card-formal-review.ts`.
  - R10. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-formal-review.ts` in `FAMILY`, the functions of section Manifest in `MOVED`, `formalReview` in `DELEGATES`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 9 moved methods and the 3 moved declarations, with `formalReview` as a delegate. [R3] [R5] [dod arm 2]
  - 3. The 6 test files of section Tests pass, with no line of them changed. [R6] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R7 (reviewer-verified against the diff). [R7] [dod arm 1]
  - 6. The coverage-record test and `T0-VERIFY-SYNC-CMD` of `tests/surface/templates.test.ts` pass, and the record states R8 (reviewer-verified against the diff). [R8] [dod arm 3]
  - 7. The changelog fragment states R9 (reviewer-verified against the diff). [R9]
  - 8. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R10. [R10] [dod arm 4]
depends_on: [T1-RUNNER-SPLIT-FORMAL-GATE]
budget: 1250
size_exception: "approved by the owner (asun28) in the session of 2026-12-10: the reply 'approve' to the planning session's report, which asked for the budgets of the ten move cards of plans/card-runner-split.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 595 and deleted 555 lines under src/. The budget 1250 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10. A split of this card would put a public method and its private helpers in two cards, with a half-moved group on main between them."
tdd: true
sweep: "Main c05c15a9, `src/loop/card-runner.ts` (4258 lines). The 9 methods of section Manifest hold 460 lines. Methods of the class on this card's candidate that call a moved one: none. `git grep -n -E \"CardRunner\\.(advisoryNotesFor|cancelOtherReviewerRequest|settlePoolRequest|classifyFormal|retainedFormalResult|releaseFailedReservation|releaseReservation|commitFormalResult)\" -- docs .claude templates README.md CLAUDE.md REVIEW.md` gives no line. `aidlc cards impact T1-RUNNER-SPLIT-FORMAL-RUN` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-09. Cut and paste each method; do not retype it. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-FORMAL-RUN`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map); .claude/skills/verify-card-run-writes/SKILL.md (Coverage; the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-FORMAL-RUN

Plan `plans/card-runner-split.md`, move card 7 of 10 (M7). Spec `specs/card-runner-split.md`, section Rules of a move.

## Deliverable
The formal (R3) review run and the commit of its result move out of the class `CardRunner` into `src/loop/card-formal-review.ts` as functions, with no token changed but the rewrites of rules F1 to F7. In the trial `src/loop/card-runner.ts` falls from 3149 to 2608 lines.

After this card `src/loop/card-formal-review.ts` holds the run of the formal (R3) review and the commit of its result.

## Manifest
Lines of `src/loop/card-runner.ts` at main c05c15a9.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `advisoryNotesFor` | 618-621 | private method | function in `card-formal-review.ts` |
| `cancelOtherReviewerRequest` | 2363-2388 | private method | function in `card-formal-review.ts` |
| `settlePoolRequest` | 2833-2851 | private method | function in `card-formal-review.ts` |
| `classifyFormal` | 2853-2861 | private method | function in `card-formal-review.ts` |
| `retainedFormalResult` | 2863-2904 | private method | function in `card-formal-review.ts` |
| `releaseFailedReservation` | 2906-2949 | private method | function in `card-formal-review.ts` |
| `releaseReservation` | 908-916 | private method | function in `card-formal-review.ts` |
| `commitFormalResult` | 2951-3040 | private method | function in `card-formal-review.ts` |
| `formalReview` | 2564-2780 | public async method | function in `card-formal-review.ts`; delegate in the class |
| `ReviewPoolWaitError` | 95-124 | exported class | `card-formal-review.ts`; re-exported from `card-runner.ts` |
| `FormalResult` | 143-186 | interface | `card-formal-review.ts` |
| `RetainedFormalResult` | 207-208 | type alias | `card-formal-review.ts` |

## Host
Entries this card adds to the host literal and to `CardHost`, in this order after the base entries: `shipPath: this.shipPath`; `allowShip: this.allowShip`; `callAsyncRunner: (...args) => this.asyncRunner(...args)`.

`FormalReviewDeps` is new: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

Delegate: `formalReview`. It holds the one statement `return formalReview(this.host, <parameter names>);` and is not `async`.

`formalReview` calls `deps.callAsyncRunner(...)` at base `:2726` (rule F7).

## Aliases
- `reviewPolicy` is imported as `reviewPolicyOf` (rule F5): formalReview binds a local `reviewPolicy`; the alias is in `card-formal-review.ts`.
- `mutantEvidence` is imported as `mutantEvidenceOf` (rule F5): formalReview binds a local `mutantEvidence`; the alias is in `card-formal-review.ts`.

## Docs
The Module map sentence only.
- Coverage record: `formalReview` on a line for `src/loop/card-formal-review.ts`, with `CardRunner.formalReview` kept on the line of `src/loop/card-runner.ts`; `CardRunner.commitFormalResult` leaves the line of `src/loop/card-runner.ts` and `commitFormalResult` goes on a line for `src/loop/card-formal-review.ts`.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/r3-fallback.test.ts`, `tests/scenarios/t0-flow.test.ts`, `tests/scenarios/repair-check.test.ts`: the scenario tests that execute the most functions of this card, and one for each function the fault-point test does not reach, the moved top-level functions included. The suite executes every function of this card. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `advisoryNotesFor` | `tests/scenarios/fault-points.test.ts` |
| `cancelOtherReviewerRequest` | `tests/scenarios/fault-points.test.ts` |
| `settlePoolRequest` | `tests/scenarios/fault-points.test.ts` |
| `classifyFormal` | `tests/scenarios/fault-points.test.ts` |
| `retainedFormalResult` | `tests/scenarios/fault-points.test.ts` |
| `releaseFailedReservation` | `tests/scenarios/fault-points.test.ts` |
| `releaseReservation` | `tests/scenarios/r3-fallback.test.ts` |
| `commitFormalResult` | `tests/scenarios/fault-points.test.ts` |
| `formalReview` | `tests/scenarios/fault-points.test.ts` |
| `ReviewPoolWaitError` | `tests/scenarios/t0-flow.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-formal-review.ts:advisoryNotesFor,cancelOtherReviewerRequest,settlePoolRequest,classifyFormal,retainedFormalResult,releaseFailedReservation,releaseReservation,commitFormalResult,formalReview --move-top src/loop/card-formal-review.ts:ReviewPoolWaitError,FormalResult,RetainedFormalResult --new FormalReviewDeps --changed CardHost && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/repair-check.test.ts tests/surface/templates.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.
