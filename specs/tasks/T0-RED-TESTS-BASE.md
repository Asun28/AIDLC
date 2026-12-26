---
id: T0-RED-TESTS-BASE
title: "The comparison with the tests of the RED commit reads the base branch of the card's mode, also without a worktree, and `publish` names the commit that it pushes as the ship does"
status: todo
branch: T0-RED-TESTS-BASE
worktree: D:\wt\AIDLC\T0-RED-TESTS-BASE
allow_paths:
  - src/loop/card-attempt.ts
  - src/loop/card-formal-review.ts
  - src/loop/card-review-common.ts
  - src/delivery/github-ship.ts
  - tests/scenarios/red-tests.test.ts
  - tests/infra/ship-reviewed-commit.test.ts
  - tests/infra/github-ship-publish.test.ts
  - changelog.d/T0-RED-TESTS-BASE.md
  - specs/tasks/T0-RED-TESTS-BASE.md
dod_command: npm run typecheck && node --test tests/scenarios/red-tests.test.ts tests/scenarios/card-runner-host.test.ts tests/infra/ship-reviewed-commit.test.ts tests/infra/github-ship-publish.test.ts tests/surface/card-runner-family.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The comparison of T0-RED-TESTS-KEPT shall read the files that the branch changed up to RED against one base branch, in `aidlc card attempt` and in `aidlc review r3`. In mode local that is the local base branch, else the one of origin. In mode remote it is the one of origin, else the local one.
  - R2. WHEN `aidlc card attempt` records a success for a commit that `--candidate-sha` names and the card has no worktree, the comparison shall run in the main checkout, with the refusal of T0-RED-TESTS-KEPT R3.
  - R3. `GitHubShipPath.publish` shall name the commit that it pushes in the form that `ship` uses, so that git takes no other object of the same name.
  - R4. A card without `tdd`, and a receipt that starts with no commit, shall add no git call. `changelog.d/T0-RED-TESTS-BASE.md` shall state R1, R2 and R3.
acceptance:
  - "1. tests/scenarios/red-tests.test.ts :: `T0-RED-TESTS-BASE acceptance 1`, on real git: the local base branch holds a test that origin lacks, and the candidate removes it. Mode local records the success; mode remote refuses it. [R1] [dod arm 2]"
  - "2. Same file :: `T0-RED-TESTS-BASE acceptance 2`: in mode remote with a local base branch that is behind, the R3 prompt names the test that lost a line. [R1] [dod arm 2]"
  - "3. Same file :: `T0-RED-TESTS-BASE acceptance 3`: without a worktree, the commit that lacks a test of RED is refused and the commit that has it is recorded. [R2] [dod arm 2]"
  - "4. tests/infra/ship-reviewed-commit.test.ts :: `T0-RED-TESTS-BASE acceptance 4`, with a bare repository as origin: the branch on origin is at the candidate, also when a tag has its sha as a name. [R3] [dod arm 2]"
  - "5. The call of `redTests` in `T0-RED-TESTS-KEPT acceptance 1` names the base in the config and a mode, and the text of the push in `T1-SHIP-PUBLISH acceptance 1` takes the new form. No expectation else changes. tests/scenarios/card-runner-host.test.ts passes unchanged: no call is added there. [R1] [R3] [R4] [dod arm 2]"
  - "6. Attempt evidence: each of the 6 mutants of `mut60.mjs` in the draft folder alone fails a test of 1 to 4. [R1] [R2] [R3]"
  - "7. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R4. [R4] [dod arm 2]"
depends_on: [T0-RED-TESTS-KEPT, T0-SHIP-REVIEWED-COMMIT]
budget: 110
tdd: true
sweep: "`redTests` has two callers, `recordAttempt` and `formalReview`. `resolveBase` with the mode is what `src/cli/main.ts` already does for the base of the lines count. `git push` runs in `ship` and `publish` only."
forbid:
  - "a change of `changedSince`, of the refusal text or of the prompt section"
  - "a change of the base that the review diff uses"
non_goals:
  - "the base of the check for a clean merge (T0-BASE-SYNC-CLEAN-MERGE) in mode local"
doc_sync: "none: docs/OPERATIONS.md describes the comparison without naming the base branch."
---

# T0-RED-TESTS-BASE

## Deliverable
The three reports of a second review of PR 1621 and the review note of PR 1623.

## RED
Acceptance 1 to 4 fail on the base: 1 in mode local, 2 on the missing entry, 3 on the missing refusal, 4 on the commit that arrived.

## PR text
State R1, R2 and R3 in the words of this card. No issue belongs to it.
