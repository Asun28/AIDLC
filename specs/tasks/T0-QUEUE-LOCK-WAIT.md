---
id: T0-QUEUE-LOCK-WAIT
title: "ReviewQueue takes the lock wait LeaseStore takes, and the refusals of review-release.test.ts wait 30 ms"
status: merged
branch: T0-QUEUE-LOCK-WAIT
worktree: D:\wt\AIDLC\T0-QUEUE-LOCK-WAIT
allow_paths:
  - src/coordination/review-queue.ts
  - tests/infra/review-queue-lock-wait.test.ts
  - tests/scenarios/review-release.test.ts
  - changelog.d/T0-QUEUE-LOCK-WAIT.md
  - specs/tasks/T0-QUEUE-LOCK-WAIT.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/review-queue-lock-wait.test.ts tests/infra/review-queue.test.ts tests/infra/review-queue-key.test.ts tests/scenarios/review-release.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The constructor of `ReviewQueue` (`src/coordination/review-queue.ts`) shall take an optional second argument `{ timeoutMs?: number }`, as `LeaseStore` does, and `section` shall pass it to `updateJson`; a queue built with one argument waits the 2,000 ms default as on main.
  - R2. In `tests/scenarios/review-release.test.ts` each call a test expects to be refused with `LOCKED` shall run through a `ReviewQueue` built on the fixture's queue directory with `{ timeoutMs: 30 }`, the holder of the section shall keep the fixture's queue, and no line that holds `assert` shall change.
  - R3. `changelog.d/T0-QUEUE-LOCK-WAIT.md` shall state the new optional argument and that no command passes it.
acceptance:
  - 1. `tests/infra/review-queue-lock-wait.test.ts`, new file. In a temporary queue directory that holds `_queue.json.lock` with the text `pid=<this process> at=<now> nonce=00000000`, with `Date.now` replaced for the call by a clock that advances 10 ms each time it is read and put back in `finally`, a mutation of `new ReviewQueue(dir, { timeoutMs: 30 })` throws a `StoreError` with code `LOCKED` after fewer than 20 reads of the clock; the directory's file names and the bytes of the lock file are the same before and after. RED on main, where the second argument is ignored and the refusal comes at the 2,000 ms deadline, after more than 60 reads; run the file with `node --test` for the RED, since the typecheck refuses the extra argument on main. [R1] [dod arm 3]
  - 2. `section` passes no `timeoutMs` for a queue built with one argument, and no file under `src/` passes the second argument (reviewer-verified against the diff; `git grep -n 'new ReviewQueue(' -- src` is pasted in the attempt evidence). [R1] [R3]
  - 3. `node --test tests/scenarios/review-release.test.ts` passes with the test names and the test count of main, and `git diff origin/main -- tests/scenarios/review-release.test.ts` changes no line that holds `assert` (reviewer-verified against the diff). [R2] [dod arm 3]
  - 4. The attempt evidence gives the durations, on main and on the candidate on one machine, of the eight lock-refusal tests among the fourteen of that file whose names start `acceptance 3` (lines 227, 241, 261, 298, 338, 356, 410 and 434 on main) (reviewer-verified). [R2]
  - 5. `tests/infra/review-queue.test.ts` and `tests/infra/review-queue-key.test.ts` pass unchanged, and `changelog.d/T0-QUEUE-LOCK-WAIT.md` holds one line in the form of `changelog.d/README.md`. [R1] [R3] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 120
tdd: true
forbid: [network, a change of the 2000 ms default of updateJson, removing or weakening an assertion]
non_goals:
  - "the 22 refusals that wait 2 s in seven other test files, which need no source change (issue 605)"
  - "an environment variable or a configuration key for the wait"
  - "passing the wait from any command"
hygiene: "Issue 604 (audit of 2026-11-29, index issue 600), accepted by both planners. Main at 71e98577: `ReviewQueue` is built with the directory alone (`review-queue.ts:54`) and `section` calls `updateJson` with no options (`:72`), so every refusal waits `opts.timeoutMs ?? 2_000` (`src/state/store.ts:186`); `LeaseStore` (`src/coordination/lease.ts:39-49`) takes `{ timeoutMs }`, and `GoalStore` (`src/state/goal-store.ts:19-21`) takes `{ lockTimeoutMs }` and passes it on as `timeoutMs`. On Linux CI (run 46201072582) the eight lock-refusal tests of review-release.test.ts take 68.3 s for 34 refusals at 2.0 s each, and the same on Windows shard 2. The refused calls of that file are the attempts handed to `refusedInSection` (line 188) and the two `const plain = fx.queue` sites (lines 206 and 301). `tests/scenarios/goal-update.test.ts:322` is the pattern in use for `GoalStore`. No test of the file asserts elapsed time."
doc_sync: none
---

# T0-QUEUE-LOCK-WAIT

## Deliverable
Issue 604. `ReviewQueue` accepts the optional lock wait the two other stores accept, and the test file whose 34 lock refusals each wait 2 s gives the refused actor a 30 ms wait: about 67 s less on Linux and on Windows, with every assertion kept.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/review-queue-lock-wait.test.ts tests/infra/review-queue.test.ts tests/infra/review-queue-key.test.ts tests/scenarios/review-release.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
`ReviewQueue` takes an optional second argument `{ timeoutMs }`, as `LeaseStore` does. Its lock section passes that wait to `updateJson`.

### Why / Intent
Issue 604. The lock-refusal tests of `review-release.test.ts` waited 2 s for each of 34 refusals. That cost about 68 s on Linux and on Windows CI.

### How / Behaviour
`section` passes the constructor's options to `updateJson`. A queue built with one argument passes no `timeoutMs` and waits the 2,000 ms default as before. The refused callers in `review-release.test.ts` now use a second queue on the same directory with a 30 ms wait.

### System impact
No command passes the new argument, so the CLI and the loop keep the 2 s wait. The `updateJson` default does not change.

### Security
No new input, secret or network access. The lock behaviour of every command is unchanged.

### Tests and review
New `tests/infra/review-queue-lock-wait.test.ts` proves the 30 ms refusal with a stepped clock. `review-release.test.ts` keeps its 34 test names and every `assert` line. Its eight lock-refusal tests went from 69,012 ms to 1,835 ms on one machine.

### Risk
Low. The change is one optional argument with a default that keeps the old behaviour.

### Ownership
Coordination layer, `src/coordination/review-queue.ts`, card T0-QUEUE-LOCK-WAIT.

### Docs
A changelog fragment records the new argument. No doc names the constructor's arguments.

## Attempt evidence

Measured on one Windows machine; main is the fork point 4d52b8f3.

| # | Proof | Result |
|---|---|---|
| 1 | `node --test tests/infra/review-queue-lock-wait.test.ts`. RED at c68c0b24 (on 4d52b8f3 source): fails with `the refusal came after 201 reads of the clock`. Candidate: pass 1 fail 0. | pass |
| 2 | `section` passes `this.lock`, which is `{}` for a one-argument queue, so no `timeoutMs`. `git grep -n 'new ReviewQueue(' -- src`: `src/cli/main.ts:533 new ReviewQueue(c.paths.reviewQueue)`, `src/cli/main.ts:1098 new ReviewQueue(c.paths.reviewQueue)`, `src/cli/main.ts:1108 new ReviewQueue(c.paths.reviewQueue).release(...)`, `src/cli/main.ts:1164 new ReviewQueue(c.paths.reviewQueue).resolveLost(...)`, `src/loop/card-runner.ts:333 new ReviewQueue(deps.paths.reviewQueue)`, `src/loop/controller.ts:147 new ReviewQueue(deps.paths.reviewQueue)`. None passes a second argument. | reviewer |
| 3 | `node --test tests/scenarios/review-release.test.ts`: tests 34, pass 34, fail 0 on main and on the candidate; the 34 test names are identical (diff of the TAP names empty). `git diff 4d52b8f3 -U0 -- tests/scenarios/review-release.test.ts` has 0 added or removed lines that hold `assert`. | pass |
| 4 | Durations in ms, main 4d52b8f3 / candidate: line 227 10102 / 239; 241 12130 / 310; 261 2052 / 78; 298 4064 / 99; 338 2067 / 69; 356 22224 / 538; 410 14341 / 451; 434 2032 / 50. Total 69,012 / 1,835. | reviewer |
| 5 | `tests/infra/review-queue.test.ts` and `tests/infra/review-queue-key.test.ts` unchanged and in the DoD; `tests/surface/changelog-fragments.test.ts` checks the one-line fragment. | DoD |
| 6 | `npm run typecheck` and `npm run check:tree` in the DoD. | DoD |

Guard sweep:

| Guard | Loosened form | Result |
|---|---|---|
| `section` passes `this.lock` to `updateJson` | call without `this.lock` | `review-queue-lock-wait.test.ts` fails: `the refusal came after 201 reads of the clock` |
| constructor default `lock = {}` | no default (`undefined`) | equivalent: `updateJson` defaults its `opts` parameter to `{}` when it receives `undefined`, so both forms give the 2,000 ms wait and no input can tell them apart |
