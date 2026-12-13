---
id: T1-RUNNER-SPLIT-ATTEMPT
title: "The record of an attempt and the withdrawal of a candidate move unchanged to `src/loop/card-attempt.ts`, and two public methods stay as delegates"
status: merged
branch: T1-RUNNER-SPLIT-ATTEMPT
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-ATTEMPT
plan_ref: plans/card-runner-split-2.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-attempt.ts
  - src/loop/card-host.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - docs/REQUIREMENTS-TRACEABILITY.md
  - .claude/skills/verify-card-run-writes/SKILL.md
  - changelog.d/T1-RUNNER-SPLIT-ATTEMPT.md
  - specs/tasks/T1-RUNNER-SPLIT-ATTEMPT.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-attempt.ts:recordAttempt,withdrawCandidate,withdrawalRefusal --move-top src/loop/card-attempt.ts:clearsPendingRepair --new AttemptDeps --changed CardHost && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/dod-record.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/success-candidate.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-attempt.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules of a move of `specs/card-runner-split-2.md`.
  - R2. The class `CardRunner` shall declare no method of section Manifest but `recordAttempt`, `withdrawCandidate`, kept as delegates of rule F3.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The host shall gain the entry of section Host in the form of rule F6, and no other entry.
  - R5. The declaration `clearsPendingRepair` shall move as section Manifest states, re-exported from `src/loop/card-runner.ts`.
  - R6. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R7. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-attempt.ts` holds after this card.
  - R8. Each row of section Docs shall name the moved code where it is after this card.
  - R9. The coverage record of the verify skill shall name `recordAttempt` on a line for `src/loop/card-attempt.ts` and keep `CardRunner.recordAttempt`.
  - R10. `changelog.d/T1-RUNNER-SPLIT-ATTEMPT.md` shall state in one line that the three functions of the attempt record and of the candidate withdrawal moved unchanged to `src/loop/card-attempt.ts`.
  - R11. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-attempt.ts` in `FAMILY`, the functions of section Manifest in `MOVED`, `recordAttempt`, `withdrawCandidate` in `DELEGATES`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 3 moved methods and the 1 moved declaration, with `recordAttempt`, `withdrawCandidate` as delegates. [R3] [R5] [dod arm 2]
  - 3. The 9 test files of section Tests pass, with no line of them changed. [R6] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R7 and R8 (reviewer-verified against the diff). [R7] [R8] [dod arm 1]
  - 6. The coverage-record test and `T0-VERIFY-SYNC-CMD` of `tests/surface/templates.test.ts` pass, and the record states R9 (reviewer-verified against the diff). [R9] [dod arm 3]
  - 7. `tests/surface/changelog-fragments.test.ts` passes, and the changelog fragment states R10 (reviewer-verified against the diff). [R10] [dod arm 3]
  - 8. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R11. [R11] [dod arm 4]
depends_on: [T1-RUNNER-SPLIT-ASSESS]
budget: 420
size_exception: "approved by the owner (asun28) in the session of 2026-12-11: the answer 'Approve all four' to the question on the budgets of the four move cards of plans/card-runner-split-2.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 197 and deleted 162 lines under src/. The budget 420 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10. A split of this card would put a public method and its private helpers in two cards, with a half-moved group on main between them."
tdd: true
sweep: "Main cb84c5e4, `src/loop/card-runner.ts` (1480 lines). The 3 methods of section Manifest hold 151 lines, and the 1 declaration 6. Methods of the class on this card's candidate that call a moved one: none. Doc lines that name the moved code: section Docs. `aidlc cards impact T1-RUNNER-SPLIT-ATTEMPT` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-11; the lessons of 2026-12-10 on move cards apply. Cut each method by script from its JSDoc to its closing brace; do not retype it. Compare the new file with the planner's trial file. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Write the PR summary before the first R3. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-ATTEMPT`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map); docs/REQUIREMENTS-TRACEABILITY.md (section Docs); .claude/skills/verify-card-run-writes/SKILL.md (Coverage; the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-ATTEMPT

Plan `plans/card-runner-split-2.md`, move card 3 of 4 (N3). Spec `specs/card-runner-split-2.md`, section Rules of a move.

## Deliverable
The three functions of the attempt record and of the candidate withdrawal move out of the class `CardRunner` into `src/loop/card-attempt.ts` as functions, with no token changed but the rewrites of rules F1 to F7, F5a and F12. In the trial `src/loop/card-runner.ts` falls from 995 to 846 lines.

After this card `src/loop/card-attempt.ts` holds the attempt commands of a card run: the record of an attempt outcome, with the DoD and RED receipts of a success, and the author's withdrawal of a candidate.

## Manifest
Lines of `src/loop/card-runner.ts` at main cb84c5e4.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `recordAttempt` | 1266-1370 | public method | function in `card-attempt.ts`; delegate in the class |
| `withdrawCandidate` | 1372-1398 | public method | function in `card-attempt.ts`; delegate in the class |
| `withdrawalRefusal` | 1400-1418 | private method | function in `card-attempt.ts` |
| `clearsPendingRepair` | 1475-1480 | exported function | `card-attempt.ts`; re-exported from `card-runner.ts` |

## Host
The entry this card adds to the host literal and to `CardHost`, after the base entries: `loopDod` as an arrow that passes its parameters to `this.loopDod`.

`AttemptDeps` is new: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

Delegates: `recordAttempt`, `withdrawCandidate`. Each holds the one statement `return <name>(this.host, <parameter names>);` and is not `async`.

`card-attempt.ts` exports `recordAttempt` and `withdrawCandidate`, which another file of the family calls after this card, and no other function of section Manifest (rule F1).

`loopDod` stays a private method of the class: it reads `dodTimeoutMs`, which rule A4 keeps out of the host. `recordAttempt` calls `deps.loopDod(...)`. `CardHost` gains the method, and `card-host.ts` gains the type import of `LoopDod`.

## Aliases
`card-attempt.ts` imports `inFlight` under its plain name: no declaration below its top level binds that name (rule F5a). `card-runner.ts` then has no call of `inFlightOf` and drops that import. The move check reads both spellings as one call.

## Docs
- The row MA2 of `docs/REQUIREMENTS-TRACEABILITY.md` names `src/loop/card-runner.ts` (`build`, `recordAttempt`): it names `src/loop/card-runner.ts` (`build`), `src/loop/card-attempt.ts` (`recordAttempt`).
- The row R17-R19 names `src/loop/card-runner.ts`, `src/loop/card-assess.ts` (RED receipt, `tdd` flag): it names `src/loop/card-attempt.ts` after them, since `recordAttempt` requires and records the RED receipt.
- Coverage record: `recordAttempt` goes on a new line for `src/loop/card-attempt.ts`, and `CardRunner.recordAttempt` stays on the line of `src/loop/card-runner.ts`, since the class keeps the delegate.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/candidate-withdraw.test.ts`, `tests/scenarios/dod-record.test.ts`, `tests/scenarios/dod-receipt-required.test.ts`, `tests/scenarios/dirty-success.test.ts`, `tests/scenarios/success-candidate.test.ts`, `tests/surface/templates.test.ts`: the tests that execute the functions of this card that the fault-point test does not reach, and those of the commands this card moves. `tests/surface/changelog-fragments.test.ts` checks the changelog fragment. Fresh V8 coverage on main cb84c5e4 shows the test of each row. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `recordAttempt` | `tests/scenarios/fault-points.test.ts` |
| `withdrawCandidate` | `tests/scenarios/candidate-withdraw.test.ts` |
| `withdrawalRefusal` | `tests/scenarios/candidate-withdraw.test.ts` |
| `clearsPendingRepair` | `tests/scenarios/fault-points.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-attempt.ts:recordAttempt,withdrawCandidate,withdrawalRefusal --move-top src/loop/card-attempt.ts:clearsPendingRepair --new AttemptDeps --changed CardHost && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/dod-record.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/success-candidate.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.

## PR summary

### What
This change moves 3 methods of `CardRunner` from `src/loop/card-runner.ts` to the new file `src/loop/card-attempt.ts`. It also moves the function `clearsPendingRepair`, which `card-runner.ts` re-exports. `src/loop/card-runner.ts` falls from 995 to 846 lines.

### Why / Intent
This is move card N3, the third of 4 in `plans/card-runner-split-2.md`. The owner approved its budget of 420 lines on 2026-12-11. The class file is too large for one read; this move puts the attempt commands of a card run in their own file.

### How / Behaviour
Read `src/loop/card-attempt.ts`, then the two delegates and the host entry in `src/loop/card-runner.ts`. Each method becomes a top-level function with the same body and comment. Each function that reads a class member takes `deps: AttemptDeps` first.
The host gains `loopDod`, an arrow to the private method, and `CardHost` declares it. `loopDod` stays in the class, since it reads `dodTimeoutMs`.
`recordAttempt` and `withdrawCandidate` stay in the class as delegates. `card-attempt.ts` imports `inFlight` under its plain name, so `card-runner.ts` drops the import `inFlightOf`.

### System impact
CLI/API/state compatibility: Not applicable: `src/loop/card-runner.ts` exports the same names. No command, record or configuration key changes.
Performance and resource lifetime: the new file adds 1 module at start. After `npm run build`, `npm run bench -- --json` reports these counts for each journey, base cec616ff then candidate.
- `hook.pre-bash`: startFsCalls 155 to 156, modules 114 to 114.
- `hook.pre-edit`: startFsCalls 155 to 156, modules 114 to 114.
- `hook.prompt`: startFsCalls 155 to 156, modules 115 to 115.
- `hook.stop`: startFsCalls 155 to 156, modules 118 to 118.
- `hook.stop.200-goals`: startFsCalls 155 to 156, modules 118 to 118.
- `cli.start`: startFsCalls 155 to 156, modules 274 to 275.
Each count is within its ceiling plus slack; `npm run bench -- --check` exits 0.
Concurrency and locking: Not applicable: the moved code takes the same card-run lock and lease fence through the host.

### Security
Permissions and trust boundaries: Not applicable: no code path changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none added.
Dependency changes: Not applicable: none.

### Tests and review
The test change is the `FAMILY`, `MOVED` and `DELEGATES` lists of `tests/surface/card-runner-family.test.ts`. Acceptance 1 of the family test fails on the base and passes on the candidate. `scripts/move-check.ts` exits 0 and lists the 3 moved methods, the 1 moved declaration and the 2 delegates.
Failure cases: Not applicable: no new code path. The 9 test files of the card pass, `tests/scenarios/fault-points.test.ts` included.
Evidence and verification limits: the `dod_command` exits 0 in the worktree on Windows. The full suite runs in CI.

### Risk
Low: a relocation that the move check compares token by token with the base.
Failure and detection: a changed token fails the move check; a lost call or a wrong import fails the typecheck.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T1-RUNNER-SPLIT-ATTEMPT, goal g-20261213033543-526ba0, plan `plans/card-runner-split-2.md`.

### Docs
`docs/ARCHITECTURE.md`, Module map, states what `src/loop/card-attempt.ts` holds. The rows MA2 and R17-R19 of `docs/REQUIREMENTS-TRACEABILITY.md` name `src/loop/card-attempt.ts`. The verify skill names `recordAttempt` on a line for `src/loop/card-attempt.ts`. `changelog.d/T1-RUNNER-SPLIT-ATTEMPT.md` records the move.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/card-runner-family.test.ts` on the base cec616ff with the candidate's test file (commit 98852ca5), then on the candidate in `npm run typecheck`. | Base: acceptance 1 fails with 1 A1 and 5 A3 problems. Candidate: passes. |
| 2 | The move check of the `dod_command` against origin/main cec616ff. | Exit 0. `moved:` `CardRunner.recordAttempt`, `CardRunner.withdrawCandidate`, `CardRunner.withdrawalRefusal`, `clearsPendingRepair`; `changed: CardHost`; `new: AttemptDeps`; `delegates:` `CardRunner.recordAttempt`, `CardRunner.withdrawCandidate`. |
| 3 | The 9 test files of section Tests, in the `dod_command`. | All pass; no line of them changed. |
| 4 | RED receipt: raw TAP in `.review/red-T1-RUNNER-SPLIT-ATTEMPT.tap` of the worktree. | `not ok 1`, exit 1, 196 tests, 195 pass, 1 fail. |
| 5 | `tests/surface/module-map.test.ts`, in `npm run typecheck`. | Passes. The Module map states what `card-attempt.ts` holds; the rows MA2 and R17-R19 name it. |
| 6 | The `T1-VERIFY-SKILL` and `T0-VERIFY-SYNC-CMD` tests of `tests/surface/templates.test.ts`, in the `dod_command`. | Pass. The coverage record names `recordAttempt` on a line for `src/loop/card-attempt.ts` and keeps `CardRunner.recordAttempt`. |
| 7 | `tests/surface/changelog-fragments.test.ts`, in the `dod_command`. | Passes. `changelog.d/T1-RUNNER-SPLIT-ATTEMPT.md` is one line, as R10 states. |
| 8 | `npm run build && npm run bench -- --check`, in the `dod_command`; `npm run bench -- --json` on the base and the candidate. | Exit 0; 6 journeys within their ceilings plus slack. Section PR summary states every count. |
| DoD | The whole `dod_command` in the worktree. | See the loop-run receipt in the attempt record. |
| Size | `git diff --numstat origin/main`, the card file excluded. | 388 lines (213 added, 175 deleted); budget 420. `src/loop/card-runner.ts`: 995 to 846 lines. |
| Byte check | `git apply` of the planner's trial patch of step N3 (`step-N3.patch`, rehearsal R5); the family test part in the RED commit, the rest after. | Applied with no conflict; `card-attempt.ts`, `card-host.ts` and `card-runner.ts` equal the trial files. |
| Skill cap | `verify-card-run-writes/SKILL.md` is at most 8000 bytes (acceptance 1 of `T1-VERIFY-SKILL`). | The trial line took the file from 7996 to 8042 bytes. Eight wording cuts with no fact changed bring it to 7999. The Coverage sentence that `tests/surface/agent-text-audit.test.ts` pins keeps "the runner's write wrappers": CI of the first candidate (PR 1065, job `check (ubuntu-latest, 22)`) failed acceptance 2 of that test on the cut. |
| Guard sweep | `equivalent:` the card adds no guard. It moves code with no token changed but rules F1 to F7, F5a and F12. | Not applicable. |
| Repair 1 | `node --test tests/surface/agent-text-audit.test.ts tests/surface/templates.test.ts`: the three test files that read the verify skill, with `tests/scenarios/fault-points.test.ts` in the `dod_command`. | Pass. |
| Verify skill | `verify-card-run-writes`: `node --test tests/scenarios/fault-points.test.ts`, in the `dod_command`. | Passes. |
