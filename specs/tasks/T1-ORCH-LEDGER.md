---
id: T1-ORCH-LEDGER
title: "src/state/orch-ledger.ts holds the orch ledger record STATE/orch/ledger.json and records a claim at the next generation of its item in one updateJson section that takes no other lock"
status: merged
branch: T1-ORCH-LEDGER
worktree: D:\wt\AIDLC\T1-ORCH-LEDGER
allow_paths:
  - src/state/orch-ledger.ts
  - tests/infra/orch-ledger.test.ts
  - docs/ARCHITECTURE.md
  - bench/baseline.json
  - changelog.d/T1-ORCH-LEDGER.md
  - specs/tasks/T1-ORCH-LEDGER.md
dod_command: npm run typecheck && node --test tests/infra/orch-ledger.test.ts tests/infra/lock-order.test.ts tests/surface/bench.test.ts tests/surface/hook-lazy.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
plan_ref: plans/orchestrator.md
requirements:
  - R1. The function `orchLedgerFile(stateRoot)` of `src/state/orch-ledger.ts` shall return the path `orch/ledger.json` under `stateRoot` (spec R16).
  - R2. The function `readOrchLedger(file)` shall return the record parsed with the schema `OrchLedger`, and `{ claims: [], holds: [], verdicts: [], unholds: [] }` when the file is absent (spec R16).
  - R3. IF the stored record is not valid under the schema `OrchLedger`, THEN `readOrchLedger` and `recordClaim` shall throw the `StoreError` of `readJson` and leave the file as it is (spec R16).
  - R4. The function `recordClaim(file, claim, check)` shall run in one `updateJson` section of `file` with the schema `OrchLedger`, and take no other lock inside that section (spec R16, R17).
  - R5. The function `recordClaim` shall pass `check` the ledger read in the section, then append `{ item, cards, session, at, generation, goals: {} }`, where `generation` is 1 plus the claims of the item already recorded (spec R18).
  - R6. IF `check` returns a name, THEN `recordClaim` shall write nothing and return `{ ok: false, failed: <name> }` (store part of spec R21 and R22).
  - R7. The module shall take the session and the time as arguments and create no `session-default` file (spec R20 for its caller; lesson T0-DOCTOR-HOOK-ACTIVITY).
  - R8. The Persisted state table of `docs/ARCHITECTURE.md` shall hold, before the `fix-task` row, a row for `orch/ledger.json` owned by `state/orch-ledger.ts` that states (a) to (c) of section Docs.
  - R9. Each `startFsCalls` ceiling of `bench/baseline.json` shall be the count that `npm run bench -- --check` measures on the candidate after `npm run build` less the `startFsCalls` allowance of that file (25), the least ceiling the check passes, and no other value of the file shall change (spec, Flagged concerns; plan Risks).
  - R10. `changelog.d/T1-ORCH-LEDGER.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/infra/orch-ledger.test.ts`, new, test 1, on a fresh state root. The file path, the empty ledger, the first claim as a literal, and generations 1, 1 and 2 for claims of items A, B and A. No `session-default` file exists after. [R1] [R2] [R5] [R7] [dod arm 2]
  - 2. Same file, test 2. A failing check on an absent file leaves no file. On a stored ledger, the check receives a value equal to `readOrchLedger`, the result names the check and the file stays byte-equal. [R5] [R6] [dod arm 2]
  - 3. Same file, test 3, with `setLockObserverForTests`: the claim takes one lock, `ledger.json`, with no section open, and the check runs while `ledger.json.lock` exists. [R4] [dod arm 2]
  - 4. Same file, test 4. A stored `{"claims":[{}]}` makes `recordClaim` throw `StoreError` `SCHEMA_VIOLATION`, and the file stays byte-equal. [R3] [dod arm 2]
  - 5. RED receipt: the new test file run on the base fails each test, because `src/state/orch-ledger.ts` does not exist. [R1] [R4] [R5] [R6]
  - 6. Each mutant of section Guard sweep, applied alone by a pattern edit that matches once, fails the test it names; the evidence lists each run. [R4] [R5] [R6]
  - 7. `npm run typecheck` passes with `check:tree`: `module-map` finds the new file named, `layers` finds no import of a later layer, and `update-json` finds no `wx` or `z.unknown()` in it. [R4] [R8] [dod arm 1]
  - 8. `tests/infra/lock-order.test.ts`, `tests/surface/bench.test.ts` and `tests/surface/hook-lazy.test.ts` pass with no line changed. [R4] [R9] [dod arm 2]
  - 9. `npm run bench -- --check` after `npm run build` exits 0. The Attempt evidence holds its whole output with each `startFsCalls` count and ceiling. [R9] [dod arm 3]
  - 10. The diff of `bench/baseline.json` changes the six `startFsCalls` lines only; the new row holds (a) to (c) and no other line of `docs/ARCHITECTURE.md` changes (reviewer-verified against the diff). [R8] [R9]
  - 11. The fragment holds its line, and `tests/surface/changelog-fragments.test.ts` passes. [R10] [dod arm 2]
depends_on: [T1-ORCH-CONTRACT, T1-ORCH-LANES]
budget: 100
tdd: true
sweep: "Main 67832230, plan and spec at 8ccda1b9. From earlier cards: T1-ORCH-CONTRACT adds `OrchLedger` and `OrchClaim` to `src/core/types.ts` (an `OrchClaim` holds 1 to 3 distinct cards, `goals` keys among them, `generation` at least 1; each ledger array is `[]` when absent). T1-ORCH-LANES adds `src/core/orch.ts` and `src/probes/cpu.ts`, sets each `startFsCalls` ceiling to its measured count less the allowance 25 (plan Risks as of 8ccda1b9), and edits the `src/core/` and `src/probes/` paragraphs of `docs/ARCHITECTURE.md`. Measured now: `npm run bench -- --check` after `npm run build` reports `startFsCalls 139/114` on all six journeys, at the limit 114 plus 25 (`bench/baseline.json:14`); each new `src/` file adds 1 (lesson 2026-12-02 T0-PATH-MATCH-CORE). `withLock` is `src/state/store.ts:225-256` (2 s deadline, not reentrant); `updateJson` is `:263-283` and writes nothing when the change returns the record it received; `LOCK_ORDER` (`:64`) holds five ranks and no orch rank; the operation lock is a leaf with no rank (`src/coordination/reconcile.ts:120`). `tests/infra/update-json.test.ts:230-235` allows `wx` only in `store.ts`, and `:629-630` refuses `updateJson` with `z.unknown()`. `tests/surface/module-map.test.ts:55-58` needs every `src/` file named in `docs/ARCHITECTURE.md`; a span `state/orch-ledger.ts` names it (`:47`). `tests/surface/layers.test.ts:12` ranks `state` after `core`, `scaffold` and `probes`. The Persisted state table is `docs/ARCHITECTURE.md:207-224`, with the `fix-task` row at `:222`; `tests/scenarios/journal-owed.test.ts:511` pins only the card-run row. `journal.ts:39` writes `session-default` (lesson 2026-12-01 T0-DOCTOR-HOOK-ACTIVITY). `tmpDir` and `cleanup` are `tests/infra/helpers.ts:20` and on. `aidlc cards impact T1-ORCH-LEDGER`: 34 test files mention `docs/ARCHITECTURE.md`. Each reads a sentence with `includes`, or a section other than the table; none counts table rows or occurrences in the file, so a new row breaks none and they stay out of the DoD. `bench/baseline.json` is read by `bench.test.ts` (no ceiling value) and `hook-lazy.test.ts:110-113` (`depBytes` only); both are in the DoD. Other open cards on the files: T1-ORCH-LANES on both, and T1-DOD-GATE, T1-R3-PANEL, T1-SHIP-PUBLISH, T1-SHIP-PUBLISH-WIRE and T1-SHIP-SCAN on `docs/ARCHITECTURE.md`. T1-ORCH-SELECT runs beside this card; its allow_paths share no entry."
forbid: [network, credentials]
non_goals:
  - "bind and release of a claim (spec R23, R25, R41 store part): card T1-ORCH-LEDGER-LIFE, split off for size"
  - "hold, unhold, the verdict record and the holds of a disagreement (spec R26, R27, R31, R32, R35 store part): card T1-ORCH-LEDGER-VERDICT, split off for size"
  - "readiness, overlap and liveness: the caller's check decides them (`admitClaim` and `liveClaims` of T1-ORCH-GROUPS)"
  - "the `aidlc orch claim` command, the test that its section starts while the process holds no other lock, and the test of two concurrent claim processes (T1-ORCH-CLAIM-CLI)"
  - "a rank in `LOCK_ORDER` or a timeout option: the section is a leaf with the store's 2 s deadline, as the operation lock"
  - "a section, a file or a lock beyond this record: `docs/OPERATIONS.md` and `src/index.ts` do not change"
hygiene: "Use fixed ISO times and literal expected values. Run `npm run build && npm run bench -- --check` and `npm run check` once before the first review (lessons T0-PATH-MATCH-CORE and T0-PROTECT-GIT). Give `check` no process-exiting helper; the module returns results (lesson T0-TAKEOVER-DONE-RACE). Name the owner ruling of 2026-12-05 for the ceiling raise in the PR body. Restore each mutant by copy from a backup."
doc_sync: none
---

# T1-ORCH-LEDGER

## Deliverable
`recordClaim` writes a claim of an orchestrator item to `STATE/orch/ledger.json` under one leaf lock, after the caller's check passes on the stored ledger.

## Design
`src/state/orch-ledger.ts` exports:
- `orchLedgerFile(stateRoot)`, `readOrchLedger(file)` and `EMPTY_ORCH_LEDGER`.
- `LedgerCheck`: `(ledger: OrchLedger) => string | undefined`, the name of the failing check.
- `LedgerResult<T>`: `{ ok: true; value: T } | { ok: false; failed: string }`.
- `recordClaim(file, { item, cards, session, at }, check)`, which returns `LedgerResult<OrchClaim>`.

One internal function runs a section: `updateJson` of the file, the check on the ledger read, then the change. A failed check returns the record as read, so `updateJson` writes nothing. The follow-up cards add their changes through the same function. The CLI card passes a check that runs `admitClaim` on the registry and goals it reads in the section; that check takes no lock.

## Split
The plan gives this card the record, claim, bind, release, hold, unhold and the verdict record. A prototype of all seven on 2026-12-05 took 98 source and 96 test lines, about 270 lines with the card sections. This card keeps the record and the claim. Two cards, each about 150 lines, take the rest after it:
- T1-ORCH-LEDGER-LIFE: bind with the checks of spec R41 that the ledger holds, and release by the owner or with `--force` and a reason.
- T1-ORCH-LEDGER-VERDICT: hold per member card ending the claim, unhold keeping the reason and the session, one verdict per item and generation, and a disagreement that records the holds and ends the claim in the same section.

## Docs
The new Persisted state row states:
- (a) the record holds the claims, holds, verdicts and unholds of `aidlc orch`, parsed with `OrchLedger`;
- (b) each change is one `updateJson` section under `<file>.lock`;
- (c) the lock is a leaf: the section takes no other lock, and its callers start it holding none.

## Guard sweep
- G1: the item filter of the generation count removed: test 1 fails on the second item.
- G2: the failed-check branch returns the empty ledger in place of the record read: test 2 fails on the absent file.
- G3: `check` given `EMPTY_ORCH_LEDGER` in place of the ledger read: test 2 fails.

## Budget
Estimated added plus deleted lines of the src, test, doc and bench diff (owner ruling 2026-12-05). This file and the sections the lane adds to it do not count.

| Part | Lines |
|---|---|
| `src/state/orch-ledger.ts` (prototype of 2026-12-05: 31) | 30 |
| `tests/infra/orch-ledger.test.ts`: four tests (prototype: 52) | 51 |
| `docs/ARCHITECTURE.md`: one table row | 1 |
| `bench/baseline.json`: six lines changed | 12 |
| Changelog fragment | 1 |
| Total | 95 |

The prototype ran on main 67832230 with stub schemas against `src/state/store.ts`; its four tests passed.

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/orch-ledger.test.ts tests/infra/lock-order.test.ts tests/surface/bench.test.ts tests/surface/hook-lazy.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: the four new tests pass, `check:tree` passes with the new file, and the bench check passes at the new ceilings.

## PR summary

### What
The orchestrator gets its ledger record, `STATE/orch/ledger.json`, and its first change, `recordClaim`. A claim is written at the next generation of its item, after the caller's check passes on the stored ledger.

### Why / Intent
`aidlc orch` needs one record of the claims, holds, verdicts and unholds it decides on (plans/orchestrator.md, spec R16 to R22). The plan gave this card seven changes; the card keeps the record and the claim, and T1-ORCH-LEDGER-LIFE and T1-ORCH-LEDGER-VERDICT take the rest, for size.

### How / Behaviour
`orchLedgerFile` gives the path, and `readOrchLedger` parses the file with `OrchLedger` or returns the empty ledger when it is absent. `recordClaim` runs one `updateJson` section: it passes the check the ledger it read, and a failed check returns the record as read, so nothing is written. Otherwise it appends the claim with `generation` 1 plus the claims of its item.

### System impact
No caller uses the module yet; the CLI card T1-ORCH-CLAIM-CLI does.
CLI/API/state compatibility: the new record `orch/ledger.json` is created by the first claim. A record the schema refuses throws `StoreError` `SCHEMA_VIOLATION` and stays as it is.
Performance and resource lifetime: one read and at most one atomic write per claim. The entry resolver stats one more `src/` file at every start: `startFsCalls` goes from 141 to 142. By the owner ruling of 2026-12-05 to raise the ceiling, each of the six `startFsCalls` ceilings goes from 116 to 117, the least value the check passes.
Concurrency and locking: the section takes one leaf lock, `ledger.json.lock`, with the store's 2 s deadline, and no other lock. Two claims at once run one after the other; a waiter past the deadline gets `LOCKED`.

### Security
Permissions and trust boundaries: Not applicable: the module writes only the ledger under the state directory its caller names.
Untrusted input: the stored record passes the zod schema `OrchLedger` before any use.
Secrets and personal data: Not applicable: the record holds item ids, card ids, a session id and times.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/infra/orch-ledger.test.ts` holds six tests: the path, the empty ledger and the whole stored ledger after claims A, B and A; a failing check; the one lock; a refused record; a claim on a populated ledger; and absent-file reads that share no arrays.
Failure cases: a failing check on an absent and on a stored file, a check that returns an empty name, a stored claim the schema refuses, and a change to the exported empty ledger. R3 decision 1 asked for the whole persisted ledger and for unshared empty arrays; the repair adds both.
Evidence and verification limits: the DoD passed on Windows 11, Node 22 (Attempt evidence of the card). CI runs the full suite on Ubuntu and Windows.

### Risk
Low: no caller uses the new module yet.
Failure and detection: a wrong generation or a write after a failed check shows as a failing test in `tests/infra/orch-ledger.test.ts`.
Rollback and state recovery: revert the merge commit; no state is written until a caller exists.

### Ownership
Card T1-ORCH-LEDGER, goal g-20261205053424-58ed4d, plan `plans/orchestrator.md`.

### Docs
`docs/ARCHITECTURE.md` (Persisted state, the `orch/ledger.json` row) and `changelog.d/T1-ORCH-LEDGER.md`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/orch-ledger.test.ts` test 1: path, empty ledger, first claim as a literal, the whole stored ledger with generations A 1, B 1, A 2, no `session-default` | pass |
| 1, 2 (R3 decision 1) | test 5: a claim on a stored ledger keeps its claim, hold, verdict and unhold; test 6: two absent-file reads share no array, and each array of `EMPTY_ORCH_LEDGER` refuses a push | pass |
| 2 | test 2: failing check on an absent file leaves no file (also for the empty name `''`); on a stored ledger the check receives `readOrchLedger`, the result names the check, the bytes stay equal | pass |
| 3 | test 3: the observer sees one lock, `ledger.json`, with 0 sections open; `ledger.json.lock` exists while the check runs | pass |
| 4 | test 4: `{"claims":[{}]}` makes `recordClaim` and `readOrchLedger` throw `StoreError` `SCHEMA_VIOLATION`; the file stays byte-equal | pass |
| 5 | RED on e5575153 (test file only): the file fails with `ERR_MODULE_NOT_FOUND` for `src/state/orch-ledger.ts`, so no test runs; receipt `.review/red-T1-ORCH-LEDGER.txt` | fail as expected |
| 6 | Guard sweep below, each mutant by a single-match edit, restored by copy from a backup | each fails its test |
| 7 | `npm run typecheck`: `tsc` clean, `check:tree` 0 failed (`module-map`, `layers`, `update-json`) | pass |
| 8 | `lock-order`, `bench`, `hook-lazy` in the DoD, no line changed | pass |
| 9 | `npm run build && npm run bench -- --check` exits 0; every journey reads `startFsCalls 142/117` (output below) | pass |
| 10 | `git diff origin/main -- bench/baseline.json`: six `startFsCalls` lines, 116 to 117; 116 fails, since 116 + 25 = 141 < 142. One new row in `docs/ARCHITECTURE.md` before `fix-task` | reviewer reads the diff |
| 11 | `changelog.d/T1-ORCH-LEDGER.md`, one line; `changelog-fragments` passes | pass |

Guard sweep (each guard loosened in turn, its test file run, then restored):
- G1: `1 + ledger.claims.filter((c) => c.item === claim.item).length` to `1 + ledger.claims.length`: test 1 failed.
- G2: failed-check `return current;` to `return EMPTY_ORCH_LEDGER;`: test 2 failed (the absent file was written).
- G3: `check(ledger)` to `check(EMPTY_ORCH_LEDGER)`: test 2 failed.
- G4 (added by the change): `if (failed !== undefined)` to `if (failed)`: test 2 failed on the empty name `''`.
- `current ?? emptyLedger()`: an absent file must parse as empty; removing it throws on `ledger.claims`, test 1 fails.
- R3 decision 1, F1: the persisted claim given `session: "x"`: tests 1 and 5 failed. `{ ...ledger, claims }` to `{ ...emptyLedger(), claims }`: test 5 failed.
- R3 decision 1, F2: `readOrchLedger` returning the shared `EMPTY_ORCH_LEDGER`: test 6 failed. `Object.freeze` removed from each of `claims`, `holds`, `verdicts` and `unholds` in turn: test 6 failed each time.

R3 decision 1 (block, 2 findings): F1 the persisted ledger was checked only for item and generation; F2 `Object.freeze` left the empty arrays shared and mutable. The repair asserts the whole stored ledger, adds tests 5 and 6, and gives each absent-file read a fresh empty ledger, with `EMPTY_ORCH_LEDGER` frozen at each level. Input forms of the repair hunks: an absent file (a fresh empty ledger, tests 1, 2 and 6), a stored valid file (the parsed record, tests 2 and 5), and a stored invalid file (the `StoreError`, test 4).

Other checks: `npm run check` on the candidate tree before commit: 7136 tests, 7094 passed, 0 failed, 42 skipped; exit 0.

Budget: src 51, test 91, doc 1, changelog 1, bench 12, total 156 against the estimate 95; src, test and doc 143 (owner ruling 2026-12-05). The test grew with the `''` row, the `readOrchLedger` refusal and, at R3 decision 1, tests 5 and 6.

DoD on the R3 decision 1 repair (Windows 11, Node 22): exit 0; `check:tree` 193 tests, 193 passed; the DoD test files 26 tests, 26 passed, 0 failed (24 on e3f2de0d before the repair). Bench output, unchanged by the repair:

```text
> aidlc@0.2.0 bench
> node bench/run.ts --check
ok   hook.pre-bash        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 142/117  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.pre-edit        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 142/117  fsCalls 9/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.prompt          [dist] modules 115/110  depBytes 854k/853k  startFsCalls 142/117  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 258/258  | deps zod 854k
ok   hook.stop            [dist] modules 118/113  depBytes 854k/853k  startFsCalls 142/117  fsCalls 8/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.stop.200-goals  [dist] modules 118/113  depBytes 854k/853k  startFsCalls 142/117  fsCalls 208/409  fsBytesRead 310k/307k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   cli.start            [dist] modules 263/254  depBytes 1.27M/1.27M  startFsCalls 142/117  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet
```
