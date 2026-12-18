---
id: T0-CI-RERUN-ATTEMPT
title: "A transient CI rerun records the attempt GitHub reports for its run, and card ci-reconcile settles it once, only on a later attempt of that run on the candidate's head (issue 1117)"
status: todo
branch: T0-CI-RERUN-ATTEMPT
worktree: D:\wt\AIDLC\T0-CI-RERUN-ATTEMPT
allow_paths:
  - src/loop/card-ship-result.ts
  - src/loop/card-closure.ts
  - src/core/types.ts
  - tests/scenarios/ci-rerun-attempt.test.ts
  - changelog.d/T0-CI-RERUN-ATTEMPT.md
  - specs/tasks/T0-CI-RERUN-ATTEMPT.md
dod_command: npm run typecheck && node --test tests/scenarios/ci-rerun-attempt.test.ts tests/scenarios/ci-rerun.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a ship ends `ci-red` or `ci-timeout` of class `transient` and `repository` is set, `applyShipResult` shall record the rerun intent at the attempt `gh run view` reports, when it is a positive safe integer, else at attempt 1.
  - R2. When `ciReconcile` reads a view for a pending rerun of the current candidate, it shall settle the rerun only when the view shows a later attempt, the rerun's run id and the candidate's head SHA.
  - R3. When that view shows no later attempt, another run id or another head SHA, `ciReconcile` shall write nothing. The rerun stays pending, and `card next` waits on `ci-rerun` with no second ship.
  - R4. When the run id has no pending rerun (outcome `requested`, `lost`, `queued` or `in_progress`), `ciReconcile` shall write nothing, so a settled rerun keeps its outcome.
  - R5. When `ciReconcile` settles a rerun, its `OPERATION_RECONCILED` event shall carry `attempt`, the attempt seen, and `sourceAttempt`, the attempt recorded with the intent.
  - R6. When the pending rerun belongs to an earlier candidate, `ciReconcile` shall settle it from any view, as before.
  - R7. `changelog.d/T0-CI-RERUN-ATTEMPT.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/ci-rerun-attempt.test.ts`, new, acceptance 1. Rows n = 1 and n = 2. CardRunner ships through `InjectedShipPath`, which ends `ci-red` with Actions job 456 of run 123 failed at `Set up job`. Scripted `gh run view 123 --repo o/r --json` reports attempt n. `card next` gives `ship`, the reruns `[['123', n, 'requested']]` and one ship request. RED on 828b45cf: the n = 2 row records attempt 1. [R1] [dod arm 2]
  - 2. Same file, acceptance 2, rows n = 1 and 2, three stale views each. Attempt n failed is still the latest; attempt n+1 is green on run 999; attempt n+1 is green on head `e`x40. `ciReconcile` returns SHIP, and the stored run deep-equals the run before the call. The next `card next` gives `wait` on `ci-rerun`, with one ship request in all. RED on 828b45cf: attempt n failed gives BUILD and outcome `failure`; the run 999 row gives `success`. [R2] [R3] [dod arm 2]
  - 3. Same file, acceptance 3, rows n = 1 and 2. Attempt n+1 queued gives WAIT and outcome `queued`. Attempt n+1 green gives SHIP and `success`. A later view of attempt n+2 red keeps `success`, and the next `card next` ships again, two requests in all. A second rig: attempt n+1 red gives BUILD and `failure`. RED on 828b45cf: the attempt n+2 view rewrites `success` to `failure` and gives BUILD. [R2] [R4] [dod arm 2]
  - 4. Same file, acceptance 4, rows n = 1 and 2. Attempt n+2 green, seen first, gives SHIP and `success`, and the one `OPERATION_RECONCILED` event carries `attempt` n+2 and `sourceAttempt` n. A second rig rewrites the rerun's candidate to `earlier`; a view of attempt n failed gives BUILD and `failure`, as on 828b45cf. RED on 828b45cf: the event carries neither field. [R2] [R5] [R6] [dod arm 2]
  - 5. Same file, acceptance 5. GitHub reports attempt 0, the string `'2'`, or `gh run view` exits 1: the rerun is recorded at attempt 1. Passes on 828b45cf; fails under M9 and M10 of item 7. [R1] [dod arm 2]
  - 6. Same file, acceptance 6. A CI failure of class `code-defect` gives `build`, no rerun and no `gh run view` call. Passes on 828b45cf; fails under M11 of item 7. [R1] [dod arm 2]
  - 7. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and the named tests fail. M1 `>` to `>=` on the attempt: the "still the latest" rows of item 2. M2 run id unchecked: the run 999 rows. M3 head unchecked: the head `e`x40 rows. M4 earlier-candidate clause removed: item 4. M5 a settled rerun found again: item 3. M6 the stale return removed: every row of item 2. M7 the attempts left out of the event: item 4. M8 the intent fixed at attempt 1: the n = 2 rows of items 1 to 4. M9 any reported value kept: item 5. M10 an unreadable run throws: item 5. M11 the run read for every class: item 6. [R1] [R2] [R3] [R4] [R5] [R6]
  - 8. Existing tests. No existing line of a test file changes. Every test of `tests/scenarios/ci-rerun.test.ts` passes; its lookups omit `databaseId` and `headSha`, and its settling view shows attempt 2 of a rerun recorded at attempt 1. [R2] [dod arm 2]
  - 9. The changelog fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 10. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 170
size_exception: "approved by the owner (asun28) in orchestrator session 2766956a-94a6-47b1-90fd-6f0d41f6d84f on 2026-12-18, raised from 144 to 170 after R3 decision 2 on goal g-20261218080434-a9f704 blocked on F3: the settled rerun and its OPERATION_RECONCILED event must be saved together as an owed event, which adds src/core/types.ts (the OwedEvent type list) and an append-failure test to a candidate at 140 of 144 lines."
tdd: true
diagnosis:
  root_cause: "`applyShipResult` records every rerun intent at attempt 1 (src/loop/card-ship-result.ts:406, :413), whatever attempt the failed run had. `ciReconcile` (src/loop/card-closure.ts:32-49) maps the status of `gh run view` alone. It compares no attempt, run id or head SHA, so the failed attempt still visible after the rerun request settles the rerun as `failure` and stores BUILD (:49). It also writes when no pending rerun exists, and `reconcileRerun` (src/core/ci-policy.ts:405-408) rewrites a settled record, so a later view overwrites `success`."
  same_class: "`canRerun` dedupes on run id and attempt (src/core/ci-policy.ts:394); with the attempt from GitHub, the allowance `MAX_CI_TRANSIENT_RERUNS` per candidate (:390) still caps reruns. `ship` waits on `ci-rerun` while any rerun is pending (src/loop/card-ship.ts:50); that wait now holds on a stale view. `aidlc card ci-reconcile` prints `reconciled; state=<state>` (src/cli/main.ts:953) also when nothing settled (non_goals). The scaffold path's reruns keep attempt 1 when `gh run view` fails (R1)."
sweep: "Base: origin/main 99a0ebf7. Lines read with `git show` and `grep -n` on it. The prototype ran on 828b45cf; no file on these paths, `src/core/ci-policy.ts` or `src/cli/main.ts` changed between the two. The prototype ran tests/scenarios/ci-rerun.test.ts, ci-narrative.test.ts, ci-wait-resume.test.ts, card-amend-command.test.ts, card-amend.test.ts, card-continue-ci.test.ts, card-terminal-goal.test.ts, review-requeue-deadline.test.ts, review-rule-ship.test.ts, two-windows.test.ts, narration-quote.test.ts, card-state-stored.test.ts, journal-owed.test.ts, fault-points.test.ts, tests/core/ci-policy.test.ts and tests/surface/card-runner-family.test.ts: 525 pass, 0 fail. The full suite gave 8582 pass, 0 fail. `card-ship-result.ts` grows from 49021 to 49540 bytes, under the cap of rule A9. The stale return writes nothing, so the one `save({ ...run, state: 'WAIT' })` of T0-WAIT-TOKEN-ONCE stays one. Overlap: T1-R3-PANEL (todo) and T0-SHIP-MERGE-QUEUE (issue 1118) hold src/loop/card-ship-result.ts; the named running and registered cards hold neither path."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/"
non_goals:
  - "the text `aidlc card ci-reconcile` prints, which reads `reconciled` also when nothing settled: a follow-up issue"
  - "who issues `gh run rerun`: the operator, as before"
  - "the rerun allowance and the dedupe of `canRerun`"
  - "a run attempt for the scaffold ship path: an unreadable run keeps attempt 1 (R1)"
hygiene: "Issue 1117, option A of the issue: the attempt is read when the intent is recorded. Prototype on 828b45cf: 115 changed lines outside the card file (src 32, the test file 82, the fragment 1). Budget 144 is 125% of 115, rounded up. RED, Windows, Node 22.23.1: `node --test tests/scenarios/ci-rerun-attempt.test.ts` exits 1, 11 of 14 tests fail. Item 2, n = 1, still the latest: deepStrictEqual gets 'BUILD' and outcome 'failure', expected 'SHIP' and 'requested'. Item 3, n = 1: 'BUILD' and 'failure', expected 'SHIP' and 'success'. Item 4: event attempts [undefined, undefined], expected [3, 1]. Item 1, n = 2: attempt 1, expected 2. The issue script printed `BUILD failure` on 828b45cf. Each mutant of item 7 failed its named tests. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (both src files are card-runner files: run the tests `cards impact` lists, tests/surface/card-runner-family.test.ts included, before R3); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T1-TEXT-PILOT-EGRESS (tests check what the runner does with the attempt, not only the stored field); T0-BASE-SYNC-CLEAN-MERGE (the new tests spawn no git process)."
doc_sync: "docs/OPERATIONS.md, Ship gates (GitHub ship path), the paragraph on a red GitHub Actions job (line 914): state that the rerun intent records the attempt GitHub reports, and that `aidlc card ci-reconcile` settles it once, only on a later attempt of that run on the candidate's head. docs/ARCHITECTURE.md, the card runner outcome map (line 260, the persisted rerun): the same sentence. changelog.d/T0-CI-RERUN-ATTEMPT.md."
---

# T0-CI-RERUN-ATTEMPT

Issue: 1117

## Deliverable
A transient CI rerun stays pending until GitHub shows a later attempt of its run on the candidate's head. That attempt settles it once. The failed attempt still visible after the rerun request no longer sends the card to BUILD or starts a second ship.

## Context
The loop records a rerun intent at attempt 1 and asks the operator to rerun the run and call `aidlc card ci-reconcile`. The reconcile reads `gh run view` and maps its status alone. Right after the request, GitHub can still show the failed attempt as the latest. The reconcile then records `failure`, and the next `card next` starts a new ship of the same candidate. The fix keeps option A of the issue in its smallest form. `applyShipResult` reads the run's attempt when it records the intent. `ciReconcile` settles only on a later attempt of the same run and head, and writes nothing otherwise. A rerun of an earlier candidate keeps the base behaviour, so it never holds the current candidate's ship.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ci-rerun-attempt.test.ts tests/scenarios/ci-rerun.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 6 pass; on 828b45cf items 1 to 4 fail as each states. Item 8 holds every existing test of `tests/scenarios/ci-rerun.test.ts`.

## PR summary

### What
A transient CI rerun now stores the attempt GitHub reports for its run. `aidlc card ci-reconcile` settles it once, and only on a later attempt of that run on the candidate's head.

### Why / Intent
Issue 1117. Right after a rerun request, GitHub can still show the failed attempt. The reconcile recorded `failure`, and the next `card next` shipped the same candidate again. Option A of the issue was taken: read the attempt when the intent is recorded.

### How / Behaviour
`applyShipResult` in `src/loop/card-ship-result.ts` reads `gh run view` for a transient failure and keeps a positive safe integer, else attempt 1. `ciReconcile` in `src/loop/card-closure.ts` finds the pending rerun, needs a later attempt, the same run id and the candidate's head, and otherwise writes nothing. The settling save stores the reconcile event as owed, and the command appends it after the save lands.

### System impact
CLI/API/state compatibility: no command or option changes. `OPERATION_RECONCILED` gains `attempt`, `sourceAttempt` and `eventKey`, and becomes an owed event type. A rerun of an earlier candidate settles from any view, as before.
Performance and resource lifetime: one more `gh run view` call for each transient CI failure.
Concurrency and locking: the save is a compare-and-set on the revision. A reconcile that loses a race throws `CARD_RUN_STALE` and appends no event. An append that fails after the save stays owed; the next `ci-reconcile` or `card next` appends it once.

### Security
Permissions and trust boundaries: Not applicable: no new path or grant.
Untrusted input: the `gh run view` JSON. The attempt must be a positive safe integer; the run id and head are compared as exact strings.
Secrets and personal data: Not applicable.
Dependency changes: none.

### Tests and review
`tests/scenarios/ci-rerun-attempt.test.ts` covers acceptance items 1 to 6, the two R3 decision 1 findings and the R3 decision 2 finding. `tests/scenarios/ci-rerun.test.ts` passes unchanged.
Failure cases: attempt 0, the string '2', an unreadable run, a stale attempt, another run id, another head, a gh view without run id or head, a lost race, and an event append that fails after the save.
Evidence and verification limits: DoD exit 0 on Windows, Node 22.23.1. The full suite runs in CI only.

### Risk
Low. A gh view that never shows a later attempt keeps the card waiting on `ci-rerun` until the card deadline.
Failure and detection: `card next` returns `wait` on `ci-rerun`; `aidlc card status` shows the rerun as `requested`.
Rollback and state recovery: revert the commit. A stored rerun keeps its attempt, which the old reconcile ignores.

### Ownership
Card T0-CI-RERUN-ATTEMPT, issue 1117.

### Docs
`docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` at CLOSE (doc_sync), and `changelog.d/T0-CI-RERUN-ATTEMPT.md`.

## Attempt evidence
- Premise check on base 834d400f (origin/main). PR 1148 (T0-SHIP-CI-NARRATIVE) changed the `ci-red` branch of `applyShipResult` (it reads `result.ciEvidence` and adds the CI wait). The rerun intent was still recorded at attempt 1 (`src/loop/card-ship-result.ts:406` and `:413`). `ciReconcile` (`src/loop/card-closure.ts:32-49`) was unchanged. The drafter's prototype applied with no conflict.
- RED: commit 104aa36e. `node --test tests/scenarios/ci-rerun-attempt.test.ts` exits 1: 11 of 16 tests fail, each on an `AssertionError`. Item 2, n = 1, still the latest: 'BUILD', expected 'SHIP'. Item 1, n = 2: attempt 1, expected 2. Item 4: event attempts [undefined, undefined], expected [3, 1]. Items 5 and 6 and item 1, n = 1 pass, as the card states.
- GREEN: commit 872d9539. The prototype's `src/` patch, less one redundant clause: `if (view && fresh)` became the base line `if (view)`, since the stale return follows it.
- DoD at 872d9539: exit 0, `# tests 35`, `# pass 35`, `# fail 0`, typecheck clean, wall time 97 s.
- Related files (the card's sweep list, `tests/surface/card-runner-family.test.ts` and `tests/surface/removed-surface.test.ts`): exit 0, 529 pass, 0 fail.
- Changed lines outside the card file: 163 of budget 170 after the R3 decision 2 repair (src 45, test file 117, changelog 1; added plus deleted, against ebdc5c53).

| Mutant or guard | Change | Tests that failed |
|---|---|---|
| M1 | `view.attempt > rerun.attempt` to `>=` | item 2, still the latest, n = 1 and 2 |
| M2 | run id check to `true` | item 2, run 999, n = 1 and 2 |
| M3 | head check to `true` | item 2, head `e`x40, n = 1 and 2 |
| M4 | earlier-candidate clause removed | item 4, n = 1 and 2 |
| M5 | `hasUnreconciledRerun` filter removed | item 3, n = 1 and 2 |
| M6 | `if (!fresh) return run;` removed | all six rows of item 2 |
| M7 | `attempt` and `sourceAttempt` left out of the event | item 4, n = 1 and 2 |
| M8 | intent fixed at attempt 1 | items 1, 2 (still the latest), 3 and 4, n = 2 |
| M9 | any reported value kept | item 5, attempt 0 and attempt '2' |
| M10 | `catch` replaced by `finally` (unreadable run throws) | item 5, exit 1 |
| M11 | run read for every class | item 6 |
| `if (!rerun) return run;` | removed | item 3, n = 1 and 2 |
| `seen > 0` | removed | item 5, attempt 0 |
| `Number.isSafeInteger(seen)` | removed | item 5, attempt '2' |
| `view.databaseId === undefined \|\|` | removed | ci-rerun.test.ts Q7 (its lookups omit the field) |
| `view.headSha === undefined \|\|` | removed | ci-rerun.test.ts Q7 |
| `!view \|\|` in `fresh` | removed | equivalent: with no view, `fresh` keeps `true` and the outcome stays `lost`, either through the clause or through the caught `TypeError` |
| `deps.config.repository ?` in `applyShipResult` | removed | equivalent: with no repository, `runView` fails, the `catch` keeps attempt 1, and the outcome is the same; only a failed `gh` call is added |

Each mutant ran alone in a `git archive` copy of 872d9539 with a `node_modules` junction, over `tests/scenarios/ci-rerun-attempt.test.ts` and `tests/scenarios/ci-rerun.test.ts`. The copies and junctions were removed. The sweep ran again at b91c58c3 with the repair guards below: every mutant failed its named tests, also the F1 rows for M2, M3 and M6, and G12 and G2 stayed equivalent.

R3 decision 1 (block, F1 and F2) and its repair:
- F1: a gh view without `databaseId` or `headSha` settled the rerun. Repair: only an injected lookup may leave them out; a gh view must show both. Removing the `=== undefined` clauses alone fails `tests/scenarios/ci-rerun.test.ts` Q7, whose lookups omit both.
- F2: a reconcile that lost a race appended its event before its save was refused. Repair: the save comes first; the event follows only a landed save. The `OPERATION_RECONCILED` type is not an owed event type in `src/core/types.ts`, outside allow_paths, so the event is not stored as owed. A process that ends between the save and the append loses the event, and no contradictory event is written.
- RED for the repair: commit 1c7731a4, `node --test tests/scenarios/ci-rerun-attempt.test.ts` exits 1, 6 of 24 fail: F1 without `databaseId` and without `headSha` ('SHIP' with `success`, expected `requested`), F2 (events ['success', 'failure'], expected ['success']), n = 1 and 2. Fix: commit b91c58c3.
- Related files after the repair: the sweep list above, 529 pass, 0 fail; the other eight test files that name `ciReconcile`, `ci-reconcile` or `OPERATION_RECONCILED`, 65 pass, 0 fail.
- Input forms the repair handles, each with its test: a gh view with both ids (F1 "nothing left out"), without `databaseId` (F1), without `headSha` (F1), an injected lookup without both (ci-rerun.test.ts Q7), a save refused as `CARD_RUN_STALE` (F2).

| Repair guard | Change | Tests that failed |
|---|---|---|
| `(lookup !== undefined && value === undefined) \|\|` | removed | ci-rerun.test.ts Q7 |
| `lookup !== undefined &&` | removed | F1 without `databaseId` and without `headSha`, n = 1 and 2 |
| event after the save | a second event appended before the save | F2 and acceptance 4, n = 1 and 2 |

| Item | Proof | Result |
|---|---|---|
| 1 | ci-rerun-attempt.test.ts acceptance 1, n = 1 and 2 | pass |
| 2 | acceptance 2, three rows each for n = 1 and 2 | pass |
| 3 | acceptance 3, n = 1 and 2 | pass |
| 4 | acceptance 4, n = 1 and 2 | pass |
| 5 | acceptance 5, attempt 0, '2' and exit 1 | pass |
| 6 | acceptance 6 | pass |
| 7 | the mutant tables above, each run in a `git archive` copy | every mutant fails its named tests; two equivalent forms named |
| 8 | tests/scenarios/ci-rerun.test.ts, no line changed | pass |
| 9 | changelog.d/T0-CI-RERUN-ATTEMPT.md and tests/surface/changelog-fragments.test.ts | pass |
| 10 | `npm run typecheck` (includes `check:tree`) | exit 0 |

R3 decision 2 (block, F3) and its repair, after the owner's amendment (revision 1: `src/core/types.ts` allowed, budget 170):
- F3: the F2 repair saved the settled rerun, then appended `OPERATION_RECONCILED`. An append failure or a process end between the two lost the event for good. A retry saw the rerun settled and wrote nothing.
- Repair: `OPERATION_RECONCILED` is an owed event type. The settling save stores the event in `journalOwed`, and `deliverOwed` appends it after the save lands. `ciReconcile` first delivers any owed event, then reads the stored run. `card next` also delivers it.
- RED for the repair: commit a810d355, `node --test --test-name-pattern F3 tests/scenarios/ci-rerun-attempt.test.ts` exits 1, 2 of 2 fail: events [], expected [['success', n + 1, n]], n = 1 and 2.
- Neighbouring files that name `ciReconcile` or owed events (card-amend-command, card-amend, card-continue-ci, card-goal, card-terminal-goal, review-requeue-deadline, review-rule-ship, two-windows, card-state-owed): 113 pass, 0 fail.

| F3 repair guard | Change | Tests that failed |
|---|---|---|
| delivery of owed events before the read | removed | F3, n = 1 and 2 |
| event owed in the settling save | `journalOwed` left out | acceptance 4, F2 and F3, n = 1 and 2 |
| delivery after the save | removed | acceptance 4, F2 and F3, n = 1 and 2 |

Each F3 mutant ran alone in the worktree over `tests/scenarios/ci-rerun-attempt.test.ts`, and the file was restored.
