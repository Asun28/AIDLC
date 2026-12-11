---
id: T1-RUNNER-SPLIT-PRE-SELECT
title: "The pre-review reviewer selection and admission move unchanged to `src/loop/card-pre-review.ts`"
status: merged
branch: T1-RUNNER-SPLIT-PRE-SELECT
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-PRE-SELECT
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-pre-review.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T1-RUNNER-SPLIT-PRE-SELECT.md
  - specs/tasks/T1-RUNNER-SPLIT-PRE-SELECT.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-pre-review.ts:preReviewerNow,preReviewAdmission --new PreReviewDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/base-sync-committed.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-pre-review.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules F1 to F11 of `specs/card-runner-split.md`.
  - R2. The class `CardRunner` shall declare none of the methods of section Manifest.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The candidate shall add no entry to the host.
  - R5. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R6. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-pre-review.ts` holds after this card.
  - R7. `changelog.d/T1-RUNNER-SPLIT-PRE-SELECT.md` shall state in one line that the pre-review (R2) reviewer selection and admission moved unchanged to `src/loop/card-pre-review.ts`.
  - R8. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-pre-review.ts` in `FAMILY`, the functions of section Manifest in `MOVED`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 2 moved methods. [R3] [dod arm 2]
  - 3. The 4 test files of section Tests pass, with no line of them changed. [R5] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R6 (reviewer-verified against the diff). [R6] [dod arm 1]
  - 6. The changelog fragment states R7 (reviewer-verified against the diff). [R7]
  - 7. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R8. [R8] [dod arm 4]
depends_on: [T1-RUNNER-SPLIT-COMMON-HOST]
budget: 180
size_exception: "approved by the owner (asun28) in the session of 2026-12-10: the reply 'approve' to the planning session's report, which asked for the budgets of the ten move cards of plans/card-runner-split.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 69 and deleted 57 lines under src/. The budget 180 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10."
tdd: true
sweep: "Main c05c15a9, `src/loop/card-runner.ts` (4258 lines). The 2 methods of section Manifest hold 50 lines. Methods of the class on this card's candidate that call a moved one: preReview, preReviewGate. `git grep -n -E \"CardRunner\\.(preReviewerNow|preReviewAdmission)\" -- docs .claude templates README.md CLAUDE.md REVIEW.md` gives no line. `aidlc cards impact T1-RUNNER-SPLIT-PRE-SELECT` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-09. Cut and paste each method; do not retype it. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-PRE-SELECT`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map); .claude/skills/verify-card-run-writes/SKILL.md (the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-PRE-SELECT

Plan `plans/card-runner-split.md`, move card 3 of 10 (M3). Spec `specs/card-runner-split.md`, section Rules of a move.

## Deliverable
The pre-review (R2) reviewer selection and admission move out of the class `CardRunner` into `src/loop/card-pre-review.ts` as functions, with no token changed but the rewrites of rules F1 to F7. In the trial `src/loop/card-runner.ts` falls from 3892 to 3841 lines.

After this card `src/loop/card-pre-review.ts` holds the pre-review (R2) stage of a card run.

## Manifest
Lines of `src/loop/card-runner.ts` at main c05c15a9.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `preReviewerNow` | 3097-3120 | private method | function in `card-pre-review.ts` |
| `preReviewAdmission` | 3132-3157 | private method | function in `card-pre-review.ts` |

## Host
This card adds no host entry: every member its functions read is in the host on the base.

`PreReviewDeps` is new: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

## Aliases
- `inFlight` is imported as `inFlightOf` (rule F5): preReviewAdmission binds a local `inFlight`; the alias is in `card-pre-review.ts`.

## Docs
The Module map sentence only.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/r2-billing-hold.test.ts`, `tests/scenarios/base-sync-committed.test.ts`: the scenario tests that execute the most functions of this card, and one for each function the fault-point test does not reach, the moved top-level functions included. The suite executes every function of this card. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `preReviewerNow` | `tests/scenarios/fault-points.test.ts` |
| `preReviewAdmission` | `tests/scenarios/fault-points.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-pre-review.ts:preReviewerNow,preReviewAdmission --new PreReviewDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/base-sync-committed.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.
