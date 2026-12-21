---
id: T0-ATTEMPT-ARTIFACT-JOURNAL
title: "`recordAttempt` writes the review proof and PR summary of a successful attempt before its card-run save, and `CardRun.evidence` and its `ATTEMPT_FINISHED` name the files (issue 1393)"
status: todo
branch: T0-ATTEMPT-ARTIFACT-JOURNAL
worktree: D:\wt\AIDLC\T0-ATTEMPT-ARTIFACT-JOURNAL
allow_paths:
  - src/loop/card-attempt.ts
  - src/loop/card-runner.ts
  - tests/scenarios/journal-owed.test.ts
  - tests/scenarios/dod-record.test.ts
  - tests/surface/export-importers.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-ATTEMPT-ARTIFACT-JOURNAL.md
  - specs/tasks/T0-ATTEMPT-ARTIFACT-JOURNAL.md
dod_command: npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/scenarios/dod-record.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `recordAttempt` records a success and `artifacts` holds a text for a role, it shall write that text through `writeAttemptArtifact` before its one card-run save, keyed by the `ATTEMPT_FINISHED` key and the final candidate digest.
  - R2. WHEN R1 writes files, the card-run save shall append their references to `CardRun.evidence` after the entries the run holds.
  - R3. WHEN R1 writes files, the owed `ATTEMPT_FINISHED` shall keep its key and place and add `attempt` (its key), `n`, `candidateSha`, `candidateDigest` and `artifacts`, the reference of each role, and no artifact text.
  - R4. IF the append of that event fails, THEN the next `card next` shall append it once, with the references the save recorded.
  - R5. IF the card-run save fails, THEN `recordAttempt` shall journal no `ATTEMPT_FINISHED` and add no reference to `CardRun.evidence`.
  - R6. IF `writeAttemptArtifact` refuses a text, as it does for a success that binds no candidate, THEN `recordAttempt` shall throw before the save and record nothing.
  - R7. IF the attempt fails, is not counted or the loop DoD refutes it, THEN `recordAttempt` shall write no file and add no reference.
  - R8. A `docs/ARCHITECTURE.md` Persisted state row shall state (a) the path, (b) one write each before the card-run save, (c) that `<attempt>` is the `ATTEMPT_FINISHED` key, (d) that `CardRun.evidence` and that event hold references and no text, and (e) that the manifest never lists the files and cleanup leaves them.
  - R9. A `docs/OPERATIONS.md` Audit paragraph shall state (a) the path, (b) the event fields of R3, (c) the route from a merged PR to the event, through its card and `headSha`, (d) that cleanup leaves the files, (e) R4 and R5, and (f) that no `aidlc card attempt` option passes the texts yet.
  - R10. `changelog.d/T0-ATTEMPT-ARTIFACT-JOURNAL.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `T0-ATTEMPT-ARTIFACT-JOURNAL acceptance 1` of `tests/scenarios/journal-owed.test.ts` passes: a failed save journals nothing; after a lost append, two `card next` calls journal one event with the exact data, and its texts read back. RED at its last `deepEqual`. [R2] [R3] [R4] [R5] [dod arm 2]
  - 2. `T0-ATTEMPT-ARTIFACT-JOURNAL acceptance 2` passes: a success with no candidate is refused. After the second attempt merges as PR 42 and its worktree is removed, the card and `headSha` of the merge lead to its event, both attempts read back, and `CardRun.evidence` holds both. RED at its `assert.throws`. [R1] [R2] [R6] [dod arm 2]
  - 3. `T0-ATTEMPT-ARTIFACT-JOURNAL acceptance 3` of `tests/scenarios/dod-record.test.ts` passes: a success the loop DoD refutes keeps no reference and journals none. It passes before the change too; mutants M1 and M2 fail it. [R7] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R1] [R2] [R3] [R6] [R7]
  - 5. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate, the outcome of the verify-card-run-writes skill (in sync). [R4] [R5]
  - 6. Reviewer-verified against the diff: the row meets R8, the paragraph meets R9 and the fragment meets R10; `changelog-fragments.test.ts` passes. Replaced code: the input type of `CardRunner.recordAttempt` becomes `Parameters<typeof recordAttempt>[4]`. [R8] [R9] [R10] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included: `export-importers.test.ts` passes with `writeAttemptArtifact` removed from `TEST_ONLY` and `readAttemptArtifact` kept. [dod arm 1]
depends_on: [T0-ATTEMPT-ARTIFACT-READ]
budget: 58
tdd: true
sweep: "On 3fd4b4a2 the lines issue 1393 cites moved: `card-attempt.ts:75` owes `ATTEMPT_FINISHED`, 130-137 refute a success and 143 saves; `types.ts:1010` is `CardRun.evidence`; `card-runner.ts:386-422` hold `owedWith` and `deliverOwed`. No src code reads `ATTEMPT_FINISHED` data by key. `card-ship-result.ts:200` and `card-review-common.ts:355` append to `CardRun.evidence`. Impact: impact.txt."
forbid:
  - network
  - "a command option, a change to `Attempt` or src/core/types.ts, or a change to src/loop/card-closure.ts, src/artifacts/run-records.ts or src/audit/manifest.ts: cards for issues 1376 to 1380 own them"
non_goals:
  - "the input of the texts: cards for issues 1376 and 1378 add the `card attempt` options; `recordAttempt` ignores `artifacts` on a failed or not-counted attempt"
  - "a reference field on `Attempt`: the event key names the attempt; a selection card of issue 1376 or 1379 adds one if it needs it"
  - "the files of a refused write or a failed save: they stay with no reference, and the retry writes under a new key"
  - "a fault-point stage for a file-backed attempt: no command passes texts yet; the card that adds the option extends the check"
hygiene: "Prototype on 3fd4b4a2 with the prototypes of issues 1374 and 1360 and both cards of issue 1392 applied: 55 changed lines outside this file (card-attempt.ts 10, card-runner.ts 2, journal-owed.test.ts 33, dod-record.test.ts 4, export-importers.test.ts 2, docs 3, fragment 1). The 99-line limit of the whole PR binds first (Size)."
doc_sync: "docs/ARCHITECTURE.md, a Persisted state row after the manifest row; docs/OPERATIONS.md, Audit, one paragraph and a blank line inserted after line 947 of 3fd4b4a2; the changelog fragment."
---

# T0-ATTEMPT-ARTIFACT-JOURNAL

Issue: 1393

## Deliverable
A merged PR's card and head commit lead through the goal journal to the review proof and PR summary files of its attempts, after worktree cleanup.

## Decision
Codex's solution is the decision under the owner's delegation (`_local/orch-2026-12-19/solutions/answer-A20.txt`, `#1393`): this card, forecast at 52 + 40 = 92 lines. The issue text is unchanged since it was filed.

## Design
`recordAttempt` takes an optional `artifacts`, a text for each role. After every refusal and the loop DoD, a success that stands writes each text. The attempt key is the key of the owed `ATTEMPT_FINISHED`, a UUID: the attempt number can recur. The candidate is the final one, amended digest included. The event is replaced in its place under the same key, as the DoD refutation does. The existing owed-event delivery appends it after the save. A success that binds no candidate passes a blank digest, which `writeAttemptArtifact` refuses. The files are outside the goal manifest, so the closure evidence step still needs its own retain. `card-closure.ts` and `stripRunRecords` do not change. The fixture removes the worktree directory in place of the cleanup step, which never touches `evidence/<goalId>/attempts/`.

## RED
The RED commit holds the test changes only; `recordAttempt` ignores `artifacts` at run time. Acceptance 3 passes there. Draft RED (red.txt):

```text
not ok 1 - T0-ATTEMPT-ARTIFACT-JOURNAL acceptance 1: a failed save journals no reference, and a lost append is made once by card next with the references the save recorded [R2] [R3] [R4] [R5]
Expected values to be strictly deep-equal:
not ok 2 - T0-ATTEMPT-ARTIFACT-JOURNAL acceptance 2: after PR 42 merges and its worktree is removed, its card and head lead to the event of the merged attempt, and the files of both attempts read back [R1] [R2] [R6]
error: 'Missing expected exception.'
```

## Mutants
Each is applied alone to `src/loop/card-attempt.ts` (mutants.txt, by mutants.mjs). All 11 fail a test.

| Id | Change | Fails |
|---|---|---|
| M1, M2 | any outcome writes files; the outcome before the DoD refutation decides | acceptance 3 |
| M3, M4 | the save keeps no reference; the save drops the earlier evidence | acceptance 1 and 2; acceptance 2 |
| M5, M6 | the event names no file; the event takes a new key | acceptance 1 and 2; acceptance 1 |
| M7 | the attempt key is the attempt number | acceptance 1 and 2 |
| M8 | a success with no candidate writes under a placeholder digest | acceptance 2 |
| M9 to M11 | the event holds the texts, omits `n`, or names the candidate held before the attempt | acceptance 1 and 2 |

## Fault-point check
The card changes `recordAttempt`, which the verify-card-run-writes coverage record names. The check drives `card attempt` without texts, so no driven write changes. On the prototype, 51 tests pass (fault-points.txt): in sync. The sync commit moves on main only.

## Order with other cards
`depends_on` holds T0-ATTEMPT-ARTIFACT-READ. T0-REVIEW-ATTEMPT-EVIDENCE (issue 1376) and T0-ATTEMPT-PR-SUMMARY (issue 1378) follow and add the inputs. Serialize `card-attempt.ts` and the runner fixtures with them and with the cards of issue 1116. T1-R3-PANEL and T1-R3-PANEL-FOLD (todo) also change `card-runner.ts` and the two docs. The issue 1342 archive cards move passages of `docs/OPERATIONS.md`; this card inserts one paragraph in Audit, whose passages they keep.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 55 lines outside this file, which leaves 44 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/scenarios/dod-record.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3, 6 and 7 pass; on the RED commit, acceptance 1 and 2 fail at an assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1393/`: `red.txt` (by `red-excerpt.mjs`) and `red-full.txt`, `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `fault-points.txt`, `proto.diff`, `numstat.txt`, `impact.txt`, `validate.txt`, `issue.md`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 2 | `T0-ATTEMPT-ARTIFACT-JOURNAL acceptance 1` and `2`, `journal-owed.test.ts`; RED on ebbda5c5 at the last `deepEqual` and at `assert.throws`; after R3 decision 1, acceptance 1 has an amended digest unlike the SHA and acceptance 2 an undefined role; after decision 2, acceptance 2 compares the references in order | pass |
| 3 | `T0-ATTEMPT-ARTIFACT-JOURNAL acceptance 3`, `dod-record.test.ts`: refuted, failed and not-counted attempts leave no `attempts` directory; passes on RED too | pass |
| 4 | Mutants M1 to M11, and F1, F2, F4 and F6 of R3 decisions 1 and 2, each alone (`mutants3.mjs`); guard sweep: `if (written.length)` loosened to `if (true)` fails acceptance 3 and T0-JOURNAL-FAULT-EVENTS acceptance 1 and 5 | 15 of 15 killed |
| 5 | `node --test tests/scenarios/fault-points.test.ts tests/surface/export-importers.test.ts` | 56 of 56 pass |
| 6, 7 | DoD: `npm run typecheck` (`check:tree` included), the two test files and `changelog-fragments.test.ts`; row, paragraph and fragment for the reviewer; CI on e83cd9cc failed only the card-id comment step at `card-attempt.ts:141`, and c399394f cites issue 1393 there | exit 0; 481 and 76 pass |

## PR summary
### What
A successful attempt that carries a review proof or a PR summary writes each text to a file before its card-run save. `CardRun.evidence` and the attempt's `ATTEMPT_FINISHED` name the files.
### Why / Intent
Issue 1393: after worktree cleanup, nothing led from a merged PR to the review proof and summary of its attempts. Card T0-ATTEMPT-ARTIFACT-JOURNAL. A reference field on `Attempt` was not taken: the event key names the attempt.
### How / Behaviour
`recordAttempt` (`src/loop/card-attempt.ts`) calls `writeAttemptArtifact` after every refusal and the loop DoD, keyed by the `ATTEMPT_FINISHED` key and the final candidate digest. The event keeps its key and place and adds `attempt`, `n`, `candidateSha`, `candidateDigest` and `artifacts`. A failed, not-counted or refuted attempt writes nothing.
### System impact
Only a caller that passes `artifacts` sees a change; no command passes them yet.
CLI/API/state compatibility: no command, option or exit code changes. `ATTEMPT_FINISHED` gains optional fields; older records read as before.
Performance and resource lifetime: at most two small files for each successful attempt, under `evidence/<goalId>/attempts/`. Cleanup leaves them.
Concurrency and locking: the files are write-once; a retry writes under a new event key.
### Security
Permissions and trust boundaries: the files stay in the state directory of the main checkout.
Untrusted input: the texts are written as given; `writeAttemptArtifact` validates the path parts and the digest.
Secrets and personal data: the event and `CardRun.evidence` hold references and SHA-256 values, never the text.
Dependency changes: Not applicable: no package changes.
### Tests and review
Acceptance 1 and 2 (`journal-owed.test.ts`) prove the event data, the lost-append delivery and the route from PR 42 to its files. Acceptance 3 (`dod-record.test.ts`) proves a refuted success writes nothing.
Failure cases: a failed save, a lost append, a success with no candidate, an undefined role, and refuted, failed and not-counted attempts each have a test.
Evidence and verification limits: the DoD passed on Windows with Node 22; 15 mutants fail a test. CI runs the full suite. The first CI run failed the card-id comment check, so the new comment cites issue 1393.
### Risk
Low: no caller passes `artifacts` yet.
Failure and detection: a refused write throws before the save, and `card attempt` prints the error.
Rollback and state recovery: a revert stops the writes; files already written stay and nothing reads them.
### Ownership
Card T0-ATTEMPT-ARTIFACT-JOURNAL, issue 1393.
### Docs
`docs/ARCHITECTURE.md` Persisted state row, `docs/OPERATIONS.md` Audit paragraph, `changelog.d/T0-ATTEMPT-ARTIFACT-JOURNAL.md`.
