---
id: T0-LOCK-AGE
title: "A lock older than 60 s whose pid is running is refused and listed with its age"
status: merged
branch: T0-LOCK-AGE
worktree: D:\wt\AIDLC\T0-LOCK-AGE
allow_paths:
  - src/state/store.ts
  - tests/infra/lock-age.test.ts
  - tests/surface/doctor-interrupted-writes.test.ts
  - tests/infra/journal-lock.test.ts
  - tests/infra/update-json.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-LOCK-AGE.md
  - specs/tasks/T0-LOCK-AGE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/lock-age.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/infra/journal-lock.test.ts tests/infra/goal-store.test.ts tests/infra/lease.test.ts tests/infra/review-queue-lock-wait.test.ts tests/infra/store-rename-retry.test.ts tests/infra/stray-processes.test.ts tests/infra/web-cache.test.ts tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-run.test.ts tests/infra/web-devtools-stop.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/manifest-lock.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/review-block.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/seal-binding.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/fault-points.test.ts tests/surface/lease-heartbeat.test.ts tests/infra/web-devtools-start.test.ts tests/infra/web-version.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. One `store.ts` function shall give a lock's age, parsing the owner text once per refusal or doctor entry, as the lock clock minus the time of the first `at=<non-space run>` at a word boundary, valid only when `Date.parse` of the run is finite and `toISOString` of that time gives the run back.
  - R2. For a pid `processAlive` (`store.ts:302`) counts as running and an age above 60,000 ms (compared in ms; n is whole seconds rounded down), with C `the lock is <n> s old and pid <pid> may be a reused one; delete <P> only once no aidlc command is running on this state directory, then run the command again`, `locked()` (`:260`) shall refuse with `locked by another writer (<owner text>); ` and C, P the lock path, and doctor (`:338`) list `lock, pid <pid> is running, but ` and C, P the quoted relative path. One function builds C.
  - R3. Every other lock shall keep main's refusal and listing, among them an age of 60,000 ms or less, a missing or invalid `at=`, a time after the clock, no usable pid and a pid not running (`staleLockAction`, `:279`, unchanged). Age removes, writes or creates no lock, and the change does not run.
  - R4. The age clock shall come from `setLockClockForTests(now: (() => number) | undefined)`, exported like `setRenameRetryForTests` (`:53`), default `Date.now()` read at each call; the deadline built at `:215` and compared at `:227` stays as on main.
  - R5. `docs/OPERATIONS.md` shall state R2 and R3 in the line 97 sentence that starts `A file whose process is running is not listed`, the paragraph one line in place (`stray-processes.test.ts:660`), and at line 789 give its `locked by another writer` text for a lock up to 60 s old and name the R2 text for an older one. No other paragraph changes.
  - R6. `changelog.d/T0-LOCK-AGE.md` shall state R2 and R3 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/infra/lock-age.test.ts`, new; seam restored in a `finally`, `process.kill` stubbed. Lock `pid=<live> at=2026-09-11T10:00:00.000Z nonce=x`; at +60,000 ms main's refusal and no doctor entry; at +60,001 ms the whole R2 texts with `60 s`; at +3 days `259200 s`; an EPERM pid counts as running. Lock and record bytes unchanged, the change never entered. [R1] [R2] [R4] [dod arm 3]
  - 2. Same file, the clock 3 days after, main's text for each row. No `at=`; `at=old`; `at=2026-09-11`; `at=2026-02-30T00:00:00.000Z`; `xat=<valid>`; `at=old at=<valid>`; `at=<valid>x`; a time 1 ms after the clock; a dead pid; no usable pid. [R1] [R3] [dod arm 3]
  - 3. Named contract changes, lock texts kept. `doctor-interrupted-writes.test.ts:196` at +60,000 ms stays `none`; a twin at +60,001 ms lists its 10 locks as R2 entries, no temp. `:393` runs its live row at +60,000 ms; a new row at +60,001 ms expects the whole R2 message. `:444` and `:456` list the fixture's live lock first, its seconds between the floored ages before and after the spawn, other text exact, then GOALS and LEASES; snapshot unchanged. `journal-lock.test.ts:201` expects the R2 refusal with `43202 s`. [R2] [R3] [dod arm 3]
  - 4. RED is behavioural, run on main plus only a seam export that does nothing; items 1 and 3 fail on the R2 text, not on an import. `update-json.test.ts:117` runs at its lock time + 30 s, regex unchanged; other DoD files pass unchanged. [R2] [R3] [dod arm 2] [dod arm 3]
  - 5. Guard sweep in the attempt evidence, each alone failing a row. `>` to `>=`; no round-trip check; the last `at=` taken; `Date.now` captured at load; the doctor clause dropped. One parse per inspection is reviewer-verified. [R1] [R2] [R4] [dod arm 3]
  - 6. Before SHIP the verify-card-run-writes check gives `in sync`; `atomicWriteJson` and `atomicWriteText` unchanged. [R3] [dod arm 3]
  - 7. The docs state R5 and the changelog R6 (reviewer-verified); no test pins line 789. [R5] [R6] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 120
tdd: true
diagnosis:
  root_cause: "`locked()` (`store.ts:263-264`) and doctor (`:368-370`) read only the pid; the `at=` written at `:214` is never read, so a killed writer's pid held by another process reads as a live writer."
  same_class: "Doctor's temp entries carry no time; `review-queue.ts:311` and `web.ts:587` check other records."
sweep: "Main d545ee2a. DoD files: `git grep -l -E 'pid=\\$\\{process\\.pid\\}|locked by another writer|LOCKED|/locked/|locked\\(' -- tests` less 10 name-only matches; prose and update-json run in check:tree."
forbid: [network, credentials, "a write, rename or removal of a lock file"]
non_goals:
  - "removing a lock by age, or treating age as proof of reuse"
  - "the process start time in the lock (issue 620, alternative A)"
  - "`src/cli/main.ts` and OPERATIONS.md Sessions"
hygiene: "No real sleep; the 36 DoD test files took 111 s on main 1b2bfeb5 (1,471 pass, 0 fail)."
doc_sync: "docs/OPERATIONS.md lines 97 and 789"
---

# T0-LOCK-AGE

## Deliverable
Issue 620, its Recommended fix. `src/cli/main.ts:426` only prints the report. T0-CWD-REFUSAL-TEXT may edit other OPERATIONS.md paragraphs.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
A lock whose pid is running and whose `at=` time is more than 60 s old is now refused, and listed by `aidlc doctor`, with its age in whole seconds and the instruction for a pid that may be a reused one. All other locks keep their earlier text.

### Why / Intent
Issue 620: a killed writer left its lock, and another process took its pid. The refusal and doctor read only the pid, so the old lock showed as a live writer and the operator had no reason to remove it.

### How / Behaviour
`lockAgeMs` in `src/state/store.ts` reads the first `at=` at a word boundary once and keeps only a time that `toISOString` gives back exactly. `oldLockClause` builds the age clause for an age above 60,000 ms, and `locked()` and `interruptedWritesReport()` add it only for a running pid. Tests set the clock with `setLockClockForTests`; else `Date.now()` is read at each call.

### System impact
Only the text of a `LOCKED` refusal and of a doctor entry changes. The lock deadline, the lock bytes and the writes are as before; age removes, writes or creates no lock.

### Security
No new input, file access or command. The owner text in the refusal is the same text as before.

### Tests and review
New `tests/infra/lock-age.test.ts` covers the 60,000 ms boundary, three days, EPERM and ten rows that keep the earlier text. The doctor, journal-lock and update-json tests change as the card names. Each guard was loosened and failed a row.

### Risk
Low. A slow clock or a lock written by another tool can show an age; the instruction tells the operator to check that no aidlc command runs before deleting.

### Ownership
Card T0-LOCK-AGE, goal g-20261130204601-9e40bc.

### Docs
`docs/OPERATIONS.md` Interrupted writes (line 97) and the `Journal.append` paragraph (line 789) state the new text; `changelog.d/T0-LOCK-AGE.md` records it.

## Attempt evidence

| Item | Evidence |
|---|---|
| 1 | `tests/infra/lock-age.test.ts`, group "a running pid whose lock is older than 60 s": +60,000 ms main text and `none`; +60,001 ms whole R2 texts, `60 s`; +3 days `259200 s`; EPERM pid 5151 counts as running; lock and record bytes unchanged, change not entered. RED at c77dbbda (3 fail on the R2 text). |
| 2 | Same file, group "every other lock keeps main text": the ten rows, clock +3 days, whole refusal and doctor result each. |
| 3 | `doctor-interrupted-writes.test.ts`: running-process test at +60,000 ms gives `none`; twin at +60,001 ms lists the 10 locks as R2 entries, no temp; LOCKED messages at +60,000 ms plus the +60,001 ms R2 row; both doctor CLI tests list the live lock first with its seconds between the floored ages before and after the spawn, then GOALS and LEASES, snapshot unchanged. `journal-lock.test.ts` expects the whole R2 refusal with `43202 s`. |
| 4 | RED c77dbbda = main 7fcc199f plus a no-op `setLockClockForTests` and the tests: 72 tests, 64 pass, 8 fail, all on the R2 text (no import error). `update-json.test.ts` live-lock test runs at lock time + 30 s, regex unchanged. |
| 5 | Guard sweep (scratch mutants, source restored in a finally): `>` to `>=` fails "at 60,000 ms"; no round-trip fails "a date without a time" and "a day that does not exist"; last `at=` fails "the first at= is taken"; `Date.now()` captured at load fails journal-lock "a held journal lock refuses"; doctor clause dropped fails the three R2 doctor rows; no `\b` fails "xat= ..."; a time-prefix regex in place of `\S+` fails "the first at= is taken" and "a time followed by other characters"; no pid check in `locked()` fails "no usable pid". |
| 6 | verify-card-run-writes: `node --test tests/scenarios/fault-points.test.ts` 34 pass, 0 fail; `store.ts` changes no write or its order, `atomicWriteJson` and `atomicWriteText` unchanged: in sync. |
| 7 | OPERATIONS.md line 97 sentence extended in place (one line); line 789 gives the up-to-60 s text and names the R2 text; changelog fragment states R2 and R3. |
| 8 | DoD: typecheck clean, `check:tree` pass, 36 files pass (receipt in the attempt record). |
