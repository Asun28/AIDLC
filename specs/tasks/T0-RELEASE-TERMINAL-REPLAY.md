---
id: T0-RELEASE-TERMINAL-REPLAY
title: "A terminal release attempt that `aidlc release next` saved and did not report before the process ended is reported by the next DELIVER step of its goal, which then stops with the attempt's cause instead of opening a second attempt in the generation (issue 1113)"
status: todo
branch: T0-RELEASE-TERMINAL-REPLAY
worktree: D:\wt\AIDLC\T0-RELEASE-TERMINAL-REPLAY
allow_paths:
  - src/loop/controller.ts
  - src/core/types.ts
  - tests/scenarios/release-terminal-replay.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-RELEASE-TERMINAL-REPLAY.md
  - specs/tasks/T0-RELEASE-TERMINAL-REPLAY.md
dod_command: npm run typecheck && node --test tests/scenarios/release-terminal-replay.test.ts tests/scenarios/release.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the goal is in DELIVER and its current generation has no attempt that is neither DONE nor STOP and no delivered attempt, the controller shall report `release-result` for the first attempt of that generation whose terminal state no report has applied, before it allocates an attempt.
  - R2. The controller shall treat the terminal state of an attempt as applied when the goal journal holds a `RELEASE_STATE` event that carries an `eventKey`, names the attempt and names that state.
  - R3. `src/core/types.ts` shall export `eventKeyOf(data)`, which returns the `eventKey` of an event's data, and the controller shall read `eventKey` only through it.
  - R4. The report of R1 shall be the `release-result` report that `aidlc release next` makes: it stops the goal with the attempt's stop for a STOP attempt, with STOP/release-health for a DONE attempt with disposition `recovered`, and sets the target stage to `fail` in both cases.
  - R5. When every terminal attempt of the current generation is applied, DELIVER shall allocate a new attempt as before, and the controller shall never report an attempt of another generation.
  - R6. `changelog.d/T0-RELEASE-TERMINAL-REPLAY.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/release-terminal-replay.test.ts`, new, T0-RELEASE-TERMINAL-REPLAY acceptance 1. A staging goal in DELIVER deploys c1 once. A failed `stage-verify` makes `release next` save STOP/release-health, and no `release-result` report follows. Three rows: interrupted; interrupted after a raw `release-result` report in PREPARE; reported before the reads (control). Two `aidlc next` calls give `stop` twice. The goal ends STOP/release-health `staging verification failed` with staging `fail`. Generation 0 holds one attempt, in STOP, and the ledger one deploy. The journal holds one `GOAL_STOPPED` and the reported `RELEASE_STATE` states [STOP] ([PREPARE, STOP] for row 2). RED on 0190a1ef: row 1 gets `release` twice, DELIVER, staging `pending`, attempts [STOP, PREPARE] and no `GOAL_STOPPED`. Row 3 passes on the base. [R1] [R2] [R4] [dod arm 2]
  - 2. Same file, new, T0-RELEASE-TERMINAL-REPLAY acceptance 2. A production attempt in CLOSE with disposition `recovered` is closed by `release next`, which journals its own `RELEASE_STATE` DONE, and no report follows. Two `aidlc next` calls give `stop` twice, STOP/release-health `release recovered; the failed candidate was not delivered`, production `fail`, one attempt and one `GOAL_STOPPED`. Control: a staging attempt stored DONE `delivered` closes the goal to DONE with staging `pass` and no `GOAL_STOPPED`. RED on 0190a1ef: the recovered row gets `release` twice and attempts [DONE, PREPARE]. The control passes on the base. [R1] [R2] [R4] [dod arm 2]
  - 3. Same file, new, T0-RELEASE-TERMINAL-REPLAY acceptance 3. A STOP/time attempt is reported, so the goal stops for time. `aidlc goal extend` re-admits it in generation 0, and `arc-verified` gives a `release` directive. Generation 0 then holds [STOP, PREPARE]. Passes on the base; fails when the controller reports every terminal attempt (mutant M1). [R2] [R5] [dod arm 2]
  - 4. Same file, new, T0-RELEASE-TERMINAL-REPLAY acceptance 4. After the item 1 interruption, two rows: one `aidlc next` (gives `stop`), or `aidlc goal cancel` before any read. `aidlc goal resume`, then `arc-verified` in generation 1, gives a `release` directive, and the attempts are [[0, STOP], [1, PREPARE]]. RED on 0190a1ef: the read row gets `release`, not `stop`. [R1] [R5] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and its named tests fail. M1 every terminal attempt of the generation is reported: item 3. M2 a `RELEASE_STATE` without `eventKey` counts as applied: item 2. M3 an attempt of any generation is reported: item 4. M4 the event's state is not compared: item 1. M5 `e.data['eventKey']` read in the controller: `T0-JOURNAL-PAYLOAD-GOAL acceptance 6` of the typecheck arm. [R1] [R2] [R3] [R5]
  - 6. Existing tests. No existing line of a test file changes. `tests/surface/public-surface.txt` gains the one line `eventKeyOf`, in order. Every test of `tests/scenarios/release.test.ts` passes. [R3] [R5] [dod arm 2]
  - 7. The changelog fragment meets R6, and `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included: `tests/surface/public-surface.test.ts` and the payload-literal tests of `tests/surface/task-ps1-argv.test.ts` pass. [R3] [dod arm 1]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "`aidlc release next` saves the attempt in `ReleaseRunner.next` (src/cli/main.ts:1706) and reports `release-result` to the goal in a second call (:1708-1709). A process that ends between the two leaves a STOP or recovered attempt and a goal in DELIVER. `nextInDeliver` (src/loop/controller.ts:519) looks only for an attempt that is neither DONE nor STOP (:522) or a delivered one (:523). Otherwise it allocates a new attempt in PREPARE (:531-535). The result transition of the `release-result` case (:845-863) never runs."
  same_class: "Every step that relays a terminal record into the goal by a second call. `aidlc release next` is the one caller of `release-result` in src (src/cli/main.ts:1709). Card runs need no relay: the controller reads the run records. `aidlc release report` (`reportStep`) only saves the attempt; the next `release next` stops it and reports. The `release-result` events a report owes are keyed by `owing` (src/loop/controller.ts:1020), and a lost append is completed by `completeOwed` (:1047) before `next` decides, so R2 reads them. The runner's own `RELEASE_STATE` events (src/loop/release-runner.ts:337, :352, :431, :446) and the one of the allocation (src/loop/controller.ts:534) carry no `eventKey`. `goal extend` re-admits a goal stopped for time in the same generation (src/loop/controller.ts:1192-1196), which item 3 covers."
sweep: "Base: main 0190a1ef; main 0b15ce5c changes only specs/tasks/T1-TEXT-PILOT-HARNESS.md. Lines read with `grep -n` on the base. The prototype ran the 38 test files that name `release-result`, DELIVER, `arc-verified`, `listReleases` or a `release` directive, tests/scenarios/release, release-lease, goal-owed, goal-update, deadline, resume-gates, t0-flow and two-windows among them: 952 pass, 6 skipped, 0 fail. The 23 further files `aidlc cards impact` lists for controller.ts, types.ts and public-surface.txt (tests/infra/lock-order, side-write-faults, card-runner-family, public-surface, export-importers and task-ps1-argv among them) passed too: 438 pass, 0 fail. The DoD passed in the prototype, exit 0. `aidlc cards impact` lists four open cards on these paths, all todo: T0-ARC-VERIFIED-EVIDENCE and T0-ARC-REPAIR-CARDS hold src/loop/controller.ts, and T1-R3-PANEL and T1-R3-PANEL-FOLD hold src/core/types.ts, so this card runs in a separate lane from each. The four running lanes (T0-AUDIT-TEST-GAPS, T0-REPRO-EVIDENCE-BIND, T0-SHIP-REQUEST-STAGE, T0-SHIP-CI-NARRATIVE) share no path with this card."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/"
non_goals:
  - "option B of the issue: no pending result is stored on the attempt"
  - "a `release next` whose own report lands after another command reported its attempt: that report meets a terminal goal and is refused as any report on a terminal goal is, and the goal keeps the same stop"
  - "two `aidlc next` calls that both find the unapplied attempt: the second report is refused on the terminal goal, as a second derived write is refused today; a later `aidlc next` returns the stop"
  - "an attempt of an earlier generation that was never reported: a resumed generation does not report it (R4)"
hygiene: "Issue 1113, option A. Prototype on 0190a1ef: 120 changed lines outside the card file (src/loop/controller.ts 8, src/core/types.ts 5, tests/surface/public-surface.txt 1, the test file 105, the fragment 1). Budget 150 is 125% of 120. RED, Windows, Node 22.23.1: `node --test tests/scenarios/release-terminal-replay.test.ts` exits 1, 3 of 4 tests fail. Item 1 row `interrupted`: deepStrictEqual gets [['release', 'release'], 'DELIVER', undefined, undefined, {staging: 'pending', ...}, ['STOP', 'PREPARE'], 1, 0, []]. Item 4: strictEqual gets 'release', expected 'stop'. Item 3 passes on the base. Each mutant of item 5 failed its named test in the prototype; a first draft that read `e.data['eventKey']` in the controller failed the typecheck arm, hence R3. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test `cards impact` lists for controller.ts before R3); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T0-BASE-SYNC-CLEAN-MERGE (the new tests spawn no git process). Older: T0-BOARD-OWNER-WAIT (each same_class reader is changed or tested: item 3 covers the re-admission); T0-REVIEW-CANDIDATE-PINS (R2 reads the persisted event data, which a completed append replays)."
doc_sync: "docs/OPERATIONS.md, the release list item `release next reports release-result to the goal only while the goal ... is not terminal`: add that when the process ends after the save and before that report, the next `aidlc next` of the goal in DELIVER reports the attempt before it opens another. changelog.d/T0-RELEASE-TERMINAL-REPLAY.md."
---

# T0-RELEASE-TERMINAL-REPLAY

Issue: 1113

## Deliverable
After an interrupted `aidlc release next`, `aidlc next` stops the goal with the failed or recovered attempt's cause. The generation keeps one terminal attempt and no second deploy. A goal re-admitted in its generation, or resumed in a new one, still prepares a new attempt.

## Context
`aidlc release next` saves the terminal attempt and then reports it to the goal in a second call. When the process ends between them, the goal stays in DELIVER with its stage `pending`. Its next DELIVER step finds no active and no delivered attempt and opens a new attempt in the same generation. The issue's option A reports the persisted terminal attempt at DELIVER entry, through the one `release-result` transition, before any allocation. The journal already holds the `RELEASE_STATE` event that each such report owes, so no new record is needed.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/release-terminal-replay.test.ts tests/scenarios/release.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 4 pass; on main 0190a1ef they fail as each states. Item 3 and every test of `tests/scenarios/release.test.ts` pass.

## Attempt evidence

Attempt 1, base origin/main 30e2eea0, Windows, Node 22. The cited lines moved since 0190a1ef: `nextInDeliver` is at src/loop/controller.ts:519, the `release-result` case at :855, `owing` at :1030 and `completeOwed` at :1057; `aidlc release next` reports at src/cli/main.ts:1714. Each statement of the diagnosis still holds. RED commit 69dcf3c1: `node --test tests/scenarios/release-terminal-replay.test.ts` exits 1, 4 of 8 tests fail as the card states: acceptance 1 rows `interrupted` and `interrupted after a raw release-result report in PREPARE`, acceptance 2 `recovered` and acceptance 4 `read` (`release`, expected `stop`). Acceptance 1 control, acceptance 2 control, acceptance 3 and acceptance 4 `cancel` pass on the base.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/release-terminal-replay.test.ts`, three acceptance 1 rows | pass; RED on base: rows 1 and 2 get `release` twice, DELIVER, staging `pending`, attempts [STOP, PREPARE], no `GOAL_STOPPED` |
| 2 | same file, acceptance 2 `recovered` and control | pass; RED on base: `recovered` gets `release` twice and attempts [DONE, PREPARE] |
| 3 | same file, acceptance 3 | pass on base and candidate; it also stores the second attempt STOP unreported and expects `stop` (guard sweep M6) |
| 4 | same file, acceptance 4 `read` and `cancel` | pass; RED on base: `read` gets `release` |
| 5 | guard sweep below, each mutant in a `git archive` copy with a node_modules junction | each mutant fails its named tests |
| 6 | `git diff origin/main...HEAD -U0 -- tests/` adds one new file and the line `eventKeyOf` in `tests/surface/public-surface.txt`; `tests/scenarios/release.test.ts` in the DoD | pass |
| 7 | `changelog.d/T0-RELEASE-TERMINAL-REPLAY.md`; `tests/surface/changelog-fragments.test.ts` | pass |
| 8 | `npm run typecheck` (check:tree included) in the DoD | pass |

Guard sweep (each loosened form, then the tests that failed):

| Mutant | Loosened form | Failed tests |
|---|---|---|
| M1 | every terminal attempt of the generation is reported | acceptance 3; acceptance 4 `cancel` |
| M2 | a `RELEASE_STATE` without `eventKey` counts as applied | acceptance 2 `recovered` |
| M3 | an attempt of any generation is reported | acceptance 4 `cancel` |
| M4 | the event's state is not compared | acceptance 1 row 2 |
| M5 | `e.data['eventKey']` read in the controller | `T0-JOURNAL-PAYLOAD-GOAL acceptance 6` and `T0-JOURNAL-PAYLOAD-CARD acceptance 1` of tests/surface/task-ps1-argv.test.ts |
| M6 | the event's `attemptId` is not compared | acceptance 3 (the assertion added for this guard) |
| M8 | the derived report is written on the record read inside the lock, not refused when another command wrote the goal since (candidate 253afeed) | R3 decision 2 test (`Missing expected exception`) |
| M7 | the event type is not compared | equivalent: no other goal journal event carries an `eventKey` with top-level `attemptId` and `state`; the `releaseDeadline` NOTE nests `attemptId` and has no `state` |

Changed lines outside the card file: 134 of budget 150 (src/loop/controller.ts 6, src/core/types.ts 5, the test file 121, public-surface.txt 1, the fragment 1).

DoD on candidate 3391506a, by hand: exit 0. `npm run typecheck` is clean and check:tree gives 470 pass, 0 fail; the three card files give 32 pass, 0 fail.

Impacted tests (`aidlc cards impact`: 175 test files for the card's paths, the DoD files among them), run on candidate 3391506a: exit 0, 3128 pass, 18 skipped, 0 fail. The full suite runs in CI only.

Attempt 2 (repair of R3 decision 2, finding stale-terminal-replay at src/loop/controller.ts:537). Cause: the attempt 1 candidate applied the derived report through `report`, which decides again on the record inside the goal lock. A `release next` report and a `goal extend` that land between the read and the lock left a re-admitted goal in generation 0, and the replay stopped it for time again. Repair: `nextInDeliver` decides the `release-result` on the record it read and writes it with `saveGoal`, which refuses a goal written since with GOAL_STALE, as every derived write of `next` is refused. The new test `T0-RELEASE-TERMINAL-REPLAY R3 decision 2` runs that report and extension from inside the first goal write; it fails on 253afeed with `Missing expected exception` and passes on e7c63385. M1 to M4 and M6 were run again on e7c63385; each failed its named tests as listed above. The test file now shares one fixture wrapper, so its count fell.

Changed lines outside the card file after attempt 2: 142 of budget 150 (src/loop/controller.ts 10, src/core/types.ts 5, the test file 125, public-surface.txt 1, the fragment 1).

DoD on candidate e7c63385, by hand: exit 0. check:tree gives 470 pass, 0 fail; the three card files give 33 pass, 0 fail. The 175 impacted test files on e7c63385: exit 0, 3129 pass, 18 skipped, 0 fail.
