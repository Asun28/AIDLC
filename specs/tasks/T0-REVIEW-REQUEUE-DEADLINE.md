---
id: T0-REVIEW-REQUEUE-DEADLINE
title: "T0-REVIEW-REQUEUE-DEADLINE: a review request requeued or joined after `aidlc goal extend` carries the caller's deadline, so admission does not cancel it under the old one"
status: merged
branch: T0-REVIEW-REQUEUE-DEADLINE
allow_paths:
  - src/coordination/review-queue.ts
  - src/loop/card-runner.ts
  - tests/infra/review-queue.test.ts
  - tests/scenarios/review-requeue-deadline.test.ts
  - changelog.d/T0-REVIEW-REQUEUE-DEADLINE.md
  - specs/tasks/T0-REVIEW-REQUEUE-DEADLINE.md
dod_command: npm run typecheck && node --test tests/infra/review-queue.test.ts tests/scenarios/review-requeue-deadline.test.ts tests/scenarios/review-release.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/review-block.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `ReviewQueue.requeue` shall take an optional `deadline` after `now`; given one, the requeued request shall carry it; omitted, the request shall keep its stored deadline.
  - R2. When `enqueue` joins a `queued` or `retry-after` request whose deadline is earlier than `input.deadline`, it shall store `input.deadline` on the request, whether or not the requester is new.
  - R3. When `enqueue` joins a `running` or `lost` request, or a request whose deadline is not earlier than `input.deadline`, it shall leave the stored deadline unchanged.
  - R4. Both `requeue` calls of `src/loop/card-runner.ts` (the ship at :1960 and the formal review at :2648) shall pass `run.deadline`.
  - R5. `changelog.d/T0-REVIEW-REQUEUE-DEADLINE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/review-queue.test.ts`. A request completed under deadline D1 and requeued at a time past D1 with deadline D2 is admitted, and the stored request carries D2. Requeued with no deadline, it keeps D1. [R1] [dod arm 2]
  - 2. `tests/infra/review-queue.test.ts`. A request held `retry-after` under D1, joined by its own requester past D1 with D2, is admitted with D2 stored. A join of a new requester with a later deadline stores it too. A join with an earlier deadline, and a join of a `running` or `lost` request with D2, leave the stored deadline as it was. After `resolveLost(key, { found: false })`, its requester joining past D1 with D2 stores D2, and the request is admitted. [R2] [R3] [dod arm 2]
  - 3. `tests/scenarios/review-requeue-deadline.test.ts`, ship path. After a transient CI failure and its reconciliation, `aidlc goal extend` moves the card deadline. The fixture clock passes the old deadline. `card next` then returns `close`, and the request carries the new deadline. On main it returns `wait` on `review-pool:default:empty`. [R4] [dod arm 2]
  - 4. `tests/scenarios/review-requeue-deadline.test.ts`, formal path. A command reviewer returns no verdict on decision 1. The goal is extended, and the clock passes the old deadline. The retry of `review r3` is dispatched and passes. On main it throws `ReviewPoolWaitError` with status `empty`. [R4] [dod arm 2]
  - 5. Every other test of the DoD files passes with no line changed. [dod arm 2]
  - 6. Reviewer-verified against the diff: the fragment states the deliverable in one line. [R5]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "A review request's deadline is written only when `enqueueInSection` creates the request (src/coordination/review-queue.ts:206). `requeue` copies the request with `...r` (:219), and a join returns or rewrites the request with its stored deadline (:186-191). After `goal extend` moves `run.deadline`, the next call for the same key keeps the first deadline, and `admitInSection` cancels the request (:259-264)."
  same_class: "Checked every path that reuses a stored request: `requeue` (:215), the join branch of `enqueueInSection` (:184-191), and `resolveLost` with no result (:313), which requeues to `queued` and is then joined by the caller's next `enqueue` (covered by R2). `hold` keeps the request and its deadline until that join. A `cancelled` request is replaced by a new one with `input.deadline` (:184), so it is not affected."
sweep: "Reviewed at main c7b7276d. Callers of `requeue`: src/loop/card-runner.ts:1960 and :2648; tests/scenarios/review-release.test.ts:250, :376, :429; tests/scenarios/t0-flow.test.ts:2769, :3206. The test callers pass `(key, now)` and stay valid under R1. `run.deadline` moves on `goal extend` (src/loop/controller.ts:1189-1199) and both card-runner `enqueue` calls already pass it (:1956, :2647). Probes on main (scratch, not committed) reproduced items 1 to 4: the ship path returned `wait` on `review-pool:default:empty`, the formal path threw `ReviewPoolWaitError`, and both queue rows ended `cancelled` with `deadline passed before admission`."
non_goals:
  - "a deadline per requester: a request keeps one deadline, as now"
  - "per-requester deadline tracking: a join keeps the later deadline, and `requeue` writes the caller's deadline even when it is earlier than the stored one"
  - "docs: neither docs/ARCHITECTURE.md nor docs/OPERATIONS.md states how a request's deadline is set, and `goal extend` already promises the card the new deadline"
hygiene: "From issue 931. Estimate (added plus deleted): review-queue.ts 14, card-runner.ts 4, review-queue.test.ts 60, the new scenario file 66, changelog 1; total 145, counted on the drafts in _local/T0-REVIEW-REQUEUE-DEADLINE-consensus. card-runner.ts is covered by verify-card-run-writes; the change adds no card-run write or journal append, so fault-points.test.ts runs in the DoD and the sync commit moves at CLOSE. Lessons checked (docs/LESSONS.md, ten newest on 2026-12-09): T0-SHIP-LOST-APPEND-FAILED, read an operation before a second ship; T0-FOLLOWUP-SECRET-CHECK, every added and deleted line counts. Time the whole DoD against the 540 s limit before `card attempt`."
---

# T0-REVIEW-REQUEUE-DEADLINE

## Deliverable
A review request requeued or joined after `aidlc goal extend` is admitted under the run's new deadline, not cancelled under the first one.

From issue 931.

## Context
On 2026-12-09, R3 decision 3 of T0-PRE-REVIEW-SCHEMA-ARG requeued a request that still held the deadline 2026-12-08T18:02:47Z after an extension to 21:30Z. The queue cancelled it as `deadline passed before admission`. A retry created a new request and ran. Each extension that re-reviews an unchanged candidate costs one wasted call. No verdict was wrong.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/review-queue.test.ts tests/scenarios/review-requeue-deadline.test.ts tests/scenarios/review-release.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/review-block.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass. On c7b7276d with the draft regression tests added and production code unchanged, items 1 to 4 gave six failing tests (four unit rows, two scenarios), 266 passing, exit 1 (_local/T0-REVIEW-REQUEUE-DEADLINE-consensus/red-main.txt). BUILD still records its own RED receipt.

## Budget
| Part | Lines |
|---|---|
| `src/coordination/review-queue.ts` | 14 |
| `src/loop/card-runner.ts` | 4 |
| `tests/infra/review-queue.test.ts` | 60 |
| `tests/scenarios/review-requeue-deadline.test.ts` | 66 |
| Changelog fragment | 1 |
| Margin | 5 |

## PR summary

### What
A review request that is requeued or joined after `aidlc goal extend` now carries the run's new deadline. Admission no longer cancels it as `deadline passed before admission`.

### Why / Intent
Issue 931. On 2026-12-09 a requeued R3 request kept its first deadline after an extension, and the queue cancelled it. Each such extension cost one wasted review call. Per-requester deadlines were not taken: a request keeps one deadline.

### How / Behaviour
`ReviewQueue.requeue` takes an optional `deadline` and writes it on the requeued request. `enqueue` stores a later caller deadline on a joined `queued` or `retry-after` request. Running and lost requests, and an earlier deadline, keep the stored deadline. Both `requeue` calls in `src/loop/card-runner.ts` pass `run.deadline`.
Read `src/coordination/review-queue.ts`, then `src/loop/card-runner.ts`.

### System impact
Callers of `requeue` with two arguments behave as before.
CLI/API/state compatibility: no command, option or record schema changes. Stored requests keep their shape; only the `deadline` value can change.
Performance and resource lifetime: a join by the same requester now writes the request file when it extends the deadline. Nothing else is started or kept.
Concurrency and locking: both writes stay inside the existing queue lock section. A repeated call with the same deadline writes nothing new.

### Security
Permissions and trust boundaries: Not applicable: no new path, command or permission.
Untrusted input: Not applicable: the deadline comes from the stored card run, not from user input.
Secrets and personal data: Not applicable: no new log, error or record field.
Dependency changes: Not applicable: no package change.

### Tests and review
`tests/infra/review-queue.test.ts` adds four tests for acceptance items 1 and 2. `tests/scenarios/review-requeue-deadline.test.ts` drives the ship path and the formal review path past the old deadline.
Failure cases: an earlier deadline, a running request and a lost request each keep the stored deadline; each has an assertion.
Evidence and verification limits: the DoD command passes in the card worktree on Windows; see Attempt evidence. CI runs the full suite and the build.

### Risk
Low. The change only moves a deadline later on a waiting request, or to the caller's deadline on a requeue.
Failure and detection: a wrong deadline shows as a cancelled request with `deadline passed before admission` in `aidlc review status`.
Rollback and state recovery: revert the commit. Stored requests stay valid; a later deadline expires at its own time.

### Ownership
Card T0-REVIEW-REQUEUE-DEADLINE, goal g-20261208210034-947947, issue 931.

### Docs
Not applicable: neither docs/ARCHITECTURE.md nor docs/OPERATIONS.md states how a request deadline is set. `changelog.d/T0-REVIEW-REQUEUE-DEADLINE.md` holds the changelog line.

## Attempt evidence

RED: commit 2f154869 (tests only, on base 05025736), raw TAP `C:\Users\Admin\AppData\Local\Temp\claude\s\788118187628\scratchpad\T0-REVIEW-REQUEUE-DEADLINE\red.txt`. Six tests fail, 38 pass, exit 1: four unit tests on the stored deadline, the ship scenario on `wait`, the formal scenario on `ReviewPoolWaitError` (pool `default` empty).

| Item | Proof | Result |
|---|---|---|
| 1 | `review-queue.test.ts` `acceptance 1: a request requeued past D1 with D2 ...` | RED on base, pass on candidate |
| 2 | `review-queue.test.ts` the three `acceptance 2` tests | RED on base, pass on candidate |
| 3 | `review-requeue-deadline.test.ts` `acceptance 3` | RED on base (`wait`), pass on candidate |
| 4 | `review-requeue-deadline.test.ts` `acceptance 4` | RED on base (`ReviewPoolWaitError`), pass on candidate |
| 5 | DoD: every other test of the DoD files, no line changed | pass |
| 6 | `changelog-fragments.test.ts`; the changelog line | pass, reviewer-verified |

Guard sweep (worktree, each form written over the candidate, `review-queue.test.ts` and `review-requeue-deadline.test.ts` run, the file restored):

| Loosened form | Failing tests |
|---|---|
| extend in any state (state test dropped) | acceptance 2 rows 3 and 4 (running, lost) |
| `queued` only | acceptance 2 row 2 (retry-after) |
| `retry-after` only | acceptance 2 rows 3 and 4 |
| no deadline comparison | acceptance 2 row 3 (earlier deadline) |
| `requeue` writes `deadline` with no fallback | acceptance 1 |
| early return ignores `extend` | acceptance 2 rows 2 and 4 |
| requesters not deduplicated | acceptance 2 row 2, at the assertion added for this sweep |
| ship `requeue` without `run.deadline` | acceptance 3 |
| formal `requeue` without `run.deadline` | acceptance 4 |
| `<` to `<=` | equivalent: an equal deadline writes the same value, so no input tells them apart |
| early return removed | equivalent: the write stores a record equal to the one on disk and returns it |

verify-card-run-writes: `card-runner.ts` changes only the arguments of two `requeue` calls. No card-run write or journal append is added, removed or reordered; `fault-points.test.ts` runs in the DoD. The sync commit moves at CLOSE.
