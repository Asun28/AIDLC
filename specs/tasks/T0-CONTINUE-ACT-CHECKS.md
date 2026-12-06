---
id: T0-CONTINUE-ACT-CHECKS
title: "Two functions in core/continuation.ts hold the blank-field and decision-range checks of a continuation act"
status: merged
branch: T0-CONTINUE-ACT-CHECKS
worktree: D:\wt\AIDLC\T0-CONTINUE-ACT-CHECKS
allow_paths:
  - src/core/continuation.ts
  - src/loop/controller.ts
  - tests/surface/continue-act-checks.test.ts
  - specs/tasks/T0-CONTINUE-ACT-CHECKS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/continue-act-checks.test.ts tests/core/continuation.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue-ci.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/continuation.ts` shall export `requireActText(act: Pick<ContinuationAct, 'by' | 'reason'>): { by: string; reason: string }`, which trims both fields, throws `by is blank: name who continues the run` when `by` is blank and then `reason is blank: say why the run goes on` when `reason` is blank, and returns the trimmed values.
  - R2. `src/core/continuation.ts` shall export `requireDecisionRange(decisions: number): void`, which throws `decisions <n> is not a whole number from 1 to <MAX_R3_DECISIONS>` when `decisions` is not a whole number from 1 to `MAX_R3_DECISIONS`.
  - R3. `continueReviewStop`, `continueCiStop` and `GoalController.continueCard` (`src/loop/controller.ts`) shall call `requireActText` in place of their own blank checks, and `continueReviewStop` and `continueCard` shall call `requireDecisionRange` in place of their own range checks (`continueCard` only when `act.decisions` is given, `continueReviewStop` on `act.decisions ?? 1`).
  - R4. The change shall leave every other rule as it is: the checks before the blank checks in each function, the order of the errors, `refuseCiDecisions` and where it is called, the trimmed `by` and `reason` each function records, and the controller comment on why the act is refused there.
acceptance:
  - 1. `tests/surface/continue-act-checks.test.ts`, new file, reads every `.ts` file under `src/` as text and asserts that each of the three messages `by is blank: name who continues the run`, `reason is blank: say why the run goes on` and `is not a whole number from 1 to` occurs in exactly one file, `src/core/continuation.ts`, and once in it. Three separate tests, one per message; each is RED on main on its own count assertion (2 or 3 occurrences across `src/core/continuation.ts` and `src/loop/controller.ts`), recorded before the file imports the new functions. [R1] [R2] [R3] [dod arm 3]
  - 2. Same file, added after that RED: `requireActText` returns the trimmed fields; it throws the `by` message for `{ by: ' ', reason: ' ' }` (the `by` check first) and the `reason` message for `{ by: 'x', reason: '\t' }`. `requireDecisionRange` accepts 1 and `MAX_R3_DECISIONS`, and throws for 0, `MAX_R3_DECISIONS + 1` and 1.5. In the same file, tests with competing invalid inputs check the order at each call site: in `continueReviewStop` the review prerequisites, then the blank fields, then the decision range; in `continueCiStop` `refuseCiDecisions` before the blank fields; in `GoalController.continueCard` the goal refusal, then the blank fields, then the range, then the read of the card run (with `makeFixture` from `tests/scenarios/_harness.ts`). [R1] [R2] [R4] [dod arm 3]
  - 3. `tests/core/continuation.test.ts`, `tests/scenarios/card-continue-goal.test.ts` and `tests/scenarios/card-continue-ci.test.ts` pass unchanged; `git diff origin/main --stat -- tests/` lists only the new file. [R3] [R4] [dod arm 3]
  - 4. Guard sweep in the attempt evidence, each change made, the named test file run directly and its assertion failure recorded, then restored before the full DoD: the controller's own `by` check put back fails item 1; the `by` and `reason` checks of `requireActText` swapped fails item 2; the range check of `requireDecisionRange` loosened to `decisions <= MAX_R3_DECISIONS` fails item 2. [R1] [R2] [R3] [dod arm 3]
  - 5. The typecheck is clean and `npm run check:tree` passes (`core/` imports only `./types.ts` and `./effort.ts` here; `loop/` may import `core/`). [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Issue 580, audit index 532, main at 6123d841. The checks: `src/loop/controller.ts:1193-1195` (blank `by`, blank `reason`, range only when `decisions` is given), with the comment at `:1192`; `src/core/continuation.ts:27-32` in `continueReviewStop` (trim, blank checks, `decisions ?? 1`, range) and `:55-58` in `continueCiStop` (after `refuseCiDecisions` at `:54`). `src/loop/controller.ts:30` already imports `refuseCiDecisions` from `../core/continuation.ts`. `grep -rn 'is blank: name who continues\\|reason is blank: say why the run goes on' src` finds six lines, three `by` checks and three `reason` checks; the other `reason is blank` messages (`src/core/review-policy.ts:672`, `src/loop/card-runner.ts:787`) have other text and stay. `tests/scenarios/card-continue-ci.test.ts:122` and `:202` cover the CI refusal and the controller path that calls no runner, which R4 keeps. Tests match the messages by regular expression (`tests/core/continuation.test.ts:52`, `:90`, `tests/scenarios/card-continue-goal.test.ts:179`, `:185`). The other session's card T0-VALIDATE-ONE-CARD changes `src/loop/controller.ts` in the card projection narration, a different hunk; the second card to ship syncs its base and reruns its DoD. No behaviour changes, so there is no changelog fragment."
forbid: [network, changing an error message, changing the order of the checks, changing refuseCiDecisions]
non_goals:
  - "the other blank-reason messages of review rulings and card amendments"
  - "moving the continuation act refusal out of the controller"
---

# T0-CONTINUE-ACT-CHECKS

## Deliverable
Issue 580: `requireActText` and `requireDecisionRange` in `src/core/continuation.ts`, called at the three places that check a continuation act today, and a test that keeps each message in one place.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/continue-act-checks.test.ts tests/core/continuation.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue-ci.test.ts
```
- Expected exit code: 0

## PR summary

### What
`src/core/continuation.ts` now exports `requireActText` and `requireDecisionRange`. `continueReviewStop`, `continueCiStop` and `GoalController.continueCard` call them in place of their own checks.

### Why / Intent
Issue 580. Before this change, three functions held the same blank-field checks and two held the same range check. A change to one copy alone would make the messages differ.

### How / Behaviour
`requireActText` trims `by` and `reason`, checks `by` first and returns the trimmed values. `requireDecisionRange` throws the same range message as before. Each caller keeps its other checks and their order.

### System impact
No behaviour change. The messages, the order of the errors and `refuseCiDecisions` do not change. The controller no longer imports `MAX_R3_DECISIONS`.

### Security
No security impact. The checks refuse the same acts as before.

### Tests and review
New file `tests/surface/continue-act-checks.test.ts` with nine tests. RED at 18104317 on the three count assertions. After R3 decision 1, the order tests cover each prerequisite before the blank checks. The guard sweep below shows each mutation fails a test.

### Risk
Low. Card T0-VALIDATE-ONE-CARD changes another hunk of `src/loop/controller.ts`. The second card to ship syncs its base and runs its DoD again.

### Ownership
Card T0-CONTINUE-ACT-CHECKS, issue 580.

### Docs
No docs change. No changelog fragment, because the behaviour does not change.

## Attempt evidence

| Item | Proof | Result |
| --- | --- | --- |
| 1 | Three tests read every `.ts` file under `src/` and count each message. RED at 18104317 with a clean typecheck, each on its own deepEqual: `by` and `reason` actual `continuation.ts: 2, controller.ts: 1`; range actual `continuation.ts: 1, controller.ts: 1` | pass |
| 2 | `requireActText` returns trimmed fields and throws the `by` message for `{ by: ' ', reason: ' ' }`, the `reason` message for `{ by: 'x', reason: '\t' }`. `requireDecisionRange` accepts 1 and 4, throws for 0, 5 and 1.5. Order tests with competing invalid inputs at the three call sites; they passed on main before the change (3 pass, 0 fail) | pass |
| 3 | `tests/core/continuation.test.ts`, `tests/scenarios/card-continue-goal.test.ts` and `tests/scenarios/card-continue-ci.test.ts` unchanged and green in the DoD; `git diff 59bd8d92 --stat -- tests/` lists only the new file | pass |
| 4 | guard sweep below; `git diff --stat` after each restore showed only the card change | pass |
| 5 | `npm run typecheck` and `npm run check:tree` in the DoD | pass |
| 2 (repair, R3 decision 1) | The order tests now cover each prerequisite before the blank checks. `continueReviewStop`: state BUILD, stop reason ci, reviewer not a command, `noVerdictRetriesUsed` 2; each with a blank `by` and `reason` and decisions 0, and with a blank `reason` and decisions 5. `continueCiStop`: state BUILD and stop reason review, each with blank fields with and without decisions; then `refuseCiDecisions` before blank fields. The prerequisite error wins in each case | pass |

Guard sweep (each change made, `tests/surface/continue-act-checks.test.ts` run directly, restored from a backup copy):

| Guard | Loosened form | Failing test |
| --- | --- | --- |
| one `by` check, in `requireActText` | the controller's own `by` check put back before `requireActText(act)` | item 1 `by` message: actual adds `'src/loop/controller.ts': 1` |
| `by` checked before `reason` | the two checks of `requireActText` swapped | item 2 `requireActText throws the by message...`: input `'Error: reason is blank: say why the run goes on'` did not match the `by` regex; the three order tests also fail |
| range 1 to `MAX_R3_DECISIONS`, whole numbers | `if (!(decisions <= MAX_R3_DECISIONS))` | item 2 `requireDecisionRange accepts 1 and MAX_R3_DECISIONS...`: `Missing expected exception.`; the `continueReviewStop` and `continueCard` order tests also fail |
| no-verdict check before the blank checks in `continueReviewStop` | the check moved below `requireActText(act)` | item 2 `continueReviewStop checks the review prerequisites...`: input `'Error: by is blank: name who continues the run'` did not match `/^Error: the review stopped on a missing verdict/` |
| stop-reason check before the blank checks in `continueCiStop` | the check moved below `requireActText(act)` | item 2 `continueCiStop checks the state, the stop reason and refuseCiDecisions...`: input `'Error: by is blank: name who continues the run'` did not match `/^Error: the stop reason review is not ci/` |
