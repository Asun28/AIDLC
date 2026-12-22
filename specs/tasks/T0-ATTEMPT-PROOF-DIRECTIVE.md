---
id: T0-ATTEMPT-PROOF-DIRECTIVE
title: "Where an R3 command reads the review proof of a probed success and no card item names Attempt evidence, the build narrations ask for `--evidence \"review:<proof>\"` with the attempt in place of the card's table (issue 1377, card 1 of 2)"
status: todo
branch: T0-ATTEMPT-PROOF-DIRECTIVE
worktree: D:\wt\AIDLC\T0-ATTEMPT-PROOF-DIRECTIVE
allow_paths:
  - src/loop/card-act.ts
  - tests/scenarios/accept-table.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-ATTEMPT-PROOF-DIRECTIVE.md
  - specs/tasks/T0-ATTEMPT-PROOF-DIRECTIVE.md
dod_command: npm run typecheck && node --test tests/scenarios/accept-table.test.ts tests/scenarios/pr-summary-ask.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/dod-receipt-required.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE `formalReview.command` is not empty, `shipPath` is not `dry-run` and no `requirements` or `acceptance` item holds `Attempt evidence` in any case, the three build narrations shall carry the proof instruction once and no table instruction.
  - R2. WHERE a condition of R1 does not hold, the three build narrations shall carry the table instruction once and no proof instruction.
  - R3. The three build narrations shall carry the PR summary instruction once in a run stored as `remote` and none in a run stored as `local`, with the proof or the table instruction alike.
  - R4. The proof instruction shall ask for (a) `--evidence "review:<proof>"` with the successful attempt and no card edit for it, (b) at most 4096 UTF-16 code units, (c) one line per acceptance item: its number, the test or command that proves it and its actual result, (d) the guard sweep and its result, (e) any RED output the card asks for, and (f) fresh proof with every repaired candidate.
  - R5. The Acceptance table paragraph of `docs/OPERATIONS.md` shall state that the build narrations carry the proof instruction in place of the table where `formalReview.command` is set, `shipPath` is not `dry-run` and no `requirements` or `acceptance` item names Attempt evidence.
  - R6. The same paragraph shall quote the proof instruction whole: the `--evidence "review:<proof>"` flag, the 4096 UTF-16 code-unit limit, one line per item, the guard sweep, RED output and fresh proof per repair.
  - R7. The same paragraph shall state that the R2 and R3 prompts quote the proof.
  - R8. The same paragraph shall state that the table instruction stays for a ship-path reviewer, the dry-run ship path, a card whose items name Attempt evidence and the formal repair narration.
  - R9. The PR summary instruction paragraph of `docs/OPERATIONS.md` shall state that the summary instruction comes directly before the table or the proof instruction, and that the stored `mode` does not choose between those two.
  - R10. `changelog.d/T0-ATTEMPT-PROOF-DIRECTIVE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `T0-ATTEMPT-PROOF-DIRECTIVE acceptance 1` of `tests/scenarios/accept-table.test.ts` passes. Seven rows read both build narrations of one run: github, scaffold and local runs with an R3 command give the proof; dry-run, no R3 command, and an acceptance item or a requirement that names Attempt evidence give the table. RED at its `deepEqual`, row `github`. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. The three `T0-ACCEPT-TABLE acceptance 1` tests and the files `pr-summary-ask`, `build-red-narration`, `dispute-running-attempt` and `dod-receipt-required` pass unchanged. Replaced code: `firstBuild` takes a partial card spec in place of no option, and `runRecordAsks` takes `proof`, which the new `proofReadable` gives. [R2] [R3] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R1] [R2] [R3] [R4]
  - 4. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate, the outcome of the verify-card-run-writes skill (in sync). [R1]
  - 5. Reviewer-verified against the diff: the two paragraphs meet R5 to R9 and the fragment meets R10; `changelog-fragments.test.ts` passes. [R5] [R6] [R7] [R8] [R9] [R10] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-LOCAL-NO-PR-SUMMARY]
budget: 60
tdd: true
sweep: "On 9257bfa4 with the prototypes of issues 1392, 1393, 1376 and 1375 applied: `ACCEPTANCE_TABLE` at `card-act.ts:35`, `runRecordAsks` at 41, the repair narration at 114, the build narrations at 305 to 307. `recordAttempt` probes the candidate only off `dry-run` (`card-attempt.ts:84`), and `attemptProof` (`card-review-common.ts:444`) needs that probe. The paragraph is `OPERATIONS.md:637`. 37 of the 54 active cards name Attempt evidence in an item (legacy-count.txt)."
forbid:
  - network
  - "a change to `recordAttempt`, `attemptProof`, a review prompt, shipping, closure or `stripRunRecords`"
  - "a change to the text of the table or the PR summary instruction"
  - "a change to either implementer copy or to an aidlc-loop skill file"
non_goals:
  - "the formal repair narration: T0-ATTEMPT-PROOF-REPAIR (card 2 of 2) gives it the proof"
  - "the PR summary instruction and its card section: issue 1380 moves them"
  - "a worktree that is missing when the success is recorded: no probe binds the candidate, so `attemptProof` gives no proof"
  - "a card registered before this card: an item that names Attempt evidence keeps the table, raw-TAP items of issue 1342 included"
  - "`docs/LESSONS.md`: its entries that name the table are history and stay"
hygiene: "Prototype on 9257bfa4 with the prototypes of issues 1392 (both cards), 1393, 1376 (both cards) and 1375 applied: 56 changed lines outside this file (card-act.ts 20, accept-table.test.ts 31, OPERATIONS 4, fragment 1). The 99-line limit of the whole PR binds first (Size)."
doc_sync: "docs/OPERATIONS.md, Findings and dispositions, lines 637 and 639 of 9257bfa4: four sentences end the Acceptance table paragraph, and the PR summary instruction paragraph names the proof instruction. No issue 1342 archive card quotes or moves either paragraph."
---

# T0-ATTEMPT-PROOF-DIRECTIVE

Issue: 1377 (card 1 of 2; card 2 is T0-ATTEMPT-PROOF-REPAIR)

## Deliverable
Where R3 can read the proof, the build narrations ask for the proof with the successful attempt and no table in the card.

## Decision
Codex's solution is the decision under the owner's delegation: `answer-A19.txt`, `#1377`, and `answer-A20.txt`, Evidence sequence, order 6. A19 forecast one card of 48 + 40 lines. The issue was edited at 04:48Z, after A19. The edit adds issue 1393 as a dependency, the raw RED output in the private run evidence, and an R3 input check with no card edit. The prototype of the whole issue measured 76 lines outside the card. So the draft splits it: this card does the build narrations, and card 2 does the formal repair and the R3 check.

## Design
`proofReadable(deps, card)` holds when `formalReview.command` is not empty, `shipPath` is not `dry-run` and no `requirements` or `acceptance` item matches `/attempt evidence/i`. Off `dry-run`, `recordAttempt` probes the candidate, so the loop DoD binds it and `attemptProof` can admit the proof. A ship-path reviewer reads no prompt. An item that names Attempt evidence reads as a contract for the card section, so it keeps the table.

`runRecordAsks(run, proof = false)` returns the summary instruction for a `remote` run, then the proof instruction when `proof` holds, else the table. The three build sites pass `proofReadable(deps, card)`. The repair site keeps `runRecordAsks(run)` until card 2.

The proof instruction:

```text
Record the proof with the successful attempt, not in the card: pass `--evidence "review:<proof>"` to `aidlc card attempt --outcome success`, at most 4096 UTF-16 code units, one line per acceptance item: the item number, the test or command that proves it, and its actual result. Add the guard sweep and its result, and any RED output the card asks for. An item with no proof is unfinished work. Record fresh proof with every repaired candidate.
```

The implementer copies need no change after T0-IMPLEMENTER-BUILD-GUIDANCE. Its step 3 passes every flag the directive names. Its step 2 leaves the card unchanged when the directive asks for no table.

## RED
The RED commit holds the test changes only. Draft RED (red-c1.txt):

```text
not ok 4 - T0-ATTEMPT-PROOF-DIRECTIVE acceptance 1: with an R3 command, a ship path that probes and no item that names Attempt evidence, the build directives before and after RED ask for the proof and no table; otherwise for the table [R1] [R2] [R3] [R4]
Expected values to be strictly deep-equal:
```

## Mutants
Each is applied alone to `card-act.ts` (mutants-c1.txt, by mutants.mjs). All 13 fail acceptance 1.

| Id | Change | Fails |
|---|---|---|
| A1, A2 | the R3 command, or the ship path, is not checked | acceptance 1 |
| A3 to A6 | no item check; acceptance only; requirements only; case-sensitive | acceptance 1 |
| A7 | a local run keeps the table | acceptance 1 |
| A8 | the proof drops the summary instruction | acceptance 1 |
| A9 | the proof comes with the table | acceptance 1 |
| A10 to A12 | one build site keeps the table | acceptance 1 |
| A13 | the proof instruction drops its repair sentence | acceptance 1 |

## Order and checks
`depends_on` holds T0-LOCAL-NO-PR-SUMMARY, which adds `runRecordAsks` and is the last card before this one on `card-act.ts`. A19 also asks for issue 1373 first: T0-IMPLEMENTER-BUILD-GUIDANCE merged at 03436580. A19 prefers T0-CARD-UNIQUE-ACCEPTANCE-IDS first, for unique item numbers; dispatch it first where it is ready, but it is no hard dependency. 26 todo cards list `docs/OPERATIONS.md` (impact-c1.txt). None names line 637. T0-LOCAL-NO-PR-SUMMARY changes line 639 before this card. Card 2 follows on `card-act.ts`, the test file and Operations. The fault-point check passes, 51 tests (fault-points.txt): in sync, since no write changes. The new `src` comments hold no card or requirement reference.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 56 lines outside this file, which leaves 43 for run records and R3 repairs; PRs 1403 and 1405 added 34 and 46. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Draft evidence
`_local/orch-2026-12-19/issue-1377/`: red-c1, green-c1, dod-c1, mutants-c1, fault-points, proto-c1.diff, numstat-c1, impact-c1, validate-c1, legacy-count, and the Codex rounds 1 to 3 (prompt-n, answer-n; AGREE in round 3).

## PR summary
### What
The build directive asks for the review proof with the successful attempt, where the formal review can read it. Before, it asked for a table in the card file.
### Why / Intent
Issue 1377: the table grew the card file, and the review prompts can now quote a recorded proof. Cards that name Attempt evidence keep the table, because their items ask for it.
### How / Behaviour
`proofReadable` in `card-act.ts` tests three conditions. The project has a formal review command, its ship path is not `dry-run`, and no card item names Attempt evidence. `runRecordAsks` then returns the proof instruction or the table instruction. The formal repair directive keeps the table until card 2.
### System impact
CLI/API/state compatibility: only the build directive text changes. No command, option or stored record changes.
Performance and resource lifetime: Not applicable: the change only selects a string.
Concurrency and locking: Not applicable: the change adds no lock and no write.
### Security
Permissions and trust boundaries: no change.
Untrusted input: Not applicable: the change reads card items that the loop already parsed.
Secrets and personal data: Not applicable: the text is fixed.
Dependency changes: Not applicable: no package changes.
### Tests and review
One new test reads the build directives before and after RED in seven configurations.
Failure cases: dry-run, no formal review command, and an item that names Attempt evidence each keep the table.
Evidence and verification limits: the DoD and the fault-point check ran on Windows. CI runs the full suite. No live card has used the new instruction.
### Risk
Low: the change affects instruction text only.
Failure and detection: a wrong condition gives a wrong instruction in the `card next` output. No gate reads that text.
Rollback and state recovery: revert the commit. The change leaves no state.
### Ownership
Card T0-ATTEMPT-PROOF-DIRECTIVE, goal g-20261222215344-7e696e, issue 1377 (card 1 of 2).
### Docs
`docs/OPERATIONS.md` (Findings and dispositions) and the changelog fragment.
## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-ATTEMPT-PROOF-DIRECTIVE acceptance 1`; RED at d1ea5019: `Expected values to be strictly deep-equal`, row `github` | pass |
| 2 | the three `T0-ACCEPT-TABLE acceptance 1` tests and the four named files, unchanged | pass |
| 3 | A1 to A13, each alone on e49b9b57. Guard sweep: the three conditions of `proofReadable` (A1 to A6), the mode and proof choices of `runRecordAsks` (A7 to A9) | each fails acceptance 1 |
| 4 | `node --test tests/scenarios/fault-points.test.ts` on e49b9b57: 51 tests; in sync, no write changes | pass |
| 5 | the diff of the two paragraphs and the fragment; `changelog-fragments.test.ts` | pass |
| 6 | `npm run typecheck` | pass |
