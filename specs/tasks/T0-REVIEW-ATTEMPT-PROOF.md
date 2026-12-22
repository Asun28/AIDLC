---
id: T0-REVIEW-ATTEMPT-PROOF
title: "`card attempt --evidence \"review:<proof>\"` writes the review proof of a success as its attempt file, and `attemptProof` reads it only when the latest success or failure is a success whose loop DoD passed clean on the candidate (issue 1376, card 1 of 2)"
status: todo
branch: T0-REVIEW-ATTEMPT-PROOF
worktree: D:\wt\AIDLC\T0-REVIEW-ATTEMPT-PROOF
allow_paths:
  - src/core/types.ts
  - src/loop/card-attempt.ts
  - src/loop/card-review-common.ts
  - tests/scenarios/dod-record.test.ts
  - tests/surface/export-importers.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-REVIEW-ATTEMPT-PROOF.md
  - specs/tasks/T0-REVIEW-ATTEMPT-PROOF.md
dod_command: npm run typecheck && node --test tests/scenarios/dod-record.test.ts tests/scenarios/journal-owed.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `recordAttempt` receives outcome `success` with `evidence` that starts with `review:`, it shall pass the rest as the `review-proof` text of `artifacts` and record no inline evidence.
  - R2. IF the loop DoD refutes a success of R1, THEN `recordAttempt` shall record a failure that holds the proof in no evidence, file or reference, and shall not refuse a blank or oversized proof.
  - R3. IF the submitted outcome is `fail` or `not-counted`, or the evidence does not start with `review:`, THEN `recordAttempt` shall keep the evidence inline as before.
  - R4. WHEN `recordAttempt` writes the files of a success, it shall record their `ATTEMPT_FINISHED` key on that attempt as `artifactKey`.
  - R5. `attemptProof` shall read only the latest attempt with outcome `success` or `fail`, and return undefined when that attempt is a failure or has no `review-proof` reference in `CardRun.evidence`.
  - R6. IF the reference names another candidate digest than the one asked for, THEN `attemptProof` shall return undefined.
  - R7. IF the loop DoD of that success did not run, timed out or was not clean, or its commit, command, exit or expected exit is not the candidate sha, `dod_command` or `dod_exit`, THEN `attemptProof` shall return undefined.
  - R8. WHEN R5 to R7 admit the reference, `attemptProof` shall return the text `readAttemptArtifact` gives, which throws for a missing file or other bytes.
  - R9. The attempt-files paragraph of `docs/OPERATIONS.md` Audit shall state (a) the `--evidence "review:<proof>"` form of a submitted success, (b) that the attempt then keeps no inline evidence, (c) that a blank proof or one over 4096 UTF-16 code units refuses an attempt whose success stands and records nothing, (d) R2, (e) R3, and (f) that no option passes the PR summary yet.
  - R10. The attempt-files row of the `docs/ARCHITECTURE.md` Persisted state table shall state (a) that `Attempt.artifactKey` holds the key, (b) that `attemptProof` reads the review proof of the latest success or failure only, (c) only when that attempt is a success whose loop DoD ran the card's `dod_command` clean on the candidate and exited with `dod_exit`, and (d) that `loop/card-review-common.ts` calls the module.
  - R11. `changelog.d/T0-REVIEW-ATTEMPT-PROOF.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `T0-REVIEW-ATTEMPT-PROOF acceptance 1` of `tests/scenarios/dod-record.test.ts` passes. A blank and a 4097-unit proof are refused and record nothing. A submitted failure keeps `review:failed` inline and a not-counted attempt keeps `review:quota`, each with no `artifactKey`. A `review:` success keeps no inline evidence, holds one reference, and its proof reads back. `plain note` stays inline with no reference. With the loop DoD exiting 3, a blank, a 4097-unit and a full proof each record a failure whose evidence is the worker receipt, with no `artifactKey` or reference. No journal event holds the proof. RED at its first `assert.throws`. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. `T0-REVIEW-ATTEMPT-PROOF acceptance 2` passes. Ten stale attempt lists, another sha and another digest give no proof; the lists include a later success with no proof and a later failure. A later not-counted attempt keeps the proof. A changed and a removed file throw. RED at its `deepEqual`. [R5] [R6] [R7] [R8] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R1] [R3] [R4] [R5] [R6] [R7] [R8]
  - 4. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate, the outcome of the verify-card-run-writes skill (in sync). [R1] [R4]
  - 5. Reviewer-verified against the diff: the paragraph meets R9, the row meets R10 and the fragment meets R11; `changelog-fragments.test.ts` passes. Replaced code: the `LoopDod` comment says the record binds the review proof, in place of naming review among the rules that never read it; the `TEST_ONLY` entry of `readAttemptArtifact` becomes one of `attemptProof`. [R9] [R10] [R11] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included: `export-importers.test.ts` and `card-runner-family.test.ts` pass. [dod arm 1]
depends_on: [T0-ATTEMPT-ARTIFACT-JOURNAL]
budget: 65
tdd: true
sweep: "On e52ce5bd with the prototypes of issues 1374, 1392 and 1393 applied, the cited lines moved: `main.ts:840` takes `--evidence`, `card-attempt.ts:71-81` records it, and `card-runner.ts:165-188` binds the loop DoD. `settleDisputedRepair` (`effort.ts:122`) can leave a not-counted attempt after the success that bound the candidate. No src code reads `Attempt.evidence` for a review. Impact: impact-c1.txt."
forbid:
  - network
  - "a change to a review prompt, src/review/pre-review.ts, src/loop/card-pre-review.ts or src/loop/card-formal-review.ts: card T0-REVIEW-ATTEMPT-EVIDENCE owns them"
  - "a change to src/state/attempt-artifacts.ts, src/loop/card-closure.ts or src/audit/manifest.ts"
non_goals:
  - "a review prompt that quotes the proof: card T0-REVIEW-ATTEMPT-EVIDENCE (card 2 of 2)"
  - "a new `card attempt` option: `review:` in `--evidence` designates the proof (answer-A20)"
  - "a fault-point stage for an attempt with files: the file write is no card-run record rename or journal append, and those writes keep their order; T0-ATTEMPT-ARTIFACT-JOURNAL acceptance 1 fails each for such an attempt"
  - "a success whose loop DoD timed out or exited otherwise: T1-DOD-GATE refutes it, so acceptance 2 patches those records"
  - "an attempt recorded before this card: it has no `artifactKey` and gives no proof"
hygiene: "Prototype on e52ce5bd with the prototypes of issues 1374, 1392 (both cards) and 1393 applied: 62 changed lines outside this file (types.ts 4, card-attempt.ts 3, card-review-common.ts 11, dod-record.test.ts 37, export-importers.test.ts 2, docs 4, fragment 1). The 99-line limit of the whole PR binds first (Size)."
doc_sync: "docs/OPERATIONS.md, Audit: five sentences in place of the last sentence of the attempt-files paragraph that T0-ATTEMPT-ARTIFACT-JOURNAL adds; docs/ARCHITECTURE.md, the attempt-files row of Persisted state; the changelog fragment."
---

# T0-REVIEW-ATTEMPT-PROOF

Issue: 1376 (card 1 of 2; card 2 is T0-REVIEW-ATTEMPT-EVIDENCE)

## Deliverable
`card attempt --outcome success --evidence "review:<proof>"` stores the proof as the attempt's file, and `attemptProof` returns it only when the latest success or failure is a success bound to the candidate.

## Decision
Codex's solution is the decision under the owner's delegation (`_local/orch-2026-12-19/solutions/answer-A19.txt`, `#1376`, as changed by `answer-A20.txt`, Evidence sequence). It forecast one card at 54 + 40 = 94 lines. The issue was edited at 04:48Z, after A19: the proof now goes through the files of issues 1392 and 1393, and a missing or altered file surfaces before review. The prototype of the whole issue measured 108 lines outside the card files. The draft splits it: this card stores and selects the proof, and card 2 puts it in both review prompts and closes issue 1376. Codex agreed to the split and to both cards in card round 2 (`answer-2.txt`). Its round 1 settled each difference from A19 and A20 (`answer-1.txt`, DIFFERENCES).

## Design
The prefix is checked at the top of `recordAttempt`, so the proof is never in `Attempt.evidence` or the `ATTEMPT_FINISHED` data. The text goes to the `artifacts` input of T0-ATTEMPT-ARTIFACT-JOURNAL. That card writes the file, and refuses a blank or oversized text before the save, only when the success stands. A success the loop DoD refutes becomes a failure: its evidence is the worker receipt, and the proof is dropped. The submitted outcome decides the designation; the recorded outcome decides the file. The attempt records the event key as `artifactKey`, because the attempt number can recur. `attemptProof` takes the latest success or failure, not the latest attempt: `settleDisputedRepair` (`effort.ts:122`) adds a not-counted attempt and keeps the same candidate. The proof is read only when that attempt is a success. An older attempt is never read. A reference whose digest is not the candidate's, as after an amendment, gives no proof and no error. A missing or changed file throws.

## RED
Stand-in: `attemptProof` returns undefined, and `card-attempt.ts` and `types.ts` do not change. The RED commit holds the test and the stand-in. Draft RED (red-c1.txt):

```text
not ok 4 - T0-REVIEW-ATTEMPT-PROOF acceptance 1 - the review: evidence of a success is its proof file and is kept nowhere inline; a blank or oversized proof records nothing; a refuted success keeps neither; a failure, a not-counted attempt and other evidence keep it inline [R1] [R2] [R3] [R4]
'Missing expected exception.'
not ok 5 - T0-REVIEW-ATTEMPT-PROOF acceptance 2 - only the latest success or failure gives its proof, when it is a success with a clean loop DoD of the card command and exit on the candidate; a changed or missing file throws [R5] [R6] [R7] [R8]
Expected values to be strictly deep-equal:
```

## Mutants
Each is applied alone (mutants.txt, rows P1 to P17, by mutants.mjs), and both cards' tests run. All 17 fail a test of this card; P5, P9, P13, P15 and P17 also fail one of card 2.

| Id | Change | Fails |
|---|---|---|
| P1 to P4 | the latest attempt is read; a later failure is skipped; an older attempt with proof is read; a failure gives its proof | acceptance 2 |
| P5 | the reference digest is not compared | acceptance 2 |
| P6 to P12 | the DoD did not run, timed out or was not clean, or another commit, command, expected exit or exit is accepted | acceptance 2 |
| P13 | the file is read without the reference checks | acceptance 2 |
| P14 to P16 | the proof also stays inline; it keeps the prefix; a submitted failure drops its text | acceptance 1 |
| P17 | the attempt records no `artifactKey` | acceptance 1 and 2 |

## Fault-point check
The card changes `recordAttempt`, which the verify-card-run-writes coverage record names. The check drives `card attempt` with no evidence, so no driven write changes. On the two-card prototype, 51 tests pass (fault-points.txt): in sync. The file write is no fault point: the skill counts card-run record renames and journal appends, and their order does not change.

## Order with other cards
`depends_on` holds T0-ATTEMPT-ARTIFACT-JOURNAL, which adds `artifacts` and the paragraph and row this card extends. T0-REVIEW-ATTEMPT-EVIDENCE depends on this card. Serialize `card-attempt.ts` and `types.ts` with T0-ATTEMPT-PR-SUMMARY (issue 1378) and the cards of issue 1116. The issue 1342 archive cards move passages of `docs/OPERATIONS.md`; this card changes one sentence of the Audit paragraph that T0-ATTEMPT-ARTIFACT-JOURNAL adds, which no archive card quotes. T0-CARD-ID-COMMENT-CI-2 and T0-SOURCE-COMMENT-REFERENCE-BUDGET fail a new card, requirement or acceptance reference in a `src` comment; the prototype adds none (comment-refs.mjs).

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 62 lines outside this file, which leaves 37 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/dod-record.test.ts tests/scenarios/journal-owed.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 5 and 6 pass; with the stand-in, acceptance 1 and 2 fail at an assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1376/`: `red-c1.txt` (by `red-excerpt.mjs`) and `red-c1-full.txt`, `red-c1-stand-in.diff`, `green-c1.txt`, `dod-c1.txt`, `mutants.txt` (by `mutants.mjs`), `fault-points.txt`, `proto-c1.diff`, `numstat-c1.txt`, `impact-c1.txt`, `validate-c1.txt`, `issue.md`, `issue-edits.json`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.
## PR summary
### What
`aidlc card attempt <card> --outcome success --evidence "review:<proof>"` now writes the proof as a file of the attempt. Before, the text stayed inline in the run record and the journal.
### Why / Intent
Issue 1376: a reviewer needs the author's proof for the exact candidate. This card stores and selects the proof; the next card puts it in the review prompts. A new option was not added, because the prefix is enough.
### How / Behaviour
`recordAttempt` moves the text to the attempt files and records their key as `artifactKey`. `attemptProof` reads the file only when the latest success or failure is a success whose loop DoD passed clean on the candidate.
### System impact
CLI/API/state compatibility: `Attempt.artifactKey` is new and optional; an older attempt gives no proof. A success with a blank proof, or one over 4096 UTF-16 code units, is refused.
Performance and resource lifetime: one small file for each such success; cleanup leaves it.
Concurrency and locking: no new lock; the file is written before the run save, as for every attempt file.
### Security
Permissions and trust boundaries: no new permission; the read path comes from the attempt identity, not from the reference.
Untrusted input: the attempt file writer checks the length and the text of the proof.
Secrets and personal data: the run record and the journal hold a reference, not the proof.
Dependency changes: Not applicable: no package changes.
### Tests and review
Two tests in `dod-record.test.ts` prove the storage and the selection of the proof.
Failure cases: refused proofs, refuted successes, stale attempts, another candidate, and a changed or missing file.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite and the build. No review prompt reads the proof yet.
### Risk
Low: only evidence with the prefix takes the new path.
Failure and detection: a refused proof makes `card attempt` exit with an error that names the limit.
Rollback and state recovery: revert the commit; the older schema ignores `artifactKey`, and the files stay.
### Ownership
Card T0-REVIEW-ATTEMPT-PROOF, goal g-20261222191349-0101cc, issue 1376.
### Docs
`docs/OPERATIONS.md` (Audit), `docs/ARCHITECTURE.md` (Persisted state) and the changelog fragment.
## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-REVIEW-ATTEMPT-PROOF acceptance 1`; RED at 33b6ea2c: `Missing expected exception.` | pass |
| 2 | `T0-REVIEW-ATTEMPT-PROOF acceptance 2`; RED at 33b6ea2c: `Expected values to be strictly deep-equal` | pass |
| 3 | P1 to P17 alone on 75d95aea. Guard sweep: prefix anywhere, no `written.length`, key on every attempt, no `!ref`, any reference | each fails the named test; `!a.artifactKey` is `equivalent:` no reference id holds `undefined` |
| 4 | `node --test tests/scenarios/fault-points.test.ts` on 75d95aea | 51 pass, in sync |
| 5 | the diff of the paragraph, the row, the fragment, the `LoopDod` comment and the `TEST_ONLY` entry; `changelog-fragments.test.ts` | pass |
| 6 | `npm run typecheck`, `export-importers.test.ts`, `card-runner-family.test.ts` | pass |
