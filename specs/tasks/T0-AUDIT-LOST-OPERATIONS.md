---
id: T0-AUDIT-LOST-OPERATIONS
title: "`aidlc audit verify` blocks for an operation that the journal records and the ledger does not hold, when its last journaled status is neither final nor `UNKNOWN` (issue 1582)"
status: todo
branch: T0-AUDIT-LOST-OPERATIONS
worktree: D:\wt\AIDLC\T0-AUDIT-LOST-OPERATIONS
allow_paths:
  - src/audit/verifier.ts
  - tests/scenarios/audit.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-AUDIT-LOST-OPERATIONS.md
  - specs/tasks/T0-AUDIT-LOST-OPERATIONS.md
dod_command: npm run typecheck && node --test tests/scenarios/audit.test.ts tests/surface/verifier.test.ts tests/surface/verifier-binding.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/op-intent-dup.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the ledger lists no record of the goal with the text `operationId` of an `OPERATION_INTENT` of any kind, and the last status of that operation is not `succeeded`, `failed`, `cancelled` or `UNKNOWN`, THEN `verifyAudit` shall add the block `OP_RECORD_MISSING` for that operation and keep the level below `traceable`.
  - R2. WHERE there is no such record and that last status is `UNKNOWN`, `verifyAudit` shall give the warning `OP_UNKNOWN`.
  - R3. `verifyAudit` shall take that last status from the latest `OPERATION_RESULT` or `OPERATION_RECONCILED` event with the same `operationId`, and from no other event. Without such an event, R1 applies.
  - R4. WHERE the chain of the journal does not verify, or no ledger is given, `verifyAudit` shall skip this check.
  - R5. `docs/OPERATIONS.md`, Audit, shall state the code, its condition, the warning of R2 and what to do for the code.
  - R6. `docs/ARCHITECTURE.md`, Evidence and audit chain, item 3, shall state that `traceable` needs a final or `UNKNOWN` last status for each journaled intent without a record.
  - R7. `changelog.d/T0-AUDIT-LOST-OPERATIONS.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/scenarios/audit.test.ts :: `T0-AUDIT-LOST-OPERATIONS acceptance 1`, ten intents of a deploy, each with an `OPERATION_ISSUED` of status `succeeded`: a record of the goal; a file of that name that holds another id; a second lost one; a record of another goal; and no record with `succeeded` then `running`, with `running`, `UNKNOWN`, then `succeeded`, with `UNKNOWN` then `succeeded`, `failed` or `cancelled`, and with `UNKNOWN`. Each compares the level and all findings. A call without a ledger keeps `traceable`. A broken chain gives `JOURNAL_CHAIN` alone. [R1] [R2] [R3] [R4] [dod arm 2]"
  - "2. The other tests of the DoD pass with no line changed. [R1] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails test 1: the check left out; a record of another goal, or a file name, accepted; the ledger not read; a call without a ledger read as an empty one; any status accepted; the first status used; each final status refused; either event type ignored; a reconciliation preferred to a later result; the status of `OPERATION_ISSUED` read; only a merge checked; only the first lost operation named; a broken chain read; `UNKNOWN` as a block; the level not lowered. [R1] [R2] [R3] [R4]"
  - "4. Attempt evidence: `aidlc audit verify --all` on a copy of the stored state of this repository, with no `git` or `gh` on `PATH`, gives no `OP_RECORD_MISSING`, and no `OP_UNKNOWN` that the base does not give. Copy a goal again that was written during the copy. Set `PATH` to an empty folder: on Windows a Node child started without `PATH` gets that of its parent. The audit takes about 15 minutes, so run it in the background. [R1] [R2]"
  - "5. reviewer-verified against the diff: the texts of R5 to R7, and that `verifyAudit` lists the ledger after it reads the journal. [R1] [R5] [R6] [R7]"
depends_on: [T0-AUDIT-LOST-RECORDS]
budget: 60
tdd: true
sweep: "On b0ee86d0 `git grep -n \"type: 'OPERATION_INTENT'\" -- src` finds three writers: `aidlc ops intent`, `card-ship.ts` and `release-runner.ts`. Each stores the ledger record before it journals the intent. `release-runner.ts` also journals a status on `OPERATION_ISSUED`, before the result."
forbid:
  - network
non_goals:
  - "`OP_INTENT_MISSING` for an event that is written during the audit"
  - "a block for a lost record whose last journaled status is final: the journal holds the result"
  - "a new public export"
diagnosis:
  root_cause: "`verifyAudit` goes from each ledger record to its journaled intent, and never from the intent to the record."
  repro: "Run `aidlc ops intent` for a goal, delete the file of the operation under `operations/`, run `aidlc audit verify --goal <goal>`: `level=traceable`, no finding, exit 0."
  same_class: "The manifest and the journal: T0-AUDIT-LOST-RECORDS."
doc_sync: "R5 and R6 are part of the card."
---

# T0-AUDIT-LOST-OPERATIONS

Issue: 1582, part 2 of 2

## Deliverable
`aidlc audit verify` exits 1 for an operation that the journal records and the ledger does not hold, when its last journaled status is neither final nor `UNKNOWN`.

## Decisions
- A writer stores the record before the intent event, and the audit reads the ledger after the journal. So an intent without a record has lost it, and the check needs no wait.
- The check uses the records that `verifyAudit` already lists. A read by file name would accept a file that holds another operation.
- `UNKNOWN` stays a warning, as for an operation with a record.
- A merge operation that was cancelled before its issue has often no result event: only its record says `cancelled`. Without the record the journal does not show the end, so the block is intended.

## Contract change
A goal with `OP_RECORD_MISSING` exits 1 and has at most the level `recorded`.

## RED
Acceptance 1 fails on the base: `traceable` in place of `recorded` with `OP_RECORD_MISSING`.

## Order
- After T0-AUDIT-LOST-RECORDS: the two share each file of `allow_paths` but the changelog line and the card file. The prototype is a diff on top of the prototype of that card.
- That card waits for T0-KEEP-UNKNOWN-FIELDS and T0-DEFAULT-SESSION-RACE. So this lane, too, starts from the merged `src/state/store.ts`, `src/audit/manifest.ts`, `src/state/journal.ts` and `docs/ARCHITECTURE.md`. It changes only the last of these four, in another paragraph than T0-DEFAULT-SESSION-RACE.
- Not beside a card that shares a file, in other paragraphs: T0-SHIP-VERDICT-SHA and T0-PROD-GATE-LONG-LINE (`docs/OPERATIONS.md`), T0-WEB-LISTED-RELEASES (both).
- docs/OPERATIONS.md, Audit: the code goes into the paragraph that starts "`verify` reports the level", its text into the paragraph "Lost records". docs/ARCHITECTURE.md: only item 3 changes.

## Attempt evidence
RED: c7902db5, `T0-AUDIT-LOST-OPERATIONS acceptance 1` fails on its assertion: `traceable` in place of `recorded` with `OP_RECORD_MISSING`. The code is that of da800b23. The final test fails there in the same way.

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/scenarios/audit.test.ts`, `T0-AUDIT-LOST-OPERATIONS acceptance 1` | pass |
| 2 | `dod_command`: check:tree 484 of 484, card test files 76 of 76, no other test changed | pass |
| 3 | 19 mutants of the item, each alone in a detached copy: 19 fail test 1. Guard sweep, 3 more: 3 fail test 1 | pass |
| 4 | `aidlc audit verify --all` on a copy of the stored state, `PATH` an empty folder, `git` and `gh` not found: 951 goals in 1,073 s, no `OP_RECORD_MISSING` and no `OP_UNKNOWN`. The base on the same copy: the same level and findings for each goal | pass |
| 5 | `verifyAudit` reads the journal at `src/audit/verifier.ts:91` and lists the ledger at line 96. The texts are in the diff of docs/OPERATIONS.md, docs/ARCHITECTURE.md and changelog.d | for the reviewer |

Guard sweep, each loosened alone: an intent without a text id reported, one finding for each intent event, the result of another operation read.
The copy of item 4 holds the goals, the journals, the operations and each manifest.json, and no artifact bodies. It holds 2,336 journaled intents, and each has its record. One goal has a chain that does not verify, so R4 applies to it.
