---
id: T0-PLAN-BOOKKEEPING-STALL
title: "aidlc run reports a failure and makes no further provider call when two plan dispatches in a row change only the goal's writes, updatedAt and journalOwed (issue 1127)"
status: todo
branch: T0-PLAN-BOOKKEEPING-STALL
worktree: D:\wt\AIDLC\T0-PLAN-BOOKKEEPING-STALL
allow_paths:
  - src/loop/run-driver.ts
  - tests/scenarios/run-driver.test.ts
  - changelog.d/T0-PLAN-BOOKKEEPING-STALL.md
  - specs/tasks/T0-PLAN-BOOKKEEPING-STALL.md
dod_command: npm run typecheck && node --test tests/scenarios/run-driver.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The goal's bookkeeping fields shall be exactly `writes`, `updatedAt` and `journalOwed`. A dispatch is bookkeeping-only when the provider returns `ok`, the directive is `plan`, and the goal record and its observed card runs after the call differ from those before it in one or more bookkeeping fields and in nothing else.
  - R2. WHEN a bookkeeping-only `plan` dispatch directly follows another bookkeeping-only `plan` dispatch of the same `runGoal` call, `runGoal` shall call `onFailure` once with `provider changed only goal bookkeeping (writes, updatedAt, journalOwed) on two plan dispatches in a row` and return that `plan` directive with no further provider call.
  - R3. `runGoal` shall continue after a bookkeeping-only `plan` dispatch that does not follow another one. A dispatch of another directive kind, or a dispatch that changes any other goal field or card run, shall end the sequence; `counters.planningInvocations` is such a field.
  - R4. IF a dispatch changes neither the goal record nor its observed card runs, THEN `runGoal` shall call `onFailure` with `provider returned with no state transition` on that dispatch, as before.
  - R5. `runGoal` shall keep the R2 sequence in a local variable of the call. It shall write no goal record, card run or journal event for R2, so the goal keeps its state, is not terminal and has no stop.
  - R6. The step limit, the generation check, the quota and review holds, the waits and the handling of every directive other than `plan` shall not change.
  - R7. `changelog.d/T0-PLAN-BOOKKEEPING-STALL.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/run-driver.test.ts`, new, the test `T0-PLAN-BOOKKEEPING-STALL acceptance 1`. A T1 goal is in PLAN. A `MockProvider` whose `complete` first reports `intent-accepted` with `{}` and then returns `ok` runs with `maxSteps` 4. `provider.calls.length` is 2. `onFailure` gets one reason, matching `/only goal bookkeeping/`. The result is the `plan` directive. The goal is in PLAN, not terminal, with no stop and `planningInvocations` 0. A second `runGoal` with `maxSteps` 1, whose provider reports `plan-produced`, returns `project-cards` with no new failure. RED on 02af468e, Windows, Node 22.23.1: exit 1, `4 !== 2` (`strictEqual`, expected 2, actual 4). [R1] [R2] [R5] [dod arm 2]
  - 2. Same file, new, the test `T0-PLAN-BOOKKEEPING-STALL acceptance 2`, two rows, each a count of `provider.calls`, failures and the returned kind. Row a: `intent-accepted`, then `plan-produced`, `maxSteps` 2, gives `[2, 0, 'project-cards']`. Row b: `intent-accepted`, `plan-failed`, `intent-accepted`, `intent-accepted`, `maxSteps` 6, gives `[4, 1, 'plan']`. RED on 02af468e: row b gives `[6, 0, 'plan']`. Row a passes on the base and guards the one allowed dispatch. [R1] [R2] [R3] [dod arm 2]
  - 3. Same file, new, the test `T0-PLAN-BOOKKEEPING-STALL acceptance 3`. A T1 goal with an accepted plan gets `project-cards`. Its provider reports `intent-accepted` on each call, with `maxSteps` 3. The result is `[3, 0, 'project-cards']`. It passes on the base and guards R6. [R6] [dod arm 2]
  - 4. Existing tests, unchanged. `provider text without a reported transition is an unsuccessful run` keeps one call and `no state transition`. Every other test of `tests/scenarios/run-driver.test.ts` passes. No existing line of a test file changes; reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R4] [R6] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named tests fail. M1 no allowed dispatch: items 1 and 2. M2 no R2 failure: items 1 and 2. M3 the sequence never ends: item 2. M4 `counters` counted as bookkeeping: item 2. M5 the rule applies to every directive kind: item 3. M6 the R4 check removed: item 4. M7 `journalOwed` not counted as bookkeeping: items 1 and 2. [R1] [R2] [R3] [R4] [R6]
  - 6. The changelog fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 92
tdd: true
diagnosis:
  root_cause: "`runGoal` serializes the goal and its observed card runs before the call (src/loop/run-driver.ts:88) and after it (:103), and counts any difference as progress (:104). Every goal write increments `writes` and sets `updatedAt` (src/state/goal-store.ts:76). The write rekeys `journalOwed` by that count (src/loop/controller.ts:1030-1036, key at :1033). An `intent-accepted` report only owes `PLAN_ACCEPTED` (:727-728), so it changes those three fields alone. The `plan` directive carries no write count (:382), so `next` returns the same `plan` and the driver dispatches it again until `--max-steps` (default 40, src/cli/main.ts:638)."
  same_class: "Any report whose branch of `decideReport` changes no goal field passes the check at src/loop/run-driver.ts:104 on any directive. `intent-accepted` is the only such result (src/loop/controller.ts:727); every other result changes a goal field or a card run. `plan-produced` and `plan-failed` increment `planningInvocations` (:740, :746), which `MAX_PLANNING_INVOCATIONS` = 2 bounds (src/core/types.ts:1504, controller.ts:370-373); `intent-accepted` spends nothing. The issue limits the rule to `plan`; acceptance 3 keeps the other kinds as they are."
sweep: "Base: main 02af468e; src/loop/run-driver.ts, src/state/goal-store.ts, src/loop/controller.ts and tests/scenarios/run-driver.test.ts read with `git grep -n` on it. The issue reviewed 34684061; the cited lines are the same on 02af468e. The prototype ran on 02af468e: the DoD passed, exit 0 (run-driver.test.ts 41 of 41). `aidlc cards impact` lists five other files that call `runGoal`: tests/scenarios/arc-reentry, ask-reclassify, checkpoint-packet and web-card-skills, and tests/surface/enum-once; it also lists tests/surface/command-lines and convention-checks. The prototype ran all seven, 79 pass; run them again before R3. No open card holds a path of allow_paths: T0-PATH-OVERLAP-RULE, T0-REGISTRY-ID-INDEX, T0-PREPARE-MODULES-LINK, T0-EVAL-CASE-REPLAY, T0-HEALTH-SAMPLE-WINDOW, T0-QUOTA-HEADER-DELAY, T0-RELEASE-TERMINAL-REPLAY, T0-SHIP-MERGE-QUEUE and T0-AMBITION-TARGET-DROPPED, drafted with this card. The doc_sync files stay out of allow_paths. docs/OPERATIONS.md is in the allow_paths of T0-PREPARE-MODULES-LINK and docs/ARCHITECTURE.md in those of T0-PATH-OVERLAP-RULE; CLOSE edits them on main."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/"
  - "a new stored field, timeout or automatic cancel"
  - "a paid model call: every test uses MockProvider"
non_goals:
  - "directives other than `plan`, such as a `project-cards` or `run-card` dispatch that changes only bookkeeping (acceptance 3 keeps them)"
  - "a comparison of the directive text: a change to `lessons` or the narration does not end the R2 sequence"
  - "a bound on `intent-accepted` reports outside `aidlc run`, or a change to what the controller accepts or writes"
  - "billed tokens: the test counts dispatches, not tokens"
hygiene: "Issue 1127, the proposed change and its acceptance. Prototype on 02af468e: 73 changed lines outside the card file (src/loop/run-driver.ts 12, tests/scenarios/run-driver.test.ts 60, the fragment 1). Budget 92 is 125% of 73, rounded up, and under the issue cap of 95. RED, Windows, Node 22.23.1: `node --test --test-name-pattern T0-PLAN-BOOKKEEPING-STALL tests/scenarios/run-driver.test.ts` exits 1; items 1 and 2 fail as they state, item 3 passes. Each mutant of item 5 failed its named tests in the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test `aidlc cards impact` lists for run-driver.ts before R3); T0-CARD-SIZE-PATHS (line numbers read with `git grep -n` on the base). The others concern git identity, path conversion and skill text, which this card does not touch."
doc_sync: "At CLOSE on main. docs/OPERATIONS.md, the `aidlc run` paragraph at line 132, after `A provider failure prints the pending directive, reports the failure on stderr and exits nonzero.`: a dispatch that changes nothing is such a failure, and so is a second `plan` dispatch in a row that changes only the goal's `writes`, `updatedAt` and `journalOwed`. docs/ARCHITECTURE.md, line 48, the run driver sentence `stops on human gates, review blocks, quota holds and deadlines`: add the same rule. changelog.d/T0-PLAN-BOOKKEEPING-STALL.md."
---

# T0-PLAN-BOOKKEEPING-STALL

Issue: 1127

## Deliverable
`aidlc run` stops a planner that only acknowledges the intent. After two `plan` dispatches in a row that change only the goal's `writes`, `updatedAt` and `journalOwed`, it reports the failure and makes no further provider call. The goal stays resumable.

## Context
The run driver compares the goal record before and after each dispatch. Every goal write changes `writes`, `updatedAt` and `journalOwed`, so an `intent-accepted` report counts as progress. A planner that reports only `intent-accepted` gets the same `plan` directive until `--max-steps`, default 40. The issue reproduced 4 calls at `maxSteps` 4 with no failure. This card allows one such dispatch, for an initial acknowledgement, and fails on the second. A dispatch that writes nothing still fails at once.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/run-driver.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on main 02af468e they fail as each states. Items 3 and 4 and every other test of the DoD files pass.

## PR summary

### What
`aidlc run` now stops a planner that only acknowledges the intent. After two `plan` dispatches in a row that change only the goal's `writes`, `updatedAt` and `journalOwed`, it reports a failure and makes no further provider call. Before, the same planner got the same `plan` directive until `--max-steps`, 40 by default.

### Why / Intent
Issue 1127: an `intent-accepted` report rewrites the goal, so the run driver counted it as progress and paid for up to 40 dispatches. One such dispatch stays allowed for an initial acknowledgement. A rule on every directive kind was not taken, because the issue limits it to `plan`.

### How / Behaviour
`runGoal` in `src/loop/run-driver.ts` compares the goal and its card runs before and after each dispatch without the three bookkeeping fields. A `plan` dispatch with no other change sets a local flag. A second one in a row calls `onFailure` and returns the `plan` directive; any other dispatch clears the flag.
- A dispatch that changes nothing still fails at once with `provider returned with no state transition`.

### System impact
Only `aidlc run` changes; the controller, the stored records and every other directive keep their behaviour.
CLI/API/state compatibility: `aidlc run` exits nonzero on this stall, as for every other provider failure. No option, configuration key or stored record changes.
Performance and resource lifetime: two extra JSON serializations for each dispatch. No process, file or timer is added.
Concurrency and locking: Not applicable: the flag is a local variable of one `runGoal` call, and no lock changes.

### Security
Permissions and trust boundaries: Not applicable: the change starts nothing and reads only the goal and card runs the driver read before.
Untrusted input: Not applicable: no new input.
Secrets and personal data: The failure text is a fixed string with no goal data.
Dependency changes: Not applicable: no package changes.

### Tests and review
Three new tests in `tests/scenarios/run-driver.test.ts`, with `MockProvider` and no paid model call. Acceptance 1 shows two calls, one failure and a resumable goal in PLAN. Acceptance 2 shows that one acknowledgement before a plan, and a plan attempt between acknowledgements, are progress. Acceptance 3 shows that `project-cards` keeps the old rule.
Failure cases: the second bookkeeping-only `plan` dispatch, and the existing no-transition test, which is unchanged.
Evidence and verification limits: the DoD and seven mutants ran on Windows, Node 22; the Attempt evidence of the card holds the results. CI runs the full suite and the build.

### Risk
Low: one local flag and one comparison in the run driver, limited to the `plan` directive.
Failure and detection: a planner that writes a plan in its second call after two acknowledgements is stopped early. `aidlc run` prints the pending directive and the failure text on stderr, and a new `aidlc run` continues the goal.
Rollback and state recovery: revert the commit. The change writes no state, so nothing needs to be restored.

### Ownership
Card T0-PLAN-BOOKKEEPING-STALL, issue 1127.

### Docs
`changelog.d/T0-PLAN-BOOKKEEPING-STALL.md`. `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` change at CLOSE on main, as the card's `doc_sync` says.

## Attempt evidence

Base: origin/main b285750b. RED commit 1fb488c9 (tests only): `node --test --test-name-pattern T0-PLAN-BOOKKEEPING-STALL tests/scenarios/run-driver.test.ts` exits 1. Acceptance 1 fails with `4 !== 2`. Acceptance 2 row b gives `[6, 0, 'plan']`. Acceptance 3 passes. Windows, Node 22.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-PLAN-BOOKKEEPING-STALL acceptance 1` | RED on b285750b (`4 !== 2`); passes on the candidate |
| 2 | `T0-PLAN-BOOKKEEPING-STALL acceptance 2` | RED on b285750b (row b `[6, 0, 'plan']`); passes on the candidate |
| 3 | `T0-PLAN-BOOKKEEPING-STALL acceptance 3` | passes on b285750b and on the candidate |
| 4 | the other tests of `tests/scenarios/run-driver.test.ts`; `git diff origin/main...HEAD -U0 -- tests/` shows added lines only | pass; no existing test line changes |
| 5 | mutant sweep below, each mutant alone in a `git archive` copy | each mutant fails its named tests |
| 6 | `tests/surface/changelog-fragments.test.ts` | pass |
| 7 | `npm run typecheck` (`check:tree` included) | exit 0 |

DoD on the candidate, Windows, Node 22: exit 0; typecheck clean; `check:tree` 470 of 470 pass; run-driver.test.ts and changelog-fragments.test.ts 45 of 45 pass. The seven files `aidlc cards impact` lists beside them: 79 of 79 pass.

Guard sweep (each guard the change adds, its loosened form, the test that failed; run-driver.test.ts 41 tests per mutant):

| Mutant | Loosened form | Failed tests |
|---|---|---|
| M1 | `if (bookkeeping)`: no allowed dispatch | acceptance 1, acceptance 2 |
| M2 | the R2 `onFailure` call removed | acceptance 1, acceptance 2 |
| M3 | `bookkeepingPlan ||= bookkeeping`: the sequence never ends | acceptance 2 |
| M4 | `counters` left out of the comparison | acceptance 2 |
| M5 | `directive.kind === 'plan'` removed | acceptance 3 |
| M6 | the `after === before` check removed | `provider text without a reported transition is an unsuccessful run` |
| M7 | `journalOwed` kept in the comparison | acceptance 1, acceptance 2 |
