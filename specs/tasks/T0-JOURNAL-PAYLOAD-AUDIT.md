---
id: T0-JOURNAL-PAYLOAD-AUDIT
title: "`src/core/types.ts` reads the operation id, the merge intent and the succeeded result of a journal event, and `src/audit/verifier.ts` reads them only through it"
status: merged
branch: T0-JOURNAL-PAYLOAD-AUDIT
worktree: D:\wt\AIDLC\T0-JOURNAL-PAYLOAD-AUDIT
allow_paths:
  - src/core/types.ts
  - src/audit/verifier.ts
  - tests/core/journal-payload.test.ts
  - tests/surface/verifier.test.ts
  - tests/surface/task-ps1-argv.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-JOURNAL-PAYLOAD-AUDIT.md
  - specs/tasks/T0-JOURNAL-PAYLOAD-AUDIT.md
dod_command: npm run typecheck && node --test tests/core/journal-payload.test.ts tests/core/types.test.ts tests/surface/verifier.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/verifier-binding.test.ts tests/scenarios/audit.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/seal-binding.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/types.ts` shall export `operationIdOf(data)`, which returns the value of the `operationId` key of `data` as stored, of any type, or `undefined` when the key is absent.
  - R2. `src/core/types.ts` shall export `mergeIntentOperation(event)`, which returns the `operationId` of an `OPERATION_INTENT` event whose `kind` is `merge` and whose `operationId` is a string, and `undefined` for any other event.
  - R3. `src/core/types.ts` shall export `succeededResult(event)`, which returns true for an `OPERATION_RESULT` or `OPERATION_RECONCILED` event whose `status` is `succeeded`, and false for any other event.
  - R4. For the same journal, ledger, manifest, evidence store and probes, `verifyAudit`, `mergeDigests` and `staleCandidateRefusal` shall return what they return on the base.
  - R5. `src/audit/verifier.ts` shall hold no string literal whose value is `eventKey`, `operationId` or `leaseGeneration`.
  - R6. For a copy of an existing journal file, `Journal.verify()` shall return on the candidate what it returns on the base.
  - R7. The library shall export `operationIdOf`, `mergeIntentOperation` and `succeededResult`.
  - R8. `changelog.d/T0-JOURNAL-PAYLOAD-AUDIT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/journal-payload.test.ts`, new, test `T0-JOURNAL-PAYLOAD-AUDIT acceptance 1`, through a namespace import of `src/core/types.ts`. `operationIdOf` returns `'op-1'` for `{ operationId: 'op-1' }`, `7` for `{ operationId: 7 }` and `undefined` for `{}`. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`. `mergeIntentOperation` returns `'op-1'` for an `OPERATION_INTENT` with data `{ operationId: 'op-1', kind: 'merge' }`. It returns `undefined` for kind `deploy`, for `operationId` `7`, for no `operationId`, and for an `OPERATION_RESULT` with the first data. [R2] [dod arm 2]
  - 3. Same file, test `acceptance 3`. `succeededResult` is true for an `OPERATION_RESULT` and an `OPERATION_RECONCILED` with status `succeeded`. It is false for status `failed`, for no status, and for an `OPERATION_INTENT` with status `succeeded`. [R3] [dod arm 2]
  - 4. `tests/surface/verifier.test.ts`, new test `T0-JOURNAL-PAYLOAD-AUDIT acceptance 4`, on one journal of the file's `fixture()` that holds the rows of the Join rows section in order. `mergeDigests` gives `['d1', 'd3']` for `T1-A` and `[]` for `T1-C`. The `FACT_MISSING` findings of `verifyAudit` equal `[missing('T1-A'), missing('T1-C')]`. The expected values are literals. Passes on the base. [R4] [dod arm 2]
  - 5. `tests/surface/task-ps1-argv.test.ts`, new test `T0-JOURNAL-PAYLOAD-AUDIT acceptance 5`, with the file's `parse` and `holdsLiteral`. Of `eventKey`, `operationId` and `leaseGeneration`, the literals that `src/audit/verifier.ts` holds are `[]`. [R5] [dod arm 2]
  - 6. Receipt in Attempt evidence. A script file outside the worktree copies `.aidlc/journal/g-20261124190213-934e93.jsonl` of the main checkout to a lane directory and prints `JSON.stringify(journal.verify())`. Its output with the base sources equals its output with the candidate sources, and `ok` is true. [R6]
  - 7. The base tests of the DoD files pass with no line changed, among them `OP_INTENT_MISSING` (`verifier.test.ts:66`), the fact rows of `verifier.test.ts` and `audit.test.ts:242-247`, and the `EVIDENCE_STALE_CANDIDATE` rows of `retain-stale-candidate.test.ts`. [R4] [dod arm 2]
  - 8. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains the three names) and `tests/surface/layers.test.ts`. [R7] [dod arm 1]
  - 9. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R8] [dod arm 2]
  - 10. RED receipt: the complete raw TAP of items 1 to 5 on the base. Items 1, 2, 3 and 5 fail; item 4 passes. [R1] [R2] [R3] [R5]
  - 11. Reviewer-verified against the diff. `mergeDigests` and the facts join call `mergeIntentOperation` and `succeededResult` and keep their own conditions: the card, a non-empty digest seen once, and the map from operation to card. The intent lookup of `OP_INTENT_MISSING` calls `operationIdOf`. No writer changes. [R4]
depends_on: []
budget: 110
tdd: true
sweep: "Main fc44690b. A grep of `src/` for `eventKey`, `operationId` and `leaseGeneration` in single or double quotes finds `src/audit/verifier.ts:61`, `:64`, `:94`, `:152`, `:156`; `src/loop/card-runner.ts:213-214`, `:1050`, `:1446`, `:1922`; `src/loop/controller.ts:561`, `:563`, `:962`, `:1250`; writers use identifier keys. Merge join 1: `verifier.ts:59-69` (`mergeDigests`, non-empty digest, used by `staleCandidateRefusal`). Join 2: `:152-158` (operation-to-card map, no digest rule). Intent lookup: `:94`. The readers go in `src/core/types.ts` beside `JournalEvent` (`:1177`), not in a new file: on a scratch build of fc44690b, `npm run bench -- --check` measures `startFsCalls` 142 in all six journeys against the limit 142, and one more file under `src/` gives 143. Issue 549 cited `verifier.ts:61-66` and `:142-150` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "the readers of `src/loop/controller.ts` and `src/loop/card-runner.ts`: cards T0-JOURNAL-PAYLOAD-GOAL and T0-JOURNAL-PAYLOAD-CARD"
  - "a change to a writer, a stored key, a journal line, a finding code or `src/state/journal.ts`"
  - "readers of other payload keys in `verifier.ts`, such as the dispatch, takeover and goal-state reads of `:101-145`"
  - "a new module under `src/` and a raise of a bench ceiling"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-REVIEW-EVIDENCE-IDS to T0-LOCK-ORDER-HARNESS. Items 1 to 3 use a namespace import (T1-ORCH-SELECT). Item 4 expects literals from main (T0-REVIEW-R3-AREAS); `T1-C` holds the empty-digest pair, so the two joins' digest rules are tested apart. Item 5 asserts on the matched list (T0-TEMP-CHECKOUT-BENCH). No test text needs a backslash; grep the bytes of each written test anyway (T0-GATE-LINE-SHIP, T0-MERGE-TOKEN-ONE). The item 6 script is a file outside the worktree, never stdin. Complete RED TAP; TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Wait for the DoD exit, not the first summary (T0-TEMP-CHECKOUT-REPRO); edit no test while a background run reads it (T0-LOCK-ORDER-HARNESS). Text readers in the DoD: base-sync-jsdoc.test.ts:28, enum-once.test.ts:29 and grace-once.test.ts:18 read types.ts; bench.test.ts:253 and review-bench.test.ts:424 read every src file (T0-GATE-LINE-CORE). No verify-card-run-writes file changes. Overlap: types.ts and public-surface.txt with T0-LEASE-RULES-CORE and T0-JOURNAL-PAYLOAD-GOAL; public-surface.txt with T0-WORKTREE-PATH-ONE (running) and T0-EFFORT-LADDER-ONE (queued). Base DoD tests on main fc44690b, without typecheck, new tests and the three added readers: 24 s, 87 pass. Issue 549, audit index 532; card 1 of 3."
---

# T0-JOURNAL-PAYLOAD-AUDIT

From issue 549 (audit index 532). Card 1 of 3, before T0-JOURNAL-PAYLOAD-GOAL and T0-JOURNAL-PAYLOAD-CARD.

## Deliverable
The audit verifier reads the operation payload keys through three readers in `src/core/types.ts` and reports the same findings as before.

## Join rows
All events have goal `g1`, in the order of the table. Each row is an `OPERATION_INTENT` with data `{ operationId, kind, candidateDigest }`, then its result event. No result carries facts.

| Operation | Intent card, kind and digest | Result event | Effect |
|---|---|---|---|
| `op-1` | `T1-A`, `merge`, `d1` | `OPERATION_RESULT` of `T1-A`, `succeeded` | digest `d1` of `T1-A`; `T1-A` shipped |
| `op-2` | `T1-C`, `merge`, empty | `OPERATION_RESULT` of `T1-C`, `succeeded` | no digest; `T1-C` shipped |
| `op-3` | `T1-A`, `merge`, `d1` | `OPERATION_RECONCILED` of `T1-A`, `succeeded` | `d1` already counted |
| `op-4` | `T1-A`, `merge`, `d2` | `OPERATION_RESULT` of `T1-B`, `succeeded` | none: other card |
| `op-5` | `T1-A`, `merge`, `d3` | `OPERATION_RECONCILED` of `T1-A`, `succeeded` | digest `d3` of `T1-A` |
| `op-6` | `T1-A`, `deploy`, `d4` | `OPERATION_RESULT` of `T1-A`, `succeeded` | none: not a merge |
| `7` (a number) | `T1-A`, `merge`, `d5` | `OPERATION_RESULT` of `T1-A`, `succeeded`, `operationId` `7` | none: not a string |
| `op-8` | `T1-A`, `merge`, `d6` | `OPERATION_RESULT` of `T1-A`, `failed` | none: not succeeded |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/journal-payload.test.ts tests/core/types.test.ts tests/surface/verifier.test.ts tests/surface/task-ps1-argv.test.ts tests/surface/verifier-binding.test.ts tests/scenarios/audit.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/seal-binding.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/grace-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 5 fail on the base and pass after; item 4 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/types.ts` | 20 |
| `src/audit/verifier.ts` | 14 |
| `tests/core/journal-payload.test.ts` | 30 |
| `tests/surface/verifier.test.ts` | 26 |
| `tests/surface/task-ps1-argv.test.ts` | 5 |
| `tests/surface/public-surface.txt` | 3 |
| Changelog fragment | 1 |
| Margin | 11 |

## PR summary

### What
Three readers in `src/core/types.ts` read the operation id, the merge intent and the succeeded result of a journal event. The audit verifier reads these keys only through them and reports the same findings as before.

### Why / Intent
Issue 549, part 1 (audit index 532). The verifier read the `operationId` key by its string name at five sites, so a change of the key had to touch each one. The option not taken: a new module under `src/`, which would raise the bench `startFsCalls` count above its limit.

### How / Behaviour
Read `src/core/types.ts`, then `src/audit/verifier.ts`. `operationIdOf(data)` returns the stored `operationId`. `mergeIntentOperation(event)` returns the string `operationId` of a merge `OPERATION_INTENT`. `succeededResult(event)` is true for an `OPERATION_RESULT` or `OPERATION_RECONCILED` with status `succeeded`. `mergeDigests`, the facts join and the `OP_INTENT_MISSING` lookup call them and keep their own card, digest and map conditions.

### System impact
Callers get the same audit findings, merge digests and stale-candidate refusals.
CLI/API/state compatibility: The library exports three new names. No command, option, exit code, configuration key, journal line or stored record changes.
Performance and resource lifetime: Not applicable: the verifier makes the same passes over the same events; no file or process is added.
Concurrency and locking: Not applicable: no lock or concurrent path changes.

### Security
Permissions and trust boundaries: Not applicable: no new path can be reached.
Untrusted input: The readers accept any stored value; the type checks of the base conditions stay in the readers.
Secrets and personal data: Not applicable: nothing new reaches logs, errors or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/core/journal-payload.test.ts` pins each reader. `tests/surface/verifier.test.ts` acceptance 4 pins both joins on eight journal rows. `tests/surface/task-ps1-argv.test.ts` acceptance 5 finds no payload key literal in the verifier.
Failure cases: A number `operationId`, a deploy intent, another card's result, a failed result and an empty digest each have a row.
Evidence and verification limits: The DoD passed on Windows 11 with Node 22 (see Attempt evidence). CI runs the full suite and the build.

### Risk
Low: a behaviour-preserving refactor, and the base tests of the verifier pass with no line changed.
Failure and detection: A changed join would change the findings that the DoD's verifier, audit and retain tests assert.
Rollback and state recovery: Revert the commit; the change leaves no state behind.

### Ownership
Card T0-JOURNAL-PAYLOAD-AUDIT, goal g-20261206182712-e74e3e, issue 549.

### Docs
Not applicable: no document names the verifier's key reads; the changelog fragment records the change.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22, base origin/main 9f81b0cc. Effort: medium. TEMP and TMP: a lane directory outside the user profile. Commits: first RED tests 56edb205, final RED tests c30011af, implementation and card text after it.

The sweep names main fc44690b. On 9f81b0cc the five `verifier.ts` sites hold at the same lines: `:61`, `:64`, `:94`, `:152`, `:156`. No site moved.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/core/journal-payload.test.ts` `acceptance 1`, `import * as types`; RED on the base | pass |
| 2 | Same file, `acceptance 2`, the five rows of the card; RED on the base | pass |
| 3 | Same file, `acceptance 3`, the five rows of the card; RED on the base | pass |
| 4 | `tests/surface/verifier.test.ts` `T0-JOURNAL-PAYLOAD-AUDIT acceptance 4`, the eight Join rows; passes on the base. One more assertion, for guard G7: a succeeded result of `T1-A` with no `operationId` leaves `['d1', 'd3']` | pass |
| 5 | `tests/surface/task-ps1-argv.test.ts` `T0-JOURNAL-PAYLOAD-AUDIT acceptance 5`; RED on the base lists `operationId` | pass |
| 6 | Script file `D:/tmp/aidlc-jaudit/item6.ts` copies the journal to a lane directory and prints `JSON.stringify(journal.verify())`. Base (main checkout, 9f81b0cc) and candidate outputs are byte-equal, sha256 `df270de8...eb47`: `{"ok":true,"events":73,"head":"1d108e47240bae6015f2115766ac12b04eef4346a7463a141346fab67ecc660e","problems":[]}` | pass |
| 7 | DoD run below; `git diff 9f81b0cc -- tests/` changes no base test line (`verifier.test.ts` adds `mergeDigests` to an import and adds one test) | pass |
| 8 | `npm run typecheck` exits 0 in the DoD run (check:tree runs `public-surface.test.ts`, `layers.test.ts` and `export-importers.test.ts`) | pass |
| 9 | `changelog.d/T0-JOURNAL-PAYLOAD-AUDIT.md`; `changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |
| 10 | RED receipt below: items 1, 2, 3 and 5 fail on the base sources, item 4 passes | pass |
| 11 | Diff: `mergeDigests` and the facts join call `mergeIntentOperation` and `succeededResult` and keep the card, digest and map conditions; the `OP_INTENT_MISSING` lookup calls `operationIdOf`; no writer changes | reviewer |

Budget (added plus deleted outside the card file, `git diff --numstat 9f81b0cc`): `types.ts` 17, `verifier.ts` 20, `journal-payload.test.ts` 31, `verifier.test.ts` 27, `task-ps1-argv.test.ts` 5, `public-surface.txt` 3, changelog 1: 104 of 110.

### Guard sweep

Each loosened form was applied by a script file outside the worktree, `journal-payload.test.ts` and `verifier.test.ts` were run, and the file was restored.

| Guard | Loosened form | Failing rows |
|---|---|---|
| G1 `mergeIntentOperation`: type `OPERATION_INTENT` | check removed | acceptance 2; base `T1-AUDIT-FACTS acceptance 6` |
| G2 `mergeIntentOperation`: kind `merge` | check removed | acceptance 2, acceptance 4; base `T1-AUDIT-FACTS acceptance 6` |
| G3 `mergeIntentOperation`: a string `operationId` | any defined value | acceptance 2, acceptance 4 |
| G4 `succeededResult`: type result or reconciled | check removed | acceptance 3; base `T1-AUDIT-FACTS acceptance 6` |
| G5 `succeededResult`: `OPERATION_RECONCILED` counts | only `OPERATION_RESULT` | acceptance 3, acceptance 4; base `T1-AUDIT-FACTS acceptance 4` |
| G6 `succeededResult`: status `succeeded` | check removed | acceptance 3, acceptance 4; base `T1-AUDIT-FACTS acceptance 6` |
| G7 `mergeDigests`: a merge intent operation | check removed | acceptance 4 (its last assertion, added for this guard: actual `['d1', 'd3', 'd4', 'd5']`) |
| G8 facts join: a merge intent operation | check removed | base `T1-AUDIT-FACTS acceptance 6` |

### DoD

The card's `dod_command` on the final sources (tests at c30011af plus the uncommitted implementation), TEMP and TMP in the lane directory, 474 s:

```text
npm run typecheck (tsc, then its check:tree tests):
# tests 228
# suites 34
# pass 228
# fail 0
# cancelled 0
# skipped 0
# todo 0
node --test of the fifteen DoD files:
# tests 181
# suites 14
# pass 181
# fail 0
# cancelled 0
# skipped 0
# todo 0
exit 0
```

### RED receipt

The five new tests on the base sources (commit c30011af, `src/` at 9f81b0cc), in a temporary detached checkout: `node --test --test-name-pattern "T0-JOURNAL-PAYLOAD-AUDIT" tests/core/journal-payload.test.ts tests/surface/verifier.test.ts tests/surface/task-ps1-argv.test.ts`, exit 1. Complete raw TAP:

```text
TAP version 13
# Subtest: T0-JOURNAL-PAYLOAD-AUDIT acceptance 1: operationIdOf returns the stored operationId of any type, or undefined [R1]
not ok 1 - T0-JOURNAL-PAYLOAD-AUDIT acceptance 1: operationIdOf returns the stored operationId of any type, or undefined [R1]
  ---
  duration_ms: 0.7517
  type: 'test'
  location: 'D:\\tmp\\aidlc-jaudit\\redwt\\tests\\core\\journal-payload.test.ts:7:1'
  failureType: 'testCodeFailure'
  error: 'types.operationIdOf is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    TestContext.<anonymous> (file:///D:/tmp/aidlc-jaudit/redwt/tests/core/journal-payload.test.ts:8:27)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-JOURNAL-PAYLOAD-AUDIT acceptance 2: mergeIntentOperation returns the string operationId of a merge intent, else undefined [R2]
not ok 2 - T0-JOURNAL-PAYLOAD-AUDIT acceptance 2: mergeIntentOperation returns the string operationId of a merge intent, else undefined [R2]
  ---
  duration_ms: 0.1308
  type: 'test'
  location: 'D:\\tmp\\aidlc-jaudit\\redwt\\tests\\core\\journal-payload.test.ts:11:1'
  failureType: 'testCodeFailure'
  error: 'types.mergeIntentOperation is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    file:///D:/tmp/aidlc-jaudit/redwt/tests/core/journal-payload.test.ts:18:32
    Array.map (<anonymous>)
    TestContext.<anonymous> (file:///D:/tmp/aidlc-jaudit/redwt/tests/core/journal-payload.test.ts:18:15)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
# Subtest: T0-JOURNAL-PAYLOAD-AUDIT acceptance 3: succeededResult is true only for a result or reconciliation with status succeeded [R3]
not ok 3 - T0-JOURNAL-PAYLOAD-AUDIT acceptance 3: succeededResult is true only for a result or reconciliation with status succeeded [R3]
  ---
  duration_ms: 0.1122
  type: 'test'
  location: 'D:\\tmp\\aidlc-jaudit\\redwt\\tests\\core\\journal-payload.test.ts:22:1'
  failureType: 'testCodeFailure'
  error: 'types.succeededResult is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    file:///D:/tmp/aidlc-jaudit/redwt/tests/core/journal-payload.test.ts:29:32
    Array.map (<anonymous>)
    TestContext.<anonymous> (file:///D:/tmp/aidlc-jaudit/redwt/tests/core/journal-payload.test.ts:29:15)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-JOURNAL-PAYLOAD-AUDIT acceptance 5: src/audit/verifier.ts holds no eventKey, operationId or leaseGeneration literal [R5]
not ok 4 - T0-JOURNAL-PAYLOAD-AUDIT acceptance 5: src/audit/verifier.ts holds no eventKey, operationId or leaseGeneration literal [R5]
  ---
  duration_ms: 33.472
  type: 'test'
  location: 'D:\\tmp\\aidlc-jaudit\\redwt\\tests\\surface\\task-ps1-argv.test.ts:80:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   'operationId'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'operationId'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/tmp/aidlc-jaudit/redwt/tests/surface/task-ps1-argv.test.ts:82:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-JOURNAL-PAYLOAD-AUDIT acceptance 4: the merge digests and the facts join read the same operations as on the base [R4]
ok 5 - T0-JOURNAL-PAYLOAD-AUDIT acceptance 4: the merge digests and the facts join read the same operations as on the base [R4]
  ---
  duration_ms: 3582.3036
  type: 'test'
  ...
1..5
# tests 5
# suites 0
# pass 1
# fail 4
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3896.9519
```
