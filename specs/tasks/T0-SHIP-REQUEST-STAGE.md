---
id: T0-SHIP-REQUEST-STAGE
title: "The ship's review pool request has a key of its own, so a ship-path reviewer named like a formal reviewer with a fallback set ships from the goal pool, not waiting on an empty pool (issue 1115)"
status: merged
branch: T0-SHIP-REQUEST-STAGE
worktree: D:\wt\AIDLC\T0-SHIP-REQUEST-STAGE
allow_paths:
  - src/core/review-policy.ts
  - src/coordination/review-queue.ts
  - src/loop/card-ship.ts
  - tests/scenarios/r3-fallback.test.ts
  - changelog.d/T0-SHIP-REQUEST-STAGE.md
  - specs/tasks/T0-SHIP-REQUEST-STAGE.md
dod_command: npm run typecheck && node --test tests/scenarios/r3-fallback.test.ts tests/scenarios/op-intent-dup.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The card runner shall enqueue, admit and settle the ship's review pool request in the goal's review pool under `reviewRequestKey` with the stage `ship`, a key no formal review request has.
  - R2. When the top-level `reviewer` and the formal reviewer are equal after trimming and case folding, the card runner shall admit the ship from the goal's review pool, with or without `formalReview.fallback`.
  - R3. When the request under the ship's key without the stage is `running`, the ship shall wait on `review:<that key>` and cancel only a merge intent it recorded, as before.
  - R4. When the request under the ship's key without the stage is `queued` or `retry-after` and the card is its only requester, the ship shall cancel it before it enqueues its own request.
  - R5. If that request has another requester, then the ship shall leave it unchanged.
  - R6. `changelog.d/T0-SHIP-REQUEST-STAGE.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/r3-fallback.test.ts`, new, T0-SHIP-REQUEST-STAGE acceptance 1. Four rows of top-level `reviewer` and fallback: primary with, PRIMARY with, ship with, primary without. The primary R3 passes. A new CardRunner with that `reviewer` runs `card next`. It gives `close`, one ship call and one merge operation `succeeded`. The queue holds the formal request `completed` in `default/primary` (or `default` without a fallback) and the ship request `completed` in `default`. RED on 34684061: rows 1 and 2 get `wait` on `review-pool:default:empty`, no ship call and the merge operation `cancelled`; row 4 holds one shared request. Row 3 passes on the base. [R1] [R2] [dod arm 2]
  - 2. Same file, new, T0-SHIP-REQUEST-STAGE acceptance 2. After the primary pass, the formal request is requeued in `default/primary`, as an earlier ship left it. Three rows: queued, held with `retry-after`, and joined by another card. `card next` with `reviewer` primary gives `close`. The formal request ends `cancelled`, `cancelled` and `queued`; the ship request ends `completed` in `default`. RED on 34684061: each row gets `wait` on `review-pool:default:empty`. [R1] [R4] [R5] [dod arm 2]
  - 3. `tests/scenarios/op-intent-dup.test.ts`, existing and unchanged, T0-OP-INTENT-DUP acceptance 5, the row "the ship's own request running". A running request under the key without the stage, of another requester, gives `wait` on `review:<that key>`. The stranded intent stays `intended`, and an intent the call recorded is `cancelled`. Both tests fail when the ship does not read that key. [R3] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and the named tests fail. M1 `reviewRequestKey` without the stage: rows 1, 2 and 4 of item 1 and every row of item 2. M2 no cancel of a waiting request: the queued and held rows of item 2. M3 no requester check: the joined row of item 2. M4 `queued` only: the held row of item 2. M5 no read of a running request: both tests of item 3. [R1] [R3] [R4] [R5]
  - 5. Existing tests. No existing line of a test file changes; the new tests are appended. Every other test of the DoD files passes. [R1] [R3] [dod arm 2]
  - 6. The changelog fragment meets R6, and `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 75
tdd: true
diagnosis:
  root_cause: "`reviewRequestKey` (src/core/review-policy.ts:263) joins repository, digest, base, policy and reviewer, trimmed and in lower case, with no stage and no pool. The ship keys its request by the top-level `reviewer` (src/loop/card-ship.ts:117); the formal review keys its request by the formal reviewer (src/loop/card-formal-review.ts:244). With equal names the two share one request. With a fallback set, the formal request lives in `<reviewPool>/<reviewer>` (src/loop/card-formal-gate.ts:118). The ship finds it `completed` and requeues it (src/loop/card-ship.ts:123), and `requeue` keeps its pool (src/coordination/review-queue.ts:218). `admitReview` then asks the goal pool for that key (src/loop/card-ship.ts:130); that pool holds no such request, so `admit` answers `empty` (src/coordination/review-queue.ts:283). Each `card next` cancels its merge intent and waits on `review-pool:default:empty` (src/loop/card-ship.ts:133-135)."
  same_class: "Every caller of `reviewRequestKey` and every reader of a request's pool. The formal review admits from the pool of the stored request (src/loop/card-formal-review.ts:246), so it never asks the wrong pool. `cancelOtherReviewerRequest` (:136) and the reconcile of a pending reservation (:430) compute formal keys, which keep no stage. The ship result settles, holds or marks lost the key the ship passes it (src/loop/card-ship-result.ts:164-172). `settleThrownShip` cancels the same key (src/loop/card-ship.ts:236). With the ship's own request, the quota hold at :164 lands in the goal pool, whose reset `heldUntil` reads at :166. The pre-review makes no pool request."
sweep: "Base: main 34684061. Lines read with `grep -n` on that commit. The prototype ran every test file that reads the review queue: tests/core/journal-event-types, tests/core/review-policy, tests/infra/review-queue-key, tests/infra/review-queue, tests/infra/store, 29 files under tests/scenarios (t0-flow, fault-points, r2-fallback, r3-fallback, run-driver, ship-throw and two-windows among them), tests/surface/card-runner-family and tests/surface/public-surface: 1049 pass, 4 skipped, 0 fail. The DoD passed in the prototype: 88 tests, exit 0. `aidlc cards impact` lists one open card on these paths: T1-R3-PANEL-FOLD (todo) holds src/core/review-policy.ts, so the two run in separate lanes."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/"
non_goals:
  - "option B of the issue: no configuration or doctor check refuses equal reviewer names"
  - "a key part that holds `|`: the key joins its parts with `|` as before, so a formal reviewer named `primary|ship` gets the key of the ship request of ship-path reviewer `primary`"
  - "a request under the key without the stage that is `lost`: it keeps its slot until `aidlc review release` or `aidlc review resolve`, as before"
  - "a lock around the read and the cancel of a waiting request: the ship reads and cancels it in two queue calls, as `cancelOtherReviewerRequest` does; only a formal review of the same candidate digest, base, policy and reviewer can be admitted between them"
hygiene: "Issue 1115, option A. Prototype on 34684061: 60 changed lines outside the card file (src 24, the test file 35, the fragment 1). Budget 75 is 125% of 60, rounded up. RED, Windows, Node 22.23.1: `node --test --test-name-pattern T0-SHIP-REQUEST-STAGE tests/scenarios/r3-fallback.test.ts` exits 1, 6 of 7 tests fail. Row 1 of item 1: deepStrictEqual gets ['wait', 0, ['cancelled']], expected ['close', 1, ['succeeded']]; the narration reads `Review pool default is empty; waiting holds no active slot.` Each mutant of item 4 failed its named tests in the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (card-ship.ts is a card-runner file: run the tests `cards impact` lists for it, tests/surface/card-runner-family.test.ts included, before R3); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T0-BASE-SYNC-CLEAN-MERGE (the new tests spawn no git process). Older: T0-CARD-TAKEOVER-2 (the read-then-cancel window is stated in non_goals); T1-REVIEW-FINDINGS-4 (the request read by its reusable key settles nothing: it is only joined or cancelled)."
doc_sync: "docs/OPERATIONS.md, Fallback reviewer: after `the ship's own admission stays in the goal's pool`, state that the ship's request key has the stage `ship`, so it never shares a formal request, and what the ship does with a request under the key without the stage. changelog.d/T0-SHIP-REQUEST-STAGE.md."
---

# T0-SHIP-REQUEST-STAGE

Issue: 1115

## Deliverable
After a passing R3, a card ships once from the goal's review pool whatever the formal and ship-path reviewer names are. The ship's review request never shares a key with a formal review request. A request an earlier version left waiting in a reviewer pool is cancelled.

## Context
With `formalReview.fallback` set, each formal reviewer queues in its own pool, and the ship's admission stays in the goal's pool. The ship's request key is the formal request's key when the top-level `reviewer` equals the formal reviewer. The ship then requeues the completed formal request, which stays in the reviewer pool, and asks the goal pool to admit it. The goal pool answers `empty` on every call, and each call cancels a new merge intent. The issue's option A gives the ship and the formal review distinct request keys. It keeps same-stage joins and reconciles a request an earlier version left under the shared key.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/r3-fallback.test.ts tests/scenarios/op-intent-dup.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on main 34684061 they fail as each states. Item 3 and every other test of the DoD files pass.
