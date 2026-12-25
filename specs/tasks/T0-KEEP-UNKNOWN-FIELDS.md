---
id: T0-KEEP-UNKNOWN-FIELDS
title: "A rewrite through `updateJson` keeps the top-level fields that a later version of aidlc added to the record (issue 1559)"
status: todo
branch: T0-KEEP-UNKNOWN-FIELDS
worktree: D:\wt\AIDLC\T0-KEEP-UNKNOWN-FIELDS
allow_paths:
  - src/state/store.ts
  - src/audit/manifest.ts
  - src/delivery/web.ts
  - tests/infra/unknown-keys.test.ts
  - changelog.d/T0-KEEP-UNKNOWN-FIELDS.md
  - specs/tasks/T0-KEEP-UNKNOWN-FIELDS.md
dod_command: npm run typecheck && node --test tests/infra/unknown-keys.test.ts tests/infra/update-json.test.ts tests/infra/store.test.ts tests/infra/goal-store.test.ts tests/infra/web-cache.test.ts tests/scenarios/seal-binding.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `updateJson` itself reads and writes a record, and the stored, the parsed and the changed record are objects, it shall also write each top-level field that the stored record has and the parsed one lacks, with its stored value.
  - R2. WHERE a field is in the parsed record and not in the record that `change` returns, `updateJson` shall not write it.
  - R3. `readJson` shall return, and `updateJson` shall pass to `change`, the record as the schema parses it. `updateJson` shall return what it returned on 02333469, without an unknown field.
  - R4. WHERE `dropUnknown` is true, or one of the three records of R1 is a string or a list, `updateJson` shall write only the record that `change` returns.
  - R5. `EvidenceStore.seal`, and the section of `recordLock` that takes the lock, shall pass `dropUnknown: true`.
  - R6. The comments of `updateJson` and `EvidenceStore.seal` shall state these rules.
  - R7. `changelog.d/T0-KEEP-UNKNOWN-FIELDS.md` shall hold one line that states the deliverable and what a seal writes.
acceptance:
  - "1. tests/infra/unknown-keys.test.ts :: `T0-KEEP-UNKNOWN-FIELDS acceptance 1`: a record with two unknown fields, one of them null, keeps both through `updateJson`, while a known field that the change leaves out is gone. The result of `readJson`, the parameter of the change and the result of `updateJson` hold no unknown field. A stored string, a stored list, a string that parses to an object and an object that the change replaces by a list are written as the change returns them. A stored goal and a stored card run keep both fields through `GoalStore`. [R1] [R2] [R3] [R4] [dod arm 2]"
  - "2. Same file :: `T0-KEEP-UNKNOWN-FIELDS acceptance 2`: a retain keeps such a field of the manifest. After a seal, the digest over the whole stored record without `seal` is the seal. [R1] [R4] [R5] [dod arm 2]"
  - "3. Same file :: `T0-KEEP-UNKNOWN-FIELDS acceptance 3`: the record of an ended holder has two unknown fields, and the new holder writes `nonce`, `pid` and `pidStart` alone. [R4] [R5] [dod arm 2]"
  - "4. The other tests of the DoD pass with no line changed. [R3] [dod arm 2]"
  - "5. Attempt evidence: each mutant alone fails a test: unknown fields not kept; a removed known field kept; an unknown null dropped; an unknown field that wins over the change; the indexes of a list kept; the characters of a string kept; fields written into a list; unknown fields passed to the change; unknown fields in the result of `readJson`; `dropUnknown` not read; the seal without it; the web lock without it. [R1] [R2] [R3] [R4] [R5]"
  - "6. Attempt evidence: tests/scenarios/fault-points.test.ts passes once on the candidate, as the skill `verify-card-run-writes` asks for a change of src/state/store.ts. [R1]"
  - "7. reviewer-verified against the diff: the texts of R6 and R7. [R6] [R7]"
depends_on: []
budget: 110
tdd: true
sweep: "On 02333469 `git grep -n -E 'updateJson\\(|atomicWriteJson\\(' -- src` finds each writer. Every rewrite of a goal, card run, operation, orch ledger, manifest or web record goes through `updateJson`; `OperationLedger` creates a record directly. Releases, review requests and review pools do not go through it. Leases do, with their own `read` and `write`."
forbid:
  - network
non_goals:
  - "releases, review requests and review pools: their writers call `atomicWriteJson` and still drop such a field. No card now; a card that adds a top-level field to one of these records also keeps unknown fields there"
  - "leases: `LeaseStore` gives `updateJson` its own `read` and `write`"
  - "an unknown key inside a nested object, and a field named `__proto__`, which `sortKeys` drops from every record: a change there changes digests of the journal"
  - "a refusal of `aidlc audit seal` for a manifest with an unknown field: it deletes the field, as before. A refusal changes docs/OPERATIONS.md and docs/ARCHITECTURE.md. No card now; a card that adds a top-level field to the manifest also keeps unknown fields there"
  - "a version number for each record"
  - "a record whose schema is strict (`PinRecord`): it is refused with `SCHEMA_VIOLATION`, and nothing is written, as before"
diagnosis:
  root_cause: "`readJson` returns the record as its zod schema parses it, without the keys that the schema does not know, and `updateJson` writes that record back."
  repro: "Add a field to a stored goal and save the goal with `GoalStore.saveGoal`: the field is gone, with no message."
  same_class: "The sweep; the writers that this card leaves are in `non_goals`."
doc_sync: "none: no command gives another result or message, and no sentence of docs/ARCHITECTURE.md or docs/OPERATIONS.md becomes wrong."
---

# T0-KEEP-UNKNOWN-FIELDS

Issue: 1559

## Deliverable
A session on an older version of aidlc does not delete the top-level fields of a newer one when it rewrites a goal, card run, operation, orch ledger, evidence manifest or web session record. A seal of the manifest is the exception.

## Decisions
- Option A of the issue, with two exceptions that its trial does not have.
- A seal writes only what its digest covers. The digest covers the parsed record. With a carried field in the file, a later version, which knows the field, computes another digest and reports `MANIFEST_SEAL`.
- A new holder of a web record lock is a new record, so it takes no field of the ended holder.
- `updateJson` parses the file once and finds the unknown fields in the same read.

## Limits
- A carried field keeps its value. If a later version derives it from a known field that the older one changed, the two can disagree.
- A field that a later version removed stays in the record. It does no harm while no schema uses its name.

## Contract change
None for a command. `updateJson`, which the package exports, keeps a field that its schema does not know. A caller that does not want it passes `dropUnknown: true`.

## RED
Acceptance 1 and 2 fail on the base, because the fields are gone after the rewrite. Acceptance 3 passes there: it guards the exception.

## Order
- No file is shared with T0-HOOK-NESTED-COMMANDS, T0-REVIEWER-ENV-NAMES, T0-AUDIT-LOST-RECORDS, T0-UNUSED-WAIT-EDGES or T0-DEFAULT-SESSION-RACE.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test --test-name-pattern "acceptance 1" tests/infra/unknown-keys.test.ts` | Failed on 335d8308 with this test (71af4b20), because both fields were gone. Passes on the candidate. |
| 2 | `node --test --test-name-pattern "acceptance 2" tests/infra/unknown-keys.test.ts` | Failed on 335d8308 with this test, because `added` was gone after the retain. Passes on the candidate. |
| 3 | `node --test --test-name-pattern "acceptance 3" tests/infra/unknown-keys.test.ts` | Passes on the base and on the candidate, as the section RED says. |
| 4 | The other six test files of `dod_command` | Pass. `git diff --stat origin/main -- tests` lists only `tests/infra/unknown-keys.test.ts`. |
| 5 | Each mutant alone, on its own copy of `src/` and `tests/`, with `tests/infra/unknown-keys.test.ts` | The unchanged copy passes. Each of the 15 mutants fails a test; the list follows. |
| 6 | `node --test tests/scenarios/fault-points.test.ts` at fccd6497 | Exit 0: 51 tests, 51 pass. The later commits change no file under `src/`. |
| 7 | The comments of `updateJson` and `EvidenceStore.seal`, and `changelog.d/T0-KEEP-UNKNOWN-FIELDS.md` | For the reviewer. |

Mutants, with the acceptance tests that fail:
- unknown fields not kept: 1, 2
- a removed known field kept: 1
- an unknown null dropped: 1
- an unknown field that wins over the change: 1
- the whole stored record that wins over the change: 1, 2, 3
- the indexes of a list kept (`!Array.isArray` removed): 1
- the characters of a string kept: 1
- the check that the parsed record is an object removed: 1
- `v !== null` removed: 1
- fields written into a list: 1
- unknown fields passed to the change: 1
- unknown fields in the result of `readJson`: 1
- `dropUnknown` not read: 2, 3
- the seal without it: 2
- the web lock without it: 3
