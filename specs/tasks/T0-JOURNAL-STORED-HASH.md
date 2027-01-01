---
id: T0-JOURNAL-STORED-HASH
title: "A journal event is hashed as its line stores it, so an append of a date keeps the chain valid"
status: merged
branch: T0-JOURNAL-STORED-HASH
worktree: D:\wt\AIDLC\T0-JOURNAL-STORED-HASH
allow_paths:
  - src/state/journal.ts
  - tests/infra/journal.test.ts
  - changelog.d/T0-JOURNAL-STORED-HASH.md
  - specs/tasks/T0-JOURNAL-STORED-HASH.md
dod_command: npm run typecheck && node --test tests/infra/journal.test.ts tests/infra/lock-order.test.ts tests/scenarios/seal-binding.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The hash that `Journal.append` writes shall be the hash of the stored event, which is the event without `hash` after `JSON.stringify`, `JSON.parse` and the `JournalEvent` schema, as `verify` reads it from the line.
  - R2. `Journal.append` shall return the event that `readAll` gives for its line.
  - R3. WHEN the input of an append holds only JSON values and keys of the schema, the appended line shall have the same bytes as before this card.
  - R4. WHEN `JSON.stringify` throws on the input or the schema refuses the stored event, the append shall throw, write nothing and leave no lock.
acceptance:
  - 1. tests/infra/journal.test.ts :: acceptance 1 - an append of a Date, a nested Date, a URL, a Buffer and an actor with a key outside the schema verifies, and so does the next append [R1] [R2] [dod arm 2]
  - 2. tests/infra/journal.test.ts :: acceptance 2 - a plain event keeps the line that main wrote, compared with a literal [R3] [dod arm 2]
  - 3. tests/infra/journal.test.ts :: acceptance 3 - a BigInt and a cycle throw, and the file and the lock are as before [R4] [dod arm 2]
  - 4. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the fragment states the deliverable in one line. [R1] [dod arm 2]
depends_on: [T0-JOURNAL-SEAL-SNAPSHOT]
budget: 60
tdd: true
diagnosis:
  root_cause: "`section` in `src/state/journal.ts` hashes `canonicalJson(body)` before the values become JSON. `canonicalJson` reads the own keys of an object and ignores `toJSON`, so a date hashes as `{}` and is stored as a string. An actor key that the schema drops is hashed and not stored."
  same_class: "`seal` converts its input to stored values first and is not affected. `src/audit/manifest.ts` hashes a manifest with `canonicalJson` too; its schema holds strings for times, and this card does not change it."
forbid:
  - a change of `canonicalJson`, of `verify` or of the `JournalEvent` schema
non_goals:
  - A journal that already holds such an event is not repaired; `verify` still reports it.
  - A value that JSON cannot hold, such as a Map or NaN, is stored as `JSON.stringify` writes it, as today.
  - Which keys a hash covers does not change.
  - The checks of `seal` stay as they are.
---

# T0-JOURNAL-STORED-HASH

## Deliverable
`Journal.append` never writes an event that `Journal.verify` refuses. On main 044c9c7b an append with `data: { at: new Date(0) }` succeeds, and `verify` then reports `event hash mismatch (altered content)`. The journal is append-only, so the report stays for good.

`Journal` is part of the package's exports (`src/index.ts`). No call in `src/` was found that passes such a value today, so the defect reaches callers of the library and later code.

## Decisions
Decision D9 of 2027-01-01, under the owner's delegation of 2027-01-01T01:33Z. The defect was found in the run of T0-JOURNAL-SEAL-SNAPSHOT and has no issue.

- The append converts and accepts. A refusal of dates was not chosen: `JSON.stringify` already gives them one stored form.
- The repair is in `section`, where the event is made, not in `canonicalJson`: the manifest seal uses that function too.
- `docs/ARCHITECTURE.md` does not change. Its sentence on the event hash stays true.
- `.claude/skills/verify-card-run-writes` names `Journal.append`, so the lane runs that skill before SHIP, as the skill asks.
