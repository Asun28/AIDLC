---
id: T0-AUDIT-LOST-RECORDS
title: "`aidlc audit verify` blocks for a goal without a journal event, and for a manifest or a retained entry that the journal records and the store does not hold (issue 1582)"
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
dod_command: npm run typecheck && node --test tests/scenarios/audit.test.ts tests/surface/verifier.test.ts tests/surface/verifier-binding.test.ts tests/surface/manifest-read.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/seal-binding.test.ts tests/scenarios/manifest-lock.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a goal has no journal event, THEN `aidlc audit verify` shall add the block `JOURNAL_MISSING`, which says whether a goal record of that id exists, and keep the level `none`.
  - R2. IF the journal holds an `EVIDENCE_RETAINED` event with a text `data.id`, or a `MANIFEST_SEALED` event, and no manifest is stored, THEN `verifyAudit` shall add the block `MANIFEST_MISSING`, which names those ids, or the seal when there is no id. The manifest that a caller passes does not count.
  - R3. IF the stored manifest does not list the text `data.id` of an `EVIDENCE_RETAINED` event, THEN `verifyAudit` shall add one block `MANIFEST_ENTRY_MISSING` that names each such id once.
  - R4. WHILE another process retains, seals or creates the goal under its lock, `aidlc audit verify` shall report no finding of R1 to R3 for it, unless a lock stays for more than 2 s. This includes a seal right after a creation.
  - R5. WHERE the journal has no event of R2, or its chain does not verify, or no evidence store is given, `verifyAudit` shall read no manifest for this check and add no finding of R2 or R3. It shall report a goal without events as on b0ee86d0.
  - R6. `docs/OPERATIONS.md`, Audit, shall state (a) each code and its condition, (b) the wait and the second audit, (c) what to do for each code, a sealed manifest, the lock of a crashed seal, and a creation that was cut off after it wrote the goal record (delete its lock, then `aidlc goal cancel`), and (d) that a deleted goal record is not found.
  - R7. `docs/ARCHITECTURE.md`, Evidence and audit chain, item 3, shall state that `aidlc audit verify` blocks at the level `none`, and that `independently-verified` needs each retained id of the journal in the stored manifest.
  - R8. `changelog.d/T0-AUDIT-LOST-RECORDS.md` shall hold one line that states the deliverable, and that a caller of `verifyAudit` gets R2 and R3 without the wait.
acceptance:
  - "1. tests/scenarios/audit.test.ts :: `T0-AUDIT-LOST-RECORDS acceptance 1`: an event without an id, or with an id that is no text, reads no manifest, also one that does not parse; two lost ids, one retained twice, give each name once, and no block in a call without a store; a manifest without one of them; a complete store with an old copy or none; a deleted manifest with its complete copy; a seal without a manifest; the same with a broken chain. Each compares the level and all blocks. [R2] [R3] [R5] [dod arm 2]"
  - "2. Same file :: `T0-AUDIT-LOST-RECORDS acceptance 2`, through the CLI, with the writes of the other processes in the order of the code. A creation that runs whole inside the second audit, after its read of the journal, exits 0 after three audits and no wait. A creation that takes its lock after the first audit, and a seal after it, exit 0 after four audits and three waits; the two locks together stay for more than 2 s. A lost manifest whose lock stays exits 1 after two audits and 2 s of a mocked clock. A deleted and an empty journal with `--all`, and an unknown id, exit 1. Each compares the exit code, and the id, level and findings of each goal. [R1] [R2] [R4] [dod arm 2]"
  - "3. The other tests of the DoD pass with no line changed. tests/surface/verifier.test.ts pins a goal without events. [R5] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 or 2: each check left out; an unknown id named as a lost journal; a seal, or a retained id, that needs no manifest; an event without an id, or with one that is no text, read as a loss; an id named twice; a broken chain read; the given manifest trusted; the manifest read without need; a call without a store read as a loss; one id named; no second audit; two at most; a loss compared by its code; a new lock not seen; no end for a lock that stays; one limit for all waits; no wait; one that is not awaited, of 1 s, of 200 steps or in steps of 1 ms; each lock left out. [R1] [R2] [R3] [R4] [R5]"
  - "5. Attempt evidence: `aidlc audit verify --all` on a copy of the stored state of this repository, with no `git` or `gh` on `PATH`, gives no finding of R1 to R3. Copy a goal again that was written during the copy. Set `PATH` to an empty folder: on Windows a Node child started without `PATH` gets that of its parent. The audit takes about 15 minutes, so run it in the background. [R1] [R2] [R3]"
  - "6. reviewer-verified against the diff: the texts of R6 to R8. [R6] [R7] [R8]"
depends_on: [T0-KEEP-UNKNOWN-FIELDS, T0-DEFAULT-SESSION-RACE]
budget: 115
tdd: true
sweep: "On b0ee86d0 `git grep -n \"type: 'EVIDENCE_RETAINED'\" -- src` finds writers in three files; only `evidence retain` writes a text `data.id`. `git grep -n \"type: 'MANIFEST_SEALED'\" -- src` finds one writer, `audit seal`."
forbid:
  - network
  - a write or a lock taken by `aidlc audit verify`
non_goals:
  - "finding a deleted goal record, a deleted journal that got new events, or an older manifest that lists each id"
  - "a new public export"
diagnosis:
  root_cause: "`verifyAudit` goes from each stored file to the journal and never from the journal to the files."
  repro: "Seal a goal with one retained entry, delete `evidence/<goal>/manifest.json`, run `aidlc audit verify --goal <goal>`: `level=traceable`, no finding, exit 0."
  same_class: "The operation ledger: T0-AUDIT-LOST-OPERATIONS. The goal record: a non-goal."
doc_sync: "R6 and R7 are part of the card."
---

# T0-AUDIT-LOST-RECORDS

Issue: 1582, part 1 of 2

## Deliverable
`aidlc audit verify` exits 1 for a goal without a journal event, and for a manifest or a retained entry that the journal records and the store does not hold.

## Decisions
- `JOURNAL_MISSING` belongs to the command: T0-JOURNAL-READ-ENOENT acceptance 4 pins that `verifyAudit` gives no finding for a missing journal.
- A retain writes the manifest before its event. So the check reads the stored manifest after the journal.
- `aidlc goal new` takes the lock of the goal record, writes the record, then its two events. `aidlc audit seal` takes the lock of the manifest, writes its event, then the manifest. So R2 needs the wait of R4: without it, a running seal gives a false `MANIFEST_MISSING`.
- After `JOURNAL_MISSING` or `MANIFEST_MISSING` the command looks every 10 ms until both locks are gone, 2 s at most for each wait, and audits again. It reports a loss that two audits in a row find with the same text, when no lock is held or one was held for 2 s.
- The wait is an awaited timer: tests/infra/update-json.test.ts allows `Atomics.wait` in `store.ts` and `github-ship.ts` only.

## Contract change
A goal with one of the three blocks and an unknown goal id exit 1.

## RED
Both tests fail on the base. Acceptance 1: `traceable` without `MANIFEST_MISSING`. Acceptance 2: one audit and the level `none`.

## Order
- After T0-KEEP-UNKNOWN-FIELDS and T0-DEFAULT-SESSION-RACE. The lane starts from the merged `src/state/store.ts`, `src/audit/manifest.ts`, `src/state/journal.ts` and `docs/ARCHITECTURE.md`. This card changes only the last of these four, in another paragraph.
- Not beside a card that shares a file, in other paragraphs: T0-SHIP-VERDICT-SHA and T0-PROD-GATE-LONG-LINE (`docs/OPERATIONS.md`), T0-WEB-LISTED-RELEASES (both).
- T0-AUDIT-LOST-OPERATIONS follows on the same files.
- docs/OPERATIONS.md, Audit: the codes go into the paragraph that starts "`verify` reports the level". A new paragraph "Lost records" follows it. docs/ARCHITECTURE.md: only item 3 changes. Find these places by their text.

## Attempt evidence
RED: 05ba921d, both tests of audit.test.ts named `T0-AUDIT-LOST-RECORDS` fail on their assertions. The code is that of 51b82a70.

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/scenarios/audit.test.ts`, `T0-AUDIT-LOST-RECORDS acceptance 1` | pass |
| 2 | Same file, `T0-AUDIT-LOST-RECORDS acceptance 2` | pass |
| 3 | `dod_command`: check:tree 484 of 484, card test files 66 of 66, no other test changed | pass |
| 4 | 28 mutants of the item, each alone in a detached copy: 28 fail a test. Guard sweep, 6 more: 5 fail a test | pass |
| 5 | `aidlc audit verify --all` on a copy of the stored state, `PATH` an empty folder, `git` and `gh` not found: 950 goals in 1,100 s, no finding of R1 to R3 | pass |
| 6 | The diff of docs/OPERATIONS.md, docs/ARCHITECTURE.md and changelog.d; the repair of a creation that was cut off was run on a fixture | for the reviewer |

Guard sweep, the one that no test catches: a second audit also for `MANIFEST_ENTRY_MISSING`. `equivalent:` a retain writes the manifest first, so the second audit finds the same loss; exit code, level and findings stay the same.
The copy of item 5 holds the goals, the journals, the operations and each manifest.json, and no artifact bodies. One goal has a chain that does not verify, so R5 applies to it.
