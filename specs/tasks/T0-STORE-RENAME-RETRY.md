---
id: T0-STORE-RENAME-RETRY
title: "A state write repeats a refused rename for up to 2 s"
status: merged
branch: T0-STORE-RENAME-RETRY
worktree: D:\wt\AIDLC\T0-STORE-RENAME-RETRY
allow_paths:
  - src/state/store.ts
  - tests/infra/store-rename-retry.test.ts
  - tests/scenarios/t0-flow.test.ts
  - tests/surface/incident.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-STORE-RENAME-RETRY.md
  - specs/tasks/T0-STORE-RENAME-RETRY.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/store-rename-retry.test.ts tests/infra/store.test.ts tests/surface/incident.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/review-admit-strand.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/scenarios/review-rule.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/card-amend.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/card-continue-goal.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. On every platform `atomicWriteText` (`store.ts:52`) shall repeat a `renameSync` failing with code `EPERM`, `EACCES` or `EBUSY` after waits of 5, 10, 20, 40 and 80 ms, then 100 ms each, as `scripts/build.ts:58-67` does, and return the byte count once a rename succeeds.
  - R2. `atomicWriteText` shall keep its handling before the rename as on main, the best-effort `fsyncSync` (`store.ts:58-62`) included; a failure that propagates before the rename, or a rename error with another code or none, gets no retry.
  - R3. When the clock plus the next wait would pass the clock read before the first rename plus 2000 ms, it shall remove its temporary file and throw the last rename error itself, unchanged.
  - R4. The retry shall read wait and clock from a module-level seam, `setRenameRetryForTests({ now, wait } | undefined)`, exported like `setActorForTests` (`journal.ts:67`); default `Date.now` and `sleepSync` (`store.ts:255`).
  - R5. `docs/ARCHITECTURE.md` shall state R1 to R3 after the sentence ending ``and `lease.ts` every lease write.`` (line 14, pinned by `prose.test.ts:384`), and `docs/OPERATIONS.md` in a new last paragraph of `## Goal writes` (line 328; `prose.test.ts:349-354` caps Sessions), adding that `updateJson` holds the record lock through the retries, so a competing writer can exhaust its lock wait and get `LOCKED`.
  - R6. `changelog.d/T0-STORE-RENAME-RETRY.md` shall state R1 and R3 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/infra/store-rename-retry.test.ts`, new, under the seam, restored in a `finally`; each wait moves the fake clock by its length; the fake rename and wait throw past 30 calls. Each code refused once, then 23 times, then accepted: the new text and byte count, no temporary file, the waits as the complete sequence, a prefix of 5, 10, 20, 40, 80, then 100s. RED on main. [R1] [R4] [dod arm 3]
  - 2. Same file. Each code refused for good: 24 renames, 23 waits totalling 1,955 ms, the thrown value is the 24th error, the earlier bytes stay, no temporary file. A first wait that moves the clock 1995 ms: two renames. RED on main. [R1] [R3] [dod arm 3]
  - 3. Same file, as on main: a rename throwing `EIO`, `EXDEV` or a code-less Error is made once, no wait, thrown as is; `writeSync` throwing `ENOSPC` reaches no rename; `fsyncSync` throwing `EIO` still writes with one rename; no temporary file is left. [R2] [dod arm 3]
  - 4. Same file. `updateJson` with and without `within`, the rename refused twice with `EPERM`: at each injected wait the lock names this writer (with `within`, inside its section) and a second `updateJson` with `timeoutMs: 0` gets `LOCKED`; then the record is written and the lock gone. RED on main. [R1] [R5] [dod arm 3]
  - 5. `t0-flow.test.ts:2840` (a lasting `EACCES` on the canonical publication, :2819 at b0802324): 24 renames under the seam, not 1, a named contract change; the publication still fails. RED on main. [R3] [dod arm 3]
  - 6. `incident.test.ts:392-397`: under the seam each of the two calls makes 24 renames and throws `EPERM`; its other checks stay. RED on main. [R3] [dod arm 3]
  - 7. The other DoD files pass unchanged: their rename faults are `EIO` or code-less (R2), so the one-attempt fault-point model holds; before SHIP the `verify-card-run-writes` Keeping in sync check gives `in sync`. [R2] [dod arm 3]
  - 8. Guard sweep in the attempt evidence, each alone: `EBUSY` dropped, no deadline check, `Date.now` for the seam clock, no unlink at the end; each fails a row within the 30-call ceiling. [R1] [R3] [dod arm 3]
  - 9. The docs state R5 and the changelog R6 (reviewer-verified); the pins `prose.test.ts:384`, `fault-points.test.ts:737` and `changelog-fragments.test.ts` pass. [R5] [R6] [dod arm 2] [dod arm 3]
  - 10. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-SHIP-CALL-RETRY]
budget: 150
tdd: true
diagnosis:
  root_cause: "`atomicWriteText` renames once (`store.ts:64`, rethrown at `:77`). Windows refuses a rename onto a file another process has open (EPERM); the Stop hook (`hooks/index.ts:720`, `:736`, `:757`, `:821`) and other sessions read records without a lock."
  same_class: "`scripts/build.ts:58-67` repeats its own rename; the rest are non-goals."
sweep: "Main b0802324. `git grep -n -E \"renameSync\\(\" -- src`: `store.ts:64`, `web.ts:276`. `git grep -n -E \"atomicWrite(Text|Json)\\(|updateJson\\(\" -- src`: 38 calls outside store.ts; text writes `hooks/index.ts:653`, `card-runner.ts:4209`. Tests: only items 5 and 6 inject those codes on a store rename."
forbid: [network, credentials, "importing scripts/build.ts"]
non_goals:
  - "issue 620, the lock age: a separate card"
  - "a retry helper shared with scripts/build.ts, which stays as on main"
  - "the directory rename of `web.ts:276`, `createExclusive` and any read retry"
  - "a change of the fault-point check or verify skill before CLOSE"
hygiene: "Tests run serially; no real sleep or spin on `Date.now()`. Read t0-flow lines again at PREPARE, after T0-SHIP-CALL-RETRY merges. On POSIX a lasting EACCES or EPERM rename now fails after 2 s, a stated trade, as in the build."
doc_sync: "docs/OPERATIONS.md, docs/ARCHITECTURE.md; verify-card-run-writes check before SHIP, sync commit at CLOSE"
---

# T0-STORE-RENAME-RETRY

## Deliverable
Issue 619, its Recommended fix, in `atomicWriteText` under every writer. BUILD starts after T0-SHIP-CALL-RETRY, which owns `t0-flow.test.ts`, merges.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
`atomicWriteText` in `src/state/store.ts` now makes a refused rename again. A rename that fails with `EPERM`, `EACCES` or `EBUSY` is repeated after waits of 5, 10, 20, 40 and 80 ms, then 100 ms each, for up to 2 s.

### Why / Intent
Issue 619: Windows refuses a rename onto a file that another process has open. The Stop hook and other sessions read records without a lock, so one state write could fail on a short read by another process.

### How / Behaviour
A new local function `renameRetrying` reads the clock before the first rename and stops when the next wait would end more than 2 s after it. Then the write removes its temporary file and throws the last rename error unchanged. Other errors, before the rename or of it, are thrown at once, as on main. The clock and the wait come from a test seam, `setRenameRetryForTests`.

### System impact
Every state write goes through this function. `updateJson` holds the record lock through the waits, so a competing writer can get `LOCKED`. On POSIX a lasting `EACCES` or `EPERM` rename now fails after 2 s, not at once.

### Security
No new input, file, command or network access. The retry has a fixed time limit, so it cannot loop without end.

### Tests and review
New `tests/infra/store-rename-retry.test.ts` uses a fake clock and wait, with a limit of 30 calls. `t0-flow.test.ts` and `incident.test.ts` now expect 24 renames under the seam, a named contract change. A guard sweep and the fault-point check pass.

### Risk
Low. A write that failed at once on a refused rename now waits up to 2 s before it fails. The record and the temporary-file cleanup are the same as on main.

### Ownership
Card T0-STORE-RENAME-RETRY, goal g-20261130195649-4ed81a.

### Docs
`docs/ARCHITECTURE.md` (after the `lease.ts` sentence), `docs/OPERATIONS.md` (new last paragraph of Goal writes) and `changelog.d/T0-STORE-RENAME-RETRY.md`.

## Attempt evidence

| Item | Evidence |
| --- | --- |
| 1 [R1][R4] | `store-rename-retry.test.ts`, "a refused rename is repeated": each code refused once (waits `[5]`) and 23 times (waits 5, 10, 20, 40, 80, then 18 x 100), new text, 9 bytes, no temporary file. RED at c54da7b0 (injected error thrown on the first rename). |
| 2 [R1][R3] | "a refusal that outlasts 2 s is thrown": 24 renames, waits total 1,955 ms, thrown is `errors[23]`, earlier bytes kept, no temporary file; a first wait of 1995 ms gives two renames; a wait ending at exactly 2000 ms is still made (three renames). RED at c54da7b0. |
| 3 [R2] | "other failures are not repeated": `EIO`, `EXDEV`, code-less: one rename, no wait, same object thrown; `writeSync` `ENOSPC`: no rename; `fsyncSync` `EIO`: written with one rename. Passed on main and after. |
| 4 [R1][R5] | "updateJson holds its lock": with and without `within`, at each of the two waits the lock text is `pid=<this pid> ... nonce=...` and the same at both, `inSection` true with `within`, a second `updateJson` with `timeoutMs: 0` gets `StoreError` `LOCKED`; then `{ n: 2 }` written, no lock, no temporary file. RED at c54da7b0. |
| 5 [R3] | `t0-flow.test.ts` canonical publication: `faulted` 24 under the seam (was 1); RED at c54da7b0 (expected 24, actual 1). |
| 6 [R3] | `incident.test.ts` "written whole": 24 then 48 renames, each call throws `EPERM`; RED at c54da7b0 (expected 24, actual 1). |
| 7 [R2] | Other DoD files pass unchanged; `fault-points.test.ts` injects `EIO` (line 296). |
| 8 guard sweep | Each mutant alone, run on `store-rename-retry.test.ts`: `EBUSY` dropped: 5 fail; no deadline check: 9 fail; `>` to `>=`: 3 fail ("a wait that ends at 2 s exactly"); `Date.now` for the seam clock: 9 fail; no unlink at the end: 10 fail; cap of 100 ms dropped: 6 fail. Each stopped within the 30-call ceiling; source restored. |
| 9 [R5][R6] | Docs and changelog as listed in Docs; `prose.test.ts` and `changelog-fragments.test.ts`: 25 pass, 0 fail. |
| 10 | `npm run typecheck` clean; `check:tree` in the DoD. |
| verify-card-run-writes | Keeping in sync: `git diff --name-only 4ed4d2f7 -- <record files>` gives `src/loop/card-runner.ts` (earlier cards) and `src/state/store.ts` (this card: a rename repeated in the same write, no write added, removed or reordered); `node --test tests/scenarios/fault-points.test.ts`: 34 tests, 34 pass, 0 fail. Outcome: in sync. |
