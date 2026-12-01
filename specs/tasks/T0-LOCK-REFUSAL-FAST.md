---
id: T0-LOCK-REFUSAL-FAST
title: "The 22 expected LOCKED refusals of seven scenario files wait 30 ms, not 2 s"
status: merged
branch: T0-LOCK-REFUSAL-FAST
worktree: D:\wt\AIDLC\T0-LOCK-REFUSAL-FAST
allow_paths:
  - tests/scenarios/review-rule-goal.test.ts
  - tests/scenarios/t0-flow.test.ts
  - tests/scenarios/review-block.test.ts
  - tests/scenarios/r3-fallback.test.ts
  - tests/scenarios/second-pass.test.ts
  - tests/scenarios/base-sync-review.test.ts
  - tests/scenarios/adopt-merge.test.ts
  - specs/tasks/T0-LOCK-REFUSAL-FAST.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/review-rule-goal.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-block.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/adopt-merge.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In each test listed under Deliverable, every call the test expects to be refused with `LOCKED` (22 on main dafc48b1) shall run through `new GoalStore(fx.paths, { lockTimeoutMs: 30 })`, called directly or as the `store` of the `GoalController` or `CardRunner` that makes the call, as `tests/scenarios/goal-update.test.ts:322` does; in adopt-merge, through a `CardRunner` whose `leases` is `new LeaseStore(fx.paths.leases, { timeoutMs: 30 })`. That actor's other deps are the objects the test passes on main.
  - R2. A lock holder that is an actor (in review-rule-goal, the ruling through `fx.controller`) shall keep the fixture's stores, and `makeFixture` (`tests/scenarios/_harness.ts:61-62`), `src/` and every line that holds `assert` stay as on main.
acceptance:
  - 1. Each of the seven files passes alone with the top-level test names and count of main (review-rule-goal 10, t0-flow 111, review-block 23, r3-fallback 38, second-pass 18, base-sync-review 11, adopt-merge 8); the attempt evidence pastes the TAP summary of each run and an empty diff of the sorted name lists. [R1] [R2] [dod arm 3]
  - 2. `git diff origin/main --stat` lists only the seven files and this card; `git diff origin/main -U0 -- tests/` adds or removes no line that holds `assert` (reviewer-verified). [R2]
  - 3. Refusal log, the hook outside the worktree and never committed: a `module.register` load hook, loaded through `NODE_OPTIONS` so CLI children load it too, that in the wait loop of `updateJson` (`src/state/store.ts:221-234`) logs each wait with the lock path, `opts.timeoutMs`, the ms waited, its end (`LOCKED` or the lock taken) and the stack. Over the seven files, main gives 22 `LOCKED` with no `timeoutMs` (2,000 to 2,045 ms each) and no other wait; the candidate gives 22 `LOCKED` in the same tests, each with 30 (the adopt-merge one on a `leases` lock, the others on a goal or card-run lock), and no other wait. Counts per file in the attempt evidence. [R1] [R2]
  - 4. The attempt evidence gives, for each file run alone on main and on the candidate on one machine, the wall time and the summed `duration_ms` of its listed tests, and compares the drop of the 14 tests' sum with the about 43 s of waits removed (22 x 1.97 s), explaining any gap; no threshold (reviewer-verified). [R1]
  - 5. Wiring, reviewer-verified against the diff and listed in the attempt evidence per test (actor, line, store): the 30 ms `GoalStore` or `LeaseStore` reaches only actors that make a listed refused call (such an actor may make the test's other calls); every lock holder that is an actor keeps the fixture's stores, among them the holding rulings of `review-rule-goal.test.ts` (`:336`, `:370`, `:397`, the last two through the `rule` helper at `:113`, `fx.controller`); every other dep of a new actor is the object the test passed on main. [R1] [R2]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 140
tdd: false
sweep: "Main dafc48b1, the refusal log of item 3 over the seven files: 22 `LOCKED`, 9 on the goal lock (`GoalStore.updateGoal`, `goal-store.ts:74`), 12 on the card-run lock (`updateCardRun`, `:120`), 1 on a card lease lock (`LeaseStore.update`, `lease.ts:49`); every one waited the 2,000 ms default (`store.ts:221`) and no wait ended in a taken lock, so no test waits for a lock for another reason."
forbid: [network, a change under src/, a change of tests/scenarios/_harness.ts, removing or weakening an assertion, an environment variable or a global for the wait]
non_goals:
  - "a `lockTimeoutMs` option on `makeFixture` (issue 605, alternative A)"
  - "lock refusals in other test files"
  - "the journal lock, whose wait takes no option; none of the 22 is a journal refusal"
hygiene: "Issue 605 (audit of 2026-11-29, index 600). tdd is false: no behaviour changes; the proof is the same names and count, unchanged asserts, the refusal log and a shorter run. The issue says 12 tests; main has 14 (r3-fallback's two reach one helper). Budget, added plus deleted in the run's diff (the card is registered on main before it): about 85 in the seven test files (14 actor sites, three helpers taking a store or leases option, imports) and about 50 of attempt evidence; T0-QUEUE-LOCK-WAIT changed 60 lines for its one file. Where the refused call sits inside an assert line (`assert.throws(() => runner.next(...))`), build the actor that line names with the 30 ms store; item 3 shows its other calls take their lock at once. No changelog fragment: `changelog.d/README.md` records a behaviour change and this card has none (precedent T0-DEAD-PID-TESTS-2). `review-rule-goal.test.ts:410` cites `t0-flow.test.ts:1995` for the store update, which is at `:1998` on main; point the comment at that update's line in the candidate. Another lane adds a new goal-intake scenario file; no shared file. Main dafc48b1, Windows, Node 22.23.1, each file alone, wall time: review-rule-goal 83.1 s, t0-flow 90.3 s, review-block 19.3 s, r3-fallback 23.8 s, second-pass 72.6 s, base-sync-review 15.3 s, adopt-merge 9.9 s (314.1 s); the 14 listed tests 72.2 s, of which the 22 waits are about 44 s. DoD on main: exit 0 in 116.5 s (check:tree 102 tests, the seven files 219)."
doc_sync: none
---

# T0-LOCK-REFUSAL-FAST

## Deliverable
Issue 605, its Recommended fix. The tests (main dafc48b1, line of the test, refusals):
- `review-rule-goal.test.ts`: :306 "R3 decision 1, F1" (4, `land(fx, ...)` at :328), :363 "R3 decision 1, F2" (1, `s.rule` in the overlap at :369), :381 "R3 decision 2, F1" (4, `land` at :396).
- `t0-flow.test.ts`: :1130 "T1-REVIEW-FINDINGS: an R2 block records findings" (1, :1201), :2382 "T1-REVIEW-FINDINGS-3 R3 decision 1: a formal result whose commit lost" (1, :2401), :2423 "T1-REVIEW-FINDINGS-3 R2 cycle 1 round 1" (2, :2447 and the release of `empty` at :2466), :2487 "T1-REVIEW-FINDINGS-3 R2 cycle 1 round 2" (2, :2514, :2534).
- `review-block.test.ts`: :579 "T1-REVIEW-FINDINGS-4 acceptance 15: a pre-dispatch re-read" (1, :598), :673 "T1-REVIEW-FINDINGS-4 R3 decision 1: the transient-CI branch" (1, :711).
- `r3-fallback.test.ts`: :496 "a result retained from its envelope" and :509 "a reservation with no envelope past the timeout", 1 each through `retainedHigh` (:476, call at :483).
- `second-pass.test.ts`: :259 "T1-R3-SECOND-PASS acceptance 3: a second-pass verdict committed later" (1, :268).
- `base-sync-review.test.ts`: :290 "R3: a base-sync decision whose commit lost the lock" (1, :296).
- `adopt-merge.test.ts`: :133 "T0-ADOPT-EXTERNAL-MERGE acceptance 2:", row "R3 the card lease section is held" (1, :166).

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary
### What
Fourteen scenario tests expect 22 lock refusals. Each refused call now waits 30 ms for the lock, not 2 s.
### Why / Intent
Issue 605. The 22 waits took about 44 s of each full suite run and proved nothing more than a 30 ms wait.
### How / Behaviour
The actor of each refused call gets a `GoalStore` with `lockTimeoutMs: 30`, or a `LeaseStore` with `timeoutMs: 30` in adopt-merge. Lock holders keep the fixture stores. No assert line changes.
### System impact
Tests only. `src/` and `tests/scenarios/_harness.ts` do not change.
### Security
No change.
### Tests and review
Each file passes alone with the test names and count of main. A load hook logged 22 LOCKED refusals at 30 ms and no other lock wait. R3 reviews the candidate.
### Risk
Low. A refused call that becomes a wait for a real holder would show as a test failure.
### Ownership
The aidlc loop maintainers.
### Docs
None. No behaviour changes, so there is no changelog fragment.

## Attempt evidence
Attempt 1: test commit 68209326 (base abd512a1), merged with origin/main ea3f4a0b, which adds only card files. Logs and TAP files: the card's scratch folder (`cand-waits-*`, `t2main-*`, `t2cand-*`, `sweep-*`).

| Item | Proof | Result |
|---|---|---|
| 1 | Each file alone, main then candidate: `node --test --test-reporter=tap tests/scenarios/<file>.test.ts`. The TAP summary of each of the 14 runs is pasted below. Names: `node tapnames.mjs <tap>` (top-level status and name) piped to `cut -f1,3` and `sort` per side, then `diff`, pasted below: exit 0 and no output for all seven. | pass |
| 2 | `git diff origin/main --stat`: the seven test files and this card. `git diff origin/main -U0 -- tests/` adds or removes no line that holds `assert`. | pass |
| 3 | Hook `hook-loader-waits.mjs` through `NODE_OPTIONS`. Main: 22 LOCKED, `timeoutMs` default, 2,000 to 2,045 ms. Candidate: 22 LOCKED, `timeoutMs` 30, 30 to 46 ms, the same tests; no other wait. Per file: review-rule-goal 9 (goal lock), t0-flow 6, review-block 2, r3-fallback 2, second-pass 1, base-sync-review 1 (card-run lock), adopt-merge 1 (`leases` lock). | pass |
| 4 | One machine, main then candidate for each file; table below. The 14 listed tests drop by 46.6 s (68.9 to 22.3); the logged waits drop by 43.5 s (44.3 to 0.8). The 3.1 s gap and the larger wall drops come from load: other lanes ran on the machine, and main's t0-flow took 149 s here against 90 s in the drafter's run. | pass |
| 5 | Wiring, candidate lines below. | pass |
| 6 | DoD at 0046df4f: exit 0; typecheck clean; check:tree 102/102 pass; the seven files 219/219 pass, 0 fail; 71 s (main 116.5 s). | pass |

| File | TAP tests = pass (main, cand) | Name diff | Wall s main / cand | Listed `duration_ms` sum, s, main / cand |
|---|---|---|---|---|
| review-rule-goal | 10, 10 | 0 lines | 69.6 / 51.8 | 29.3 / 10.1 |
| t0-flow | 111, 111 | 0 lines | 149.0 / 98.0 | 16.8 / 3.1 |
| review-block | 23, 23 | 0 lines | 17.0 / 11.8 | 4.8 / 0.8 |
| r3-fallback | 38, 38 | 0 lines | 20.7 / 16.9 | 4.6 / 0.7 |
| second-pass | 18, 18 | 0 lines | 82.2 / 57.9 | 4.5 / 2.4 |
| base-sync-review | 11, 11 | 0 lines | 15.0 / 12.3 | 3.4 / 1.3 |
| adopt-merge | 8, 8 | 0 lines | 9.0 / 7.6 | 5.4 / 3.9 |

TAP summaries (main, then candidate) and the name diff of each file; a name list holds the top-level tests and a `count` line:
```
review-rule-goal main: # tests 10 # suites 0 # pass 10 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 69214.1236
review-rule-goal cand: # tests 10 # suites 0 # pass 10 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 50958.2113
$ diff nm-main-review-rule-goal.txt nm-cand-review-rule-goal.txt  # exit 0, 0 bytes of output, 11 lines each
t0-flow main: # tests 111 # suites 0 # pass 111 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 148335.7391
t0-flow cand: # tests 111 # suites 0 # pass 111 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 97593.7772
$ diff nm-main-t0-flow.txt nm-cand-t0-flow.txt  # exit 0, 0 bytes of output, 112 lines each
review-block main: # tests 23 # suites 0 # pass 23 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 16849.3026
review-block cand: # tests 23 # suites 0 # pass 23 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 11692.1388
$ diff nm-main-review-block.txt nm-cand-review-block.txt  # exit 0, 0 bytes of output, 24 lines each
r3-fallback main: # tests 38 # suites 0 # pass 38 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 20543.4797
r3-fallback cand: # tests 38 # suites 0 # pass 38 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 16812.2851
$ diff nm-main-r3-fallback.txt nm-cand-r3-fallback.txt  # exit 0, 0 bytes of output, 39 lines each
second-pass main: # tests 18 # suites 0 # pass 18 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 82136.1179
second-pass cand: # tests 18 # suites 0 # pass 18 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 57809.1109
$ diff nm-main-second-pass.txt nm-cand-second-pass.txt  # exit 0, 0 bytes of output, 19 lines each
base-sync-review main: # tests 11 # suites 0 # pass 11 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 14866.8708
base-sync-review cand: # tests 11 # suites 0 # pass 11 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 12164.0874
$ diff nm-main-base-sync-review.txt nm-cand-base-sync-review.txt  # exit 0, 0 bytes of output, 12 lines each
adopt-merge main: # tests 8 # suites 0 # pass 8 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 8914.0064
adopt-merge cand: # tests 8 # suites 0 # pass 8 # fail 0 # cancelled 0 # skipped 0 # todo 0 # duration_ms 7509.6124
$ diff nm-main-adopt-merge.txt nm-cand-adopt-merge.txt  # exit 0, 0 bytes of output, 9 lines each
```

Wiring (actor, line, store); every other dep is the object the test passed on main:
- review-rule-goal: `impatient(fx)` (:26) gives a fixture copy with a 30 ms `GoalStore` and a `GoalController` on it. Refused: `land(slow, ...)` :336, `s.rule(..., slow)` :378 through `controller` of `rule` :120, `land(slow, ...)` :406. Holders keep `fx.controller`: :344, :379, :407.
- t0-flow: `mk('ship', 30 ms store)` :1152 (`strict` keeps `fx.store`); `runner` :2397, `runner` and `empty` :2440 and :2464, `runner` :2512.
- review-block: `impatientRunner` :26, used at :593 and :687.
- r3-fallback: `atReview(..., { lockTimeoutMs: 30 })` only in `retainedHigh` :480. base-sync-review: `atBaseSync({ lockTimeoutMs: 30 })` :294. second-pass: `runnerFor(..., 30 ms store)` :264.
- adopt-merge: row "R3 the card lease section is held" :167, `leases: new LeaseStore(fx.paths.leases, { timeoutMs: 30 })`, through `adopt` :101 and `runnerWith` :66.

Guard sweep:
- `opts.lockTimeoutMs === undefined ? fx.store : new GoalStore(...)` (r3-fallback, base-sync-review). Loosened to `fx.store`: both files pass, and the item 3 log shows the 3 refusals at the 2 s default; no test catches it, the log does. Loosened to 30 ms always: `equivalent:` the files make no other lock wait, so no input tells a 30 ms store from a 2 s one there.
- The defaults `store = fx.store`, `leases = fx.leases`, `controller = fx.controller`: the same two loosenings, the same result by the same log.
