---
id: T0-AUDIT-DAMAGED-RECORDS
title: "A record that is damaged or cannot be opened is reported as that: by the manifest reader, by two findings of `aidlc audit verify` and by `aidlc review repro --json`"
status: todo
branch: T0-AUDIT-DAMAGED-RECORDS
worktree: D:\wt\AIDLC\T0-AUDIT-DAMAGED-RECORDS
allow_paths:
  - src/audit/manifest.ts
  - src/audit/verifier.ts
  - src/cli/main.ts
  - tests/surface/manifest-read.test.ts
  - tests/scenarios/audit.test.ts
  - tests/scenarios/finding-repro.test.ts
  - changelog.d/T0-AUDIT-DAMAGED-RECORDS.md
  - specs/tasks/T0-AUDIT-DAMAGED-RECORDS.md
dod_command: npm run typecheck && node --test tests/surface/manifest-read.test.ts tests/scenarios/audit.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/manifest-lock.test.ts tests/surface/verifier.test.ts tests/surface/json-errors.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `EvidenceStore.read` and `load` shall take a manifest for absent only when the read of the file fails with `ENOENT`. Any other error of the read shall propagate.
  - R2. `OP_RECORD_MISSING` shall name the last status as it is when it is a text with a character, as `absent` when there is none or it is null, and as `no text` otherwise. No status shall end the audit with an error.
  - R3. `MANIFEST_MISSING` and `MANIFEST_ENTRY_MISSING` shall name a retained id that is an empty text as `""`.
  - R4. WHEN a damaged or locked state record stops `aidlc review repro`, the error shall leave the command as `aidlc next` leaves it, so that `--json` gives its class as `code` and its path as `file`. Any other refusal of the command shall keep the code `REFUSED` and its text.
  - R5. `changelog.d/T0-AUDIT-DAMAGED-RECORDS.md` shall state R1 to R4.
acceptance:
  - "1. tests/surface/manifest-read.test.ts :: `T0-AUDIT-DAMAGED-RECORDS acceptance 1`: the evidence folder of a goal is a link to itself. `read`, `load` and `aidlc audit verify` give the error, and the command prints no report. The test of an absent manifest in the same file passes unchanged. [R1] [dod arm 2]"
  - "2. tests/scenarios/audit.test.ts :: `T0-AUDIT-DAMAGED-RECORDS acceptance 2`: a status that is a number, an object, an object without a text value, an empty text, null and a word; an empty id beside another one, without a manifest and with one; a sealed manifest that lacks only the empty id, with its level. Each compares all findings. [R2] [R3] [dod arm 2]"
  - "3. tests/scenarios/finding-repro.test.ts :: `T0-AUDIT-DAMAGED-RECORDS acceptance 3`: a damaged goal record gives `MALFORMED_JSON` and the file, and an unknown finding gives `REFUSED` without a file. Each compares the text without `--json` with the message. [R4] [dod arm 2]"
  - "4. The other tests of the DoD files pass with no line changed. [R1] [R2] [R3] [R4] [dod arm 2]"
  - "5. Attempt evidence: each of the 8 mutants of `mut62.mjs` in the draft folder alone fails a test of the DoD. [R1] [R2] [R3] [R4]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R5. [R5] [dod arm 2]"
depends_on: [T0-AUDIT-LOST-RECORDS, T0-CLI-JSON-ERRORS]
budget: 95
tdd: true
sweep: "`EvidenceStore.read` is the only reader of a manifest outside `updateJson`, which reports a failed read itself. Of the event data, the findings print the operation id and the retained id, both checked to be texts, the merge digests, checked too, the facts of a merge, read with their schema, and the last status of R2. `status`, `board --watch` and `bounds` also turn a damaged record into a refusal, on purpose: their text gives only the class, because it may not quote a record. They stay."
forbid:
  - "a change of a finding's code or severity, or of the audit level, except that a manifest that lacks only a retained id that is an empty text now gives `MANIFEST_ENTRY_MISSING`, with its effect on the level"
  - "a change of the wait of `aidlc audit verify`"
non_goals:
  - "the waits of `aidlc audit verify` for `MANIFEST_ENTRY_MISSING` and for two locks: they change a sentence of docs/OPERATIONS.md"
  - "`aidlc audit verify --goal _host`, which audits the journal of the host"
  - "the refusals of `status`, `board --watch` and `bounds` for a damaged record"
  - "a system error with a path in the error line of `--json`: T0-SMALL-ISSUES-1618-1620"
doc_sync: "none: docs/OPERATIONS.md, Lost records, says when `OP_RECORD_MISSING`, `MANIFEST_MISSING` and `MANIFEST_ENTRY_MISSING` come, and Errors of the CLI says that `file` names the damaged or locked state file. Both stay true."
---

# T0-AUDIT-DAMAGED-RECORDS

## Deliverable
Four small reports of a second review of merged pull requests 1601, 1603, 1609 and 1619.

## RED
On the base acceptance 1 fails at `read`, which gives undefined; acceptance 2 at the status 7; acceptance 3 at the code of the damaged record.

## PR text
State R1 to R4 in the words of this card. No issue belongs to it.

## Attempt evidence
RED commit d746e4fd holds the tests alone. The three new tests fail there on an assertion.
R3 decision 1 blocked on two findings. F1: a short write left the repro as `SHORT_WRITE`. Acceptance 3 now has a short write and a locked record, and the short write failed before the repair. F2: the changelog line now states all of R1 to R4.
R3 decision 2 blocked on F3: a sealed manifest that lacks only the empty id changes the audit level. The owner amended the card to allow it. Acceptance 2 now holds that case, and the changelog line states it.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/manifest-read.test.ts`, `T0-AUDIT-DAMAGED-RECORDS acceptance 1` | RED: `Missing expected exception` at `read`. Now it passes |
| 2 | `tests/scenarios/audit.test.ts`, `T0-AUDIT-DAMAGED-RECORDS acceptance 2` | RED: the finding prints `7`. The sealed manifest that lacks only the empty id gives `traceable` and the finding. Without the source change (mutant 6) it gives `independently-verified` and no finding, and the case fails. Now it passes |
| 3 | `tests/scenarios/finding-repro.test.ts`, `T0-AUDIT-DAMAGED-RECORDS acceptance 3` | RED: `REFUSED` without a file for the damaged goal record. Before the repair of F1: `SHORT_WRITE` with a file. Now it passes |
| 4 | `dod_command` | 69 tests pass, 0 fail. No test that was there before has a changed line |
| 5 | `mut62.mjs`, each mutant alone on a copy, with the three changed test files | The control passes. 8 of 8 mutants fail a test, listed below. Mutants 7 and 8 name the repaired source line. Mutants 9 to 11 are new, one for each part of the repaired condition, and each fails a test |
| 6 | `tests/surface/changelog-fragments.test.ts` | It passes. The diff holds the text of R5 |

Guard sweep, one row per mutant:

| Mutant | Test that fails |
|---|---|
| 1. Each error of the read is an absent manifest | acceptance 1, and `a read failure after the existence test propagates unchanged` |
| 2. An absent manifest is an error | acceptance 2, and ten earlier tests of an absent manifest |
| 3. A status `null` is not `absent` | acceptance 2 |
| 4. A status that is no text is printed | acceptance 2 |
| 5. An empty status is printed | acceptance 2 |
| 6. An empty id is printed as it is | acceptance 2 |
| 7. A damaged record is a refusal | acceptance 3 |
| 8. Each error leaves the repro | acceptance 3 |
| 9. Each `StoreError` leaves the repro | acceptance 3 |
| 10. A locked record is a refusal | acceptance 3 |
| 11. A record that fails its read is a refusal | acceptance 3 |
