---
id: T1-RUNNER-SPLIT-CLOSURE
title: "CI reconcile, close, adopt merge and the closure records move unchanged to `src/loop/card-closure.ts`, and three public methods stay as delegates"
status: merged
branch: T1-RUNNER-SPLIT-CLOSURE
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-CLOSURE
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-closure.ts
  - src/loop/card-host.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - .claude/skills/verify-card-run-writes/SKILL.md
  - docs/REQUIREMENTS-TRACEABILITY.md
  - tests/surface/removed-surface.test.ts
  - changelog.d/T1-RUNNER-SPLIT-CLOSURE.md
  - specs/tasks/T1-RUNNER-SPLIT-CLOSURE.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-closure.ts:ciReconcile,close,adoptMerge,markClosure,recordClosure,writeClosure,writeFollowups,recordFollowups,checkRetained,reclaimWorktree,writeMergedStatus --move-top src/loop/card-closure.ts:FOLLOWUP_LABEL --new ClosureDeps --changed CardHost && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/goal-close-stages.test.ts tests/scenarios/review-requeue-deadline.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/followup-issue.test.ts tests/surface/templates.test.ts tests/surface/removed-surface.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-closure.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules F1 to F11 of `specs/card-runner-split.md`.
  - R2. The class `CardRunner` shall declare no method of section Manifest but `ciReconcile`, `adoptMerge`, `markClosure`, kept as delegates of rule F3.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The host shall gain the 3 entries of section Host in the forms of rule F6, and no other entry.
  - R5. The declaration `FOLLOWUP_LABEL` shall move as section Manifest states.
  - R6. The tests of section Tests shall pass on the candidate with no line of them changed but the pinned traceability row of `tests/surface/removed-surface.test.ts`.
  - R7. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-closure.ts` holds after this card.
  - R8. Each doc line of section Docs shall name the moved code where it is after this card.
  - R9. The coverage record of the verify skill shall name `markClosure`, `recordFollowups`, `writeFollowups`, `writeClosure` on a line for `src/loop/card-closure.ts`, keep `CardRunner.markClosure`, and hold no `CardRunner.` name of a method the class no longer declares.
  - R10. `changelog.d/T1-RUNNER-SPLIT-CLOSURE.md` shall state in one line that CI reconcile, close, adopt merge and the closure records moved unchanged to `src/loop/card-closure.ts`.
  - R11. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-closure.ts` in `FAMILY`, the functions of section Manifest in `MOVED`, `ciReconcile`, `adoptMerge`, `markClosure` in `DELEGATES`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 11 moved methods and the 1 moved declaration, with `ciReconcile`, `adoptMerge`, `markClosure` as delegates. [R3] [R5] [dod arm 2]
  - 3. The 9 test files of section Tests pass, with no line of them changed but the pinned row of `tests/surface/removed-surface.test.ts`. [R6] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R7 and R8 (reviewer-verified against the diff). [R7] [R8] [dod arm 1]
  - 6. The coverage-record test and `T0-VERIFY-SYNC-CMD` of `tests/surface/templates.test.ts` pass, and the record states R9 (reviewer-verified against the diff). [R9] [dod arm 3]
  - 7. The changelog fragment states R10 (reviewer-verified against the diff). [R10]
  - 8. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R11. [R11] [dod arm 4]
depends_on: [T1-RUNNER-SPLIT-FORMAL-RUN]
budget: 1020
size_exception: "approved by the owner (asun28) in the session of 2026-12-10: the reply 'approve' to the planning session's report, which asked for the budgets of the ten move cards of plans/card-runner-split.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 486 and deleted 440 lines under src/. The budget 1020 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10. A split of this card would put a public method and its private helpers in two cards, with a half-moved group on main between them."
tdd: true
sweep: "Main c05c15a9, `src/loop/card-runner.ts` (4258 lines). The 11 methods of section Manifest hold 423 lines. Methods of the class on this card's candidate that call a moved one: act, applyShipResult. Doc lines that name the moved code: section Docs. `aidlc cards impact T1-RUNNER-SPLIT-CLOSURE` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts` and the pinned row of `tests/surface/removed-surface.test.ts`"
hygiene: "Lessons checked 2026-12-09. Cut and paste each method; do not retype it. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-CLOSURE`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map and the lines of section Docs); .claude/skills/verify-card-run-writes/SKILL.md (Coverage; the sync commit, at CLOSE); docs/REQUIREMENTS-TRACEABILITY.md (rows R25-R27 and Q7)"
---

# T1-RUNNER-SPLIT-CLOSURE

Plan `plans/card-runner-split.md`, move card 8 of 10 (M8). Spec `specs/card-runner-split.md`, section Rules of a move.

## Deliverable
CI reconcile, close, adopt merge and the closure records move out of the class `CardRunner` into `src/loop/card-closure.ts` as functions, with no token changed but the rewrites of rules F1 to F7. In the trial `src/loop/card-runner.ts` falls from 2608 to 2187 lines.

After this card `src/loop/card-closure.ts` holds CI reconcile, close, adopt merge and the closure records of a card run.

## Manifest
Lines of `src/loop/card-runner.ts` at main c05c15a9.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `ciReconcile` | 3764-3783 | public method | function in `card-closure.ts`; delegate in the class |
| `close` | 3785-3837 | private method | function in `card-closure.ts` |
| `adoptMerge` | 3839-3920 | public method | function in `card-closure.ts`; delegate in the class |
| `markClosure` | 3922-3964 | public method | function in `card-closure.ts`; delegate in the class |
| `recordClosure` | 3966-4023 | private method | function in `card-closure.ts` |
| `writeClosure` | 4025-4050 | private method | function in `card-closure.ts` |
| `writeFollowups` | 4052-4072 | private method | function in `card-closure.ts` |
| `recordFollowups` | 4074-4140 | private method | function in `card-closure.ts` |
| `checkRetained` | 4142-4163 | private method | function in `card-closure.ts` |
| `reclaimWorktree` | 4165-4187 | private method | function in `card-closure.ts` |
| `writeMergedStatus` | 4189-4196 | private method | function in `card-closure.ts` |
| `FOLLOWUP_LABEL` | 295-296 | const | `card-closure.ts` |

## Host
Entries this card adds to the host literal and to `CardHost`, in this order after the base entries: `paths: this.paths`; `ops: this.ops`; `gh: this.gh`.

`ClosureDeps` is new: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

Delegates: `ciReconcile`, `adoptMerge`, `markClosure`. Each holds the one statement `return <name>(this.host, <parameter names>);` and is not `async`.

## Aliases
None.

## Docs
- `docs/ARCHITECTURE.md:165` names `CardRunner.recordFollowups`: it becomes the function of `src/loop/card-closure.ts`.
- the row R25-R27 of `docs/REQUIREMENTS-TRACEABILITY.md` names `src/loop/card-runner.ts` (`close`, `markClosure`, `recordFollowups`) and the row Q7 names `src/loop/card-runner.ts` (`ciReconcile`): each names `src/loop/card-closure.ts` with the same functions; `tests/surface/removed-surface.test.ts:102` pins the first row and changes with it.
- Coverage record: `markClosure` on a line for `src/loop/card-closure.ts`, with `CardRunner.markClosure` kept on the line of `src/loop/card-runner.ts`; `CardRunner.recordFollowups` leaves the line of `src/loop/card-runner.ts` and `recordFollowups` goes on a line for `src/loop/card-closure.ts`; `CardRunner.writeFollowups` leaves the line of `src/loop/card-runner.ts` and `writeFollowups` goes on a line for `src/loop/card-closure.ts`; `CardRunner.writeClosure` leaves the line of `src/loop/card-runner.ts` and `writeClosure` goes on a line for `src/loop/card-closure.ts`.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/goal-close-stages.test.ts`, `tests/scenarios/review-requeue-deadline.test.ts`, `tests/scenarios/adopt-merge.test.ts`, `tests/scenarios/two-windows.test.ts`, `tests/scenarios/followup-issue.test.ts`: the scenario tests that execute the most functions of this card, and one for each function the fault-point test does not reach, the moved top-level functions included. The suite executes every function of this card. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `ciReconcile` | `tests/scenarios/review-requeue-deadline.test.ts` |
| `close` | `tests/scenarios/fault-points.test.ts` |
| `adoptMerge` | `tests/scenarios/adopt-merge.test.ts` |
| `markClosure` | `tests/scenarios/fault-points.test.ts` |
| `recordClosure` | `tests/scenarios/goal-close-stages.test.ts` |
| `writeClosure` | `tests/scenarios/fault-points.test.ts` |
| `writeFollowups` | `tests/scenarios/fault-points.test.ts` |
| `recordFollowups` | `tests/scenarios/fault-points.test.ts` |
| `checkRetained` | `tests/scenarios/goal-close-stages.test.ts` |
| `reclaimWorktree` | `tests/scenarios/goal-close-stages.test.ts` |
| `writeMergedStatus` | `tests/scenarios/goal-close-stages.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-closure.ts:ciReconcile,close,adoptMerge,markClosure,recordClosure,writeClosure,writeFollowups,recordFollowups,checkRetained,reclaimWorktree,writeMergedStatus --move-top src/loop/card-closure.ts:FOLLOWUP_LABEL --new ClosureDeps --changed CardHost && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/goal-close-stages.test.ts tests/scenarios/review-requeue-deadline.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/followup-issue.test.ts tests/surface/templates.test.ts tests/surface/removed-surface.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; the behavioural tests pass on both with no line changed, and `tests/surface/removed-surface.test.ts` passes on each side with the traceability row of that side.

## PR summary

### What
This change moves 11 methods of `CardRunner` and the declaration `FOLLOWUP_LABEL` from `src/loop/card-runner.ts` to the new file `src/loop/card-closure.ts`. The methods do the CI rerun reconciliation, the close step, the merge adoption and the closure records. `src/loop/card-runner.ts` falls from 2608 to 2187 lines.

### Why / Intent
This is move card M8 of 10 in `plans/card-runner-split.md`. The split brings `src/loop/card-runner.ts` to 2000 lines or fewer.

### How / Behaviour
Read `src/loop/card-closure.ts`, then the delegates `ciReconcile`, `adoptMerge`, `markClosure` and the host literal in the constructor. Each method becomes a top-level function with the same body and comment. A function that reads a class member takes `deps: ClosureDeps` first.
The host gains `paths`, `ops` and `gh`. The class calls `close` directly in `act` and in `applyShipResult`.

### System impact
CLI/API/state compatibility: Not applicable: `src/loop/card-runner.ts` exports the same names. No command, record or configuration key changes.
Performance and resource lifetime: the new file adds 1 module at start. After `npm run build`, `npm run bench -- --json` reports these counts for each journey, base a0fbfa9b then candidate.
- `hook.pre-bash`: startFsCalls 149 to 150, modules 114 to 114.
- `hook.pre-edit`: startFsCalls 149 to 150, modules 114 to 114.
- `hook.prompt`: startFsCalls 149 to 150, modules 115 to 115.
- `hook.stop`: startFsCalls 149 to 150, modules 118 to 118.
- `hook.stop.200-goals`: startFsCalls 149 to 150, modules 118 to 118.
- `cli.start`: startFsCalls 149 to 150, modules 269 to 270.
Each count is within its ceiling plus slack; `npm run bench -- --check` exits 0.
Concurrency and locking: Not applicable: the moved code takes the same card-run and lease locks through the host.

### Security
Permissions and trust boundaries: Not applicable: no code path changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none added.
Dependency changes: Not applicable: none.

### Tests and review
The test changes are the `FAMILY`, `MOVED` and `DELEGATES` lists of `tests/surface/card-runner-family.test.ts` and the pinned traceability row of `tests/surface/removed-surface.test.ts`. Acceptance 1 of the family test fails on the base and passes on the candidate. `scripts/move-check.ts` exits 0 and lists the 11 moved methods, `FOLLOWUP_LABEL` and the 3 delegates.
Failure cases: Not applicable: no new code path. The 9 test files of the card pass, `tests/scenarios/fault-points.test.ts` included.
Evidence and verification limits: the `dod_command` exits 0 in the worktree. The full suite runs in CI.

### Risk
Low: a relocation that the move check compares token by token with the base.
Failure and detection: a changed token fails the move check; a lost call or a wrong import fails the typecheck.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T1-RUNNER-SPLIT-CLOSURE, goal g-20261210202932-738422, plan `plans/card-runner-split.md`.

### Docs
`docs/ARCHITECTURE.md`, Module map, states what `src/loop/card-closure.ts` holds, and the CLOSE paragraph names `recordFollowups` of that file. Rows R25-R27 and Q7 of `docs/REQUIREMENTS-TRACEABILITY.md` name `src/loop/card-closure.ts`. The coverage record of `.claude/skills/verify-card-run-writes/SKILL.md` names the 4 covered functions on a line for the new file and keeps `CardRunner.markClosure`. `changelog.d/T1-RUNNER-SPLIT-CLOSURE.md` records the move.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/card-runner-family.test.ts` on the base a0fbfa9b with the candidate's test file (commit 2d9ff71f), then on the candidate. | Base: acceptance 1 fails with 1 A1 and 19 A3 problems. Candidate: 190 of 190 pass. |
| 2 | The move check of the `dod_command` against origin/main a0fbfa9b. | Exit 0. `moved:` the 11 methods `CardRunner.adoptMerge` to `CardRunner.writeMergedStatus`, and `FOLLOWUP_LABEL`; `changed: CardHost`; `new: ClosureDeps`; `delegates: CardRunner.adoptMerge, CardRunner.ciReconcile, CardRunner.markClosure`. |
| 3 | The 9 test files of section Tests, in the `dod_command`. | All pass; no line of them changed but the pinned R25-R27 row of `tests/surface/removed-surface.test.ts`. |
| 4 | RED receipt: raw TAP in `.review/T1-RUNNER-SPLIT-CLOSURE.red.tap` of the worktree. | `not ok 1`, exit 1, 20 problems. |
| 5 | `tests/surface/module-map.test.ts`. | Passes. `docs/ARCHITECTURE.md`, Module map, states what `card-closure.ts` holds; line 165 names `recordFollowups` of `card-closure.ts`. |
| 6 | The coverage-record test and `T0-VERIFY-SYNC-CMD` in `tests/surface/templates.test.ts`, in the `dod_command`. | Pass. The record names `markClosure`, `recordFollowups`, `writeFollowups`, `writeClosure` for `src/loop/card-closure.ts` and keeps `CardRunner.markClosure`. |
| 7 | `changelog.d/T1-RUNNER-SPLIT-CLOSURE.md`. | One line, as R10 states. |
| 8 | `npm run build && npm run bench -- --check`, in the `dod_command`; `npm run bench -- --json` on the base and the candidate. | Exit 0; 6 journeys within their ceilings plus slack. `cli.start` 270 modules (base 269), 150 start fs calls (base 149). Section PR summary states every count. |
| DoD | The whole `dod_command` in the worktree. | Exit 0; the loop-run receipt is in the attempt record. |
| Size | `git diff --numstat origin/main`, the card file excluded. | 945 lines (497 added, 448 deleted); budget 1020. `src/loop/card-runner.ts`: 2608 to 2187 lines. |
| Guard sweep | `equivalent:` the card adds no guard. It moves code with no token changed but rules F1 to F7. | Not applicable. |
| Verify skill | `verify-card-run-writes`: `node --test tests/scenarios/fault-points.test.ts`, in the `dod_command`. | Passes. |
