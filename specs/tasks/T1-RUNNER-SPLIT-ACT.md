---
id: T1-RUNNER-SPLIT-ACT
title: "The action of the selected state, with the PREPARE and BUILD branches, moves unchanged to `src/loop/card-act.ts`"
status: merged
branch: T1-RUNNER-SPLIT-ACT
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-ACT
plan_ref: plans/card-runner-split-2.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-act.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - docs/REQUIREMENTS-TRACEABILITY.md
  - changelog.d/T1-RUNNER-SPLIT-ACT.md
  - specs/tasks/T1-RUNNER-SPLIT-ACT.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-act.ts:act,prepare,startNarration,staleRegistration,build --move-top src/loop/card-act.ts:ACCEPTANCE_TABLE,PR_SUMMARY_ASK,REPAIR_CHECK,attemptLabel --new ActDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/prepare-worktree.test.ts tests/scenarios/prepare-start-command.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/accept-table.test.ts tests/scenarios/pr-summary-ask.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-act.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules of a move of `specs/card-runner-split-2.md`.
  - R2. The class `CardRunner` shall declare none of the methods of section Manifest.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The candidate shall add no entry to the host.
  - R5. The declarations `ACCEPTANCE_TABLE`, `PR_SUMMARY_ASK`, `REPAIR_CHECK`, `attemptLabel` shall move as section Manifest states.
  - R6. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R7. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-act.ts` holds after this card.
  - R8. Each row of section Docs shall name the moved code where it is after this card.
  - R9. `changelog.d/T1-RUNNER-SPLIT-ACT.md` shall state in one line that the five functions of the action of the selected state moved unchanged to `src/loop/card-act.ts`.
  - R10. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-act.ts` in `FAMILY`, the functions of section Manifest in `MOVED`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 5 moved methods and the 4 moved declarations. [R3] [R5] [dod arm 2]
  - 3. The 9 test files of section Tests pass, with no line of them changed. [R6] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R7 and R8 (reviewer-verified against the diff). [R7] [R8] [dod arm 1]
  - 6. `tests/surface/changelog-fragments.test.ts` passes, and the changelog fragment states R9 (reviewer-verified against the diff). [R9] [dod arm 3]
  - 7. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R10. [R10] [dod arm 4]
depends_on: [T1-RUNNER-SPLIT-ATTEMPT]
budget: 630
size_exception: "approved by the owner (asun28) in the session of 2026-12-11: the answer 'Approve all four' to the question on the budgets of the four move cards of plans/card-runner-split-2.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 293 and deleted 267 lines under src/. The budget 630 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10. A split of this card would put a public method and its private helpers in two cards, with a half-moved group on main between them."
tdd: true
sweep: "Main cb84c5e4, `src/loop/card-runner.ts` (1480 lines). The 5 methods of section Manifest hold 228 lines, and the 4 declarations 15. Methods of the class on this card's candidate that call a moved one: dispatch. Doc lines that name the moved code: section Docs. `aidlc cards impact T1-RUNNER-SPLIT-ACT` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-11; the lessons of 2026-12-10 on move cards apply. Cut each method by script from its JSDoc to its closing brace; do not retype it. Compare the new file with the planner's trial file. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Write the PR summary before the first R3. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-ACT`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map); docs/REQUIREMENTS-TRACEABILITY.md (section Docs); .claude/skills/verify-card-run-writes/SKILL.md (the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-ACT

Plan `plans/card-runner-split-2.md`, move card 4 of 4 (N4). Spec `specs/card-runner-split-2.md`, section Rules of a move.

## Deliverable
The five functions of the action of the selected state move out of the class `CardRunner` into `src/loop/card-act.ts` as functions, with no token changed but the rewrites of rules F1 to F7, F5a and F12. In the trial `src/loop/card-runner.ts` falls from 846 to 588 lines.

After this card `src/loop/card-act.ts` holds the bounded action of the state a dispatch selected: the PREPARE and BUILD branches, the repair attempt of REVIEW_FIX, the directives of WAIT, DONE and STOP, and the calls of the ship and the close.

## Manifest
Lines of `src/loop/card-runner.ts` at main cb84c5e4.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `act` | 918-996 | private method | function in `card-act.ts` |
| `prepare` | 1106-1159 | private method | function in `card-act.ts` |
| `startNarration` | 1161-1171 | private method | function in `card-act.ts` |
| `staleRegistration` | 1173-1201 | private method | function in `card-act.ts` |
| `build` | 1210-1264 | private method | function in `card-act.ts` |
| `ACCEPTANCE_TABLE` | 84-85 | const | `card-act.ts` |
| `PR_SUMMARY_ASK` | 87-88 | const | `card-act.ts` |
| `REPAIR_CHECK` | 90-91 | const | `card-act.ts` |
| `attemptLabel` | 93-101 | function | `card-act.ts` |

## Host
This card adds no host entry: every member its functions read is in the host on the base.

`ActDeps` is new: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

No delegate: the five methods are private.

`card-act.ts` exports `act`, which another file of the family calls after this card, and no other function of section Manifest (rule F1).

`build` keeps its parameter default, which reads `deps.save` in place of `this.save` (rule F2).

`act` calls `ship` of `card-ship.ts`, `close` of `card-closure.ts`, and `prepare` and `build` of this file. `prepare` calls `foreignDispatch` and `staleRegistration` calls `pathKind`, both of `card-assess.ts`.

The three constants and `attemptLabel` stay without `export`: only functions of `card-act.ts` read them after this card.

## Aliases
`card-runner.ts` imports `act` as `actOf` (rule F5a): the delegates `continueStop` and `amendCard` have a parameter `act`, and rule S3 of the family test refuses a declaration below the top level that binds the name of a family function its file imports. `dispatch` calls `actOf(this.host, ...)`. The move check reads that call as the `this.act(...)` of the base.

## Docs
- The row R14-R16 of `docs/REQUIREMENTS-TRACEABILITY.md` names `src/loop/card-runner.ts` (`prepare`): it names `src/loop/card-act.ts` (`prepare`).
- The row MA2 names `src/loop/card-runner.ts` (`build`): it names `src/loop/card-act.ts` (`build`).
- The row R17-R19 names `src/loop/card-runner.ts`, `src/loop/card-assess.ts`, `src/loop/card-attempt.ts` (RED receipt, `tdd` flag): it names `src/loop/card-assess.ts`, `src/loop/card-attempt.ts`, `src/loop/card-act.ts` (RED receipt, `tdd` flag), since `build` and `act` hold the rest of that code, and `src/loop/card-runner.ts` then reads neither the receipt nor the flag.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/prepare-worktree.test.ts`, `tests/scenarios/prepare-start-command.test.ts`, `tests/scenarios/build-red-narration.test.ts`, `tests/scenarios/repair-check.test.ts`, `tests/scenarios/accept-table.test.ts`, `tests/scenarios/pr-summary-ask.test.ts`: the scenario tests that execute the functions of this card that the fault-point test does not reach, and those of the commands this card moves. `tests/surface/changelog-fragments.test.ts` checks the changelog fragment. The constants `ACCEPTANCE_TABLE`, `PR_SUMMARY_ASK` and `REPAIR_CHECK` hold narration text: `tests/scenarios/accept-table.test.ts`, `tests/scenarios/pr-summary-ask.test.ts` and `tests/scenarios/repair-check.test.ts` assert the text of each. Fresh V8 coverage on main cb84c5e4 shows the test of each row. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `act` | `tests/scenarios/fault-points.test.ts` |
| `prepare` | `tests/scenarios/fault-points.test.ts` |
| `startNarration` | `tests/scenarios/fault-points.test.ts` |
| `staleRegistration` | `tests/scenarios/prepare-worktree.test.ts` |
| `build` | `tests/scenarios/fault-points.test.ts` |
| `attemptLabel` | `tests/scenarios/fault-points.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-act.ts:act,prepare,startNarration,staleRegistration,build --move-top src/loop/card-act.ts:ACCEPTANCE_TABLE,PR_SUMMARY_ASK,REPAIR_CHECK,attemptLabel --new ActDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/prepare-worktree.test.ts tests/scenarios/prepare-start-command.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/accept-table.test.ts tests/scenarios/pr-summary-ask.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.

## PR summary

### What
This change moves 5 private methods of `CardRunner` from `src/loop/card-runner.ts` to the new file `src/loop/card-act.ts`. It also moves the constants `ACCEPTANCE_TABLE`, `PR_SUMMARY_ASK`, `REPAIR_CHECK` and the function `attemptLabel`. `src/loop/card-runner.ts` falls from 846 to 588 lines.

### Why / Intent
This is move card N4, the last of 4 in `plans/card-runner-split-2.md`. The owner approved its budget of 630 lines on 2026-12-11. The class file is too large for one read; this move puts the action of the selected state in its own file.

### How / Behaviour
Read `src/loop/card-act.ts`, then the call in `dispatch` of `src/loop/card-runner.ts`. Each method becomes a top-level function with the same body and comment. Each function takes `deps: ActDeps` first and reads class members through it.
`card-act.ts` exports only `act` and `ActDeps`. `card-runner.ts` imports `act` as `actOf`, since `continueStop` and `amendCard` have a parameter `act`. `dispatch` calls `actOf(this.host, ...)`.
The host gains no entry, and the class keeps no delegate: the five methods were private.

### System impact
CLI/API/state compatibility: Not applicable: `src/loop/card-runner.ts` exports the same names. No command, record or configuration key changes.
Performance and resource lifetime: the new file adds 1 module at start. After `npm run build`, `npm run bench -- --json` reports these counts for each journey, base f320a3ce then candidate.
- `hook.pre-bash`: startFsCalls 156 to 157, modules 114 to 114.
- `hook.pre-edit`: startFsCalls 156 to 157, modules 114 to 114.
- `hook.prompt`: startFsCalls 156 to 157, modules 115 to 115.
- `hook.stop`: startFsCalls 156 to 157, modules 118 to 118.
- `hook.stop.200-goals`: startFsCalls 156 to 157, modules 118 to 118.
- `cli.start`: startFsCalls 156 to 157, modules 275 to 276.
Each count is within its ceiling plus slack; `npm run bench -- --check` exits 0.
Concurrency and locking: Not applicable: the moved code takes the same card-run lock and lease fence through the host.

### Security
Permissions and trust boundaries: Not applicable: no code path changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none added.
Dependency changes: Not applicable: none.

### Tests and review
The test change is the `FAMILY` and `MOVED` lists of `tests/surface/card-runner-family.test.ts`. Acceptance 1 of the family test fails on the base and passes on the candidate. `scripts/move-check.ts` exits 0 and lists the 5 moved methods and the 4 moved declarations.
Failure cases: Not applicable: no new code path. The 9 test files of the card pass, `tests/scenarios/fault-points.test.ts` included.
Evidence and verification limits: the `dod_command` exits 0 in the worktree on Windows. The 80 test files that `aidlc cards impact` lists also pass there. The full suite runs in CI.

### Risk
Low: a relocation that the move check compares token by token with the base.
Failure and detection: a changed token fails the move check; a lost call or a wrong import fails the typecheck.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T1-RUNNER-SPLIT-ACT, goal g-20261214023741-5bfb03, plan `plans/card-runner-split-2.md`.

### Docs
`docs/ARCHITECTURE.md`, Module map, states what `src/loop/card-act.ts` holds. The rows R14-R16, R17-R19 and MA2 of `docs/REQUIREMENTS-TRACEABILITY.md` name `src/loop/card-act.ts`. `changelog.d/T1-RUNNER-SPLIT-ACT.md` records the move.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/card-runner-family.test.ts` on the base f320a3ce with the candidate's test file (commit 7272d090), then on the candidate in `npm run typecheck`. | Base: acceptance 1 fails with 1 A1 and 11 A3 problems. Candidate: passes. |
| 2 | The move check of the `dod_command` against origin/main f320a3ce. | Exit 0. `moved:` `ACCEPTANCE_TABLE`, `CardRunner.act`, `CardRunner.build`, `CardRunner.prepare`, `CardRunner.staleRegistration`, `CardRunner.startNarration`, `PR_SUMMARY_ASK`, `REPAIR_CHECK`, `attemptLabel`; `changed: -`; `new: ActDeps`; `delegates: -`. |
| 3 | The 9 test files of section Tests, in the `dod_command`. | 87 tests, 87 pass; no line of them changed. |
| 4 | RED receipt: raw TAP in `.review/red-T1-RUNNER-SPLIT-ACT.tap` of the worktree. | `not ok 1`, exit 1, 196 tests, 195 pass, 1 fail. |
| 5 | `tests/surface/module-map.test.ts`, in `npm run typecheck`. | Passes. The Module map states what `card-act.ts` holds; the rows R14-R16, R17-R19 and MA2 name it. |
| 6 | `tests/surface/changelog-fragments.test.ts`, in the `dod_command`. | Passes. `changelog.d/T1-RUNNER-SPLIT-ACT.md` is one line, as R9 states. |
| 7 | `npm run build && npm run bench -- --check`, in the `dod_command`; `npm run bench -- --json` on the base and the candidate. | Exit 0; 6 journeys within their ceilings plus slack. Section PR summary states every count. |
| DoD | The whole `dod_command` in the worktree. | Exit 0. See the loop-run receipt in the attempt record. |
| Impact | `aidlc cards impact T1-RUNNER-SPLIT-ACT --worktree`: the 80 test files it lists, with `module-map`, `card-runner-family`, `public-surface`, `templates` and `agent-text-audit` of `tests/surface/`. | 1830 tests, 1826 pass, 0 fail, 4 skipped. |
| Size | `git diff --numstat origin/main`, the card file excluded. | 572 lines (300 added, 272 deleted); budget 630. `src/loop/card-runner.ts`: 846 to 588 lines. |
| Base drift | `git log cb84c5e4..f320a3ce -- src/loop/card-runner.ts`; `grep -n` of the 9 units on f320a3ce. | Only the merges of N1 to N3 and T0-FINDING-EVENTS-OWED touch the file. PRs 1077, 1078 and 1080 do not. The units sit at lines 87-107, 539-719 and 727 on f320a3ce, not at the manifest's cb84c5e4 lines; their text is unchanged. |
| Trial check | `git apply` of the planner's trial patch of step N4 (`step-N4.patch`, rehearsal R5); the family test part in the RED commit, the rest after. | Applied with no conflict; `card-act.ts` and `card-runner.ts` equal the trial files byte for byte. |
| Guard sweep | `equivalent:` the card adds no guard. It moves code with no token changed but rules F1 to F7, F5a and F12. | Not applicable. |
| Verify skill | `verify-card-run-writes`: `node --test tests/scenarios/fault-points.test.ts`, in the `dod_command`. The coverage record names none of the moved methods. | Passes. The sync commit moves at CLOSE, on main. |
