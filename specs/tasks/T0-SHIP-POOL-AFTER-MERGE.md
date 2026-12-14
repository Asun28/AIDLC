---
id: T0-SHIP-POOL-AFTER-MERGE
title: "A merged ship records its merge when the completion of its review-pool request is refused, and its directive names the request for aidlc review release (issue 1033)"
status: todo
branch: T0-SHIP-POOL-AFTER-MERGE
worktree: D:\wt\AIDLC\T0-SHIP-POOL-AFTER-MERGE
allow_paths:
  - src/loop/card-ship-result.ts
  - tests/scenarios/ship-pool-after-merge.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-POOL-AFTER-MERGE.md
  - specs/tasks/T0-SHIP-POOL-AFTER-MERGE.md
dod_command: npm run typecheck && node --test tests/scenarios/ship-pool-after-merge.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/review-release.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the ship path returns `merged` or `merge-unconfirmed` and `ReviewQueue.complete` of the ship's request throws, `applyShipResult` (`src/loop/card-ship-result.ts`) shall apply the outcome as it does after a completed request: the same run write, operation result and `OPERATION_RESULT` event.
  - R2. In the case of R1, `applyShipResult` shall end the narration of the directive it returns with a recovery note that names the request key and the error message, and that names `aidlc review release <key> --reason "<why>"` as the command that frees the slot once this process has exited, if the request is still running.
  - R3. When the ship path returns any other outcome and `ReviewQueue.complete` throws, `applyShipResult` shall throw that error, as on main.
  - R4. `docs/OPERATIONS.md`, at the end of the list of the Review pools section, shall gain one item that states: (a) a ship that returns `merged` or `merge-unconfirmed` records its result even when the completion of its pool request is refused, for example `LOCKED`; (b) the directive then names the request key and the refusal; (c) a refusal before the request write leaves the request `running` under the process that shipped; (d) once that process has exited, `aidlc review release <key> --reason <text>` frees the slot; (e) a ship of any other outcome still throws the refusal and leaves its operation `issued`; (f) this card and issue 1033.
  - R5. The Review admission paragraph of `docs/ARCHITECTURE.md` shall state in one sentence that a merged or merge-unconfirmed ship whose request completion is refused records its result anyway, that its directive names the request for `aidlc review release`, and this card and issue 1033.
  - R6. `changelog.d/T0-SHIP-POOL-AFTER-MERGE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New test file `tests/scenarios/ship-pool-after-merge.test.ts`, acceptance 1. The fixture actor has a dead pid (`deadPid`) on this host. The ship path writes the queue lock file `_queue.json.lock`, owned by the live test process, while the ship runs; the runner's queue waits 50 ms for that lock. The `card next` that ships must return the close directive and state CLOSE with `mergeVerified`. Its narration must end with the recovery note of R2: the key, then `LOCKED: locked by another writer (pid=<test pid> at=<T0> nonce=other-lane)`, then the text after `_queue.json)` fixed by R2; the text between depends on the age of the lock. The merge operation must be `succeeded`, the journal must hold one `OPERATION_RESULT` with status `succeeded`, and the request must be `running` with the dead pid as `slotOwner`. After the lock file is removed, the next `card next` must direct close, and `ReviewQueue.release` of the named key must cancel the request and leave the pool no active slot. RED on main cb84c5e4: the ship throws `LOCKED: locked by another writer (pid=<n> at=2026-09-11T00:00:00.000Z nonce=other-lane); the lock is <n> s old and ...`. [R1] [R2] [dod arm 2]
  - 2. Same file, acceptance 2: a ship that returns `merge-unconfirmed` under the same lock returns a narration that ends with the recovery note of R2, its merge operation is `succeeded`, and its request stays `running`. RED on main: the same `LOCKED` refusal. [R1] [R2] [dod arm 2]
  - 3. Same file, acceptance 3: a ship that ends `dod-failed` under the same lock throws the `LOCKED` refusal, the merge operation stays `issued` and the request `running`, as on main. [R3] [dod arm 2]
  - 4. Every other test of the DoD files passes with no line changed, among them T0-SHIP-THROW-SLOT-2, T0-JOURNAL-APPEND-LOCK acceptance 9, T0-REVIEW-RELEASE (the release sentence stays the last paragraph of Ship gates) and the fault-point check of `verify-card-run-writes`. That check covers `applyShipResult`; the change adds no card-run write and no journal append to a run the check drives, so its pins, coverage record and sync commit stay. [R1] [R3] [dod arm 2]
  - 5. Reviewer-verified against the diff. The `try` wraps only the `complete` call of `applyShipResult`. Both `finish` calls of the merged branch return through the narration of R2, the STOP of an unconfirmed merge included; the dry-run ship path verifies each merge, so the tests reach the CLOSE call only. No import line changes, so journey `cli.start` loads no new module. `src/loop/card-runner.ts` does not change. The docs and fragment texts make the statements of R4 to R6, and `tests/surface/changelog-fragments.test.ts` passes. [R1] [R2] [R4] [R5] [R6]
  - 6. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/card-runner-family.test.ts`. [dod arm 1]
depends_on: []
budget: 118
tdd: true
diagnosis:
  root_cause: "After the ship path returns `merged`, `applyShipResult` completes the pool request (`src/loop/card-ship-result.ts:170`) before `finish` writes CLOSE and `mergeVerified` and before `ops.markResult` (`:189`, `:281`). `ReviewQueue.complete` takes the one queue lock (`src/coordination/review-queue.ts:110-117`) with the 2 s wait of `withLock` (`src/state/store.ts:237`). Another lane's queue section held it longer, so `complete` threw `LOCKED`. The throw comes after `shipPath.ship`, outside `settleThrownShip` (`src/loop/card-ship.ts:205-212`), so nothing records the merge: the operation stays `issued`, and the request stays `running` with the shipping process as owner. That process then exits with 1 (`bin/aidlc.js:29-33`); the 0 in the issue is the exit of `echo` in the lane's `card next ... > ship-2.txt 2>&1; echo \"exit $?\"`, whose task output reads `exit 1`. The next `card next` selects WAIT `attached to running operation` for any `issued` merge operation (`src/core/card-machine.ts:102`, `src/loop/card-runner.ts:741`). No code of `card next` reads the PR or the merge token for that operation; only `aidlc ops reconcile` moves it. A new ship of the same candidate then joins the dead `running` request and waits (`src/loop/card-ship.ts:124-126`), and `admit` counts that request as an active slot whatever its owner (`src/coordination/review-queue.ts:244-247`). Only `aidlc review release` frees it."
  same_class: "`git grep -n \"deps.queue\\.\" -- src/loop/card-ship-result.ts` finds three settlements before `finish`: `hold` for a quota hold, `markLost` for a timed-out scaffold ship and `complete` for every other outcome. Only `complete` follows a merge, so R1 covers every post-merge refusal. A refusal after another outcome leaves no merge to lose; it keeps the throw of main (R3, non-goal). The fault-point pins H9 and H10 of `tests/scenarios/fault-points.test.ts` leave an `issued` operation after a failed card-run write or journal append, with `aidlc ops reconcile` as the recovery the docs assign; the check fails no review-queue write, so it never reached this refusal."
sweep: "Main cb84c5e4; main c6f1d9af changes none of the card's files. Seen twice on 2026-12-11: the ship of T0-CLOSURE-GOAL-LOCK (operation op-20261211005639-9bbfc998, PR 1029, pid 31208; lock holder pid 18500, `card next T0-PROSE-PIN-FINDER`) and the ship of T0-PROSE-PIN-ROWS-1 (operation op-20261211021814-a70ee3cc, PR 1034, pid 13832; holder pid 36468). Both journals end the ship at `OPERATION_ISSUED` with no `OPERATION_RESULT`. The queue directory holds more than 2000 request files, and `admit` reads every request file of that directory inside the lock section, through `list` (`src/coordination/review-queue.ts:252`). Issue 603 is a ship that finds the pool busy before dispatch (`src/loop/card-ship.ts:128-134`) and is cancelled and polled; it waits on an owner decision. This card changes nothing before dispatch: admission, the busy wait and the pool limit stay as on main. A first draft also released the request at the next CLOSE dispatch. Codex round 1 found that release skipped when `card close` completes the flags first, since the next dispatch selects DONE (`src/core/card-machine.ts:99`). It also found the requester check too weak, since `requeue` keeps old requesters (`src/coordination/review-queue.ts:219`). Main persists nothing that ties a running request to one ship's admission, so this card leaves the release to `aidlc review release`, which journals a NOTE in each requester goal."
forbid: [network, credentials]
non_goals:
  - "issue 603: a wait for the pool slot inside the ship command, or any change to admission before dispatch"
  - "an automatic release of the leftover request by a later `card next` or `card close`: see sweep. Issue 1033 asks that the next `card next` settle the pool request on its own, or that the ship retry the lock; that criterion stays open, and the card only partially addresses the issue"
  - "a retry of the queue lock, or a longer lock wait, for the completion: the merge is recorded at once instead"
  - "a refused `hold` or `markLost`, or a refused `complete` after an outcome other than `merged` or `merge-unconfirmed`: no merge is lost, and the operation stays `issued` for `aidlc ops reconcile` as on main"
  - "a change to the exit code of `card next`: a throw already exits 1"
  - "`src/loop/card-runner.ts`: the card-runner split stage 2 plan (`plans/card-runner-split-2.md`, commit c6f1d9af) runs its move cards with no other card on that file, and the fix needs no change there"
  - "the fault-point pins H9 and H10, which `aidlc ops reconcile` recovers"
hygiene: "Issue 1033. Prototype on a scratch worktree detached at cb84c5e4, `git diff --numstat` with `git add -N`: card-ship-result.ts 14 added 5 deleted, ship-pool-after-merge.test.ts 71, OPERATIONS.md 1, ARCHITECTURE.md 1 and 1, fragment 1: 94 lines; budget 118 adds 26%. No import line changes, so the `modules` count of bench journey `cli.start` stays. `src/loop/card-ship-result.ts` grows from 48053 to 48874 bytes. `node scripts/prose-pins.ts` on the prototype reports no candidate in the new test file. The cards in flight on 2026-12-11, T0-PROSE-PIN-ROWS-4 and T0-PROSE-PIN-ROWS-5, edit only `docs/reliability/test-audit.*` and their own fragments."
---

# T0-SHIP-POOL-AFTER-MERGE

Issue: 1033

## Deliverable
A ship that merged records its merge when the completion of its review-pool request is refused, and its directive names the request for `aidlc review release`.

## Context
A parallel lane held the shared review-queue lock when a ship completed its pool request after the merge. The completion threw `LOCKED` before the merge was recorded. The operation stayed `issued`, so every `card next` waited until a person ran `aidlc ops reconcile`. This card records the merge first in that case. The request stays `running` under the process that shipped, and the directive names the `aidlc review release` command that frees its slot. Issue 603, a ship that finds the pool busy before it starts, stays with the owner.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ship-pool-after-merge.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/review-release.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test file at cb84c5e4, main source | exit 1; tests 3, pass 1, fail 2: acceptance 1 and 2 throw `LOCKED: locked by another writer (pid=<n> at=2026-09-11T00:00:00.000Z nonce=other-lane); ...` (`red-1033.txt`) |
| Same, with the prototype change | exit 0; tests 3, pass 3 |
| Mutants, each run with the new test file | M1 no `catch`: acceptance 1 and 2 fail (`LOCKED`). M2 no outcome condition: acceptance 3 `Missing expected exception`. M3 `merged` only: acceptance 2 fails. M4 narration not appended: acceptance 1 and 2 fail. M5 no release command in the sentence: acceptance 1 and 2 fail (`mutants-1033.txt`) |
| The card's dod_command on the prototype, with this card in the scratch worktree's specs/tasks | exit 0; typecheck with check:tree 466 pass; DoD tests 214, pass 214, fail 0, the fault-point check among them (`dod-1033.txt`). A first round 1 run failed two check:tree rules (A0 and A6 of `tests/surface/card-runner-family.test.ts`, R3 of `tests/surface/convention-checks.test.ts`); the prototype was fixed for both |
| `aidlc cards validate --worktree --card T0-SHIP-POOL-AFTER-MERGE` | exit 0; ok, one [CARD-TIER] warn (`validate-1033.txt`) |
| Lane transcript of the T0-CLOSURE-GOAL-LOCK ship | command `node bin/aidlc.js card next ... > ship-2.txt 2>&1; echo "exit $?"`; task output `exit 1`, task exit 0 |
| Files | `_local/issue-cards-2026-12-11g/proto-1033.diff`, `red-1033.txt`, `mutants-1033.txt`, `dod-1033.txt`, `validate-1033.txt` |

## PR summary

### What
A ship that merged records its merge even when the completion of its review-pool request is refused. Its directive names the request and the `aidlc review release` command for it.

### Why / Intent
A queue lock held by a parallel lane made the ship throw after the merge, so the card waited on an `issued` operation. Partially addresses #1033: the leftover pool request still needs `aidlc review release`, and automatic settlement of that request, which the issue asks for, stays open.

### How / Behaviour
`applyShipResult` catches a refused `complete` for a merge outcome, applies the outcome, and appends one sentence to the directive.

### System impact
Only a merged ship whose request completion is refused changes.
CLI/API/state compatibility: Not applicable: no option, exit code, configuration key or stored record changes.
Performance and resource lifetime: none; the request keeps its slot until `aidlc review release` frees it, as on main.
Concurrency and locking: no new lock; the change catches the refusal of an existing one.

### Security
The change adds no new path or input.
Permissions and trust boundaries: the release stays a separate command with its owner check.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no data reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
A new test file holds the queue lock during a dry-run ship.
Failure cases: a merged ship, a merge-unconfirmed ship, a ship that did not merge.
Evidence and verification limits: the card DoD passed locally on Windows; CI runs the full suite and the build.

### Risk
Low: one `catch` after a merge outcome.
Failure and detection: a lost refusal of another outcome shows in acceptance 3.
Rollback and state recovery: revert the commit; a leftover request is freed with `aidlc review release`.

### Ownership
Card T0-SHIP-POOL-AFTER-MERGE, issue 1033.

### Docs
`docs/OPERATIONS.md`, Review pools, gains one item, and `docs/ARCHITECTURE.md`, Review admission, one sentence. The changelog fragment records the change.

## Attempt evidence
Base: main 6137fe50. `src/loop/card-ship-result.ts` has no commit since cb84c5e4, so the prototype applied with no conflict. RED commit 11549b76: on main source the new file gives tests 3, pass 1, fail 2; acceptance 1 and 2 throw `LOCKED: locked by another writer (pid=<n> at=2026-09-11T00:00:00.000Z nonce=other-lane); the lock is <n> s old ...`.

| Item | Proof | Result |
|---|---|---|
| 1 | `ship-pool-after-merge.test.ts` acceptance 1 | pass |
| 2 | `ship-pool-after-merge.test.ts` acceptance 2 | pass |
| 3 | `ship-pool-after-merge.test.ts` acceptance 3 | pass, on main and on the candidate |
| 4 | the other DoD files, no test line changed | pass: DoD tests 216, pass 216, fail 0, the fault-point check among them; exit 0 in 1144 s by hand with TEMP and TMP in D:\k\tmp-ship-pool |
| 5 | diff: the `try` wraps only `complete`; both `finish` calls of the merged branch go through `noted`; no import line changes; `card-runner.ts` unchanged; docs and fragment state R4 to R6 | reviewer to verify |
| 6 | `npm run typecheck`, which runs `check:tree` | exit 0; check:tree tests 470, pass 470 |

Guard sweep, each mutant run alone against the new test file, then restored:
- M1 no `catch` (rethrow always): acceptance 1 and 2 fail.
- M2 outcome condition removed: acceptance 3 fails.
- M3 `merged` only: acceptance 2 fails. M3b `merge-unconfirmed` only: acceptance 1 fails.
- M4 note not appended to the narration: acceptance 1 and 2 fail.
- M5 release command removed from the note: acceptance 1 and 2 fail.
- M6 request key removed: acceptance 1 and 2 fail. M7 error message removed: acceptance 1 and 2 fail.
- equivalent: `unsettled ? ... : applied` in `noted` against an unconditional append. With no refusal `unsettled` is `''`, and appending `''` gives the same narration.
- Not reached by a test: the STOP `finish` of an unconfirmed merge that gh reads as not merged. The dry-run ship path verifies each merge, as acceptance 5 states.
