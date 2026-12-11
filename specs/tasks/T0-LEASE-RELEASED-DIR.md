---
id: T0-LEASE-RELEASED-DIR
title: "A released lease is written to `leases/released/<hash>.json` and its top-level file is removed in the same lease section, and every lease read and section falls back to it"
status: merged
branch: T0-LEASE-RELEASED-DIR
worktree: D:\wt\AIDLC\T0-LEASE-RELEASED-DIR
allow_paths:
  - src/coordination/lease.ts
  - src/state/store.ts
  - tests/infra/lease.test.ts
  - tests/surface/lease-heartbeat.test.ts
  - tests/scenarios/release-lease.test.ts
  - tests/scenarios/takeover-done-race.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-LEASE-RELEASED-DIR.md
  - specs/tasks/T0-LEASE-RELEASED-DIR.md
dod_command: npm run typecheck && node --test tests/infra/lease.test.ts tests/infra/store.test.ts tests/infra/lock-order.test.ts tests/surface/lease-heartbeat.test.ts tests/scenarios/health-op.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/foreign-dispatch.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a lease section writes a record whose `released` is true, `LeaseStore` shall write it to `<leases>/released/<hash>.json` first and then remove `<leases>/<hash>.json`.
  - R2. When a lease section writes a record whose `released` is false, `LeaseStore` shall write it to `<leases>/<hash>.json` only and leave `<leases>/released/<hash>.json` as it is.
  - R3. Every lease section shall take the lock `<leases>/<hash>.json.lock` with the rank of the base, wherever the record of its key is stored.
  - R4. `LeaseStore.read` and every lease section shall use `<leases>/<hash>.json` when it exists, else `<leases>/released/<hash>.json`.
  - R5. When `claim` or `takeover` acts on a released record, the record it writes shall carry that record's generation plus one, wherever the released record is stored.
  - R6. A released record already stored at `<leases>/<hash>.json` shall stay there until a lease section of its key writes a record.
  - R7. When the heartbeat (`renewSessionCardLeases`) scans for due leases, it shall list and read only the files of `<leases>`, none under `<leases>/released/`.
  - R8. `updateJson` called without the options `read` and `write` shall read and write the file it is given, as on the base.
  - R9. `docs/ARCHITECTURE.md`, persisted-state table, shall state (a) that the last released record of a key is stored at `leases/released/<hash>.json`, (b) under the lock of `leases/<hash>.json`, (c) that the top-level file wins when both exist, and (d) that a lease released before this card stays at the top level until its key is written.
  - R10. `docs/OPERATIONS.md`, heartbeat paragraph, shall state (a) the scan skips `leases/released/`, (b) a renewal reads a lease released after the scan there, under its lock, and refuses it, and (c) older released leases stay scanned until written.
  - R11. `changelog.d/T0-LEASE-RELEASED-DIR.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/lease.test.ts`, new test. `setLockObserverForTests` sees one lock for the `release`: the top-level file, rank `card lease`. After it, the top-level file is absent, and the released file and `read` hold the whole released record. `fence` refuses `no live lease`. RED on the base. [R1] [R3] [R4] [dod arm 2]
  - 2. Same test. A `claim` by another actor returns `acquired` with the whole record at generation 1, and `read` returns it. The top-level file holds it and the released file is unchanged. After a second release, `takeover` returns generation 2. [R2] [R4] [R5] [dod arm 2]
  - 3. `tests/infra/lease.test.ts`, new test. With `<top-level file>.lock` held and the record only under `released/`, `claim` and `takeover` refuse `locked`. The top-level file stays absent and the released file byte-identical. RED on the base. [R3] [dod arm 2]
  - 4. `tests/infra/lease.test.ts`, new test. With the rename onto the released file failing (EIO), `release` throws, the top-level file is byte-identical and no released file exists. With the removal of the top-level file failing, `release` throws, both files exist, `read` returns the unreleased top-level record and a `claim` of another actor returns `held`. RED on the base. [R1] [R4] [dod arm 2]
  - 5. `tests/infra/lease.test.ts`, new test. A released record written at the top level with generation 4 stays there, with no released file, after a refused `heartbeat`. A `claim` then returns generation 5, and its release leaves no top-level file. RED on the base. [R5] [R6] [dod arm 2]
  - 6. `tests/surface/lease-heartbeat.test.ts`, new test. With a released lease of session S under `released/` and a due lease of S, a scan reads no path under `released/` and renews the due lease. RED on the base. The base acceptance 9 (a lease released between the scan and its renewal stays released) passes with no line changed. [R7] [R10] [dod arm 2]
  - 7. Base lines that read a released record by path read the released file: lease.test.ts:119, :172, :175, :183, :185; lease-heartbeat.test.ts:46 (`bytes`); release-lease.test.ts:261; takeover-done-race.test.ts:144. lease-heartbeat.test.ts acceptance 1 adds one assertion that `T1-RELEASED` has no top-level file. [R1] [dod arm 2]
  - 8. `tests/infra/store.test.ts`, `tests/infra/lock-order.test.ts`, `tests/scenarios/fault-points.test.ts` and `tests/infra/update-json.test.ts` (run by `npm run typecheck`) pass with no line changed. Every other test of the DoD files passes with no line changed. [R3] [R4] [R8] [dod arm 1] [dod arm 2]
  - 9. Doc text (reviewer-verified against the diff). `docs/ARCHITECTURE.md` makes statements (a) to (d) of R9. `docs/OPERATIONS.md` makes statements (a) to (c) of R10. [R9] [R10]
  - 10. `tests/surface/changelog-fragments.test.ts` passes with the fragment of R11. [R11] [dod arm 2]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "`LeaseStore.release` (src/coordination/lease.ts:118-123) keeps a released record at `<leases>/<hash>.json`. So do the release writes of src/loop/controller.ts:593 and src/loop/release-runner.ts:279. `purgeReleased` (:150-155) has no caller under src/, bench/ or bin/. The heartbeat (src/hooks/index.ts:659-672) reads every `.json` file of `<leases>` once per minute window per session. This checkout's `.aidlc/leases` held 1105 files on 2026-12-06, 375 of them released."
  same_class: "Every release write goes through `LeaseStore.update`: lease.ts:121, controller.ts:593, release-runner.ts:279. The generation checks read the record through `read` or `update`: src/loop/card-runner.ts:892, :1137, :1427-1437, :1485. A deleted record would restart the next claim at generation 0, so a claim and a release keep the record. Only `purgeReleased` deletes it, until card T0-LEASE-PURGE-DROP removes that method."
sweep: "git grep at main 1b6a2e3f. The heartbeat scan lists `<leases>` only (hooks/index.ts:659). It reads names ending `.json`, so the entry `released` is skipped. Doctor `interruptedWritesReport` (src/state/store.ts:395-452) lists `<leases>` without recursion. Doctor `hookActivity` (src/cli/main.ts:206) stats the directory. `GoalStore.recover` (src/state/goal-store.ts:152) has no caller. `LeaseStore.list` (lease.ts:135) has no caller under src/ and reads the top level only. `LeaseStore.file` stays the top-level path: release-runner.ts:123 and :259 compare it as the lease identity. Every lock path in tests is `${file}.lock`. Tests that list `<leases>` (takeover-done-goal.test.ts:33, takeover-done-race.test.ts:41, goal-merged-card.test.ts:17) snapshot before any release. A prototype outside the repository ran the 24 test files that touch leases. The two failures it found are the release-lease and takeover-done-race lines of acceptance 7. Prototype size: src 30 lines, tests 115. Docs: ARCHITECTURE.md:212, OPERATIONS.md:472."
non_goals:
  - "moving unreleased expired leases out of the top level: the owner did not decide them; they stay at `<leases>/<hash>.json`"
  - "a bulk move of the released records already at the top level (375 in this checkout): each moves when a section of its key writes (R6)"
  - "removing `LeaseStore.purgeReleased`: card T0-LEASE-PURGE-DROP; here it removes both files of a released record"
  - "doctor `interruptedWrites` and `GoalStore.recover` for `leases/released/`: a temp file left there by a crash is not reported or removed"
  - "`LeaseStore.list` over `released/`: it has no caller and keeps reading the top level"
hygiene: "Owner decision of 2026-12-06 on issue 583: released leases move to `leases/released/`, which `claim` also reads. Generations are kept and the heartbeat scan shrinks. Checked on 2026-12-06 against the ten newest lessons of docs/LESSONS.md. The RED receipt is the complete TAP output (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL). TEMP, TMP and saved output go to a scratch directory of this lane outside the user profile (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). The test lines are budgeted per RED row with whole-record pins (T0-GRACE-STORED-GE, T0-DONE-GOAL-TERMINAL). No new file under src/, so `startFsCalls` does not change. `src/state/store.ts` is in the coverage record of `.claude/skills/verify-card-run-writes/SKILL.md` (`atomicWriteJson`, `atomicWriteText`). This card changes `updateJson` only, and the DoD runs `tests/scenarios/fault-points.test.ts`. Fixed ISO timestamps."
doc_sync: docs/ARCHITECTURE.md, docs/OPERATIONS.md
---

# T0-LEASE-RELEASED-DIR

From issue 583. Card 1 of 2; T0-LEASE-PURGE-DROP removes `purgeReleased`.

## Deliverable
A released lease is kept under `leases/released/`, so the heartbeat scan of `leases/` no longer reads it, and its generation continues at the next claim.

## Design
`updateJson` (`src/state/store.ts`) takes two optional functions, `read` and `write`. They replace its own read and write of `file`. The lock, the ownership check and `within` stay as on the base.

`LeaseStore.update` passes both, with the top-level file as the lock file. `read` is `LeaseStore.read`: the top-level record, else the released one. `write` puts a released record under `released/` and then removes the top-level file with `rmSync(..., { force: true })`. It puts any other record at the top level and leaves the released file. `LeaseStore.releasedFile(key)` returns the released path. `purgeReleased` removes the top-level and the released file of a released record.

A record moves only inside its lock section, and the top-level file is removed only after the released copy is written. So a lock-free `read` that misses the top-level file finds the released copy, unless the key has never been released or `purgeReleased` deleted both files. A failure between the two steps of a release leaves both files; the top-level file wins, which is the record before the release. A claim writes one file, so it has no such state.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/lease.test.ts tests/infra/store.test.ts tests/infra/lock-order.test.ts tests/surface/lease-heartbeat.test.ts tests/scenarios/health-op.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/foreign-dispatch.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the move, lock, fault, fallback and heartbeat tests pass; every other test passes with only the lines of acceptance 7 changed.
