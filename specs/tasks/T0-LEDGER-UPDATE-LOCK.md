---
id: T0-LEDGER-UPDATE-LOCK
title: "`OperationLedger.update` changes an operation record in one `updateJson` section, so two writers keep both updates and an `<opId>.json.lock` held through the lock wait refuses with `LOCKED`"
status: merged
branch: T0-LEDGER-UPDATE-LOCK
worktree: D:\wt\AIDLC\T0-LEDGER-UPDATE-LOCK
allow_paths:
  - src/coordination/reconcile.ts
  - tests/infra/ledger-update.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-LEDGER-UPDATE-LOCK.md
  - specs/tasks/T0-LEDGER-UPDATE-LOCK.md
dod_command: npm run typecheck && node --test tests/infra/ledger-update.test.ts tests/infra/reconcile.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/surface/verifier.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `OperationLedger.update` (`src/coordination/reconcile.ts:115-120`) shall read, patch and write the record in one `updateJson` section of `<opId>.json` (`src/state/store.ts:249`), so an update that another process makes meanwhile stays in the record.
  - R2. WHEN `<opId>.json.lock` stays held through the lock wait of an update, `markIssued`, `markRunning`, `markResult` or a `reconcile` of a record that is not settled shall throw `StoreError` `LOCKED` and write nothing.
  - R3. WHEN the stored record is `succeeded`, `failed` or `cancelled`, `reconcile` shall return it without running the lookup and without an update, also while `<opId>.json.lock` is held.
  - R4. The `OperationLedger` constructor shall take an optional second argument `{ lockTimeoutMs }`, the longest wait of each update for a held lock, and keep the 2 s default of `withLock` when it is left out.
  - R5. A new sentence of `docs/ARCHITECTURE.md` line 14, after the `store.ts` sentence, shall state (a) `coordination/reconcile.ts` runs each update of an operation record after its intent through `updateJson`; (b) the operation lock is a leaf.
  - R6. `docs/OPERATIONS.md` line 265 shall end by stating (a) each status change after the intent is one update under `operations/<opId>.json.lock`; (b) a lock held through the 2 s wait refuses it with `LOCKED`, writing nothing; (c) `aidlc doctor` lists an abandoned lock.
  - R7. `changelog.d/T0-LEDGER-UPDATE-LOCK.md` shall state in one line that each status change of an operation record after its intent is one locked update, and that a lock held through the lock wait refuses it with `LOCKED`.
acceptance:
  - 1. `tests/infra/ledger-update.test.ts`, new, its first test. A ledger built with `lockTimeoutMs: 50` meets a lock that names this process and a lock that names pid 999999. Each of `markIssued`, `markRunning`, `markResult` and `reconcile` throws `LOCKED` in under 1 s, and the record and the lock keep their bytes. Fails on main: no call throws. [R2] [R4] [dod arm 2]
  - 2. The same test. With a lock that names this process, `reconcile` of a `succeeded` record returns the stored record and never calls its lookup. This passes on main too. [R3] [dod arm 2]
  - 3. Same file, second test, with test-only barriers in two child processes. Writer `a` (`markResult`, `evidenceRef`) pauses after its read of the record. Writer `b` (`markIssued`, `providerOperationId`) starts after that read. `a` is released only once `b` has read the record or met a held lock. Both exit 0, the record holds `a` and `b`, `b` met the lock, and no lock is left. Fails on main: `b` is lost. [R1] [dod arm 2]
  - 4. In the test of item 3, every wait of writer `a` and of the parent, the exit of both writers included, ends with an error after 10 s, and a spawn error fails the test. On every path the parent stops each child and awaits its end. The test runs no loop of updates. [R1]
  - 5. Guard sweep in the Attempt evidence: removing `lockTimeoutMs` from the ledger of item 1 fails item 1. [R4]
  - 6. `tests/infra/reconcile.test.ts`, the two `tests/scenarios/op-*.test.ts` files and the other DoD files pass with no line changed. [R1] [R2] [R3] [dod arm 2]
  - 7. One line of the Attempt evidence holds the exit code and the last line of `npm run build && npm run bench -- --check` on the candidate: no journey of `bench/journeys.ts` updates the ledger. [R1]
  - 8. Reviewer-verified against the diff. `docs/ARCHITECTURE.md` states R5 (a) and (b), and the `store.ts` sentence that `tests/surface/prose.test.ts:384` pins is unchanged. `docs/OPERATIONS.md` states R6 (a) to (c). [R5] [R6] [dod arm 1]
  - 9. The changelog line states R7 (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 10. `npm run typecheck` exits 0. It also runs `npm run check:tree`, which holds `tests/surface/prose.test.ts`. [dod arm 1]
depends_on: []
budget: 150
tdd: true
sweep: "Main 17b2cbd5, after T0-LEDGER-OPEN-SETS (PR 761). Issue 537 cites fc3b8684. Now `src/coordination/reconcile.ts:12` is the store import, `:35-40` the class field and constructor, `:94-101` `reconcile` and `:115-120` `update`; `docs/ARCHITECTURE.md:14`, `docs/OPERATIONS.md:265` and `src/loop/release-runner.ts:313`, `:568`, `:575-576` hold the cited text. `src/loop/card-runner.ts:1894`, `:1903` are now `:1914`, `:1923`; `src/cli/main.ts:463`, `:1394` are now `:585` (`goal reconcile`) and `:1604` (`ops reconcile`). `git grep -n -E '[.](markIssued|markRunning|markResult|reconcile)[(]' -- src` gives 17 callers: release-runner.ts:313, :568, :575, :576; card-runner.ts:1914, :1923, :1953, :1975, :1996, :2026, :3529, :3581, :3592, :3604, :3610; cli/main.ts:585, :1604. `git grep -n -E 'atomicWrite(Json|Text)[(]' -- src` gives the ledger writes reconcile.ts:77 (`recordIntent`) and :118 (`update`), and the siblings of the diagnosis. Doctor scans `operations` (`src/state/store.ts:374`, `:430`); `tests/surface/doctor-interrupted-writes.test.ts:90` lists `operations/op-1.json.lock`. `listJsonFiles` (`src/state/store.ts:365`) keeps only names ending in `.json`, so `OperationLedger.list` never reads a lock. `tests/surface/prose.test.ts:384` pins the whole `store.ts` sentence of `docs/ARCHITECTURE.md:14`, so R5 adds a sentence; no test pins `docs/OPERATIONS.md:265`. `aidlc cards impact`: 11 test files import `reconcile.ts`. The DoD runs the six that update a record (`reconcile`, `op-intent-dup`, `release-reissue`, `release-lease`, `ops-cwd`, `verifier`); `store`, `verifier-binding`, `retain-stale-candidate`, `ledger-open-sets` and `_harness.ts` construct or read it, and `removed-surface` names its exports, which stay. No journey of `bench/journeys.ts` updates the ledger."
forbid: [network, credentials]
diagnosis:
  root_cause: "`OperationLedger.update` (`src/coordination/reconcile.ts:115-120`) predates `updateJson`. T1-GOAL-UPDATE moved goal, card-run and lease writes onto the lock and left this one, so a writer whose read came before another writer's rename writes the older fields back."
  same_class: "Checked every `atomicWriteJson` and `atomicWriteText` call under `src/`. The review queue writes (`src/coordination/review-queue.ts:125` to `:363`) run inside the queue's `withLock` section (`:96`). Two writers of shared state stay unlocked, each a follow-up issue: `GoalStore.saveRelease` (`src/state/goal-store.ts:133-137`, a T1-GOAL-UPDATE non-goal), and the `IncidentLedger` mutations (`src/maintain/incident.ts:54`, `:60`, `:74`, `:84`), which write a snapshot that the caller read, so a lock on `write` (`:40-44`) alone does not fix them. The other calls write a new file, a worktree file or one session's marker: `recordIntent`, `card-runner.ts:2752`, `:2815`, `:4218`, `src/review/mutants.ts:221`, `:234`, `:273`, `src/hooks/index.ts:658`."
non_goals:
  - "T0-LEDGER-RECONCILE-SETTLED, the second card: under the lock, `reconcile` (`src/coordination/reconcile.ts:94-101`) rechecks that the record is not settled and takes the fallback `providerOperationId` from the record it updates, and `markRunning` (`:86`) takes `issuedAt` there; it also adds the guard of issue 537, a test after `tests/infra/goal-update.test.ts:90` that refuses a direct write in `reconcile.ts` outside `recordIntent`"
  - "follow-up issues: `GoalStore.saveRelease`, and the `IncidentLedger` mutations with their caller-level snapshots (diagnosis, same_class)"
  - "`recordIntent`: it writes a new file named by a fresh random id, and stays a plain write"
  - "a test of the lock order (T0-LOCK-ORDER-TEST, issue 550), a change to `withLock`, `updateJson` or a refusal text, and removing a lock"
  - "the row `operations/<opId>.json` of the persisted-state table (`docs/ARCHITECTURE.md:214`)"
hygiene: "A prototype on 17b2cbd5 (numstat: reconcile.ts 10/6, ledger-update.test.ts 69/0, each doc 1/1, changelog 1/0) passed `npm run typecheck`, the DoD files, and `npm run build && npm run bench -- --check` (exit 0). Item 3 passed in 6 of 6 runs (1.4 s each). On main, items 1 and 3 failed in 6 of 6 runs; item 3 always lost `b` and saw no held lock. The barriers live in the child script only: it replaces `fs.readFileSync` and `fs.openSync` and calls `syncBuiltinESMExports` before it imports `reconcile.ts`, so the named imports of `src/state/store.ts` see the replacements. `a` pauses inside its read; `b` marks its read, or an `EEXIST` of its lock create. The prototype `update` keeps its patch argument and throws `unknown operation <id>` inside the change for a missing record, which `tests/infra/reconcile.test.ts:147-151` pins. `git stash` in a linked worktree changes the stash of the main checkout."
doc_sync: "docs/ARCHITECTURE.md line 14; docs/OPERATIONS.md line 265"
---

# T0-LEDGER-UPDATE-LOCK

## Deliverable
Each update of an operation record after its intent is one `updateJson` section of the record, so two writers at once keep both updates.

## Why
Issue 537 (audit index 532). `OperationLedger.update` reads the record, merges a patch and writes it with no lock. A ship, a release step and `aidlc ops reconcile` all write operation records. When two of them write one record at once, the later write can put back the status and fields that the earlier write replaced.

This card takes the issue's proposal: `update` runs through `updateJson`, and the operation lock is a leaf. Both audit planners accepted the behaviour change. An `<opId>.json.lock` that stays held through the lock wait refuses with `LOCKED`, as for every other record, and `aidlc doctor` lists an abandoned one.

One window stays open. `reconcile` reads the record, runs the lookup, then updates, so a result recorded between the read and the update is replaced. The second card, T0-LEDGER-RECONCILE-SETTLED, closes it and takes the guard of the issue, which does not fit this card's budget.

## Lines of `src/coordination/reconcile.ts` this card changes
At main 17b2cbd5:
- `:12`, the import from `../state/store.ts` (adds `updateJson`).
- `:35-40`, the class field and the constructor (R4).
- `:115-120`, `update` (R1).

## Budget
Added plus deleted lines of the lane, with the sections the lane adds to this file.

| Part | Lines |
|---|---|
| `src/coordination/reconcile.ts` | 16 |
| `tests/infra/ledger-update.test.ts` | 69 |
| `docs/ARCHITECTURE.md`, `docs/OPERATIONS.md` | 4 |
| Changelog fragment | 1 |
| `## PR summary` | 32 |
| `## Attempt evidence` | 27 |
| Total | 149 |

The first four rows are the counts of the prototype of the hygiene note. The PR summary has no blank line inside. It holds `## PR summary`, the nine headings, one sentence under each heading and the eleven `PR-TEMPLATE.md` labels, each on its own line, then one blank line. The Attempt evidence holds its heading and a blank line (2), the attempt line (1), one fence (2), the raw five-line TAP summaries of the RED run, DoD arm 1 and DoD arm 2 (15), the raw `git diff --numstat` block of six files (6) and the bench line of item 7 (1).

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/ledger-update.test.ts tests/infra/reconcile.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/surface/verifier.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the two tests of `tests/infra/ledger-update.test.ts` pass, and every test that exists on the base passes with no line changed.

## PR summary
### What
`OperationLedger.update` now reads, patches and writes an operation record in one `updateJson` section of `<opId>.json`.
### Why / Intent
Issue 537: two writers of one record could write back stale fields, so one update was lost.
### How / Behaviour
`update` passes its patch to `updateJson`, which takes `<opId>.json.lock`, reads the stored record and writes the merged record.
### System impact
A lock held through the 2 s wait now refuses a status change with `LOCKED` and writes nothing.
CLI/API/state compatibility: the `OperationLedger` constructor takes an optional second argument `{ lockTimeoutMs }`; stored records do not change.
Performance and resource lifetime: each update creates and removes one lock file; no process starts.
Concurrency and locking: the operation lock is a leaf; `reconcile` still reads before its lookup, which T0-LEDGER-RECONCILE-SETTLED closes.
### Security
Permissions and trust boundaries: Not applicable: the change writes only under `.aidlc/operations`.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none is read or written.
Dependency changes: Not applicable: no package changes.
### Tests and review
`tests/infra/ledger-update.test.ts` holds two tests that fail on the base and pass on the fix.
Failure cases: a held lock and an abandoned lock refuse each update; two child processes with barriers keep both updates.
Evidence and verification limits: the DoD and the bench check passed on Windows with Node 22; CI runs the full suite. The diff is 204 added+deleted lines against budget 150 (src 16; test 108 vs 69 budgeted, since the prototype was the older loop; card sections 75 vs 59).
### Risk
Medium: four ledger calls and `reconcile` gain a lock wait and a new refusal.
Failure and detection: a held lock gives `LOCKED` with the lock path, and `aidlc doctor` lists an abandoned lock.
Rollback and state recovery: revert the commit; the change leaves no state apart from a lock a crash leaves.
### Ownership
Card T0-LEDGER-UPDATE-LOCK, goal g-20261202112157-727648, issue 537.
### Docs
`docs/ARCHITECTURE.md` line 14 and `docs/OPERATIONS.md` line 265 state the locked update.

## Attempt evidence

Attempt 1. RED commit 098710cb, GREEN commit e4e74bbd, base ff6ef518. 204 added+deleted lines against budget 150 (src 16; test 108 vs 69 budgeted, since the prototype was the older loop; card sections 75 vs 59). Bench, `npm run build && npm run bench -- --check` on e4e74bbd: exit 0, last line `bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet`.

RED on the base `src/` (`node --test tests/infra/ledger-update.test.ts`, run 1 of 6, each exit 1 with b lost), then DoD arm 1 and arm 2 on e4e74bbd, exit 0:
```
# tests 2
# pass 0
# fail 2
# skipped 0
# duration_ms 767.9273
# tests 190
# pass 190
# fail 0
# skipped 0
# duration_ms 7528.6898
# tests 155
# pass 152
# fail 0
# skipped 3
# duration_ms 23380.082
```
The new file alone on e4e74bbd passed 6 of 6 runs, each `# pass 2`, `# fail 0` (1291 to 1505 ms). RED durations: 748 to 1050 ms.

`git diff --numstat ff6ef518 e4e74bbd`:
```
1	0	changelog.d/T0-LEDGER-UPDATE-LOCK.md
1	1	docs/ARCHITECTURE.md
1	1	docs/OPERATIONS.md
10	6	src/coordination/reconcile.ts
108	0	tests/infra/ledger-update.test.ts
```

| Item | Proof | Result |
|---|---|---|
| 1, 2 | ledger-update.test.ts test 1: fails on the base, passes on e4e74bbd | pass |
| 3, 4 | ledger-update.test.ts test 2: fails on the base (b lost, no lock met), passes 6 of 6 | pass |
| 5 | Guard sweep G1 below | pass |
| 6 | DoD arm 2; numstat changes no existing test file | pass |
| 7 | Bench line above | pass |
| 8, 9 | `git diff ff6ef518 e4e74bbd -- docs changelog.d`; changelog-fragments.test.ts in arm 2 | reviewer to verify |
| 10 | DoD arm 1 | pass |

Guard sweep, each loosened form run alone, then restored: G1 item 1 ledger without `lockTimeoutMs`: ledger-update.test.ts exit 1, `# fail 1`. G2 `update` passes `{}` for `this.lock`: ledger-update.test.ts exit 1, `# fail 1`. G3 the `unknown operation` throw removed: reconcile.test.ts exit 1, `# fail 1`.
