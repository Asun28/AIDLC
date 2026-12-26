---
id: T0-RED-TESTS-BASE
title: "The comparison with the tests of the RED commit reads the base branch of the card's mode, and `publish` names the commit that it pushes as the ship does"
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
  - R2. `GitHubShipPath.publish` shall name the commit that it pushes in the form that `ship` uses, so that git takes no other object of the same name.
  - R3. A card without `tdd`, and a receipt that starts with no commit, shall add no git call. `changelog.d/T0-RED-TESTS-BASE.md` shall state R1 and R2.
acceptance:
  - "1. tests/scenarios/red-tests.test.ts :: `T0-RED-TESTS-BASE acceptance 1`, on real git: the local base branch holds a test that origin lacks, and the candidate removes it. Mode local records the success; mode remote refuses it. [R1] [dod arm 2]"
  - "2. Same file :: `T0-RED-TESTS-BASE acceptance 2`: in mode remote with a local base branch that is behind, the R3 prompt names the test that lost a line. [R1] [dod arm 2]"
  - "3. tests/infra/ship-reviewed-commit.test.ts :: `T0-RED-TESTS-BASE acceptance 3`, with a bare repository as origin: the branch on origin is at the candidate, also when a tag has its sha as a name. [R2] [dod arm 2]"
  - "4. The call of `redTests` in `T0-RED-TESTS-KEPT acceptance 1` names the base in the config and a mode, and the text of the push in `T1-SHIP-PUBLISH acceptance 1` takes the new form. No expectation else changes. tests/scenarios/card-runner-host.test.ts passes unchanged: no call is added there. [R1] [R2] [R3] [dod arm 2]"
  - "5. Attempt evidence: each of the 5 mutants of `mut60.mjs` in the draft folder alone fails a test of 1 to 3. [R1] [R2]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the changelog text of R3. [R3] [dod arm 2]"
depends_on: [T0-RED-TESTS-KEPT, T0-SHIP-REVIEWED-COMMIT]
budget: 95
tdd: true
sweep: "`redTests` has two callers, `recordAttempt` and `formalReview`. `resolveBase` with the mode is what `src/cli/main.ts` already does for the base of the lines count. `git push` runs in `ship` and `publish` only."
forbid:
  - "a change of `changedSince`, of the refusal text or of the prompt section"
  - "a change of the base that the review diff uses"
non_goals:
  - "the base of the check for a clean merge (T0-BASE-SYNC-CLEAN-MERGE) in mode local"
  - "the comparison for a commit that `--candidate-sha` names without a worktree: it changes a sentence of docs/OPERATIONS.md, so another card takes it"
doc_sync: "none: docs/OPERATIONS.md describes the comparison without naming the base branch."
---

# T0-RED-TESTS-BASE

## Deliverable
Two of the three reports of a second review of PR 1621 and the review note of PR 1623.

## RED
Acceptance 1 to 3 fail on the base: 1 in mode local, 2 on the missing entry, 3 on the commit that arrived.

## PR text
State R1 and R2 in the words of this card. No issue belongs to it.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | tests/scenarios/red-tests.test.ts, `T0-RED-TESTS-BASE acceptance 1`; it also reads the R3 prompt in mode local, and runs with the bases `origin/main`, `origin/origin/main` and `a/origin/main`, and with an absent base ref of either side whose full name a tag has (the findings of R3 decisions 1 to 3) | fails on an assertion at the RED commit 464aa689, passes on the candidate |
| 2 | Same file, `T0-RED-TESTS-BASE acceptance 2` | fails on an assertion at 464aa689, passes on the candidate |
| 3 | tests/infra/ship-reviewed-commit.test.ts, `T0-RED-TESTS-BASE acceptance 3` | fails on an assertion at 464aa689 (the commit of the tag arrived), passes on the candidate |
| 4 | tests/scenarios/red-tests.test.ts, tests/infra/github-ship-publish.test.ts and tests/scenarios/card-runner-host.test.ts | pass; card-runner-host.test.ts is unchanged. `T0-RED-TESTS-KEPT acceptance 1` and `T1-SHIP-PUBLISH acceptance 1` also fail at 464aa689, because of the new signature and the new push text |
| 5 | The 5 mutants of `mut60.mjs`, each alone on a copy | control passes, 5 of 5 fail a test, listed below |
| 6 | tests/surface/changelog-fragments.test.ts and changelog.d/T0-RED-TESTS-BASE.md | pass; the text states R1 and R2 |

Mutants of item 5, and the test that fails. Mutants 1 and 2 take the text of the lookup as it is now:
- 1, origin first in both modes: acceptance 1.
- 2, the local branch first in both modes: acceptance 1 and 2.
- 3, the attempt always as mode remote: acceptance 1.
- 4, the review always as mode local: acceptance 2.
- 5, publish pushes the plain sha: acceptance 3.

More mutants of the change:
- The review always as mode remote: acceptance 1.
- The base lookup without a RED commit: tests/scenarios/card-runner-host.test.ts.
- The prefix `origin/` of the configured base stays, goes more than once, or goes from the middle of the name: acceptance 1.
- No check that a base ref exists: acceptance 1 and `T0-RED-TESTS-KEPT acceptance 1` and `3`.
- The ref is not read exactly, or no fallback to the other base branch in mode local or in mode remote: acceptance 1.
- No check for a base that is not found: tests/scenarios/card-runner-host.test.ts.
