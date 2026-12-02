---
id: T0-STORE-LOCK-SECTION
title: "`withLock` in `src/state/store.ts` runs a callback in one section of the `<file>.lock` lock, and `updateJson` takes its lock through it"
status: merged
branch: T0-STORE-LOCK-SECTION
worktree: D:\wt\AIDLC\T0-STORE-LOCK-SECTION
allow_paths:
  - src/state/store.ts
  - tests/infra/update-json.test.ts
  - changelog.d/T0-STORE-LOCK-SECTION.md
  - specs/tasks/T0-STORE-LOCK-SECTION.md
dod_command: npm run typecheck && node --test tests/infra/update-json.test.ts tests/infra/lock-age.test.ts tests/infra/store-rename-retry.test.ts tests/infra/journal-lock.test.ts tests/infra/review-queue-lock-wait.test.ts tests/infra/review-queue.test.ts tests/infra/store.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/manifest-lock.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `withLock(file, body, opts)` shall run `body` once while `<file>.lock` holds the owner text that `body` receives as its first argument.
  - R2. `withLock` shall return the value that `body` returns.
  - R3. WHEN `body` throws, `withLock` shall rethrow that error.
  - R4. WHEN `body` returns or throws and `<file>.lock` holds the owner text of the section, `withLock` shall remove `<file>.lock`, unless reading or removing it fails, which leaves it in place.
  - R5. WHEN another writer holds `<file>.lock` until the deadline `opts.timeoutMs`, `withLock` shall refuse before `body` runs, with `StoreError` `LOCKED`, or with the read error when reading the lock owner fails.
  - R6. WHEN `<file>.lock` holds the text of another owner at the end of `body`, `withLock` shall leave that lock file in place.
  - R7. `updateJson` shall take and release `<file>.lock` only through `withLock`.
  - R8. The `fsCalls` count of each journey of `npm run bench` shall equal its count on the base.
  - R9. `changelog.d/T0-STORE-LOCK-SECTION.md` shall state in one line that `src/state/store.ts` exports `withLock`, the lock section that `updateJson` runs in.
  - R10. `withLock` shall pass `<file>.lock` to `body` as its second argument.
acceptance:
  - 1. `tests/infra/update-json.test.ts`, new describe `withLock (T0-STORE-LOCK-SECTION)`, test 1. The text of `<file>.lock` that `body` reads equals the owner text that `body` receives, of the form `pid=<process.pid> at=<ISO time> nonce=<8 hex>`. [R1] [dod arm 2]
  - 2. In test 1, the second argument of `body` is `<file>.lock`. [R10] [dod arm 2]
  - 3. In test 1, `withLock` returns the value that `body` returns. [R2] [dod arm 2]
  - 4. In test 1, `<file>.lock` does not exist after `withLock` returns. [R4] [dod arm 2]
  - 5. In test 2, `withLock` rethrows the error object that `body` throws. [R3] [dod arm 2]
  - 6. In test 2, `<file>.lock` does not exist after `withLock` rethrows. [R4] [dod arm 2]
  - 7. In test 3, with `<file>.lock` holding the live owner text of another writer, `withLock(file, body, { timeoutMs: 50 })` throws `StoreError` `LOCKED` and `body` does not run. [R5] [dod arm 2]
  - 8. In test 3, with each read of that lock failing with `EACCES`, the same call throws that `EACCES` error and `body` does not run. [R5] [dod arm 2]
  - 9. RED. The three tests read `withLock` through a namespace import, so on the base each fails on the missing export and the other tests of the file pass. [dod arm 2]
  - 10. `tests/infra/update-json.test.ts` acceptance 13 passes with no line changed: a lock replaced during the section keeps its new text. [R6] [dod arm 2]
  - 11. `tests/infra/update-json.test.ts` acceptance 14 passes with no line changed: a lock unreadable at the release, or whose removal fails with `EBUSY`, leaves the result or the error of the change as the outcome. [R2] [R3] [R4] [dod arm 2]
  - 12. The other tests of the DoD files pass with no line changed, and `git diff --numstat <base> -- tests` shows 0 deleted lines. [R7] [dod arm 2]
  - 13. `updateJson` calls `withLock` once and holds no lock create, wait or release of its own (reviewer-verified against the diff). [R7]
  - 14. On the candidate, `npm run build && npm run bench -- --check` exits 0, and `npm run bench -- --json` gives the `fsCalls` of each journey equal on the base and on the candidate. [R8]
  - 15. The changelog line states R9 (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes. [R9] [dod arm 2]
  - 16. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 150
tdd: true
sweep: "Main b5a25dd1 (the cited files are unchanged since 3124f0ff). `git grep -n -w -E 'updateJson|withLock' -- src tests docs README.md`. `withLock` matches nothing. `updateJson` is `src/state/store.ts:218`: doc :202-217, lock create and wait :219-234, record read :236, ownership-checked write :239-249 (`LOCK_LOST` :247), release :253-259. Issue 548 cited :184-199, :201 and :218-224 at fc3b8684. Callers: `src/audit/manifest.ts:115`, `:161`; `src/coordination/lease.ts:49`; `src/coordination/review-queue.ts:95` (`z.unknown()`); `src/delivery/web-devtools.ts:254`, `:290`, `:335`, `:474`, `:589`; `src/delivery/web.ts:143`, `:164`, `:414`; `src/state/goal-store.ts:74`, `:120`; `src/state/journal.ts:150` (`z.unknown()`). Tests that call it: update-json (38 lines), lock-age, store-rename-retry, journal-lock, goal-update, review-queue-lock-wait, manifest-lock and doctor-interrupted-writes. `tests/surface/prose.test.ts:339`, `:377`, `:384` and `:392` pin doc sentences that name `updateJson`; this card changes no doc. `src/index.ts:26` re-exports `src/state/store.ts` whole, so `withLock` joins the library surface."
forbid: [network, credentials]
non_goals:
  - "the journal and the review queue calling `withLock`, and the guard that no `updateJson` call under `src/` passes `z.unknown()`: the second card of issue 548"
  - "the owner decision of issue 548: whether a lock record that is never written is read at all; every caller keeps today's read"
  - "a change of the lock file name, the owner text, the deadline, the EPERM retry, the `LOCKED` or `LOCK_LOST` text, or the lock order"
  - "a read of `file` inside `withLock`: `updateJson` reads the record inside its `body`, and the journal and the queue keep their read until the second card"
  - "a change to `docs/ARCHITECTURE.md` or `docs/OPERATIONS.md`: no behaviour changes; the doc sentences on the journal and queue locks change with the second card"
hygiene: "A named import of `withLock` fails the whole file on the base at module link, so the RED receipt reads it as `(store as Record<string, unknown>)['withLock']` from `import * as store`. `updateJson` passes its `opts`, with `within`, to `withLock`, which reads only `timeoutMs`. Guard sweep, each row a pattern edit anchored on text that occurs once in `store.ts`, the named file run alone, then restored: an unconditional `unlinkSync(lock)` in the release fails acceptance 13; the release moved out of `finally` fails test 2; `body(owner, lock);` without `return` fails test 1. The bench journeys may reach no `updateJson` call; item 14 then shows equal counts and still holds."
doc_sync: none
---

# T0-STORE-LOCK-SECTION

## Deliverable
The lock section of `updateJson` becomes the exported function `withLock`, and `updateJson` runs its read, change and write inside it. Lock names, refusals and file-system calls stay the same.

## Why
Issue 548 (audit index 532). `Journal.append` (`src/state/journal.ts:150`) and the review queue section (`src/coordination/review-queue.ts:95`) call `updateJson` with `z.unknown()` on a record that is never written, only to hold its lock. A lock section without a record needs a function of its own.

This card is the first of two. The second card points the journal and the queue at `withLock`, keeps their read of the lock record, and adds the guard of the issue. Both changes in one card come to about 190 lines with the card sections, above the 150-line limit.

## Signature
```ts
export function withLock<R>(file: string, body: (owner: string, lock: string) => R, opts?: { timeoutMs?: number }): R
```
`owner` is the text written into the lock file. `lock` is `<file>.lock`.

## Budget
Added plus deleted lines of the lane, with the sections the lane adds to this file.

| Part | Lines |
|---|---|
| `src/state/store.ts` | 41 |
| `tests/infra/update-json.test.ts` | 32 |
| Changelog fragment | 1 |
| `## PR summary` | 31 |
| `## Attempt evidence` | 33 |
| Total | 138 |

The first two rows are the counts of a prototype on b5a25dd1. It passed the typecheck and the DoD files other than `changelog-fragments`, which it did not run. On the base, its three tests failed and the 21 other tests of the file passed.

The PR summary has no blank line inside: `## PR summary`, then each heading, each sentence and each `PR-TEMPLATE.md` label on its own line, 30 lines, and one blank line after. The Attempt evidence holds: its heading and a blank line (2), the attempt line (1), one fence with a label line (3), the raw TAP summaries of the RED run, DoD arm 1 and DoD arm 2 with all five lines each (15), the bench check line and the two `fsCalls` lists (3), a blank line (1), a table of four rows for items 1 to 8, 10 to 12, 14 and 16 (6), a blank line (1) and the guard sweep in one line (1).

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/update-json.test.ts tests/infra/lock-age.test.ts tests/infra/store-rename-retry.test.ts tests/infra/journal-lock.test.ts tests/infra/review-queue-lock-wait.test.ts tests/infra/review-queue.test.ts tests/infra/store.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/manifest-lock.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the three new tests pass, and every test that exists on the base passes with no line changed.

## PR summary
### What
`src/state/store.ts` exports `withLock`, one section of the `<file>.lock` lock, and `updateJson` now runs inside it.
### Why / Intent
Issue 548: the journal and the review queue call `updateJson` on a record they never write, only to hold its lock; this card gives that lock a function of its own, and a second card moves them to it.
### How / Behaviour
`withLock` holds the lock create, the wait, the refusal and the owner-checked release that `updateJson` held, and returns or rethrows the outcome of `body`.
### System impact
CLI/API/state compatibility: the library gains the export `withLock`; no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: the file calls stay the same; the `fsCalls` of each bench journey are equal on the base and on the candidate.
Concurrency and locking: the lock file name, the owner text, the deadline, the EPERM retry, the `LOCKED` and `LOCK_LOST` text and the lock order stay the same.
### Security
Permissions and trust boundaries: Not applicable: no new path to run or reach; the same process writes the same lock file.
Untrusted input: Not applicable: `withLock` takes the same file path that `updateJson` took from its callers.
Secrets and personal data: Not applicable: the owner text holds a process id, a time and a random nonce, as before.
Dependency changes: Not applicable: no package changes.
### Tests and review
`tests/infra/update-json.test.ts` adds three `withLock` tests: the owner text and lock path that `body` gets, the value and the error it returns, and the refusals before `body` runs.
Failure cases: a live lock of another writer gives `LOCKED`, an unreadable lock gives its `EACCES`, and a throwing `body` releases the lock.
Evidence and verification limits: the DoD and the bench ran on Windows 11 and Node 22; CI runs the full suite and the build.
### Risk
Low: the refactor moves code without a change of behaviour, and every existing lock test passes with no line changed.
Failure and detection: a fault shows as a lock left behind (a `LOCKED` refusal naming the process id) or a failing lock test.
Rollback and state recovery: revert the commit; the change writes no new state.
### Ownership
Card T0-STORE-LOCK-SECTION, goal g-20261202085640-110f8e, issue 548 (first of two cards).
### Docs
Not applicable: no behaviour changes; the second card changes the doc sentences on the journal and queue locks.

## Attempt evidence

Attempt 1, RED d350c9613044557437943e60019002399b87be7d (tests only), GREEN on the store.ts change, Windows 11, Node 22.
```text
RED `node --test tests/infra/update-json.test.ts` on d350c961 (3 fail: `withLock is not a function`), then DoD arm 1 (`npm run typecheck`), then DoD arm 2:
# tests 24
# pass 21
# fail 3
# skipped 0
# duration_ms 1403.9238
# tests 179
# pass 179
# fail 0
# skipped 0
# duration_ms 5695.4228
# tests 204
# pass 202
# fail 0
# skipped 2
# duration_ms 21658.6175
npm run build && npm run bench -- --check: exit 0, "bench: every count within its ceiling (6 journeys)"; git diff --numstat f3a99308 -- tests: "35	0	tests/infra/update-json.test.ts"
fsCalls base f3a99308: hook.pre-bash=8 hook.pre-edit=9 hook.prompt=8 hook.stop=8 hook.stop.200-goals=208 cli.start=6
fsCalls candidate:     hook.pre-bash=8 hook.pre-edit=9 hook.prompt=8 hook.stop=8 hook.stop.200-goals=208 cli.start=6
```

| Items | Proof | Result |
|---|---|---|
| 1-8 | `withLock (T0-STORE-LOCK-SECTION)` tests 1, 2 and 3 in DoD arm 2 | pass |
| 10-12 | acceptance 13 and 14 of `update-json.test.ts`, the other DoD tests, numstat 0 deleted test lines | pass |
| 14 | bench check and `--json` fsCalls, base and candidate | exit 0, equal |
| 16 | `npm run typecheck` (with `check:tree`) | exit 0 |

Guard sweep (`update-json.test.ts` run alone, store.ts restored after each): unconditional `unlinkSync(lock)` in the release fails acceptance 13 and the LOCK_LOST test; the release moved out of `finally` fails test 2; `body(owner, lock);` without `return` fails test 1 and 6 updateJson tests.
