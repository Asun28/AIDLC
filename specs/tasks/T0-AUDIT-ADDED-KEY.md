---
id: T0-AUDIT-ADDED-KEY
title: "`aidlc audit verify` names a key that the digest of a stored record leaves out (issue 1802)"
status: todo
branch: T0-AUDIT-ADDED-KEY
worktree: D:\wt\AIDLC\T0-AUDIT-ADDED-KEY
allow_paths:
  - src/state/store.ts
  - src/state/journal.ts
  - src/audit/manifest.ts
  - src/audit/verifier.ts
  - tests/infra/unknown-keys.test.ts
  - tests/infra/journal.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-AUDIT-ADDED-KEY.md
  - specs/tasks/T0-AUDIT-ADDED-KEY.md
dod_command: npm run typecheck && node --test tests/infra/unknown-keys.test.ts tests/infra/journal.test.ts tests/infra/journal-lock.test.ts tests/surface/manifest.test.ts tests/surface/manifest-read.test.ts tests/surface/verifier.test.ts tests/surface/verifier-binding.test.ts tests/surface/public-surface.test.ts tests/scenarios/audit.test.ts tests/scenarios/manifest-lock.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a line of a goal journal holds a key, at any depth, that the event hash of this version leaves out, `Journal.verify` shall report for that line a problem that names the paths of the outermost such keys, at most 20, and the number of the others.
  - R2. WHEN a sealed manifest holds a key, at any depth, that the digest of `EvidenceStore.verifySeal` leaves out, `verifyAudit` shall report a blocking `MANIFEST_SEAL` finding that names the paths of the outermost such keys, at most 20, and the number of the others, and `sealOk` false.
  - R3. A named path shall be printed as JSON text, and a path of more than 200 characters as its first 200 characters and `...`. The message shall speak of the digest of this version, without a statement about who added the key.
  - R4. The digests, the stored bytes, `canonicalJson`, the finding codes and the messages of `aidlc audit verify` that exist today shall stay unchanged.
acceptance:
  - 1. tests/infra/unknown-keys.test.ts :: `T0-AUDIT-ADDED-KEY acceptance 1` - one row for each place of an added key in a journal line (top level, `__proto__` at the top, in `actor`, in `data`, in a list in `data`, a name with a control character), a key in `data` that the hash covers, an event of a later version, and the unchanged line. Also 20 and 21 added keys, a path of exactly 200 characters, and an added key of 25,000 characters that holds 22,000 objects. RED with the tests alone. [R1] [R3] [dod arm 2]
  - 2. tests/infra/unknown-keys.test.ts :: `T0-AUDIT-ADDED-KEY acceptance 2` - a sealed manifest with an added key at the top, `__proto__` and a key in an entry, one with a changed field too (two findings), an unsealed manifest with an added key (no finding of this kind) and the unchanged manifest. Also 20 and 21 added keys, a path of exactly 200 characters, and an added key of 25,000 characters that holds 22,000 objects. RED with the tests alone. [R2] [R3] [dod arm 2]
  - 3. tests/infra/journal.test.ts :: `number, byte and nested __proto__ edits that decode to the hashed event` expects `verify` to refuse the row `nested-proto`. It accepted that row before this card. This is the one existing assertion that changes, and the seal still refuses all three rows with `SEAL_REFUSED`. [R1] [dod arm 2]
  - 4. Attempt evidence - wrong versions of src/, each alone, and the test that fails for each - no walk below a covered key, no check of `__proto__`, the names without JSON text, no limit of 20, no number of the others, no cut at 200 characters, no check in `verifyLines`, no check in `verifyAudit`, a check of an unsealed manifest. [R1] [R2] [R3]
  - 5. Attempt evidence - the read-only count over the state directory of this PC, with the number of journal lines and manifests read and the number that get a new problem. Expected 0. [R4]
  - 6. Reviewer-verified against the diff - `canonicalJson`, `verifySeal` and every existing message of `verify` are unchanged. `holdsUnhashedKey` stays for the input of `Journal.seal`. Its second use there, on the events of the file, is removed, because `verifyLines` now refuses such a line first. [R4]
  - 7. Typecheck and tree checks pass, and the changelog fragment has its form. [R4] [dod arm 1] [dod arm 2]
depends_on: []
budget: 100
tdd: true
diagnosis:
  root_cause: "`Journal.verifyLines` and `EvidenceStore.read` parse the stored record with its zod schema, which drops a key it does not know, and only then compute the digest. `canonicalJson` also loses an own key named `__proto__`, because `sortKeys` assigns it to a plain object."
  same_class: "`Journal.seal` refuses both forms already, by a comparison of the whole file. `updateJson` keeps an unknown top-level key at a rewrite, and a seal drops it. Records without a digest (goals, card runs, leases) have nothing to compare with."
sweep: "On 205aaa1a a digest of a stored record is checked in two places, src/state/journal.ts:271 and src/audit/manifest.ts:181. `verifySeal` has one caller, src/audit/verifier.ts:208. The callers of `Journal.verify` are verifyAudit and `evidence retain` in src/cli/main.ts."
forbid:
  - a change of `canonicalJson`, of a digest or of a stored record
  - a change or removal of an existing assertion, except the row that acceptance 3 names
  - a change in src/cli/ or docs/
non_goals:
  - An edit that is not a key - a repeated key, white space, a number or a byte that JSON reading turns into the hashed value. `Journal.seal` refuses these, `verify` does not.
  - A key in an unsealed manifest. Nothing covers an unsealed manifest yet, and `MANIFEST_UNSEALED` says so.
  - A way to accept a record of a later version. This version refuses such a record today, because the digest differs. It now names the key as well.
  - A record nested so deeply that `canonicalJson` itself fails. It fails the same way before this card.
  - The keys below a named key. The named key already says that nothing below it is covered.
---

# T0-AUDIT-ADDED-KEY

## Deliverable
A person who reads `aidlc audit verify` learns that a journal line or a sealed manifest holds text that its digest does not prove. Before this card, a key such as `approvedBy`, added by hand, passed without a word.

## Decisions
Decision D42 of 2027-01-01, under the owner's delegation of 2027-01-01T19:25Z. PR text: `Closes #1802`.

- **The open point of the issue (a record of a newer version).** A newer version hashes its own new key. An older one drops the key and already gets another digest, so it refuses the record today. The check adds the name of the key and refuses nothing more. The message says "the event hash of this version", so it accuses nobody.
- **No false alarm here.** A read-only count on 2027-01-01 over the state directory of this PC found no such key in 49,470 journal lines and 934 manifests. Five lines have an event type that this version does not know. They are refused today and are not counted.
- **One function for both records**, `uncoveredKeys` in src/state/store.ts. It compares the stored JSON with the parsed record. src/index.ts exports the whole module, so tests/surface/public-surface.txt gets one line.
- **No guide text.** docs/OPERATIONS.md names the finding codes, and docs/ARCHITECTURE.md says that `verify` detects altered events. Both stay true, and no code is new.
- **The tests go into an existing file.** A new test file would move other files to another CI shard (issue 1804).

## Notes for the lane
- Draft: `tests.patch` and `source.patch` beside this card in `_local/orch-2027-01-01/cards-D42/T0-AUDIT-ADDED-KEY/`, 88 lines. Read it as your own work. Commit the tests first and show that they fail (on Windows three tests fail without the source). Nobody reviewed it.
- The change touches src/state/journal.ts and src/state/store.ts, which the skill `verify-card-run-writes` covers. Run it before the ship.
- Changed by decision D51 of 2027-01-01, under the owner's delegation of 2027-01-01T19:25Z, after three R3 blocks: the message named every path in full, so one large added record made `verify` throw. It now has a limit of 20 paths and of 200 characters for each. Each record with an added key is still refused.
