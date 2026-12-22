---
id: T0-ATTEMPT-PROOF-REPAIR
title: "Where `proofReadable` holds, the formal repair narration asks for fresh `--evidence \"review:<proof>\"` with the repaired attempt, and the next R3 prompt quotes that proof with no card edit (issue 1377, card 2 of 2)"
status: todo
branch: T0-ATTEMPT-PROOF-REPAIR
worktree: D:\wt\AIDLC\T0-ATTEMPT-PROOF-REPAIR
allow_paths:
  - src/loop/card-act.ts
  - tests/scenarios/accept-table.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-ATTEMPT-PROOF-REPAIR.md
  - specs/tasks/T0-ATTEMPT-PROOF-REPAIR.md
dod_command: npm run typecheck && node --test tests/scenarios/accept-table.test.ts tests/scenarios/pr-summary-ask.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/dod-receipt-required.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE `formalReview.command` is not empty, `shipPath` is not `dry-run` and no `requirements` or `acceptance` item holds `Attempt evidence` in any case, the formal repair narration shall carry the proof instruction once and no table instruction.
  - R2. WHEN the repaired candidate of R1 records a success with `--evidence "review:<proof>"`, the next R3 prompt shall quote that proof and no proof of the blocked candidate, with the card file unchanged.
  - R3. WHERE a condition of R1 does not hold, the formal repair narration shall carry the table instruction once and no proof instruction.
  - R4. The Acceptance table paragraph of `docs/OPERATIONS.md` shall state that the formal repair narration also carries the proof instruction, and that after a formal repair the R2 and R3 prompts quote the fresh proof of the repaired candidate.
  - R5. The same paragraph shall name a ship-path reviewer, the dry-run ship path and a card whose items name Attempt evidence as the only cases in which the table instruction stays.
  - R6. `changelog.d/T0-ATTEMPT-PROOF-REPAIR.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `T0-ATTEMPT-PROOF-REPAIR acceptance 1` of `tests/scenarios/accept-table.test.ts` passes. A github run with an R3 command records a success with a proof table, and R3 blocks it. The repair narration holds the proof and summary instructions once each and no table. The repaired candidate records new proof. The first R3 prompt quotes only the first table, the second only the second, and the card file bytes stay the same. RED at its `deepEqual`. [R1] [R2] [dod arm 2]
  - 2. The other tests of `accept-table.test.ts` and the files `pr-summary-ask`, `build-red-narration`, `dispute-running-attempt` and `dod-receipt-required` pass unchanged, so the dry-run repair narrations keep the table. [R3] [dod arm 2]
  - 3. Replaced code, reviewer-verified against the diff: `runRecordAsks` takes `proof` with no default, and the repair site passes `proofReadable(deps, card)` in place of no argument. [R1] [R3]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R1] [R3]
  - 5. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate, the outcome of the verify-card-run-writes skill (in sync). [R1]
  - 6. Reviewer-verified against the diff: the paragraph meets R4 and R5 and the fragment meets R6; `changelog-fragments.test.ts` passes. [R4] [R5] [R6] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-ATTEMPT-PROOF-DIRECTIVE]
budget: 36
tdd: true
sweep: "On the T0-ATTEMPT-PROOF-DIRECTIVE prototype: the repair narration calls `runRecordAsks(run)` at `card-act.ts:122`, the last caller of the default. `attemptProof` reads the latest success or failure, so a repaired candidate's proof replaces the blocked one in the R3 prompt (`card-formal-review.ts:196`)."
forbid:
  - network
  - "a change to `proofReadable`, the proof instruction text, `recordAttempt`, `attemptProof`, a review prompt, shipping or closure"
  - "a change to either implementer copy or to an aidlc-loop skill file"
non_goals:
  - "the R2 repair hand-back: it reopens BUILD, whose narrations card 1 changed"
  - "the PR summary instruction and its card section: issue 1380 moves them"
hygiene: "Prototype on the T0-ATTEMPT-PROOF-DIRECTIVE prototype: 32 changed lines outside this file (card-act.ts 4, accept-table.test.ts 25, OPERATIONS 2, fragment 1). The 99-line limit of the whole PR binds first (Size)."
doc_sync: "docs/OPERATIONS.md, Findings and dispositions, line 637 of 9257bfa4: three sentences of the Acceptance table paragraph that card 1 added change. No issue 1342 archive card quotes or moves that paragraph."
---

# T0-ATTEMPT-PROOF-REPAIR

Issue: 1377 (card 2 of 2; card 1 is T0-ATTEMPT-PROOF-DIRECTIVE). This card closes issue 1377.

## Deliverable
Where `proofReadable` holds, a formal repair asks for fresh proof with the repaired attempt, and R3 reads that proof with no card edit.

## Decision
Codex's solution is the decision under the owner's delegation: `answer-A19.txt`, `#1377`, and `answer-A20.txt`, Evidence sequence, order 6. The issue was edited at 04:48Z, after A19: R3 must read the table with no card-file edit after one repair. The whole issue measured 76 lines outside the card files, so the draft splits it. Card 1 does the build narrations. This card does the formal repair narration and the end-to-end R3 check.

## Design
The repair site passes `proofReadable(deps, card)` to `runRecordAsks`, as the three build sites of card 1 do. The `proof` parameter loses its default, so no later site can omit it. The R3 prompt quotes the proof that `attemptProof` admits, which is the latest success or failure. So the repaired candidate's proof replaces the blocked one with no new code.

The test makes one github run with an R3 command that blocks once, a scripted git and DoD, and a worktree directory. The second success moves `HEAD`, so the probe binds a new candidate.

R1 and R5 of this card name Attempt evidence. So `proofReadable` does not hold for this card, and its own lane keeps the table under the conservative rule. The test fixture checks the proof channel of an eligible card.

## RED
The RED commit holds the test changes only. Draft RED (red-c2.txt):

```text
not ok 5 - T0-ATTEMPT-PROOF-REPAIR acceptance 1: with an R3 command on a ship path that probes, the R3 repair directive asks for fresh proof and no table, and each R3 prompt quotes the table of its own candidate while the card file stays unchanged [R1] [R2]
Expected values to be strictly deep-equal:
```

## Mutants
Each is applied alone to `card-act.ts` (mutants-c2.txt, by mutants.mjs). Both fail a test.

| Id | Change | Fails |
|---|---|---|
| B1 | the repair site passes `false` | acceptance 1 |
| B2 | the repair site passes `true` | T0-ACCEPT-TABLE repair, T0-PR-SUMMARY-ASK repair, T0-LOCAL-NO-PR-SUMMARY acceptance 2 |

## Order and checks
`depends_on` holds T0-ATTEMPT-PROOF-DIRECTIVE, which adds `proofReadable`, the proof instruction and the paragraph this card changes. The fault-point check passes, 51 tests (fault-points.txt): in sync, since no write changes. The new `src` lines hold no card or requirement reference.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 32 lines outside this file, which leaves 67 for run records and R3 repairs. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Draft evidence
`_local/orch-2026-12-19/issue-1377/`: red-c2, green-c2, dod-c2, mutants-c2, fault-points, proto-c2.diff, numstat-c2, impact-c2, validate-c2, and the Codex rounds 1 to 3 (prompt-n, answer-n; AGREE in round 3).

## PR summary
### What
The formal repair directive asks for fresh review proof with the repaired attempt, where the formal review can read it. Before, it asked for a corrected table in the card file.
### Why / Intent
Issue 1377: a table edit after a repair grew the reviewed diff and changed the candidate that the table describes. Card 1 changed the build directives only.
### How / Behaviour
The repair site in `card-act.ts` now passes `proofReadable(deps, card)` to `runRecordAsks`. The `proof` parameter has no default, so the compiler rejects a call that omits it.
### System impact
CLI/API/state compatibility: only the repair directive text changes. No command, option or stored record changes.
Performance and resource lifetime: Not applicable: the change only selects a string.
Concurrency and locking: Not applicable: the change adds no lock and no write.
### Security
Permissions and trust boundaries: no change.
Untrusted input: Not applicable: the change reads card items that the loop already parsed.
Secrets and personal data: Not applicable: the text is fixed.
Dependency changes: Not applicable: no package changes.
### Tests and review
One new test runs a success, a formal block, a repair and a second formal review. Each review prompt quotes only the proof of its own candidate, and the card file does not change.
Failure cases: existing tests show that the dry-run ship path keeps the table in a repair.
Evidence and verification limits: the checks ran on Windows, and CI runs the full suite. No live card has used the new repair instruction.
### Risk
Low: the change affects instruction text only.
Failure and detection: a wrong condition gives a wrong instruction in the `card next` output. No gate reads that text.
Rollback and state recovery: revert the commit. The change leaves no state.
### Ownership
Card T0-ATTEMPT-PROOF-REPAIR, goal g-20261222222116-bddd5a, issue 1377 (card 2 of 2).
### Docs
`docs/OPERATIONS.md` (Findings and dispositions) and the changelog fragment.
## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-ATTEMPT-PROOF-REPAIR acceptance 1`; RED at 8f138da4: `Expected values to be strictly deep-equal` | pass |
| 2 | the other tests of `accept-table.test.ts` and the four named files, unchanged | pass |
| 3 | the diff of `card-act.ts`: no default, and the repair site passes `proofReadable(deps, card)` | done |
| 4 | each alone on d206ad4c: B1 fails acceptance 1; B2 fails the T0-ACCEPT-TABLE repair, the T0-PR-SUMMARY-ASK repair and T0-LOCAL-NO-PR-SUMMARY acceptance 2. Guard sweep: the change adds no guard; B1 and B2 replace the new argument | both fail |
| 5 | `node --test tests/scenarios/fault-points.test.ts` on the source of d206ad4c: 51 tests; in sync, no write changes | pass |
| 6 | the diff of the paragraph and the fragment; `changelog-fragments.test.ts` | pass |
| 7 | `npm run typecheck` | pass |
