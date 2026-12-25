---
id: T0-AUDIT-LOST-RECORDS
title: "`aidlc audit verify` blocks for a goal without a journal event, and for a manifest, a retained entry or an operation without a final or `UNKNOWN` result that the journal records and the store does not hold (issue 1582)"
status: todo
branch: T0-AUDIT-LOST-RECORDS
worktree: D:\wt\AIDLC\T0-AUDIT-LOST-RECORDS
allow_paths:
  - src/audit/verifier.ts
  - src/cli/main.ts
  - tests/scenarios/audit.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-AUDIT-LOST-RECORDS.md
  - specs/tasks/T0-AUDIT-LOST-RECORDS.md
dod_command: npm run typecheck && node --test tests/scenarios/audit.test.ts tests/surface/verifier.test.ts tests/surface/verifier-binding.test.ts tests/surface/manifest-read.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/seal-binding.test.ts tests/scenarios/manifest-lock.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a goal has no journal event, THEN `aidlc audit verify` shall add the block `JOURNAL_MISSING`, which says whether a goal record of that id exists, and keep the level `none`.
  - R2. IF the journal holds an `EVIDENCE_RETAINED` event with a text `data.id`, or a `MANIFEST_SEALED` event, and no manifest is stored, THEN `verifyAudit` shall add the block `MANIFEST_MISSING`, which names those ids or the seal. The manifest that a caller passes does not count.
  - R3. IF the stored manifest does not list the text `data.id` of an `EVIDENCE_RETAINED` event, THEN `verifyAudit` shall add one block `MANIFEST_ENTRY_MISSING` that names each such id.
  - R4. IF the ledger lists no record of the goal with the `operationId` of an `OPERATION_INTENT`, and its last status is not `succeeded`, `failed` or `cancelled`, THEN `verifyAudit` shall add the block `OP_RECORD_MISSING` and keep the level below `traceable`.
  - R5. WHERE that last status is `UNKNOWN`, `verifyAudit` shall give the warning `OP_UNKNOWN` in place of the block. The last status is that of the latest `OPERATION_RESULT` or `OPERATION_RECONCILED` with the same `operationId`.
  - R6. WHILE another process retains, seals or creates the goal under its lock, `aidlc audit verify` shall report no finding of R1 to R3 for it, unless a lock stays for more than 2 s. This includes a seal right after a creation.
  - R7. WHERE the journal has no event of R2, or its chain does not verify, or no evidence store or ledger is given, `verifyAudit` shall skip the check and the read that need it. It shall report a goal without events as on 8fc0e081.
  - R8. `docs/OPERATIONS.md`, Audit, shall state (a) each code and its condition, (b) the warning of R5, (c) the wait and second audit, (d) what to do for each code and a sealed manifest, and (e) that a deleted goal record is not found.
  - R9. `docs/ARCHITECTURE.md`, Evidence and audit chain, item 3, shall state that the command blocks at `none`, and that `traceable` covers a journaled intent without a record.
  - R10. `changelog.d/T0-AUDIT-LOST-RECORDS.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/scenarios/audit.test.ts :: `T0-AUDIT-LOST-RECORDS acceptance 1`: an event without an id reads no manifest, also one that does not parse; two lost ids give both names; a manifest without one of them; a complete store with an old copy or none; a deleted manifest with its complete copy; a seal without a manifest. Each compares the level and all blocks. [R2] [R3] [R7] [dod arm 2]"
  - "2. Same file :: `T0-AUDIT-LOST-RECORDS acceptance 2`, eight intents: a record of the goal; a record of another goal; a file of that name that holds another id; and no record with `succeeded` then `running`, `UNKNOWN` then `succeeded`, `failed` or `cancelled`, or `UNKNOWN`. Each compares the level and all findings. [R4] [R5] [dod arm 2]"
  - "3. Same file :: `T0-AUDIT-LOST-RECORDS acceptance 3`, through the CLI: a creation that takes its lock after the first audit, and a seal after it, exit 0 after five audits and two waits. A lost manifest whose lock stays exits 1 after 2 s of a mocked clock. A deleted and an empty journal with `--all`, and an unknown id, exit 1. Each compares the exit code, and the id, level and findings of each goal. [R1] [R2] [R6] [dod arm 2]"
  - "4. The other tests of the DoD pass with no line changed. tests/surface/verifier.test.ts pins a goal without events, a broken chain and a call without a store or a ledger. [R7] [dod arm 2]"
  - "5. Attempt evidence: each mutant alone fails a test of 1 to 3: each check left out; a record of another goal or id accepted; the ledger not read; `running` accepted; the first status used; each final status refused; either event type ignored; `UNKNOWN` as a block; the level not lowered; an event without an id read as a loss; the given manifest trusted; the manifest read without need; one id named; no second audit; two at most; a loss compared by its code; a new lock not seen; no end for a lock that stays; no wait; one that is not awaited, of 1 s, of 200 steps or in steps of 1 ms; each lock left out. [R1] [R2] [R3] [R4] [R5] [R6]"
  - "6. Attempt evidence: `aidlc audit verify --all` on a copy of the stored state of this repository gives no finding of R1 to R4. [R1] [R2] [R3] [R4]"
  - "7. reviewer-verified against the diff: the texts of R8 to R10. [R8] [R9] [R10]"
depends_on: [T0-KEEP-UNKNOWN-FIELDS, T0-DEFAULT-SESSION-RACE]
budget: 120
tdd: true
sweep: "On 8fc0e081 `git grep -n 'EVIDENCE_RETAINED' -- src` finds writers in three files; only `evidence retain` writes a text `data.id`. `git grep -n \"type: 'OPERATION_INTENT'\" -- src` finds three writers; each writes the ledger record first."
forbid:
  - network
  - a write or a lock taken by `aidlc audit verify`
non_goals:
  - "finding a deleted goal record, a deleted journal that got new events, or an older manifest that lists each id"
  - "`OP_INTENT_MISSING` for an event that is written during the audit"
  - "a new public export"
diagnosis:
  root_cause: "`verifyAudit` goes from each stored file to the journal and never from the journal to the files."
  repro: "Seal a goal with one retained entry, delete `evidence/<goal>/manifest.json`, run `aidlc audit verify --goal <goal>`: `level=traceable`, no finding, exit 0."
  same_class: "The third store beside the journal is the goal record, a non-goal."
doc_sync: "R8 and R9 are part of the card."
---

# T0-AUDIT-LOST-RECORDS

Issue: 1582

## Deliverable
`aidlc audit verify` exits 1 for a goal without a journal event, and for a manifest or a retained entry that the journal records and the store does not hold. The same holds for an operation whose last journaled status is neither final nor `UNKNOWN`.

## Decisions
- `JOURNAL_MISSING` belongs to the command: T0-JOURNAL-READ-ENOENT acceptance 4 pins that `verifyAudit` gives no finding for a missing journal.
- A retain writes the manifest before its event, and an operation its record before its event. So the check reads both from the store after the journal.
- `aidlc audit seal` writes its event before the manifest, and `aidlc goal new` the goal record before its first event, each in the lock section of that file. After such a loss the command waits until both locks are gone, 2 s at most, and audits again. It reports a loss that two audits in a row find, when no lock is held or one was held for 2 s. The wait is an awaited timer: a test allows `Atomics.wait` in store.ts only.

## Contract change
A goal with one of the four blocks and an unknown goal id exit 1.

## RED
All three tests fail on the base. Acceptance 1: `traceable` without `MANIFEST_MISSING`. Acceptance 2: `traceable` in place of `recorded` with `OP_RECORD_MISSING`. Acceptance 3: one audit, `none`.

## Order
- Last of the cards that change docs/OPERATIONS.md: after T0-MONITOR-DATA-CHECK, T0-INIT-MERGE-INPUTS, T0-HOOK-NESTED-COMMANDS and T0-REVIEWER-ENV-NAMES.
- docs/OPERATIONS.md, Audit: the codes go into the paragraph that starts "`verify` reports the level". A new paragraph "Lost records" follows it, before "Source and goal of a retain", which moves down. docs/ARCHITECTURE.md: only item 3 changes. Find these places by their text.
