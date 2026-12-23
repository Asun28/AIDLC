---
id: T0-LOCK-SHORT-WRITE
title: "A cut or failed write of a lock text runs no section, and its lock file is removed or named in the error, so it does not refuse every later command (issue 1516)"
status: todo
branch: T0-LOCK-SHORT-WRITE
worktree: D:\wt\AIDLC\T0-LOCK-SHORT-WRITE
allow_paths:
  - src/state/store.ts
  - src/review/bench.ts
  - tests/infra/store-rename-retry.test.ts
  - tests/infra/update-json.test.ts
  - changelog.d/T0-LOCK-SHORT-WRITE.md
  - specs/tasks/T0-LOCK-SHORT-WRITE.md
dod_command: npm run typecheck && node --test tests/infra/store-rename-retry.test.ts tests/infra/update-json.test.ts tests/infra/store.test.ts tests/surface/review-bench-export.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the write of `createExclusive` throws or stores a number of bytes other than the UTF-8 length of its text, THEN it shall try to remove the file that it created, and throw.
  - R2. The error of R1 shall be the error of the write, also when the `close` then fails, or for another byte count a `StoreError` with the code `SHORT_WRITE`, the file and both byte counts.
  - R3. IF the file may stay after that attempt, THEN the error shall instead be a `StoreError` with the code `CREATE_CLEANUP_FAILED`, the file, both messages and the condition for its deletion by hand.
  - R4. IF the file at the path has another `dev` or `ino` than the open file, or that `ino` is 0, THEN `createExclusive` shall leave the file at the path in place, and R3 applies.
  - R5. WHEN R1 applies to the lock of `withLock`, the section shall not run, and after the removal the next `withLock` of that record shall take the lock.
  - R6. A whole write, a path that exists, and a `close` that fails after a whole write shall keep their present outcome.
  - R7. `changelog.d/T0-LOCK-SHORT-WRITE.md` shall hold one line that states the deliverable.
  - R8. An `ENOENT` of the `lstat` or the `unlink` of the path shall count as a file that is gone, so R2 applies. An `ENOENT` of the `fstat` of the open file does not, so R3 applies.
acceptance:
  - "1. tests/infra/store-rename-retry.test.ts :: `T0-LOCK-SHORT-WRITE acceptance 1` (0, 5 and 30 bytes stored; a write that throws after 5 bytes, also with a failed `close`; an empty file and the lock of another writer in place of the cut one, also with an `ino` of 0 and with an equal `ino` on another device; a failed removal; an `ENOENT` of the `unlink` and one of the `fstat`; a whole text that is not ASCII, with a failed `fsync`). Each row checks `instanceof StoreError`, `code`, `file` and the whole message with both byte counts. [R1] [R2] [R3] [R4] [R5] [R6] [R8] [dod arm 2]"
  - "2. tests/infra/update-json.test.ts, row `EPERM of write`: one assertion changes. It required that the empty lock file stays, which T0-LOCK-EPERM-RETRY kept as a non-goal (`today's behaviour`, its R3 and R4); R1 replaces that contract for a failed write. The new assertions require that the file is absent and that the next update lands with no removal by the test. The other assertions of the row and the row `EPERM of close` stay. [R1] [R5] [R6] [dod arm 2]"
  - "3. The other tests of the DoD pass with no line changed. [R6] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 or 2: no count check; the length in UTF-16 code units; only an empty write refused; no removal; a removal with no identity check; no `ino` comparison; no `dev` comparison; an `ino` of 0 accepted; an `ENOENT` of the `fstat` read as a file that is gone; an `ENOENT` of the path reported; a plain `Error` with the same message; another `file` in the error; the byte counts swapped; no `fsync` after a whole write; the error of the `close` thrown; a failed removal not reported; the error of the write not named beside it. [R1] [R2] [R3] [R4] [R6] [R8]"
  - "5. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate (skill `verify-card-run-writes`). [R6]"
  - "6. reviewer-verified against the diff: the text of R7; the comment of `createCase` in `src/review/bench.ts` no longer says that `create` removes nothing when its write fails; no added comment line of `src/` holds a card, requirement or acceptance id. [R1] [R7]"
depends_on: []
budget: 120
tdd: true
sweep: "`git grep -n 'createExclusive('` in `src/` on 6e24e4fe: `withLock`, `writeIncidentIntent`, `runMutants` and, as `create` with an empty text, `createCase`. All four get the check with no change of their own. `git grep -n 'writeSync('`: `atomicWriteText`, which has its check, `createExclusive` and the stderr line of `src/cli/main.ts`."
forbid:
  - network
  - "the removal of a lock file that this call did not create, except in the window that `## Removal window` states"
  - "a loop that writes the rest of the text: the write is refused, not repeated"
non_goals:
  - "an empty lock file that a process leaves when it ends between the create and the write: it stays and refuses, as before"
  - "the window between the identity check and the removal (`## Removal window`)"
  - "the error of a `close` that fails after a failed write: the error of the write is the cause and stands alone"
  - "the text of the `LOCKED` refusal of a lock that names no process or a cut pid"
  - "a guide text: T0-REVIEW-FIXES-DOCS R18 and R19 add it"
diagnosis:
  root_cause: "`createExclusive` ignored the byte count of `writeSync` and left its file after a failed write. The release of `withLock` removes only a lock that holds its whole text, so a cut lock stayed."
  same_class: "`atomicWriteText` has the check since T0-STORE-SHORT-WRITE, and the journal append removes its part since T0-JOURNAL-SHORT-APPEND."
doc_sync: "The Sync commit line of `.claude/skills/verify-card-run-writes/SKILL.md` moves to the merge commit: outcome in sync, since the change adds, moves and removes no write of a card run and no journal append. Its coverage record does not name `createExclusive` and stays."
---

# T0-LOCK-SHORT-WRITE

Issue: 1516

## Deliverable
A cut lock write no longer leaves an unnamed lock that refuses every later command: `SHORT_WRITE: short write, 5 of 52 bytes; check the free disk space (<lock file>)`, and the next command takes the lock.

## Removal window
A file that takes the path between the identity check and the removal is removed as well. That needs a person who deletes a live lock at that moment. The release of a lock has the same two steps, and the ruling of 2026-09-27 accepted them there (T1-STORE-CAS-2, acceptance 13). The release ruling is extended to failed-create cleanup, decided under the owner's delegation of 2026-12-22 with Codex on 2026-12-23.

Recovery: delete an incomplete lock file only when no aidlc command is running on that state directory. A cut process id can name another process.

## RED
On 20d6273d acceptance 1 fails at its first row: the update throws `LOCK_LOST: ... run the command again`, not `SHORT_WRITE`, and its cut lock then refuses each later update. Acceptance 2 fails with `the empty lock file this call created is removed`, actual `''`.

## Order
No open card shares a file with this one. `T0-REVIEW-FIXES-DOCS` records this change in `docs/OPERATIONS.md` after this card has merged.
