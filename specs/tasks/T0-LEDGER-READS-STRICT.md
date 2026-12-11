---
id: T0-LEDGER-READS-STRICT
title: "`OperationLedger.listStrict` reads the operation ledger strictly, and `ReleaseRunner` reads it through that method in place of its own `strictLedger`"
status: merged
branch: T0-LEDGER-READS-STRICT
worktree: D:\wt\AIDLC\T0-LEDGER-READS-STRICT
allow_paths:
  - src/coordination/reconcile.ts
  - src/loop/release-runner.ts
  - tests/infra/reconcile.test.ts
  - tests/surface/ledger-open-sets.test.ts
  - changelog.d/T0-LEDGER-READS-STRICT.md
  - specs/tasks/T0-LEDGER-READS-STRICT.md
dod_command: npm run typecheck && node --test tests/infra/reconcile.test.ts tests/infra/ledger-update.test.ts tests/surface/ledger-open-sets.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/release-report-step.test.ts tests/scenarios/health-op.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `OperationLedger.listStrict()` shall return the record of each name in the ledger directory that ends in `.json`, sorted by `intentRecordedAt` and then by `id`.
  - R2. When the ledger directory does not exist, `OperationLedger.listStrict()` shall return an empty list.
  - R3. When the read of a listed `.json` entry fails, ENOENT included, `OperationLedger.listStrict()` shall throw a `StoreError` with code `READ_FAILED`, the entry's path and the message of the read error.
  - R4. When a listed entry is not JSON or fails the `OperationRecord` schema, `OperationLedger.listStrict()` shall throw `MALFORMED_JSON` or `SCHEMA_VIOLATION` with the detail that `strictLedger` gives on the base.
  - R5. For each filter, `OperationLedger.list` shall return the records it returns on the base.
  - R6. `ReleaseRunner.releaseLeases` shall make each of its two ledger reads through `OperationLedger.listStrict()`, at the place and in the lock section where the base reads through `strictLedger`.
  - R7. `src/loop/release-runner.ts` shall hold no match of `/\b(?:readdirSync|readFileSync|strictLedger)\b/g`.
  - R8. `changelog.d/T0-LEDGER-READS-STRICT.md` shall hold one line that states the deliverable.
  - R9. When the directory cannot be listed for a cause other than ENOENT, `OperationLedger.listStrict()` shall throw `READ_FAILED` with the directory path and the message of the listing error.
  - R10. `OperationLedger.listStrict()` shall read the listed entries in the order of the directory listing, so the first entry that fails in that order gives the error.
acceptance:
  - 1. `tests/infra/reconcile.test.ts`, new test `T0-LEDGER-READS-STRICT acceptance 1`. A ledger directory holds records `op-z` at `iso(0)` and `op-a`, `op-a-b` at `iso(1)`, written as JSON files. It also holds `op-c.json.tmp-1-0123abcd` and `op-d.JSON`, each with the text `{`. The ids of `listStrict()` deep-equal `['op-z', 'op-a', 'op-a-b']`. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`. A ledger whose directory does not exist returns `[]` from `listStrict()`. [R2] [dod arm 2]
  - 3. Same file, test `acceptance 3`, one row each. A link `op-gone.json` to a missing target (`symlinkSync` type `junction`) throws `READ_FAILED` with that path. An entry `{` throws `MALFORMED_JSON`. An entry `{}` throws `SCHEMA_VIOLATION`. A regular file at the ledger path throws `READ_FAILED` with that path. Each assertion checks the error is a `StoreError` and compares `code`, `file` and the whole `message`. The link row builds its expected message from the error that `readFileSync` of the link throws in the test. The other rows build it from `JSON.parse`, the schema issues and `readdirSync` the same way. [R3] [R4] [R9] [dod arm 2]
  - 4. `tests/surface/ledger-open-sets.test.ts`, new test `T0-LEDGER-READS-STRICT acceptance 4`. The matched texts of the R7 regex in `src/loop/release-runner.ts` deep-equal `[]`. [R7] [dod arm 1] [dod arm 2]
  - 5. The base tests of the DoD files pass with one line changed: test 3 of `ledger-open-sets.test.ts` pins the two declarations of `reconcile.ts` at their new lines, one below `:29` and `:31`. They hold the `list` and `unresolved` rows of `reconcile.test.ts` and the lease cleanup rows of `release-lease.test.ts`, among them `a ledger entry that is listed and cannot be read keeps every lease`. [R2] [R3] [R4] [R5] [R6] [dod arm 2]
  - 6. `npm run typecheck` exits 0, with `tests/surface/layers.test.ts` and `tests/surface/export-importers.test.ts`. [R7] [dod arm 1]
  - 7. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R8] [dod arm 2]
  - 8. RED receipt: the complete raw TAP of items 1 to 4 on the base. Items 1 to 3 fail with `listStrict is not a function`; item 4 fails with its matches. [R1] [R2] [R3] [R4] [R7] [R9]
  - 9. Guard sweep in the attempt evidence. Each row is an edit of `listStrict`, run alone against `tests/infra/reconcile.test.ts`, then restored by copy. Dropping the `id` tie-break fails item 1. Reading each entry through `readJson` and throwing a new `READ_FAILED` on `undefined` fails the link row of item 3. Returning `[]` for every listing error fails the regular-file row. [R1] [R3] [R9] [dod arm 2]
  - 10. Reviewer-verified against the diff. The first read of `releaseLeases` stays before the attempt section. The second stays inside the lease section of its key. `list` and its sort are unchanged. `listStrict` maps the names of `readDirNames(this.dir)` in their listed order, with no sort before the reads. [R5] [R6] [R10]
depends_on: []
budget: 140
tdd: true
sweep: "Main 5882b793. `grep -n 'strictLedger\\|readdirSync\\|readFileSync\\|StoreError\\|path\\.' src/loop/release-runner.ts`: the definition with its doc comment `:206-235`; the calls `:262` (before the attempt section) and `:284` (inside `this.leases.update(key, ...)`); the imports `:9` (`readFileSync`, `readdirSync`, `statSync`), `:10` (`path`) and `:22` (`StoreError`), each used only by `strictLedger` but `statSync` (`:55`). In `src/coordination/reconcile.ts`, `list` `:53-59` reads through `listJsonFiles` and `readJson`; it drops an entry that `readJson` reads as absent, and `readJson` drops the message of that ENOENT error, so `listStrict` keeps its own entry read. `readDirNames` (`src/state/store.ts:166`) lists a directory with the rule of the `strictLedger` listing: ENOENT gives none, any other error throws `READ_FAILED` with its message. `listJsonFiles` sorts the names, so `listStrict` does not use it. `ledger-open-sets.test.ts:82` pins the two open-set declarations at `reconcile.ts:29` and `:31`; the new `node:fs` import moves both down one line. Text readers: `release-lease.test.ts:952`, `directive-base.test.ts:23`, `grace-once.test.ts:12` (release-runner.ts); `ledger-open-sets.test.ts:94` (reconcile.ts); `ledger-update.test.ts:63` imports reconcile.ts at run time; `bench.test.ts:253`, `review-bench.test.ts:424` (all of `src/`). No test names `strictLedger`. `docs/OPERATIONS.md:277` describes the strict read and stays true. Issue 536 cited `release-runner.ts:200-223` and `reconcile.ts:45-51` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "Card 1 of issue 536, the named open-status sets: done by T0-LEDGER-OPEN-SETS (PR 761), T0-LEDGER-OPEN-SETS-GUARD (PR 764) and T0-LEDGER-OPEN-SETS-LINES (PR 833)"
  - "The owner decision of issue 536: whether the takeover inside `close` (`card-runner.ts:3840`) and `takeover` (`:1444`) use one rule. Both keep their sets"
  - "Side question: `src/audit/verifier.ts:92` tests `intended`, `issued`, `running` inline and leaves `UNKNOWN` out; it stays as it is"
  - "A strict mode of `list` or a filter on `listStrict`: the callers filter its result"
  - "Any change of the cleanup narration, the leases kept or the order of checks in `releaseLeases`"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-TEMP-CHECKOUT-BENCH to T0-CONFIG-DEFAULTS-ONE. Item 4 asserts on the matched texts (T0-TEMP-CHECKOUT-BENCH). Write the R7 regex through a script file that builds each backslash with String.fromCharCode(92). Read its bytes back before RED (T0-MERGE-TOKEN-ONE). Pass a function as any String.replace replacement in a script that moves code (T0-CONFIG-DEFAULTS-ONE). The guard sweep runs on `listStrict` and not only on the callers (T0-JOURNAL-PAYLOAD-AUDIT). No new test reads a whole directory, so `check:tree` needs no new entry; `ledger-open-sets.test.ts` is already listed. `listStrict` is a method, not an exported value: `public-surface.txt` and `export-importers.test.ts` do not change. No new src file: the bench startFsCalls count does not move. `reconcile.ts` gains a `node:fs` import, a built-in. `removed-surface.test.ts` pins no sentence of either source file. Wait for the DoD exit; edit no test while a run reads it; check `loopDod.timedOut` and cite the loop-run DoD time (T0-TEMP-CHECKOUT-REPRO, T0-LOCK-ORDER-HARNESS, T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. Neither source file is in the verify-card-run-writes coverage record. Busy files: none of the six; `card-runner.ts` is not touched. Open cards that list `release-runner.ts` or `reconcile.ts` (T0-STORE-READ-ENOENT, T0-STAGING-LEASE-RELEASE, T0-OP-TIMESTAMP-NOW, T1-STORE-CAS) are each superseded by a merged or later card. Issue 536, audit index 532; card 2 of the issue, the only one left."
---

# T0-LEDGER-READS-STRICT

From issue 536 (audit index 532). Card 2 of the issue; card 1 merged as three cards.

## Deliverable
`OperationLedger` reads its directory strictly through a new method, `listStrict`. `ReleaseRunner` calls it and no longer reads the ledger files itself.

## Design
- `listStrict()` is the body of `strictLedger`, moved. It lists with `readDirNames(this.dir)` in place of its own `readdirSync` and catch. It keeps the `.json` filter, the entry read with `readFileSync` and `JSON.parse`, the error mapping and the sort.
- It does not read entries through `readJson`: `readJson` returns `undefined` on ENOENT and drops the error message, which the cleanup narration prints.
- `src/coordination/reconcile.ts` imports `readFileSync` from `node:fs`, and `StoreError` and `readDirNames` from `src/state/store.ts`.
- `ReleaseRunner` replaces `this.strictLedger()` with `this.ops.listStrict()` at both calls. It deletes `strictLedger`, its doc comment, the `path` import, the `StoreError` import, and `readFileSync` and `readdirSync` from the `node:fs` import.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/reconcile.test.ts tests/infra/ledger-update.test.ts tests/surface/ledger-open-sets.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/release-report-step.test.ts tests/scenarios/health-op.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/op-clock.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 fail on the base and pass after; every base test passes on both.

## Budget
Net changed lines, added plus deleted.

| Part | Lines |
|---|---|
| `src/coordination/reconcile.ts` (method 18, doc comment 4, imports 3) | 25 |
| `src/loop/release-runner.ts` (`strictLedger` and its comment 31, two calls 4, three imports 4) | 39 |
| `tests/infra/reconcile.test.ts` (three tests, a record writer, expected messages, imports) | 55 |
| `tests/surface/ledger-open-sets.test.ts` (one test, header line, the pinned line of test 3) | 9 |
| Changelog fragment | 1 |
| Margin | 11 |
