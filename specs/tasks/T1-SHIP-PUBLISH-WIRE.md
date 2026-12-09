---
id: T1-SHIP-PUBLISH-WIRE
title: aidlc review r3 runs the ship path's publish step once per candidate after its clean-candidate, pinned-head and scope checks and before the pool request, and stores the result, with the scan receipt of a publish that scanned clean, on the card run with the reservation write; a refused or failed publish changes nothing else
status: merged
branch: T1-SHIP-PUBLISH-WIRE
worktree: D:\wt\AIDLC\T1-SHIP-PUBLISH-WIRE
plan_ref: plans/execution-gate.md#7-task-split-dependencies-and-parallel-windows
allow_paths:
  - src/loop/card-runner.ts
  - src/core/types.ts
  - tests/scenarios/ship-publish-wire.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T1-SHIP-PUBLISH-WIRE.md
  - specs/tasks/T1-SHIP-PUBLISH-WIRE.md
dod_command: npm run typecheck && node --test tests/scenarios/ship-publish-wire.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/run-driver.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/infra/github-ship.test.ts tests/core/types.test.ts tests/surface/base-sync-jsdoc.test.ts tests/infra/update-json.test.ts tests/surface/prose.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
requirements:
  - R1. `CardRun` (src/core/types.ts) shall gain the optional field `publish`, `{ at, head, prNumber?, error?, scan? }` (`at` an `IsoTimestamp`, `head` a string, `prNumber` a positive integer, `error` a string, `scan` an object `{ base, head }` of two non-empty strings); a run stored without it parses as before.
  - R2. WHEN `formalReview` (src/loop/card-runner.ts:1989) has passed its scope gate (:2068-2069) and has not yet read or made the pool request (:2071-2074), and the ship path has a `publish` method, the runner was built with `allowShip` true, the stored run's `mode` is `remote` and the stored run holds no `publish` whose `head` is the candidate sha of this call, it shall call `this.shipPath.publish({ cardId, base: this.config.base, mode: 'remote', candidateSha })` exactly once in that call.
  - R3. The reservation write of the same call (:2098-2122) shall store `publish` on the run beside the reservation - `{ at: <the call's clock time>, head: <candidate sha>, prNumber }` for a result with `ok` true and a `prNumber`, else `{ at, head, error }` with the result's `detail`, or with the text of a value `publish` threw, and in either form `scan`, the result's receipt, when the result carries one - and no other write, journal append or owed event is added for it.
  - R4. Whatever `publish` returns or throws, `formalReview` shall go on exactly as without it - the same pool request, admission, reservation, reviewer dispatch, decision and allowance - and a call that ends before its reservation write (a pool wait, a refused reservation) stores no `publish`.
  - R5. IF the ship path has no `publish` (the `scaffold` and `dry-run` paths), `allowShip` is false (a worker started by `aidlc run`, `AIDLC_RUN_NO_SHIP=1`, src/cli/main.ts:617), the run's `mode` is `local`, or the stored `publish.head` equals the candidate sha, THEN `formalReview` shall not call `publish`, and a stored `publish` stays as it is.
  - R6. docs/OPERATIONS.md, docs/ARCHITECTURE.md and the new changelog.d/T1-SHIP-PUBLISH-WIRE.md shall carry the texts of Acceptance detail 3.
acceptance:
  - 1. tests/scenarios/ship-publish-wire.test.ts (new), test "T1-SHIP-PUBLISH-WIRE acceptance 1 - review r3 publishes the candidate once, after the scope gate and before the pool request and the reviewer, and stores the pull request number and the scan receipt". The fixture of Acceptance detail 1 with a `publish` that returns `{ ok: true, prNumber: 42, detail: 'opened', scan: { base: <40 d>, head: <candidate sha> } }`; `formalReview` resolves with a pass; `publish` was called once with `{ cardId, base: 'main', mode: 'remote', candidateSha }`; when it was called the review queue held no request (`fx.queue.list()` was empty) and the reviewer had not run; the stored run has `publish` `{ at: <fixture clock>, head: <candidate sha>, prNumber: 42, scan: { base: <40 d>, head: <candidate sha> } }` and one formal invocation with outcome `pass`. Fails on main (no call, no field). [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, "T1-SHIP-PUBLISH-WIRE acceptance 2 - a publish that is refused, fails or throws is stored with its text and the review runs as without it". Four runs - `publish` returns `{ ok: false, detail: 'no secret scan is configured (github.secretScan): nothing is pushed before the R3 pass' }` (the refusal of T1-SHIP-PUBLISH without a scan command), returns `{ ok: false, detail: 'git push exit 1', scan: { base: <40 d>, head: <candidate sha> } }`, returns `{ ok: true, detail: 'no number' }` without a `prNumber`, and throws `new Error('boom')`; each stores `publish` `{ at, head, error }` with that text, the second with `scan` as well, and for each the reviewer ran once and the projection `[state, review.substantiveDecisions, invocations as [outcome, decision], dodReceipt, candidate]` deep-equals that of acceptance 1. Fails on main. [R3] [R4] [dod arm 2]
  - 3. Same file, "T1-SHIP-PUBLISH-WIRE acceptance 3 - nothing is published for a candidate the review refuses first". (a) The scripted `git diff --name-only` names a path outside `allow_paths` - `formalReview` rejects with `out of scope`, and `publish` was not called. (b) The stored candidate is patched to `dirty: true` - it rejects with `uncommitted or untracked inputs`, and `publish` was not called. (c) The run is patched with `pendingRepair` of kind `withdrawn` - it rejects with `was withdrawn`, and `publish` was not called. Passes on main, where nothing calls `publish`, and with this card; it goes red when the call is moved above one of the three refusals (hygiene, revert table). [R2] [dod arm 2]
  - 4. Same file, "T1-SHIP-PUBLISH-WIRE acceptance 4 - no publish without the method, under the driver boundary, in local mode, or twice for one candidate". (a) `DryRunShipPath` (no `publish`) - the review passes and the run has no `publish`. (b) The stub with `allowShip: false` - not called, no `publish` stored. (c) The run patched to `mode: 'local'` - not called. (d) A first `formalReview` whose reviewer prints no verdict (a no-verdict result), then a second on the same candidate - `publish` was called once in total and the stored `publish` is that of the first call. (e) After a block, a repair recorded with a new candidate sha and a third `formalReview` - `publish` is called again with the new sha and the stored `head` is the new sha. Fails on main for (d) and (e) by the missing call. [R2] [R5] [dod arm 2]
  - 5. Same file, "T1-SHIP-PUBLISH-WIRE acceptance 5 - a pool wait after the publish stores nothing, and the next call publishes again". The pool holds a foreign admitted request as in tests/scenarios/review-r3-wait.test.ts:64-65; `formalReview` rejects with `ReviewPoolWaitError`, `publish` was called once, and the stored run deep-equals the run stored before the call, as acceptance 1 of that file compares it; after the foreign request completes, a second `formalReview` calls `publish` again and stores its result. Fails on main. [R3] [R4] [dod arm 2]
  - 6. Same file, "T1-SHIP-PUBLISH-WIRE acceptance 6 - a run stored without publish parses, and one with it round-trips". `CardRun.parse` of a run written by the fixture before any review has no `publish` key; a run with each of the two forms of R3, each with and without `scan`, parses to the same value; `prNumber` 0, a missing `head` and a `scan` without `base` are refused. Fails on main (the key is stripped). [R1] [dod arm 2]
  - 7. tests/scenarios/review-r3-wait.test.ts (a pool wait leaves the run and the journal unchanged), tests/scenarios/fault-points.test.ts (the writes of `review r3`, on `DryRunShipPath`), tests/scenarios/run-driver.test.ts (the driver boundary), the two tests that pin the end of the Ship gates section of docs/OPERATIONS.md (tests/scenarios/review-release.test.ts:727 and tests/scenarios/review-resolve.test.ts:950), tests/core/types.test.ts, tests/surface/base-sync-jsdoc.test.ts (:27-28 reads card-runner.ts and types.ts), tests/infra/update-json.test.ts (:221-233 reads every file under src), tests/surface/prose.test.ts and tests/surface/templates.test.ts pass with no line changed. [R4] [R5] [dod arm 2]
  - 8. tests/scenarios/review-rule-ship.test.ts, tests/scenarios/journal-owed.test.ts, tests/scenarios/ship-effect-unknown.test.ts and tests/infra/github-ship.test.ts, which run `formalReview` or a ship on a real `GitHubShipPath`, pass with no line changed. [R4] [dod arm 2]
  - 9. docs/OPERATIONS.md and docs/ARCHITECTURE.md carry the texts of Acceptance detail 3, and changelog.d/T1-SHIP-PUBLISH-WIRE.md holds the entry of Acceptance detail 3 followed by one line feed (reviewer-verified against the diff); tests/surface/changelog-fragments.test.ts passes with the new file. [R6] [dod arm 2]
depends_on: [T1-SHIP-PUBLISH, T1-SHIP-DRAFT-READY, T1-SHIP-RESUME-DRAFT-READY, T1-DOD-GATE, T1-CHANGELOG-FRAGMENTS]
budget: 196
size_exception: "approved by Claude and Codex on accepting R5 of T0-CARD-SIZE-150; preserves this pre-existing budget during the limit change"
tdd: true
sweep: "Main at 35de54fe; src/loop/card-runner.ts, src/core/types.ts, src/delivery and src/cli/main.ts:617 and :221 read the same at 2ef2bbf4, and docs/OPERATIONS.md moved 2 lines (the first Ship gates paragraph is :608 there). Where the R3 request is made, read - with `formalReview.command` set, `card next` at SHIP returns a `review` directive from `formalReviewGate` (card-runner.ts:1700-1768, called at :1338) and makes no request itself; `aidlc review r3` runs `formalReview` (:1989), which refuses a stopped run (:2013), a dirty candidate or checkout (:2016, `refuseDirtyCandidate` :477-482), a withdrawn candidate or a HEAD that is not the pinned one (:2018, `pinnedCandidate` :409-420), an over-cap or empty diff (:2035-2036), an inadmissible decision (:2060), a stale lease (:2062-2065) and a change outside `allow_paths` (:2068-2069), then enqueues the pool request (:2071-2075), is admitted (:2077-2081), reserves the decision in one card-run write (:2098-2122) and dispatches the reviewer (:2147). `allowShip` is false when `AIDLC_RUN_NO_SHIP` is `1` (src/cli/main.ts:617; `aidlc run` sets it for its provider, :221); it stops the ship after the R3 gate (card-runner.ts:1340-1343), so a driver worker does run `review r3` and must not push, hence R5. The run's mode is `CardRun.mode` (default `remote`). Ship path checks before a push - the table in the body; `git grep -n -i -e 'SHIP-SCOPE' -e gitleaks -e 'security gate' -e secret -- src/delivery/github-ship.ts src/loop/card-runner.ts` finds on main `[SHIP-SCOPE-CARD-ABSENT]` (github-ship.ts:282, the missing worktree) and the CI classification of a red scan (card-runner.ts:3120-3123, :3178) and no local scan; T1-SHIP-SCAN adds the local scan and T1-SHIP-PUBLISH runs it inside `publish` before its push, with no command run when `github.secretScan` sets none. A publish with a scan configured therefore takes the scan's time, bounded by `github.secretScan.timeoutMs` (default 120 s), inside `formalReview` before the pool request; the runner itself runs no scan and decides nothing on the receipt, it only stores it. The only local secret check in src besides is the `secrets-guard` hook on edits (src/hooks/index.ts:527). Write protocol - .claude/skills/verify-card-run-writes/SKILL.md covers `CardRunner.formalReview`; the record rides on the existing reservation write, so `review r3` gains, loses and reorders no write, and tests/scenarios/fault-points.test.ts drives it on `DryRunShipPath`, which has no `publish`; the test is in the DoD and the coverage record stays as it is. Measured on a scratch copy with a prototype of T1-SHIP-PUBLISH and of R1 to R3, before the scan receipt was added (never committed) - the 98 test files that name `formalReview(`, `GitHubShipPath`, `resolvePr`, `prsForBranch`, `PrInfo`, `pr list`, the `r3` command or the fault-point check (2685 tests) passed with no failure, among them tests/scenarios/review-rule-ship.test.ts, journal-owed.test.ts and ship-effect-unknown.test.ts, which build a real `GitHubShipPath` beside a `CardRunner`. Doc pins - tests/scenarios/review-release.test.ts:727 and review-resolve.test.ts:950 pin the end of the Ship gates section of docs/OPERATIONS.md, and both failed on a copy where a new paragraph stood there; with the first Ship gates paragraph and the card-run row of docs/ARCHITECTURE.md:191 changed as in detail 3, the whole suite (3737 tests) failed nowhere on their account. Source pins - tests/surface/base-sync-jsdoc.test.ts:27-28 reads card-runner.ts and types.ts (the JSDoc of `formalPool`, `formalReviewerFor` and types it names, which this card does not touch) and tests/infra/update-json.test.ts:221-233 reads every file under src for `wx`, `sleepSync` and `Atomics.wait`, which this card does not add. CLI tests - `git grep -n \"shipPath: 'github'\" -- tests` finds two files that also start `review r3` through the CLI; tests/scenarios/card-terminal-goal.test.ts:101 and :224 write a github config with no `formalReview.command`, so `review r3` refuses at card-runner.ts:1994, and tests/scenarios/review-rule-ship.test.ts:357 builds its runner in the test process with a scripted `gh`; no test reaches the real `publish`."
forbid:
  - a push, a scan, a `gh` call or a git command made by the runner itself for the publish; the runner calls `shipPath.publish` and nothing else
  - a call of `publish` before the scope gate of `formalReview`, from `card next`, from `preReview`, from `recordAttempt` or from the ship
  - a store write, a journal append or an owed event of its own for the publish record
  - a state, decision, allowance, stop or directive that reads `CardRun.publish`, its `scan` or the result of `publish`
  - a call of `publish` when `allowShip` is false
  - a change to src/delivery/ship.ts, src/delivery/github-ship.ts or the signature frozen by T1-SHIP-PUBLISH
  - a change to the R3 policy, REVIEW.md, the review allowances or the card state precedence in src/core/card-machine.ts; no verdict is read earlier or waived
  - changing a line of an existing test file
  - in the new test file `Date.now()`, a real `git push` or `gh` call, a temporary directory outside the fixture's own, or a process left running
non_goals:
  - the pre-review (`aidlc review pre`); this repository sets no `preReview.command`, and a repository that does gets its draft at the R3 request
  - a ship-path reviewer (no `formalReview.command`); the R3 request is then inside the ship and nothing is published early
  - the secret scan; `publish` runs it (T1-SHIP-SCAN, T1-SHIP-PUBLISH), and the runner only stores the receipt the result carries
  - configuring the scan in this repository; aidlc.config.json sets no `github.secretScan` (gitleaks is not on PATH on the owner's machine, checked 2026-11-17), so here every publish returns its refusal at once, the record holds that text, and the ship pushes after the R3 pass as before
  - a base sync before the push; a candidate that conflicts with the base is pushed as it is and gets no pull-request workflow until the ship's base sync, as plans/execution-gate.md states under Risks
  - cancelling or reading CI when R3 blocks, closing the draft when a card stops, and deleting the pushed branch
  - storing the pull request in `CardRun.pr`, an operation record for the publish, or a `card status` line for it
  - a retry of a refused or failed publish for the same candidate; the ship pushes and opens the pull request as today
  - README.md; its line 10 describes the chain of `ship`, which this card does not change
hygiene: "Line numbers are from main at 35de54fe (see the sweep for 2ef2bbf4); read them again at PREPARE. Starts after T1-SHIP-PUBLISH, T1-SHIP-DRAFT-READY and T1-DOD-GATE have merged (T1-SHIP-DRAFT-READY makes `ship` mark the draft that `publish` opens ready before its merge; card-runner.ts is edited by T1-DOD-GATE and by T1-SHIP-SCAN's one line in `shipPathFor`, and the method this card calls is T1-SHIP-PUBLISH's). At PREPARE repeat the grep for a test that starts `aidlc review r3` through the CLI with `shipPath: github` and a `formalReview.command` in its config file; such a test would run the real `publish` (a real `gh` call and push, or a real scan when its config sets `github.secretScan`), so if one exists, stop and ask before starting. The DoD names the tests this card can break and leaves out the other 23 test files that call `formalReview` (27 call it) (tests/scenarios/second-pass.test.ts alone takes about 96 s); they passed with the prototype, and CI runs them, so run `npm test` once before the first review (about 14 minutes on Windows). The OPERATIONS paragraph goes directly after the `Draft pull requests (card T1-SHIP-PUBLISH).` paragraph, never at the end of Ship gates. Revert table before the first review, each a scratch change restored afterwards - the call moved above the scope gate (3 red); the call moved after the reviewer dispatch (1 red); the record written by a write of its own before the pool request (5 red); a throw of `publish` not caught (2 red); the `allowShip` condition dropped (4 red); the stored-head condition dropped (4 red); `prNumber` stored for a failed result (2 red); `scan` dropped from the stored record (1, 2 red)."
---

# T1-SHIP-PUBLISH-WIRE

## Deliverable
`aidlc review r3 <card>` calls the ship path's `publish` step before it requests the review, once per candidate. With a configured secret scan that passes, that pushes the candidate and opens its draft pull request, so CI runs while R3 reviews. The result, with the scan receipt of a clean scan, is stored on the card run. A publish that is refused, fails or throws changes nothing about the review.

## Why
Owner decision of 2026-11-16 (`intent/execution-gate.md`, proposed outcome 3): the draft pull request opens when R3 is requested; owner decision of 2026-11-17: only with a configured local scan that passed on the exact candidate, and with no scan configured the push stays after the R3 pass. On the `github` ship path the push comes after the R3 verdict today (github-ship.ts:299 before :354), and CI took 14 to 22 minutes on each of the last 21 pull-request runs, all of it after the review. Spec `specs/execution-gate.md` R7 and R8.

Order of checks. The local checks that precede `git push` in a ship of the `github` path, and where each stands against the publish call:

| Check before the push in `ship` | Where | Before `publish` |
|---|---|---|
| Worktree present | github-ship.ts:282 | yes, inside `publish` (T1-SHIP-PUBLISH R2) |
| `gh` login | :284 | yes, inside `publish` |
| Leftover changes committed (`git add -A`, commit) | :288-296 | not needed - `formalReview` refuses a dirty candidate and a dirty checkout (card-runner.ts:2016, :477-482) and a HEAD that is not the pinned candidate (:2018, :409-420); `publish` commits nothing and refuses a HEAD that is not the candidate |
| R3 verdict for the head | :299-310 | no, by the owner's decision; `ship` still reads it before its own push and before the merge |
| Pull request reconciliation | :313-340 | yes, inside `publish`, before its push |
| Base sync | :342 | no; see non_goals |
| Scope (`allow_paths`) | not in github-ship.ts; card-runner.ts:2068-2069 in `formalReview`, :2724 in `preReview` | yes, the call stands after :2069 |
| Secret scan | none local on main (the `check-secrets` sentinel is the scaffold script's, ship.ts:90; the gitleaks job is a CI check read after the push, card-runner.ts:3120-3123); T1-SHIP-SCAN adds one after the base sync when `github.secretScan` has a command | yes, inside `publish` (T1-SHIP-PUBLISH R7): no push without a clean receipt for the candidate, and no command run without a scan command |
| RED receipt | none in github-ship.ts (`skipRed` is read by the scaffold adapter only, ship.ts:275); required when the success is recorded (card-runner.ts:1219) | nothing to run |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ship-publish-wire.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/run-driver.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/infra/github-ship.test.ts tests/core/types.test.ts tests/surface/base-sync-jsdoc.test.ts tests/infra/update-json.test.ts tests/surface/prose.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: dod arm 1 is `npm run typecheck`, dod arm 2 is the `node --test` command; every acceptance test above passes and no existing test line changes.

## Acceptance detail

### 1. The fixture
As `atReview` of tests/scenarios/review-r3-wait.test.ts:33-57 with one card: `makeFixture` with `gateRequired: true` and `formalReview: { command: ['fake-p', '--schema', '{schema}', '{instructions}'], reviewer: 'primary', timeoutMs: 1000, shell: false }`; a scripted runner that answers `git diff --numstat`, `git diff --name-only` and `git diff` for one file inside `allow_paths` and answers `fake-p` with a pass verdict line; the card driven through `prepare` and `build`, a success recorded with `candidateSha`, and `card next` giving `review`. The ship path is a class of the test that extends `DryRunShipPath` and adds `publish(req)`, which appends the request and what the test wants to observe at that moment to an array and returns or throws what the test sets, a `scan` receipt included where the test sets one. The `CardRunner` gets that ship path, the scripted runner and `now: fx.now`.

### 2. Where the call stands
In `formalReview`, directly after the scope gate (the `out of scope` throw, :2069) and before the pool request key is built (:2071). Everything that can refuse the review without a model call has passed by then: the stop check (:2013), the dirty refusals (:2016), the pinned candidate (:2018), the diff cap and the empty diff (:2035-2036), `formalAdmission` (:2060) and the lease fence (:2062-2065). The record is added to the object the reservation updater returns (:2121).

### 3. The document texts
docs/OPERATIONS.md, Ship gates. In the first paragraph (:608 at 2ef2bbf4) "keeps the candidate-bound R3 verdict a precondition of any remote effect;" becomes "keeps the candidate-bound R3 verdict a precondition of every remote effect of the ship, the merge included (the publish step below pushes the branch and opens a draft pull request before the verdict exists, and only after a clean secret scan);". One new paragraph directly after the paragraph that starts `Draft pull requests (card T1-SHIP-PUBLISH).`, with one empty line before and after:

"Publish at the R3 request (card T1-SHIP-PUBLISH-WIRE). `aidlc review r3` calls the ship path's `publish` once per candidate, after it has refused a dirty or withdrawn candidate, a checkout that is not at the pinned candidate and a change outside `allow_paths`, and before it requests the review pool, so on the `github` path in remote mode, with `github.secretScan` set and a clean scan, the draft pull request exists and CI runs while R3 reviews. The result is stored on the card run as `publish` (time, head, the scan receipt `{ base, head }` when the scan was clean, and the pull request number or the failure text) by the write that reserves the decision; a call that waits for the pool stores nothing and publishes again next time, which scans again, pushes nothing new and reuses the open pull request. A publish that is refused, fails or throws changes nothing else: the review runs, and the ship pushes and opens the pull request after the R3 pass as before. Without a scan command `publish` refuses at once, so a repository that sets none, this one included, keeps its push after the R3 pass. Nothing is published by a worker of `aidlc run` (`AIDLC_RUN_NO_SHIP=1`), in local mode, or on the `scaffold` and `dry-run` paths. No base sync precedes the publish push: a candidate that conflicts with the base gets no pull-request workflow until the ship's base sync."

docs/ARCHITECTURE.md, the card-run row (:191): "worktree, candidate, PR, review and CI ledgers" becomes "worktree, candidate, PR, the record of the last publish step (`publish`, card T1-SHIP-PUBLISH-WIRE: time, head, the secret scan receipt when the scan was clean, and the pull request number or the failure text), review and CI ledgers".

changelog.d/T1-SHIP-PUBLISH-WIRE.md (new), this one line and one line feed:

"- T1-SHIP-PUBLISH-WIRE: `aidlc review r3` runs the `github` ship path's publish step (card T1-SHIP-PUBLISH) once per candidate before it requests the review, so with a configured secret scan that passed (card T1-SHIP-SCAN) the candidate's branch is pushed and its draft pull request is open while R3 reviews, and CI no longer starts only after the pass. It runs after the refusals of a dirty or withdrawn candidate, a moved checkout and a change outside `allow_paths`, in remote mode only, and never for a worker of `aidlc run`. The card run stores the result as `publish`, with the scan receipt of a clean scan; a publish that is refused, fails or throws is stored with its text and changes nothing else, and the ship then pushes and opens the pull request after the pass as before. Without a `github.secretScan` command the publish step refuses at once, so this repository keeps its push after the R3 pass. The merge still needs the R3 pass for the head: `ship` reads the verdict first and marks the draft ready only after the CI gate (card T1-SHIP-DRAFT-READY). No base sync precedes the publish push, unlike the ship's push: a candidate that conflicts with the base gets no pull-request workflow until the ship's base sync."

## PR summary

### What
`aidlc review r3` now calls the ship path's `publish` step once for each candidate, before it asks the review pool. On the `github` path with a clean secret scan, the draft pull request is open and CI runs while R3 reviews. The card run stores the result as `publish`.

### Why / Intent
Owner decisions of 2026-11-16 and 2026-11-17 (`intent/execution-gate.md`, spec `specs/execution-gate.md` R7 and R8): open the draft at the R3 request, and only after a clean local scan. CI took 14 to 22 minutes after each review pass. A call from `card next` or from the ship was not taken: the card forbids both.

### How / Behaviour
Read `src/loop/card-runner.ts`, `formalReview`, first. The call stands after the scope gate and before the pool request, so every refusal comes first. It runs only when the path has `publish`, `allowShip` is true, the run mode is `remote` and the stored `publish.head` is not this candidate. The record rides on the reservation write; a refused, failed or thrown publish is stored as `error` and the review goes on as before. Then read `src/core/types.ts` (`CardRun.publish`) and the test.

### System impact
On `scaffold` and `dry-run` paths nothing changes. This repository sets no `github.secretScan`, so each publish refuses at once and the push stays after the R3 pass.
CLI/API/state compatibility: no command or option changes. `CardRun` gains the optional `publish`; a run without it parses as before, and an older version drops the key.
Performance and resource lifetime: a configured scan runs inside `review r3` before the pool request, bounded by `github.secretScan.timeoutMs` (default 120 s). The runner starts no process itself.
Concurrency and locking: no new write or lock; the record is part of the existing reservation write. A pool wait stores nothing, so the next call publishes again, scans again and reuses the open pull request.

### Security
Permissions and trust boundaries: the push happens before the R3 verdict, only after a clean scan of the exact candidate inside `publish`. Workers of `aidlc run` (`AIDLC_RUN_NO_SHIP=1`) never publish.
Untrusted input: the stored `error` is the text `publish` returns or throws; nothing reads it for a decision.
Secrets and personal data: the record holds a time, two shas, a pull request number or a failure text.
Dependency changes: Not applicable: no package change.

### Tests and review
`tests/scenarios/ship-publish-wire.test.ts` drives `formalReview` with a dry-run path that adds `publish`. It proves the call order, the stored forms, the refusals before the call, the four skip conditions, one call per candidate, the pool wait and the schema.
Failure cases: a refusal, a failed push, a result with no number, a failed result that names a pull request, a thrown Error, a thrown string and a thrown object with no text.
Evidence and verification limits: see the Attempt evidence section. No test runs the real `GitHubShipPath.publish` from `review r3`; its own tests cover it.

### Risk
Medium: a remote effect now comes before the R3 verdict, gated by a clean scan.
Failure and detection: a failed publish shows in `publish.error` of the card run; the ship then pushes after the pass as before.
Rollback and state recovery: revert the commit. A stored `publish` is dropped on the next write of the reverted code. A pushed draft stays open until the ship or a person closes it.

### Ownership
Card T1-SHIP-PUBLISH-WIRE, plan `plans/execution-gate.md` section 7.

### Docs
`docs/OPERATIONS.md` (Ship gates), `docs/ARCHITECTURE.md` (the card-run row) and `changelog.d/T1-SHIP-PUBLISH-WIRE.md`.

## Attempt evidence

Attempt 1, 2026-12-09 UTC, Windows 11, Node 22.23.1, base origin/main 32a16a7d. Effort: medium.

| Item | Proof | Result |
|---|---|---|
| 1 | `ship-publish-wire.test.ts` acceptance 1. RED on the base: `publish` never called (`[]` against one request) | pass |
| 2 | Same file, acceptance 2: the four rows of the card plus three rows: a failed result with `prNumber` 7, a thrown string, and a thrown null-prototype object (R3 decision 1 F1). RED on the base: no `publish` stored | pass |
| 3 | Same file, acceptance 3: out of scope, dirty candidate, withdrawn candidate; passes on the base as the card states, fails when the call is moved above the scope gate (G11) | pass |
| 4 | Same file, acceptance 4: (a) to (c) pass on the base; (d) fails on the base with no stored `publish` | pass |
| 5 | Same file, acceptance 5. RED on the base: `publish was called once`, 0 !== 1 | pass |
| 6 | Same file, acceptance 6. RED on the base: the `publish` key is stripped | pass |
| 7 | The nine named files pass with no line changed (DoD below) | pass |
| 8 | `review-rule-ship`, `journal-owed`, `ship-effect-unknown`, `github-ship` pass with no line changed (DoD below) | pass |
| 9 | Texts of Acceptance detail 3 in `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md`, `changelog.d/T1-SHIP-PUBLISH-WIRE.md`; `changelog-fragments.test.ts` passes | reviewer |

RED: commit 6c844915, `node --test tests/scenarios/ship-publish-wire.test.ts` on the base src: tests 6, pass 1 (acceptance 3), fail 5.

DoD: `npm run typecheck && node --test <16 files>`: exit 0, typecheck clean, tests 634, pass 632, skipped 2, fail 0 (decision-1 candidate and repair 1 alike). Full suite `npm test` once on c15e46c1: exit 0, tests 7952, pass 7906, skipped 46, fail 0.

Budget (added plus deleted outside the card file, against 32a16a7d): 190 of 196 after repair 1 (189 at decision 1).

Guard sweep (each mutant run against `ship-publish-wire.test.ts`, restored from a copy outside the worktree):
- G1 `this.shipPath.publish &&` dropped: acceptance 4 fails.
- G2 `this.allowShip` dropped: acceptance 4 fails.
- G3 `mode === 'remote'` dropped: acceptance 4 fails.
- G4 stored-head check dropped: acceptance 4 fails.
- G5 `result.ok` dropped from the `prNumber` rule: acceptance 2 fails.
- G6 `result.prNumber` presence dropped: acceptance 2 fails.
- G7 `scan` dropped: acceptance 1, 2, 4, 5 fail.
- G8 a throw of `publish` not caught: acceptance 2 fails.
- G9 `thrownText(err)` replaced by `String(err)` or by `(err as Error).message`: acceptance 2 fails for each (the null-prototype row, the string row).
- G10 `publish` written on every reservation: acceptance 4 fails.
- G11 call moved above the scope gate: acceptance 3 fails.
- G12 record written by a write of its own before the pool request: acceptance 5 fails.
- G13 call moved after the reviewer dispatch: acceptance 1, 2, 4, 5 fail.
- Schema: `prNumber` nonnegative, `head` optional, `scan.base` optional: acceptance 6 fails for each.

Write protocol (verify-card-run-writes): `review r3` gains, loses and reorders no write; the record rides on the reservation write. `fault-points.test.ts` passes in the DoD: in sync.

Repair 1 (R3 decision 1, F1): a thrown value `String` cannot convert aborted `formalReview`. The catch now stores `thrownText(err)` from src/delivery/ship.ts. RED on the decision-1 candidate: acceptance 2 fails with `TypeError: Cannot convert object to primitive value`.
