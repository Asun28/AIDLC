---
id: T0-HEALTH-SAMPLE-WINDOW
title: "OBSERVE counts a health signal only when its last sample is from the start of the observation window to the return of the health command, so a sample before the window or in the future neither delivers nor recovers (issue 1112)"
status: todo
branch: T0-HEALTH-SAMPLE-WINDOW
worktree: D:\wt\AIDLC\T0-HEALTH-SAMPLE-WINDOW
allow_paths:
  - src/core/health.ts
  - src/loop/release-runner.ts
  - tests/scenarios/health-op.test.ts
  - changelog.d/T0-HEALTH-SAMPLE-WINDOW.md
  - specs/tasks/T0-HEALTH-SAMPLE-WINDOW.md
dod_command: npm run typecheck && node --test tests/scenarios/health-op.test.ts tests/core/health.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `evaluateHealth` shall evaluate a signal whose `lastSampleAt` is before `window.from` as INSUFFICIENT_DATA, whatever its observed value.
  - R2. `evaluateHealth` shall evaluate a signal whose `lastSampleAt` is after a latest sample time that its caller passes, by default its `now`, as INSUFFICIENT_DATA, whatever its observed value.
  - R3. In OBSERVE, the release runner shall pass the time at which the signal source returned as the latest sample time of both of its evaluations, the one at the step's `now` and the one at the return time.
  - R4. A `lastSampleAt` equal to `window.from` or to the latest sample time shall count as inside the window.
  - R5. The staleness bound, the worse of the two evaluations, BREACH over INSUFFICIENT_DATA over PASS, the window end and the maximum wait shall decide as before for a sample inside the window.
  - R6. `changelog.d/T0-HEALTH-SAMPLE-WINDOW.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/health-op.test.ts`, new, T0-HEALTH-SAMPLE-WINDOW acceptance 1, the three rows of the issue. A production OBSERVE attempt of candidate c1 has the window T0 to T0 + 60 s. One declared signal `rate < 1` has 5 minimum samples and a 300 s staleness bound. At T0 + 60 s the health command reports the attempt's environment and candidate, 42 samples and 0.01, with `lastSampleAt` T0 - 1 s, T0 + 60 s or T0 + 60 s + 24 h. Two `next` calls give INSUFFICIENT_DATA twice, `observe` twice and an attempt in OBSERVE with disposition `pending` for rows 1 and 3. Row 2 gives PASS, `close`, `done` and disposition `delivered`. RED on 0190a1ef: row 1 gets PASS, `close`, `done`, DONE and `delivered`; row 3 gets the same once row 1 passes. Row 2 passes on the base. [R1] [R2] [dod arm 2]
  - 2. Same file, new, T0-HEALTH-SAMPLE-WINDOW acceptance 2. The command starts at T0 + 60 s and returns 50 s later. A sample taken 30 s or 50 s after the start, or at T0, gives PASS and `close`. A sample 1 ms after the return gives INSUFFICIENT_DATA and `observe`. With a recovery authorization, a breaching value (7.5) 30 s after the start gives BREACH and `recover`. The same value 1 ms before the window start or 1 ms after the return gives INSUFFICIENT_DATA and `observe`. A sample 1 s before the window start, read at T0 + 60 s, at 1 ms before the end of the maximum wait and at its end, gives `observe`, `observe` and `stop`, and the attempt ends STOP/release-health `insufficient health data within the maximum wait` with disposition `failed`. RED on 0190a1ef: the row 1 ms after the return gets PASS and `close`. [R1] [R2] [R3] [R4] [R5] [dod arm 2]
  - 3. Existing test `the staleness of a sample is judged when the health command has returned`. Two lines change, and nothing else of an existing test changes. Line 582, the breaching-sample block, stores its attempt with the window T0 - 5 min to T0 + 5 min. Line 596, the clock-set-back loop, stores its attempt with the window from 10 minutes before to 10 minutes after its start. Each sample of the two blocks then lies inside its window, and their assertions stay as they are. Without the two changes the BREACH assertion at line 589 fails, because its sample is 200 s before the window start. Every other test of the DoD files passes unchanged. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R5] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and its named tests fail. M1 no check of `window.from`: items 1 and 2. M2 no check of the latest sample time: items 1 and 2. M3 the evaluation at the step's `now` takes `now` as the latest sample time: item 2. M4 the start check only for a value within its threshold: item 2. M5 `<=` in place of `<` in the start check: item 2. M6 `>=` in place of `>` in the latest-time check: items 1 and 2. [R1] [R2] [R3] [R4]
  - 5. The changelog fragment meets R6, and `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 103
tdd: true
diagnosis:
  root_cause: "`evaluateSignal` (src/core/health.ts:43) compares `lastSampleAt` with `now` only for its age (:50-51). `evaluateHealth` (:59) puts `window` into the result (:72) and never compares a sample time with `window.from`. A sample before the window start but within `maxStalenessMs` passes. A sample time after `now` gives a negative age, which also passes. OBSERVE (src/loop/release-runner.ts:387) evaluates at the step's `now` and at the return time (:394-395), so both evaluations pass. PASS after the window end gives CLOSE (src/core/release-machine.ts:149), and CLOSE gives DONE `delivered`."
  same_class: "Every reader of `lastSampleAt` and every caller of the two functions. `HealthReport` (src/delivery/ops.ts:183) accepts any real time, and `healthSignals` (:224) copies it; the report has no window, so the check stays in the evaluation. An injected `signals` source (src/loop/release-runner.ts:35) goes through the same `evaluateHealth`; its scenario tests stamp samples at the fixture time, inside the window, and pass on the prototype. `windowElapsed` (src/core/health.ts:76) and the maximum wait (src/loop/release-runner.ts:400) compare the step's `now` with the window, not a sample time. `evaluateSignal` keeps its two-argument call (tests/scenarios/health-op.test.ts:557), which checks the age only. `aidlc monitor check` (src/maintain/bands.ts:85) reads sample values for control bands and decides an intent, not a delivery."
sweep: "Base: main 0190a1ef; main 0b15ce5c changes only specs/tasks/T1-TEXT-PILOT-HARNESS.md. Lines read with `grep -n` on the base. The prototype ran every test file that names OBSERVE, ReleaseRunner, `opsConfigured` or the health functions: tests/core/health, tests/core/release-machine, tests/infra/ops, tests/infra/exec-cmd-argv, tests/infra/exec-sync-tree, 12 files under tests/scenarios (release, release-lease, release-reissue, release-report-step, release-publication, health-op, checkpoint-packet, goal-close-stages, goal-owed, journal-lock-refusal, op-clock, ops-cwd) and 3 under tests/surface: 274 pass, 3 skipped, 0 fail. The DoD passed in the prototype, exit 0. `aidlc cards impact` also lists tests/surface/grace-once, ledger-open-sets and removed-surface for release-runner.ts: 28 pass. It lists one open card on these paths: T0-ASYNC-DEPLOY-NO-ID also changes src/loop/release-runner.ts (the issue and reconcile paths, not OBSERVE), so the two run in separate lanes. The four running lanes (T0-AUDIT-TEST-GAPS, T0-REPRO-EVIDENCE-BIND, T0-SHIP-REQUEST-STAGE, T0-SHIP-CI-NARRATIVE) share no path with this card."
forbid:
  - network
  - "a change to an existing line of a test file other than the two lines that acceptance 3 names"
  - "a new file under src/"
non_goals:
  - "option B of the issue: the health report does not state its interval, and no coverage of the declared window is required"
  - "clock skew between the health source and aidlc: a sample time after the return of the command is INSUFFICIENT_DATA, however small the difference"
  - "a probe that returns before the window starts: its samples are INSUFFICIENT_DATA, and the attempt keeps observing until the maximum wait"
hygiene: "Issue 1112, option A. Prototype on 0190a1ef: 82 changed lines outside the card file (src/core/health.ts 12, src/loop/release-runner.ts 5, the test file 64, the fragment 1). Budget 103 is 125% of 82, rounded up. RED, Windows, Node 22.23.1: `node --test --test-name-pattern T0-HEALTH-SAMPLE-WINDOW tests/scenarios/health-op.test.ts` exits 1, 2 of 2 tests fail. Item 1 row `T0 - 1s`: deepStrictEqual gets [['PASS'], ['close', 'done'], 'DONE', 'delivered'], expected [['INSUFFICIENT_DATA', 'INSUFFICIENT_DATA'], ['observe', 'observe'], 'OBSERVE', 'pending']. Item 2 row `a sample 1 ms after the command returns`: gets [['PASS'], 'close', 'CLOSE']. Each mutant of item 4 failed its named tests in the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test `cards impact` lists for release-runner.ts before R3); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T0-BASE-SYNC-CLEAN-MERGE (the new tests spawn no git process). Older: T0-BOARD-OWNER-WAIT (each same_class reader is changed or shown to agree); T0-INTAKE-TARGET-2 (acceptance 3 moves two windows and keeps every assertion)."
doc_sync: "docs/OPERATIONS.md, the OBSERVE paragraph after `PASS after the window has elapsed moves the attempt to CLOSE`: state that a signal whose last sample time is before the window start or after the health command returned is INSUFFICIENT_DATA. docs/DELIVERY-OPS.md, Health, after the `lastSampleAt` sentence: the same rule. changelog.d/T0-HEALTH-SAMPLE-WINDOW.md."
---

# T0-HEALTH-SAMPLE-WINDOW

Issue: 1112

## Deliverable
A production release attempt is delivered on health only from samples taken in its own observation window. A sample before the window start, or after the health command returned, is INSUFFICIENT_DATA, so it causes neither CLOSE nor RECOVER.

## Context
OBSERVE judges a sample only by its age. A cached measurement of the same candidate from before the rollout passes while it is within the staleness bound. A timestamp a day ahead gives a negative age and also passes. The issue's option A checks the sample time against the window start and the return of the health command. A sample taken while the command runs still counts. BREACH keeps its precedence for a sample inside the window, and the maximum wait still bounds missing data.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/health-op.test.ts tests/core/health.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on main 0190a1ef they fail as each states. Item 3 holds every other existing test of the DoD files.

## PR summary

### What
OBSERVE counts a health signal only when its last sample time lies from the window start to the return of the health command. A sample before the window start or after the return is INSUFFICIENT_DATA, so it neither closes nor recovers the attempt.

### Why / Intent
Issue 1112, option A. A cached sample from before the rollout passed while it was within the staleness bound. A sample time a day ahead gave a negative age and also passed. Either one could deliver a release attempt on health that was not measured in its window.

### How / Behaviour
Read `src/core/health.ts` first. `evaluateSignal` takes optional `bounds` (`from`, `latest`) and returns INSUFFICIENT_DATA for a last sample outside them, before the staleness and threshold checks. `evaluateHealth` takes a fifth parameter `latest`, by default its `now`, and passes `window.from` and `latest` as the bounds. `ReleaseRunner` OBSERVE passes `returnedAt` as `latest` to both of its evaluations. The two-argument `evaluateSignal` call checks the age only, as before.

### System impact
A sample inside the window decides as before: staleness, the worse of the two evaluations, BREACH over INSUFFICIENT_DATA over PASS, the window end and the maximum wait.
CLI/API/state compatibility: `evaluateHealth` and `evaluateSignal` gain optional trailing parameters; existing calls compile and behave as before. No stored record changes.
Performance and resource lifetime: Not applicable: two comparisons per signal; no process, file or lock is added.
Concurrency and locking: Not applicable: pure functions.

### Security
The change adds no new input path. `lastSampleAt` already comes from the health report, which `HealthReport` validates as a real time.
Permissions and trust boundaries: Not applicable: no new command, file access or process.
Untrusted input: the check narrows what a health report can prove; it accepts no new input.
Secrets and personal data: Not applicable.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/health-op.test.ts` gains one test per row of acceptance 1 and 2. Acceptance 3 moves the window of two existing blocks so their samples lie inside it.
Failure cases: each mutant of acceptance 4 failed its named tests; the Attempt evidence lists them.
Evidence and verification limits: the DoD passed on Windows, Node 22.23.1. The full suite runs in CI only.

### Risk
Low to medium. A health source whose sample times run ahead of the aidlc clock now gets INSUFFICIENT_DATA until the maximum wait stops the attempt.
Failure and detection: such an attempt ends STOP/release-health `insufficient health data within the maximum wait` with disposition `failed`; the signal detail names the sample time and the bounds.
Rollback and state recovery: revert the merge commit. The change leaves no state behind.

### Ownership
Card T0-HEALTH-SAMPLE-WINDOW, issue 1112.

### Docs
`changelog.d/T0-HEALTH-SAMPLE-WINDOW.md`. At CLOSE, doc_sync: `docs/OPERATIONS.md` OBSERVE paragraph and `docs/DELIVERY-OPS.md` Health.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/health-op.test.ts`, three tests `T0-HEALTH-SAMPLE-WINDOW acceptance 1: a sample at ...`; RED on d2fe8be6 (base 02af468e): rows `T0 - 1s` and `T0 + 60s + 24h` get [['PASS'], ['close', 'done'], 'DONE', 'delivered'] | rows 1 and 3 RED, row 2 pass on base; all pass on candidate |
| 2 | same file, eight tests `T0-HEALTH-SAMPLE-WINDOW acceptance 2: ...`; RED on d2fe8be6: 1 ms after the return gets PASS and `close`; the breaching rows 1 ms before the start and 1 ms after the return get BREACH and `recover`; the maximum-wait row gets `close` at once | 4 RED on base; all pass on candidate |
| 3 | `git diff origin/main...HEAD -U0 -- tests/`: lines 582 and 596 change, the rest is appended after the last existing test | pass on candidate |
| 4 | mutants in `git archive` copies of 924083c1 with a node_modules junction, `node --test tests/scenarios/health-op.test.ts`: M1 fails acc 1 (T0 - 1s) and acc 2 (breach 1 ms before start, maximum wait); M2 fails acc 1 (+24h) and acc 2 (1 ms after return, breach 1 ms after return); M3 fails acc 2 (30 s after start, at return) and `aidlc release next closes an observed attempt`; M4 fails acc 2 (breach 1 ms before start); M5 fails acc 2 (at the window start) and 8 existing tests; M6 fails acc 1 (T0 + 60s), acc 2 (at return) and 10 existing tests | each fails its named tests |
| 5 | `tests/surface/changelog-fragments.test.ts` in the DoD | pass |
| 6 | `npm run typecheck` (with `check:tree`, 470 tests) in the DoD | pass |

Guard sweep (guards the change adds, each loosened alone): `at < from` removed (M1), `at > latest` removed (M2), start check only for a value within its threshold (M4), `<=` for `<` (M5), `>=` for `>` (M6), early evaluation with `latest = now` (M3); each fails the tests above.

Premises on the current base 02af468e: after PR 1153, the cited release-runner lines moved by one (OBSERVE at :388, the two evaluations at :395-396, the maximum wait at :401); the diagnosis holds. Lines 582, 589 and 596 of the test file are as the card states. Impact sweep on the candidate: tests/core/health, release-machine, tests/infra/ops, exec-cmd-argv, exec-sync-tree, the six tests/scenarios/release*.test.ts files (release-async-no-id included), health-op, checkpoint-packet, goal-close-stages, goal-owed, journal-lock-refusal, op-clock, ops-cwd, tests/surface/grace-once, ledger-open-sets, removed-surface: 297 pass, 3 skipped, 0 fail.

Size: 96 changed lines outside the card file (budget 103): src/core/health.ts 9+3, src/loop/release-runner.ts 3+2, the test file 76+2, the fragment 1.
