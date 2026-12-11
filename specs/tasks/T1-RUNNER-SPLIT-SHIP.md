---
id: T1-RUNNER-SPLIT-SHIP
title: "The ship dispatch moves unchanged to `src/loop/card-ship.ts`, and `CardRunner.shipBindings` stays as a delegate"
status: merged
branch: T1-RUNNER-SPLIT-SHIP
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-SHIP
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-ship.ts
  - src/loop/card-host.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - .claude/skills/verify-card-run-writes/SKILL.md
  - changelog.d/T1-RUNNER-SPLIT-SHIP.md
  - specs/tasks/T1-RUNNER-SPLIT-SHIP.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-ship.ts:movedHead,ship,settleThrownShip,shipBindings,shipDrift --new ShipDeps --changed CardHost && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/ci-wait-resume.test.ts tests/surface/templates.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-ship.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules F1 to F11 of `specs/card-runner-split.md`.
  - R2. The class `CardRunner` shall declare no method of section Manifest but `shipBindings`, kept as a delegate of rule F3.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The host shall gain the 2 entries of section Host in the forms of rule F6, and no other entry.
  - R5. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R6. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-ship.ts` holds after this card.
  - R7. Each doc line of section Docs shall name the moved code where it is after this card.
  - R8. The coverage record of the verify skill shall name `ship` on a line for `src/loop/card-ship.ts` and hold no `CardRunner.` name of a method the class no longer declares.
  - R9. `changelog.d/T1-RUNNER-SPLIT-SHIP.md` shall state in one line that the five functions of the ship dispatch moved unchanged to `src/loop/card-ship.ts`.
  - R10. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-ship.ts` in `FAMILY`, the functions of section Manifest in `MOVED`, `shipBindings` in `DELEGATES`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 5 moved methods, with `shipBindings` as a delegate. [R3] [dod arm 2]
  - 3. The 6 test files of section Tests pass, with no line of them changed. [R5] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R6 and R7 (reviewer-verified against the diff). [R6] [R7] [dod arm 1]
  - 6. The coverage-record test and `T0-VERIFY-SYNC-CMD` of `tests/surface/templates.test.ts` pass, and the record states R8 (reviewer-verified against the diff). [R8] [dod arm 3]
  - 7. The changelog fragment states R9 (reviewer-verified against the diff). [R9]
  - 8. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R10. [R10] [dod arm 4]
depends_on: [T1-RUNNER-SPLIT-SHIP-RESULT]
budget: 650
size_exception: "approved by the owner (asun28) in the session of 2026-12-10: the reply 'approve' to the planning session's report, which asked for the budgets of the ten move cards of plans/card-runner-split.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 303 and deleted 272 lines under src/. The budget 650 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10."
tdd: true
sweep: "Main c05c15a9, `src/loop/card-runner.ts` (4258 lines). The 5 methods of section Manifest hold 258 lines. Methods of the class on this card's candidate that call a moved one: act. Doc lines that name the moved code: section Docs. `aidlc cards impact T1-RUNNER-SPLIT-SHIP` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-09. Cut and paste each method; do not retype it. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-SHIP`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map and the lines of section Docs); .claude/skills/verify-card-run-writes/SKILL.md (Coverage; the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-SHIP

Plan `plans/card-runner-split.md`, move card 10 of 10 (M10). Spec `specs/card-runner-split.md`, section Rules of a move.

## Deliverable
The five functions of the ship dispatch move out of the class `CardRunner` into `src/loop/card-ship.ts` as functions, with no token changed but the rewrites of rules F1 to F7. In the trial `src/loop/card-runner.ts` falls from 1734 to 1477 lines.

After this card `src/loop/card-ship.ts` holds the dispatch of a ship: the bindings, the drift check, the ship call and a thrown ship.

## Manifest
Lines of `src/loop/card-runner.ts` at main c05c15a9.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `movedHead` | 1865-1883 | private method | function in `card-ship.ts` |
| `ship` | 1885-2053 | private method | function in `card-ship.ts` |
| `settleThrownShip` | 2055-2079 | private method | function in `card-ship.ts` |
| `shipBindings` | 2081-2092 | public method | function in `card-ship.ts`; delegate in the class |
| `shipDrift` | 2094-2126 | private method | function in `card-ship.ts` |

## Host
Entries this card adds to the host literal and to `CardHost`, in this order after the base entries: `shipBindings` as an arrow that passes its parameters to `this.shipBindings`; `applyShipResult` as an arrow that passes its parameters to `this.applyShipResult`.

`ShipDeps` is new: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

Delegate: `shipBindings`. It holds the one statement `return shipBindings(this.host, <parameter names>);` and is not `async`.

`ship` calls `deps.shipBindings(...)` and `deps.applyShipResult(...)`: the host forwards each to the public method, so a subclass override still runs (rule F3).

## Aliases
No alias in `card-ship.ts`. On the base `shipBindings` calls `reviewPolicy` under the alias `reviewPolicyOf`, which `card-runner.ts` holds since card T1-RUNNER-SPLIT-COMMON-HOST. No function of `card-ship.ts` binds the name `reviewPolicy`, so the moved call is spelled `reviewPolicy(deps, ...)` with a plain import (rule F5). `card-runner.ts` then has no use of `reviewPolicyOf` and drops that import. The move check reads both spellings as one call.

## Docs
- `docs/ARCHITECTURE.md:256` names `CardRunner.ship`: it becomes `ship` of `src/loop/card-ship.ts`.
- Coverage record: `CardRunner.ship` leaves the line of `src/loop/card-runner.ts` and `ship` goes on a line for `src/loop/card-ship.ts`.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/ship-throw.test.ts`, `tests/scenarios/op-clock.test.ts`, `tests/scenarios/ci-wait-resume.test.ts`: the scenario tests that execute the most functions of this card, and one for each function the fault-point test does not reach, the moved top-level functions included. The suite executes every function of this card. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `movedHead` | `tests/scenarios/fault-points.test.ts` |
| `ship` | `tests/scenarios/fault-points.test.ts` |
| `settleThrownShip` | `tests/scenarios/ship-throw.test.ts` |
| `shipBindings` | `tests/scenarios/fault-points.test.ts` |
| `shipDrift` | `tests/scenarios/fault-points.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-ship.ts:movedHead,ship,settleThrownShip,shipBindings,shipDrift --new ShipDeps --changed CardHost && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/ci-wait-resume.test.ts tests/surface/templates.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.
