---
id: T1-RUNNER-SPLIT-SHIP-RESULT
title: "The handling of a ship result moves unchanged to `src/loop/card-ship-result.ts`, and `CardRunner.applyShipResult` stays as a delegate"
status: merged
branch: T1-RUNNER-SPLIT-SHIP-RESULT
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-SHIP-RESULT
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-ship-result.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - .claude/skills/verify-card-run-writes/SKILL.md
  - changelog.d/T1-RUNNER-SPLIT-SHIP-RESULT.md
  - specs/tasks/T1-RUNNER-SPLIT-SHIP-RESULT.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-ship-result.ts:shipChangedLines,applyShipResult --move-top src/loop/card-ship-result.ts:hasConflictDiagnostic,reopenEpisode --new ShipResultDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/ci-wait-extend.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/journal-owed.test.ts tests/surface/templates.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-ship-result.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules F1 to F11 of `specs/card-runner-split.md`.
  - R2. The class `CardRunner` shall declare no method of section Manifest but `applyShipResult`, kept as a delegate of rule F3.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The candidate shall add no entry to the host.
  - R5. The declarations `hasConflictDiagnostic`, `reopenEpisode` shall move as section Manifest states, with `hasConflictDiagnostic`, `reopenEpisode` re-exported from `src/loop/card-runner.ts`.
  - R6. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R7. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-ship-result.ts` holds after this card.
  - R8. The coverage record of the verify skill shall name `applyShipResult` on a line for `src/loop/card-ship-result.ts`, keep `CardRunner.applyShipResult`, and hold no `CardRunner.` name of a method the class no longer declares.
  - R9. `changelog.d/T1-RUNNER-SPLIT-SHIP-RESULT.md` shall state in one line that the two functions that apply a ship result moved unchanged to `src/loop/card-ship-result.ts`.
  - R10. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-ship-result.ts` in `FAMILY`, the functions of section Manifest in `MOVED`, `applyShipResult` in `DELEGATES`, `src/loop/card-runner.ts` removed from `OVER_LIMIT`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 2 moved methods and the 2 moved declarations, with `applyShipResult` as a delegate. [R3] [R5] [dod arm 2]
  - 3. The 7 test files of section Tests pass, with no line of them changed. [R6] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R7 (reviewer-verified against the diff). [R7] [dod arm 1]
  - 6. The coverage-record test and `T0-VERIFY-SYNC-CMD` of `tests/surface/templates.test.ts` pass, and the record states R8 (reviewer-verified against the diff). [R8] [dod arm 3]
  - 7. The changelog fragment states R9 (reviewer-verified against the diff). [R9]
  - 8. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R10. [R10] [dod arm 4]
depends_on: [T1-RUNNER-SPLIT-CLOSURE]
budget: 1050
size_exception: "approved by the owner (asun28) in the session of 2026-12-10: the reply 'approve' to the planning session's report, which asked for the budgets of the ten move cards of plans/card-runner-split.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 495 and deleted 464 lines under src/. The budget 1050 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10. A split of this card would put a public method and its private helpers in two cards, with a half-moved group on main between them."
tdd: true
sweep: "Main c05c15a9, `src/loop/card-runner.ts` (4258 lines). The 2 methods of section Manifest hold 432 lines. Methods of the class on this card's candidate that call a moved one: ship. `git grep -n -E \"CardRunner\\.(shipChangedLines)\" -- docs .claude templates README.md CLAUDE.md REVIEW.md` gives no line. `aidlc cards impact T1-RUNNER-SPLIT-SHIP-RESULT` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-09. Cut and paste each method; do not retype it. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-SHIP-RESULT`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map); .claude/skills/verify-card-run-writes/SKILL.md (Coverage; the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-SHIP-RESULT

Plan `plans/card-runner-split.md`, move card 9 of 10 (M9). Spec `specs/card-runner-split.md`, section Rules of a move.

## Deliverable
The two functions that apply a ship result move out of the class `CardRunner` into `src/loop/card-ship-result.ts` as functions, with no token changed but the rewrites of rules F1 to F7. In the trial `src/loop/card-runner.ts` falls from 2187 to 1734 lines. That is within the 2000-line limit, so this card removes `src/loop/card-runner.ts` from `OVER_LIMIT` in the family test (rule A8).

After this card `src/loop/card-ship-result.ts` holds the handling of a ship result: merged, review block, CI wait and each failure.

## Manifest
Lines of `src/loop/card-runner.ts` at main c05c15a9.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `shipChangedLines` | 3330-3347 | private method | function in `card-ship-result.ts` |
| `applyShipResult` | 3349-3762 | public method | function in `card-ship-result.ts`; delegate in the class |
| `hasConflictDiagnostic` | 4227-4245 | exported function | `card-ship-result.ts`; re-exported from `card-runner.ts` |
| `reopenEpisode` | 4254-4258 | exported function | `card-ship-result.ts`; re-exported from `card-runner.ts` |

## Host
This card adds no host entry: every member its functions read is in the host on the base.

`ShipResultDeps` is new: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

Delegate: `applyShipResult`. It holds the one statement `return applyShipResult(this.host, <parameter names>);` and is not `async`.

`shipChangedLines` passes `deps.runner` on at base `:3341` (rule F7).

## Aliases
None.

## Docs
The Module map sentence only.
- Coverage record: `applyShipResult` on a line for `src/loop/card-ship-result.ts`, with `CardRunner.applyShipResult` kept on the line of `src/loop/card-runner.ts`.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/ci-wait-extend.test.ts`, `tests/scenarios/ship-replay-decision.test.ts`, `tests/scenarios/pre-existing.test.ts`, `tests/scenarios/journal-owed.test.ts`: the scenario tests that execute the most functions of this card, and one for each function the fault-point test does not reach, the moved top-level functions included. The suite executes every function of this card. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `shipChangedLines` | `tests/scenarios/ci-wait-extend.test.ts` |
| `applyShipResult` | `tests/scenarios/fault-points.test.ts` |
| `hasConflictDiagnostic` | `tests/scenarios/ci-wait-extend.test.ts` |
| `reopenEpisode` | `tests/scenarios/journal-owed.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-ship-result.ts:shipChangedLines,applyShipResult --move-top src/loop/card-ship-result.ts:hasConflictDiagnostic,reopenEpisode --new ShipResultDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/ci-wait-extend.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/journal-owed.test.ts tests/surface/templates.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.

## PR summary

### What
This change moves 2 methods of `CardRunner` and the 2 top-level functions `hasConflictDiagnostic` and `reopenEpisode` from `src/loop/card-runner.ts` to the new file `src/loop/card-ship-result.ts`. The methods turn a ship result into the next state, its records and its directive. `src/loop/card-runner.ts` falls from 2187 to 1734 lines.

### Why / Intent
This is move card M9 of 10 in `plans/card-runner-split.md`. It brings `src/loop/card-runner.ts` to 2000 lines or fewer, so the family test drops the file from `OVER_LIMIT`.

### How / Behaviour
Read `src/loop/card-ship-result.ts`, then the delegate `applyShipResult` in the class. Each method becomes a top-level function with the same body and comment. A function that reads a class member takes `deps: ShipResultDeps` first.
The host gains no entry. `src/loop/card-runner.ts` re-exports `hasConflictDiagnostic` and `reopenEpisode`.

### System impact
CLI/API/state compatibility: Not applicable: `src/loop/card-runner.ts` exports the same names. No command, record or configuration key changes.
Performance and resource lifetime: the new file adds 1 module at start. After `npm run build`, `npm run bench -- --json` reports these counts for each journey, base f57363d7 then candidate.
- `hook.pre-bash`: startFsCalls 150 to 151, modules 114 to 114.
- `hook.pre-edit`: startFsCalls 150 to 151, modules 114 to 114.
- `hook.prompt`: startFsCalls 150 to 151, modules 115 to 115.
- `hook.stop`: startFsCalls 150 to 151, modules 118 to 118.
- `hook.stop.200-goals`: startFsCalls 150 to 151, modules 118 to 118.
- `cli.start`: startFsCalls 150 to 151, modules 270 to 271.
Each count is within its ceiling plus slack; `npm run bench -- --check` exits 0.
Concurrency and locking: Not applicable: the moved code takes the same card-run and lease locks through the host.

### Security
Permissions and trust boundaries: Not applicable: no code path changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none added.
Dependency changes: Not applicable: none.

### Tests and review
The test changes are the `FAMILY`, `MOVED`, `DELEGATES` and `OVER_LIMIT` lists of `tests/surface/card-runner-family.test.ts`. Acceptance 1 of the family test fails on the base and passes on the candidate. `scripts/move-check.ts` exits 0 and lists the 2 moved methods, the 2 moved declarations and the delegate `applyShipResult`.
Failure cases: Not applicable: no new code path. The 7 test files of the card pass, `tests/scenarios/fault-points.test.ts` included.
Evidence and verification limits: the `dod_command` exits 0 in the worktree. The full suite runs in CI.

### Risk
Low: a relocation that the move check compares token by token with the base.
Failure and detection: a changed token fails the move check; a lost call or a wrong import fails the typecheck.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T1-RUNNER-SPLIT-SHIP-RESULT, goal g-20261210210942-2e3e78, plan `plans/card-runner-split.md`.

### Docs
`docs/ARCHITECTURE.md`, Module map, states what `src/loop/card-ship-result.ts` holds, and its 2000-line sentence states that no file is an exception. The coverage record of `.claude/skills/verify-card-run-writes/SKILL.md` names `applyShipResult` on a line for the new file and keeps `CardRunner.applyShipResult`. `changelog.d/T1-RUNNER-SPLIT-SHIP-RESULT.md` records the move.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/card-runner-family.test.ts` on the base f57363d7 with the candidate's test file (commit a758fbc9), then on the candidate. | Base: acceptance 1 fails with 1 A1, 5 A3 and 1 A8 problems. Candidate: passes. |
| 2 | The move check of the `dod_command` against origin/main f57363d7. | Exit 0. `moved: CardRunner.applyShipResult, CardRunner.shipChangedLines, hasConflictDiagnostic, reopenEpisode`; `changed: -`; `new: ShipResultDeps`; `delegates: CardRunner.applyShipResult`. |
| 3 | The 7 test files of section Tests, in the `dod_command`. | 214 of 214 pass; no line of them changed. |
| 4 | RED receipt: raw TAP in `.review/red-T1-RUNNER-SPLIT-SHIP-RESULT.tap` of the worktree. | `not ok 1`, exit 1, 7 problems. |
| 5 | `tests/surface/module-map.test.ts`, in `npm run typecheck`. | Passes. |
| 6 | The coverage-record test and `T0-VERIFY-SYNC-CMD` in `tests/surface/templates.test.ts`, in the `dod_command`. | Pass. The record names `applyShipResult` for `src/loop/card-ship-result.ts` and keeps `CardRunner.applyShipResult`. |
| 7 | `changelog.d/T1-RUNNER-SPLIT-SHIP-RESULT.md`. | One line, as R9 states. |
| 8 | `npm run build && npm run bench -- --check`, in the `dod_command`; `npm run bench -- --json` on the base and the candidate. | Exit 0; 6 journeys within their ceilings plus slack. `cli.start` 271 modules (base 270), 151 start fs calls (base 150). Section PR summary states every count. |
| DoD | The whole `dod_command` in the worktree. | Exit 0; the loop-run receipt is in the attempt record. |
| Size | `git diff --numstat origin/main`, the card file excluded. | 970 lines (502 added, 468 deleted); budget 1050. `src/loop/card-runner.ts`: 2187 to 1734 lines. |
| Guard sweep | `equivalent:` the card adds no guard. It moves code with no token changed but rules F1 to F7. | Not applicable. |
| Verify skill | `verify-card-run-writes`: `node --test tests/scenarios/fault-points.test.ts`, in the `dod_command`. | Passes. |
