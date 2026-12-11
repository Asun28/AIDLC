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
