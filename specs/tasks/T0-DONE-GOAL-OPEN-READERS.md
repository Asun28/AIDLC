---
id: T0-DONE-GOAL-OPEN-READERS
title: "`aidlc status` and the newest-goal default of commands without a goal id read a goal in state DONE as ended, whatever its `terminal` field holds"
status: merged
branch: T0-DONE-GOAL-OPEN-READERS
worktree: D:\wt\AIDLC\T0-DONE-GOAL-OPEN-READERS
allow_paths:
  - src/cli/main.ts
  - tests/scenarios/status.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-DONE-GOAL-OPEN-READERS.md
  - specs/tasks/T0-DONE-GOAL-OPEN-READERS.md
dod_command: npm run typecheck && node --test tests/scenarios/status.test.ts tests/surface/orch-cli.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/goal-card-reason.test.ts tests/scenarios/card-goal.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/doc-claims.test.ts tests/surface/enum-once.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a goal record has state DONE, `aidlc status` shall print no row for that goal, whatever its `terminal` field holds.
  - R2. When a command resolves its goal through `latestActiveGoalId` (src/cli/main.ts:238) and no goal id is given, it shall take the newest goal that is neither terminal nor in state DONE, else the newest goal.
  - R3. For a goal not in state DONE, `aidlc status` and `latestActiveGoalId` shall read the `terminal` field as on the base.
  - R4. `docs/OPERATIONS.md` shall state (a) under Watching a goal (:382) that `aidlc status` leaves out a goal in state DONE, and (b) under Sessions (:329) that a command naming no card and no `--goal` takes the newest goal neither terminal nor DONE, else the newest goal.
  - R5. `changelog.d/T0-DONE-GOAL-OPEN-READERS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/status.test.ts`, new test `T0-DONE-GOAL-OPEN-READERS acceptance 1`. Goals: `g-done-open` (state DONE, `terminal` false, card `T1-OLD` with a run in CLOSE) and `g-open` (card `T1-NEW`). The JSON rows deep-equal `[['g-open', 'T1-NEW']]` as `[goal, card]`, and the state directory is byte-equal after the call. RED on main. [R1] [dod arm 2]
  - 2. Same file, new test `T0-DONE-GOAL-OPEN-READERS acceptance 2`, through `runCliInProcess(['goal', 'status', '--json'])` with no id. Row (a): an older open goal and a newer goal in DONE with `terminal` false print the older open goal. Row (b): an older goal in DONE with `terminal` false and a newer goal in DONE with `terminal` true print the newer goal. Each row is RED on main. [R2] [dod arm 2]
  - 3. Every other test of the DoD files passes with no line changed, the T0-STATUS-CMD rows and the T0-DONE-GOAL-TERMINAL rows of `orch-cli.test.ts` and `resume-done-goal.test.ts` included. [R3] [dod arm 2]
  - 4. Doc text (reviewer-verified against the diff). `docs/OPERATIONS.md` makes statements (a) and (b) of R4; the sentence that `tests/scenarios/card-goal.test.ts:115` pins stays as it is and that test passes. [R4] [dod arm 2]
  - 5. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R5] [dod arm 2]
depends_on: []
budget: 50
tdd: true
diagnosis:
  root_cause: "Card T0-DONE-GOAL-TERMINAL (PR 804, 704af370) made the orch readers call `goalEnded` (src/cli/main.ts:97, used at :101, :102 and :1639). `aidlc status` (:767) and `latestActiveGoalId` (:241) still keep every goal with `terminal` false. Goal g-20261128230702-68a916 (T0-CARD-SIZE-150) is DONE with `terminal` false since a `goal resume` on 2026-11-29 (issue 592). On main 14d0be5a, `aidlc status` still prints its row (recordedState CLOSE). A command run without a goal id resolves to it whenever no newer goal is open."
  same_class: "Other readers of `terminal` alone stay. `resolveCardGoal` (src/core/card-goal.ts:29-33) counts that goal as active for a card it lists (T0-CARD-SIZE-150), also against another goal that projects the same card. The Stop hook (src/hooks/index.ts:713) passes it to two checks: the DoD reminder lists only runs in BUILD, SHIP or REVIEW_FIX (:752), and its run is in CLOSE; the planning reminder (:797-832) uses goal leases, ignores expiry and gives a path two goals claim to the older goal (src/state/claims.ts:148-152), so that goal keeps its planning files claimed (src/state/claims.ts:94) against a newer goal and in `aidlc doctor`. `aidlc worktree reclaim` (src/loop/worktree-reclaim.ts:138) skips the T0-CARD-SIZE-150 worktree, which `git worktree list` does not show. `release next` (src/cli/main.ts:1756) reads `goalRec.terminal` of the goal of a release attempt; that goal has target development, so it has no release attempt. R2 of T0-DONE-GOAL-TERMINAL refuses a resume with no revision on DONE, so no new record of this shape arises."
sweep: "rg -n 'terminal' src at main 14d0be5a: the readers in diagnosis. `latestActiveGoalId` callers: src/cli/main.ts:527 (goal status), :654 (next), :695 (report), :726 (authorize), :744 and :755 (board), :1745, :1898, :1918, :1949. `GoalStore.listGoals` sorts newest `createdAt` first (src/state/goal-store.ts:88). Tests with a DONE goal and `terminal` false: tests/surface/orch-cli.test.ts:382, tests/scenarios/prod-gate-generation.test.ts (hook, not a reader here). Docs: docs/OPERATIONS.md:382 (status lists every goal that is not terminal) and :329 (commands that name no card take the newest active goal; the sentence is pinned by tests/scenarios/card-goal.test.ts:115)."
forbid: [network, credentials]
non_goals:
  - "the readers named in diagnosis same_class: as on main; for the one existing record each reads it as open only for T0-CARD-SIZE-150 and the planning files of that goal"
  - "a command that sets `terminal` on the existing record: with R1 and R2 no reader of issue 796 needs it"
  - "the DONE refusal text of card commands and a lesson after DONE: issue 592"
  - "a shared finished-goal predicate outside src/cli/main.ts: card T0-GOAL-READMIT-FINISHED"
  - "docs/ARCHITECTURE.md: unchanged; its state table (:102) already names DONE terminal"
hygiene: "Issue 796 remainder; issue 797 is resolved by T0-DONE-GOAL-TERMINAL. No new module or export: `goalEnded` already exists in main.ts. Twelve newest lessons of docs/LESSONS.md checked on 2026-12-07: keep each clause of an acceptance item as its own assertion (T1-SHIP-SCAN); wait for the DoD exit and cite the loop-run time (T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS); undo a probe line by edit, not git checkout (T1-DOD-GATE-FIXTURES-SCAFFOLD); the rest do not apply. Fixed ISO timestamps. No verify-card-run-writes file. docs/OPERATIONS.md is in the allow_paths of the running cards T1-SHIP-PUBLISH and T0-RELEASE-DEADLINE-EXTEND, so orch dispatches this card after them. Estimate: main.ts 3, status.test.ts 30, OPERATIONS.md 4, changelog 1; 38."
doc_sync: docs/OPERATIONS.md
---

# T0-DONE-GOAL-OPEN-READERS

From issue 796 (the readers its comment of 2026-12-06 left open) and issue 797.

## Deliverable
A goal in DONE no longer shows as open in `aidlc status`, and a command run without a goal id takes an open goal before it; with no open goal it takes the newest goal.

## Why
Goal g-20261128230702-68a916 is DONE with `terminal` false. Since PR 804 it holds no orch lane. `aidlc status` still lists its card as an open row, and `aidlc next`, `report` or `board` without `--goal` take it when no goal newer than it is open.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/status.test.ts tests/surface/orch-cli.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/goal-card-reason.test.ts tests/scenarios/card-goal.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/doc-claims.test.ts tests/surface/enum-once.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the three rows of items 1 and 2 fail on main and pass after; every other DoD test passes with no line changed.

## PR summary

### What
`aidlc status` no longer prints a row for a goal in state DONE whose `terminal` field is false. A command run with no goal id, such as `aidlc goal status` or `aidlc next`, now takes the newest goal that is neither terminal nor DONE. With no such goal, it takes the newest goal, as before.

### Why / Intent
Issue 796. Goal g-20261128230702-68a916 is DONE with `terminal` false after a `goal resume`. `aidlc status` still listed it, and commands with no goal id took it. Setting `terminal` on the record was not chosen: the readers are fixed, so no record write is needed.

### How / Behaviour
`aidlc status` and `latestActiveGoalId` in `src/cli/main.ts` now call `goalEnded`, the existing predicate the orch readers use. A goal counts as ended when it is terminal or in state DONE. A goal not in DONE is read by its `terminal` field, as before.

### System impact
CLI/API/state compatibility: no command, option, exit code or record changes. Only the goal that a command picks with no goal id can change.
Performance and resource lifetime: Not applicable: the same records are read, and nothing is written.
Concurrency and locking: Not applicable: no lock is taken or changed.

### Security
Permissions and trust boundaries: Not applicable: no new path or command.
Untrusted input: Not applicable: the change reads only goal records that aidlc wrote.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
`tests/scenarios/status.test.ts` has three new tests. Acceptance 1 checks the rows of `aidlc status` and that the state directory stays byte-equal. Acceptance 2 (a) and (b) check the goal `aidlc goal status --json` takes with no id.
Failure cases: a DONE goal with `terminal` false, as the newest goal and as the older goal, and a state with no open goal.
Evidence and verification limits: the DoD passed on Windows at the candidate. CI runs the full suite and the build.

### Risk
Low: two filters call an existing predicate.
Failure and detection: a wrong pick shows in the goal id that `aidlc goal status` prints. Pass `--goal` to choose a goal.
Rollback and state recovery: revert the commit. The change writes no state.

### Ownership
Card T0-DONE-GOAL-OPEN-READERS, goal g-20261208055952-259d65, issue 796.

### Docs
`docs/OPERATIONS.md`: Watching a goal and Sessions state the new rule. Two Sessions bullets are shortened so the section stays under its size test. `changelog.d/T0-DONE-GOAL-OPEN-READERS.md`.

## Attempt evidence
Build attempt 1 on base `248b316b`. RED commit `18db41d5`, test file only. On the base, the three new tests failed on their assertions; the TAP is in the excerpt below.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-DONE-GOAL-OPEN-READERS acceptance 1` | pass (failed at RED: extra row `['g-done-open', 'T1-OLD']`) |
| 2 | `acceptance 2 (a)` and `acceptance 2 (b)` | pass (failed at RED: `g-done-new` and `g-done-old`) |
| 3 | every other test of the DoD files, no line changed | pass in DoD |
| 4 | the OPERATIONS.md text; `card-goal.test.ts` T0-CARD-GOAL-RESOLVE acceptance 4; `prose.test.ts` acceptance 8 (Sessions 13699 bytes, limit 13701) | reviewer-verified; pass |
| 5 | `changelog-fragments.test.ts` | pass in DoD |

Guard sweep. Each mutant was applied alone to `src/cli/main.ts` and the file was restored by copy.

| Row | Mutant | Test that failed |
|---|---|---|
| G1 | `aidlc status` filter back to `!x.terminal` | acceptance 1 |
| G2 | `latestActiveGoalId` find back to `!g.terminal` | acceptance 2 (a), acceptance 2 (b) |
| G3 | fallback `goals[goals.length - 1]` in place of `goals[0]` | acceptance 2 (b) |
| G4 | `goalEnded` reads `state === 'DONE'` only | orch-cli `goal statuses` and `bind refuses terminal` |

<details><summary>RED TAP excerpt, status.test.ts at 18db41d5 on base 248b316b</summary>

```text
not ok 1 - T0-DONE-GOAL-OPEN-READERS acceptance 1: a goal in DONE with terminal false prints no row, and the state directory is byte-equal [R1]
  error: Expected values to be strictly deep-equal (actual has the extra row [ 'g-done-open', 'T1-OLD' ])
not ok 2 - T0-DONE-GOAL-OPEN-READERS acceptance 2 (a): with no goal id, an older open goal comes before a newer goal in DONE with terminal false [R2]
  expected: 'g-open-old'
  actual: 'g-done-new'
not ok 3 - T0-DONE-GOAL-OPEN-READERS acceptance 2 (b): with no goal id and no open goal, the newest goal is taken [R2]
  expected: 'g-done-new'
  actual: 'g-done-old'
# pass 0
# fail 3
```

</details>
