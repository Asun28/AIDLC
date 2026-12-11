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
