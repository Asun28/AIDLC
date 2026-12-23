---
id: T0-LOCK-RELEASE-RETRY
title: "A lock release that Windows refuses while another process holds the lock file open is repeated for up to 2 s, so a short hold no longer leaves a lock that refuses every later write of its record (issue 1520)"
status: todo
branch: T0-LOCK-RELEASE-RETRY
worktree: D:\wt\AIDLC\T0-LOCK-RELEASE-RETRY
allow_paths:
  - src/state/store.ts
  - tests/infra/store-rename-retry.test.ts
  - changelog.d/T0-LOCK-RELEASE-RETRY.md
  - specs/tasks/T0-LOCK-RELEASE-RETRY.md
dod_command: npm run typecheck && node --test tests/infra/store-rename-retry.test.ts tests/infra/update-json.test.ts tests/infra/journal-lock.test.ts tests/infra/lease.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the release of `withLock` reads or removes its lock and gets `EPERM`, `EACCES` or `EBUSY`, THEN it shall repeat both steps with the waits and the bound of the rename of a state write.
  - R2. Each try shall read the lock again and remove it only when it holds the text of this section.
  - R3. WHEN the other process closes the lock file before the last try, the release shall remove the lock, so the next section of that record takes it.
  - R4. IF the last try is refused or a try fails with another code, THEN the release shall leave the lock file and the result or the error of the section as they are.
  - R5. The rename of a state write shall keep its waits, its bound and its errors.
  - R6. `changelog.d/T0-LOCK-RELEASE-RETRY.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/infra/store-rename-retry.test.ts :: `acceptance 1: a lock file that another handle holds open is removed once the handle is closed` in `T0-LOCK-RELEASE-RETRY`. On Windows a real handle with no sharing refuses the read; elsewhere the read is refused by hand. The seam's wait closes the handle, so no test sleeps. [R1] [R3] [dod arm 2]"
  - "2. tests/infra/store-rename-retry.test.ts :: `acceptance 2`, one row for the read and one for the removal with each code. After 23 refusals the lock is removed. After 24 it stays with its own text, and the value or the thrown error of the section is the outcome. [R1] [R3] [R4] [dod arm 2]"
  - "3. tests/infra/store-rename-retry.test.ts :: `acceptance 3: each try reads the lock again`: a lock replaced before the last try, after refusals with all three codes, and a lock that is gone. [R1] [R2] [dod arm 2]"
  - "4. tests/infra/store-rename-retry.test.ts :: `acceptance 4: another error is not repeated, and each nested lock has its own bound`. [R1] [R3] [R4] [dod arm 2]"
  - "5. The other tests of the DoD pass with no line changed. The rename tests of T0-STORE-RENAME-RETRY pin R5. Acceptance 14 in tests/infra/update-json.test.ts has three refusals for good on the real clock, so it takes about 6 s more. [R4] [R5] [dod arm 2]"
  - "6. Attempt evidence: each mutant alone fails a test of 1 to 5: one try; the text read once before the tries; the text checked on the first two tries only; no check of the text; a refused read not repeated; each of the three codes dropped; another refusal code ends the retry; every error repeated; no wait; a bound of 1 s; one bound for all sections; the last refusal thrown; the error of the section returned. [R1] [R2] [R4] [R5]"
  - "7. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate (skill `verify-card-run-writes`). [R5]"
  - "8. reviewer-verified against the diff: the text of R6; no added comment line of `src/` holds a card, requirement or acceptance id. [R6]"
depends_on: [T0-LOCK-SHORT-WRITE]
budget: 110
tdd: true
sweep: "`git grep -n 'renameRetrying\\|unlinkSync(' -- src/state/store.ts` after T0-LOCK-SHORT-WRITE: the rename of `atomicWriteText` and the release of `withLock` use the one helper. The removal of a cut lock names the file when it fails (CREATE_CLEANUP_FAILED), and the removals of a temporary file refuse no later write. Pins of a failed release in all of `tests/` and `specs/tasks/`: T1-STORE-CAS-2 R8 and acceptance 14 and T0-STORE-LOCK-SECTION R4 and acceptance 11, which R4 keeps for the last try."
forbid:
  - network
  - "a second retry mechanism, or other waits than those of T0-STORE-RENAME-RETRY"
  - "the removal of a lock that does not hold the text of this section, except in the window between the read and the removal that the ruling of 2026-09-27 accepted (T1-STORE-CAS-2, acceptance 13)"
non_goals:
  - "a message for a lock that stays after the last try (`## A lock that stays`)"
  - "a repeat of the removal in the failed create of T0-LOCK-SHORT-WRITE, whose error names the file"
  - "a shorter bound for a hook (`## Bounds`)"
  - "a system clock that moves back during the waits: they grow by that step, as they do for the rename and for the wait on a held lock"
  - "a guide text: T0-REVIEW-FIXES-DOCS R21 adds it"
diagnosis:
  root_cause: "The release calls `unlinkSync` once and ignores its error. Windows refuses that call while another process holds the file open without delete sharing."
  repro: "Issue 1520: a PowerShell process opened the lock file with read and write sharing for 1.5 s. The lock stayed, and the next writes of the same and of a new process got `LOCKED`. With this change both writes land."
  same_class: "The rename of a state write (issue 619) has the retry since T0-STORE-RENAME-RETRY."
doc_sync: "The Sync commit line of `.claude/skills/verify-card-run-writes/SKILL.md` moves to the merge commit: outcome in sync, since the change adds, moves and removes no write of a card run and no journal append."
---

# T0-LOCK-RELEASE-RETRY

Issue: 1520

## Deliverable
A lock release succeeds when the other process closes the lock file before the last try (`## Bounds`), and the next write of that record lands.

## Bounds
Every added time here is a sum of requested waits. The time to take a lock, to run the calls and to be scheduled comes on top.
- One release: at most 24 tries and 1,955 ms. The next try comes only when its wait would end within 2 s of the first try, so slow file calls leave fewer tries. A handle that closes after the last try comes too late, for example at 1,980 ms when the calls take no time.
- Each error with one of the three codes counts, so a permission that refuses the removal for good costs the same 1,955 ms.
- Nested sections release one after the other, and each has its own bound. The deepest nesting found in the code is 4 (`card takeover`: goal lease, card run, card lease, journal), so 7.8 s. A goal intake holds the intake lock over 4 other sections, so 7.8 s before its own release. A writer that waits for an outer lock can get `LOCKED` after its 2 s, as with the rename.
- Example of a command: `card next` that ships and merges took 20 sections in a test run, so 39.1 s when each release succeeds only on its last try. A new verdict or a full review pool adds sections. One process that holds one file once costs at most 2 s.
- Hook events: the heartbeat renews each due card lease of the session in one section. This card adds at most 1,955 ms for each due lease to the 1,955 ms of its rename today. `UserPromptSubmit` has a limit of 30 s, and `PreToolUse` has the default limit of 600 s. When the marker rename and each step succeed only on their last try, 8 due leases wait 33,235 ms; today 15 wait 31,280 ms. The other time comes on top, so fewer leases can reach the limit. A marker rename that is refused for good ends the event's scan, so no lease is renewed.
- A hook that the host cancels at its limit can leave the lock that it holds at that moment. Without the repeat, a refused release leaves its lock at once.

## A lock that stays
The release prints nothing after the last try, as before. The store prints nothing today, and the heartbeat must print nothing (T0-CARD-LEASE-HEARTBEAT-2 R2). A line on stderr of a `PreToolUse` hook that exits 2 would become part of its block reason. The next command that needs the lock is refused: with `LOCKED` when it can read the lock file, else with the error of that read. Once the process that left the lock has ended, `LOCKED` names the lock file, the process and when to delete the file. `aidlc doctor` lists the file in the directories that it reads. A line that only the CLI prints would be another card.

## RED
With the store of T0-LOCK-SHORT-WRITE the nine tests of acceptance 1 to 4 fail: the release makes one try and no wait.

## Order
After T0-LOCK-SHORT-WRITE, which changes the same two files. `T0-REVIEW-FIXES-DOCS` records this change in `docs/OPERATIONS.md` after this card has merged.

## Attempt evidence
Code commit a7922ce7, on Windows. RED ran at 6754066e with the store of main: each of the nine added tests fails on its assertion. R3 decision 1 found that the release removed a lock whose text differs only in white space. The case is in `acceptance 3`: RED at 7d30ada0, and a7922ce7 compares the whole text. A repro of the finding showed that `acceptance 3` failed when it ran alone: the first `rmSync` of a process keeps the patched `unlinkSync`. It now moves the lock away with `renameSync`, and each of the nine tests passes alone and in the whole file.

| Item | Proof | Result |
|---|---|---|
| 1 | tests/infra/store-rename-retry.test.ts, `acceptance 1`, with a real handle | RED: no wait, one try and the lock stays; passes at a7922ce7 |
| 2 | the same file, `acceptance 2`, six rows | RED: no wait and one try; passes at a7922ce7 |
| 3 | the same file, `acceptance 3` | RED: no wait and one try, and at 7d30ada0 the lock with one more line feed is removed; passes at a7922ce7 |
| 4 | the same file, `acceptance 4` | RED: the nested part makes no wait; passes at a7922ce7 |
| 5 | `dod_command` | exit 0: 114 passed, 0 failed; the typecheck step 484 passed. No line of an existing test changed; the `FsName` type and an import of the first file name one more function each |
| 6 | each mutant alone on a copy, with tests/infra/store-rename-retry.test.ts | the control passes; 16 of 16 mutants, the 15 of item 6 and one more, fail a test (table below) |
| 7 | `node --test tests/scenarios/fault-points.test.ts` | 51 passed, 0 failed |
| 8 | scripts/card-id-comment-ci.ts at e7a5be07 and a7922ce7, the two commits that change `src/` | exit 0, no reference; the changelog file holds one line |

| Mutant | Failing tests |
|---|---|
| one try | acceptance 1 to 4 |
| the text read once before the tries | acceptance 1 to 4 |
| the text checked on the first two tries only | acceptance 1 to 4 |
| the text compared without its white space | acceptance 3 |
| no check of the text | acceptance 1 to 4 |
| a refused read not repeated | acceptance 1, and 2 for the read |
| `EPERM`, `EACCES` or `EBUSY` dropped (three mutants) | the rename tests of the code, acceptance 2 of the code, and 3 |
| another refusal code ends the retry | acceptance 3 and others |
| every error repeated | acceptance 3 and 4, and the rename tests of other errors |
| no wait | the rename tests and acceptance 1 to 4 |
| a bound of 1 s | the rename tests and acceptance 2, 3 and 4 |
| one bound for all sections | acceptance 4 |
| the last refusal thrown | acceptance 2, 3 and 4 |
| the error of the section returned | acceptance 2 |

No guard is `equivalent`. Issue 1520 replayed with a PowerShell process that holds the lock with read and write sharing for 1.5 s: on main the lock stays and the next section gets `LOCKED`; at a7922ce7 the lock is removed and the next section runs.
