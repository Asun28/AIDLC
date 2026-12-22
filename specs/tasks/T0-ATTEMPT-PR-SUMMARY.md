---
id: T0-ATTEMPT-PR-SUMMARY
title: "`card attempt --outcome success --pr-summary <text>` checks the PR summary as the ship checks a card's section and writes it as the attempt's `pr-summary` file, only on a commit the same call probed (issue 1378)"
status: todo
branch: T0-ATTEMPT-PR-SUMMARY
worktree: D:\wt\AIDLC\T0-ATTEMPT-PR-SUMMARY
allow_paths:
  - src/loop/card-attempt.ts
  - src/cli/main.ts
  - tests/scenarios/dod-record.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-ATTEMPT-PR-SUMMARY.md
  - specs/tasks/T0-ATTEMPT-PR-SUMMARY.md
dod_command: npm run typecheck && node --test tests/scenarios/dod-record.test.ts tests/scenarios/journal-owed.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `recordAttempt` records a success that stands with `prSummary`, on a commit the candidate probe of the same call read, it shall pass the text as the `pr-summary` text of `artifacts`.
  - R2. IF `prSummary` comes with outcome `fail` or `not-counted`, THEN `recordAttempt` shall refuse the attempt and record nothing.
  - R3. IF `prSummaryBody` gives a reason for `prSummary`, or `prSummary` holds a level 1 or 2 heading outside a fenced code block, THEN `recordAttempt` shall refuse the attempt with that reason and record nothing.
  - R4. IF a success carries `prSummary` and no candidate probe of the same call returned, THEN `recordAttempt` shall refuse the attempt and record nothing.
  - R5. IF the loop DoD refutes a success that carries `prSummary`, THEN `recordAttempt` shall record the failure with no summary file or reference.
  - R6. `aidlc card attempt` shall pass the text of `--pr-summary <text>` to `recordAttempt` as `prSummary`.
  - R7. The attempt-files paragraph of `docs/OPERATIONS.md` Audit shall state (a) that `--pr-summary "<text>"` passes the PR summary of a success, (b) the nine `### ` sections without the `## PR summary` heading, (c) the ship's checks and the heading refusal of R3, (d) R2 and R3, after the lost-checks refusal and before the missing RED receipt, (e) R4, after the no-candidate refusal and before the missing DoD receipt, (f) R5, and (g) that no ship reads the file yet.
  - R8. The attempt-files row of the `docs/ARCHITECTURE.md` Persisted state table shall state that `recordAttempt` writes the summary of `card attempt --pr-summary` only when (a) `prSummaryBody` accepts it, (b) it holds no level 1 or 2 heading outside a fenced code block and (c) the same call probed the commit.
  - R9. `changelog.d/T0-ATTEMPT-PR-SUMMARY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `T0-ATTEMPT-PR-SUMMARY acceptance 1` of `tests/scenarios/dod-record.test.ts` passes. Six malformed texts, a failure and a not-counted attempt are refused and leave the run as it was. A valid summary is one file with the candidate digest, named by `artifactKey` and the event, on the commit of `loopDod`; no event holds its text. With no summary, no reference. RED at its first `assert.throws`. [R1] [R2] [R3] [dod arm 2]
  - 2. `T0-ATTEMPT-PR-SUMMARY acceptance 2` passes. The `dry-run` path with `--candidate-sha`, a failed probe and the CLI on `dry-run` refuse the summary and leave the run as it was. A refuted success keeps no `artifactKey`, reference or file. RED at its first `assert.throws`. [R4] [R5] [R6] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R1] [R2] [R3] [R4] [R6]
  - 4. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate, the outcome of the verify-card-run-writes skill (in sync). [R2] [R4]
  - 5. Reviewer-verified against the diff: the paragraph meets R7, the row meets R8 and the fragment meets R9; `changelog-fragments.test.ts` passes. Replaced code: the sentence `No option passes the PR summary yet.` of the Audit paragraph is removed. [R7] [R8] [R9] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included, and `journal-owed.test.ts` passes unchanged. [dod arm 1] [dod arm 2]
depends_on: [T0-ATTEMPT-PROOF-REPAIR]
budget: 52
tdd: true
sweep: "On 68390432 with the prototypes of issues 1393, 1376 (both cards), 1375 and 1377 (both cards) applied: `main.ts:843` holds the last `card attempt` option, `card-attempt.ts:59` the lost-checks refusal, 84 the probe, 124 the no-candidate refusal, 144 the `artifacts` write. No src code reads the `pr-summary` file. Impact: impact.txt."
forbid:
  - network
  - "a change to `prSummaryBody`, `prBody`, a ship path, a review prompt, closure or `stripRunRecords`: cards for issues 1379 and 1380 own them"
  - "a change to src/core/types.ts, src/state/attempt-artifacts.ts or the `artifacts` write, or a migration"
  - "a change to either implementer copy or to an aidlc-loop skill file"
non_goals:
  - "the ship that reads the file: T0-SHIP-ATTEMPT-PR-SUMMARY (issue 1379)"
  - "worker instructions that ask for `--pr-summary`: issue 1380"
  - "a `pr-summary` text a library caller passes in `artifacts`: it is written unchecked, as T0-ATTEMPT-ARTIFACT-JOURNAL writes it, and issue 1379 checks it again at the ship"
  - "a dirty worktree: T0-DIRTY-SUCCESS refuses any success there before this check"
hygiene: "Prototype on 68390432 with the prototypes of issues 1393, 1376 (both cards), 1375 and 1377 (both cards) applied: 49 changed lines outside this file (card-attempt.ts 10, main.ts 5, dod-record.test.ts 29, docs 4, fragment 1). The 99-line limit of the whole PR binds first (Size)."
doc_sync: "docs/OPERATIONS.md, Audit: the last sentence of the attempt-files paragraph that T0-ATTEMPT-ARTIFACT-JOURNAL adds and T0-REVIEW-ATTEMPT-PROOF extends gives way to eight sentences; docs/ARCHITECTURE.md, the attempt-files row of Persisted state, one clause; the changelog fragment."
---

# T0-ATTEMPT-PR-SUMMARY

Issue: 1378 (step 1 of 3; issues 1379 and 1380 follow)

## Deliverable
`card attempt --outcome success --pr-summary <text>` stores a checked PR summary as the attempt's `pr-summary` file, bound to the commit the same call probed.

## Decision
Codex's solution is the decision under the owner's delegation (`_local/orch-2026-12-19/solutions/answer-A19.txt`, `#1378`, as changed by `answer-A20.txt`, Evidence sequence). The issue was edited at 04:48Z, after A19: the text goes to its own file, and the attempt keeps only the reference. Codex agreed in card rounds 1 and 2 (`answer-1.txt`, `answer-2.txt`); `prompt-1.md` names each difference from A19.

## Design
`recordAttempt` checks `prSummary` right after the lost-checks refusal. `prSummaryBody` of T0-PR-SUMMARY-FENCES gives the ship's checks; `lineKinds` adds the heading refusal that FENCES left to this card. The probe check sits after the no-candidate refusal. `probed` is set only by a probe that returned, and a dirty probe throws first, so it is clean. The text then goes to `artifacts`. T0-ATTEMPT-ARTIFACT-JOURNAL writes it only for a success that stands, and names it in `CardRun.evidence` and the `ATTEMPT_FINISHED` event. `artifactKey` of T0-REVIEW-ATTEMPT-PROOF names it on the attempt, whose `loopDod.commit` is the probed sha. No schema changes, so old records load as before.

## RED
The RED commit holds the test changes only. `recordAttempt` ignores `prSummary` at run time. Draft RED (red.txt):

```text
not ok 8 - T0-ATTEMPT-PR-SUMMARY acceptance 1 - a valid --pr-summary of a success on a probed clean commit is its one file, named by the attempt and its event; malformed text, a failure and a not-counted attempt record nothing [R1] [R2] [R3]
'Missing expected exception.'
not ok 9 - T0-ATTEMPT-PR-SUMMARY acceptance 2 - with no clean probe of this call, in process and through the CLI, --pr-summary refuses the success and records nothing; a refuted success keeps no file or reference [R4] [R5] [R6]
'Missing expected exception.'
```

## Mutants
Each is applied alone (mutants.txt, by mutants.mjs). All 9 fail a test.

| Id | Change | Fails |
|---|---|---|
| M1 | a failure or a not-counted attempt takes the summary | acceptance 1 |
| M2, M3 | no heading check; the heading check ignores fences | acceptance 1; acceptance 1 and 2 |
| M4 | no `prSummaryBody` check | acceptance 1 |
| M5, M6 | the summary is never written; it is written as the review proof | acceptance 1 |
| M7, M8 | no probe check; a supplied sha binds the summary | acceptance 2 |
| M9 | the CLI drops the option | acceptance 2 |

## Fault-point check
The card changes `recordAttempt`, which the verify-card-run-writes coverage record names. The new refusals come before any write, and the check drives `card attempt` with no summary. On the prototype, 51 tests pass (fault-points.txt): in sync.

## Order with other cards
`depends_on` holds T0-ATTEMPT-PROOF-REPAIR, the last registered card of the evidence sequence that shares a file (`docs/OPERATIONS.md`). T0-SHIP-ATTEMPT-PR-SUMMARY (issue 1379) follows. Serialize `card-attempt.ts` with the cards of issue 1116, and `main.ts` with the cards of issues 1370 and 1383. No issue 1342 archive card quotes the Audit paragraph this card changes. The prototype adds no card, requirement or acceptance reference in a `src` comment (comment-refs.txt).

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 49 lines outside this file, which leaves 50 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/dod-record.test.ts tests/scenarios/journal-owed.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 5 and 6 pass; on the RED commit, acceptance 1 and 2 fail at an assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1378/`: `red.txt` (by `red-excerpt.mjs`) and `red-full.txt`, `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `fault-points.txt`, `comment-refs.txt`, `proto.diff`, `numstat.txt`, `impact.txt`, `validate.txt`, `issue.md`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary
### What
`aidlc card attempt --outcome success --pr-summary "<text>"` stores the public PR text as a file of that attempt. Before, only a section of the card file could hold that text.
### Why / Intent
Issue 1378: the section made the reviewed diff longer than the change itself. This is step 1 of 3, and no ship reads the file yet. The text is not in `--evidence`, because that input is private.
### How / Behaviour
`recordAttempt` applies the checks of the ship (`prSummaryBody`) and refuses a level 1 or 2 heading outside a fenced code block. It accepts the text only when the same call read a clean commit. The existing artifact write then stores the file.
### System impact
CLI/API/state compatibility: one new optional option. An attempt without it does not change, and old records load as before.
Performance and resource lifetime: one file of at most 6000 characters for each such success. Worktree cleanup keeps it.
Concurrency and locking: no new lock. An interrupted save can leave a file that no record names.
### Security
Permissions and trust boundaries: the file goes to the evidence directory that the loop already writes.
Untrusted input: the option text. The checks run before the loop records anything.
Secrets and personal data: the text is public by intent. The journal holds only its reference, and no check looks for secrets.
Dependency changes: Not applicable: no package changes.
### Tests and review
Two new tests prove the stored file, its references and each refusal.
Failure cases: malformed text, a failed or not-counted attempt, no probed commit, and a success that the loop DoD refutes.
Evidence and verification limits: the checks ran on Windows, and CI runs the full suite. No live card has used the option.
### Risk
Low: the new code runs only when the option is present.
Failure and detection: the command fails with an error that contains `--pr-summary refused` and gives the reason.
Rollback and state recovery: revert the commit. Stored files and references stay, and the schema before this change reads them.
### Ownership
Card T0-ATTEMPT-PR-SUMMARY, goal g-20261222224742-7fece7, issue 1378.
### Docs
`docs/OPERATIONS.md` (Audit), `docs/ARCHITECTURE.md` (Persisted state) and the changelog fragment.
## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-ATTEMPT-PR-SUMMARY acceptance 1`; an empty text is a seventh refused text; RED at 2ccadfd6: `Missing expected exception.` | pass |
| 2 | `T0-ATTEMPT-PR-SUMMARY acceptance 2`; RED at 2ccadfd6: `Missing expected exception.` | pass |
| 3 | each alone on a18805cd: M1, M2, M4, M5, M6 fail acceptance 1; M3 fails 1 and 2; M7, M8, M9 fail 2. Guard sweep: empty text taken as none, lines split at LF only, and no throw on a reason fail 1; a probe check without a summary fails `T1-DOD-GATE acceptance 6`. equivalent: `summary !== undefined` as a truth test, since an empty text is refused before it | all fail |
| 4 | `node --test tests/scenarios/fault-points.test.ts` on a18805cd: 51 tests; in sync, no card-run write or journal append changes | pass |
| 5 | the diff of the paragraph, the row and the fragment; `changelog-fragments.test.ts` | pass |
| 6 | `npm run typecheck`; `journal-owed.test.ts` unchanged | pass |
