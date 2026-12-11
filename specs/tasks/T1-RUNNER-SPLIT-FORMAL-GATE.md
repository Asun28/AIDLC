---
id: T1-RUNNER-SPLIT-FORMAL-GATE
title: "The formal reviewer selection, the admission and the formal review gate move unchanged to `src/loop/card-formal-gate.ts`"
status: merged
branch: T1-RUNNER-SPLIT-FORMAL-GATE
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-FORMAL-GATE
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-formal-gate.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T1-RUNNER-SPLIT-FORMAL-GATE.md
  - specs/tasks/T1-RUNNER-SPLIT-FORMAL-GATE.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-formal-gate.ts:allowanceName,formalPool,baseSyncDue,formalReviewerFor,formalReviewerNow,formalAdmission,publishRuled,repairCanonical,formalReviewGate --move-top src/loop/card-formal-gate.ts:FormalReviewer --new FormalGateDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-continue.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-formal-gate.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules F1 to F11 of `specs/card-runner-split.md`.
  - R2. The class `CardRunner` shall declare none of the methods of section Manifest.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The candidate shall add no entry to the host.
  - R5. The declaration `FormalReviewer` shall move as section Manifest states.
  - R6. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R7. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-formal-gate.ts` holds after this card.
  - R8. `changelog.d/T1-RUNNER-SPLIT-FORMAL-GATE.md` shall state in one line that the formal (R3) reviewer selection, the admission and the gate moved unchanged to `src/loop/card-formal-gate.ts`.
  - R9. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-formal-gate.ts` in `FAMILY`, the functions of section Manifest in `MOVED`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 9 moved methods and the 1 moved declaration. [R3] [R5] [dod arm 2]
  - 3. The 6 test files of section Tests pass, with no line of them changed. [R6] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R7 (reviewer-verified against the diff). [R7] [dod arm 1]
  - 6. The changelog fragment states R8 (reviewer-verified against the diff). [R8]
  - 7. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R9. [R9] [dod arm 4]
depends_on: [T1-RUNNER-SPLIT-COMMON-FORMAL]
budget: 630
size_exception: "approved by the owner (asun28) in the session of 2026-12-10: the reply 'approve' to the planning session's report, which asked for the budgets of the ten move cards of plans/card-runner-split.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 288 and deleted 265 lines under src/. The budget 630 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10."
tdd: true
sweep: "Main c05c15a9, `src/loop/card-runner.ts` (4258 lines). The 9 methods of section Manifest hold 242 lines. Methods of the class on this card's candidate that call a moved one: formalReview, retainedFormalResult, ship. `git grep -n -E \"CardRunner\\.(allowanceName|formalPool|baseSyncDue|formalReviewerFor|formalReviewerNow|formalAdmission|publishRuled|repairCanonical|formalReviewGate)\" -- docs .claude templates README.md CLAUDE.md REVIEW.md` gives no line. `aidlc cards impact T1-RUNNER-SPLIT-FORMAL-GATE` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-09. Cut and paste each method; do not retype it. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-FORMAL-GATE`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map); .claude/skills/verify-card-run-writes/SKILL.md (the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-FORMAL-GATE

Plan `plans/card-runner-split.md`, move card 6 of 10 (M6). Spec `specs/card-runner-split.md`, section Rules of a move.

## Deliverable
The formal (R3) reviewer selection, the admission and the gate move out of the class `CardRunner` into `src/loop/card-formal-gate.ts` as functions, with no token changed but the rewrites of rules F1 to F7. In the trial `src/loop/card-runner.ts` falls from 3402 to 3149 lines.

After this card `src/loop/card-formal-gate.ts` holds the reviewer, the admission and the gate of the formal (R3) review.

## Manifest
Lines of `src/loop/card-runner.ts` at main c05c15a9.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `allowanceName` | 2269-2273 | private method | function in `card-formal-gate.ts` |
| `formalPool` | 2351-2361 | private method | function in `card-formal-gate.ts` |
| `baseSyncDue` | 2396-2406 | private method | function in `card-formal-gate.ts` |
| `formalReviewerFor` | 2447-2455 | private method | function in `card-formal-gate.ts` |
| `formalReviewerNow` | 2457-2484 | private method | function in `card-formal-gate.ts` |
| `formalAdmission` | 2519-2562 | private method | function in `card-formal-gate.ts` |
| `publishRuled` | 2431-2439 | private method | function in `card-formal-gate.ts` |
| `repairCanonical` | 2782-2831 | private method | function in `card-formal-gate.ts` |
| `formalReviewGate` | 2275-2349 | private method | function in `card-formal-gate.ts` |
| `FormalReviewer` | 54-55 | type alias | `card-formal-gate.ts` |

## Host
This card adds no host entry: every member its functions read is in the host on the base.

`FormalGateDeps` is new: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

## Aliases
- `inFlight` is imported as `inFlightOf` (rule F5): formalAdmission binds a local `inFlight`; the alias is in `card-formal-gate.ts`.

## Docs
The Module map sentence only.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/base-sync-review.test.ts`, `tests/scenarios/review-rule-ship.test.ts`, `tests/scenarios/t0-flow.test.ts`, `tests/scenarios/card-continue.test.ts`: the scenario tests that execute the most functions of this card, and one for each function the fault-point test does not reach, the moved top-level functions included. The suite executes every function of this card. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `allowanceName` | `tests/scenarios/base-sync-review.test.ts` |
| `formalPool` | `tests/scenarios/fault-points.test.ts` |
| `baseSyncDue` | `tests/scenarios/fault-points.test.ts` |
| `formalReviewerFor` | `tests/scenarios/base-sync-review.test.ts` |
| `formalReviewerNow` | `tests/scenarios/fault-points.test.ts` |
| `formalAdmission` | `tests/scenarios/fault-points.test.ts` |
| `publishRuled` | `tests/scenarios/review-rule-ship.test.ts` |
| `repairCanonical` | `tests/scenarios/fault-points.test.ts` |
| `formalReviewGate` | `tests/scenarios/fault-points.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-formal-gate.ts:allowanceName,formalPool,baseSyncDue,formalReviewerFor,formalReviewerNow,formalAdmission,publishRuled,repairCanonical,formalReviewGate --move-top src/loop/card-formal-gate.ts:FormalReviewer --new FormalGateDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/card-continue.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.
