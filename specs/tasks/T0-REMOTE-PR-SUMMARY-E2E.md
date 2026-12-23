---
id: T0-REMOTE-PR-SUMMARY-E2E
title: "A remote GitHub run passes a proof table and an attempt summary with each success through one R3 block and its repair: R3 quotes each table, the ship request carries the repaired summary, and closure changes only the card status (issue 1380, card 2 of 2)"
status: merged
branch: T0-REMOTE-PR-SUMMARY-E2E
worktree: D:\wt\AIDLC\T0-REMOTE-PR-SUMMARY-E2E
allow_paths:
  - tests/scenarios/pr-summary-ask.test.ts
  - specs/tasks/T0-REMOTE-PR-SUMMARY-E2E.md
dod_command: npm run typecheck && node --test tests/scenarios/pr-summary-ask.test.ts tests/infra/strip-run-records.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a remote `github` run with an R3 command passes a proof table and a summary with each success, through one R3 block and its repair, each R3 prompt shall quote its own candidate's whole table and neither the other table nor the summary.
  - R2. In the run of R1, the build narrations before and after RED and the formal repair narration shall ask for the proof and the summary with the attempt, and for no card section.
  - R3. In the run of R1, the ship request shall carry the summary of the repaired candidate and its commit.
  - R4. In the run of R1, the card file shall keep its bytes until the closure metadata step.
  - R5. In the run of R1, the closure metadata step shall change only the `status` value of the card file.
  - R6. The card shall change no file under `src/` and no test other than the new one.
acceptance:
  - 1. `T0-REMOTE-PR-SUMMARY-E2E acceptance 1` of `tests/scenarios/pr-summary-ask.test.ts` passes on unchanged `src/`. Each table has two rows of item number, test or command, and result. [R1] [R2] [R3] [R4] [R5] [dod arm 2]
  - 2. Each mutant of the Mutants table, applied alone to the candidate, fails item 1, and the review proof gives each result. [R1] [R2] [R3] [R5]
  - 3. `tests/infra/strip-run-records.test.ts` and the other tests of `pr-summary-ask.test.ts` pass unchanged, so closure keeps `stripRunRecords` for a card that holds run records. [dod arm 2]
  - 4. The typecheck is clean, `check:tree` included. Reviewer-verified against the diff: R6. [R6] [dod arm 1]
depends_on: [T0-REMOTE-PR-SUMMARY-DIRECTIVE]
budget: 35
tdd: false
sweep: "On the T0-REMOTE-PR-SUMMARY-DIRECTIVE prototype: `attemptProof` (`card-review-common.ts:444`) feeds the R3 prompt (`card-formal-review.ts:196`) and the ship request (`card-ship.ts:77`); `writeMergedStatus` (`card-closure.ts:502`) writes the status and calls `stripRunRecords`. The ship verifies the merge by a merge token at the candidate (`card-ship-result.ts:264`)."
forbid:
  - network
  - "a change under `src/`, to the card template or to a document"
non_goals:
  - "the bytes `gh` receives: T0-SHIP-PR-SUMMARY-FILE tests the GitHub path with a scripted `gh`; this fixture records the ship request on the dry-run adapter"
  - "the draft publish: the dry-run adapter has no `publish`; T0-SHIP-ATTEMPT-PR-SUMMARY tests it"
hygiene: "tdd false: the test pins what card 1 and the cards of issues 1376 to 1379 do, so no RED exists. Mutants N1 to N6 replace RED. Prototype: 32 changed lines outside this file. No behaviour of aidlc changes, so no changelog fragment and no document change."
doc_sync: none
---

# T0-REMOTE-PR-SUMMARY-E2E

Issue: 1380 (card 2 of 2, which closes it; T0-REMOTE-PR-SUMMARY-DIRECTIVE is card 1)

## Deliverable
One scenario proves that the proof table and the summary reach R3 and the ship with no card edit.

## Decision
Codex's solution is the decision under the owner's delegation: `answer-A19.txt`, `#1380`, and `answer-A20.txt`, Evidence sequence, order 9. The issue was edited at 04:48Z, after A19. The edited text asks for both new channels in one fixture: R3 gets its table, GitHub gets the final summary, the card gets no run-record line, and closure changes only the status. Codex accepted the split in card round 1 and agreed to both cards in round 2 (`answer-1.txt`, `answer-2.txt`).

## Design
One github run has an R3 command that blocks once, a scripted git and DoD, and a worktree directory. Each success passes `--evidence "review:<table>"` and `--pr-summary`. The second success moves `HEAD`, so the probe binds a new candidate. A dry-run adapter records the ship request, and its merge token names the candidate, so the merge verifies. The closure metadata step runs on the github path. The card holds no run records, so `stripRunRecords` changes nothing and the step writes the status alone.

## Mutants
Each is applied alone to the named file (mutants-c2.txt, by mutants-c2.mjs). All 6 fail acceptance 1.

| Id | File | Change |
|---|---|---|
| N1, N2 | `card-ship.ts` | the ship passes no summary; it reads the review proof as the summary |
| N3 | `card-formal-review.ts` | the R3 prompt quotes no proof |
| N4 | `card-review-common.ts` | the oldest success gives the proof and the summary |
| N5 | `card-act.ts` | the formal repair asks for the card section |
| N6 | `card-closure.ts` | the metadata step writes no status on the github path |

## Order and checks
`depends_on` holds T0-REMOTE-PR-SUMMARY-DIRECTIVE, which adds the constants this test reads and shares the test file. The card changes no file the verify-card-run-writes coverage record names.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The prototype has 32 lines outside this file. The lane runs after card 1 merges. No item names the PR summary or Attempt evidence, so the lane passes both with the attempt and adds no run-record line to this file. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Draft evidence
`_local/orch-2026-12-19/issue-1380/`: green-c2, dod-c2, mutants-c2, proto-c2.diff, numstat-c2, validate-c2, and the Codex rounds `prompt-1.md`, `prompt-2.md`, `answer-1.txt`, `answer-2.txt` (AGREE in round 2).
