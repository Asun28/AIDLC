---
id: T0-MUTANT-MARKER-FIRST-WRITE
title: "A mutant sweep whose first marker write fails removes its marker, so that it refuses no later command, or names it in the error, and `--restore` says when a marker that it cannot read may be deleted (issue 1522)"
status: todo
branch: T0-MUTANT-MARKER-FIRST-WRITE
worktree: D:\wt\AIDLC\T0-MUTANT-MARKER-FIRST-WRITE
allow_paths:
  - src/state/store.ts
  - src/review/mutants.ts
  - tests/surface/mutants.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-MUTANT-MARKER-FIRST-WRITE.md
  - specs/tasks/T0-MUTANT-MARKER-FIRST-WRITE.md
dod_command: npm run typecheck && node --test tests/surface/mutants.test.ts tests/infra/store-rename-retry.test.ts tests/infra/store.test.ts tests/infra/update-json.test.ts tests/surface/incident.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the first write of the marker throws or is cut, THEN the sweep shall remove the marker that it created and throw the error of that write, unless R2 applies.
  - R2. IF the marker of R1 may stay, THEN the error shall be `CREATE_CLEANUP_FAILED` with the marker, both messages and the condition for its deletion by hand.
  - R3. IF the read, the parse or the schema check of the marker fails in `--restore`, THEN it shall keep the marker and each source file, and its error shall name the cause, the marker and the condition for a deletion by hand.
  - R4. The create, the removal and the error text of a lock, and a failed write of an incident intent file, shall stay as they are.
  - R5. `docs/OPERATIONS.md` shall state R1 to R3. It shall also state that an append that removes the part it left is recovered like any failed append, and which parts can stay.
  - R6. `changelog.d/T0-MUTANT-MARKER-FIRST-WRITE.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/surface/mutants.test.ts :: `T0-MUTANT-MARKER-FIRST-WRITE acceptance 1`, one test for a write that throws after 10 bytes and one for a cut write. Each checks the message, that no marker and no report stay, and that the next sweep runs. [R1] [dod arm 2]"
  - "2. tests/surface/mutants.test.ts :: `T0-MUTANT-MARKER-FIRST-WRITE acceptance 2` (a removal that is refused: the whole message, and the marker with its 10 bytes). [R2] [dod arm 2]"
  - "3. tests/surface/mutants.test.ts :: `T0-MUTANT-MARKER-FIRST-WRITE acceptance 3` (an empty marker, a cut first text, a cut marker of an applied mutant, a marker that fails its schema and a marker whose read fails: the message, and the marker and the mutated file unchanged). [R3] [dod arm 2]"
  - "4. The other tests of the DoD pass with no line changed. Acceptance 1 and 7 of T0-LOCK-SHORT-WRITE in tests/infra/store-rename-retry.test.ts and `an exclusive create whose write fails leaves the new name taken` in tests/surface/incident.test.ts pin R4. [R4] [dod arm 2]"
  - "5. Attempt evidence: each mutant alone fails a test of 1 to 4: no removal asked for the marker; the condition of a lock in the marker error, and that of the marker in the lock error; one condition for every file; the removal of every cut file; the removal of none; no removal asked for a lock; `--restore` that passes the read error on alone, that deletes the marker, that names the condition only for a file that is not JSON or only for a file that it can read, and that drops the read error. [R1] [R2] [R3] [R4]"
  - "6. Attempt evidence: `aidlc card mutants`, the next sweep, `aidlc card attempt` and `--restore` run through the CLI on a temporary state directory, with the first marker write failing. Before the change the last three are refused. With it the next sweep and the attempt run, and `--restore` has nothing to restore. [R1]"
  - "7. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate (skill `verify-card-run-writes`). [R4]"
  - "8. reviewer-verified against the diff: the texts of R5 and R6. [R5] [R6]"
depends_on: []
budget: 100
tdd: true
sweep: "`git grep -nE 'createExclusive\\(|createWhole\\(|create\\(' -- src` on 2d9982b0: `withLock`, `writeIncidentIntent`, `runMutants` and, with an empty text, `createCase` of `src/review/bench.ts`. Only `withLock` and `runMutants` pass a condition. `git grep -n 'Not covered: an append'`: docs/OPERATIONS.md:426 only. The marker sentences of T0-LOCK-SHORT-WRITE stand in docs/OPERATIONS.md:432 only."
forbid:
  - network
  - "the deletion by `--restore` of a marker whose read, parse or schema check fails"
non_goals:
  - "an incomplete incident intent file: it stays, as T0-INCIDENT-INTENT-LEDGER R4 requires and issue 1522 recommends"
  - "a process that ends between the create and the write: its empty marker stays, and R3 says what to do"
  - "the text of the refusal of a sweep or of `aidlc card attempt` while a file is at the marker path: it names `--restore`, and R3 answers there"
  - "a marker path that holds anything but a regular file with one name: `--restore` refuses it before the read, as before"
  - "the window between the identity check and the removal (`## Removal window`)"
  - "a change of the journal: docs/OPERATIONS.md:426 only gets the behaviour of T0-JOURNAL-SHORT-APPEND"
diagnosis:
  root_cause: "`runMutants` creates its marker through `createExclusive`, which leaves a file whose write failed. Only `withLock` asked for the removal."
  repro: "With a write fault at `node:fs`, the sweep ends with `ENOSPC` or `SHORT_WRITE` and leaves a marker of 0 or 10 bytes. The next sweep, `aidlc card attempt` and `--restore` then exit 1."
  same_class: "The lock file of `withLock` has the removal since T0-LOCK-SHORT-WRITE."
doc_sync: "The Sync commit line of `.claude/skills/verify-card-run-writes/SKILL.md` moves to the merge commit: outcome in sync, since the change adds, moves and removes no write of a card run and no journal append."
---

# T0-MUTANT-MARKER-FIRST-WRITE

Issue: 1522

## Deliverable
After a first marker write that fails, the sweep removes its marker. When that removal succeeds, the marker refuses neither the next sweep nor the next `aidlc card attempt`. When it fails, the error names the marker.

## Contract change
T0-LOCK-SHORT-WRITE R10 keeps every cut file that is not a lock. This card narrows R10: the marker is removed too. `createExclusive` takes the condition for a deletion by hand as an optional third argument, and a caller that gives it asks for the removal. The private `createWhole` goes, since `withLock` can now call `createExclusive`.

## Why `--restore` deletes no incomplete marker
Issue 1522 allows the deletion only when the failed first write is established. R1 removes the marker of a failed write in the process that knows it. A later process sees only bytes, and an empty file proves nothing. The error asks for a comparison with the swept commit and names no git command: `git status` hides a file marked `assume-unchanged`, and a DoD can commit a mutant. The condition asks for the bytes from before the sweep and not for the absence of a mutant: a process that ends inside a source write can leave a file that is neither.

## Removal window
The removal checks the identity of the file and then unlinks its path. A marker that a person deletes and another sweep creates between these two steps is removed as well. T0-LOCK-SHORT-WRITE accepts the same window for a lock (`## Removal window` there). docs/OPERATIONS.md says to delete or replace no marker while a sweep is running.

## The journal sentence
docs/OPERATIONS.md:426 says `Not covered: an append that writes part of a line`. That is out of date since T0-JOURNAL-SHORT-APPEND. Checked on 2d9982b0 with a copy of `tests/scenarios/goal-owed.test.ts` in which each failed append first stores a part of its event:
- Half of the event: all 43 tests pass, with 76 such appends. With the removal in `journal.ts` switched off, 30 of the 43 fail.
- The whole event without its line feed: the event counts as journaled and is not appended a second time. 16 tests fail, only because they expect the event to be absent or marked `completed`.
- What can stay: a part whose removal fails, and a part left by a process that ends inside the append.

## RED
On the base the tests of acceptance 1 fail with `no marker: true !== false`, acceptance 2 on `ENOSPC: injected` in place of `CREATE_CLEANUP_FAILED`, and acceptance 3 on the bare `MALFORMED_JSON`.

## Order
T0-ORCH-READY-CAUSE is merged. T0-REVIEWER-ENV-NAMES and T0-HOOK-NESTED-COMMANDS change other lines of docs/OPERATIONS.md, and both are stopped. This card does not wait for them: the card that merges later takes in the lines of the earlier one.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/mutants.test.ts`, the two tests `T0-MUTANT-MARKER-FIRST-WRITE acceptance 1` | RED at 29192c68 with `no marker: true !== false`; both pass on the candidate, also each alone |
| 2 | `tests/surface/mutants.test.ts`, `T0-MUTANT-MARKER-FIRST-WRITE acceptance 2` | RED at 29192c68 with `ENOSPC: injected`; passes on the candidate, also alone |
| 3 | `tests/surface/mutants.test.ts`, `T0-MUTANT-MARKER-FIRST-WRITE acceptance 3` | RED at 29192c68 with the bare `MALFORMED_JSON`; passes on the candidate, also alone |
| 4 | The DoD. `git diff main -- tests` changes two import lines and adds lines only | No test or assertion that was there changes. A trace of `withLock` (15 cases) and `writeIncidentIntent` (14 cases) under `node:fs` faults is byte-identical on main and on the candidate: calls, results, messages and files left. 24 `aidlc orch` commands with a session, in three session forms on a temporary state directory, give the same output, exit codes and ledger |
| 5 | The 12 mutants of the item, each alone on a copy of the candidate, control green | 12 of 12 killed. `the sweep asks for no removal` and `the create removes no cut file`: acceptance 1. The lock condition in the marker error and one condition for every file: acceptance 2. The five of `--restore`: acceptance 3. The marker condition in the lock error and no removal for a lock: T0-LOCK-SHORT-WRITE acceptance 1. The removal of every cut file: T0-LOCK-SHORT-WRITE acceptance 7 |
| 6 | The four commands through the CLI on a temporary state directory, with the first marker write failing by `ENOSPC` and by a cut | On main the next sweep, the attempt and `--restore` exit 1. On the candidate the three exit 0 and no marker stays |
| 7 | `node --test tests/scenarios/fault-points.test.ts` | exit 0, 51 tests pass, 0 fail |
| 8 | `docs/OPERATIONS.md` (cards T1-GOAL-OWED and T0-LOCK-SHORT-WRITE), `changelog.d/T0-MUTANT-MARKER-FIRST-WRITE.md` | for the reviewer |

Guard sweep: the change adds one guard, `deletable !== undefined` in `createExclusive`. Loosened to always true, it fails T0-LOCK-SHORT-WRITE acceptance 7. Set to always false, it fails acceptance 1.
