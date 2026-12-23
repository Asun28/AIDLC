---
id: T0-SHIP-ATTEMPT-PR-SUMMARY
title: "`aidlc review r3` and the ship pass the verified `pr-summary` file of the latest eligible attempt to the ship path, with its commit, and a changed file refuses them before any push or intent (issue 1379, part 2 of 2)"
status: merged
branch: T0-SHIP-ATTEMPT-PR-SUMMARY
worktree: D:\wt\AIDLC\T0-SHIP-ATTEMPT-PR-SUMMARY
allow_paths:
  - src/loop/card-review-common.ts
  - src/loop/card-formal-review.ts
  - src/loop/card-ship.ts
  - tests/scenarios/dod-record.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-ATTEMPT-PR-SUMMARY.md
  - specs/tasks/T0-SHIP-ATTEMPT-PR-SUMMARY.md
dod_command: npm run typecheck && node --test tests/scenarios/dod-record.test.ts tests/scenarios/ship-publish-wire.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `attemptProof` shall take an optional `role`, `review-proof` when absent, and read the file of that role under its existing rules.
  - R2. WHEN `formalReview` calls `publish`, it shall pass `prSummary` with the `pr-summary` text `attemptProof` gives for the candidate and the candidate sha, and no `prSummary` when it gives none.
  - R3. WHEN `ship` dispatches a ship in remote mode that is not a CI resume, it shall pass `prSummary` as in R2, read from the run before the operation intent.
  - R4. IF the `pr-summary` file is missing or changed, THEN `formalReview` shall call no `publish` and store the error as `publish`, and `ship` shall throw before the operation intent.
  - R5. The attempt-files paragraph of `docs/OPERATIONS.md` Audit shall state (a) that `aidlc review r3` passes the summary to `publish`, and the ship to `ship`, only when the latest success or failure is a success whose loop DoD ran `dod_command` clean on the candidate, (b) that a changed or missing summary file stops the publish before its push, the `publish` record of the run keeps the error and the review goes on, (c) that such a file refuses the ship before its operation intent, with nothing recorded, and (d) that a local-mode ship and a CI resume read no summary.
  - R6. The attempt-files row of the `docs/ARCHITECTURE.md` Persisted state table shall state that `attemptProof` reads, for the publish and the ship, the PR summary under the rules of the review proof.
  - R7. `changelog.d/T0-SHIP-ATTEMPT-PR-SUMMARY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `T0-SHIP-ATTEMPT-PR-SUMMARY acceptance 1` of `tests/scenarios/dod-record.test.ts` passes. A success with a summary gives `publish` and `ship` the text and HEAD. No summary, a later success without one and a stale loop DoD commit give none. A changed file calls no `publish`, makes `card next` throw, and records no operation. RED at its `assert.deepEqual`. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails acceptance 1. [R1] [R2] [R3] [R4]
  - 3. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate, the outcome of the verify-card-run-writes skill (in sync). [R3] [R4]
  - 4. Reviewer-verified against the diff: the paragraph meets R5, the row meets R6 and the fragment meets R7; `changelog-fragments.test.ts` passes. Replaced code: the sentence `No ship reads the summary file yet.` of the Audit paragraph is removed, and the fixed `review-proof` role of `attemptProof` gives way to `role`. [R5] [R6] [R7] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included; `ship-publish-wire.test.ts` and the other tests of `dod-record.test.ts` pass unchanged. [R1] [R2] [dod arm 1] [dod arm 2]
depends_on: [T0-ATTEMPT-PR-SUMMARY, T0-SHIP-PR-SUMMARY-FILE]
budget: 52
tdd: true
sweep: "On ce42ca2a with the prototypes of issues 1393, 1376 (both cards), 1375, 1377 (both cards), 1378 and card T0-SHIP-PR-SUMMARY-FILE applied: `card-review-common.ts:444` holds `attemptProof`, `card-formal-review.ts:238` the `publish` call, `card-ship.ts:75` the bindings before the intent and 219 the `ship` call. `attemptProof` has two callers, the R2 and R3 prompt reads. Impact: impact-c2.txt."
forbid:
  - network
  - "a change to `GitHubShipPath`, `ShipRequest`, `prSummaryBody`, `recordAttempt`, src/state/attempt-artifacts.ts or the review prompts"
  - "a change to either implementer copy or to an aidlc-loop skill file"
non_goals:
  - "worker instructions that ask for `--pr-summary`: issue 1380"
  - "a summary of an older attempt: the latest success or failure decides, as for the review proof"
  - "a local-mode ship and a CI resume: neither opens or writes a pull request text, so neither reads the file"
hygiene: "Prototype on the base of the sweep: 51 changed lines outside this file (card-review-common.ts 10, card-formal-review.ts 3, card-ship.ts 8, dod-record.test.ts 25, docs 4, fragment 1). The 99-line limit of the whole PR binds first (Size)."
doc_sync: "docs/OPERATIONS.md, Audit: the last sentence of the attempt-files paragraph (line 950 on the prototype base) gives way to four sentences; docs/ARCHITECTURE.md, the attempt-files row of Persisted state (line 231), one clause; the changelog fragment."
---

# T0-SHIP-ATTEMPT-PR-SUMMARY

Issue: 1379 (step 2 of 3; part 2 of 2, which closes it). Issue 1380 follows.

## Deliverable
The draft and the final pull request take the verified PR summary of the latest eligible attempt, and a changed summary file stops both before any push.

## Decision
Codex's solution is the decision under the owner's delegation (`_local/orch-2026-12-19/solutions/answer-A19.txt`, `#1379`, as changed by `answer-A20.txt`, Evidence sequence). The issue was edited at 04:48Z, after A19. This card follows the edited text; `prompt-1.md` names each difference from A19. Codex accepted the split into two cards in card round 1, for the size of the prototype, and agreed to both cards in round 2 (`answer-1.txt`, `answer-2.txt`).

## Design
`attemptProof` of T0-REVIEW-ATTEMPT-PROOF already picks the latest success or failure and checks its loop DoD against the candidate. With a `role` it reads the `pr-summary` file through `readAttemptArtifact`, which checks identity, candidate digest and bytes. The sha passed is the candidate's, which that rule makes the loop DoD commit. The publish reads it inside its existing `try`, so a throw stores the error and no `publish` runs. The ship reads it beside `shipBindings`, before the intent, where a throw records nothing; `ShipDeps` picks `paths` for it. The request takes the sha of the record the text came from, and `shipDrift` refuses a candidate digest changed meanwhile. Review proof reads keep their default role.

## RED
The RED commit holds the test changes only. No caller passes `prSummary`. Draft RED (red-c2.txt):

```text
not ok 10 - T0-SHIP-ATTEMPT-PR-SUMMARY acceptance 1 - review r3 and the ship pass only the PR summary of the latest eligible attempt, with its commit; a changed summary file refuses the publish and the ship before any push or intent
Expected values to be strictly deep-equal:
```

## Mutants
Each is applied alone (mutants-c2.txt, by `mutants.mjs <worktree> attempt`). All 7 fail acceptance 1.

| Id | Change |
|---|---|
| M1, M2 | the publish, or the ship, passes no summary |
| M3 | the reference lookup ignores `role` |
| M4 | an older attempt supplies the summary |
| M5 | a stale loop DoD commit supplies the summary |
| M6, M7 | the publish, or the ship, reads a changed file as no summary |

## Fault-point check
The card changes `formalReview` and `ship`, which the verify-card-run-writes coverage record names. The new read comes before any write in both. On the full prototype, 51 tests pass (fault-points.txt, and again in related.txt after `ShipDeps` picked `paths`): in sync.

## Order with other cards
`depends_on` holds T0-ATTEMPT-PR-SUMMARY, which writes the file, and T0-SHIP-PR-SUMMARY-FILE, which takes `prSummary`. Both share `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md`. Serialize `card-review-common.ts` and `card-formal-review.ts` with the T1-R3-PANEL cards. No issue 1342 archive card quotes the Audit paragraph or the row. The prototype adds no card, requirement or acceptance reference in a `src` comment (comment-refs.txt).

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 51 lines outside this file, which leaves 48 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/dod-record.test.ts tests/scenarios/ship-publish-wire.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 4 and 5 pass; on the RED commit, acceptance 1 fails at an assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1379/`: `red-c2.txt` (by `red-excerpt.mjs`) and `red-c2-full.txt`, `green-c2.txt`, `dod-c2.txt`, `mutants-c2.txt`, `fault-points.txt`, `comment-refs.txt`, `proto-c2.diff`, `numstat-c2.txt`, `impact-c2.txt`, `validate-c2.txt`, `issue.md`, `issue-edits.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.
