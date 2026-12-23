---
id: T0-STORE-SHORT-WRITE
title: "A state write that stores fewer bytes than its text has fails with `SHORT_WRITE` before the rename, so the earlier record stays (issue 1497)"
status: todo
branch: T0-STORE-SHORT-WRITE
worktree: D:\wt\AIDLC\T0-STORE-SHORT-WRITE
allow_paths:
  - src/state/store.ts
  - src/state/attempt-artifacts.ts
  - tests/infra/store-rename-retry.test.ts
  - changelog.d/T0-STORE-SHORT-WRITE.md
  - specs/tasks/T0-STORE-SHORT-WRITE.md
dod_command: npm run typecheck && node --test tests/infra/store-rename-retry.test.ts tests/infra/attempt-artifacts.test.ts tests/infra/update-json.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the write of `atomicWriteText` stores a number of bytes other than the UTF-8 length of its text, THEN it shall throw a `StoreError` with the code `SHORT_WRITE`, the file and both byte counts, and rename nothing.
  - R2. WHEN that error is thrown, the record at the final path shall keep its earlier bytes.
  - R3. WHEN that error is thrown, `atomicWriteText` shall try to remove the temporary file, as after any other failed write.
  - R4. A write of the whole text shall return its byte count and replace the record as before.
  - R5. `changelog.d/T0-STORE-SHORT-WRITE.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/infra/store-rename-retry.test.ts :: `T0-STORE-SHORT-WRITE acceptance 1` (a text of 9 characters and 14 bytes; writes of 0, 9, 13 and 14 bytes) [R1] [R2] [R3] [R4] [dod arm 2]"
  - "2. The other tests of the three `tests/infra` files of the DoD pass unchanged. Removed code: the length check of `writeAttemptArtifact`, which the check of R1 replaces; the short write row of `attempt-artifacts.test.ts` still passes. [R1] [R4] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails a test of 1 or 2: no check; the length in UTF-16 code units; only an empty write refused; a plain `Error`; the check after the rename; no removal of the temporary file. [R1] [R2] [R3] [R4]"
  - "4. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate (skill `verify-card-run-writes`). [R4]"
  - "5. reviewer-verified against the diff: the text of R5. [R5]"
depends_on: []
budget: 25
tdd: true
sweep: "`git grep -n 'writeSync('` in `src/` on 618a34da: `atomicWriteText`, `createExclusive` (a non-goal) and the stderr line of `src/cli/main.ts`."
forbid:
  - network
  - "a loop that writes the rest of the text: the write is refused, not repeated"
non_goals:
  - "`createExclusive`: it writes a lock file at its final path, so a refusal there could leave a partial lock file; the issue keeps it as an open point"
  - "the text of this change in `docs/OPERATIONS.md`: T0-REVIEW-FIXES-DOCS adds it"
diagnosis:
  root_cause: "`writeSync` can return fewer bytes than asked without an error, and `atomicWriteText` returned that count to callers of which only `writeAttemptArtifact` compared it."
  same_class: "`createExclusive`: see non_goals."
doc_sync: "The Sync commit line of `.claude/skills/verify-card-run-writes/SKILL.md` moves to the merge commit: outcome in sync, since a failed write still throws and changes nothing. docs/ARCHITECTURE.md already says that any other failure before the rename is thrown at once."
---

# T0-STORE-SHORT-WRITE

Issue: 1497

## Docs
`T0-REVIEW-FIXES-DOCS` records this change in `docs/OPERATIONS.md` after this card has merged, so that this card can run beside a card that changes that file.

## Deliverable
A short write no longer replaces a good record: `SHORT_WRITE: short write, 9 of 14 bytes, so the file was not replaced; check the free disk space (<file>)`.

## RED
On 618a34da acceptance 1 fails with `Missing expected exception: 0`: the cut write is renamed onto the record.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/infra/store-rename-retry.test.ts` | RED at a39b502e (`Missing expected exception: 0`), pass at 617c43c8 |
| 2 | The `dod_command` | The other tests of the three files are unchanged and pass, with the short write row of `attempt-artifacts.test.ts`; the length check of `writeAttemptArtifact` is removed |
| 3 | 8 mutants, each alone on a temporary copy, run against `store-rename-retry.test.ts` and `attempt-artifacts.test.ts` | Each fails a test; the unchanged copy passes; the table below names the item |
| 4 | `node --test tests/scenarios/fault-points.test.ts` at 617c43c8 | exit 0, 51 tests pass |
| 5 | The changelog line in the diff | For the reviewer |

| Mutant | Failing item |
|---|---|
| no check | 1, 2 |
| the length in UTF-16 code units | 1, 2 |
| only an empty write refused | 1, 2 |
| a write one byte short accepted | 1 |
| a plain `Error` | 1 |
| the check after the rename | 1 |
| no removal of the temporary file | 1, 2 |
| the error names the temporary file | 1 |
